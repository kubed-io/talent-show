---
name: azure
description: "Use when a question or task reaches into Azure: what runs in a subscription, how a container app, function app, web app, database or storage account is set up, who can reach it, what still uses an old key, a handover note or an inventory. Also for 'which subscription am I in', an expired az login, AuthorizationFailed, or a list that came back empty and should not be. Also when briefing a subagent that will read a subscription. Not for writing Bicep or Terraform, or for list prices."
---

# Azure

All of it only reads.

## On every call

| Do | Because |
|---|---|
| First `az account list -o table`: note the id of the subscription you were asked about | The default may be another one |
| Put `--subscription <name or id>` on each command. Never `az account set` | That moves the default for every shell of this user |
| Asked about "any", "all" or "which"? Loop over every subscription of its tenant, or say which one you read | A list stops at one. The login may reach other companies' too: leave them out |
| Look beside the obvious kind: `az resource list` shows every type | `containerapp list` leaves out jobs, `webapp list` leaves out function apps |
| Take names, never values | `containerapp`, its jobs and revisions, and `container show` return plain environment **values**. Once printed, it stays in the transcript |
| Report a refused read as "could not read", and keep errors visible: no `2>/dev/null`, no `grep` that drops them | `AuthorizationFailed` and `not registered for the ... resource provider` are not "none". Don't register it: that is a write. Seek no stronger role |
| Asked who can reach, read or change a thing? Open [services.md](references/services.md) first | Its own roles are a part: `role assignment list` needs `--include-inherited`. Some settings look closed and are not |
| Say what your role covers | A role on one resource group leaves the rest out of a list, without an error |
| Login expired (`AADSTS...`, `Please run 'az login'`)? Stop, and ask the person to run `az login` | Signing in is theirs to do |

Names without values, across its home tenant (`tenantId` is only where the login signed in):

```bash
export AZURE_DEFAULTS_GROUP=   # empty, not unset: a default group narrows every list
q='[].{name:name,group:resourceGroup,changed:systemData.lastModifiedAt,env:properties.template.[containers,initContainers][][].env[].{name:name,secret:secretRef},secrets:properties.configuration.secrets[].name}'
home=$(az account show --subscription <name or id> --query homeTenantId -o tsv)
for s in $(az account list --query "[?homeTenantId=='$home'].id" -o tsv); do
  echo "== $s"
  az containerapp list --subscription $s --query "$q"
  az containerapp job list --subscription $s --query "$q"
done
```

No `==` line: the list failed. The loop leaves out web apps, function apps and machines: look there, or say so.

An app last changed before a key was rotated still has the old one, if the key is a plain value. A name with a `secret`, or
under `secrets`, may come from Key Vault, which changes without the app's date moving: report it as open. Need a value? Ask first.

Never run a command whose purpose is to return a secret: any `keys list`, `list-keys`, `credential show` or
`show-connection-string`, `keyvault secret show`, `account get-access-token`. [The full list](references/read-calls.md).

`Reader` sees every resource's settings, plain environment values included, but no keys, app settings or Key Vault values.
`Security Reader` sees Defender for Cloud and role assignments.

## Where to go

| You want to | Go to |
|---|---|
| Read app settings, or make an unknown call | [read-calls.md](references/read-calls.md) |
| Find why something on AKS won't start | [diagnose on Kubernetes](cloud:diagnose/references/kubernetes.md). `aks-troubleshooting`, if you have it, prints plain values and raw logs: [mind](cloud:diagnose#vendor-skills) |
| Find why another deployment failed | [diagnose](cloud:diagnose), with the calls above |
| Audit the subscription, or look for an intruder | [security](cloud:security). Method only so far. `azure-compliance`* scans for best practice, but prints secrets to read their expiry: use `az keyvault secret list` |
| Explain a bill, or a jump in it | [cost](cloud:cost), [on Azure](cloud:cost/references/azure.md); `cost-analysis`* |
| Another cloud | [aws](cloud:aws), [gcp](cloud:gcp) |

\* The vendor's skill, if the library has it.
