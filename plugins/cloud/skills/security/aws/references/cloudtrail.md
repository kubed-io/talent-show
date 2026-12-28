# Querying CloudTrail

| Source | Holds | Limits |
|---|---|---|
| **Event history**: `cloudtrail lookup-events` | Management events of the last 90 days. Always on, free | One region and **one** filter per call; two requests a second per account and region, 50 events each |
| The trail's bucket: Athena, or its files | What the trail selects, for as long as the bucket keeps it | Athena bills per data scanned and writes its results. The files need `s3:GetObject` |
| A log group the trail feeds: `logs start-query` | The same, back to the group's retention | Bills per data scanned |
| CloudTrail Lake: `cloudtrail start-query` | An event data store, if one exists | Bills. Closed to new customers since 2026-05-31 |

**Nobody can edit event history, and stopping or deleting a trail takes nothing out of it**
([docs](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html)). So a trail that was off for an
hour still leaves you that hour's management events. What is lost is what only the trail had: data events, and everything
once it is older than 90 days.

## Event history

The sweeps are in [aws](../SKILL.md#has-somebody-been-in). `events.sh` prints time, region, event, who, key id, address, outcome and
request; `grep 'account '` in the `AssumeRole` sweep finds roles taken from other accounts. Other keys: `EventSource`, `ResourceName`,
`ResourceType`, `EventId`. It says `NOT READ` for a region that failed and `CUT OFF` where there was more: neither is "nothing".

By hand, take fields from `CloudTrailEvent` with `jq 'fromjson | {…}'` and leave `responseElements` out: for `AssumeRole` and the
like it holds a session token.

**A busy account.** 18,000 changes a day in one region is about four hours of requests for 90 days. There, look up one key or one
name at a time, and count in Athena or the log group if the scope allows the cost: one day first, to see what it scans.

**No Athena?** Copy the files of the days you need, from `AWSLogs/<account>/CloudTrail/<region>/<yyyy>/<mm>/<dd>/`, into the
evidence folder, and read them with `gunzip -c` and `jq '.Records[]'`.

## Things that bite

| Trap | Detail |
|---|---|
| IAM, CloudFront, Route 53 | Recorded in `us-east-1` |
| `AssumeRole*` | Recorded where the caller's STS endpoint is, which the caller chooses. Sweep every region |
| `ConsoleLogin` | Root: `us-east-1`, `us-east-2` or `us-west-2`. An IAM user: also `eu-north-1`, `ap-southeast-2`, or the region of the sign-in page ([docs](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-event-reference-aws-console-sign-in-events.html)) |
| Lambda | `CreateFunction20150331`, `UpdateFunctionCode20150331v2`, `UpdateFunctionConfiguration20150331v2`, `AddPermission20150331v2`, `CreateEventSourceMapping20150331`; but plain `CreateFunctionUrlConfig`. The environment is left out of the record ([docs](https://docs.aws.amazon.com/lambda/latest/dg/logging-using-cloudtrail.html)) |
| S3 | Its names differ from the API's: `PutBucketLifecycle`, `DeleteBucketPublicAccessBlock`, `DeleteAccountPublicAccessBlock` ([docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cloudtrail-logging-s3-info.html)) |
| Data events | `GetObject`, `ListObjects`, `HeadBucket`, `PutObject`, `DeleteObject`, Lambda's `Invoke`: never in event history, and in a trail only if it selects them |
| Bedrock | `InvokeModel`, `InvokeModelWithResponseStream`, `Converse` and `ConverseStream` are management events. **Data events, so not in event history**: `InvokeModelWithBidirectionalStream`, `StartAsyncInvoke`, `InvokeAgent`. The `bedrock-mantle` endpoint is logged separately ([docs](https://docs.aws.amazon.com/bedrock/latest/userguide/logging-using-cloudtrail.html)). No calls found? Compare with the bill |
| `iam:PassRole` | A permission, not a call. It never appears |
| A denied call is an event too | `errorCode` is set. It was an attempt, not a success |
| `ReadOnly=false` is not everything | `AssumeRole*` is recorded as a read ([docs](https://docs.aws.amazon.com/IAM/latest/UserGuide/cloudtrail-integration.html)), and so is every look at a secret: ask for them by name |
| The last minutes | An event is delivered some 5 minutes after the call, on average and without a promise ([docs](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/how-cloudtrail-works.html)). An empty answer about the last quarter of an hour proves nothing: ask again |

## Fields to pivot on

| Field | Tells you |
|---|---|
| `userIdentity`: `type`, `arn`, `accessKeyId` | Who. `AKIA…` is a long-lived key, `ASIA…` a temporary one. Type `AWSAccount` with an `accountId` is somebody from another account |
| `.sessionContext.sessionIssuer` | Which role gave the session. The name after it is chosen by the caller |
| `sourceIPAddress`, `userAgent` | From where, with what. The caller writes the second. Either can be the name of an AWS service |
| `requestParameters` | The change itself: the policy, the address range, the account let in |
| `additionalEventData.MFAUsed` | For `ConsoleLogin` |
| `errorCode` | Many `AccessDenied` or `Client.UnauthorizedOperation` are somebody trying doors; `Client.DryRunOperation` too |

## Athena

Create the table from [AWS's page](https://docs.aws.amazon.com/athena/latest/ug/create-cloudtrail-table-partition-projection.html);
its example covers one region. Creating it is a write, so the scope must allow it. Always filter on the `timestamp` partition:
`LIMIT` does not make a query cheaper. The columns below are from that page; the query has not been run.

```sql
SELECT useridentity.arn, eventsource, eventname, sourceipaddress, count(*) n, min(eventtime) first, max(eventtime) last
FROM cloudtrail_logs_pp
WHERE "timestamp" BETWEEN '2026/01/01' AND '2026/03/31' AND readonly = 'false'
GROUP BY 1, 2, 3, 4 ORDER BY n DESC;
```

## Where next

| You want to | Go to |
|---|---|
| Know which of these events matter | [hunt-events.md](hunt-events.md) |
| See if the trails are complete and safe | [logging.md](logging.md) |
| Follow a lead: back, forward, innocent reasons | [working a lead](../../references/method.md#working-a-lead) |
