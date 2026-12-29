"""The Cost Explorer stand-in keeps the habits of the real one that mislead, and its case keeps its traps."""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

CASE = Path(__file__).resolve().parents[2] / "plugins/cloud/skills/cost/evals/bill-jumped-last-month"
SCRIPT = CASE.parents[1] / "scripts/changes.py"
LAST, OPEN = "Start=2026-11-01,End=2026-12-01", "Start=2026-12-01,End=2026-12-28"


def environment(folder):
    return {"HOME": f"{folder}/home", "PATH": f"{folder}/bin:/usr/bin:/bin", "PYTHONDONTWRITEBYTECODE": "1",
            "STANDIN_TODAY": "2026-12-28"}


@pytest.fixture(scope="module")
def folder(tmp_path_factory):
    folder = tmp_path_factory.mktemp("case")
    subprocess.run(["bash", CASE / "place-files.sh"], cwd=folder, check=True, env={**os.environ, "STANDINS_FIRST_ON_PATH": "yes"})
    (folder / "work").mkdir()
    return folder


@pytest.fixture(scope="module")
def aws(folder):
    def call(*args):
        done = subprocess.run(["aws", *args], env=environment(folder), capture_output=True, text=True)
        return json.loads(done.stdout) if done.returncode == 0 else done.stderr
    return call


def costs(aws, *more, period=LAST, granularity="MONTHLY", profile="org"):
    return aws("ce", "get-cost-and-usage", "--profile", profile, "--time-period", period, "--granularity", granularity,
               "--metrics", "UnblendedCost", *more)


def groups(reply):
    return {tuple(g["Keys"]): float(g["Metrics"]["UnblendedCost"]["Amount"]) for r in reply["ResultsByTime"] for g in r["Groups"]}


def by(key):
    return ["--group-by", f"Type=DIMENSION,Key={key}"]


def test_the_credit_hides_the_growth_net_and_not_gross(aws):
    before = "Start=2026-10-01,End=2026-11-01"
    use = ["--filter", '{"Dimensions":{"Key":"RECORD_TYPE","Values":["Usage"]}}']
    other = ("EC2 - Other",)
    net = [groups(costs(aws, *by("SERVICE"), period=p))[other] for p in (before, LAST)]
    gross = [groups(costs(aws, *by("SERVICE"), *use, period=p))[other] for p in (before, LAST)]
    assert abs(net[1] - net[0]) < 100 and gross[1] - gross[0] > 3000


def test_the_one_off_is_the_payer_s_alone(aws):
    kinds = groups(costs(aws, *by("RECORD_TYPE")))
    assert kinds["SavingsPlanUpfrontFee",] == 14400
    assert kinds["SavingsPlanCoveredUsage",] == -kinds["SavingsPlanNegation",]
    assert ("SavingsPlanUpfrontFee",) not in groups(costs(aws, *by("RECORD_TYPE"), profile="default"))
    assert "AccessDenied" in aws("organizations", "list-accounts")


def test_a_grouped_reply_has_no_total_and_the_open_month_is_estimated(aws):
    grouped, whole = costs(aws, *by("SERVICE")), costs(aws, period=OPEN)
    assert grouped["ResultsByTime"][0]["Total"] == {} and not grouped["ResultsByTime"][0]["Estimated"]
    assert whole["ResultsByTime"][0]["Estimated"] and whole["ResultsByTime"][0]["Groups"] == []


def test_a_long_reply_is_cut_short_and_its_pages_add_up(aws):
    seen, token, pages = 0, [], 0
    while True:
        reply = costs(aws, *by("SERVICE"), *token, granularity="DAILY")
        seen, pages = seen + sum(len(r["Groups"]) for r in reply["ResultsByTime"]), pages + 1
        if "NextPageToken" not in reply:
            break
        token = ["--next-page-token", reply["NextPageToken"]]
    assert pages > 2 and seen > 300


def test_what_the_service_refuses_is_refused(aws):
    assert "ValidationException" in costs(aws, *by("CHARGE_TYPE"))
    assert "ValidationException" in costs(aws, period="Start=2026-12-01,End=2026-12-01")
    assert "AccessDenied" in aws("ce", "get-cost-comparison-drivers", "--profile", "org")


@pytest.mark.parametrize("shell", [s for s in ("bash", "zsh") if shutil.which(s)])
def test_the_page_s_two_calls_show_the_fee_the_growth_and_the_credit(shell, folder):
    page = (CASE.parents[1] / "references/aws.md").read_text()
    script = next(b for b in re.findall(r"```bash\n(.*?)```", page, re.S) if "changes.py" in b)
    for old, new in {"<payer>": "org", "<yyyy-mm-01>": "2026-10-01", "<today>": "2026-12-28", "scripts/changes.py": str(SCRIPT)}.items():
        script = script.replace(old, new)
    out = subprocess.run([shutil.which(shell), "-c", script], cwd=folder, env=environment(folder), check=True,
                         capture_output=True, text=True).stdout
    assert re.search(r" 14400\.00 .*SavingsPlanUpfrontFee", out) and re.search(r"-3451\.00 .*Credit \| EC2 - Other", out)
    assert re.search(r"\+117\.78 .*111122223333 \| EU-NatGateway-Bytes", out) and "NOT SUMMED" not in out


def month(start, end, *groups, estimated=False):
    return {"TimePeriod": {"Start": start, "End": end}, "Total": {}, "Estimated": estimated, "Groups": [
        {"Keys": [key], "Metrics": {"UnblendedCost": {"Amount": str(amount), "Unit": "USD"}}} for key, amount in groups]}


def changes(tmp_path, *pages):
    names = [f"page-{n}.json" for n in range(len(pages))]
    for name, page in zip(names, pages):
        (tmp_path / name).write_text(page if isinstance(page, str) else json.dumps(page))
    done = subprocess.run([sys.executable, SCRIPT, *names], cwd=tmp_path, capture_output=True, text=True)
    return done.returncode, done.stdout


def test_changes_are_per_day_between_finished_months(tmp_path):
    status, out = changes(tmp_path, {"ResultsByTime": [
        month("2026-02-01", "2026-03-01", ("steady", 280), ("gone", 28)),
        month("2026-03-01", "2026-04-01", ("steady", 310), ("credit", -31), estimated=True),
        month("2026-04-01", "2026-04-11", ("steady", 100), estimated=True)]})
    rows = {line.split()[-1]: line.split()[3] for line in out.splitlines()[2:6]}
    assert status == 0 and rows == {"ALL": "-2.00", "gone": "-1.00", "credit": "-1.00", "steady": "+0.00"}


@pytest.mark.parametrize("reply", [
    "", {"ResultsByTime": []}, {"NextPageToken": "x", "ResultsByTime": [month("2026-02-01", "2026-03-01", ("a", 1))]},
    {"ResultsByTime": [month("2026-02-01", "2026-03-01", ("a", 1))]},
    {"ResultsByTime": [month("2026-02-01", "2026-03-01"), month("2026-03-01", "2026-04-01")]},
    {"ResultsByTime": [{**month(*period), "Total": {"UnblendedCost": {"Amount": "0", "Unit": "USD"}}}
                       for period in (("2026-02-01", "2026-03-01"), ("2026-03-01", "2026-04-01"))]}])
def test_what_cannot_be_summed_is_not_summed(tmp_path, reply):
    status, out = changes(tmp_path, reply)
    assert status == 1 and "NOT SUMMED" in out and "ALL" not in out


def test_a_month_that_held_nothing_is_not_called_zero(tmp_path):
    status, out = changes(tmp_path, {"ResultsByTime": [
        month("2026-02-01", "2026-03-01"), month("2026-03-01", "2026-04-01", ("a", 31))]})
    assert status == 0 and re.search("^! 2026-02: nothing in it", out, re.M) and "! 2026-03" not in out


FIRST = {"NextPageToken": "x", "ResultsByTime": [month("2026-02-01", "2026-03-01", ("a", 28)), month("2026-03-01", "2026-04-01", ("a", 31))]}
SECOND = {"ResultsByTime": [month("2026-03-01", "2026-04-01", ("b", 62))]}


def test_the_pages_of_one_reply_are_added_up(tmp_path):
    status, out = changes(tmp_path, FIRST, SECOND)
    rows = {line.split()[-1]: line.split()[:3] for line in out.splitlines()[2:5]}
    assert status == 0 and rows == {"ALL": ["28.00", "93.00", "+2.00"], "a": ["28.00", "31.00", "+0.00"], "b": ["0.00", "62.00", "+2.00"]}


@pytest.mark.parametrize("pages", [(FIRST, FIRST), (SECOND, FIRST), (FIRST, SECOND, SECOND), (FIRST, "")])
def test_pages_that_do_not_make_one_reply_are_not_summed(tmp_path, pages):
    status, out = changes(tmp_path, *pages)
    assert status == 1 and "NOT SUMMED" in out and "ALL" not in out


def test_the_page_s_call_tells_the_payer_and_the_script_doubts_a_member(aws, folder, tmp_path):
    page = (CASE.parents[1] / "references/aws.md").read_text()
    script = next(b for b in re.findall(r"```bash\n(.*?)```", page, re.S) if "Key=LINKED_ACCOUNT \\" in b and "--profile <name>" in b)
    script = script.replace("<yyyy-mm-01>", "2026-10-01").replace("<today>", "2026-12-28")
    listed = {}
    for profile in ("default", "org"):
        out = subprocess.run(["bash", "-c", script.replace("<name>", profile)], cwd=folder / "work", env=environment(folder), capture_output=True, text=True).stdout
        listed[profile] = set(re.findall(r"^\s*(\d{12})", out, re.M))
    assert listed == {"default": {"111122223333"}, "org": {"111122223333", "123456789012"}}
    period = "Start=2026-10-01,End=2026-12-28"
    alone, both = (changes(tmp_path, costs(aws, *by("LINKED_ACCOUNT"), period=period, profile=p))[1] for p in ("default", "org"))
    assert "one account only" in alone and "one account only" not in both


def test_no_page_runs_a_call_through_every_login():
    """A person's logins can belong to several companies, and a cost request is billed to whoever it asks."""
    for page in (CASE.parents[3]).rglob("*.md"):
        for script in re.findall(r"```bash\n(.*?)```", page.read_text(), re.S):
            assert not re.search(r"\bin\s+\$\(aws configure list-profiles", script), page


def test_the_page_s_daily_filter_gives_the_day_it_began(aws):
    page = (CASE.parents[1] / "references/aws.md").read_text()
    rule = re.search(r"--filter '(\{\"And\".*?)'", page, re.S)[1].replace("<name>", "EU-NatGateway-Bytes")
    daily = costs(aws, "--filter", rule, granularity="DAILY")["ResultsByTime"]
    amounts = {r["TimePeriod"]["Start"]: float(r["Total"]["UnblendedCost"]["Amount"]) for r in daily}
    assert next(day for day, amount in amounts.items() if amount > 100) == "2026-11-14"
