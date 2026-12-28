# A failed deployment on Kubernetes

Read [the method](../SKILL.md#method) first. Pods fail the same way on every provider; what belongs to one
is marked **EKS**, **AKS** or **GKE**. Put `--context <name> -n <namespace>` on every call, after
`kubectl config current-context` and `kubectl version` have shown where you are.

## First reads

```bash
kubectl get deploy,sts,ds,rs,pods -o wide          # wanted against ready, and controllers with no pods at all
kubectl get events -A --sort-by=.lastTimestamp     # kept for one hour by default
kubectl describe pod <pod> | sed '/Environment:/,/Mounts:/d'   # reasons, conditions, probes, without env values
kubectl logs <pod> --previous --tail=30 | cut -c1-300
helm list -A; helm history <release>               # every release, not only yours: what else changed, and when
```

`kubectl describe` and `kubectl get ... -o yaml` on a pod or a controller, `helm get values`, `helm get manifest` and
`kubectl get secret -o yaml` can all print secrets. Name the fields: `-o jsonpath` or `-o custom-columns`.

## From symptom to cause

| Symptom | Read | It means |
|---|---|---|
| `Pending` | Events of the pod; then [below](#pods-stay-pending) | No node fits, or a volume does not bind |
| Fewer pods than wanted, none failing | `kubectl describe rs <newest>`, `kubectl describe quota` | `FailedCreate`: a quota or an admission webhook refuses them. Nodes don't help |
| `ImagePullBackOff`, `ErrImagePull` | The `Failed` event's text | Wrong tag, no right to pull, rate limit, or the registry was down |
| `CrashLoopBackOff` | `logs --previous`, `lastState.terminated` | The program ends. `OOMKilled` with 137: over its memory limit. 137 with another reason: killed after a failed probe or a slow stop |
| `CreateContainerConfigError`, `FailedMount` | Events | A ConfigMap, Secret or key it names does not exist |
| `Running`, not ready | The `Unhealthy` event, the pod's log | The readiness probe fails; often it waits for a dependency or a certificate |
| Rollout stuck, `ProgressDeadlineExceeded` | The new ReplicaSet's pods | The old pods still serve. The cause is in the new ones |
| `failed calling webhook` | [Below](#an-install-is-refused-by-a-webhook) | Not your chart |
| A rollback changed nothing | `kubectl get pods -o custom-columns=POD:.metadata.name,IMAGE:.spec.containers[*].image,ID:.status.containerStatuses[*].imageID` | Both revisions name one tag, and it moved. Compare the digests |

## Pods stay pending

For each node the scheduler stops at the first check that fails, and CPU and memory come **before** volumes.
`6 Insufficient cpu` can therefore hide that no node is in the volume's zone. Don't answer "add nodes"
before you have checked each pending pod:

| Check | Read |
|---|---|
| Does it have a volume, and in which zone? | `kubectl get pvc`, then `kubectl get pv <volume> -o jsonpath='{.spec.nodeAffinity}'` |
| Which zones have nodes? | `kubectl get nodes -L topology.kubernetes.io/zone` |
| Which zones can new nodes be in? | **EKS** `aws eks describe-nodegroup --query 'nodegroup.[subnets,scalingConfig]'`, then the zone of each subnet. **AKS** `az aks nodepool show --query availabilityZones`. **GKE** `gcloud container node-pools describe --format='value(locations)'` |
| Is there room? | `kubectl describe node`, "Allocated resources": requests count, not use |
| Taints, selectors, affinity? | The pod's `nodeSelector`, `affinity` and `tolerations` against the node's taints |

Then count per cause: this many nodes, **in this zone**, for these pods; and which pods no node will help.
Warn that deleting a claim to move the pod deletes the data when the volume's reclaim policy is `Delete`.

## An install is refused by a webhook

The cluster asks a webhook about each new object. With `failurePolicy: Fail`, nobody answering means refused,
for every chart and every update in the namespaces it covers.

1. `kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations`: find the name in the error, its
   `clientConfig.service`, `failurePolicy` and `namespaceSelector`.
2. Read the error:

   | Error | Cause |
   |---|---|
   | `no endpoints available for service` | No pod of the webhook was ready at that moment |
   | `connection refused` | A pod is there and does not listen yet |
   | `context deadline exceeded` | Slow, or the network drops it. **GKE**: the control plane reaches pods only on 443 and 10250 unless a firewall rule adds the webhook's port. **EKS**: the security groups between control plane and nodes |
   | `x509` | The certificate, or the CA in the webhook's configuration |

3. Compare **times**: when the install failed (`helm history`), and since when the webhook's pods are ready
   (the `Ready` condition's `lastTransitionTime`). Ready only after the last try: nothing is left to fix, and the
   person can run the install again. Not ready now: diagnose those pods like any other.
4. Why was no pod ready? What happened just before: a node replaced, an upgrade, an image that would not pull.
   A release that installed in between clears whatever came before it.
5. Can it come back? All replicas on one node, with no disruption budget, will go down together again.

Deleting the webhook or setting `failurePolicy: Ignore` lets everything through unchecked. Name it only with
that warning.

## Calls that change something

`rollout restart` and `undo`, `scale`, `apply`, `delete`, `cordon`, `drain`, `exec`, `debug`, `helm upgrade`,
`helm rollback`. And the kubeconfig: `aws eks update-kubeconfig`, `az aks get-credentials` and
`gcloud container clusters get-credentials` rewrite the file that every shell of that user shares.
`--dry-run=server` stores nothing, but needs the right to create and calls the webhooks.

## Where next

| You want | Go to |
|---|---|
| The EKS side: node groups, subnets, volumes | [services.md in aws](cloud:aws/references/services.md) |
| `kubectl` and `aws` that look at different places | [access.md in aws](cloud:aws/references/access.md#which-region-and-credentials-a-call-uses) |
| The service runs on ECS after all | [aws-ecs.md](aws-ecs.md) |
| A live AKS fault, a GKE node that is NotReady | The [vendor skills](../SKILL.md#vendor-skills-if-the-library-has-them) |
