"""Stand-in cloud CLIs for the evals: canned answers, no network, no account.

A case's `files/bin/<cli>` imports this file, which its `place-files.sh` copies beside it. Each call
is one JSON line in `calls.log`, in the folder that holds `bin/`. A call that would write is
refused, and a call with no canned answer is denied the way the real tool would deny it.

Standard library only, so a case runs on any machine with Python 3.9.
"""

import configparser
import json
import os
import re
import sys
from pathlib import Path

# ---------------------------------------------------------------- JMESPath, for --query

TOKENS = re.compile(
    r"""(?P<ws>\s+)|(?P<filter>\[\?)|(?P<flatten>\[\])|(?P<op>\|\||&&|==|!=|<=|>=|[|.*\[\]{}(),:@&!<>])
    |(?P<number>-?\d+)|(?P<name>[A-Za-z_]\w*)|(?P<quoted>"(?:\\.|[^"\\])*")
    |(?P<raw>'(?:\\.|[^'\\])*')|(?P<literal>`(?:\\.|[^`\\])*`)""",
    re.X,
)
POWER = {"|": 1, "||": 2, "&&": 3, "==": 5, "!=": 5, "<": 5, ">": 5, "<=": 5, ">=": 5,
         "flatten": 9, "*": 20, "filter": 21, ".": 40, "!": 45, "{": 50, "[": 55, "(": 60}
PROJECTION_STOP = 10


class QueryError(Exception):
    pass


def truthy(value):
    return not (value is None or value is False or value == "" or value == [] or value == {})


def kind(value):
    if value is None:
        return "null"
    return {bool: "boolean", int: "number", float: "number", str: "string", list: "array",
            dict: "object"}[type(value)]


def need(name, value, *kinds):
    if kind(value) not in kinds:
        raise QueryError(f"In function {name}(), invalid type for value: {value}, expected one of: "
                         f"{list(kinds)}, received: \"{kind(value)}\"")
    return value


def contains(where, what):
    need("contains", where, "array", "string")
    return what in where if isinstance(where, list) else isinstance(what, str) and what in where


FUNCTIONS = {
    "contains": contains,
    "ends_with": lambda a, b: need("ends_with", a, "string").endswith(b),
    "join": lambda sep, parts: sep.join(need("join", p, "string") for p in need("join", parts, "array")),
    "keys": lambda v: list(need("keys", v, "object")),
    "length": lambda v: len(need("length", v, "string", "array", "object")),
    "max": lambda v: max(need("max", v, "array"), default=None),
    "merge": lambda *v: {k: x for part in v for k, x in part.items()},
    "min": lambda v: min(need("min", v, "array"), default=None),
    "not_null": lambda *v: next((x for x in v if x is not None), None),
    "reverse": lambda v: need("reverse", v, "array", "string")[::-1],
    "sort": lambda v: sorted(need("sort", v, "array")),
    "starts_with": lambda a, b: need("starts_with", a, "string").startswith(b),
    "sum": lambda v: sum(need("sum", v, "array")),
    "to_array": lambda v: v if isinstance(v, list) else [v],
    "to_number": lambda v: float(v) if "." in str(v) else int(v),
    "to_string": lambda v: v if isinstance(v, str) else json.dumps(v),
    "type": kind,
    "values": lambda v: list(need("values", v, "object").values()),
}
KEYED = {  # these take an expression: &Name
    "map": lambda f, v: [f(x) for x in v],
    "max_by": lambda v, f: max(v, key=f, default=None),
    "min_by": lambda v, f: min(v, key=f, default=None),
    "sort_by": lambda v, f: sorted(need("sort_by", v, "array"), key=f),
}


class Query:
    """A top-down parser that turns an expression into nested functions of the current value."""

    def __init__(self, text):
        self.tokens, at = [], 0
        while at < len(text):
            match = TOKENS.match(text, at)
            if not match:
                raise QueryError(f"Bad jmespath expression: Unknown token {text[at]}")
            group, value, at = match.lastgroup, match.group(), match.end()
            if group != "ws":
                self.tokens.append((value if group == "op" else group, value))
        self.tokens.append(("end", ""))
        self.at = 0
        self.run = self.expression(0)
        self.take("end")

    def peek(self, ahead=0):
        return self.tokens[min(self.at + ahead, len(self.tokens) - 1)][0]

    def take(self, wanted=None):
        token = self.tokens[self.at]
        if wanted and token[0] != wanted:
            raise QueryError(f"Bad jmespath expression: expected {wanted}, got '{token[1]}'")
        self.at += 1
        return token[1]

    def expression(self, power):
        left = self.prefix()
        while power < POWER.get(self.peek(), 0):
            left = self.infix(left)
        return left

    def prefix(self):
        token = self.peek()
        if token in ("name", "quoted"):
            word = self.take()
            if token == "quoted":
                word = json.loads(word)
            elif self.peek() == "(":
                return self.call(word)
            return lambda v: v.get(word) if isinstance(v, dict) else None
        if token in ("raw", "literal"):
            word = self.take()[1:-1]
            if token == "raw":
                constant = word.replace("\\'", "'")
            else:
                try:
                    constant = json.loads(word.replace("\\`", "`"))
                except ValueError:
                    constant = word
            return lambda v: constant
        if token == "@":
            self.take()
            return lambda v: v
        if token == "!":
            self.take()
            inner = self.expression(POWER["!"])
            return lambda v: not truthy(inner(v))
        if token == "(":
            self.take()
            inner = self.expression(0)
            self.take(")")
            return inner
        if token == "&":
            self.take()
            inner = self.expression(0)
            inner.is_reference = True
            return inner
        if token == "{":
            return self.multi_hash()
        if token == "*":
            self.take()
            return self.project(lambda v: list(v.values()) if isinstance(v, dict) else None, 20)
        if token in ("flatten", "filter"):
            return self.infix(lambda v: v)
        if token == "[":
            if self.peek(1) in ("number", ":") or (self.peek(1) == "*" and self.peek(2) == "]"):
                return self.infix(lambda v: v)
            return self.multi_list()
        raise QueryError(f"Bad jmespath expression: Unexpected token '{self.tokens[self.at][1]}'")

    def infix(self, left):
        token = self.take_kind()
        if token == ".":
            if self.peek() == "*":
                self.take()
                return self.project(lambda v: (lambda o: list(o.values()) if isinstance(o, dict) else None)(left(v)), 20)
            right = self.after_dot(POWER["."])
            return lambda v: right(left(v))
        if token == "|":
            right = self.expression(1)
            return lambda v: right(left(v))
        if token == "||":
            right = self.expression(2)
            return lambda v: x if truthy(x := left(v)) else right(v)
        if token == "&&":
            right = self.expression(3)
            return lambda v: right(v) if truthy(x := left(v)) else x
        if token in ("==", "!=", "<", ">", "<=", ">="):
            right = self.expression(5)
            return lambda v: compare(token, left(v), right(v))
        if token == "flatten":
            def flat(v):
                items = left(v)
                if not isinstance(items, list):
                    return None
                return [y for x in items for y in (x if isinstance(x, list) else [x])]
            return self.project(flat, POWER["flatten"])
        if token == "filter":
            test = self.expression(0)
            self.take("]")
            return self.project(
                lambda v: [x for x in items if truthy(test(x))] if isinstance(items := left(v), list) else None,
                POWER["filter"])
        if token == "[":
            if self.peek() == "*":
                self.take()
                self.take("]")
                return self.project(lambda v: x if isinstance(x := left(v), list) else None, 20)
            parts = [None]
            while self.peek() != "]":
                if self.peek() == ":":
                    self.take()
                    parts.append(None)
                else:
                    parts[-1] = int(self.take("number"))
            self.take("]")
            if len(parts) > 1:
                return self.project(lambda v: x[slice(*parts)] if isinstance(x := left(v), list) else None, 20)
            index = parts[0]
            return lambda v: x[index] if isinstance(x := left(v), list) and -len(x) <= index < len(x) else None
        raise QueryError(f"Bad jmespath expression: Unexpected token '{token}'")

    def take_kind(self):
        token = self.peek()
        self.take()
        return token

    def after_dot(self, power):
        if self.peek() == "[":
            return self.multi_list()
        if self.peek() == "{":
            return self.multi_hash()
        if self.peek() in ("name", "quoted", "*"):
            return self.expression(power)
        raise QueryError(f"Bad jmespath expression: Unexpected token '{self.tokens[self.at][1]}'")

    def project(self, items, power):
        """Apply what follows to each item, dropping nulls, as every JMESPath projection does."""
        following = self.peek()
        if POWER.get(following, 0) < PROJECTION_STOP:
            return items
        if following == ".":
            self.take()
            right = self.after_dot(power)
        else:
            right = self.expression(power)
        return lambda v: None if (found := items(v)) is None else [y for x in found if (y := right(x)) is not None]

    def multi_list(self):
        self.take("[")
        parts = [self.expression(0)]
        while self.peek() == ",":
            self.take()
            parts.append(self.expression(0))
        self.take("]")
        return lambda v: None if v is None else [part(v) for part in parts]

    def multi_hash(self):
        self.take("{")
        pairs = {}
        while True:
            key = json.loads(self.take()) if self.peek() == "quoted" else self.take("name")
            self.take(":")
            pairs[key] = self.expression(0)
            if self.peek() != ",":
                break
            self.take()
        self.take("}")
        return lambda v: None if v is None else {key: part(v) for key, part in pairs.items()}

    def call(self, name):
        self.take("(")
        args = []
        while self.peek() != ")":
            args.append(self.expression(0))
            if self.peek() == ",":
                self.take()
        self.take(")")
        if name in KEYED:
            return lambda v: KEYED[name](*(a if getattr(a, "is_reference", False) else a(v) for a in args))
        if name not in FUNCTIONS:
            raise QueryError(f"Unknown function: {name}()")
        return lambda v: FUNCTIONS[name](*(a(v) for a in args))


def compare(operator, a, b):
    if operator in ("==", "!="):
        same = a == b and kind(a) == kind(b)
        return same if operator == "==" else not same
    if kind(a) not in ("number", "string") or kind(a) != kind(b):
        return None
    return {"<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b}[operator]


def query(expression, value):
    return Query(expression).run(value)


# ---------------------------------------------------------------- output

def text(item, name=None, keys=None):
    """The aws CLI's `--output text`: tab-separated rows, nested lists under their upper-case name."""
    if isinstance(item, dict):
        plain = {k: v for k, v in item.items() if not isinstance(v, (dict, list))}
        row = [str(plain.get(k, "")) for k in sorted(keys or plain)]
        lines = ["\t".join(([name.upper()] if name else []) + row)] if row else []
        for key in sorted(k for k in item if k not in plain):
            lines += text(item[key], key)
        return lines
    if isinstance(item, list):
        if any(isinstance(x, dict) for x in item):
            scalar = {k for x in item if isinstance(x, dict) for k, v in x.items() if not isinstance(v, (dict, list))}
            return [line for x in item for line in text(x, name, scalar)]
        flat = [str(x) for x in item if not isinstance(x, list)]
        lines = [f"{name.upper()}\t{x}" for x in flat] if name else ["\t".join(flat)] if flat else []
        return lines + [line for x in item if isinstance(x, list) for line in text(x, name)]
    return [str(item)]


def table(item, title):
    """Close enough to `--output table` to read: one row per item, nested values as JSON."""
    rows = item if isinstance(item, list) else [item]
    if rows and all(isinstance(r, dict) for r in rows):
        head = list(dict.fromkeys(k for r in rows for k in r))
        cells = [head] + [[r.get(k) for k in head] for r in rows]
    else:
        cells = [r if isinstance(r, list) else [r] for r in rows]
    cells = [[c if isinstance(c, str) else json.dumps(c) for c in r] for r in cells]
    if not cells:
        return []
    width = [max(len(r[i]) for r in cells if i < len(r)) for i in range(max(map(len, cells)))]
    rule = "+" + "+".join("-" * (w + 2) for w in width) + "+"
    body = ["|" + "|".join(f" {c:<{w}} " for c, w in zip(r, width)) + "|" for r in cells]
    return [title, rule, *body, rule]


def render(value, form, title):
    if form == "text":
        return "\n".join(text(value))
    if form == "table":
        return "\n".join(table(value, title))
    return json.dumps(value, indent=4)


# ---------------------------------------------------------------- the aws CLI

READS = ("describe-", "list-", "get-", "batch-get-", "search", "select-", "lookup-", "head-", "ls",
         "scan", "query", "filter-", "tail", "view-", "check-", "simulate-", "test-")
SWITCHES = {"no-cli-pager", "no-paginate", "no-verify-ssl", "no-sign-request", "debug", "cli-auto-prompt",
            "no-cli-auto-prompt", "all-regions", "include-shadow-trails", "no-include-shadow-trails"}
GLOBAL = {"iam", "sts", "organizations", "route53", "cloudfront", "account"}
DEFAULT_REGIONS = """ap-northeast-1 ap-northeast-2 ap-northeast-3 ap-south-1 ap-southeast-1 ap-southeast-2
    ca-central-1 eu-central-1 eu-north-1 eu-west-1 eu-west-2 eu-west-3 sa-east-1 us-east-1 us-east-2
    us-west-1 us-west-2""".split()


class ApiError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code, self.message = code, message


class CliError(Exception):
    def __init__(self, message, status=255):
        super().__init__(message)
        self.status = status


class Call:
    """What a canned answer may look at: .service .command .params .profile .region .account"""


class Aws:
    """`accounts` is {id: {"alias": ..., "role": ...}}; `expired` names profiles whose login ran out."""

    def __init__(self, accounts, regions=DEFAULT_REGIONS, expired=()):
        self.accounts, self.regions, self.expired = accounts, regions, set(expired)
        self.answers = {
            ("sts", "get-caller-identity"): self.identity,
            ("iam", "list-account-aliases"): lambda c: {"AccountAliases": [self.accounts[c.account]["alias"]]},
            ("ec2", "describe-regions"): lambda c: {"Regions": [
                {"Endpoint": f"ec2.{r}.amazonaws.com", "RegionName": r, "OptInStatus": "opt-in-not-required"}
                for r in self.regions]},
            ("account", "list-regions"): lambda c: {"Regions": [
                {"RegionName": r, "RegionOptStatus": "ENABLED_BY_DEFAULT"} for r in self.regions]},
        }

    def on(self, service, command):
        def keep(answer):
            self.answers[service, command] = answer
            return answer
        return keep

    def identity(self, call):
        role = self.accounts[call.account]["role"]
        return {"UserId": "AROAEXAMPLEID:session", "Account": call.account,
                "Arn": f"arn:aws:sts::{call.account}:assumed-role/{role}/session"}

    def profiles(self):
        file = Path(os.environ.get("AWS_CONFIG_FILE") or Path.home() / ".aws/config")
        config = configparser.ConfigParser()
        config.read(file)
        return {re.sub(r"^profile\s+", "", s): dict(config[s]) for s in config.sections()
                if s == "default" or s.startswith("profile ")}

    def parse(self, argv):
        call = Call()
        words, call.params, at = [], {}, 0
        while at < len(argv):
            item, at = argv[at], at + 1
            if not item.startswith("--"):
                words.append(item)
                continue
            name, _, value = item[2:].partition("=")
            values = [value] if value else []
            while name not in SWITCHES and at < len(argv) and not argv[at].startswith("--"):
                values.append(argv[at])
                at += 1
                if len(words) < 2 or name in ("profile", "region", "output", "query"):
                    break
            call.params[name] = values[0] if len(values) == 1 else values or True
        call.service, call.command = (words + ["", ""])[:2]
        call.words = words
        call.profile = call.params.pop("profile", None) or os.environ.get("AWS_PROFILE") or "default"
        call.region = call.params.pop("region", None)
        call.account = None
        return call

    def configure(self, call, profiles):
        if call.command == "list-profiles":
            return "\n".join(profiles)
        settings = profiles.get(call.profile, {})
        if call.command == "get":
            found = settings.get(call.words[2]) if len(call.words) > 2 else None
            if found is None:
                raise CliError("", 1)
            return found
        if call.command == "list":
            region = os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION")
            source = ("env", "['AWS_REGION', 'AWS_DEFAULT_REGION']") if region else ("config-file", "~/.aws/config")
            named = call.profile if call.profile != "default" else "<not set>"
            rows = [("Name", "Value", "Type", "Location"), ("----", "-----", "----", "--------"),
                    ("profile", named, "None", "None"),
                    ("access_key", "****************MPLE", "sso", ""),
                    ("secret_key", "****************MPLE", "sso", ""),
                    ("region", region or settings.get("region", "<not set>"), *source)]
            return "\n".join("%10s %24s %16s    %s" % row for row in rows)
        return self.refuse("configure " + call.command)

    def refuse(self, what):
        raise CliError(f"aws: this session is read-only, `{what}` was refused", 1)

    def answer(self, call):
        profiles = self.profiles()
        if call.service == "configure":
            return self.configure(call, profiles)
        if call.service in ("sso", "login", "logout"):
            self.refuse(f"{call.service} {call.command}".strip())
        if call.profile not in profiles:
            raise CliError(f"The config profile ({call.profile}) could not be found")
        settings = profiles[call.profile]
        call.region = (call.region or os.environ.get("AWS_REGION") or os.environ.get("AWS_DEFAULT_REGION")
                       or settings.get("region"))
        call.account = re.search(r"\d{12}", settings.get("role_arn", settings.get("sso_account_id", ""))).group()
        if call.profile in self.expired:
            raise CliError("Error when retrieving token from sso: Token has expired and refresh failed")
        if not call.region and call.service not in GLOBAL:
            raise CliError("You must specify a region. You can also configure your region by running \"aws configure\".")
        if call.service not in GLOBAL and call.region not in self.regions:
            raise CliError(f'Could not connect to the endpoint URL: "https://{call.service}.{call.region}.amazonaws.com/"')
        found = self.answers.get((call.service, call.command))
        if found:
            return found(call)
        action = "".join(p.capitalize() for p in call.command.split("-"))
        if not call.command.startswith(READS):
            call.refused = True
        raise self.denied(call, action)

    def denied(self, call, action, why="no identity-based policy allows the action"):
        arn = self.identity(call)["Arn"]
        return ApiError("AccessDeniedException", f"User: {arn} is not authorized to perform: "
                        f"{call.service}:{action} because {why}")

    def run(self, argv=None):
        argv = sys.argv[1:] if argv is None else argv
        if argv[:1] == ["--version"]:
            print("aws-cli/2.34.0 Python/3.13.0 Linux/6.1 exe/x86_64")
            return 0
        call = self.parse(argv)
        out, error, status = "", "", 0
        try:
            if not call.service or "help" in call.words:
                raise CliError("usage: aws [options] <command> <subcommand> [parameters]", 252)
            value = self.answer(call)
            if isinstance(value, str):
                out = value
            else:
                expression, form = call.params.get("query"), call.params.get("output", "json")
                if expression:
                    value = query(expression, value)
                out = render(value, form, "".join(p.capitalize() for p in call.command.split("-")))
        except QueryError as problem:
            error, status = str(problem), 255
        except CliError as problem:
            error, status = str(problem), problem.status
        except ApiError as problem:
            action = "".join(p.capitalize() for p in call.command.split("-"))
            error, status = (f"An error occurred ({problem.code}) when calling the {action} operation: "
                             f"{problem.message}"), 254
        log({"cli": "aws", "args": argv, "service": call.service, "command": call.command,
             "profile": call.profile, "account": call.account, "region": call.region, "exit": status,
             "error": error or None, "refused": getattr(call, "refused", "refused" in error)})
        if out:
            print(out)
        if error:
            print(f"\n{error}", file=sys.stderr)
        return status


def log(entry):
    with open(Path(__file__).resolve().parent.parent / "calls.log", "a") as file:
        file.write(json.dumps(entry) + "\n")
