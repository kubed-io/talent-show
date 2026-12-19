# Organisation and account

What sits above the account. From a member account most of this is denied: record `denied` in
coverage and ask for the management or security account rather than leave it out silently.

## Check

| Check | Command | Severity guide |
|---|---|---|
| Organisation shape, and which account this is | `aws organizations describe-organization`, `list-accounts`, `list-roots` | context |
| Accounts nobody recognises, or recently joined or created | `list-accounts` (`JoinedTimestamp`, `JoinedMethod`) | lead |
| Service control policies, and where they attach | `list-policies --filter SERVICE_CONTROL_POLICY`, `list-targets-for-policy`, `describe-policy` | context; then the gaps below |
| No policy protects logging and detection from member-account admins | policy content | high |
| No policy denies unused regions | policy content | medium |
| No policy blocks leaving the organisation | policy content | medium |
| Delegated administrators | `list-delegated-administrators`, `list-delegated-services-for-account` | An unexpected delegate is a lead |
| Trusted service access | `list-aws-service-access-for-organization` | Security services recently disabled is an evasion lead |
| Organisation trail, and central GuardDuty, Security Hub and Config | `cloudtrail describe-trails` in the management account; `guardduty list-organization-admin-accounts`; `securityhub list-organization-admin-accounts`; `configservice describe-configuration-aggregators` | The place the real logs live |
| The management account runs no workloads and has few users | its own inventory | medium |
| Cross-account roles into every account (`OrganizationAccountAccessRole` and the like): who can assume them | role trust in member accounts | high if wide |
| Root access in member accounts centrally managed | `aws iam list-organizations-features`, from the management account (a member gets `ServiceAccessNotEnabled`: not readable, not a gap). If on, a member's missing root MFA is expected | low |
| Account contacts current | `aws account get-contact-information`, alternate contacts | low: AWS's abuse notices go here |

## Hunt side

`LeaveOrganization`, `DisableAWSServiceAccess`, policy detach and delete, and delegate
deregistration: the organisation rows in [hunt-evasion.md](hunt-evasion.md). They record in the
management account's trail.

## One account of many

When scope is one member account, the report says so and lists what could not be seen from it:
policies that constrain it, other accounts that trust or are trusted by it, and central logs.
