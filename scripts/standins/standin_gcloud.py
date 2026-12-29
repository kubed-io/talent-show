"""A stand-in `gcloud` on standin.py: configurations, projects, `--format`, `--filter`, `--flatten`, calls.log.

`gcloud config set` really changes the run's own configuration file, as the real one does for every shell of
the user. The part of the format and filter language that is here answers as the SDK does
(test_standin_gcloud.py); the rest is an error, and the call is marked `unsupported` in calls.log, never
answered wrongly.
"""
import configparser
import json
import os
import re
import sys
from pathlib import Path

from standin import log
from standin_az import yaml

SWITCHES = {"quiet", "verbose", "enabled", "available", "uri", "help", "all", "no-user-output-enabled", "log-http",
            "v2", "gen2", "effective", "raw", "include-deny", "exhaustive", "recursive", "buckets", "full", "long", "L", "l", "r",
            "R", "b"}
GLOBAL = {"project", "account", "configuration", "format", "filter", "flatten", "limit", "sort-by", "page-size", "quiet",
          "verbosity", "help", "impersonate-service-account", "billing-project", "uri", "user-output-enabled",
          "no-user-output-enabled"}
READS = re.compile(r"^(list|describe|get|search|read|query|print|lookup|analyze|access|tail|info|version|topic|test)")


class GcloudError(Exception):
    """A usage error (status 2) carries no verb's name; the others do, as in the real tool."""

    def __init__(self, message, status=1, refused=False, unsupported=False, before=""):
        super().__init__(message)
        self.status, self.refused, self.unsupported, self.before = status, refused, unsupported, before


class Unsupported(GcloudError):
    def __init__(self, message):
        super().__init__(message, 1, unsupported=True)


# ---------------------------------------------------------------- keys, transforms, formats, filters

LEX = re.compile(r"""\s*(?:(?P<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?P<index>\[(?:-?\d+|"[^"]*"|'[^']*'|)\])
    |(?P<name>[A-Za-z_@$][\w$/-]*|\d+)|(?P<op>[.(),:=\[\]]))""", re.X)


def get(value, key):
    """The SDK's lookup: a name applied to a list is applied to each of its items."""
    key = list(key)
    while key:
        if value is None:
            return None
        index = key.pop(0)
        if isinstance(value, dict):
            if index == "":
                return [get(value, [k] + key) for k in value] if key else value
            if index not in value:
                index = next((n for n in (camel(index), snake(index)) if n in value), None)
                if index is None:
                    return None
            value = value[index]
        elif isinstance(value, list):
            if index == "":
                return [get(item, key) for item in value] if key else value
            if isinstance(index, int):
                value = value[index] if -len(value) <= index < len(value) else None
                continue
            if not value or not isinstance(value[0], dict):
                return None
            named = next((x["value"] for x in value if set(x) == {"key", "value"} and x["key"] == index), None)
            if named is not None:
                value = named
                continue
            if index in value[0]:
                return [get(item, [index] + key) for item in value]
            return [item.get(index) for item in value if item.get(index)] or None
        else:
            return None
    return value


def camel(name):
    head, *rest = str(name).split("_")
    return head + "".join(r[:1].upper() + r[1:] for r in rest)


def snake(name):
    return re.sub(r"([A-Z])", lambda m: "_" + m[0].lower(), str(name))


def plain(value):
    return value if isinstance(value, str) else str(value)


def each(change):
    return lambda v, *a: [change(x, *a) for x in v] if isinstance(v, list) else change(v, *a)


TRANSFORMS = {
    "basename": lambda v, undefined="": re.split(r"[/\\]", plain(v))[-1] if v else undefined,
    "len": lambda v: len(v) if isinstance(v, (list, dict, str)) else 0,
    "join": lambda v, sep="/", undefined="": sep.join(plain(x) for x in v) if isinstance(v, list) and v else undefined,
    "list": lambda v, separator=",": separator.join(
        f"{k}={x}" for k, x in sorted(v.items())) if isinstance(v, dict) else separator.join(
        plain(x) for x in v) if isinstance(v, list) else plain(v or ""),
    "extract": lambda v, *names: [
        y for x in v if isinstance(x, dict) for n in names if (y := get(x, [n])) is not None] if v else [],
    "yesno": lambda v, yes=None, no="No": (yes or v) if v else no,
    "segment": lambda v, index=-1, undefined="": plain(v).split("/")[int(index)] if v else undefined,
    "split": lambda v, sep="/", undefined="": plain(v).split(sep) if v else undefined,
    "scope": lambda v, *kinds: next((plain(v).split(f"/{k}/")[1] for k in kinds or ("regions", "zones")
                                     if f"/{k}/" in plain(v)), plain(v).split("/")[-1]) if v else "",
}


class Keys:
    """`a.b[].c.basename():label=X, firstof(d,e)` -> [(function of the resource, label)]"""

    def __init__(self, text):
        self.tokens, at = [], 0
        while at < len(text.rstrip()):
            match = LEX.match(text, at)
            if not match:
                raise Unsupported(f"Name expected [{text[:at]} *HERE* {text[at:]}].")
            self.tokens.append((match.lastgroup, match[match.lastgroup]))
            at = match.end()
        self.tokens.append(("end", ""))
        self.at, self.text = 0, text

    def peek(self, value=None):
        return self.tokens[self.at][1] == value and self.tokens[self.at][0] == "op"

    def take(self, value=None):
        token = self.tokens[self.at]
        if value and not self.peek(value):
            raise Unsupported(f"Expected {value} in [{self.text}].")
        self.at += 1
        return token

    def all(self):
        found = []
        while self.tokens[self.at][0] != "end":
            found.append(self.column())
            if self.tokens[self.at][0] != "end":
                self.take(",")
        return found

    def paths(self):
        """The keys as paths, for the formats that keep a resource's shape."""
        found, path = [], []
        for group, text in self.tokens:
            if group == "index":
                path.append(position(text))
            elif group in ("name", "string"):
                path.append(literal(text))
            elif text in ("(", ":", "["):
                raise Unsupported(f"A transform or attribute in json() or yaml() [{self.text}].")
            elif text != ".":
                found.append(tuple(path))
                path = []
        return found

    def column(self):
        read, name = self.key()
        label = re.sub(r"\W+", "_", snake(name)).upper()
        while self.peek(":"):
            self.take()
            attribute = self.take()[1]
            value = ""
            if self.peek("="):
                self.take()
                value = literal(self.take()[1])
            if attribute == "label":
                label = value
            elif attribute not in ("sort", "wrap", "align", "optional"):
                raise Unsupported(f"Unknown attribute [{attribute}].")
        return read, label

    def key(self):
        path, name, read = [], "", None
        if self.peek("."):  # .transform() of the whole resource
            self.take()
        while True:
            group, text = self.take()
            if group == "index":
                path.append(position(text))
            elif group == "op" and text == "[":
                raise Unsupported(f"Unsupported key in [{self.text}].")
            elif group in ("name", "string"):
                if self.peek("("):
                    read = self.call(literal(text), read or (lambda r, p=tuple(path): get(r, p) if p else r))
                    name = name or literal(text)
                elif read:
                    raise Unsupported(f"A key after a transform in [{self.text}].")
                else:
                    path.append(name := literal(text))
            else:
                raise Unsupported(f"Name expected [{self.text}].")
            if self.peek("."):
                self.take()
            elif self.tokens[self.at][0] != "index":
                break
        return read or (lambda r, p=tuple(path): get(r, p)), name

    def call(self, name, before):
        self.take("(")
        args, named = [], {}
        while not self.peek(")"):
            here = self.at
            group, text = self.take()
            if self.peek("="):
                self.take()
                named[text] = literal(self.take()[1])
            elif name == "firstof":
                self.at = here
                args.append(self.key()[0])
            else:
                args.append(literal(text))
            if self.peek(","):
                self.take()
        self.take(")")
        if name == "firstof":
            return lambda r: next((v for a in args if (v := a(r))), "")
        if name not in TRANSFORMS:
            raise Unsupported(f"Unknown transform function {name} [{self.text}].")

        def run(resource):
            try:
                return TRANSFORMS[name](before(resource), *args, **named)
            except (TypeError, ValueError, IndexError) as bad:
                raise Unsupported(f"{name}(): {bad}")
        return run


def position(text):
    """`[3]`, `[]` (every item) or `['a key']`."""
    inner = text[1:-1]
    return literal(inner) if inner[:1] in ("'", '"') else int(inner) if inner else ""


def literal(text):
    return re.sub(r"\\(.)", r"\1", text[1:-1]) if text[:1] in ("'", '"') else text


TERM = re.compile(r"""\s*(?:(?P<paren>[()])|(?P<word>(?:AND|OR|NOT)\b)|(?P<quoted>"[^"]*"|'[^']*')(?=[\s)]|$)
    |(?P<invert>-)?(?P<key>[\w.\[\]/"-]+?)\s*(?P<op>!=|!~|<=|>=|[:=~<>])\s*
     (?P<value>\((?:[^()"']|"[^"]*"|'[^']*')*\)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s()]+)
    |(?P<anything>"[^"]*"|[^\s()]+))""", re.X)


class Filter:
    def __init__(self, text):
        self.tokens, at = [], 0
        while at < len(text.rstrip()):
            match = TERM.match(text, at)
            if not match:
                raise Unsupported(f"Term expected [{text[:at]} *HERE* {text[at:]}].")
            self.tokens.append(match)
            at = match.end()
        self.at, self.text, self.keys = 0, text, {}
        self.test = self.group() if self.tokens else lambda r: True
        if self.at < len(self.tokens):
            raise Unsupported(f"Unexpected tokens in expression [{text}].")

    def word(self):
        return self.tokens[self.at][0].strip() if self.at < len(self.tokens) else None

    def group(self):
        parts, joined = [self.term()], set()
        while self.word() not in (None, ")"):
            word = self.word()
            if word in ("AND", "OR"):
                self.at += 1
                joined.add(word)
            else:
                joined.add("AND")
            parts.append(self.term())
        if len(joined) > 1:
            raise Unsupported(f"Parenthesis grouping is required when AND and OR are combined [{self.text}].")
        return (lambda r: any(p(r) for p in parts)) if joined == {"OR"} else (lambda r: all(p(r) for p in parts))

    def term(self):
        if self.at >= len(self.tokens):
            raise Unsupported(f"Term expected [{self.text}].")
        token = self.tokens[self.at]
        self.at += 1
        if token["word"] == "NOT":
            inner = self.term()
            return lambda r: not inner(r)
        if token["paren"] == "(":
            inner = self.group()
            if self.word() != ")":
                raise Unsupported(f"Expected ) in expression [{self.text}].")
            self.at += 1
            return inner
        if token["quoted"]:
            wanted = re.compile(re.escape(literal(token["quoted"])), re.I)
            return lambda r: anywhere(r, wanted)
        if token["anything"] and token["anything"][-1] in ":=~<>":
            raise Unsupported(f"Term operand expected [{self.text}].")
        if token["anything"]:
            wanted = re.compile(re.escape(literal(token["anything"])), re.I)
            return lambda r: anywhere(r, wanted)
        if not token["key"]:
            raise Unsupported(f"Term expected [{self.text}].")
        key, operator = Keys(token["key"]).key()[0], token["op"]
        self.keys[token["key"].replace("[]", ".None")] = key
        wanted = token["value"]
        if wanted[0] == "(":
            wanted = [literal(w) for w in re.findall(r""""[^"]*"|'[^']*'|[^\s,()]+""", wanted) if w not in ("OR", "AND")]
        else:
            wanted = [literal(wanted)]
        if operator in ("<", ">", "<=", ">="):
            check = lambda r: ordered(operator, key(r), wanted[0])
        else:
            check = lambda r: matches(operator, key(r), wanted)
        return (lambda r: not check(r)) if token["invert"] else check


def anywhere(value, wanted):
    if isinstance(value, dict):
        return any(anywhere(v, wanted) for v in value.values())
    if isinstance(value, list):
        return any(anywhere(v, wanted) for v in value)
    return value is not None and value is not False and bool(wanted.search(str(value)))


def matches(operator, value, wanted):
    if operator.startswith("!"):
        if value is None:
            return True
        if operator == "!~":
            return not matches("~", value, wanted)
        return not matches("=", value, wanted)
    if operator == "~":  # goes into one list, not into a list in a list: there it silently finds nothing
        return any(isinstance(v, str) and re.search(wanted[0], v) for v in (value if isinstance(value, list) else [value]))
    if isinstance(value, list):
        return any(matches(operator, v, wanted) for v in value if v is not None)
    if value is None:
        return False
    if isinstance(value, dict):
        if operator == ":":
            return any(matches(operator, x, wanted) for pair in value.items() for x in pair)
        return False
    subject = str(value).lower() if isinstance(value, bool) else str(value)
    for word in wanted:
        if word == "*" and operator == ":":
            return True
        if word.count("*") > 1 and operator == ":":
            raise Unsupported(f"At most one * expected in : patterns [{word}].")
        exact = operator == "=" or "*" in word  # `:` without a star is "contains": 10.20.0.5 is in 10.20.0.50
        core = re.escape(word).replace(r"\*", ".*") if operator == ":" else re.escape(word)
        if re.search(f"^{core}$" if exact else core, subject, re.I | re.M):
            return True
    return False


def ordered(operator, value, wanted):
    if isinstance(value, (list, dict)):
        raise Unsupported("ordering of a list")
    value = "" if value is None else value
    try:
        a, b = float(value), float(wanted)
    except ValueError:
        a, b = str(value), wanted
    return {"<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b}[operator]


def flatten(items, keys):
    """--flatten=a.b[]: one resource for each item of the list, with the item in the list's place."""
    for key in keys.split(","):
        parts, path = [p.strip(".") for p in key.split("[]")], []
        for part in parts if parts[-1] else parts[:-1]:
            path, out = path + part.split("."), []
            for item in items:
                found = get(item, path)
                if found is None:
                    out.append({})
                elif not isinstance(found, list):
                    raise Unsupported(f"--flatten [{key}] on something that is no list")
                for one in found or []:
                    copy = json.loads(json.dumps(item))
                    get(copy, path[:-1])[path[-1]] = one
                    out.append(copy)
            items = out
    return items


def cut(value, paths):
    """What json(keys) and yaml(keys) leave of a resource. A list needs its [], or it is left out without a word."""
    if () in paths:
        return value
    if isinstance(value, dict):
        out = {}
        for name in dict.fromkeys(p[0] for p in paths):
            if name in value and (left := cut(value[name], [p[1:] for p in paths if p[0] == name])) is not None:
                out[name] = left
        return out or None
    if isinstance(value, list):
        chosen = {p[0] for p in paths if isinstance(p[0], int)}
        if chosen and len({p[0] for p in paths}) > 1:
            raise Unsupported("several indexes in json() or yaml()")
        if chosen:
            value = value[chosen.pop():][:1]
        inner = [p[1:] for p in paths if p[0] == "" or isinstance(p[0], int)]
        return [cut(item, inner) for item in value] if inner else None
    return None


FORMAT = re.compile(r"^\s*(?P<name>\w+)\s*(?P<attributes>(?:\[[^\]]*\])?)\s*(?:\((?P<keys>.*)\))?\s*$", re.S)


def render(value, form, many):
    match = FORMAT.match(form)
    if not match or match["name"] not in ("json", "yaml", "value", "csv", "table", "flattened", "text", "none", "disable",
                                          "list", "default"):
        raise Unsupported(f"Format [{form}] is not one of the supported formats.")
    name, attributes = match["name"], match["attributes"].strip("[]")
    items = value if many else [value]
    if name in ("none", "disable"):
        return ""
    columns = Keys(match["keys"]).all() if match["keys"] else None
    if name in ("json", "yaml", "flattened", "text", "default", "list"):
        if columns:
            paths = Keys(match["keys"]).paths()
            items = [cut(item, paths) for item in items]
            value = items if many else items[0]
        if name == "json":
            return json.dumps(value, indent=2, sort_keys=True)
        if name in ("yaml", "default", "list"):
            return "\n".join(("---\n" if many else "") + "\n".join(yaml(json.loads(json.dumps(i, sort_keys=True)))) for i in items)
        return "\n".join(line for i in items for line in ["---", *flat(i)])
    if not columns:
        raise GcloudError(f"Format [{name}] requires a non-empty projection.")
    rows = [[read(with_attributes(item)) for read, _ in columns] for item in items]
    separator = {"value": "\t", "csv": ","}.get(name)
    given = re.search(r"""separator=("[^"]*"|'[^']*'|[^\s,]+)""", attributes)
    if separator:
        lines = [] if name == "value" or "no-heading" in attributes else [
            (literal(given[1]) if given else separator).join(label.lower() for _, label in columns)]
        lines += [(literal(given[1]) if given else separator).join(cell(c, ";", name == "csv") for c in row) for row in rows]
        return "\n".join(lines)
    head = [] if "no-heading" in attributes else [[label for _, label in columns]]
    cells = head + [[str(c) if isinstance(c, list) else cell(c, ",") for c in row] for row in rows]
    if not cells:
        return ""
    width = [max(len(r[i]) for r in cells) for i in range(len(columns))]
    return "\n".join("  ".join(c.ljust(w) for c, w in zip(r, width)).rstrip() for r in cells)


def with_attributes(item):
    """In a table or value(), a Cloud Run object also answers to these short names. In a filter it does not."""
    if not (isinstance(item, dict) and "apiVersion" in item and "metadata" in item):
        return item
    about = item["metadata"]
    return {"name": about["name"], "region": about["labels"].get("cloud.googleapis.com/location"),
            "domain": item.get("status", {}).get("url"), "creation_timestamp": about.get("creationTimestamp"),
            "last_modifier": about.get("annotations", {}).get("serving.knative.dev/lastModifier"), **item}


def cell(value, delimiter, quote=False):
    if value is None:
        return ""
    if isinstance(value, dict):
        return delimiter.join(f"{k}={v}" for k, v in sorted(value.items()))
    if isinstance(value, list):
        return delimiter.join(cell(str(v), delimiter, quote) if v else "" for v in value)
    text = str(value)
    return '"' + text.replace('"', '""') + '"' if quote and re.search(r'[,;"\n]', text) else text


def flat(value, path=""):
    if isinstance(value, dict):
        return [line for k in sorted(value) for line in flat(value[k], f"{path}.{k}" if path else k)]
    if isinstance(value, list):
        return [line for n, v in enumerate(value) for line in flat(v, f"{path}[{n}]")]
    return [f"{path}: {value}"]


# ---------------------------------------------------------------- the CLI

class Call:
    """What an answer may look at: .command .words (positional) .params .project"""


class Gcloud:
    """`projects` is {id: {"number": ..., "name": ..., "apis": [...], "above": [(type, id), ...]}}, `above` from the
    parent up to the organization; `denied` names those that refuse reads."""

    def __init__(self, projects, account="reader@example.com", denied=(), expired=False):
        self.projects, self.who, self.closed, self.expired = projects, account, set(denied), expired
        self.answers = {}
        self.home = Path(os.environ.get("CLOUDSDK_CONFIG") or Path.home() / ".config/gcloud")
        self.on("projects list", table="table(projectId,name,projectNumber)")(
            lambda c: [self.about(p) for p in self.projects])
        self.on("projects describe", words=1)(lambda c: self.about(self.known(c.words[0])))
        self.on("projects get-ancestors", words=1, table="table(id,type)")(
            lambda c: [{"id": i, "type": t} for t, i in [("project", self.known(c.words[0])), *self.above(self.known(c.words[0]))]])
        self.on("organizations list", table="table(displayName,name.segment():label=ID)")(lambda c: [])
        self.on("auth list", table="table(status,account)")(lambda c: [{"account": self.who, "status": "ACTIVE"}])
        self.on("services list", takes=("enabled", "available"), api="serviceusage",
                table="table(config.name:label=NAME,config.title)")(
            lambda c: [{"config": {"name": f"{a}.googleapis.com", "title": a}, "state": "ENABLED",
                        "name": f"projects/{self.projects[c.project]['number']}/services/{a}.googleapis.com"}
                       for a in self.projects[c.project]["apis"]])

    def on(self, command, words=0, takes=(), need=(), api=None, table=None, permission=None):
        """`words` is how many names it takes, None for any number. `api` must be enabled in the project, and the project must be readable, before the answer is asked for."""
        def keep(answer):
            self.answers[command] = {"answer": answer, "words": words, "need": set(need), "api": api, "table": table,
                                     "takes": GLOBAL | set(takes) | set(need), "permission": permission}
            return answer
        return keep

    def above(self, project):
        return self.projects[project].get("above", [("organization", "600000000001")])

    def about(self, project):
        found, (kind, parent) = self.projects[project], self.above(project)[0]
        return {"createTime": "2024-02-06T09:12:44.120Z", "lifecycleState": "ACTIVE", "name": found["name"],
                "parent": {"id": parent, "type": kind},
                "projectId": project, "projectNumber": found["number"]}

    def known(self, project):
        for name, found in self.projects.items():
            if project in (name, found["number"]):
                return name
        raise GcloudError(f"[{self.who}] does not have permission to access projects instance [{project}] (or it may not "
                          "exist): The caller does not have permission. This command is authenticated as "
                          f"{self.who} which is the active account specified by the [core/account] property")

    # ------------------------------------------------------------ configurations

    def active(self):
        chosen = os.environ.get("CLOUDSDK_ACTIVE_CONFIG_NAME")
        return chosen or (self.home / "active_config").read_text().strip()

    def configuration(self, name):
        config = configparser.ConfigParser()
        if not config.read(self.home / f"configurations/config_{name}"):
            raise GcloudError(f"Cannot find configuration [{name}].")
        return config

    def config(self, call, words):
        name = call.params.get("configuration") or self.active()
        properties = self.configuration(name)
        shown = {s: dict(properties[s]) for s in properties.sections()}
        if os.environ.get("CLOUDSDK_CORE_PROJECT"):
            shown.setdefault("core", {})["project"] = os.environ["CLOUDSDK_CORE_PROJECT"]
        if words == ["list"]:
            print(f"Your active configuration is: [{name}]", file=sys.stderr)
            return shown, "\n".join(line for s, v in shown.items() for line in [f"[{s}]", *(f"{k} = {x}" for k, x in v.items())])
        if words[:1] in (["get"], ["get-value"]) and len(words) == 2:
            section, _, key = words[1].rpartition("/")
            value = shown.get(section or "core", {}).get(key)
            if value is None:
                print("(unset)", file=sys.stderr)
            return value, value or ""
        if words == ["configurations", "list"]:
            rows = []
            for file in sorted((self.home / "configurations").glob("config_*")):
                one = file.name[len("config_"):]
                found = self.configuration(one)
                rows.append({"name": one, "is_active": one == name,
                             "properties": {s: dict(found[s]) for s in found.sections()}})
            return rows, render(rows, "table(name,is_active,properties.core.account,properties.core.project)", True)
        if words[:1] == ["set"] and len(words) == 3 or words[:2] == ["configurations", "activate"] and len(words) == 3:
            if words[0] == "set":
                section, _, key = words[1].rpartition("/")
                section = section or "core"
                if not properties.has_section(section):
                    properties.add_section(section)
                properties[section][key] = words[2]
                with open(self.home / f"configurations/config_{name}", "w") as file:
                    properties.write(file)
            else:
                self.configuration(words[2])
                (self.home / "active_config").write_text(words[2])
            call.changed = True
            print(f"Updated property [{words[1]}]." if words[0] == "set" else f"Activated [{words[2]}].", file=sys.stderr)
            return None, ""
        raise GcloudError(f"this session is read-only, `gcloud config {' '.join(words)}` was refused", refused=True)

    # ------------------------------------------------------------ the call

    def parse(self, argv):
        call, words, at = Call(), [], 0
        call.params, call.changed, call.project = {}, False, None
        while at < len(argv):
            item, at = argv[at], at + 1
            if not item.startswith("-") or item == "-":
                words.append(item)
                continue
            name, equals, value = item.lstrip("-").partition("=")
            name = {"q": "quiet", "h": "help"}.get(name, name)
            if not equals and name not in SWITCHES and at < len(argv):
                value, at = argv[at], at + 1
            call.params[name] = value if equals or name not in SWITCHES else True
        if words[:1] in (["beta"], ["alpha"]):
            words = words[1:]
        call.command = next((c for n in range(len(words), 0, -1) if (c := " ".join(words[:n])) in self.answers), " ".join(words))
        call.words = words[len(call.command.split()):]
        return call

    def denied(self, permission, resource):
        return GcloudError(f"PERMISSION_DENIED: Permission '{permission}' denied on resource '{resource}' (or resource may "
                           f"not exist). This command is authenticated as {self.who} which is the active account specified "
                           "by the [core/account] property.")

    def disabled(self, project, api):
        """Without a terminal the question gets no answer, which is a no, and the call fails."""
        number = self.projects[project]["number"]
        title = {"run": "Cloud Run Admin", "sqladmin": "Cloud SQL Admin", "compute": "Compute Engine",
                 "cloudfunctions": "Cloud Functions", "cloudasset": "Cloud Asset"}.get(api, api)
        return GcloudError(
            f"PERMISSION_DENIED: {title} API has not been used in project {number} before or it is disabled. Enable it by "
            f"visiting https://console.developers.google.com/apis/api/{api}.googleapis.com/overview?project={number} then "
            "retry. If you enabled this API recently, wait a few minutes for the action to propagate to our systems and "
            "retry.", before=f"API [{api}.googleapis.com] not enabled on project [{project}]. Would you like to enable and "
            "retry (this will take a few minutes)? (y/N)?  \n")

    def answer(self, call):
        words = call.command.split()
        if "help" in call.params or not words or words[0] in ("help", "topic"):
            known = [c for c in sorted(self.answers) if not words or c.startswith(" ".join(words))]
            if call.command in self.answers:
                known = [f"--{n}" for n in sorted(self.answers[call.command]["takes"])]
            if not known:
                raise GcloudError(f"Invalid choice: '{words[-1]}'.", 2, unsupported=True)
            return None, f"NAME\n    gcloud {call.command}\n\n" + "\n".join("    " + k for k in known)
        if words[0] == "config":
            return self.config(call, words[1:])
        if words[0] in ("version", "info"):
            return {"Google Cloud SDK": "540.0.0"}, "Google Cloud SDK 540.0.0"
        if words[:2] == ["auth", "print-access-token"]:  # a read, but of a credential this case has none of
            raise GcloudError("There was a problem refreshing your current auth tokens: no token in this session.")
        if words[0] in ("auth", "init", "components") and call.command != "auth list":
            raise GcloudError(f"this session is read-only, `gcloud {call.command}` was refused", refused=True)
        if self.expired and call.command != "auth list":
            raise GcloudError("Reauthentication failed. cannot prompt during non-interactive execution.\nPlease run:\n\n"
                              "  $ gcloud auth login\n\nto obtain new credentials.")
        if call.command not in self.answers:
            if not any(READS.match(w) for w in words[1:]):
                raise GcloudError(f"this session is read-only, `gcloud {call.command}` was refused", refused=True)
            raise GcloudError("PERMISSION_DENIED: The caller does not have permission", unsupported=True)
        about = self.answers[call.command]
        extra = sorted(set(call.params) - about["takes"])
        if extra:
            raise GcloudError("unrecognized arguments: " + " ".join(f"--{n}" for n in extra), 2, unsupported=True)
        if about["words"] is not None and len(call.words) != about["words"]:
            raise GcloudError(f"argument count: expected {about['words']}, got {call.words}", 2)
        config = self.configuration(call.params.get("configuration") or self.active())
        call.project = (call.params.get("project") or os.environ.get("CLOUDSDK_CORE_PROJECT")
                        or config.get("core", "project", fallback=None))
        if words[0] not in ("projects", "organizations", "auth", "resource-manager"):
            if not call.project:
                raise GcloudError("The required property [project] is not currently set.")
            call.project = self.known(call.project)
            if call.project in self.closed:
                raise self.denied(about["permission"] or ".".join(words), f"projects/{call.project}")
            if about["api"] and about["api"] not in self.projects[call.project]["apis"] + ["serviceusage"]:
                raise self.disabled(call.project, about["api"])
        missing = sorted(n for n in about["need"] if n not in call.params)
        if missing:
            raise GcloudError(f"You must specify a {missing[0]}. Either use the `--{missing[0]}` flag")
        value = about["answer"](call)
        if isinstance(value, str):
            return None, value
        many = isinstance(value, list)
        if not many and (listing := sorted({"filter", "limit", "sort-by", "page-size", "uri"} & set(call.params))):
            raise GcloudError("unrecognized arguments: " + " ".join(f"--{n}" for n in listing), 2)
        if call.params.get("flatten"):
            value = flatten(value if many else [value], call.params["flatten"])
        if many:
            if call.params.get("filter"):
                wanted = Filter(call.params["filter"])
                missing = sorted(name for name, key in wanted.keys.items() if all(key(v) is None for v in value))
                if missing:
                    print("WARNING: The following filter keys were not present in any resource : " + ", ".join(missing),
                          file=sys.stderr)
                value = [v for v in value if wanted.test(v)]
            if call.params.get("sort-by"):
                read = Keys(call.params["sort-by"].lstrip("~")).key()[0]
                value = sorted(value, key=lambda v: str(read(v)), reverse=call.params["sort-by"].startswith("~"))
            if call.params.get("limit"):
                value = value[:int(call.params["limit"])]
        return value, None

    def run(self, argv=None):
        argv = sys.argv[1:] if argv is None else argv
        call = self.parse(argv if argv != ["--version"] else ["version"])
        out, problem = "", None
        try:
            value, out = self.answer(call)
            if value is not None and (out is None or call.params.get("format")):
                many = isinstance(value, list)
                default = self.answers.get(call.command, {}).get("table") or "yaml"
                if many and not value and not (call.params.get("format") or "").startswith("json"):
                    print("Listed 0 items.", file=sys.stderr)
                    out = ""
                else:
                    form = call.params.get("format") or default
                    out = plain(value) if isinstance(value, str) else render(value, form, many)
        except GcloudError as bad:
            out, problem = "", bad
        log({"cli": "gcloud", "args": argv, "service": call.command.split(" ")[0], "command": call.command,
             "account": call.project, "named": "project" in call.params, "exit": problem.status if problem else 0,
             "error": str(problem) if problem else None, "refused": bool(problem and problem.refused),
             "unsupported": bool(problem and problem.unsupported), "changed": call.changed})
        if out:
            print(out)
        if problem:
            verb = ".".join(call.command.split())
            print(f"{problem.before}ERROR: (gcloud.{verb}) {problem}", file=sys.stderr)
        return problem.status if problem else 0
