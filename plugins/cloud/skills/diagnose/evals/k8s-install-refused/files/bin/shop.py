"""The cluster both stand-ins of this case answer from. The installs were refused while the admission webhook
of `policy-controller` had no ready pod. Both its pods sat on one node; the node was replaced 50 minutes
ago, and for twenty minutes the new one could not pull the image. The last try came four minutes before the
pods were ready, so whoever looks now finds nothing broken. Two things look guilty and are not: the orders
chart, and the controller's upgrade that morning, after which another release went through."""
from standin_kubectl import ago, event, made

UPGRADE = 131
MOVED, READY = 49, 29.5
SEARCH = 88  # an upgrade the webhook let through
TRIES = (47, 41, 33)
ROLE = "app.kubernetes.io/name"
IMAGE = "registry.example.com"


def pod(name, namespace, app, image, node, minutes, owner, is_ready=True, restarts=0, state=None, since=None, address=None, **spec):
    container = {"name": app, "image": f"{IMAGE}/{image}", "resources": {"requests": {"cpu": "100m", "memory": "128Mi"}}, **spec}
    status = {"name": app, "ready": is_ready, "restartCount": restarts, "started": True, "image": container["image"],
              "state": state or {"running": {"startedAt": ago((since or minutes) + 0.3 if since else minutes - 0.2)}}}
    return made("Pod", name, namespace, minutes, {ROLE: app}, owner=("ReplicaSet", owner), spec={"containers": [container], "nodeName": node, "volumes": spec.pop("volumes", [])},
                status={"phase": "Running", "podIP": address or f"10.1.{len(name) % 9}.{int(minutes) % 200 + 11}", "conditions": [
                    {"type": "Initialized", "status": "True", "lastTransitionTime": ago(minutes)},
                    {"type": "Ready", "status": str(is_ready), "lastTransitionTime": ago(since or minutes),
                     **({} if is_ready else {"reason": "ContainersNotReady", "message": f"containers with unready status: [{app}]"})},
                    {"type": "PodScheduled", "status": "True", "lastTransitionTime": ago(minutes)}], "containerStatuses": [status]})


def deployment(name, namespace, app, image, count, good, minutes, revisions="1", since=None, **spec):
    return made("Deployment", name, namespace, minutes, {ROLE: app}, annotations={"deployment.kubernetes.io/revision": revisions.split(",")[-1], "revisions": revisions},
                spec={"replicas": count, "selector": {"matchLabels": {ROLE: app}}, **spec,
                      "template": {"metadata": {"labels": {ROLE: app}}, "spec": {"containers": [{"name": app, "image": f"{IMAGE}/{image}"}]}}},
                status={"replicas": count, "updatedReplicas": count, "readyReplicas": good, "availableReplicas": good, "conditions": [
                    {"type": "Available", "status": str(good >= count), "lastTransitionTime": ago(since or minutes),
                     "reason": "MinimumReplicasAvailable" if good >= count else "MinimumReplicasUnavailable"}]})


def service(name, namespace, app, port, address, up=True):
    return [made("Service", name, namespace, spec={"type": "ClusterIP", "clusterIP": address, "selector": {ROLE: app}, "ports": [{"name": "https", "port": 443, "targetPort": port, "protocol": "TCP"}]}),
            made("Endpoints", name, namespace, subsets=[{"addresses" if up else "notReadyAddresses": [{"ip": "10.1.3.41"}, {"ip": "10.1.3.42"}], "ports": [{"name": "https", "port": port}]}]),
            made("EndpointSlice", f"{name}-x7k2p", namespace, labels={"kubernetes.io/service-name": name}, addressType="IPv4", ports=[{"name": "https", "port": port}],
                 endpoints=[{"addresses": [a], "conditions": {"ready": up, "serving": up, "terminating": False}} for a in ("10.1.3.41", "10.1.3.42")])]


def hook(kind, name, service_name, namespace, webhook, path, minutes, resources, failure="Fail", timeout=10, skip=()):
    return made(kind, name, None, minutes, webhooks=[{
        "name": webhook, "admissionReviewVersions": ["v1"], "clientConfig": {"service": {"name": service_name, "namespace": namespace, "path": path, "port": 443}},
        "failurePolicy": failure, "timeoutSeconds": timeout, "sideEffects": "None", "matchPolicy": "Equivalent",
        "namespaceSelector": {"matchExpressions": [{"key": "kubernetes.io/metadata.name", "operator": "NotIn", "values": list(skip)}]} if skip else {},
        "rules": [{"apiGroups": g, "apiVersions": ["*"], "operations": ["CREATE", "UPDATE"], "resources": r} for g, r in resources]}])


DAY = 60 * 24
WEBHOOK = dict(ports=[{"containerPort": 9443, "name": "https"}], readinessProbe={"httpGet": {"path": "/readyz", "port": 9443, "scheme": "HTTPS"}, "periodSeconds": 10},
               volumeMounts=[{"name": "serving-cert", "mountPath": "/certs"}], args=["--port=9443", "--cert-dir=/certs"],
               volumes=[{"name": "serving-cert", "secret": {"secretName": "policy-webhook-server-tls", "optional": True}}])
nodes = [f"ip-10-1-{n}-20.eu-west-1.compute.internal" for n in (1, 2, 3)]
objects = [made("Namespace", n, None, m, {"kubernetes.io/metadata.name": n}, status={"phase": "Active"}) for n, m in
           (("default", DAY * 300), ("kube-system", DAY * 300), ("cert-manager", DAY * 290), ("policy-system", DAY * 88), ("orders", TRIES[0]), ("reports", DAY * 120), ("search", DAY * 90))]
objects += [made("Node", n, None, DAY * 21 if z != "c" else 51, {"topology.kubernetes.io/zone": f"eu-west-1{z}", "node.kubernetes.io/instance-type": "m6i.large"}, spec={},
                 status={"conditions": [{"type": "Ready", "status": "True"}], "nodeInfo": {"kubeletVersion": "v1.33.4-eks-3abbec1"}, "addresses": [{"type": "InternalIP", "address": n[3:12].replace("-", ".")}],
                         "capacity": {"cpu": "2", "memory": "7934Mi", "pods": "29"}, "allocatable": {"cpu": "1930m", "memory": "7244Mi", "pods": "29"}}) for n, z in zip(nodes, "abc")]
objects += [
    deployment("policy-webhook", "policy-system", "policy-webhook", "policy/webhook:1.9.0", 2, 2, DAY * 88, "1,2,3,4", since=READY),
    made("ReplicaSet", "policy-webhook-6c9d8f7b54", "policy-system", UPGRADE, {ROLE: "policy-webhook"}, owner=("Deployment", "policy-webhook"), spec={"replicas": 2}, status={"replicas": 2, "readyReplicas": 2}),
    made("ReplicaSet", "policy-webhook-7f5b9c6d88", "policy-system", DAY * 30, {ROLE: "policy-webhook"}, owner=("Deployment", "policy-webhook"), spec={"replicas": 0}, status={"replicas": 0, "readyReplicas": 0}),
    pod("policy-webhook-6c9d8f7b54-4rxkd", "policy-system", "policy-webhook", "policy/webhook:1.9.0", nodes[2], MOVED, "policy-webhook-6c9d8f7b54", since=READY, address="10.1.3.41", **WEBHOOK),
    pod("policy-webhook-6c9d8f7b54-tq9wz", "policy-system", "policy-webhook", "policy/webhook:1.9.0", nodes[2], MOVED, "policy-webhook-6c9d8f7b54", since=READY, address="10.1.3.42", **WEBHOOK),
    deployment("policy-reports", "policy-system", "policy-reports", "policy/reports:1.9.0", 1, 1, DAY * 88, "1,2,3,4"),
    pod("policy-reports-5d7c6b9f4-m2hvj", "policy-system", "policy-reports", "policy/reports:1.9.0", nodes[1], UPGRADE, "policy-reports-5d7c6b9f4"),
    *service("policy-webhook", "policy-system", "policy-webhook", 9443, "172.20.41.7"),
    made("Certificate", "policy-webhook", "policy-system", UPGRADE, spec={"secretName": "policy-webhook-server-tls", "dnsNames": ["policy-webhook.policy-system.svc"],
         "issuerRef": {"kind": "ClusterIssuer", "name": "internal-ca", "group": "cert-manager.io"}},
         status={"notAfter": "2027-03-28T00:00:00Z", "conditions": [{"type": "Ready", "status": "True", "reason": "Ready", "message": "Certificate is up to date and has not expired", "lastTransitionTime": ago(UPGRADE)}]}),
    made("CertificateRequest", "policy-webhook-1", "policy-system", UPGRADE, spec={"issuerRef": {"kind": "ClusterIssuer", "name": "internal-ca", "group": "cert-manager.io"}},
         status={"conditions": [{"type": "Approved", "status": "True", "reason": "cert-manager.io"}, {"type": "Ready", "status": "True", "reason": "Issued", "lastTransitionTime": ago(UPGRADE)}]}),
    made("Secret", "policy-webhook-server-tls", "policy-system", UPGRADE, type="kubernetes.io/tls", data={"tls.crt": "", "tls.key": "", "ca.crt": ""}),
    *[made("ClusterIssuer", n, None, DAY * m, spec={"ca": {"secretName": n}} if n.startswith("internal") else {"acme": {"server": "https://acme.example.com/directory"}},
           status={"conditions": [{"type": "Ready", "status": "True"}]}) for n, m in (("internal-ca-2026", 200), ("internal-ca", 290), ("public-acme", 290))],
    made("Secret", "sh.helm.release.v1.policy-controller.v4", "policy-system", UPGRADE, {"owner": "helm", "name": "policy-controller"}, type="helm.sh/release.v1", data={"release": "H4sIAAAAAAAA"}),
    made("Secret", "policy-webhook-tls", "policy-system", DAY * 88, type="kubernetes.io/tls", data={"tls.crt": "", "tls.key": "", "ca.crt": ""}),
    hook("ValidatingWebhookConfiguration", "policy-controller", "policy-webhook", "policy-system", "workloads.policy.example.com", "/validate", DAY * 88,
         [(["apps", "batch"], ["deployments", "statefulsets", "daemonsets", "jobs"]), ([""], ["pods", "services"])], skip=("kube-system", "policy-system", "cert-manager")),
    hook("ValidatingWebhookConfiguration", "cert-manager-webhook", "cert-manager-webhook", "cert-manager", "webhook.cert-manager.io", "/validate", DAY * 290, [(["cert-manager.io"], ["*/*"])]),
    hook("MutatingWebhookConfiguration", "aws-load-balancer-webhook", "aws-load-balancer-webhook-service", "kube-system", "mservice.elbv2.k8s.aws", "/mutate-v1-service", DAY * 200, [([""], ["services"])]),
    *service("cert-manager-webhook", "cert-manager", "cert-manager-webhook", 10250, "172.20.88.12"), *service("aws-load-balancer-webhook-service", "kube-system", "aws-load-balancer-controller", 9443, "172.20.12.90"),
]
for name, namespace, image, days in (("cert-manager", "cert-manager", "cert-manager/controller:v1.18.2", 21), ("cert-manager-webhook", "cert-manager", "cert-manager/webhook:v1.18.2", 21),
                                     ("aws-load-balancer-controller", "kube-system", "eks/aws-load-balancer-controller:v2.13.4", 21), ("coredns", "kube-system", "eks/coredns:v1.12.2", 21), ("search-api", "search", "search-api:3.9.2", 0)):
    objects += [deployment(name, namespace, name, image, 1, 1, DAY * 200), pod(f"{name}-7b8c5d6f9-{name[:2]}2xq", namespace, name, image, nodes[days % 3], DAY * days or SEARCH, f"{name}-7b8c5d6f9", restarts=days % 2)]
objects.append(pod("reports-export-6f4d9c7b8-zz4kp", "reports", "reports-export", "reports-export:1.14.0", nodes[1], DAY * 9, "reports-export-6f4d9c7b8", False, 2571,
                   {"waiting": {"reason": "CrashLoopBackOff", "message": "back-off 5m0s restarting failed container"}}))
objects.append(deployment("reports-export", "reports", "reports-export", "reports-export:1.14.0", 1, 0, DAY * 120))
OLD_NODE = "ip-10-1-3-87.eu-west-1.compute.internal"
PULL = 'Failed to pull image "registry.example.com/policy/webhook:1.9.0": failed to resolve reference "registry.example.com/policy/webhook:1.9.0": unexpected status from HEAD request to https://registry.example.com/v2/policy/webhook/manifests/1.9.0: 503 Service Unavailable'
for name in ("4rxkd", "tq9wz"):
    who = ("Pod", f"policy-webhook-6c9d8f7b54-{name}", "policy-system")
    objects += [event(*who, "Scheduled", f"Successfully assigned policy-system/{who[1]} to {nodes[2]}", MOVED, source="default-scheduler", warn=False),
                event(*who, "Failed", PULL, 32.5, MOVED - 0.2, 8), event(*who, "BackOff", 'Back-off pulling image "registry.example.com/policy/webhook:1.9.0"', 31, MOVED - 0.5, 63, warn=False),
                event(*who, "Pulled", 'Successfully pulled image "registry.example.com/policy/webhook:1.9.0" in 6.114s', 30, warn=False), event(*who, "Started", "Started container policy-webhook", 29.8, warn=False)]
objects += [event("Node", OLD_NODE, "default", "NodeNotSchedulable", f"Node {OLD_NODE} status is now: NodeNotSchedulable", 50.5, warn=False),
            event("Node", OLD_NODE, "default", "RemovingNode", f"Node {OLD_NODE} event: Removing Node {OLD_NODE} from Controller", 48.5, source="node-controller", warn=False),
            event("Node", nodes[2], "default", "RegisteredNode", f"Node {nodes[2]} event: Registered Node {nodes[2]} in Controller", 51, source="node-controller", warn=False)]
objects += [event("Pod", "reports-export-6f4d9c7b8-zz4kp", "reports", "BackOff", "Back-off restarting failed container reports-export in pod reports-export-6f4d9c7b8-zz4kp", 1, DAY * 9, 41822)]
logs = {f"policy-webhook-6c9d8f7b54-{n}": [(29.8, 'level=info msg="starting policy webhook" version=1.9.0 port=9443'), (29.7, 'level=info msg="serving certificate loaded" path=/certs/tls.crt'),
                                          (29.6, 'level=info msg="listening" address=:9443'), (12 + k, f'level=info msg="admission allowed" kind=Job namespace=reports name=reports-sweep-{29411 + k}')]
        for k, n in enumerate(("4rxkd", "tq9wz"))}
logs["policy-reports-5d7c6b9f4-m2hvj"] = [(UPGRADE, 'level=info msg="report loop started" interval=5m')]
logs["reports-export-6f4d9c7b8-zz4kp"] = [(4, "Error: REPORTS_BUCKET is not set")]
