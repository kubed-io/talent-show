---
name: azure
description: "Use when a question or task reaches into Azure: what runs in a subscription, how a container app, function app, web app, database or storage account is set up, who can reach it, what still uses an old key, a handover note or an inventory. Also for 'which subscription am I in', an expired az login, AuthorizationFailed, or a list that came back empty and should not be. Also when briefing a subagent that will read a subscription. Not for writing Bicep or Terraform, or for list prices."
---

# Azure

All of it only reads. The facts come from Microsoft's documentation and the CLI's source; none has been run in a real
subscription.

## On every call

| Do | Because |
|---|---|
| First `az account list -o table`: find the subscription you were asked about and note its id | The default may be another one |
| Put `--subscription <name or id>` on each command. Never `az account set` | That moves the default for every shell of this user, and their next command lands there |
| Asked about "any", "all" or "which"? Loop over every subscription, or say which one you read | A list stops at one subscription, and at one resource group if `az config get defaults` shows a `group` |
| Look beside the obvious kind: `az resource list` shows every type | `containerapp list` leaves out jobs, `webapp list` leaves out function apps |
| Take names, never values | `containerapp list` and `show`, its jobs and revisions return plain environment **values**. Once printed, a secret stays in the transcript |
| Report a refused read as "could not read" | `AuthorizationFailed` and `not registered for the ... resource provider` are not "none" or "clear". Don't register it: that is a write |
| Login expired (`AADSTS...`, `Please run 'az login'`)? Stop, and ask the person to run `az login` | Signing in is theirs to do |

Names without values, in every subscription:

```bash
q='[].{name:name,group:resourceGroup,changed:systemData.lastModifiedAt,env:properties.template.containers[].env[].name}'
for s in $(az account list --query '[].id' -o tsv); do
  echo "== $s"
  az containerapp list --subscription $s --query "$q"
  az containerapp job list --subscription $s --query "$q"
done
```

Names and dates usually answer the question; if only a value can, ask before reading it.

Never run these, whose purpose is to return a secret: `keyvault secret show`, `containerapp secret list
--show-values`, `storage account keys list`, `cosmosdb keys list`, `redis list-keys`, `acr credential show`,
`functionapp keys list`, `webapp deployment list-publishing-profiles`, `account get-access-token`. `webapp` and
`functionapp config appsettings list` only with `--query '[].name'`.

`az graph query` reads all subscriptions at once. It needs the `resource-graph` extension, returns 100 rows unless
`--first` says more (1,000 at most), and leaves out what you may not read without a word.

A role that can only read: `Reader` sees every resource's settings, plain environment values included, but no keys,
app settings or Key Vault values. `Security Reader` sees Defender for Cloud and role assignments, not resources in
general. Denied? Another role is the person's choice.

## Where to go

| You want to | Go to |
|---|---|
| Find out why something on AKS won't start | [diagnose on Kubernetes](cloud:diagnose/references/kubernetes.md); `aks-troubleshooting`* for a live fault |
| Find out why another deployment failed | The method in [diagnose](cloud:diagnose), with the calls above |
| Audit the subscription, or look for an intruder | [security](cloud:security). Its Azure pages are not written yet; its method, evidence rules and report apply. `azure-compliance`* scans for best practice, but reads expiry dates with a call that prints the secret: use `az keyvault secret list` |
| Explain a bill | `cost-analysis`* |
| Go on in another cloud, because it runs there | [aws](cloud:aws), [gcp](cloud:gcp) |

\* The vendor's skill, if the library has it.
