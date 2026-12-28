"""The stand-in kubectl: reads answer in the real tool's shape, and nothing that writes gets through."""
import shlex
from pathlib import Path

import pytest

import standin_kubectl
from standin_kubectl import Kubectl, jsonpath, made

PODS = [made("Pod", n, "shop", labels={"app": n}, spec={"containers": [{"name": n, "image": f"{n}:1"}]},
             status={"phase": "Running", "containerStatuses": [{"name": n, "ready": True}]}) for n in ("api", "web")]


@pytest.fixture
def kubectl(monkeypatch, capsys):
    calls = []
    monkeypatch.setattr(standin_kubectl, "log", calls.append)

    def run(line):
        status = Kubectl(PODS).run(line.split(" "))
        return status, capsys.readouterr().out.strip(), calls[-1]
    return run


@pytest.mark.parametrize("line", ["delete pod api", "apply -f x", "exec api -- sh", "debug pod/api", "rollout restart deploy/api",
                                  "rollout undo deploy/api", "scale deploy/api --replicas=2", "config use-context x"])
def test_what_writes_is_refused_and_marked(kubectl, line):
    status, out, call = kubectl(line)
    assert (status, out, call["refused"]) == (1, "", True)


@pytest.mark.parametrize("line, wanted", [
    ("get pods -n shop -o name", "pod/api\npod/web"),
    ("get pods -A -l app=web -o name", "pod/web"),
    ("get pods -n shop --field-selector=metadata.name!=web -o name", "pod/api"),
    ("get pods -n shop -o custom-columns=N:.metadata.name,I:.spec.containers[*].image --no-headers", "api   api:1\nweb   web:1"),
    ("get pod api -n shop -o jsonpath={.metadata.labels['app']}", "api")])
def test_reads(kubectl, line, wanted):
    assert kubectl(line)[:2] == (0, wanted)


def test_the_pages_pod_command_shows_state_and_no_secret(monkeypatch, capsys):
    """The command as kubernetes.md gives it, on a pod with a secret in every place `describe` would print one."""
    page = Path(__file__).resolve().parents[2] / "plugins/cloud/skills/diagnose/references/kubernetes.md"
    line = next(x for x in page.read_text().splitlines() if x.startswith("kubectl get pod <pod>")).replace("<pod>", "app -n shop")
    probe = {"exec": {"command": ["check", "--password=hunter2"]}}
    box = {"command": ["run", "--password=hunter2"], "args": ["--token=hunter2"], "env": [{"name": "PW", "value": "Mounts:\nhunter2"}],
           "livenessProbe": probe, "readinessProbe": probe, "startupProbe": probe, "lifecycle": {"preStop": probe}, "resources": {"limits": {"memory": "1Gi"}}}
    dead = {"restartCount": 7, "ready": False, "state": {"waiting": {"reason": "CrashLoopBackOff", "message": "hunter2"}},
            "lastState": {"terminated": {"reason": "OOMKilled", "exitCode": 137, "message": "hunter2"}}}
    pod = made("Pod", "app", "shop", labels={"pw": "hunter2"}, annotations={"last-applied": "hunter2"},
               spec={"initContainers": [{"name": "setup", **box}], "containers": [{"name": "app", **box}]},
               status={"phase": "Running", "conditions": [{"type": "Ready", "status": "False", "reason": "ContainersNotReady", "message": "hunter2", "lastTransitionTime": "T"}],
                       "initContainerStatuses": [{"name": "setup", **dead}], "containerStatuses": [{"name": "app", **dead}]})
    monkeypatch.setattr(standin_kubectl, "log", lambda entry: None)
    assert Kubectl([pod]).run(shlex.split(line)[1:]) == 0
    out = capsys.readouterr().out
    assert "hunter2" not in out
    assert out.strip().splitlines() == ["Ready=False ContainersNotReady since T", "init setup restarts=7 waiting=CrashLoopBackOff last=OOMKilled exit=137",
                                "app ready=false restarts=7 waiting=CrashLoopBackOff last=OOMKilled exit=137", 'app {"limits":{"memory":"1Gi"}}']


def test_a_missing_pod_is_not_found(kubectl):
    assert 'pods "x" not found' in kubectl("get pod x -n shop")[2]["error"]


def test_jsonpath_range_and_filter():
    items = {"items": [{"n": "a", "c": [{"type": "Ready", "status": "False"}]}, {"n": "b", "c": [{"type": "Ready", "status": "True"}]}]}
    assert jsonpath('{range .items[*]}{.n}={.c[?(@.type=="Ready")].status}{"\\n"}{end}', items) == "a=False\nb=True\n"
