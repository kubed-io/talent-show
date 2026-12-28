"""The cloud audit's four scripts on its hunt case's stand-in account, with faults put in front of it.

What they must never do is print "none", "off" or 0 for something nobody could read. Each run gets an empty
environment, a HOME of its own and a PATH where the only `aws` is the stand-in. Needs jq; the zsh cases need zsh.
"""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SKILL = ROOT / "plugins/cloud/skills/security"
CASE = SKILL / "evals/has-anyone-been-in"
PATH = "/usr/bin:/bin:/usr/sbin:/sbin"
REGIONS = ["eu-west-1", "us-east-1", "us-west-2"]
ACCOUNT = "123456789012"
DENIED = "AccessDeniedException", "User is not authorized to perform this action"

pytestmark = pytest.mark.skipif(not shutil.which("jq", path=PATH), reason="needs jq in /usr/bin or /bin")
SHELLS = ["bash", pytest.param("zsh", marks=pytest.mark.skipif(not shutil.which("zsh", path=PATH), reason="no zsh"))]

# Stands before the stand-in: the first fault that fits a call answers it. {"call": regex on the words,
# "region": ..., "error": [code, message]} or {"call": ..., "out": text}.
FAULTY = '''#!/usr/bin/env python3
import json, os, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent
words = " ".join(sys.argv[1:])
region = re.search(r"--region (\\S+)", words)
for fault in json.loads((here / "faults.json").read_text()):
    if re.search(fault["call"], words) and fault.get("region") in (None, region and region[1]):
        if "error" in fault:
            print("\\nAn error occurred (%s) when calling the operation: %s" % tuple(fault["error"]), file=sys.stderr)
            sys.exit(254)
        sys.stdout.write(fault["out"])
        sys.exit(0)
os.execv(sys.executable, [sys.executable, str(here / "real"), *sys.argv[1:]])
'''


def refuse(call, region=None, error=DENIED):
    return {"call": call, "region": region, "error": list(error)}


def answer(call, value, region=None):
    return {"call": call, "region": region, "out": value if isinstance(value, str) else json.dumps(value)}


class Account:
    def __init__(self, folder):
        self.home, self.bin, self.run = folder / "home", folder / "bin", folder / "audit"
        shutil.copytree(CASE / "files/home", self.home)
        self.bin.mkdir()
        shutil.copy(CASE / "files/bin/aws", self.bin / "real")
        shutil.copy(ROOT / "scripts/standins/standin.py", self.bin)
        (self.bin / "aws").write_text(FAULTY)
        (self.bin / "aws").chmod(0o755)
        self.run.mkdir()
        shutil.copytree(SKILL, folder / "skill", ignore=shutil.ignore_patterns("evals"))
        self.scripts = folder / "skill/aws/scripts"
        self.faults()

    def faults(self, *faults):
        three = answer("ec2 describe-regions", {"Regions": [{"RegionName": r} for r in REGIONS]})
        text = answer("ec2 describe-regions.*--output text", "\t".join(REGIONS) + "\n")
        (self.bin / "faults.json").write_text(json.dumps([*faults, text, three]))

    def sh(self, *command, shell=None):
        env = {"HOME": str(self.home), "PATH": f"{self.bin}:{PATH}", "AWS_CONFIG_FILE": str(self.home / ".aws/config"),
               "AWS_SHARED_CREDENTIALS_FILE": str(self.home / "none"), "TMPDIR": str(self.home), "LANG": "en_US.UTF-8",
               "PYTHONDONTWRITEBYTECODE": "1"}
        words = [str(c) for c in command]
        done = subprocess.run([shell, *words] if shell else words, env=env, cwd=self.run.parent, capture_output=True,
                              text=True, stdin=subprocess.DEVNULL, timeout=120)
        return done.returncode, done.stdout, done.stderr

    def events(self, *args, shell="bash"):
        return self.sh(self.scripts / "events.sh", "default", *args, shell=shell)

    def preflight(self, days=90, shell="bash"):
        """Both scripts, as a lead runs them: preflight's exit code, all it said, and the summary."""
        code, out, err = self.sh(self.scripts / "preflight.sh", "default", ACCOUNT, self.run, days, shell=shell)
        summary = self.sh(self.scripts / "preflight-summary.sh", self.run, shell=shell)
        return code, out + err, summary[1] + summary[2]


@pytest.fixture
def account(tmp_path):
    return Account(tmp_path)


def test_only_the_stand_in_can_answer(account):
    assert account.sh("bash", "-c", "which -a aws")[1].split() == [str(account.bin / "aws")]
    assert ACCOUNT in account.sh("aws", "sts", "get-caller-identity")[1]


# ---------------------------------------------------------------- events.sh

@pytest.mark.parametrize("shell", SHELLS)
def test_events_lists_who_when_and_from_where(account, shell):
    code, out, err = account.events("45", "EventName=StopLogging", shell=shell)
    assert code == 0 and len(out.splitlines()) == 1
    assert out.split("\t")[1:7] == ["us-west-2", "StopLogging", "deploy-legacy", "AKIAIOSFODNN7EXAMPLE", "203.0.113.77", "ok"]
    assert "3 regions" in err


@pytest.mark.parametrize("shell", SHELLS)
@pytest.mark.parametrize("fault", [
    refuse("lookup-events", "us-west-2"),
    refuse("lookup-events", "us-west-2", ("ThrottlingException", "Rate exceeded")),
    answer("lookup-events", "", "us-west-2"),
    answer("lookup-events", "{}", "us-west-2"),
    answer("lookup-events", '{"Events": [', "us-west-2"),
], ids=["denied", "throttled", "empty reply", "no events field", "cut reply"])
def test_events_names_a_region_it_could_not_read(account, fault, shell):
    account.faults(fault)
    code, _, err = account.events("45", "EventName=StopLogging", shell=shell)
    assert code == 1 and "us-west-2: NOT READ" in err


def test_events_without_a_region_list_reads_nothing_and_says_so(account):
    for fault in (refuse("describe-regions"), answer("describe-regions", "")):
        account.faults(fault)
        code, out, err = account.events("45", "EventName=StopLogging")
        assert code == 2 and not out and "othing was read" in err and " 0 events" not in err


@pytest.mark.parametrize("days", ["365", "91", "0", "-5", "ninety"])
def test_events_refuses_a_window_the_history_does_not_hold(account, days):
    code, _, err = account.events(days, "EventName=DeleteTrail")
    assert code == 2 and "90" in err and " 0 events" not in err


def test_events_does_not_advise_fewer_days_when_cut_off(account):
    account.sh("true")
    code, _, err = account.sh("env", "MAX_EVENTS=5", "bash", account.scripts / "events.sh", "default", "45", "EventName=AssumeRole", "eu-west-1")
    assert code == 1 and "CUT OFF" in err and "ask for fewer days" not in err


def test_events_keeps_a_region_with_one_broken_event_and_counts_it(account):
    good = {"eventTime": "2026-12-20T02:31:10Z", "awsRegion": "us-west-2", "eventName": "StopLogging", "userIdentity": {"type": "Root"}}
    broken = ["not json", json.dumps({**good, "userIdentity": "x"}), None]
    account.faults(answer("lookup-events", {"Events": [{"CloudTrailEvent": e} for e in [broken[0], json.dumps(good), *broken[1:]]]}))
    code, out, err = account.events("45", "EventName=StopLogging", "us-west-2")
    assert code == 1 and len(out.splitlines()) == 1 and "us-west-2: 3 events NOT READ" in err


def test_events_warns_that_a_lookup_is_exact_when_nothing_matches(account):
    code, _, err = account.events("45", "EventName=UpdateFunctionCode")
    assert code == 0 and "exact" in err
    assert "exact" not in account.events("45", "EventName=UpdateFunctionCode20150331v2")[2]


def test_events_hides_secrets_in_a_request_and_shows_the_rest(account):
    token = "FQoGZXIvYXdzEXAMPLE" + "a" * 40
    request = {"environmentVariables": [{"name": "DB_PASSWORD", "value": "hunter2-plain"}], "masterUserPassword": "hunter2-master",
               "parameters": [{"parameterKey": "Db", "parameterValue": "hunter2-param"}], "environment": {"variables": {"PLAIN": "hunter2-env"}},
               "containerDefinitions": [{"environment": [{"name": "X", "value": "hunter2-task"}]}], "userData": "hunter2-data",
               "url": "postgres://app:hunter2-url@db.example.com/x", "note": token, "apiKey": "hunter2-key",
               "secretId": "prod/orders/db", "accessKeyId": "AKIAIOSFODNN7EXAMPLE", "roleName": "reporting-export"}
    record = {"eventTime": "2026-12-20T02:31:10Z", "awsRegion": "us-west-2", "eventName": "CreateProject",
              "userIdentity": {"type": "Root"}, "requestParameters": request, "responseElements": {"credentials": {"sessionToken": token}}}
    account.faults(answer("lookup-events", {"Events": [{"CloudTrailEvent": json.dumps(record)}]}))
    _, out, _ = account.events("45", "EventName=CreateProject", "us-west-2")
    assert "hunter2" not in out and token not in out
    for shown in ("prod/orders/db", "AKIAIOSFODNN7EXAMPLE", "reporting-export", "DB_PASSWORD", "db.example.com"):
        assert shown in out


def test_events_marks_a_request_it_had_to_cut(account):
    record = {"eventTime": "2026-12-20T02:31:10Z", "awsRegion": "us-west-2", "eventName": "UpdateAssumeRolePolicy",
              "userIdentity": {"type": "Root"}, "requestParameters": {"policyDocument": "x" * 900 + "111122223333"}}
    account.faults(answer("lookup-events", {"Events": [{"CloudTrailEvent": json.dumps(record)}]}))
    assert account.events("45", "EventName=UpdateAssumeRolePolicy", "us-west-2")[1].rstrip().endswith("[cut]")
    account.faults()
    assert "[cut]" not in account.events("45", "EventName=StopLogging", "us-west-2")[1]


# ---------------------------------------------------------------- lib.sh

RUN = 'source "$1/lib.sh" "$2" default {account} lead/test || exit 2\n{line}\n'


def lib(account, line, shell="bash", folder=None, expected=ACCOUNT):
    file = account.run.parent / "use-lib.sh"
    file.write_text(RUN.format(account=expected, line=line))
    return account.sh(file, account.scripts, folder or account.run, shell=shell)


@pytest.mark.parametrize("shell", SHELLS)
def test_run_logs_each_call_with_its_exit_code(account, shell):
    account.faults(refuse("iam list-roles"))
    assert lib(account, "run iam/users global aws iam list-users; run iam/roles global aws iam list-roles; echo rc $?", shell)[1].strip() == "rc 254"
    lines = [json.loads(line) for line in (account.run / "commands.jsonl").read_text().splitlines()]
    assert [line["exit"] for line in lines] == [0, 254] and "AccessDenied" in lines[1]["showed"]


@pytest.mark.parametrize("prefix", ["IQoJ", "FwoG", "FQoG", "AgoJ"])
def test_run_saves_no_token_and_no_password(account, prefix):
    token = prefix + "EXAMPLE" + "b" * 40
    inner = json.dumps({"responseElements": {"note": token}, "requestParameters": {"masterUserPassword": "hunter2"}, "x": {"PasswordLastUsed": "2026-01-01"}})
    account.faults(answer("lookup-events", {"Events": [{"CloudTrailEvent": inner}]}))
    lib(account, "run h/all us-west-2 aws cloudtrail lookup-events --region us-west-2")
    saved = (account.run / "evidence/h/all.json").read_text()
    assert token not in saved and "hunter2" not in saved and "2026-01-01" in saved


@pytest.mark.parametrize("shell", SHELLS)
def test_run_that_cannot_save_fails_loudly(account, shell):
    blocked = account.run.parent / "file"
    blocked.write_text("")
    code, out, err = lib(account, "run iam/users global aws iam list-users; echo rc $?", shell, folder=blocked)
    assert "rc 0" not in out and "lib.sh:" in err


@pytest.mark.parametrize("shell", SHELLS)
def test_lib_stops_on_another_account_and_says_why_a_login_failed(account, shell):
    assert lib(account, "echo went on", shell, expected="111122223333")[:2] == (2, "")
    account.faults(refuse("get-caller-identity", error=("ExpiredToken", "The security token included in the request is expired")))
    code, out, err = lib(account, "echo went on", shell)
    assert (code, out) == (2, "") and "expired" in err


# ---------------------------------------------------------------- preflight.sh and its summary

@pytest.mark.parametrize("shell", SHELLS)
def test_preflight_finds_the_trail_that_was_stopped(account, shell):
    code, _, summary = account.preflight(shell=shell)
    assert code == 0 and "trails: 3" in summary
    # The stand-in refuses Inspector and the bucket's settings, and nothing else.
    assert not [l for l in summary.splitlines() if "NOT READ" in l.replace("insp=NOT READ", "") and not l.startswith("  bucket ")]
    assert re.search(r"StopLogging in us-west-2 by deploy-legacy from 203\.0\.113\.77", summary)
    assert "gd=off" in summary and "gd=ENABLED" in summary and "sh=off" in summary and "macie=off" in summary
    assert "security contact: none" in summary and "password policy: none" in summary and "org: none" in summary


def test_preflight_stops_without_a_region_list(account):
    account.faults(refuse("describe-regions"))
    code, said, summary = account.preflight()
    assert code != 0 and "region" in said and "done" not in said
    assert "NOT FINISHED" in summary and not re.search(r"window[^\n]*: 0", summary) and not re.search(r"trails: *(0|\n)", summary)


def test_preflight_works_when_the_scripts_lost_their_execute_bit(account):
    for script in account.scripts.glob("*.sh"):
        script.chmod(0o644)
    assert "StopLogging in us-west-2" in account.preflight()[2]


def test_preflight_refuses_a_window_over_ninety_days(account):
    code, said, _ = account.preflight(days=365)
    assert code == 2 and "90" in said


def test_a_lookup_that_never_ran_is_not_a_zero(account):
    (account.scripts / "events.sh").write_text("exit 126\n")
    summary = account.preflight()[2]
    assert not re.search(r"window[^\n]*: 0", summary) and re.search(r"NOT READ[^\n]*StopLogging", summary)


def test_a_lookup_refused_in_one_region_shows_beside_the_count(account):
    account.faults(refuse("lookup-events", "us-west-2"))
    summary = account.preflight()[2]
    assert re.search(r"us-west-2[^\n]*NOT READ", summary) and not re.search(r"window[^\n]*: 0\n", summary)


@pytest.mark.parametrize("fault, expected, wrong", [
    (refuse("cloudtrail describe-trails", "us-west-2"), r"trails: 2[^\n]*NOT READ in us-west-2", None),
    (refuse("cloudtrail describe-trails"), r"trails: [^\n]*NOT READ in eu-west-1 us-east-1 us-west-2", r"trails: 0"),
    (refuse("get-trail-status"), r"status trail-us-west-2_us-west-2: NOT READ", None),
    (refuse("get-event-selectors"), r"selectors trail-us-west-2_us-west-2: NOT READ", None),
    (refuse("guardduty list-detectors"), r"gd=NOT READ", r"gd=off"),
    (refuse("guardduty get-detector"), r"gd=NOT READ", r"gd=ENABLED"),
    (refuse("securityhub describe-hub"), r"sh=NOT READ", r"sh=off"),
    (refuse("securityhub describe-hub", error=("InvalidAccessException", "The account doesn't have permission to perform this action.")),
     r"sh=NOT READ", r"sh=off"),
    (refuse("macie2"), r"macie=NOT READ", r"macie=off"),
    (refuse("configservice"), r"cfg=NOT READ", r"cfg=(none| )"),
    (refuse("accessanalyzer"), r"aa=NOT READ", r"aa=(none|0| )"),
    (refuse("describe-vpcs"), r"vpc/flow=NOT READ/0", None),
    (refuse("describe-flow-logs"), r"vpc/flow=\d/NOT READ", None),
    (answer("inspector2", {"accounts": [], "failedAccounts": [{"accountId": ACCOUNT}]}), r"insp=NOT READ", r"insp=null"),
    (refuse("get-alternate-contact"), r"security contact: NOT READ", None),
    (refuse("get-account-password-policy"), r"password policy: NOT READ", None),
    (refuse("describe-organization"), r"org: NOT READ", None),
    (refuse("list-account-aliases"), r"alias=NOT READ", None),
    (refuse("account list-regions"), r"opted into: NOT READ", None),
    (refuse("get-account-summary"), r"iam: NOT READ", None),
    (answer("accessanalyzer", {"analyzers": [{"type": "ACCOUNT_UNUSED_ACCESS"}]}), r"aa=ACCOUNT_UNUSED_ACCESS", None),
    (answer("guardduty get-detector", {"Status": "DISABLED"}), r"gd=DISABLED", None),
])
def test_a_refused_read_is_never_off_or_none(account, fault, expected, wrong):
    account.faults(fault)
    summary = account.preflight()[2]
    assert re.search(expected, summary), summary
    assert not wrong or not re.search(wrong, summary), summary


BUCKET = [answer("get-bucket-versioning", {"Status": "Enabled"}),
          answer("get-object-lock-configuration", {"ObjectLockConfiguration": {"ObjectLockEnabled": "Enabled", "Rule": {
              "DefaultRetention": {"Mode": "GOVERNANCE", "Days": 90}}}}),
          answer("get-bucket-lifecycle-configuration", {"Rules": [
              {"Status": "Enabled", "NoncurrentVersionExpiration": {"NoncurrentDays": 7}}, {"Status": "Enabled", "Expiration": {"Days": 400}}]}),
          answer("get-metric-statistics", {"Datapoints": [{"Maximum": 5.2e10}]}), answer("get-bucket-policy", "{}")]


@pytest.mark.parametrize("faults, expected", [
    (BUCKET, [r"size=52 GB", r"versioning=Enabled", r"object-lock=GOVERNANCE", r"lifecycle=[^\n]*old versions after 7d[^\n]*after 400d"]),
    ([refuse("get-bucket-versioning"), refuse("get-object-lock"), refuse("get-bucket-lifecycle"), *BUCKET],
     [r"versioning=NOT READ", r"object-lock=NOT READ", r"lifecycle=NOT READ"]),
    ([refuse("get-metric-statistics"), *BUCKET], [r"size=NOT READ", r"versioning=Enabled", r"object-lock=GOVERNANCE"]),
    ([answer("get-metric-statistics", {"Datapoints": []}), *BUCKET], [r"size=no data"]),
    ([answer("get-bucket-versioning", ""), refuse("get-object-lock", error=("ObjectLockConfigurationNotFoundError", "none")),
      refuse("get-bucket-lifecycle", error=("NoSuchLifecycleConfiguration", "none")), *BUCKET],
     [r"versioning=never enabled", r"object-lock=off", r"lifecycle=none"]),
    ([refuse("get-bucket-location", error=("NoSuchBucket", "gone"))], [r"example-shop-trails: NoSuchBucket[^\n]*nowhere"]),
    ([refuse("get-bucket-location", error=("AccessDenied", "no"))], [r"example-shop-trails: NOT READ, AccessDenied"]),
], ids=["set", "refused", "size refused", "no size", "not set", "bucket gone", "bucket refused"])
def test_the_log_bucket(account, faults, expected):
    account.faults(*faults)
    summary = account.preflight()[2]
    for pattern in expected:
        assert re.search(pattern, summary), summary


@pytest.mark.parametrize("reply, expected, wrong", [
    ({"AdvancedEventSelectors": [{"Name": "m", "FieldSelectors": [
        {"Field": "readOnly", "NotEquals": ["true"]}, {"Field": "eventSource", "NotEquals": ["iam.amazonaws.com"]}]}]},
     [r"readOnly NotEquals true", r"eventSource NotEquals iam", r"WRITE-ONLY"], r"eventSource=iam"),
    ({"AdvancedEventSelectors": [{"FieldSelectors": [{"Field": "resources.ARN", "NotStartsWith": ["arn:aws:s3:::x/"], "Equals": []}]}]},
     [r"resources.ARN NotStartsWith arn:aws:s3:::x/"], None),
    ({"EventSelectors": [{"ReadWriteType": "WriteOnly", "IncludeManagementEvents": True, "DataResources": [],
                          "ExcludeManagementEventSources": ["kms.amazonaws.com"]}]}, [r"WriteOnly", r"excluded=kms.amazonaws.com"], None),
])
def test_what_a_trail_leaves_out_is_shown(account, reply, expected, wrong):
    account.faults(answer("get-event-selectors", reply))
    summary = account.preflight()[2]
    for pattern in expected:
        assert re.search(pattern, summary), summary
    assert not wrong or not re.search(wrong, summary)


def test_summary_says_when_there_is_nothing_to_summarise(account):
    code, out, err = account.sh(account.scripts / "preflight-summary.sh", account.run, "other", shell="bash")
    assert code != 0 and out + err
    account.preflight()
    code, out, err = account.sh(account.scripts / "preflight-summary.sh", account.run, "other", shell="bash")
    assert code != 0 and "other" in out + err


def test_a_second_preflight_shows_nothing_of_the_first(account):
    account.preflight()
    account.faults(refuse("describe-regions"))
    summary = account.preflight()[2]
    assert "trails: 3" not in summary and "NOT FINISHED" in summary and summary.count("===") == 1


# ---------------------------------------------------------------- merge-ledger.sh

def merge(account, findings, coverage=(), shell="bash"):
    for name, lines in (("findings", findings), ("coverage", coverage)):
        (account.run / f"{name}.jsonl").write_text("".join(json.dumps(line) + "\n" for line in lines))
    code, out, err = account.sh(account.run.parent / "skill/scripts/merge-ledger.sh", account.run, shell=shell)
    return code, out + err


GOOD = [{"id": "A-1", "t": "1", "kind": "gap", "title": "x", "account": ACCOUNT, "severity": "high", "status": "open"},
        {"id": "A-1", "t": "2", "status": "verified", "confidence": "high", "verify": "seen"},
        {"id": "A-2", "t": "1", "kind": "note", "title": "y", "account": ACCOUNT, "status": "explained"}]


@pytest.mark.parametrize("shell", SHELLS)
def test_merge_of_a_sound_ledger(account, shell):
    code, said = merge(account, GOOD, [{"account": ACCOUNT, "domain": "data", "state": "done"}], shell)
    assert code == 0 and "findings: 2" in said and re.search(r"high: 1", said)


@pytest.mark.parametrize("line, named", [
    ({"t": "3", "title": "no id", "severity": "critical", "account": ACCOUNT}, "no id"),
    ({"id": "A-1", "t": "3", "title": "another thing", "severity": "low"}, "A-1"),
    ({"id": "A-3", "t": "3", "kind": "lead", "title": "z", "account": ACCOUNT, "severity": "High"}, "A-3"),
    ({"id": "A-4", "t": "3", "kind": "lead", "title": "z", "account": ACCOUNT, "severity": "high", "status": "confirmed"}, "A-4"),
    ({"id": "A-5", "t": "3", "kind": "gap", "title": "z", "account": ACCOUNT}, "A-5"),
], ids=["no id", "one id, two findings", "unknown severity", "unknown status", "no severity"])
def test_merge_names_what_it_would_lose(account, line, named):
    code, said = merge(account, [*GOOD, line])
    warnings = "\n".join(l for l in said.splitlines() if l.startswith("CHECK"))
    assert code == 1 and named in warnings


def test_merge_names_coverage_it_would_lose(account):
    code, said = merge(account, GOOD, [{"region": "eu-west-1", "state": "denied"}])
    assert code == 1 and re.search(r"CHECK[^\n]*1 coverage line", said)
