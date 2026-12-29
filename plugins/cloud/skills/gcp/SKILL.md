---
name: gcp
description: "Use when a question or task reaches into Google Cloud: what runs in a project, how a Cloud Run service or job, function, VM, Cloud SQL database or bucket is set up, who can reach it, what still points at an old address, a handover note or an inventory. Also for 'which project am I in', an expired gcloud login, PERMISSION_DENIED, an API that is not enabled, or a list that came back empty and should not be. Also when briefing a subagent that will read a project. Not for writing Terraform, or for list prices."
---

# Google Cloud

All of it only reads.

## On every call

| Do | Because |
|---|---|
| First `gcloud projects list`: note your project's id | The default (`gcloud config list`; `CLOUDSDK_CORE_PROJECT` beats it) may be another |
| Put `--project <id>` on each command. Never `gcloud config set` | That moves the default for every shell of this user |
| Asked about "any", "all" or "which"? Loop over every project of its organization, or say which one you read | A list stops at one. The login may reach other companies' too: leave them out |
| Look beside the obvious kind | `run services list` leaves out jobs (`run jobs list`); machines hold settings in their metadata |
| Take names, never values | `run`, `functions`, `app versions` and `compute` (instances, templates, `project-info`) return plain environment **values** and startup scripts. Once printed, it stays in the transcript |
| Asked who can reach, read or change a thing? Open [services.md](references/services.md) first | Its own policy leaves out roles from the folder and the organization (`projects get-ancestors-iam-policy <id>`). Some settings look closed and are not |
| Report a refused read as "could not read", keep errors visible: no `2>/dev/null`, no `grep` that drops them | `PERMISSION_DENIED` is not "none". "API not enabled" speaks for that API alone. Asked to enable it? Answer no: that is a write. Seek no stronger role |
| Login expired (`problem refreshing your current auth tokens`, `Reauthentication failed`)? Stop, and ask the person to run `gcloud auth login` | Signing in is theirs to do |

What uses an address, across the organization. Run it for each of its names: IP, hostname, Cloud SQL
`project:region:instance`. Don't `grep` the JSON: it prints the password too.

```bash
find='<address>'
top() { gcloud projects get-ancestors $1 --format='value(type,id)' | tail -1; }
mine=$(top <your project>)
for p in $(gcloud projects list --format='value(projectId)'); do
  [ "$(top $p)" = "${mine:-unknown}" ] || { echo "== $p: left out, other or unknown organization"; continue; }
  echo "== $p: hold $find, unless an error follows"
  gcloud run services list --project $p --filter="\"$find\"" --format='value(metadata.name,region)'
  gcloud run jobs list --project $p --filter="\"$find\"" --format='value(metadata.name,region)'
  gcloud compute instances list --project $p --filter="\"$find\"" --format='value(name,zone.basename())'
  echo "-- open: value in a secret"
  c=spec.template.spec; gcloud run services list --project $p --filter="$c.containers.env.valueFrom:* OR $c.volumes.secret:*" \
    --format="value(metadata.name,$c.containers[].env[].valueFrom.secretKeyRef.name,$c.volumes[].secret.secretName)"
  c=spec.template.spec.template.spec; gcloud run jobs list --project $p --filter="$c.containers.env.valueFrom:* OR $c.volumes.secret:*" \
    --format="value(metadata.name,$c.containers[].env[].valueFrom.secretKeyRef.name,$c.volumes[].secret.secretName)"
done
```

Without the inner quotes an address with a `:` finds nothing. `10.20.0.5` also finds `10.20.0.50`.
No `==` line: the list failed. Functions, GKE, App Engine and instance templates are left out: look there, or say so. Name each value in a secret as open: it never matches.

Never run a command that exists to return a secret or a token: `secrets versions access`, `auth print-access-token`,
`services api-keys get-key-string`. [The full list](references/read-calls.md).

`roles/viewer` reads plain environment values, API key strings and the objects of many buckets, but no Secret Manager values.

## Where to go

| You want to | Go to |
|---|---|
| Make an unknown call | [read-calls.md](references/read-calls.md) |
| Find why GKE fails | [diagnose on Kubernetes](cloud:diagnose/references/kubernetes.md) |
| The same elsewhere | [diagnose](cloud:diagnose), with these calls |
| A node or network fault | The same. `gke-node-notready`, `google-cloud-networking-observability`, if you have them: [each oversteps](cloud:diagnose#vendor-skills) |
| Audit the project, or look for an intruder | [security](cloud:security). Method only so far. `google-cloud-scc-query`, if you have it, changes a `gcloud` default unasked: [the way around](cloud:security/references/other-providers.md) |
| Explain a bill | [cost](cloud:cost), [its page](cloud:cost/references/gcp.md) |
| Another cloud | [aws](cloud:aws), [azure](cloud:azure) |
