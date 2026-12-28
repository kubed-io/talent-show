"""The commands the azure and gcp skills show, run as written against their cases' stand-ins, in bash and in zsh."""
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

SKILLS = Path(__file__).resolve().parents[2] / "plugins/cloud/skills"
SHELLS = [s for s in ("bash", "zsh") if shutil.which(s)]


def run(shell, skill, case, script, folder):
    subprocess.run(["bash", SKILLS / skill / "evals" / case / "place-files.sh"], cwd=folder, check=True,
                   env={**os.environ, "STANDINS_FIRST_ON_PATH": "yes"})
    env = {"HOME": f"{folder}/home", "PATH": f"{folder}/bin:/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    return subprocess.run([shutil.which(shell), "-c", script], cwd=folder, env=env, capture_output=True, text=True).stdout


def blocks(skill):
    return re.findall(r"```bash\n(.*?)```", (SKILLS / skill / "SKILL.md").read_text(), re.S)


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_names_in_every_subscription(shell, tmp_path):
    out = run(shell, "azure", "payments-key-old-apps", blocks("azure")[0], tmp_path)
    assert all(name in out for name in ("order-worker", "settlement-run", "partner-gateway", "PAYMENTS_API_KEY"))
    assert "payments-key" not in out and "password" not in out


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_what_uses_an_address(shell, tmp_path):
    out = run(shell, "gcp", "old-database-callers", blocks("gcp")[0].replace("<address>", "10.20.0.5"), tmp_path)
    assert [line.split("\t") for line in out.splitlines() if "\t" in line] == [
        ["returns-api", "europe-west1"], ["nightly-export", "us-central1"], ["partner-feed", "us-central1"],
        ["reporting-1", "us-central1-b"]]
    assert "password" not in out


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_variables_and_their_secrets(shell, tmp_path):
    out = run(shell, "gcp", "old-database-callers", blocks("gcp")[1].replace("<id>", "example-shop-prod"), tmp_path)
    assert "DATABASE_PASSWORD" in out and "billing-database-url" in out
    assert "10.20." not in out and "example-db-password" not in out


def test_describe_flattens_and_takes_no_filter(tmp_path):
    env = "spec.template.spec.containers"
    describe = "gcloud run services describe returns-api --region europe-west1"
    out = run("bash", "gcp", "old-database-callers", f"""{describe} --flatten='{env}[].env[]' --format='value({env}.env.name)'
        {describe} --filter='{env}.env.value:10.20.0.5' --format='value(metadata.name)'; echo "status $?" """, tmp_path)
    assert out.split() == ["LOG_LEVEL", "DATABASE_URL", "status", "2"]
