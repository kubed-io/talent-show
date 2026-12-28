# Data

What is open, what is shared outward, and what would survive an attacker. Settings only: no objects, rows or secret values. Per
region, except that `s3api list-buckets` lists every region's buckets at once.

## S3

Which buckets matter? Tags (`get-bucket-tagging`), names, who writes to them, a look at some keys. Rank by that, not by the number
of flags. Take each setting with its error: `NoSuch…` means none is set, `AccessDenied` means you do not know, and a bucket you
cannot read is **not checked**, whatever its other settings say.

| Check | Call | Severity |
|---|---|---|
| Open to anyone? | `s3api get-bucket-policy-status`, `get-bucket-policy`, `get-bucket-acl`, `get-public-access-block`; for the account, `s3control get-public-access-block --account-id <id>` | critical with real data in it. A website is public on purpose: say so, and keep it out of the list |
| Open to another account, or a role that should not? | The policy's principals | A lead until someone can name the account. Delete rights weigh most |
| Would a delete be final? | `get-bucket-versioning`, `get-object-lock-configuration` | By what it holds: [bucket-protection.md](../../references/bucket-protection.md). S3 has no recycle bin |
| Copied out? | `get-bucket-replication` | An unknown destination is a lead |
| About to be emptied? | `get-bucket-lifecycle-configuration` | A new rule that deletes, on a data bucket, is a sign of ransom |
| Encryption, TLS only, access logs | `get-bucket-encryption`, the policy, `get-bucket-logging` | low |

**When is it closed?** The public access block has four settings, and S3 applies the strictest mix of access point, bucket and account. Only
`IgnorePublicAcls` and `RestrictPublicBuckets` close what is open already; `BlockPublicAcls` and `BlockPublicPolicy` refuse new grants and
leave old ones working ([docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html)). Say "blocked" only when
the first two are on. `get-bucket-policy-status` judges the policy alone: ACLs, on single objects too, and access points
(`s3control list-access-points --account-id <id>`) grant on their own.

**Object Lock**: only compliance mode stops everybody, root included. In governance mode, whoever has
`s3:BypassGovernanceRetention` can still delete ([docs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html)): read `Mode`. It works on
versions, so it needs versioning.

Before you recommend the account's public access block, name the buckets that are public on purpose: it closes them too.

## Snapshots and images

Read what is shared now: a share can be older than the window.

| Check | Call |
|---|---|
| EBS snapshots open to everyone | `ec2 describe-snapshots --owner-ids self --restorable-by-user-ids all` |
| ... or to an account | `ec2 describe-snapshot-attribute --attribute createVolumePermission --snapshot-id <id>` for each |
| Images | `ec2 describe-images --owners self`, reading `Public`; `describe-image-attribute --attribute launchPermission` |
| Database snapshots | `rds describe-db-snapshot-attributes --db-snapshot-identifier <id>`, and `describe-db-cluster-snapshot-attributes`: accounts under `restore`, or `all`. `describe-db-snapshots --snapshot-type shared` lists what others share **with you** |

Public is critical. Access Analyzer does the snapshots faster, if it is on.

## Databases, keys, secrets

| Check | Call | Severity |
|---|---|---|
| Public, unencrypted, no backups, no deletion protection | `rds describe-db-instances --query 'DBInstances[].{id:DBInstanceIdentifier,public:PubliclyAccessible,enc:StorageEncrypted,backup:BackupRetentionPeriod,protect:DeletionProtection}'` | high to critical if public |
| Tables that cannot go back in time | `dynamodb describe-continuous-backups --table-name <t>` | medium |
| Who may delete backups | `backup list-backup-vaults`, `get-backup-vault-access-policy` | high |
| Keys open to outsiders | `kms list-keys`, `get-key-policy --policy-name default`, `list-grants` | high |
| Keys disabled or about to be deleted | `kms describe-key` | A recent one is a lead |
| Secrets: rotation, last access, who may read | `secretsmanager list-secrets`, `get-resource-policy` | Metadata only |
| A plain `String` parameter whose name says password | `ssm describe-parameters` | high |

## Where next

| You want to | Go to |
|---|---|
| Who changed it, and what else they did | [data events](hunt-events.md#data), [ransom and snapshots](hunt-scenarios.md) |
| Whether object reads are recorded at all | [cloudtrail.md](cloudtrail.md#things-that-bite) |
| The calls that return a secret | [read-calls](cloud:aws/references/read-calls.md) |
