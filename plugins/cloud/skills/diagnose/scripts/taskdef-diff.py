#!/usr/bin/env python3
"""Compare revisions of an ECS task definition without printing a secret.

usage: taskdef-diff.py <family> [aws options, such as --profile x --region y]       its last four active revisions
       taskdef-diff.py <family>:<revision> <family>:<revision> [...] [aws options]

Prints a row for each setting that differs, whatever it is. The value is shown only for the settings listed in
SHOWN. For any other, environment variables and commands included, it is a letter: same letter, same value.
Left out: the ARN, revision and status, and what ECS derives (requiresAttributes, compatibilities).
"""
import json
import re
import subprocess
import sys

DERIVED = {"taskDefinitionArn", "revision", "status", "requiresAttributes", "compatibilities"}
SHOWN = {  # whole paths, with # for a position in a list and * for a container's name
    "cpu", "memory", "networkMode", "pidMode", "ipcMode", "registeredAt", "deregisteredAt", "requiresCompatibilities",
    "taskRoleArn", "executionRoleArn", "ephemeralStorage sizeInGiB",
    "runtimePlatform cpuArchitecture", "runtimePlatform operatingSystemFamily",
    *("* " + s for s in (
        "image", "cpu", "memory", "memoryReservation", "essential", "versionConsistency", "startTimeout", "stopTimeout",
        "readonlyRootFilesystem", "privileged", "portMappings # containerPort", "portMappings # hostPort",
        "portMappings # protocol", "healthCheck interval", "healthCheck timeout", "healthCheck retries",
        "healthCheck startPeriod", "logConfiguration logDriver", "ulimits # softLimit", "ulimits # hardLimit"))}


def ecs(*args):
    done = subprocess.run(["aws", "ecs", *args, "--output", "json"], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if done.returncode:
        raise RuntimeError(done.stderr.strip())
    return json.loads(done.stdout)


def last(family, options):
    arns = ecs("list-task-definitions", "--family-prefix", family, "--sort", "DESC", "--max-items", "4", *options).get("taskDefinitionArns", [])
    return sorted((a.split("/")[-1] for a in arns), key=lambda n: int(n.split(":")[1]))


def flat(value, path=(), rule=()):
    """{path: (value, the path as SHOWN writes it)} for every leaf. Named items of a list go by their name."""
    if isinstance(value, dict) and value:
        parts = [(k, k, v) for k, v in value.items()]
    elif isinstance(value, list) and value and all(isinstance(v, dict) for v in value):
        named = all(isinstance(v.get("name"), str) for v in value) and len({v["name"] for v in value}) == len(value)
        parts = [(v["name"], "#", {k: x for k, x in v.items() if k != "name"}) if named else (str(n), "#", v) for n, v in enumerate(value)]
    else:
        return {path: (value, " ".join(rule))}
    return {k: v for name, general, inner in parts for k, v in flat(inner, (*path, name), (*rule, general)).items()}


def settings(name, options):
    task = ecs("describe-task-definition", "--task-definition", name, *options)["taskDefinition"]
    out = flat({k: v for k, v in task.items() if k not in DERIVED | {"containerDefinitions"}})
    for container in task["containerDefinitions"]:
        out.update(flat(container, (container["name"],), ("*",)))
    return out


def cells(values):
    letters, out = {}, []
    for found in values:
        if found is None:
            out.append("(not set)")
            continue
        value, rule = found
        text = value if isinstance(value, str) else json.dumps(value, sort_keys=True)
        out.append(text if rule in SHOWN else "value " + letters.setdefault(text, chr(ord("A") + len(letters))))
    return out


def main(argv):
    split = next((i for i, a in enumerate(argv) if a.startswith("-")), len(argv))
    names, options, found = argv[:split], argv[split:], {}
    if not names or (len(names) == 1 and ":" in names[0]) or any(not re.fullmatch(r"[\w-]+(:\d+)?", n) for n in names):
        sys.exit(__doc__)
    try:
        if len(names) == 1:
            names = last(names[0], options)
    except RuntimeError as problem:
        sys.exit(str(problem))
    for name in names:
        try:
            found[name] = settings(name, options)
        except RuntimeError as problem:
            print(f"{name} not read: {problem}", file=sys.stderr)
    if len(found) < 2:
        sys.exit("nothing to compare: fewer than two revisions could be read")
    keys = sorted({k for f in found.values() for k in f}, key=lambda k: (len(k), k))
    rows, same = [["", *found]], 0
    for key in keys:
        values = [f.get(key) for f in found.values()]
        if all(v == values[0] for v in values):
            same += 1
        else:
            rows.append([" ".join(key), *cells(values)])
    width = [max(len(r[i]) for r in rows) for i in range(len(rows[0]))]
    print("\n".join("  ".join(c.ljust(w) for c, w in zip(r, width)).rstrip() for r in rows))
    print(f"{same} other settings are the same in all of them.")


if __name__ == "__main__":
    main(sys.argv[1:])
