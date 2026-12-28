# Preflight

An audit's first step, by the lead, once per account, before anyone hunts. All plain reads.

```bash
scripts/preflight.sh <profile> <expected account id> <run folder> [days, at most 90]
scripts/preflight-summary.sh <run folder>
```

The first makes about 20 calls per enabled region, and stops if the account is another one or the regions cannot be listed. The second prints the
page to read. In it "off", "none" and 0 mean that the read worked; `NOT READ` is `denied` until you know better, and the `.err` file says why.
By hand, or to know what its lines mean:

| Question | Call | A finding when |
|---|---|---|
| Which account and who am I? | `sts get-caller-identity`, `iam list-account-aliases` | It is not the one in scope: stop |
| Which regions? | `account list-regions` | `ENABLED`, rather than `ENABLED_BY_DEFAULT`, is a region somebody opted into. Did the owner? |
| Is it in an organisation? | `organizations describe-organization` | The logs may be in another account |
| Which trails? | `cloudtrail describe-trails`, **in every region**. A single-region trail shows only in its own | None; none that covers all regions |
| Is each logging, and since when? | `cloudtrail get-trail-status --name <arn>`, in its home region | `IsLogging` false; a `StopLoggingTime`, or a recent `StartLoggingTime`; a `LatestDeliveryError` |
| What does each record? | `cloudtrail get-event-selectors --trail-name <arn>` | Management events left out, or only writes. No data events: object reads are invisible |
| Did anyone touch it? | `events.sh` for `StopLogging`, `DeleteTrail`, `UpdateTrail`, `PutEventSelectors`; the detectors' own in [hunt-events.md](hunt-events.md#evasion) | Any hit without a known change behind it. Tell the person now |
| Where do the logs go, how long do they stay? | [logging.md](logging.md) | |
| Per region: is it on? | `guardduty list-detectors` and `get-detector`; `securityhub describe-hub`; `configservice describe-configuration-recorder-status`; `accessanalyzer list-analyzers`; `ec2 describe-flow-logs` against `describe-vpcs` | Off. A detector knows nothing from before it was on |

## Off, not denied

Some services answer "not turned on" with an error that reads like a refusal:

| Call | Says | Means |
|---|---|---|
| `securityhub describe-hub` | `InvalidAccessException` **and** "not subscribed". Without those words it is a refusal | off in that region |
| `macie2 get-macie-session` | `AccessDeniedException`, Macie is not enabled | off |
| `guardduty list-detectors`, `configservice describe-configuration-recorder-status` | an empty list | off |
| `iam get-account-password-policy` | `NoSuchEntity` | none set |
| `account get-alternate-contact` | `ResourceNotFoundException` | none set |
| `s3api get-bucket-policy`, `get-public-access-block`, `get-bucket-lifecycle-configuration`, `get-object-lock-configuration` | `NoSuchBucketPolicy`, `NoSuchPublicAccessBlockConfiguration`, `NoSuchLifecycleConfiguration`, `ObjectLockConfigurationNotFoundError` | none set |
| `s3api get-bucket-versioning` | nothing at all | never switched on |

Plain `AccessDenied` is a refusal: record `denied`. On the trail's bucket it often means that the bucket is in a log account; on
`organizations list-*` it is what a member account gets.

## How will you query?

| Preflight shows | Hunt with |
|---|---|
| A window of 90 days or less | Event history, even if a trail was off or is missing: [why](cloudtrail.md) |
| A lead about objects read, functions invoked, or anything older | The trail's bucket, if the trail selects those events |

Write to `scope.md`: which source goes back how far, and the way you will query. A logging gap is a finding now, high or
critical, and it caps the verdict at "inconclusive" for what it hides.

## Where next

| You want to | Go to |
|---|---|
| Hunt | [hunt-events.md](hunt-events.md), and [cloudtrail.md](cloudtrail.md) for the queries |
| Read what the detectors hold | [hunt-detections.md](hunt-detections.md) |
| Brief agents with the result | [orchestration.md](../../references/orchestration.md#the-brief) |
