# Data

What is exposed, what is shared outward, and what would survive an attacker. Per region except
where S3 is global.

Never read object bodies, rows or secret values. Configuration only.

## S3

| Check | Command | Severity guide |
|---|---|---|
| Account-level Block Public Access | `aws s3control get-public-access-block --account-id <id>` | high if off. `NoSuchPublicAccessBlockConfiguration` means not set |
| Per bucket: block settings, policy, ACL | `s3api get-public-access-block`, `get-bucket-policy`, `get-bucket-policy-status`, `get-bucket-acl` | critical for a public bucket holding anything real |
| Policies naming outside accounts or `*` | bucket policies; Access Analyzer findings | lead until the account is identified |
| Replication and its destination | `s3api get-bucket-replication` | An unknown destination account is a lead |
| Lifecycle rules that delete | `s3api get-bucket-lifecycle-configuration` | A recent deleting rule on a data bucket is a ransom signal |
| Versioning, and object lock on backups | `s3api get-bucket-versioning`, `get-object-lock-configuration` | By what the bucket holds: [bucket-protection.md](../../references/bucket-protection.md). S3 has no default soft delete, so an unversioned data bucket's deletes are final |
| Encryption, TLS-only policy, access logging | `get-bucket-encryption`, policy, `get-bucket-logging` | low to medium |
| Which buckets matter | Names, tags and size (`cloudwatch get-metric-statistics` on `BucketSizeBytes`; a small charge per request), then ask | Rank the rest by this |

## Snapshots and images

| Check | Command | Severity guide |
|---|---|---|
| EBS snapshots shared publicly or with other accounts | `aws ec2 describe-snapshots --owner-ids self --query 'Snapshots[].SnapshotId'`, then `describe-snapshot-attribute --attribute createVolumePermission` | critical if public |
| Images shared | `aws ec2 describe-images --owners self`, then `describe-image-attribute --attribute launchPermission` | high |
| Database snapshots shared | `aws rds describe-db-snapshots --snapshot-type shared` and `--snapshot-type public`; the cluster equivalents | critical if public |
| Faster, across types | Access Analyzer external-access findings cover snapshots, images, buckets, keys, roles, functions and more | |

A share may predate the window. Current state is checked regardless of the trail.

## Databases and stores

| Check | Command |
|---|---|
| Publicly accessible, unencrypted, no backups, no deletion protection | `aws rds describe-db-instances --query 'DBInstances[].{id:DBInstanceIdentifier,public:PubliclyAccessible,enc:StorageEncrypted,backup:BackupRetentionPeriod,protect:DeletionProtection}'` |
| Tables without point-in-time recovery | `aws dynamodb describe-continuous-backups --table-name <t>` |
| Backup vaults and their policies | `aws backup list-backup-vaults`, `get-backup-vault-access-policy` |

## Keys and secrets

| Check | Command | Note |
|---|---|---|
| Key policies with outside principals or `*` | `aws kms list-keys`, `get-key-policy --key-id <id> --policy-name default` | high |
| Grants to outside principals | `aws kms list-grants --key-id <id>` | lead |
| Keys pending deletion or disabled | `aws kms describe-key` | A recent one on a key that protects data is an impact lead |
| Rotation | `aws kms get-key-rotation-status` | low |
| Secrets: names, rotation, last accessed, resource policies | `aws secretsmanager list-secrets`, `get-resource-policy` | Names and metadata only. Never the value |
| Parameters | `aws ssm describe-parameters` | Names and types only. A plain `String` parameter whose name says password or key is a gap |

## Hunt side

[hunt-data.md](hunt-data.md), and the ransom and
snapshot rows in [hunt-scenarios.md](hunt-scenarios.md). Without S3 data events, object reads,
copies and deletes are invisible: say so in coverage rather than report "no exfiltration".
