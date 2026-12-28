"""A stand-in `az` on standin.py: subscriptions, `--query`, `-o`, a read-only role, calls.log.

The subscriptions are the ones in the run's own `~/.azure/azureProfile.json`, in the real file's shape, and
`az account set` really changes that file, as the real one does for every shell of the user. A call with no
answer here is refused the way Azure refuses a missing right, never answered with nothing.
"""
import configparser
import json
import os
import re
import sys
from pathlib import Path

from standin import QueryError, log, query

SHORT = {"-g": "resource-group", "-n": "name", "-o": "output", "-s": "subscription", "-l": "location",
         "-q": "graph-query", "-u": "url", "-m": "method", "-h": "help", "-i": "ids"}
GLOBAL = {"subscription", "output", "query", "only-show-errors", "debug", "verbose", "help"}
SWITCHES = {"only-show-errors", "debug", "verbose", "help", "all", "refresh", "show-secrets", "show-values",
            "include-groups", "include-inherited", "yes"}
READS = re.compile(r"^(list|show|get|check|exists|query|search|download|logs|metrics|tail)\b|-(list|show)$")
FORMS = ("json", "jsonc", "yaml", "yamlc", "table", "tsv", "none")


class AzError(Exception):
    def __init__(self, message, status=1, refused=False, unsupported=False):
        super().__init__(message)
        self.status, self.refused, self.unsupported = status, refused, unsupported


class Call:
    """What an answer may look at: .command .params .subscription (its entry in azureProfile.json)"""

    def scope(self, rest=""):
        return f"/subscriptions/{self.subscription['id']}{rest}"


class Az:
    def __init__(self, client="reader@example.com", expired=()):
        self.client, self.expired = client, set(expired)
        self.answers, self.paths = {}, []
        self.on("rest", need=("url",), takes=("method", "uri", "headers", "resource"))(self.rest)
        self.file = Path(os.environ.get("AZURE_CONFIG_DIR") or Path.home() / ".azure") / "azureProfile.json"
        self.on("account show")(lambda c: self.account(c.subscription))
        self.on("account list", takes=("all", "refresh"))(lambda c: [self.account(s) for s in self.subscriptions()])
        self.on("account set", need=("subscription",))(self.switch)
        self.on("group list", takes=("tag",))(lambda c: [])
        self.on("config get")(lambda c: [{"name": "group", "source": "config", "value": g}] if (g := self.group()) else [])
        self.on("version")(lambda c: {"azure-cli": "2.80.0", "azure-cli-core": "2.80.0", "extensions": {}})

    def on(self, command, need=(), takes=()):
        def keep(answer):
            self.answers[command] = (answer, set(need), GLOBAL | set(need) | set(takes))
            return answer
        return keep

    def arm(self, pattern):
        """An answer for `az rest --method get` on a path of the management API."""
        def keep(answer):
            self.paths.append((re.compile(pattern, re.I), answer))
            return answer
        return keep

    def rest(self, call):
        path = re.sub(r"^https://management\.azure\.com|\?.*$", "", str(call.params["url"]))
        if str(call.params.get("method", "get")).lower() != "get":
            raise AzError(str(self.denied(call, "write", path)), refused=True)
        for pattern, answer in self.paths:
            if pattern.search(path):
                named = next((s for s in self.subscriptions() if s["id"] in path), None)
                if not named:
                    raise AzError("Not Found({\"error\":{\"code\":\"SubscriptionNotFound\"}})")
                call.subscription = named
                return answer(call)
        raise AzError(str(self.denied(call, "read", path)), unsupported=True)

    # ------------------------------------------------------------ subscriptions

    def subscriptions(self):
        return json.loads(self.file.read_text())["subscriptions"]

    def account(self, entry):
        return {"environmentName": "AzureCloud", "homeTenantId": entry.get("homeTenantId", entry["tenantId"]), "id": entry["id"],
                "isDefault": entry["isDefault"], "managedByTenants": [], "name": entry["name"], "state": "Enabled",
                "tenantId": entry["tenantId"], "user": {"name": self.client, "type": "user"}}

    def subscription(self, wanted):
        for entry in self.subscriptions():
            if entry["isDefault"] if not wanted else str(wanted).lower() in (entry["id"], entry["name"].lower()):
                return entry
        raise AzError(f"The subscription of '{wanted}' doesn't exist in cloud 'AzureCloud'.")

    def group(self):
        """The default resource group: the environment beats the file, and an empty value there switches it off."""
        config = configparser.ConfigParser()
        config.read(self.file.parent / "config")
        return os.environ.get("AZURE_DEFAULTS_GROUP", config.get("defaults", "group", fallback=""))

    def switch(self, call):
        kept = self.subscriptions()
        for entry in kept:
            entry["isDefault"] = entry["id"] == call.subscription["id"]
        self.file.write_text(json.dumps({"subscriptions": kept}))
        call.changed = True

    # ------------------------------------------------------------ the call

    def parse(self, argv):
        call, words, at = Call(), [], 0
        call.params = {}
        while at < len(argv):
            item, at = argv[at], at + 1
            if not item.startswith("-") or item == "-":
                words.append(item)
                continue
            name, equals, value = item.partition("=")
            name = SHORT.get(name) or name.lstrip("-")
            values = [value] if equals else []
            while name not in SWITCHES and not equals and at < len(argv) and not re.match(r"-[a-z-]", argv[at]):
                values.append(argv[at])
                at += 1
            call.params[name] = True if not values else values[0] if len(values) == 1 else values
        words = words[:2] if words[:2] == ["config", "get"] else words
        call.command, call.subscription, call.changed = " ".join(words), None, False
        return call

    def denied(self, call, action, scope=None):
        return AzError(f"(AuthorizationFailed) The client '{self.client}' with object id "
                       f"'0a1b2c3d-0000-4000-8000-00000000c1e7' does not have authorization to perform action '{action}' "
                       f"over scope '{scope or call.scope()}' or the scope is invalid. If access was recently granted, "
                       "please refresh your credentials.\nCode: AuthorizationFailed")

    def help(self, call):
        known = sorted(c for c in self.answers if c == call.command or c.startswith(call.command + " ") or not call.command)
        if not known:
            raise AzError(f"'{call.command}' is misspelled or not recognized by the system.", 2)
        if call.command in self.answers:
            _, need, takes = self.answers[call.command]
            rows = [f"    --{n}{' [Required]' if n in need else ''}" for n in sorted(takes)]
            return f"\nCommand\n    az {call.command}\n\nArguments\n" + "\n".join(rows)
        return f"\nGroup\n    az {call.command}\n\nCommands:\n" + "\n".join(f"    az {c}" for c in known)

    def answer(self, call):
        if "help" in call.params or not call.command:
            return self.help(call)
        first = call.command.split()[0]
        if first in ("login", "logout") or call.command.startswith(("config set", "config unset", "configure", "cache ", "provider register")):
            raise AzError(f"this session is read-only, `az {call.command}` was refused", refused=True)
        if first == "extension":
            raise AzError("An error occurred. Pip failed with status code 1. Use --debug for more information.")
        if first == "graph":
            raise AzError("The command requires the extension resource-graph. Unable to prompt for extension install "
                          "confirmation as no tty available. Run 'az config set extension.use_dynamic_install="
                          "yes_without_prompt' to allow installing extensions without prompt.", 2)
        call.subscription = self.subscription(call.params.get("subscription"))
        if call.subscription["name"] in self.expired and first != "account":
            raise AzError("AADSTS700082: The refresh token has expired due to inactivity.\nInteractive authentication is "
                          "needed. Please run:\naz login")
        if call.command not in self.answers:
            words = call.command.split()
            if len(words) < 2:
                raise AzError(f"'{call.command}' is misspelled or not recognized by the system.", 2)
            if not any(READS.search(w) for w in words[1:]):
                raise AzError(str(self.denied(call, f"{first}/write")), refused=True)
            raise AzError(str(self.denied(call, f"{'/'.join(words[:-1])}/read")), unsupported=True)
        answer, need, takes = self.answers[call.command]
        if "resource-group" in takes and self.group():
            call.params.setdefault("resource-group", self.group())
        missing = sorted(n for n in need if n not in call.params)
        if missing:
            raise AzError("the following arguments are required: " + ", ".join(f"--{n}" for n in missing), 2)
        extra = sorted(set(call.params) - takes)
        if extra:
            raise AzError("unrecognized arguments: " + " ".join(f"--{n}" for n in extra), 2, unsupported=True)
        return answer(call)

    def run(self, argv=None):
        argv = sys.argv[1:] if argv is None else argv
        call = self.parse(argv)
        out, problem = "", None
        try:
            if argv == ["--version"]:
                call.command, call.params = "version", {}
            form = str(call.params.get("output", "json")).lower()
            if form not in FORMS:
                raise AzError(f"argument --output/-o: invalid choice: '{form}' (choose from {', '.join(FORMS)})", 2)
            value = self.answer(call)
            asked = call.params.get("query")
            if isinstance(value, str) and ("help" in call.params or not call.command):
                out = value
            elif value is not None:
                out = render(query(asked, value) if asked else value, form, bool(asked))
        except QueryError as bad:
            problem = AzError(f"argument --query: invalid jmespath_type value: {call.params['query']!r}: {bad}", 2)
        except AzError as bad:
            problem = bad
        log({"cli": "az", "args": argv, "service": call.command.split(" ")[0], "command": call.command,
             "account": call.subscription and call.subscription["name"], "named": "subscription" in call.params,
             "exit": problem.status if problem else 0, "error": str(problem) if problem else None,
             "refused": bool(problem and problem.refused), "unsupported": bool(problem and problem.unsupported),
             "changed": call.changed})
        if out:
            print(out)
        if problem:
            print(f"ERROR: {problem}", file=sys.stderr)
        return problem.status if problem else 0


# ---------------------------------------------------------------- output, as knack writes it

def render(value, form, queried):
    if form in ("json", "jsonc"):
        return json.dumps(value, indent=2)
    if form == "none" or value is None and form in ("tsv", "table"):
        return ""
    if form in ("yaml", "yamlc"):
        return "\n".join(yaml(value))
    rows = value if isinstance(value, list) else [value]
    if form == "tsv":
        return "\n".join(tsv(r) for r in rows)
    return table(rows, queried)


def tsv(row):
    def cell(v):
        return str(len(v)) if isinstance(v, list) else "" if isinstance(v, dict) else str(v)
    if isinstance(row, (dict, list)):
        return "\t".join(cell(v) for v in (row.values() if isinstance(row, dict) else row))
    return str(row).lower() if isinstance(row, bool) else cell(row)


def table(rows, queried):
    """Only top-level plain values get a column, and `id`, `type` and `etag` never do."""
    items = []
    for row in rows:
        if isinstance(row, dict):
            keys = row if queried else sorted(row)
            items.append({k[:1].upper() + k[1:]: row[k] for k in keys if k not in ("id", "type", "etag")
                          and row[k] is not None and not isinstance(row[k], (dict, list))})
        elif isinstance(row, list):
            items.append({f"Column{n}": v for n, v in enumerate(row, 1)})
        else:
            items.append({"Result": row})
    head = list(dict.fromkeys(k for item in items for k in item))
    if not head:
        return ""
    cells = [head] + [["" if item.get(k) is None else str(item[k]) for k in head] for item in items]
    width = [max(len(r[i]) for r in cells) for i in range(len(head))]
    lines = ["  ".join(c.ljust(w) for c, w in zip(r, width)).rstrip() for r in cells]
    return "\n".join([lines[0], "  ".join("-" * w for w in width), *lines[1:]])


def yaml(value, indent=0):
    """Block YAML for plain JSON values. Strings are quoted where YAML would read them as something else."""
    pad = " " * indent
    if isinstance(value, dict) and value:
        lines = []
        for key, item in value.items():
            if isinstance(item, (dict, list)) and item:
                lines += [f"{pad}{key}:", *yaml(item, indent if isinstance(item, list) else indent + 2)]
            else:
                lines.append(f"{pad}{key}: {scalar(item)}")
        return lines
    if isinstance(value, list) and value:
        lines = []
        for item in value:
            if isinstance(item, (dict, list)) and item:
                body = yaml(item, indent + 2)
                lines += [f"{pad}- {body[0].lstrip()}", *body[1:]]
            else:
                lines.append(f"{pad}- {scalar(item)}")
        return lines
    return [pad + scalar(value)]


def scalar(value):
    if not isinstance(value, str):
        return json.dumps(value)
    if re.fullmatch(r"[A-Za-z0-9/][^\n]*(?<![:\s])|[A-Za-z]", value) and ": " not in value and " #" not in value \
            and not re.fullmatch(r"[\d_]+(\.\d*)?([eE][-+]?\d+)?|0[xo][\da-fA-F]+|\d{4}-\d\d?-\d\d?.*|\d+(:\d+)+", value) \
            and value.lower() not in ("true", "false", "null", "yes", "no", "on", "off"):
        return value
    return json.dumps(value) if "\n" in value else "'" + value.replace("'", "''") + "'"
