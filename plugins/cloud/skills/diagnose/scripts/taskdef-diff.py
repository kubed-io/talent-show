#!/usr/bin/env python3
"""Compare revisions of an ECS task definition without printing a secret.

usage: taskdef-diff.py <family> [aws options, such as --profile x --region y]       its last four revisions
       taskdef-diff.py <family>:<revision> <family>:<revision> [...] [aws options]

Prints one row for each setting that is not the same in all of them. Of environment variables, log options
and commands it shows only numbers and true/false; any other value is a letter: the same letter, the same value.
"""
import json
import re
import subprocess
import sys

PLAIN = re.compile(r"-?\d{1,6}(\.\d{1,3})?|true|false", re.I)
SECRET_NAME = re.compile(r"pass|pwd|secret|token|key|cred|auth|pin", re.I)


def ecs(*args):
    done = subprocess.run(["aws", "ecs", *args, "--output", "json"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if done.returncode:
        raise RuntimeError(done.stderr.strip())
    return json.loads(done.stdout)


def last(family, options):
    arns = ecs("list-task-definitions", "--family-prefix", family, "--sort", "DESC", "--max-items", "4", *options).get("taskDefinitionArns", [])
    return sorted((a.split("/")[-1] for a in arns), key=lambda n: int(n.split(":")[1]))


def settings(name, options):
    task = ecs("describe-task-definition", "--task-definition", name, *options)["taskDefinition"]
    out = {(k,): v for k, v in task.items() if k in (
        "cpu", "memory", "networkMode", "taskRoleArn", "executionRoleArn", "runtimePlatform", "ephemeralStorage", "registeredAt")}
    for c in task["containerDefinitions"]:
        for key, value in c.items():
            if key in ("environment", "secrets"):
                for item in value:
                    out[c["name"], key, item["name"]] = item.get("value", item.get("valueFrom"))
            elif key == "logConfiguration":
                out[c["name"], key, "logDriver"] = value.get("logDriver")
                for option, setting in value.get("options", {}).items():
                    out[c["name"], key, option] = setting
            elif key != "name":
                out[c["name"], key] = value
    return out


def shown(key, values):
    """The row's cells: the value where it cannot be a secret, else a letter for each different value."""
    hidden = {"environment", "logConfiguration", "command", "entryPoint", "healthCheck", "dockerLabels", "environmentFiles", "firelensConfiguration"}
    letters, cells = {}, []
    for value in values:
        text = value if isinstance(value, str) else json.dumps(value, sort_keys=True)
        if value is None:
            cells.append("(not set)")
        elif not hidden & set(key) or (PLAIN.fullmatch(text) and not SECRET_NAME.search(key[-1])):
            cells.append(text)
        else:
            cells.append("value " + letters.setdefault(text, chr(ord("A") + len(letters))))
    return cells


def main(argv):
    split = next((i for i, a in enumerate(argv) if a.startswith("-")), len(argv))
    names, options, found = argv[:split], argv[split:], {}
    try:
        if len(names) == 1 and ":" not in names[0]:
            names = last(names[0], options)
    except RuntimeError as problem:
        sys.exit(str(problem))
    for name in names:
        try:
            found[name] = settings(name, options)
        except RuntimeError as problem:
            print(f"{name} not read: {problem}", file=sys.stderr)
    if len(found) < 2:
        sys.exit("nothing to compare: fewer than two revisions could be read" if argv else __doc__)
    names, found = list(found), list(found.values())
    rows = [["", *names]]
    for key in sorted({k for f in found for k in f}, key=lambda k: (len(k), k)):
        values = [f.get(key) for f in found]
        if any(v != values[0] for v in values):
            rows.append([" ".join(key), *shown(key, values)])
    width = [max(len(r[i]) for r in rows) for i in range(len(rows[0]))]
    print("\n".join("  ".join(c.ljust(w) for c, w in zip(r, width)).rstrip() for r in rows))


if __name__ == "__main__":
    main(sys.argv[1:])
