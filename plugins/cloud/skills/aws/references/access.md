# Access: accounts, logins, regions, roles

## Which account

| Need | Detail |
|---|---|
| What profiles exist | `aws configure list-profiles` |
| Which account one opens | `aws sts get-caller-identity --profile <name>`. It needs no permission, so a failure is the login, not a missing right |
| Whether it is the account the person means | `aws iam list-account-aliases --profile <name>`, or ask for the id. A profile called `staging` can open production |
| Two profiles fit | Say which two, with their ids, and ask |

## An expired login

`ExpiredToken`, `Token has expired and refresh failed`, or `Error loading SSO Token`. Give the person the
command and wait; signing in opens a browser and is theirs to do.

| The profile in `~/.aws/config` has | They run |
|---|---|
| `sso_session` or `sso_start_url` | `aws sso login --profile <name>` |
| `login_session` | `aws login --profile <name>` |
| Neither | Ask how they sign in |

Check with `get-caller-identity` afterwards, and again after any other change of credentials. In the middle
of a sweep, an expired login looks like "nothing there": two failures in a row, check the identity.

## Which region a call goes to

First match wins: `--region`, then `AWS_REGION`, then `AWS_DEFAULT_REGION`, then the profile's `region`.
A kubeconfig entry for EKS carries a region and sometimes a profile of its own, so `kubectl` and `aws` can
be looking at different places. `aws eks update-kubeconfig` writes that file and switches its current
context: ask first, or use `--dry-run`.

`aws ec2 describe-regions` lists the enabled regions; `--all-regions` adds the disabled ones. IAM,
CloudFront, Route 53 and Organizations are global: one call, not one per region.

## A role that can only read

A role that cannot write guards better than any rule on these pages. A person with admin rights sets it up
once: in IAM Identity Center, a permission set with one of these AWS managed policies, assigned in the
account; then `aws configure sso` for a profile that uses it.

| Policy | Reads | Does not read |
|---|---|---|
| `ViewOnlyAccess` | Lists and basic metadata | Object contents, table rows, secret values |
| `SecurityAudit` | Security configuration across services. An audit takes this and `ViewOnlyAccess` | The same |
| `ReadOnlyAccess` | Everything, S3 objects and DynamoDB rows included | Broader than most jobs need |

None of them hides a secret somebody put in an environment variable: the first two still allow
`lambda:ListFunctions` and `ecs:DescribeTaskDefinition`. See [read-calls.md](read-calls.md).

If the default profile can write and a read-only one exists, use the read-only one. If a call is denied,
report it and stop there; another role is the person's choice.

## Where next

| You want to | Go to |
|---|---|
| Start listing, now that the account is right | [services.md](services.md) |
| Know which calls return secrets, write or cost | [read-calls.md](read-calls.md) |
| Read a trail or an organisation's logs for an audit, which needs more rights | [security on AWS](../../security/aws/SKILL.md#access) |
| See who else can get into the account | [identity.md](../../security/aws/references/identity.md) |
