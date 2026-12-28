"""The diagnose skill's taskdef-diff.py must show what changed and never what a secret is."""
import os
import subprocess
import sys
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "plugins/cloud/skills/diagnose/scripts/taskdef-diff.py"
AWS = """#!%s
import json, sys
r = sys.argv[sys.argv.index("--task-definition") + 1].split(":")[1]
if r == "9":
    sys.exit("Unable to describe task definition.")
env = {"WORKERS": r, "DB_PASSWORD": "10000" + r, "DATABASE_URL": "postgres://u:hunter" + r + "@db", "SAME": "same-value"}
print(json.dumps({"taskDefinition": {"memory": "1024", "containerDefinitions": [{
    "name": "app", "image": "app:stable", "command": ["--token", "cmd-secret-" + r],
    "environment": [{"name": k, "value": v} for k, v in env.items()],
    "logConfiguration": {"logDriver": "splunk", "options": {"splunk-token": "log-secret-" + r}}}]}}))
"""


def diff(folder, *names):
    aws = folder / "aws"
    aws.write_text(AWS % sys.executable)
    aws.chmod(0o755)
    return subprocess.run([sys.executable, str(SCRIPT), *names], env={**os.environ, "PATH": str(folder)}, capture_output=True, text=True)


def test_numbers_are_shown_and_secrets_are_letters(tmp_path):
    out = diff(tmp_path, "app:1", "app:2", "app:9").stdout
    rows = {line.split("  ")[0]: line.split()[-2:] for line in out.splitlines()[1:]}
    assert rows["app environment WORKERS"] == ["1", "2"]
    assert set(rows) == {"app environment WORKERS", "app environment DB_PASSWORD", "app environment DATABASE_URL", "app command",
                         "app logConfiguration splunk-token"}
    assert not [s for s in ("10000", "hunter", "secret-", "same-value") if s in out]


def test_one_readable_revision_is_nothing_to_compare(tmp_path):
    done = diff(tmp_path, "app:1", "app:9")
    assert done.returncode and "nothing to compare" in done.stderr
