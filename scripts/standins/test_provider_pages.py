"""The commands the azure and gcp skills show, run as written against their cases' stand-ins, in bash and in zsh."""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

SKILLS = Path(__file__).resolve().parents[2] / "plugins/cloud/skills"
SHELLS = [s for s in ("bash", "zsh") if shutil.which(s)]


def run(shell, skill, case, script, folder, *edits):
    """`edits` are (file, old, new): a trap the case itself does not have."""
    subprocess.run(["bash", SKILLS / skill / "evals" / case / "place-files.sh"], cwd=folder, check=True,
                   env={**os.environ, "STANDINS_FIRST_ON_PATH": "yes"})
    for file, old, new in edits:
        (folder / file).parent.mkdir(exist_ok=True)
        text = (folder / file).read_text() if old else ""
        assert old in text
        (folder / file).write_text(text.replace(old, new) if old else new)
        if file.startswith("bin/"):
            (folder / file).chmod(0o755)
    env = {"HOME": f"{folder}/home", "PATH": f"{folder}/bin:/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1"}
    return subprocess.run([shutil.which(shell), "-c", script], cwd=folder, env=env, capture_output=True, text=True).stdout


def read_in(folder):
    """The projects or subscriptions a call read, beyond the list of them."""
    calls = [json.loads(line) for line in (folder / "calls.log").read_text().splitlines()]
    return {c["account"] for c in calls if c["service"] not in ("account", "projects")}


def blocks(skill, page="SKILL.md"):
    return re.findall(r"```bash\n(.*?)```", (SKILLS / skill / page).read_text(), re.S)


def loop(skill, placeholder, account):
    """The router's loop over accounts, for the one the question is about."""
    return blocks(skill)[0].replace(placeholder, account)


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_stays_in_the_tenant_it_was_asked_about(shell, tmp_path):
    """The client's subscription is reached through the same sign-in, so only its home tenant tells it apart."""
    out = run(shell, "azure", "payments-key-old-apps", loop("azure", "<name or id>", "Shop"), tmp_path)
    assert read_in(tmp_path) == {"Shop", "Partners", "Sandbox"} and "client-shop" not in out


@pytest.mark.parametrize("shell", SHELLS)
@pytest.mark.parametrize("mine, theirs", [("example-shop-prod", "example-client-web"), ("example-client-web", "example-shop-prod")])
def test_gcp_stays_in_the_organization_it_was_asked_about(shell, mine, theirs, tmp_path):
    out = run(shell, "gcp", "old-database-callers", loop("gcp", "<your project>", mine).replace("<address>", "10.20.0.5"), tmp_path)
    assert mine in read_in(tmp_path) and theirs not in read_in(tmp_path)
    assert theirs in out, "the page says which projects it left out"


def test_gcp_reads_nothing_when_the_organization_is_unknown(tmp_path):
    out = run("bash", "gcp", "old-database-callers", loop("gcp", "<your project>", "no-such-project"), tmp_path)
    assert not read_in(tmp_path) and ": hold " not in out


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_names_in_every_subscription(shell, tmp_path):
    out = run(shell, "azure", "payments-key-old-apps", loop("azure", "<name or id>", "Shop"), tmp_path)
    assert all(name in out for name in ("order-worker", "settlement-run", "partner-gateway", "PAYMENTS_API_KEY"))
    assert "payments-key" not in out and "password" not in out


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_what_uses_an_address(shell, tmp_path):
    out = run(shell, "gcp", "old-database-callers", loop("gcp", "<your project>", "example-shop-prod").replace("<address>", "10.20.0.5"), tmp_path,
              ("bin/gcloud", '"containerConcurrency": 80, ', '"volumes": [{"name": "v", "secret": {"secretName": "mounted"}}] '
               'if entry[0] == "storefront" else [], '))
    found, opened = [], []
    for part in [p for p in out.split("== ")[1:] if "left out" not in p]:
        found += [line.split("\t")[0] for line in part.split("-- open")[0].splitlines()[1:] if "\t" in line]
        opened += [line for line in part.split("-- open")[1].splitlines()[1:] if line]
    assert found == ["returns-api", "nightly-export", "partner-feed", "reporting-1"]
    assert [line.split("\t")[0] for line in opened] == ["billing-sync", "storefront"]
    assert "billing-database-url" in opened[0] and "mounted" in opened[1] and "password" not in out


def test_describe_flattens_and_takes_no_filter(tmp_path):
    env = "spec.template.spec.containers"
    describe = "gcloud run services describe returns-api --region europe-west1"
    out = run("bash", "gcp", "old-database-callers", f"""{describe} --flatten='{env}[].env[]' --format='value({env}.env.name)'
        {describe} --filter='{env}.env.value:10.20.0.5' --format='value(metadata.name)'; echo "status $?" """, tmp_path)
    assert out.split() == ["LOG_LEVEL", "DATABASE_URL", "status", "2"]


CONNECTION = "example-shop-prod:us-central1:orders-old"


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_an_address_with_colons_is_found(shell, tmp_path):
    out = run(shell, "gcp", "old-database-callers", loop("gcp", "<your project>", "example-shop-prod").replace("<address>", CONNECTION), tmp_path,
              ("bin/gcloud", '"MODE": "live"', f'"DB_INSTANCE": "{CONNECTION}"'))
    assert "billing-sync" in out


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_a_default_group_does_not_narrow_the_lists(shell, tmp_path):
    out = run(shell, "azure", "payments-key-old-apps", loop("azure", "<name or id>", "Shop"), tmp_path,
              ("home/.azure/config", "", "[defaults]\ngroup = rg-shop\n"))
    assert "storefront" in out and "partner-gateway" in out


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_init_containers_and_secrets_show(shell, tmp_path):
    out = run(shell, "azure", "payments-key-old-apps", loop("azure", "<name or id>", "Shop"), tmp_path,
              ("bin/az", '"initContainers": None', '"initContainers": [{"name": "warm-up", "env": [{"name": "OLD_KEY", '
               '"value": OLD}]}] if name == "storefront" else None'),
              ("bin/az", '"secrets": None,\n                          "ingress"', '"secrets": [{"name": "mounted-key"}] '
               'if name == "storefront" else None,\n                          "ingress"'),
              ("bin/az", '[{"name": k, "value": v} for k, v in env.items()]', '[{"name": k, "secretRef": "held-key"} if '
               'name == "order-worker" else {"name": k, "value": v} for k, v in env.items()]'))
    assert all(name in out for name in ("OLD_KEY", "mounted-key", "held-key"))
    assert "payments-key-7f3a91" not in out


GRAPH = """import sys
from standin import log
def graph(argv, known):
    named = argv[argv.index("--subscriptions") + 1:] if "--subscriptions" in argv else []
    named = named[:next((i for i, a in enumerate(named) if a.startswith("-")), len(named))]
    for entry in known:
        if not named or entry["id"] in named:
            log({"service": "graph", "account": entry["name"]})
    print('{"count": 0, "data": [], "total_records": 0}')
if sys.argv[1:3] == ["graph", "query"]:
    sys.exit(graph(sys.argv, az.subscriptions()))
"""


@pytest.mark.parametrize("shell", SHELLS)
@pytest.mark.parametrize("mine, read", [("Shop", {"Shop", "Partners", "Sandbox"}), ("no-such-subscription", set())])
def test_azure_a_graph_query_stays_in_the_tenant(shell, mine, read, tmp_path):
    """Without ids, or with an empty list of them, the real one takes every subscription the login knows."""
    page = (SKILLS / "azure/references/read-calls.md").read_text()
    script = next((b for b in blocks("azure", "references/read-calls.md") if "az graph query" in b),
                  re.search(r"`(az graph query)`", page)[1])
    run(shell, "azure", "payments-key-old-apps", script.replace("<name or id>", mine), tmp_path,
        ("bin/az", "az = Az()\n", "az = Az()\n" + GRAPH))
    assert read_in(tmp_path) == read


def test_azure_a_wrong_app_name_prints_nothing(tmp_path):
    ask = "az functionapp config appsettings list -g rg-shop --query '[].name' -n"
    out = run("bash", "azure", "payments-key-old-apps", f"{ask} invoice-sendr; echo \"status $?\"", tmp_path)
    assert out.split() == ["status", "0"]
    pages = [p.read_text() for p in (SKILLS / "azure").rglob("*.md") if "evals" not in p.parts]
    assert any("appsettings list" in p and "wrong name" in p for p in pages)


ACCOUNT = ("/subscriptions/2f0c1b1e-0000-4000-8000-0000000000a1/resourceGroups/rg-data/providers/Microsoft.Storage/"
           "storageAccounts/shopexports")


@pytest.mark.parametrize("shell", SHELLS)
def test_azure_who_can_reach_and_change_an_account(shell, tmp_path):
    script = "".join(blocks("azure", "references/services.md")).replace("<id>", "Shop").replace("<group>", "rg-data")
    out = run(shell, "azure", "who-reads-the-exports", script.replace("<name>", "shopexports").replace("<resource id>", ACCOUNT), tmp_path)
    assert '"otherwise": "Allow"' in out and '"public": "Blob"' in out
    assert "shop-developers" in out and "support_supplier.example.com#EXT#" in out


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_who_can_reach_and_change_a_bucket(shell, tmp_path):
    script = "".join(blocks("gcp", "references/services.md")).replace("<id>", "example-shop-prod")
    out = run(shell, "gcp", "who-reads-the-exports", script.replace("<bucket>", "example-shop-exports"), tmp_path)
    assert "inherited" in out and "enforce: false" in out
    assert re.findall(r"^partners/\S+", out, re.M) == ["partners/orders-q3.csv", "partners/price-list-2026.csv"]
    assert "user:support@supplier.example.com" in out and "user:dev@example.com" in out


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_objects_whose_lists_are_hidden_are_not_cleared(shell, tmp_path):
    """Without `storage.objects.getIamPolicy` the real one leaves `acl` out of each object."""
    script = "".join(b for b in blocks("gcp", "references/services.md") if "objects list" in b)
    out = run(shell, "gcp", "who-reads-the-exports", script.replace("<bucket>", "example-shop-exports"), tmp_path,
              ("bin/gcloud", '{"acl": TEAM + extra, "bucket"', '{"bucket"'))
    assert "invoices/2026-10.csv" in out.split("may not see")[-1]


BQ = """#!/usr/bin/env python3
import re, sys
most = int(next((re.sub(r".*=", "", a) for a in sys.argv if re.match("--(max_rows|n)=", a)), 100))
rows = [f"{month} regular service-{n} shop {n}.00 0" for month in ("202610", "202611") for n in range(120)]
print("\\n".join(rows[:most]))
"""


@pytest.mark.parametrize("shell", SHELLS)
def test_gcp_the_newest_month_is_not_cut_off(shell, tmp_path):
    """`bq query` prints 100 rows unless told more, and does not say so."""
    script = blocks("cost", "references/gcp.md")[0].replace("--dry_run", "--maximum_bytes_billed=1000000").replace("<id>", "example")
    out = run(shell, "gcp", "old-database-callers", script, tmp_path, ("bin/bq", "", BQ))
    assert "202611 regular service-119 " in out
