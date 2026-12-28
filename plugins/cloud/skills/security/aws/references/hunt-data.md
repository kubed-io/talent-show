# Lane: data. Taking or destroying data

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says; the cross-event signals are in [hunt-access.md](hunt-access.md#signals-across-events).

The matching posture page is [data.md](data.md). Known sequences that cross lanes are in [hunt-scenarios.md](hunt-scenarios.md).

## Taking data (collection, exfiltration)

| Source | Events | A lead when |
|---|---|---|
| `ec2` | `CreateSnapshot`†, `ModifySnapshotAttribute`†, `ModifyImageAttribute`†, `SharedSnapshotCopyInitiated`†, `SharedSnapshotVolumeCreated`†, `CreateImage`, `CreateInstanceExportTask` | A share to another account or to `all` |
| `rds` | `ModifyDBSnapshotAttribute`†, `ModifyDBClusterSnapshotAttribute`, `CreateDBSnapshot`, `StartExportTask`, `ModifyDBInstance` | A snapshot shared; an instance made public; a master password reset |
| `s3` | `PutBucketPolicy`†, `PutBucketAcl`†, `PutBucketReplication`†, `DeleteAccountPublicAccessBlock`†, `DeleteBucketPublicAccessBlock`†, `PutBucketPublicAccessBlock`†; data events `GetObject`†, `CopyObject`† | A policy naming an outside principal; replication to an unknown account |
| `ram`, `ecr`, `kms` | `AssociateResourceShare`†, `SetRepositoryPolicy`, `PutKeyPolicy` | Shares outward |

## Damaging data (impact)

| Source | Events | A lead when |
|---|---|---|
| `s3` | `DeleteBucket`†, `PutBucketLifecycle`†, `PutBucketVersioning`†, `PutBucketEncryption`†; data events `DeleteObject`†, `DeleteObjects`†, `CopyObject`† | Destruction or ransom |
| `kms` | `ScheduleKeyDeletion`, `DisableKey`, `PutKeyPolicy` | |
| `rds`, `ec2`, `backup` | `DeleteDBInstance`, `DeleteDBSnapshot`, `DeleteSnapshot`†, `DeregisterImage`†, `TerminateInstances`, `DeleteRecoveryPoint`, `DeleteBackupVault` | Backups removed before or after other damage |
| `route53`, `route53domains` | `ChangeResourceRecordSets`, `TransferDomainToAnotherAwsAccount`, `DisableDomainTransferLock` | Hijack |
