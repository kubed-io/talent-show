# Read calls that are not safe on Google Cloud

`list`, `describe` and `get` change nothing. Some of them print secrets, and some print nothing when they should warn.

| Kind | Calls | Rule |
|---|---|---|
| Return a secret or a token, and that is their purpose | `secrets versions access`; `auth print-access-token`, `auth application-default print-access-token`, `auth print-identity-token`, `config config-helper`; `services api-keys get-key-string`; `redis instances get-auth-string`; `sql generate-login-token`; `container clusters get-credentials` (writes a kubeconfig) | Never. `secrets list` gives names without values. A vendor's skill may do it all the same: leave that step out |
| Return secrets among other fields | `run services`, `run jobs` and `run revisions` (`describe` prints variables with their values in its default form too); `functions list`, `describe`; `app versions describe`; `container clusters list` and `describe` (`masterAuth.clientKey` is a private key); `compute instances`, `instance-templates` and `project-info describe` (metadata, startup scripts); `logging read` | Take only the fields you need with `--format`: names, never values. From logs take few lines, cut short |

## Where silence is not an answer

| Call | What it hides |
|---|---|
| `--filter` with a `:` in the word you look for | The word is read as a field name: `Listed 0 items.` and one warning. Put it in inner quotes |
| `--filter` with `~` on a list in a list, such as `containers.env.value` | Finds nothing, without a word |
| `--filter` on a list in `compute` without `[]`, such as `metadata.items.value` | The filter goes to the server, which does not filter lists reliably. Write `metadata.items[].value` |
| `--format='json(...)'` without a list's `[]` | The field is left out, without a word |
| `run services list`, `run jobs list` | A region that does not answer: `List results may be incomplete` |
| `projects list` | Projects you have no role on |
| `asset search-all-resources` | Lists what exists in all projects with `--scope=organizations/<number>`, if the Cloud Asset API is on and your role reaches that level. It does not search environment values; without `--scope` it reads one project |

A call that printed a secret or hid an error, and is not listed here, gets a place, with how you know.

## Where next

| You want to | Go to |
|---|---|
| Find what uses an address, in every project | [gcp](../SKILL.md#on-every-call) |
| Know who can reach a thing, or change it | [services.md](services.md) |
| Record a secret you came across during an audit | [evidence](cloud:security/references/evidence.md#secrets) |
