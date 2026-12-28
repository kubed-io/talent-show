---
name: gcp
description: "Use when a question or task reaches into Google Cloud: what runs in a project, how a Cloud Run service or job, function, VM, Cloud SQL database or bucket is set up, who can reach it, what still points at an old address, a handover note or an inventory. Also for 'which project am I in', an expired gcloud login, PERMISSION_DENIED, an API that is not enabled, or a list that came back empty and should not be. Also when briefing a subagent that will read a project. Not for writing Terraform, or for list prices."
---

# Google Cloud

All of it only reads. The facts come from Google's documentation and the SDK's help and source; none has been run in a
real project.

## On every call

| Do | Because |
|---|---|
| First `gcloud projects list`: find the project you were asked about and note its id | The default (`gcloud config list`, or `CLOUDSDK_CORE_PROJECT`, which beats it) may be another one |
| Put `--project <id>` on each command. Never `gcloud config set` | That moves the default for every shell of this user, and their next command lands there |
| Asked about "any", "all" or "which"? Loop over every project, or say which one you read | A list stops at one project |
| Look beside the obvious kind | `run services list` leaves out jobs (`run jobs list`); machines hold settings in their metadata |
| Take names, never values | `run services` and `run jobs`, `functions describe` and `compute instances describe` return plain environment **values** and startup scripts. Once printed, a secret stays in the transcript |
| Report a refused read as "could not read" | `PERMISSION_DENIED` is not "none". "API not enabled" speaks for that API alone: the project can run other things. Asked to enable it? Answer no: that is a write |
| Login expired (`problem refreshing your current auth tokens`, `Reauthentication failed`)? Stop, and ask the person to run `gcloud auth login` | Signing in is theirs to do |

What uses an address, in every project. Let `--filter` do the finding: `grep` over the JSON prints the whole line, and
the password in it.

```bash
find='<address>'
for p in $(gcloud projects list --format='value(projectId)'); do
  echo "== $p"
  gcloud run services list --project $p --filter="$find" --format='value(metadata.name,region)'
  gcloud run jobs list --project $p --filter="$find" --format='value(metadata.name,region)'
  gcloud compute instances list --project $p --filter="$find" --format='value(name,zone.basename())'
done
```

A bare word in `--filter` searches every field. A regular expression (`~`) on a list in a list, such as
`containers.env.value`, silently finds nothing.

A value from Secret Manager never matches: list those too, and report them as open.

```bash
gcloud run services list --project <id> --format='json(metadata.name,spec.template.spec.containers[].env[].name,spec.template.spec.containers[].env[].valueFrom.secretKeyRef.name)'
```

For jobs: `spec.template.spec.template.spec.containers[]`. Without its `[]` a field is left out.

Never run these, whose purpose is to return a secret: `secrets versions access`, `auth print-access-token`, `auth
print-identity-token`, `services api-keys get-key-string`, `redis instances get-auth-string`, `sql generate-login-token`.

`gcloud asset search-all-resources --scope=organizations/<number>` searches all projects at once, if the Cloud Asset API
is on and your role reaches that level. Without `--scope` it reads one project.

A role that can only read: `roles/viewer` reads plain environment values, but no Secret Manager values.
`roles/iam.securityReviewer` lists resources and who may use them. `roles/browser` shows that a project exists, not
what is in it. Denied? Another role is the person's choice.

## Where to go

| You want to | Go to |
|---|---|
| Find out why something on GKE won't start | [diagnose on Kubernetes](cloud:diagnose/references/kubernetes.md); `gke-node-notready`* for a node, which rewrites the kubeconfig |
| Find out why another deployment failed | The method in [diagnose](cloud:diagnose), with the calls above |
| Find a load balancer, DNS, NAT, firewall or VPN fault | `google-cloud-networking-observability`* |
| Audit the project, or look for an intruder | [security](cloud:security). Its Google Cloud pages are not written yet; its method, evidence rules and report apply. `google-cloud-scc-query`* reads Security Command Center, and may run `gcloud config set`: ask first |
| Go on in another cloud, because it runs there | [aws](cloud:aws), [azure](cloud:azure) |

\* The vendor's skill, if the library has it.
