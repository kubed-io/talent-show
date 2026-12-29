# Organisation and account

What sits above the account. A member account is refused most of this: record `denied`, and ask for the management or security
account instead of leaving it out.

| Check | Call | Severity |
|---|---|---|
| Which account is this, and which others are there? | `organizations describe-organization`, `list-accounts` (`JoinedTimestamp`, `JoinedMethod`) | One nobody knows, or that joined lately, is a lead |
| Policies from above, and where they apply | `list-policies --filter SERVICE_CONTROL_POLICY`, `describe-policy`, `list-targets-for-policy` | high if nothing keeps a member's admin from switching logging off; medium if unused regions, or leaving the organisation, are open |
| Delegated administrators | `list-delegated-administrators`, `list-delegated-services-for-account` | An unexpected one is a lead |
| Trusted services | `list-aws-service-access-for-organization` | A security service switched off lately is a sign of evasion |
| Where the central logs and detectors are | In the management account: `cloudtrail describe-trails`, `guardduty list-organization-admin-accounts`, `securityhub list-organization-admin-accounts` | Ask for access to that account |
| Who can take the role every account has (`OrganizationAccountAccessRole` and the like) | Its trust, in the member account: [identity.md](identity.md#who-is-trusted) | high if wide |
| Members' root users managed centrally | `iam list-organizations-features`, from the management account | low. If on, a member's root without MFA may simply have no credentials |
| Contacts | `account get-contact-information`, `get-alternate-contact --alternate-contact-type SECURITY` | low: AWS writes there about abuse |

Its events (`LeaveOrganization`, `DetachPolicy`, `DisableAWSServiceAccess`) are in the management account's history:
[evasion](hunt-events.md#evasion).

One member account in scope? Say in the report what cannot be seen from it: the policies above it, the central logs, and what
the other accounts trust.

## Where next

| You want to | Go to |
|---|---|
| A role that may read the log account | [access](cloud:aws/references/access.md) |
| Record what was denied | [coverage](../../references/evidence.md#coverage) |
