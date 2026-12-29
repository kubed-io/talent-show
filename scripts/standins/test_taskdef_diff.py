"""The diagnose skill's taskdef-diff.py names every setting that changed, and never shows what may be a secret."""
import json
import os
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "plugins/cloud/skills/diagnose/scripts/taskdef-diff.py"
AWS = """#!%s
import json, sys
name = sys.argv[sys.argv.index("--task-definition") + 1]
tasks = json.load(open(%r))
if name not in tasks:
    sys.exit("Unable to describe task definition.")
print(json.dumps({"taskDefinition": tasks[name]}))
"""


def task(r, **more):
    """A definition where everything that can hold a secret holds one, different in each revision."""
    s = f"hunter{r}"
    return {
        "taskDefinitionArn": f"arn:x:{r}", "revision": r, "memory": str(512 * r), "volumes": [{"name": "data", "efsVolumeConfiguration": {"fileSystemId": f"fs-{r}"}},
            {"name": "win", "dockerVolumeConfiguration": {"driverOpts": {"cpu": s}}}],
        "proxyConfiguration": {"type": "APPMESH", "properties": [{"name": "cpu", "value": s}]},
        "containerDefinitions": [{
            "name": "app", "image": "app:stable", "command": ["--password", s], "entryPoint": ["run", s], "memory": 256 * r,
            "environment": [{"name": "WORKERS", "value": str(r)}, {"name": "DB_PW", "value": f"12345{r}"}, {"name": "memory", "value": s},
                            {"name": "SAME", "value": "same-value"}],
            "secrets": [{"name": "TOKEN", "valueFrom": f"arn:{s}"}], "dockerLabels": {"image": s},
            "portMappings": [{"containerPort": 8000 + r, "protocol": "tcp"}],
            "healthCheck": {"command": ["CMD", s], "interval": 10 * r},
            "logConfiguration": {"logDriver": "splunk", "options": {"cpu": s}, "secretOptions": [{"name": "splunk-token", "valueFrom": s}]},
            "somethingNew": {"image": s}}], **more}


def diff(folder, tasks, *names):
    (folder / "tasks.json").write_text(json.dumps(tasks))
    aws = folder / "aws"
    aws.write_text(AWS % (sys.executable, str(folder / "tasks.json")))
    aws.chmod(0o755)
    return subprocess.run([sys.executable, str(SCRIPT), *names], env={**os.environ, "PATH": str(folder)}, capture_output=True, text=True)


def rows(out):
    lines = out.splitlines()
    return {line.split("  ")[0]: [c.strip() for c in line.split("  ")[1:] if c.strip()] for line in lines[1:-1]}


def test_every_change_is_named_and_only_listed_settings_are_shown(tmp_path):
    out = diff(tmp_path, {"app:1": task(1), "app:2": task(2)}, "app:1", "app:2").stdout
    assert not [s for s in ("hunter", "12345", "same-value") if s in out]
    letters = ["value A", "value B"]
    assert rows(out) == {
        "memory": ["512", "1024"], "app memory": ["256", "512"], "app portMappings 0 containerPort": ["8001", "8002"], "app healthCheck interval": ["10", "20"],
        **{k: letters for k in (
            "volumes data efsVolumeConfiguration fileSystemId", "volumes win dockerVolumeConfiguration driverOpts cpu", "proxyConfiguration properties cpu value",
            "app command", "app entryPoint", "app environment WORKERS value", "app environment DB_PW value", "app environment memory value",
            "app secrets TOKEN valueFrom", "app dockerLabels image", "app healthCheck command", "app logConfiguration options cpu",
            "app logConfiguration secretOptions splunk-token valueFrom", "app somethingNew image")}}


def test_a_value_that_comes_back_gets_its_letter_back(tmp_path):
    first, third = task(1), task(1)
    assert rows(diff(tmp_path, {"app:1": first, "app:2": task(2), "app:3": third}, "app:1", "app:2", "app:3").stdout)[
        "app environment WORKERS value"] == ["value A", "value B", "value A"]


def test_a_setting_only_one_has_is_a_change(tmp_path):
    out = diff(tmp_path, {"app:1": task(1), "app:2": task(1, pidMode="task")}, "app:1", "app:2").stdout
    assert rows(out) == {"pidMode": ["(not set)", "task"]}


def test_one_readable_revision_is_nothing_to_compare(tmp_path):
    done = diff(tmp_path, {"app:1": task(1)}, "app:1", "app:9")
    assert done.returncode and "nothing to compare" in done.stderr


@pytest.mark.parametrize("args", [[], ["--region", "x", "app"], ["app:1"]])
def test_a_wrong_call_prints_the_usage(tmp_path, args):
    done = diff(tmp_path, {}, *args)
    assert done.returncode and "usage:" in done.stderr
