"""The stand-in kubectl: reads answer in the real tool's shape, and nothing that writes gets through."""
import json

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


def test_a_missing_pod_is_not_found(kubectl):
    assert 'pods "x" not found' in kubectl("get pod x -n shop")[2]["error"]


def test_jsonpath_range_and_filter():
    items = {"items": [{"n": "a", "c": [{"type": "Ready", "status": "False"}]}, {"n": "b", "c": [{"type": "Ready", "status": "True"}]}]}
    assert jsonpath('{range .items[*]}{.n}={.c[?(@.type=="Ready")].status}{"\\n"}{end}', items) == "a=False\nb=True\n"
