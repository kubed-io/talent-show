---
name: diagnose
description: "Use when a deployment, rollout, rollback, install or plan went wrong, or a workload won't start or stay up, on ECS or Kubernetes (EKS, AKS, GKE): tasks or pods that restart, stay pending or never turn healthy, failing health checks, CrashLoopBackOff, ImagePullBackOff, out of memory, a refused helm install, a rollback that changed nothing. Also when the person already blames something, or asks only for the fix ('what grace period', 'how many nodes'), and nobody has checked the cause."
---

# Diagnose a failed deployment

## Method

1. **Say where you are**: account and region, or context and namespace, as the tool confirms them.
2. **Look at the failed thing before it is gone.** Stopped tasks and cluster events last about an hour;
   after that only logs and history are left.
3. **List what changed**, with times: definition, image digest, values, nodes, certificates. Go back
   several versions, not one: if an older one had the same difference, read how it ran. Well? Then it
   is not the cause by itself.
4. **Take the first failure, not the loudest.** Line events up with changes. What repeats most is usually
   a reaction: a health check, a retry, a back-off.
5. **Try to prove the guess wrong**, the person's and then your own. Say what you would see if it were false,
   and read that. Several things changed at once? Each is a suspect until something parts them.
6. **Look for what is missing.** A pod never created is not in the list of failing pods.

## Where to go

| Symptom | Page |
|---|---|
| ECS: tasks keep stopping, a service never stable, health checks failing, a rollback without effect | [aws-ecs.md](references/aws-ecs.md) |
| Kubernetes, any provider: pods pending, restarting or not ready, an install refused, a rollout stuck | [kubernetes.md](references/kubernetes.md) |
| Terraform wants to change things nobody touched | Look for the var-file before reading the plan. Only `terraform.tfvars` and `*.auto.tfvars` load by themselves; any other without `-var-file` means defaults, and no warning |
| "There is nothing there" | The region in effect: an environment variable beats the profile. [access.md](cloud:aws/references/access.md#which-region-and-credentials-a-call-uses) |
| A replication task (change data capture) fails to resume | Is its checkpoint older than the database? A rebuild from a snapshot loses it. On AWS: `RecoveryCheckpoint` in `dms describe-replication-tasks`, `InstanceCreateTime` in `rds describe-db-instances` |
| Another AWS service | The method, with the read calls in [aws](cloud:aws) |
| Signs of an intruder | [security](cloud:security) |

## Rules

| Rule | Because |
|---|---|
| Change nothing: no restart, rollback, scaling, `exec` or debug pod. Give the person the command; don't offer to run it | A restart destroys the evidence |
| Never print environment values, helm values or a secret. Take names; compare without showing | Definitions hold passwords; a transcript keeps them |
| From logs take the error and the lines just before it, cut short | They hold secrets too |
| Report a denied read as denied | It is not "none" |

## The answer

| Part | Holds |
|---|---|
| Cause | One sentence, and whether the person's guess holds |
| Evidence | What you read, with times |
| Ruled out | Each other suspect and what cleared it. Not cleared? Still a suspect: say so |
| How sure | Certain or likely; what you inferred or could not read |
| Next | What a person could do, safest first |

## Vendor skills, if the library has them

| Skill | Use it when | Mind |
|---|---|---|
| `aws-containers` | Building or running ECS and EKS, ECS deployment logs | Goes on to change things |
| `aws-investigation` | An alarm or error spike across AWS services | |
| `aks-troubleshooting` | A live fault on AKS | |
| `gke-node-notready` | A GKE node is NotReady | Rewrites the kubeconfig |
| `gke-workload-troubleshooting`, `azure-diagnostics` | Only if asked for | The first goes on to commit and open a pull request; the second can start a privileged debug pod |

A new cause: a row on the platform's page, with how you know.
