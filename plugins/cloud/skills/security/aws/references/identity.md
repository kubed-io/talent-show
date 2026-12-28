# Identity

Who can get in, and with what. Whatever was made or changed in the window is a lead first and a gap second. IAM is global: one
call, not one per region.

## Who is trusted

Every role with what its trust lets in, and under which condition:

```bash
aws iam list-roles --profile <name> --query 'Roles[].{r:RoleName,t:AssumeRolePolicyDocument.Statement}' --output json |
  jq -r '.[] | .r as $r | (.t | if type == "array" then . else [.] end)[]
         | [$r, .Effect, (.Principal | tostring), (.Condition // "no condition" | tostring)] | @tsv'
```

| You see | It is |
|---|---|
| `*`, with no condition | critical |
| An account id that isn't the owner's | A lead until somebody can name it. Known, but with no `sts:ExternalId`: medium |
| A CI provider (`token.actions.githubusercontent.com` and the like) with no condition on `sub`, or a wide one | high: any repository there can take the role |
| `null` | A `NotPrincipal`. With `Allow` it lets in nearly everybody: critical |
| A `Service` principal, `AWSServiceRoleFor…` | Normal |

## Collect

| What | Call | Note |
|---|---|---|
| Users, passwords, keys, MFA in one table | `iam get-credential-report --query Content --output text`, then `base64 -d` | `generate-credential-report` makes it, at most every four hours: use it if the scope allows. It shows two keys per user and **no service-specific credentials** ([docs](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_getting-report.html)) |
| Those credentials: CodeCommit, Bedrock API keys | `iam list-service-specific-credentials --all-users` | Long-lived, and easily missed |
| Root's keys and MFA | `iam get-account-summary` | `AccountAccessKeysPresent`, `AccountMFAEnabled` |
| Policies, users and roles in one dump | `iam get-account-authorization-details` | Large. Into `evidence/`, and query it with `jq` |
| Identity providers | `iam list-saml-providers`, `list-open-id-connect-providers`; per region `rolesanywhere list-trust-anchors` | |
| Identity Center | `sso-admin list-instances`, then `list-permission-sets` | One region, often in the management account |
| When a key was last used | `iam get-access-key-last-used --access-key-id <id>` | The latest use only: region and service, not the address. A normal last use does not rule out an odd one before it. Empty can also mean before 22 April 2015 |

## Check

| Check | Severity |
|---|---|
| Root has keys, or no MFA | critical |
| Root used lately | high, and a lead: who, from where? |
| A user, key, password, role or provider made in the window | lead: by whom, and why? |
| A key active again after months, or used in a region nobody uses | lead |
| `AdministratorAccess`, or `*` on `*`, on a user or a role many can take | high |
| Someone of low trust who may write policies, edit trusts, pass roles, make keys for others or change the code of a function with a strong role | high: a step from admin. [scanners.md](scanners.md) ranks them |
| Console users without MFA | high |
| Keys never used, or older than 90 days; two active on one user; anything unused for 90 days | medium |
| No password policy, no security contact | low |

## Common mistakes

| Mistake | Instead |
|---|---|
| "No IAM users, so no long-lived credentials" | Look at Roles Anywhere, service-specific credentials and the providers |
| Missing a key that was deleted before the audit | `CreateAccessKey` and `DeleteAccessKey` are still in the event history |

## Where next

| You want to | Go to |
|---|---|
| Find who changed it, and what they did then | [access events](hunt-events.md#access), [cloudtrail.md](cloudtrail.md) |
| See what the organisation forbids | [organization.md](organization.md) |
| Debug or write a policy | `aws-iam`, from the vendor: [when to use it, and its download](cloud:aws/SKILL.md#vendor-skills) |
