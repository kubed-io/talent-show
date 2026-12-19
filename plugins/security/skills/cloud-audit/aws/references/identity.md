# Identity

Who can get in, and with what. Persistence lives here, so read it as a hunter even when auditing
posture: anything **created or changed inside the window** is a lead first and a gap second.

IAM is global: run these once, not per region.

## Collect

| What | Command | Note |
|---|---|---|
| Every user's credentials in one table | `aws iam generate-credential-report`, then `aws iam get-credential-report --query Content --output text \| base64 -d` | The generate call is write-shaped (it builds the report, changes nothing else): use it if scope allows, and log it. AWS rebuilds the report at most every four hours |
| Users, groups, roles, policies and trust in one dump | `aws iam get-account-authorization-details` | Tens of megabytes in a large account, and a full privilege map. Save to `evidence/`, never load it whole into context: query it with `jq` |
| Account summary | `aws iam get-account-summary` | Root keys and MFA show here |
| Password policy | `aws iam get-account-password-policy` | `NoSuchEntity` means none is set, not a failed read |
| Identity providers | `aws iam list-saml-providers`, `list-open-id-connect-providers`; `aws rolesanywhere list-trust-anchors` | |
| Identity Center | `aws sso-admin list-instances`, then `list-permission-sets`, and `aws identitystore list-users` | Often lives in the management account |
| When a key was last used | `aws iam get-access-key-last-used --access-key-id <id>` | Region and service too |
| Outside access | Access Analyzer: [hunt-detections.md](hunt-detections.md) | |

## Check

| Check | From | Severity guide |
|---|---|---|
| Root has access keys | account summary, credential report | critical |
| Root has no MFA | account summary | critical |
| Root used recently | credential report `password_last_used`, key last used | high, and a lead: who, from where |
| A user, key, login profile or role created inside the window | creation dates; CloudTrail | lead: who created it, and why |
| Console users without MFA | credential report | high |
| Access keys older than 90 days, or never used | credential report | medium |
| Two active keys on one user | credential report | medium, and ask why |
| A key last used from an unexpected region or service | last used | lead |
| Credentials unused for 90 days | credential report | medium: remove |
| `AdministratorAccess` or `*` on `*` attached to a user, or inline | authorization details | high |
| Customer-managed policies allowing `*` on `*` | authorization details | high |
| A role trusting `*`, or any account outside the owner's | trust documents | critical if unconditioned; otherwise a lead until the account is identified |
| Third-party trust without `sts:ExternalId` | trust documents | medium |
| An OIDC trust without a condition on the subject | trust documents | high: any workload at that provider can assume it |
| An identity provider nobody recognises | provider lists | lead |
| Privilege-escalation paths: who can create policy versions, attach policies, pass roles, edit trust, create keys for others | authorization details; cloudsplaining if installed ([scanners.md](scanners.md)) | high where a low-trust principal holds one |
| Security alternate contact unset | preflight | low |

## Trust documents, quickly

```bash
# every account id named in any role's trust policy, with how many roles name it
jq -r '.RoleDetailList[].AssumeRolePolicyDocument.Statement | tostring' evidence/authorization-details.json \
  | grep -oE '[0-9]{12}' | sort | uniq -c | sort -rn
# roles whose trust names a wildcard principal
jq -r '.RoleDetailList[] | select([.AssumeRolePolicyDocument.Statement[] | .Principal | (. == "*") or (.AWS? | (. == "*") or (type == "array" and index("*")))] | any) | .RoleName' evidence/authorization-details.json
```

Then ask the human which are theirs. An account id
nobody can name is the lead.

## Common mistakes

| Mistake | Instead |
|---|---|
| Counting service-linked roles (`AWSServiceRoleFor…`) as anomalies | AWS creates them |
| Flagging every cross-account trust | Sort known from unknown first; the unknown ones matter |
| Reading "no IAM users" as "no long-lived credentials" | Check Roles Anywhere, service-specific credentials and identity-provider trust |
| Missing a key deleted before the audit | Deleted keys leave `CreateAccessKey` and `DeleteAccessKey` events; hunt those |
