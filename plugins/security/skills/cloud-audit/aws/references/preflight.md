# Preflight

Run once per account, by the lead, before any lane starts. Write the results to the run folder's
`scope.md` and the coverage lines for the `logging` domain. Every command here is a plain read.

The tables below are what to check. For more than one account, script it:
[`scripts/preflight.sh`](../scripts/preflight.sh) runs all of them for one account and logs each
call; runs for different accounts can go in parallel. Then
[`scripts/preflight-summary.sh`](../scripts/preflight-summary.sh) prints one block per account
with identical regions grouped, so you read a page, not a thousand files.

## 1. Who and where

| Question | Command |
|---|---|
| Which account and principal am I? | `aws sts get-caller-identity` |
| Account alias | `aws iam list-account-aliases` |
| Regions enabled | `aws ec2 describe-regions --query 'Regions[].RegionName' --output text` |
| Regions and their opt-in state | `aws account list-regions` (shows `ENABLED`, `ENABLED_BY_DEFAULT`, `DISABLED`) |
| Is this account in an organisation, and is it the management account? | `aws organizations describe-organization` (a denial here is normal from a member account: record it) |
| Alternate security contact | `aws account get-alternate-contact --alternate-contact-type SECURITY` |

Stop if the account id is not the one in scope. Put `--profile` on every command (or use
`scripts/lib.sh`, which checks the identity and pins the profile): an exported profile does not
carry from one agent tool call to the next.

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

## Off, not denied

Several services answer "not turned on" with an error that reads like a denial. Record these as
`off` (a finding when the service should be on), not as `denied`:

| Call | Error | Means |
|---|---|---|
| `securityhub describe-hub`, `list-finding-aggregators` | `InvalidAccessException` (not subscribed) | Security Hub off in that region |
| `macie2 get-macie-session` | `AccessDeniedException` (Macie is not enabled) | Macie off |
| `configservice describe-configuration-recorder-status` | empty list | No recorder |
| `guardduty list-detectors` | empty `DetectorIds` | GuardDuty off |
| `iam get-account-password-policy` | `NoSuchEntity` | No password policy set |
| `account get-alternate-contact` | `ResourceNotFoundException` | No contact of that type |
| `s3api get-bucket-lifecycle-configuration`, `get-bucket-policy`, `get-object-lock-configuration` | `NoSuch…Configuration`, `NoSuchBucketPolicy` | None set |
| `s3api get-bucket-versioning` | empty output | Versioning never enabled |
| `iam list-organizations-features` (member account) | `ServiceAccessNotEnabled` | Not readable from a member; ask the management account |
| `organizations list-accounts`, `list-policies` (member account) | `AccessDeniedException` | Expected from a member; record `denied` for organisation and say why |
| `s3api get-bucket-*` on the trail bucket | `AccessDenied` | Usually the bucket lives in another account (a central log account): expected. Read its settings from that account and record which account holds the logs |

A real denial on a call your role should allow is `denied`; two in a row, re-check your identity.

## Choose the query path

| What preflight found | Hunt with |
|---|---|
| Window of 90 days or less, and the trails record management events only | Event history alone. It covers the window for free and writes nothing in the account |
| A lead needs data events (object reads and writes, function invokes), or anything older than 90 days | The trail's bucket ([cloudtrail.md](cloudtrail.md)): Athena if scope allows its writes and cost, else reading log files directly |
| No trail at all | Event history alone, and a critical logging finding. Data events and anything older than 90 days are unrecorded |

## 3. Record

- The earliest record each source holds. The hunt's claim covers only that.
- Which query path the hunt will use, from the table above.
- The size of each trail bucket you can read (the script records it), so a query's cost can be
  estimated before anyone asks.
- Any logging gap as a finding now, severity high or critical. It also caps the verdict at
  "inconclusive" for whatever it hides.
- Anything that looks like tampering goes to the human at once.
