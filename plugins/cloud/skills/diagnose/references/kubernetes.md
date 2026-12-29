# A failed deployment on Kubernetes

Read [the method](../SKILL.md#method) first. Put `--context <name> -n <namespace>` on every call. What belongs
to one provider is marked **EKS**, **AKS** or **GKE**.

## First reads

```bash
kubectl get deploy,sts,ds,rs,pods -o wide          # wanted against ready, and controllers with no pods at all
kubectl get events -A --sort-by=.lastTimestamp | cut -c1-300
helm list -A; helm history <release>               # every release, not only theirs: what else changed, and when
# one pod: since when it is in its state, and how its containers ended
kubectl get pod <pod> -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason} since {.lastTransitionTime}{"\n"}{end}{range .status.initContainerStatuses[*]}init {.name} restarts={.restartCount} waiting={.state.waiting.reason} last={.lastState.terminated.reason} exit={.lastState.terminated.exitCode}{"\n"}{end}{range .status.containerStatuses[*]}{.name} ready={.ready} restarts={.restartCount} waiting={.state.waiting.reason} last={.lastState.terminated.reason} exit={.lastState.terminated.exitCode}{"\n"}{end}{range .spec.containers[*]}{.name} {.resources}{"\n"}{end}'
```

`kubectl describe` on a pod or its controller, `-o yaml`, `-o json`, `helm get values` and `helm get manifest` print
environment values, commands and arguments, and passwords with them. Name the fields you want, as above.

## Where the obvious reading is wrong

| You see | Mind |
|---|---|
| Fewer pods than wanted, none failing | `FailedCreate` on the ReplicaSet: a quota or a webhook refuses them. Nodes don't help |
| `OOMKilled` | Over its own limit, or the node ran out: compare the limit with the node's memory before you say "raise it" |
| Exit 137, another reason | SIGKILL: a failed liveness probe or a slow stop. It does not clear memory: look for a killed child process in the log |
| A rollback changed nothing | One tag, moved. Compare `.status.containerStatuses[*].imageID` of old and new pods |

## Pods stay pending

`0/9 nodes are available: 9 Insufficient cpu` counts each node under the **first** check it fails: taints and
affinity, then CPU, memory and pod count, then volumes. So it can hide that no node is in the volume's zone. Before
you answer "add nodes", read for each pending pod:

- its volume's zone: `kubectl get pv <volume> -o jsonpath='{.spec.nodeAffinity}'`
- the zones that have nodes: `kubectl get nodes -L topology.kubernetes.io/zone`
- the zones new nodes can be in. **EKS** `aws eks describe-nodegroup --query 'nodegroup.[subnets,scalingConfig]'`, then
  each subnet's zone; a node group keeps the subnets it was made with, so another zone needs another group; with Karpenter or Auto Mode, the zones in
  `kubectl get nodepools -o yaml`. **AKS**
  `az aks nodepool show --query availabilityZones`. **GKE** `gcloud container node-pools describe
  --format='value(locations)'`

Answer per cause: this many nodes, **in this zone**, for these pods; and which pods no node will help. Deleting a
claim to move its pod deletes the data when the volume's reclaim policy is `Delete`: warn.

## An install is refused by a webhook

`admission webhook ... denied the request` is a verdict on the manifest. `failed calling webhook` means nobody
answered: no chart version helps, unless the chart installs that webhook itself.

1. `no endpoints available`: no ready pod at that moment. `context deadline exceeded`: often the network. **GKE**: the
   control plane reaches pods only on 443 and 10250 until a firewall rule adds the pod's port, not the Service's.
   **EKS**: the security groups between control plane and nodes.
2. Compare times: when the install failed (`helm history`), and since when the webhook's pods are `Ready`. Ready only
   after the last try: that cause is gone, and the person can try the install again.
3. Say why no pod was ready. Compare ages in `kubectl get rs,pods,nodes`: pods as old as their ReplicaSet came with a
   release; pods much younger were recreated, so look for a node that came or went, or an eviction. Then the pods'
   own events: an image that would not pull, a certificate, a probe. A release that installed in between clears
   whatever came before it.
4. Say whether it can come back: all replicas on one node, no disruption budget.

Deleting the webhook or setting `failurePolicy: Ignore` turns the check off for everybody: name it only with that
warning. A failed first install holds its name until `helm uninstall`; on a release that ever worked, that removes
what is running.

`aws eks update-kubeconfig`, `az aks get-credentials` and `gcloud container clusters get-credentials` rewrite the
kubeconfig that every shell of that user shares: don't.

## Where next

| You want | Go to |
|---|---|
| Node groups, subnets and volumes on EKS | [services.md in aws](cloud:aws/references/services.md) |
| `kubectl` and `aws` that look at different places | [access.md in aws](cloud:aws/references/access.md#which-region-and-credentials-a-call-uses) |
| The right subscription for AKS, the right project for GKE, and read calls that print no secret | [azure](cloud:azure), [gcp](cloud:gcp) |
| A live AKS fault, a GKE node that is NotReady | If this page did not settle it, a vendor's skill, if you have it: [what it does unasked](../SKILL.md#vendor-skills) |
| The service runs on ECS after all | [aws-ecs.md](aws-ecs.md) |
