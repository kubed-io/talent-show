# Logging and detection

Would an intruder be seen, would the record survive, and would anybody hear? Start from what
[preflight.md](preflight.md) collected.

| Check | Call | Severity |
|---|---|---|
| Management events of **all** regions are recorded, reads and writes | `cloudtrail describe-trails` in every region, `get-trail-status`, `get-event-selectors` | critical if none; high for a region left out |
| Data events for the buckets and functions that matter | `get-event-selectors` | medium, and a line in the coverage |
| The log bucket: who can delete, rewrite or shorten it? | `s3api get-bucket-policy`, `get-public-access-block`, `get-bucket-versioning`, `get-object-lock-configuration` | high if an admin, a pipeline or another account can. It needs [a lock](../../references/bucket-protection.md) |
| How long logs stay | `s3api get-bucket-lifecycle-configuration`; `logs describe-log-groups --query 'logGroups[].[logGroupName,retentionInDays]'` | high under 90 days |
| Validation of the log files; a KMS key | `describe-trails` | medium; low |
| GuardDuty on in **every** enabled region, not blinded | [hunt-detections.md](hunt-detections.md#guardduty) | high per region without it |
| Security Hub, Access Analyzer, Config, in every region in use | `securityhub describe-hub`, `accessanalyzer list-analyzers`, `configservice describe-configuration-recorder-status` | medium |
| Flow logs on every VPC | `ec2 describe-flow-logs` against `describe-vpcs` | medium |
| DNS query logs; access logs of public load balancers | `route53resolver list-resolver-query-log-configs`; `elbv2 describe-load-balancer-attributes` | low |
| Control-plane logs of a Kubernetes cluster | `eks describe-cluster --query cluster.logging` | medium |

Several single-region trails are not one multi-region trail: a new region is recorded by none of them.

## Does a finding reach a person?

A detector nobody hears is no control. Follow one path to its end:

| Step | Call | Broken when |
|---|---|---|
| A rule matches the findings | `events list-rules`, `describe-rule` for those on `aws.guardduty` or `aws.securityhub` | None; or its pattern leaves out severities or types |
| It has a target | `events list-targets-by-rule --rule <name>` | None |
| Somebody subscribes to the topic | `sns list-subscriptions-by-topic --topic-arn <arn>` | None, or only `PendingConfirmation` |
| Alarms on the trail's log group | `logs describe-metric-filters`, `cloudwatch describe-alarms` | A filter without an alarm, an alarm without an action |
| Who reads it? | Ask | Somebody who left |

A broken path is high: the owner believes they would be told.

## Where next

| You want to | Go to |
|---|---|
| Look for tampering in the window | [evasion](hunt-events.md#evasion) |
| Know what a missing trail does and does not hide | [cloudtrail.md](cloudtrail.md) |
| Choose or configure a detector | `aws-security`, from the vendor: [when to use it](cloud:aws/SKILL.md#vendor-skills) |
