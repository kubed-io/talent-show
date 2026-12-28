# Where the truth lives

Check these before trusting memory, this skill included. Event names and CLI options change.

| Need | Source |
|---|---|
| CloudTrail event history limits and attribute keys | docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events-cli.html |
| CloudTrail record fields, `userIdentity` | docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-user-identity.html |
| Console sign-in events and where they record | docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-aws-console-sign-in-events.html |
| Athena table for CloudTrail with partition projection | docs.aws.amazon.com/athena/latest/ug/create-cloudtrail-table-partition-projection.html |
| Athena example queries for CloudTrail | docs.aws.amazon.com/athena/latest/ug/query-examples-cloudtrail-logs.html |
| CloudTrail Lake availability change | docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-lake-service-availability-change.html |
| Which events a service records | The service's own "logging with CloudTrail" page, for example docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html |
| Investigating with CloudTrail, worked | AWS Security Blog, "Incident response guide for AWS CloudTrail investigations" |
| GuardDuty finding types, format, severity | docs.aws.amazon.com/guardduty/latest/ug/guardduty_finding-types-active.html |
| Attack techniques mapped to AWS events | aws-samples.github.io/threat-technique-catalog-for-aws (AWS CIRT); attack.mitre.org/matrices/enterprise/cloud/iaas |
| What each emulated attack emits | stratus-red-team.cloud/attack-techniques/AWS (docs only; the tool is not for audits) |
| Incident playbooks per scenario | github.com/aws-samples/aws-incident-response-playbooks; github.com/aws-samples/aws-customer-playbook-framework |
| Detection rules that keep event names current | github.com/SigmaHQ/sigma; github.com/elastic/detection-rules; github.com/panther-labs/panther-analysis |
| Posture controls | AWS Security Hub's control reference; the CIS AWS Foundations Benchmark; the Well-Architected security pillar |
| Managed policies for an auditor | docs.aws.amazon.com/aws-managed-policy/latest/reference/SecurityAudit.html |
| Regions and opt-in | docs.aws.amazon.com/accounts/latest/reference/manage-acct-regions.html |
| Credential report columns | docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_getting-report.html |
| Access Analyzer finding types | docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-findings.html |
| Flow log and resolver log fields | docs.aws.amazon.com/vpc/latest/userguide/flow-log-records.html; docs.aws.amazon.com/Route53/latest/DeveloperGuide/resolver-query-logs-format.html |
| Any CLI call's exact options | `aws <service> <command> help` |

One MITRE detail: the current cloud matrix splits the old "Defense Evasion" tactic. AWS and vendor
rules still use the old name; when mapping, keep both.
