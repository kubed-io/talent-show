# Who can reach it, and who can change it, on Azure

Three questions, each with its own reads: can a stranger's network reach it, does it ask a stranger for a key or a login, and who
holds a role on it. Answer all three, or say which you left out. Add `--subscription` to each call.

## A storage account

```bash
az storage account show --subscription <id> -g <group> -n <name> --query '{id:id,anonymous:allowBlobPublicAccess,network:publicNetworkAccess,otherwise:networkRuleSet.defaultAction,allowed:networkRuleSet.ipRules,keys:allowSharedKeyAccess}'
az storage container-rm list --subscription <id> -g <group> --storage-account <name> --query '[].{name:name,public:publicAccess}'
```

| It is | When |
|---|---|
| Readable by anyone, with no key | `anonymous` is not `false` **and** a container's `public` is `Blob` or `Container`. Empty is not a no: Microsoft's own pages disagree on it, so say that it is not settled. A container `$web` belongs to a static website: while that is on, everybody can read it at the website's address, whatever these two say; only the network settings below hold there |
| Reachable from any network | `network` is not `Disabled` and `otherwise` is `Allow`. The addresses under `allowed` then have **no effect**: they count only when `otherwise` is `Deny`. A private endpoint does not close the public one either |
| Open to whoever holds a key or a signed link (SAS) | `keys` is `true` or empty: empty means allowed |

`container-rm list` needs only `Reader`; `storage container list` wants a key or a data role, so a refusal there says nothing about the
containers.

## Who can change it

```bash
az role assignment list --subscription <id> --scope <resource id> --include-inherited --query '[].{who:principalName,id:principalId,kind:principalType,role:roleDefinitionName,scope:scope}'
```

- Without `--include-inherited` you see only what was granted on the resource itself. Most roles come from the group, the
  subscription or a management group: `scope` says which.
- `Owner` and `Contributor` change it, and so does the kind's own contributor role. `Owner` and `User Access Administrator` can give
  others a role.
- `Contributor` holds no data role, but it can list the keys, and the keys read everything while `keys` is not `false`.
- A `Group` is many people, and this call does not list them. An empty `who` is a name it could not look up, not nobody: give the id.

## Other kinds

| Kind | Read | Open when | Mind |
|---|---|---|---|
| Azure SQL | `sql server list`, `sql server firewall-rule list -g <group> -s <server>` | `publicNetworkAccess` is not `Disabled` and a rule covers the address | A rule from `0.0.0.0` to `0.0.0.0` is not "nobody": it lets in every Azure service, other customers' too |
| PostgreSQL, MySQL | `postgres flexible-server list`, `mysql flexible-server list`, each with `firewall-rule list` | The same, `publicNetworkAccess` under `network` | The same rule |
| Cosmos DB | `cosmosdb list` | `publicNetworkAccess` is not `Disabled`, and `ipRules` and `virtualNetworkRules` are both empty, or a rule in `ipRules` is `0.0.0.0` | Both empty means every network. `0.0.0.0` means every service in Azure, other customers' too. It still asks for a key or a token |
| Container apps | `containerapp list`, `properties.configuration.ingress.external` | `true`, unless the environment is internal: `containerapp env show`, `properties.vnetConfiguration.internal` | [Take fields, not the whole app](read-calls.md) |
| Web and function apps | `webapp show`, `functionapp show`, and `config access-restriction show` | `publicNetworkAccess` is not `Disabled` and no rule denies | Empty means open, unless the app has a private endpoint |
| Virtual machines | `network public-ip list`, `network nsg list` | A public address, and a rule that allows the source | Rules sit on the subnet and on the network card: read both |
| Identities | `identity list`; `role assignment list --all --assignee <id> --include-groups` | | `--all` stops at the subscription: ask each one |

## What to say in the answer

Which subscription and resource you read, what you could not read, and for each "closed" which setting closes it.

## Where next

| You want to | Go to |
|---|---|
| Know which calls print a secret or hide an error | [read-calls.md](read-calls.md) |
| Do the same on another cloud | [gcp](cloud:gcp/references/services.md); on AWS, [data](cloud:security/aws/references/data.md) and [network](cloud:security/aws/references/network.md) |
| Judge what you found, or audit the whole subscription | [security](cloud:security) |
