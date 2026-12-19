# Logging and detection

Would an intruder be seen, and would the record survive? Three questions per source: is it
**on**, is it **complete**, is it **protected**. Then a fourth that is skipped too often: does a
finding **reach a person**?

Start from what [preflight.md](preflight.md) already collected.

## Check

| Check | Command | Severity guide |
|---|---|---|
| A multi-region trail exists and is logging | `cloudtrail describe-trails`, `get-trail-status` | critical if none |
| It records all management events, read and write | `cloudtrail get-event-selectors` | high |
| Data events for the buckets and functions that matter | same | medium, and a coverage note either way |
| Log file validation on | `describe-trails` | medium |
| Trail encrypted with a KMS key | `describe-trails` | low |
| The log bucket: not public, no outside writers or deleters, versioned with Object Lock or a deny-delete policy, access logged, in a separate account if there is an organisation | `s3api get-bucket-policy`, `get-public-access-block`, `get-bucket-versioning`, `get-object-lock-configuration`, `get-bucket-logging` | high if an admin, a pipeline role or another account can delete or rewrite: [bucket-protection.md](../../references/bucket-protection.md) |
| **Retention** of the log bucket and log groups covers at least the window an investigation needs | `s3api get-bucket-lifecycle-configuration`; `logs describe-log-groups --query 'logGroups[].[logGroupName,retentionInDays]'` | high when under 90 days: an intrusion older than that is invisible |
| GuardDuty on in **every** enabled region, with the protection plans the workloads need | `guardduty list-detectors`, `get-detector` | high per missing region |
| GuardDuty not blinded | filters, trusted IP lists: [hunt-detections.md](hunt-detections.md) | high if a filter hides real types |
| Security Hub on, a standard enabled | `securityhub describe-hub`, `get-enabled-standards` | medium |
| Config recording all resource types, in every region in use | `configservice describe-configuration-recorders`, `describe-configuration-recorder-status` | medium |
| Access Analyzer present in every region in use | `accessanalyzer list-analyzers` | medium |
| Flow logs on every VPC | `ec2 describe-flow-logs` against `describe-vpcs` | medium |
| DNS query logging | `route53resolver list-resolver-query-log-configs` | low |
| Load balancer and bucket access logs for internet-facing ones | `elbv2 describe-load-balancer-attributes`, `s3api get-bucket-logging` | low |
| Cluster control-plane logs, where there is Kubernetes | `eks describe-cluster --query cluster.logging` | medium |

## Does a finding reach a person?

A detector nobody hears is not a control. Trace one path end to end.

| Step | Command | Breaks when |
|---|---|---|
| Is there a rule that matches findings? | `events list-rules`, then `describe-rule` for those on `aws.guardduty` or `aws.securityhub` | No rule; or the event pattern is so narrow it drops real findings (a severity list missing values, a type filter) |
| Does it have a target? | `events list-targets-by-rule --rule <name>` | No target |
| If the target is a topic, does anyone subscribe? | `sns list-subscriptions-by-topic --topic-arn <arn>` | No subscriptions, or only `PendingConfirmation` |
| Alarms on the trail's log group (root use, unauthorised calls, IAM and trail changes) | `logs describe-metric-filters`, `cloudwatch describe-alarms` | Filters with no alarm; alarms with no action |
| Who gets it? | Ask | The address is a person who left |

A broken path is high severity: the owner believes they are being told.

## Hunt side

Changes to any of the above inside the window are evasion leads: see
[hunt-evasion.md](hunt-evasion.md). A trail whose `StartLoggingTime` is recent, a detector created
last week, a filter added mid-window: ask what was happening just before.
