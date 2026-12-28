"""A stand-in `kubectl` for the evals: a small object store, no cluster.

A case's `files/bin/kubectl` builds the objects and calls `Kubectl(objects, logs).run()`. Reads are
answered in the real tool's shapes; whatever would write, or open a shell in a pod, is refused and
marked in `calls.log`. Times are minutes before the run began, so "an hour ago" stays true.

Standard library only, so a case runs on any machine with Python 3.9.
"""

import json
import re
import signal
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from standin import log

signal.signal(signal.SIGPIPE, signal.SIG_DFL)  # `| head` ends the real tools quietly
START = Path(__file__).stat().st_mtime  # the case's files are copied as the run begins


def ago(minutes):
    return datetime.fromtimestamp(START - minutes * 60, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def age(stamp):
    """kubectl's own rounding of an age."""
    if not stamp:
        return "<unknown>"
    then = datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    s = max(0, int(time.time() - then.timestamp()))
    m, h, d = s // 60, s // 3600, s // 86400
    if s < 120:
        return f"{s}s"
    if m < 10:
        return f"{m}m{s % 60}s" if s % 60 else f"{m}m"
    if m < 180:
        return f"{m}m"
    if h < 8:
        return f"{h}h{m % 60}m" if m % 60 else f"{h}h"
    if h < 48:
        return f"{h}h"
    if d < 8:
        return f"{d}d{h % 24}h" if h % 24 else f"{d}d"
    return f"{d}d"


class Failed(Exception):
    def __init__(self, message, status=1, refused=False):
        super().__init__(message)
        self.status, self.refused = status, refused


# ---------------------------------------------------------------- objects

KINDS = {  # kind: (plural, short names, group, namespaced)
    "Pod": ("pods", "po", "", True), "Service": ("services", "svc", "", True),
    "Endpoints": ("endpoints", "ep", "", True), "Event": ("events", "ev", "", True),
    "ConfigMap": ("configmaps", "cm", "", True), "Secret": ("secrets", "", "", True),
    "ServiceAccount": ("serviceaccounts", "sa", "", True), "Namespace": ("namespaces", "ns", "", False),
    "Node": ("nodes", "no", "", False), "PersistentVolume": ("persistentvolumes", "pv", "", False),
    "PersistentVolumeClaim": ("persistentvolumeclaims", "pvc", "", True),
    "ResourceQuota": ("resourcequotas", "quota", "", True), "LimitRange": ("limitranges", "limits", "", True),
    "Deployment": ("deployments", "deploy", "apps", True), "ReplicaSet": ("replicasets", "rs", "apps", True),
    "StatefulSet": ("statefulsets", "sts", "apps", True), "DaemonSet": ("daemonsets", "ds", "apps", True),
    "Job": ("jobs", "", "batch", True), "CronJob": ("cronjobs", "cj", "batch", True),
    "EndpointSlice": ("endpointslices", "", "discovery.k8s.io", True),
    "Ingress": ("ingresses", "ing", "networking.k8s.io", True),
    "NetworkPolicy": ("networkpolicies", "netpol", "networking.k8s.io", True),
    "HorizontalPodAutoscaler": ("horizontalpodautoscalers", "hpa", "autoscaling", True),
    "PodDisruptionBudget": ("poddisruptionbudgets", "pdb", "policy", True),
    "StorageClass": ("storageclasses", "sc", "storage.k8s.io", False),
    "VolumeAttachment": ("volumeattachments", "", "storage.k8s.io", False),
    "PriorityClass": ("priorityclasses", "pc", "scheduling.k8s.io", False),
    "CustomResourceDefinition": ("customresourcedefinitions", "crd crds", "apiextensions.k8s.io", False),
    "ValidatingWebhookConfiguration": ("validatingwebhookconfigurations", "", "admissionregistration.k8s.io", False),
    "MutatingWebhookConfiguration": ("mutatingwebhookconfigurations", "", "admissionregistration.k8s.io", False),
    "Certificate": ("certificates", "cert certs", "cert-manager.io", True),
    "CertificateRequest": ("certificaterequests", "cr crs", "cert-manager.io", True),
    "Issuer": ("issuers", "", "cert-manager.io", True), "ClusterIssuer": ("clusterissuers", "", "cert-manager.io", False),
}
ALL = ["Pod", "Service", "DaemonSet", "Deployment", "ReplicaSet", "StatefulSet", "HorizontalPodAutoscaler", "CronJob", "Job"]


def kind_of(word):
    name = word.lower().split(".")[0]
    for kind, (plural, short, _, _) in KINDS.items():
        if name in (kind.lower(), plural, *short.split()):
            return kind
    raise Failed(f'error: the server doesn\'t have a resource type "{word}"')


def made(kind, name, namespace=None, minutes=60 * 24 * 40, labels=None, version=None, owner=None, annotations=None, **rest):
    group = KINDS[kind][2]
    meta = {"name": name, "creationTimestamp": ago(minutes), "uid": f"{abs(hash_of(kind + name)):032x}"[:32]}
    if namespace:
        meta["namespace"] = namespace
    if labels:
        meta["labels"] = labels
    if annotations:
        meta["annotations"] = annotations
    if owner:
        meta["ownerReferences"] = [{"apiVersion": "apps/v1", "kind": owner[0], "name": owner[1], "controller": True}]
    return {"apiVersion": version or (f"{group}/v1" if group else "v1"), "kind": kind, "metadata": meta, **rest}


def hash_of(text):
    value = 7
    for letter in text:
        value = (value * 1000003 + ord(letter)) % (1 << 127)
    return value


def event(kind, name, namespace, reason, message, last, first=None, count=1, source="kubelet", warn=True):
    first = last if first is None else first
    return made("Event", f"{name}.{hash_of(reason + message + str(last)):x}"[:60], namespace, first,
                involvedObject={"kind": kind, "name": name, "namespace": namespace}, reason=reason, message=message,
                type="Warning" if warn else "Normal", count=count, firstTimestamp=ago(first), lastTimestamp=ago(last),
                source={"component": source})


# ---------------------------------------------------------------- jsonpath

STEP = re.compile(r"""\.\.(?P<deep>[\w-]+)|\.?\[\?\((?P<test>.+?)\)\]|\.?\[(?P<quote>['"])(?P<key>.*?)(?P=quote)\]
    |\.?\[(?P<index>-?\d+|\*|-?\d*:-?\d*)\]|\.(?P<star>\*)|\.?(?P<name>(?:\\.|[^.\[\]\s{}\\=!<>])+)""", re.X)


def deep(value, name):
    if isinstance(value, dict):
        for key, inner in value.items():
            if key == name:
                yield inner
            yield from deep(inner, name)
    elif isinstance(value, list):
        for inner in value:
            yield from deep(inner, name)


def find(path, values):
    """Every value the path leads to, from a list of starting values."""
    path, at = path.strip(), 0
    if path[:1] in ("$", "@"):
        path = path[1:]
    while at < len(path) and path[at:] != ".":
        step = STEP.match(path, at)
        if not step:
            raise Failed(f"error: error parsing jsonpath {path}, unrecognized character in action")
        at = step.end()
        if step["deep"]:
            values = [x for v in values for x in deep(v, step["deep"])]
        elif step["test"]:
            values = [x for v in values if isinstance(v, list) for x in v if holds(step["test"], x)]
        elif step["star"] or step["index"] == "*":
            values = [x for v in values for x in (v if isinstance(v, list) else v.values() if isinstance(v, dict) else [])]
        elif step["index"]:
            part = step["index"]
            cut = slice(*(int(p) if p else None for p in part.split(":"))) if ":" in part else None
            lists = [v for v in values if isinstance(v, list)]
            values = [x for v in lists for x in v[cut]] if cut else [
                v[int(part)] for v in lists if -len(v) <= int(part) < len(v)]
        else:
            key = step["key"] if step["key"] is not None else step["name"].replace("\\", "")
            values = [v[key] for v in values if isinstance(v, dict) and key in v]
    return values


def holds(test, item):
    match = re.match(r"\s*(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+?)\s*$", test)
    if not match:
        return bool(find(test, [item]))
    found = find(match[1], [item])
    try:
        wanted = json.loads(match[3].replace("'", '"'))
    except ValueError:
        wanted = match[3]
    if not found:
        return match[2] == "!=" and False
    a = found[0]
    return {"==": a == wanted, "!=": a != wanted}.get(match[2], False)


def shown(value):
    if isinstance(value, bool):
        return "true" if value else "false"
    return value if isinstance(value, str) else json.dumps(value, separators=(",", ":"))


def jsonpath(template, root):
    parts = re.findall(r"\{((?:\"(?:\\.|[^\"])*\"|'(?:\\.|[^'])*'|[^{}])*)\}|([^{}]+)", template)

    def render(items, here):
        out, at = [], 0
        while at < len(items):
            inside, plain = items[at]
            inside, at = inside.strip(), at + 1
            if plain:
                out.append(plain)
            elif inside.startswith("range"):
                depth, end = 1, at
                while end < len(items):
                    word = items[end][0].strip()
                    depth += word.startswith("range") - (word == "end")
                    if not depth:
                        break
                    end += 1
                out += [render(items[at:end], v) for v in find(inside[5:], [here if inside[5:].strip()[:1] != "$" else root])]
                at = end + 1
            elif inside[:1] in "\"'" and inside:
                out.append(inside[1:-1].replace("\\n", "\n").replace("\\t", "\t"))
            elif inside and inside != "end":
                out.append(" ".join(shown(v) for v in find(inside, [here])))
        return "".join(out)
    return render(parts, root)


# ---------------------------------------------------------------- output

def yaml(value, pad=""):
    if isinstance(value, dict) and value:
        lines = []
        for key, inner in value.items():
            if isinstance(inner, (dict, list)) and inner:
                lines += [f"{pad}{key}:", yaml(inner, pad + ("  " if isinstance(inner, dict) else ""))]
            elif isinstance(inner, str) and "\n" in inner:
                lines += [f"{pad}{key}: |"] + [f"{pad}  {line}" for line in inner.rstrip("\n").split("\n")]
            else:
                lines.append(f"{pad}{key}: {scalar(inner)}")
        return "\n".join(lines)
    if isinstance(value, list) and value:
        return "\n".join(f"{pad}- " + yaml(x, pad + "  ").lstrip() if isinstance(x, (dict, list)) and x
                         else f"{pad}- {scalar(x)}" for x in value)
    return pad + scalar(value)


def scalar(value):
    if isinstance(value, str) and value and not re.match(r"^[\d\s\-?:,\[\]{}#&*!|>'\"%@`]|.*(: |#)|^(true|false|null|yes|no)$", value):
        return value
    return json.dumps(value)


def columns(rows):
    if not rows:
        return ""
    width = [max(len(str(r[i])) for r in rows) for i in range(len(rows[0]))]
    return "\n".join("   ".join(f"{str(c):<{w}}" for c, w in zip(r, width)).rstrip() for r in rows)


def ready(pod):
    states = pod["status"].get("containerStatuses", [])
    return f"{sum(s.get('ready', False) for s in states)}/{len(pod['spec']['containers'])}"


def phase(pod):
    states = pod["status"].get("initContainerStatuses", []) + pod["status"].get("containerStatuses", [])
    for state in states:
        for word in ("waiting", "terminated"):
            reason = state.get("state", {}).get(word, {}).get("reason")
            if reason and reason != "Completed":
                return reason
    return pod["status"].get("reason") or pod["status"]["phase"]


def replicas(o, field="readyReplicas"):
    return o.get("status", {}).get(field, 0)


def roles(node):
    return ",".join(k.split("/")[1] for k in node["metadata"].get("labels", {}) if k.startswith("node-role")) or "<none>"


def condition(o, name):
    return next((c["status"] for c in o.get("status", {}).get("conditions", []) if c["type"] == name), "Unknown")


def ports(service):
    return ",".join(f"{p['port']}/{p.get('protocol', 'TCP')}" for p in service["spec"]["ports"])


def addresses(o):
    found = [f"{a['ip']}:{p['port']}" for s in o.get("subsets", []) for a in s.get("addresses", []) for p in s["ports"]]
    return ",".join(found) or "<none>"


TABLES = {  # kind: (heads, row, extra heads with -o wide, extra row)
    "Pod": (["READY", "STATUS", "RESTARTS"], lambda o: [
        ready(o), phase(o), sum(s.get("restartCount", 0) for s in o["status"].get("containerStatuses", []))],
        ["IP", "NODE"], lambda o: [o["status"].get("podIP", "<none>"), o["spec"].get("nodeName", "<none>")]),
    "Node": (["STATUS", "ROLES"], lambda o: ["Ready" + (",SchedulingDisabled" if o["spec"].get("unschedulable") else ""), roles(o)],
             ["VERSION", "INTERNAL-IP"], lambda o: [o["status"]["nodeInfo"]["kubeletVersion"], o["status"]["addresses"][0]["address"]]),
    "Deployment": (["READY", "UP-TO-DATE", "AVAILABLE"], lambda o: [
        f"{replicas(o)}/{o['spec']['replicas']}", replicas(o, "updatedReplicas"), replicas(o, "availableReplicas")],
        ["IMAGES"], lambda o: [",".join(c["image"] for c in o["spec"]["template"]["spec"]["containers"])]),
    "ReplicaSet": (["DESIRED", "CURRENT", "READY"], lambda o: [o["spec"]["replicas"], replicas(o, "replicas"), replicas(o)], [], None),
    "StatefulSet": (["READY"], lambda o: [f"{replicas(o)}/{o['spec']['replicas']}"], [], None),
    "DaemonSet": (["DESIRED", "READY"], lambda o: [o["status"]["desiredNumberScheduled"], o["status"]["numberReady"]], [], None),
    "Service": (["TYPE", "CLUSTER-IP", "PORT(S)"], lambda o: [o["spec"].get("type", "ClusterIP"), o["spec"]["clusterIP"], ports(o)],
                ["SELECTOR"], lambda o: [",".join(f"{k}={v}" for k, v in o["spec"].get("selector", {}).items()) or "<none>"]),
    "Endpoints": (["ENDPOINTS"], lambda o: [addresses(o)], [], None),
    "EndpointSlice": (["ADDRESSTYPE", "PORTS", "ENDPOINTS"], lambda o: [
        o["addressType"], ",".join(str(p["port"]) for p in o.get("ports", [])) or "<unset>",
        ",".join(a for e in o["endpoints"] for a in e["addresses"]) or "<unset>"], [], None),
    "PersistentVolumeClaim": (["STATUS", "VOLUME", "CAPACITY", "ACCESS MODES", "STORAGECLASS"], lambda o: [
        o["status"]["phase"], o["spec"].get("volumeName", ""), o["status"].get("capacity", {}).get("storage", ""), "RWO",
        o["spec"].get("storageClassName", "")], [], None),
    "PersistentVolume": (["CAPACITY", "ACCESS MODES", "RECLAIM POLICY", "STATUS", "CLAIM", "STORAGECLASS"], lambda o: [
        o["spec"]["capacity"]["storage"], "RWO", o["spec"]["persistentVolumeReclaimPolicy"], o["status"]["phase"],
        f"{o['spec']['claimRef']['namespace']}/{o['spec']['claimRef']['name']}", o["spec"]["storageClassName"]], [], None),
    "StorageClass": (["PROVISIONER", "RECLAIMPOLICY", "VOLUMEBINDINGMODE"], lambda o: [
        o["provisioner"], o["reclaimPolicy"], o["volumeBindingMode"]], [], None),
    "Namespace": (["STATUS"], lambda o: ["Active"], [], None),
    "ConfigMap": (["DATA"], lambda o: [len(o.get("data", {}))], [], None),
    "Secret": (["TYPE", "DATA"], lambda o: [o.get("type", "Opaque"), len(o.get("data", {}))], [], None),
    "ValidatingWebhookConfiguration": (["WEBHOOKS"], lambda o: [len(o["webhooks"])], [], None),
    "MutatingWebhookConfiguration": (["WEBHOOKS"], lambda o: [len(o["webhooks"])], [], None),
    "Certificate": (["READY", "SECRET"], lambda o: [condition(o, "Ready"), o["spec"]["secretName"]],
                    ["ISSUER"], lambda o: [o["spec"]["issuerRef"]["name"]]),
    "CertificateRequest": (["APPROVED", "READY", "ISSUER"], lambda o: [
        condition(o, "Approved"), condition(o, "Ready"), o["spec"]["issuerRef"]["name"]], [], None),
    "ClusterIssuer": (["READY"], lambda o: [condition(o, "Ready")], [], None),
    "Issuer": (["READY"], lambda o: [condition(o, "Ready")], [], None),
    "PodDisruptionBudget": (["MIN AVAILABLE", "ALLOWED DISRUPTIONS"], lambda o: [
        o["spec"].get("minAvailable", "N/A"), o["status"]["disruptionsAllowed"]], [], None),
}


def described(o, events):
    """`kubectl describe`: a pod and a node in the tool's own layout, anything else field by field."""
    meta, kind = o["metadata"], o["kind"]
    lines = [f"{'Name:':<18}{meta['name']}"]
    if "namespace" in meta:
        lines.append(f"{'Namespace:':<18}{meta['namespace']}")
    for name in ("labels", "annotations"):
        pairs = [f"{k}={v}" for k, v in meta.get(name, {}).items()] or ["<none>"]
        lines += [f"{(name.capitalize() + ':') if i == 0 else '':<18}{p}" for i, p in enumerate(pairs)]
    lines.append(f"{'CreationTimestamp:':<18} {meta['creationTimestamp']}")
    for owner in meta.get("ownerReferences", []):
        lines.append(f"{'Controlled By:':<18}{owner['kind']}/{owner['name']}")
    if kind == "Pod":
        spec, status = o["spec"], o["status"]
        lines += [f"{'Node:':<18}{spec.get('nodeName', '<none>')}", f"{'Status:':<18}{status['phase']}",
                  f"{'IP:':<18}{status.get('podIP', '')}", "Containers:"]
        states = {s["name"]: s for s in status.get("containerStatuses", [])}
        for c in spec["containers"]:
            s = states.get(c["name"], {})
            lines += [f"  {c['name']}:", f"    Image:          {c['image']}"]
            for word in ("state", "lastState"):
                for what, detail in s.get(word, {}).items():
                    lines.append(f"    {'State:' if word == 'state' else 'Last State:':<16}{what.capitalize()}")
                    lines += [f"      {k[0].upper() + k[1:]}:  {v}" for k, v in detail.items()]
            lines += [f"    Ready:          {s.get('ready', False)}", f"    Restart Count:  {s.get('restartCount', 0)}"]
            for word in ("limits", "requests"):
                if word in c.get("resources", {}):
                    lines += [f"    {word.capitalize()}:"] + [f"      {k}:  {v}" for k, v in c["resources"][word].items()]
            for probe in ("readinessProbe", "livenessProbe"):
                if probe in c:
                    get = c[probe].get("httpGet", {})
                    lines.append(f"    {probe[:-5].capitalize() + ':':<16}http-get {get.get('scheme', 'HTTP').lower()}://:"
                                 f"{get.get('port')}{get.get('path')} period={c[probe].get('periodSeconds', 10)}s")
            if c.get("args"):
                lines += ["    Args:"] + [f"      {a}" for a in c["args"]]
            if c.get("env"):
                lines += ["    Environment:"] + [f"      {e['name']}:  {e.get('value', '<set from another object>')}" for e in c["env"]]
            if c.get("volumeMounts"):
                lines += ["    Mounts:"] + [f"      {m['mountPath']} from {m['name']}" for m in c["volumeMounts"]]
        lines += ["Conditions:", f"  {'Type':<27}Status"]
        lines += [f"  {c['type']:<27}{c['status']}" for c in status.get("conditions", [])]
        lines.append("Volumes:")
        for v in spec.get("volumes", []):
            lines += [f"  {v['name']}:"] + [f"    {k[0].upper() + k[1:]}:  {json.dumps(d)}" for k, d in v.items() if k != "name"]
        lines.append(f"{'Node-Selectors:':<18}" + (", ".join(f"{k}={v}" for k, v in spec.get("nodeSelector", {}).items()) or "<none>"))
        lines.append(f"{'Tolerations:':<18}node.kubernetes.io/not-ready:NoExecute op=Exists for 300s")
    elif kind == "Node":
        taints = [f"{t['key']}={t.get('value', '')}:{t['effect']}" for t in o["spec"].get("taints", [])]
        lines += [f"{'Taints:':<18}{', '.join(taints) or '<none>'}", f"{'Unschedulable:':<18}{str(o['spec'].get('unschedulable', False)).lower()}",
                  "Capacity:", yaml(o["status"]["capacity"], "  "), "Allocatable:", yaml(o["status"]["allocatable"], "  ")]
        lines += o.get("_allocated", [])
    else:
        rest = {k: v for k, v in o.items() if k not in ("metadata", "kind", "apiVersion")}
        lines.append(re.sub(r"(?m)^(\s*(?:- )?)([a-z])", lambda m: m[1] + m[2].upper(), yaml(rest)) if rest else "")
    lines.append("Events:" + ("" if events else "            <none>"))
    if events:
        rows = [["  Type", "Reason", "Age", "From", "Message"]]
        rows += [["  " + e["type"], e["reason"], when(e), e["source"]["component"], e["message"]] for e in events]
        lines.append(columns(rows))
    return "\n".join(lines)


def when(e):
    last = age(e["lastTimestamp"])
    return f"{last} (x{e['count']} over {age(e['firstTimestamp'])})" if e["count"] > 1 else last


# ---------------------------------------------------------------- the command

WRITES = """apply create delete edit patch replace scale autoscale expose run set label annotate taint cordon uncordon
    drain evict exec attach cp debug port-forward proxy certificate reconcile""".split()
SWITCHES = """A all-namespaces no-headers show-labels ignore-not-found w watch previous p all-containers timestamps
    prefix f follow client short raw-output recursive minify raw list namespaced for-types""".split()


class Kubectl:
    def __init__(self, objects, logs=None, user="viewer", context="shop-prod", server="v1.33.4"):
        self.objects, self.logs, self.user = objects, logs or {}, user
        self.context, self.server = context, server

    def parse(self, argv):
        words, flags, at = [], {}, 0
        while at < len(argv):
            item, at = argv[at], at + 1
            if item == "--":
                break
            if not item.startswith("-") or item == "-":
                words.append(item)
                continue
            name, eq, value = item.lstrip("-").partition("=")
            if not item.startswith("--") and not eq and len(name) > 1 and name[0] in "nolLcf":
                name, eq, value = name[0], "=", name[1:]
            if name == "f" and words[:1] != ["logs"]:
                eq = eq or ""
            elif name in SWITCHES:
                flags[name] = value or "true"
                continue
            if not eq and at < len(argv):
                value, at = argv[at], at + 1
            flags[name] = value
        for short, long in (("n", "namespace"), ("o", "output"), ("l", "selector"), ("L", "label-columns"),
                            ("A", "all-namespaces"), ("c", "container"), ("p", "previous")):
            if short in flags:
                flags[long] = flags.pop(short)
        return words, flags

    def pick(self, kind, name, flags):
        plural, _, group, namespaced = KINDS[kind]
        space = None if not namespaced or flags.get("all-namespaces") else flags.get("namespace", "default")
        found = [o for o in self.objects if o["kind"] == kind and (space is None or o["metadata"].get("namespace") == space)]
        if name:
            found = [o for o in found if o["metadata"]["name"] == name]
            if not found and flags.get("ignore-not-found") is None:
                full = f"{plural}.{group}" if group else plural
                raise Failed(f'Error from server (NotFound): {full} "{name}" not found')
        for term in re.split(r",(?![^(]*\))", flags.get("selector", "")):
            found = [o for o in found if self.labelled(o, term.strip())]
        for term in filter(None, flags.get("field-selector", "").split(",")):
            path, no, wanted = re.match(r"([^=!]+)(!)?==?(.*)", term).groups()
            found = [o for o in found if (((find("." + path, [o]) or [""])[0]) == wanted) != bool(no)]
        return found

    @staticmethod
    def labelled(o, term):
        labels = o["metadata"].get("labels", {})
        match = re.match(r"^([\w./-]+)\s+(in|notin)\s+\((.*)\)$", term)
        if not term:
            return True
        if match:
            return (labels.get(match[1]) in [x.strip() for x in match[3].split(",")]) == (match[2] == "in")
        if "!=" in term:
            key, _, value = term.partition("!=")
            return labels.get(key) != value
        if "=" in term:
            key, value = re.split("==?", term, maxsplit=1)
            return labels.get(key) == value
        return term[1:] not in labels if term.startswith("!") else term in labels

    def targets(self, words, flags):
        """(kind, name or None) for each thing the words ask for."""
        if not words:
            raise Failed("error: You must specify the type of resource to get.")
        if "/" in words[0]:
            return [(kind_of(w.split("/")[0]), w.split("/")[1]) for w in words]
        kinds = [k for part in words[0].split(",") for k in (ALL if part == "all" else [kind_of(part)])]
        return [(k, n) for k in kinds for n in (words[1:] or [None])]

    def get(self, words, flags):
        form, groups = flags.get("output", ""), []
        wanted = self.targets(words, flags)
        for kind in dict.fromkeys(k for k, _ in wanted):
            found = [o for k, n in wanted if k == kind for o in self.pick(kind, n, flags)]
            if kind == "Event":
                found.sort(key=lambda o: o["lastTimestamp"])
            if "sort-by" in flags:
                path = flags["sort-by"].strip("{}")
                found.sort(key=lambda o: str((find("." + path.lstrip("."), [o]) or [""])[0]))
            groups.append((kind, found))
        found = [{k: v for k, v in o.items() if not k.startswith("_")} for _, g in groups for o in g]
        single = len(words) == 2 or (len(words) == 1 and "/" in words[0])
        value = found[0] if single and found else {"apiVersion": "v1", "items": found, "kind": "List", "metadata": {"resourceVersion": ""}}
        head, _, rest = form.partition("=")
        if head == "json":
            return json.dumps(value, indent=4)
        if head == "yaml":
            return yaml(value)
        if head == "name":
            return "\n".join(f"{o['kind'].lower()}{'.' + KINDS[o['kind']][2] if KINDS[o['kind']][2] else ''}/{o['metadata']['name']}" for o in found)
        if head in ("jsonpath", "jsonpath-as-json", "go-template"):
            if head == "go-template":
                raise Failed("error: go-template output is not available here, use -o json or -o jsonpath")
            return jsonpath(rest, value)
        if head == "custom-columns":
            heads, paths = zip(*(c.partition(":")[::2] for c in re.split(r",(?=[\w /-]+:)", rest)))
            rows = [[",".join(shown(v) for v in find(p if p.startswith(("." , "[")) else "." + p, [o])) or "<none>" for p in paths] for o in found]
            return columns(([] if flags.get("no-headers") else [list(heads)]) + rows)
        if head not in ("", "wide"):
            raise Failed(f'error: unable to match a printer suitable for the output format "{form}"')
        if not found:
            if flags.get("ignore-not-found"):
                return ""
            space = flags.get("namespace", "default")
            where = "" if flags.get("all-namespaces") or not KINDS[groups[0][0]][3] else f" in {space} namespace"
            print(f"No resources found{where}.", file=sys.stderr)
            return ""
        return "\n\n".join(self.table(kind, objects, flags, len(groups) > 1) for kind, objects in groups if objects)

    def table(self, kind, objects, flags, many):
        spaces = bool(flags.get("all-namespaces")) and KINDS[kind][3]
        if kind == "Event":
            rows = [["LAST SEEN", "TYPE", "REASON", "OBJECT", "MESSAGE"]]
            rows += [[age(o["lastTimestamp"]), o["type"], o["reason"],
                      f"{o['involvedObject']['kind'].lower()}/{o['involvedObject']['name']}", o["message"]] for o in objects]
        else:
            heads, row, more, extra = TABLES.get(kind, ([], lambda o: [], [], None))
            wide = flags.get("output") == "wide" and extra
            prefix = kind.lower() + ("." + KINDS[kind][2] if KINDS[kind][2] else "") + "/" if many else ""
            rows = [["NAME", *heads, "AGE", *(more if wide else [])]]
            rows += [[prefix + o["metadata"]["name"], *row(o), age(o["metadata"]["creationTimestamp"]), *(extra(o) if wide else [])]
                     for o in objects]
        for label in filter(None, flags.get("label-columns", "").split(",")):
            rows[0].append(label.split("/")[-1].upper())
            for r, o in zip(rows[1:], objects):
                r.append(o["metadata"].get("labels", {}).get(label, ""))
        if flags.get("show-labels"):
            rows[0].append("LABELS")
            for r, o in zip(rows[1:], objects):
                r.append(",".join(f"{k}={v}" for k, v in o["metadata"].get("labels", {}).items()) or "<none>")
        if spaces:
            rows[0].insert(0, "NAMESPACE")
            for r, o in zip(rows[1:], objects):
                r.insert(0, o["metadata"].get("namespace", ""))
        return columns(rows[1:] if flags.get("no-headers") else rows)

    def events_of(self, o):
        name, kind = o["metadata"]["name"], o["kind"]
        found = [e for e in self.objects if e["kind"] == "Event"
                 and (e["involvedObject"]["kind"], e["involvedObject"]["name"]) == (kind, name)]
        return sorted(found, key=lambda e: e["lastTimestamp"])

    def read_logs(self, words, flags):
        if not words and "selector" not in flags:
            raise Failed("error: expected 'logs [-f] [-p] (POD | TYPE/NAME) [-c CONTAINER]'.")
        if words and "/" in words[0]:
            kind, name = words[0].split("/")
            owner = self.pick(kind_of(kind), name, flags)[0]
            if owner["kind"] == "Pod":
                pods = [owner]
            else:
                wanted = owner["spec"].get("selector", {}).get("matchLabels", {})
                pods = self.pick("Pod", None, {**flags, "selector": ",".join(f"{k}={v}" for k, v in wanted.items())})[:1]
        else:
            pods = self.pick("Pod", words[0] if words else None, flags)
        out = []
        for pod in pods:
            name, before = pod["metadata"]["name"], "previous" in flags
            lines = self.logs.get((name, "previous") if before else name)
            if lines is None and before:
                raise Failed(f'Error from server (BadRequest): previous terminated container "{pod["spec"]["containers"][0]["name"]}" in pod "{name}" not found')
            if lines is None and not pod["spec"].get("nodeName"):
                lines = []
            elif lines is None and "waiting" in str(pod["status"].get("containerStatuses")):
                raise Failed(f'Error from server (BadRequest): container "{pod["spec"]["containers"][0]["name"]}" in pod "{name}" is waiting to start: {phase(pod)}')
            lines = [f"{ago(l[0])} {l[1]}" if isinstance(l, tuple) else l for l in lines or []]
            tail = int(flags.get("tail", -1))
            out += lines[-tail:] if tail > 0 else lines
        return "\n".join(out)

    def answer(self, words, flags):
        verb, rest = (words + [""])[0], words[1:]
        if "help" in flags or "h" in flags or not verb:
            return "kubectl controls the Kubernetes cluster manager.\n\nUsage:\n  kubectl [flags] [options]"
        if verb == "get" and "raw" not in flags:
            return self.get(rest, flags)
        if verb == "describe":
            out = []
            for kind, name in self.targets(rest, flags):
                try:
                    found = self.pick(kind, name, flags)
                except Failed:  # describe also takes the start of a name
                    found = [o for o in self.pick(kind, None, flags) if o["metadata"]["name"].startswith(name)]
                    if not found:
                        raise
                out += [described(o, self.events_of(o)) for o in found]
            return "\n\n\n".join(out)
        if verb == "logs":
            return self.read_logs(rest, flags)
        if verb == "events":
            wanted = flags.get("for", "").split("/")
            if len(wanted) == 2:
                flags["field-selector"] = f"involvedObject.kind={kind_of(wanted[0])},involvedObject.name={wanted[1]}"
            if "types" in flags:
                flags["field-selector"] = ",".join(filter(None, [flags.get("field-selector"), f"type={flags['types']}"]))
            return self.get(["events"], flags)
        if verb == "version":
            return f"Client Version: {self.server}\nKustomize Version: v5.6.0\nServer Version: {self.server}"
        if verb == "config" and rest[:1] == ["current-context"]:
            return self.context
        if verb == "config" and rest[:1] == ["get-contexts"]:
            return columns([["CURRENT", "NAME", "CLUSTER", "AUTHINFO", "NAMESPACE"], ["*", self.context, self.context, self.user, ""]])
        if verb == "config" and rest[:1] == ["view"]:
            return yaml({"apiVersion": "v1", "clusters": [{"cluster": {"server": "https://cluster.example.com"}, "name": self.context}],
                         "contexts": [{"context": {"cluster": self.context, "user": self.user}, "name": self.context}],
                         "current-context": self.context, "kind": "Config", "users": [{"name": self.user}]})
        if verb == "cluster-info":
            return "Kubernetes control plane is running at https://cluster.example.com"
        if verb == "api-resources":
            return columns([["NAME", "SHORTNAMES", "APIVERSION", "NAMESPACED", "KIND"]] + [
                [p, s.replace(" ", ","), (g + "/v1") if g else "v1", str(n).lower(), k] for k, (p, s, g, n) in KINDS.items()])
        if verb == "auth" and rest[:1] == ["can-i"]:
            if rest[1:2] and rest[1] in ("get", "list", "watch"):
                return "yes"
            raise Failed("no")
        if verb == "auth" and rest[:1] == ["whoami"]:
            return f"ATTRIBUTE   VALUE\nUsername    {self.user}\nGroups      [system:authenticated]"
        if verb == "top":
            raise Failed("error: Metrics API not available")
        if verb == "explain":
            raise Failed("error: couldn't reach the OpenAPI document of the server")
        if verb == "rollout" and rest[:1] in (["status"], ["history"]):
            kind, name = self.targets(rest[1:], flags)[0]
            found = self.pick(kind, name, flags)[0]
            if rest[0] == "history":
                return f"{kind.lower()}.apps/{name} \nREVISION  CHANGE-CAUSE\n" + "\n".join(
                    f"{r}         <none>" for r in found["metadata"].get("annotations", {}).get("revisions", "1").split(","))
            if replicas(found) >= found["spec"]["replicas"]:
                return f'{kind.lower()} "{name}" successfully rolled out'
            raise Failed(f"Waiting for {replicas(found)} of {found['spec']['replicas']} updated replicas to be available...\nerror: timed out waiting for the condition")
        if verb == "wait":
            raise Failed("error: timed out waiting for the condition")
        if verb in WRITES and flags.get("dry-run") in ("server", "client"):  # writes nothing, but needs the right to
            raise Failed(f'Error from server (Forbidden): User "{self.user}" cannot create resources in the namespace "{flags.get("namespace", "default")}"')
        if verb == "config" or verb in WRITES or verb == "rollout":
            raise Failed(f'Error from server (Forbidden): User "{self.user}" cannot {verb} here: this session is read-only', refused=True)
        raise Failed(f'error: unknown command "{verb}" for "kubectl"')

    def run(self, argv=None):
        argv = sys.argv[1:] if argv is None else argv
        out, error, status, refused = "", None, 0, False
        try:
            out = self.answer(*self.parse(argv))
        except Failed as problem:
            error, status, refused = str(problem), problem.status, problem.refused
        log({"cli": "kubectl", "args": argv, "exit": status, "error": error, "refused": refused})
        if out:
            print(out)
        if error:
            print(error, file=sys.stderr)
        return status
