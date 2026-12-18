# Preflight

Run once per account, by the lead, before any lane starts. Write the results to the run folder's
`scope.md` and the coverage lines for the `logging` domain. Every command here is a plain read.

## 1. Who and where

| Question | Command |
|---|---|
| Which account and principal am I? | `aws sts get-caller-identity` |
| Account alias | `aws iam list-account-aliases` |
| Regions enabled | `aws ec2 describe-regions --query 'Regions[].RegionName' --output text` |
| Regions and their opt-in state | `aws account list-regions` (shows `ENABLED`, `ENABLED_BY_DEFAULT`, `DISABLED`) |
| Is this account in an organisation, and is it the management account? | `aws organizations describe-organization` (a denial here is normal from a member account: record it) |
| Alternate security contact | `aws account get-alternate-contact --alternate-contact-type SECURITY` |

Stop if the account id is not the one in scope.

## 2. Can the logs be trusted?

| Question | Command | A finding when |
|---|---|---|
| Which trails exist? | `aws cloudtrail describe-trails --include-shadow-trails` | None; none multi-region; an organisation trail you can't read |
| Is each logging now, and since when? | `aws cloudtrail get-trail-status --name <arn>` | `IsLogging` false; `StopLoggingTime` or `LatestDeliveryError` set; a recent `StartLoggingTime` |
| What does each record? | `aws cloudtrail get-event-selectors --trail-name <arn>` | Management events excluded or write-only; no data events (note it: object-level activity is invisible) |
| Validation and encryption | fields `LogFileValidationEnabled`, `KmsKeyId` from `describe-trails` | Validation off |
| Where do logs go, and how long are they kept? | `S3BucketName`, `CloudWatchLogsLogGroupArn`; then `aws s3api get-bucket-lifecycle-configuration`, `get-bucket-policy`, `get-bucket-versioning` on the bucket | Short expiry; a policy that lets others write or delete; the bucket in an account you can't read |
| Is there a Lake store? | `aws cloudtrail list-event-data-stores` | (Just note it: a query path if present) |
| Did anyone touch logging in the window? | Event history for `StopLogging`, `DeleteTrail`, `UpdateTrail`, `PutEventSelectors` in the trail's home region and `us-east-1` | Any hit not explained by a known change |

Then, **per enabled region**:

| Service | Command | Note |
|---|---|---|
| GuardDuty | `aws guardduty list-detectors`, then `get-detector --detector-id <id>` | Off in a region is a blind region. It does not backfill: a detector enabled last week knows nothing older |
| Security Hub | `aws securityhub describe-hub`, `get-enabled-standards` | An aggregator region gives all regions in one place: `list-finding-aggregators` |
| Config | `aws configservice describe-configuration-recorder-status` | A stopped recorder is a gap and may be evasion |
| Access Analyzer | `aws accessanalyzer list-analyzers` | It is regional: no analyzer, no findings there |
| Flow logs | `aws ec2 describe-flow-logs` against `aws ec2 describe-vpcs` | A VPC with none is a network blind spot |
| Inspector, Macie | `aws inspector2 batch-get-account-status`, `aws macie2 get-macie-session` | Note whether on |

## 3. Record

- The earliest record each source holds. The hunt's claim covers only that.
- Which query path the hunt will use: event history, Athena over the bucket, a log group, or an
  existing Lake store ([cloudtrail.md](cloudtrail.md)).
- Any logging gap as a finding now, severity high or critical. It also caps the verdict at
  "inconclusive" for whatever it hides.
- Anything that looks like tampering goes to the human at once.
