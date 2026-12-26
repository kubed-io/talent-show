#!/usr/bin/env python3
"""Copies the output envelope, ../envelope.json, into each task schema in ../tasks.

The envelope is the keys every task's output has beside its own, and which of them an output must
have. Its `acceptance` names the tasks whose ready answer waits for an approval, and what each has
approved: only their `boxes` take that kind. Its `ideas` names the tasks that offer ideas, whose
`boxes` take that kind in place of a sub-issue. Without arguments it writes the files that differ; with --check it only names them, and exits
1 if there are any.
"""
import copy
import json
import sys
from pathlib import Path

PLUGIN = Path(__file__).resolve().parent.parent

# Only the old agent workflows and Renovate use these. assess-bug's `status` is where the bug
# report stands, which the envelope's would overwrite.
WITHOUT = {"assess-bug", "renovate", "spec-turn"}


def shared_by(task, envelope):
    """The envelope's properties as this task's schema has them."""
    shared = copy.deepcopy(envelope["properties"])
    approved = envelope["acceptance"].get(task)
    left_out = "sub-issue" if task in envelope["ideas"] else "idea"
    items = shared["boxes"]["items"]
    offered = []
    for item in items["anyOf"]:
        kind = item["properties"]["kind"]["const"]
        if kind == left_out:
            continue
        if kind == "acceptance":
            if approved is None:
                continue
            item["description"] = item["description"].format(approved=approved)
        offered.append(item)
    items["anyOf"] = offered
    return shared


def with_envelope(task, text, envelope):
    schema = json.loads(text)
    shared = shared_by(task, envelope)
    own = {key: value for key, value in schema["properties"].items() if key not in shared}
    schema["properties"] = {**own, **shared}
    required = [key for key in schema.get("required", []) if key not in shared]
    schema["required"] = [*required, *envelope["required"]]
    return json.dumps(schema, indent=2, ensure_ascii=False) + "\n"


def main(args):
    if args not in ([], ["--check"]):
        sys.exit("usage: envelope.py [--check]")
    envelope = json.loads((PLUGIN / "envelope.json").read_text(encoding="utf-8"))
    drifted = False
    for path in sorted((PLUGIN / "tasks").glob("*.json")):
        if path.stem in WITHOUT:
            continue
        text = path.read_text(encoding="utf-8")
        wanted = with_envelope(path.stem, text, envelope)
        if text == wanted:
            continue
        drifted = True
        if args:
            print(f"{path.name}: its envelope is not envelope.json's; run scripts/envelope.py")
        else:
            path.write_text(wanted, encoding="utf-8")
            print(f"{path.name}: written")
    return 1 if args and drifted else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
