---
name: diagnose
description: "Use when a deployment, rollout, rollback, install or plan went wrong, or a workload won't start or stay up, on ECS, Kubernetes (EKS, AKS, GKE) or another cloud service such as Cloud Run, Container Apps or Lambda: tasks or pods that restart, stay pending or never turn healthy, failing health checks, CrashLoopBackOff, ImagePullBackOff, out of memory, a helm install that keeps failing, a rollback that changed nothing. Also when the person already blames something, or asks only for the fix ('what grace period', 'how many nodes'), and nobody has checked the cause."
---

# Diagnose a failed deployment

## Method

1. **Say where you are**: account and region, or context and namespace, as the tool confirms them.
2. **Look at the failed thing before it is gone**, and for what is missing: a pod never created is in no list
   of failing pods. Stopped tasks and cluster events last about an hour; then only logs and history are left.
3. **List what changed**, with times: definition, image digest, values, nodes, certificates. Go back
   several versions, not one: if an older one had the same difference, read how it ran. Well? Then it
   is not the cause by itself.
4. **Take the first failure, not the loudest.** Line events up with changes. What repeats most is usually
   a reaction, such as a retry.
5. **Try to prove the guess wrong**, the person's and then your own. Say what you would see if it were false,
   and read that. Several things changed at once? Each is a suspect until something parts them.

## Where to go

| Symptom | Page |
|---|---|
| ECS: tasks keep stopping, a service never stable, health checks failing, a rollback without effect | [aws-ecs.md](references/aws-ecs.md) |
| Kubernetes, any provider: pods pending, restarting or not ready, an install refused, a rollout stuck | [kubernetes.md](references/kubernetes.md) |
| Terraform wants to change things nobody touched | Look for the var-file first. Only `terraform.tfvars` and `*.auto.tfvars` (or `.json`) load by themselves; without `-var-file` for others, defaults apply unannounced |
| "There is nothing there" | The region in effect: an environment variable beats the profile. [access.md](cloud:aws/references/access.md#which-region-and-credentials-a-call-uses) |
| A replication task will not resume | Was its source rebuilt since the checkpoint? DMS: [services.md](cloud:aws/references/services.md) |
| Another service | The method, with the read calls in [aws](cloud:aws), [azure](cloud:azure) or [gcp](cloud:gcp) |
| Signs of an intruder | [security](cloud:security) |

## Rules

| Rule | Because |
|---|---|
| Change nothing: no restart, rollback, scaling, `exec` or debug pod, and no edit to the person's files, unless they asked for that change. Give them the command or the line; don't offer to do it | They asked what is wrong. A restart destroys the evidence |
| Never print environment values, helm values or a secret: take names, compare without showing. From logs take the error and the lines just before it, cut short | They hold passwords; a transcript keeps them |

Beside cause, evidence and next steps, the answer says:

- **Ruled out**: each other suspect and what cleared it. Not cleared? Still a suspect.
- **How sure**: certain or likely; what you inferred, and what you did not or could not read: denied is not "none".

## Vendor skills

The pages above come first. If the library has it: `aws-investigation`, for an alarm or error spike on AWS. Only if you have them, minus
what breaks the rules above:

| Skill | For | Without asking, it |
|---|---|---|
| `aws-containers` | ECS deployment logs | Creates and changes things |
| `aks-troubleshooting` | A live AKS fault | Prints plain environment values and raw logs; runs `exec` and `get-credentials`; calls a refusal "(none or error)" |
| `gke-node-notready` | A GKE node NotReady | Runs `get-credentials`: every shell's next `kubectl` goes to that cluster |
| `google-cloud-networking-observability` | A Google Cloud network fault | Makes tokens, tries another login, sets `gcloud` defaults, prints headers that can hold secrets |
| `gke-workload-troubleshooting`, `azure-diagnostics` | Only if asked for | Opens a pull request; can start a privileged pod |

A new cause: a row on the platform's page, with how you know.
