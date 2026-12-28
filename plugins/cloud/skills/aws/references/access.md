# Access: logins, regions, roles

Which account a profile opens, and how to prove it, is in [aws](../SKILL.md#before-the-first-read).

## An expired login

`ExpiredToken`, `Token has expired and refresh failed`, `Error loading SSO Token`, `The SSO session
associated with this profile has expired`, or `Your session has expired. Please reauthenticate using 'aws
login'`. Give the person the command and wait; signing in opens a browser and is theirs to do.

| The profile in `~/.aws/config` has | They run |
|---|---|
| `sso_session` or `sso_start_url` | `aws sso login --profile <name>` |
| `login_session` | `aws login --profile <name>` |
| Neither | Ask how they sign in |

`get-caller-identity` needs no permission, so when it fails, read the error: an expired login, or `AccessDenied`
on `AssumeRole`, which signing in again does not cure.

Check with it after a login, and again after any other change of credentials. In the middle of a sweep, an
expired login looks like "nothing there": two failures in a row, check the identity.

## Which region and credentials a call uses

Region, first match wins: `--region`, then `AWS_REGION`, then `AWS_DEFAULT_REGION`, then the profile's
`region`. Credentials: `AWS_ACCESS_KEY_ID` in the environment beats `AWS_PROFILE`, but not `--profile`.

A kubeconfig entry for EKS carries a region and sometimes a profile of its own, so `kubectl` and `aws` can
be looking at different places. `aws eks update-kubeconfig` writes that file and switches its current
context: ask first, or use `--dry-run`.

`aws ec2 describe-regions` lists the enabled regions; `--all-regions` adds the disabled ones. In GovCloud or
China, call it with a region of that partition. IAM, CloudFront, Route 53 and Organizations are global: one
call, not one per region.

## A role that can only read

A role that cannot write guards better than any rule on these pages. A person with admin rights sets it up
once: in IAM Identity Center, a permission set with one of these AWS managed policies, assigned in the
account; then `aws configure sso` for a profile that uses it.

| Policy | Reads | Does not read |
|---|---|---|
| `ViewOnlyAccess` | Lists and basic metadata | Object contents, table rows, Secrets Manager and Parameter Store values |
| `SecurityAudit` | Security configuration across services. An audit takes this and `ViewOnlyAccess` | The same |
| `ReadOnlyAccess` | Nearly everything: S3 objects, DynamoDB rows, queue messages, and Parameter Store values, a `SecureString` under the default key included | Secrets Manager values |

None of them hides a secret somebody put in an environment variable or in user data: all three allow
`lambda:ListFunctions`, `ecs:DescribeTaskDefinition` and `ec2:DescribeInstanceAttribute`. See
[read-calls.md](read-calls.md).

If the profile can write and a read-only one opens the same account id, use the read-only one. If a call is
denied, report it and stop there; another role is the person's choice.

## Where next

| You want to | Go to |
|---|---|
| Start listing, now that the account is right | [services.md](services.md) |
| Know which calls return secrets, write or cost | [read-calls.md](read-calls.md) |
| Read a trail or an organisation's logs for an audit, which needs more rights | [security on AWS](cloud:security/aws/SKILL.md#access) |
| See who else can get into the account | [identity](cloud:security/aws/references/identity.md) |
