# Read calls that are not safe on Azure

`list` and `show` change nothing. Some of them print secrets, and some print nothing when they should print an error.

| Kind | Calls | Rule |
|---|---|---|
| Return a secret, and that is their purpose | `keyvault secret show`, `download`; `containerapp secret show`, `containerapp job secret show`; `--show-values` on `containerapp secret list` and `job secret list`; `containerapp show --show-secrets`; `storage account keys list`, `show-connection-string`, `generate-sas`; `cosmosdb keys list`; `redis list-keys`; `acr credential show`; `cognitiveservices account keys list`; `servicebus` and `eventhubs namespace authorization-rule keys list`; `functionapp keys list`; `webapp deployment list-publishing-profiles`, `list-publishing-credentials`; `staticwebapp secrets list`; `account get-access-token`; `aks get-credentials` (writes a kubeconfig too) | Never. `keyvault secret list` gives names and expiry dates without values |
| Return secrets among other fields | `webapp` and `functionapp config appsettings list`, `webapp config connection-string list`; `containerapp list`, `show`, `revision list`, `job list`, `job show`; `container show`; `resource show` and `graph query` with `properties` | Take only the fields you need with `--query`: names, never values |

## Where silence is not an answer

| Call | What it hides |
|---|---|
| `webapp` and `functionapp config appsettings list`, `webapp config connection-string list` | A wrong name, group or subscription prints nothing at all and ends without an error. An app that has no settings prints `[]`, so ask for JSON: `--query '[].name' -o json` |
| `containerapp secret list` | Any failed read of the app, a refusal too, becomes "does not exist" |
| `role assignment list` | Assignments on the subscription only, and an empty `principalName` when it may not look the name up. [Who can change it](services.md#who-can-change-it) |
| `account list` | Disabled subscriptions, and those granted since the last login: `--refresh` asks again |
| `graph query` | What you may not read, without a word; and rows beyond 100, or beyond `--first` (1,000 at most): compare `count` with `total_records` |

**Without ids, `az graph query` reads every subscription the login knows, other companies' too**, and an empty list of ids counts as
none. So give it those of the home tenant, and make no call when there are none. It needs the `resource-graph` extension:

```bash
home=$(az account show --subscription <name or id> --query homeTenantId -o tsv)
set -- $(az account list --query "[?homeTenantId=='$home'].id" -o tsv)
[ $# -gt 0 ] && az graph query -q 'Resources | project name, type, subscriptionId' --first 1000 --subscriptions "$@"
```

Keep a `project` with the fields you need at the end of each query: `properties` can hold plain values.

A call that printed a secret or hid an error, and is not listed here, gets a place, with how you know.

## Where next

| You want to | Go to |
|---|---|
| List names without values, in every subscription | [azure](../SKILL.md#on-every-call) |
| Know who can reach a thing, or change it | [services.md](services.md) |
| Record a secret you came across during an audit | [evidence](cloud:security/references/evidence.md#secrets) |
