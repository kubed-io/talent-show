# Who can reach it, and who can change it, on Google Cloud

Access adds up: a grant on the resource, on its project, on a folder or on the organization is enough. A command for one resource
shows only the grants made on that resource, so "no `allUsers` here" is not yet "closed".

## A bucket

```bash
gcloud storage buckets describe gs://<bucket> --format='yaml(name,public_access_prevention,uniform_bucket_level_access,default_acl)'
gcloud storage buckets get-iam-policy gs://<bucket> --format=json
gcloud org-policies describe storage.publicAccessPrevention --project <id> --effective
```

| You see | It means |
|---|---|
| `allUsers` in a role | Anyone, without a login |
| `allAuthenticatedUsers` | Anyone signed in with any Google account, not only your organization's |
| `public_access_prevention: enforced` | Closed to both, whatever else is granted |
| `inherited` | **Not a yes.** The organization policy decides: closed only if the third command says it is enforced. Could not read it? Say so |
| `uniform_bucket_level_access` is not `true` | Each object can have its own access list, which the bucket's policy **does not show** |

In the last case read the objects' lists too. The first command prints the names of those open to everybody; without `/**` you get
the top level only:

```bash
gcloud storage objects list 'gs://<bucket>/**' --filter='acl.entity:(allUsers allAuthenticatedUsers)' --format='value(name,acl[].entity.list())' --limit=20
echo '-- one object whose list you may not see:'
gcloud storage objects list 'gs://<bucket>/**' --filter='-acl:*' --format='value(name)' --limit=1
```

A name under the last line means that the first list proves nothing: seeing an object's list takes `storage.objects.getIamPolicy`,
which `roles/viewer` lacks. Say "could not read". Twenty names? There may be more. `default_acl` is what new objects get, so an open
one keeps opening them.

## Who can change it

```bash
gcloud projects get-ancestors-iam-policy <id> --format=json
```

- It returns the policy of the project and of each folder and the organization above it; `type` and `id` say which. Add the bucket's
  own policy. One refused level fails the whole call: then read `projects get-iam-policy <id>`, and say that the levels above it are open.
- `roles/owner`, `roles/editor` and `roles/storage.admin` can change a bucket. `projectEditor:<id>` in a bucket's policy means
  everybody who has `roles/editor` on that project.
- A `group:` is many people, and this call does not list them.
- `roles/iam.securityReviewer` reads all of these policies; `roles/viewer` does not read a bucket's.

## Other kinds

Add `--project <id>` to each.

| Kind | Read | Open when | Mind |
|---|---|---|---|
| Cloud SQL | `sql instances list --format='json(name,settings.ipConfiguration)'` | `ipv4Enabled`, and `authorizedNetworks` holds `0.0.0.0/0` | An empty list is not "nobody": the Cloud SQL proxy and connectors need no entry, only a role such as `roles/cloudsql.client` |
| Cloud Run | `run services get-iam-policy <name> --region <region>`; `run services list --format='json(metadata.name,metadata.annotations)'` | `allUsers` has `roles/run.invoker`, **or** the annotation `run.googleapis.com/invoker-iam-disabled` is `true`, which the policy does not show | `run.googleapis.com/ingress`: `all` is the whole internet |
| Functions | `functions get-iam-policy <name> --region <region>`, **and** `run services get-iam-policy <service> --region <region>` for a 2nd gen one | `allUsers` may invoke it, in either | A 2nd gen function is guarded by the Cloud Run service under it. The first call does not show that; its warning names the service |
| Virtual machines | `compute instances list --format='value(name,networkInterfaces[].accessConfigs[].natIP)'`, `compute firewall-rules list --format='json(name,direction,disabled,sourceRanges,allowed)'` | An outside address, and a rule from `0.0.0.0/0` | Firewall policies are elsewhere: `compute network-firewall-policies list --global`, and `compute firewall-policies list` for a folder or the organization |
| Identities | `iam service-accounts list`, `iam service-accounts keys list --iam-account=<email> --managed-by=user` | | Who may act as one: `iam service-accounts get-iam-policy <email>` |

## What to say in the answer

Which project and resource you read, which levels above it, what you could not read, and for each "closed" which setting closes it.

## Where next

| You want to | Go to |
|---|---|
| Know which calls print a secret or hide an error | [read-calls.md](read-calls.md) |
| Do the same on another cloud | [azure](cloud:azure/references/services.md); on AWS, [data](cloud:security/aws/references/data.md) and [network](cloud:security/aws/references/network.md) |
| Judge what you found, or audit the whole project | [security](cloud:security) |
