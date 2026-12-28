# Bucket protection: version it, lock it, or mark an exception

What to do with a "versioning off" finding, from a scanner or from your own read. Versioning and
locks matter in this audit for one reason: **could an intruder, or an admin they have become,
erase or overwrite evidence or data with no way back?** Cost and tidiness come second.

Read the bucket's purpose first (name, tags, what writes to it, what reads it). If you can't tell,
ask the human; don't guess from the name alone.

## Decide

| The bucket holds | Do | Why |
|---|---|---|
| Data users upload, or the app creates | Version it | The only copy of something people made |
| The source of truth, with nowhere else to get it back from | Version it | Nothing to restore from |
| Terraform or other tool state | Version it, always | A lost or corrupted state file breaks every later change |
| Files overwritten in place under the same name that can't be regenerated | Version it (strongest case) | Each overwrite destroys the previous copy |
| Files received from partners or vendors (SFTP drops, data feeds) | Version it | Your evidence of what arrived and when |
| Objects another system points at (a database row or workflow names the file) | Version it | A delete or overwrite silently breaks the reference |
| Build or deploy output that can be rebuilt from source control | Exception | Rebuild instead |
| Caches, pipeline intermediates that can be regenerated | Exception | Regenerate instead |
| High-volume data with a delete-after-N-days rule | Exception | Every expiry leaves a billed old copy: cost multiplies |
| Operational logs and metrics, written once and never overwritten | Exception, with a delete-after-N-days rule | Versioning keeps nothing new |
| Secrets, session data, auth locks | Exception | Old versions keep stale credentials around |
| Buckets a cloud service creates and manages for itself | Exception | The service owns its lifecycle |
| **Audit and compliance logs** (trail, flow, access, detector exports) | **Different control: a retention lock** | Stronger than versioning: nobody can delete inside the retention period, admins included |
| Abandoned or empty buckets | **Different control: delete them** (the owner does) | Removing the bucket beats carrying an exception |

## If you recommend versioning

- Pair it with a rule that deletes old (noncurrent) copies after a set time, for example 30 days,
  or storage grows without limit.
- Check the bucket's size and write rate first. Versioning a bucket of tens of terabytes that is
  rewritten weekly multiplies the bill; say so in the recommendation.

## In the audit

| Situation | Finding |
|---|---|
| A log bucket that an admin, a pipeline role or another account can delete from or rewrite | **Logging** finding, high: an intruder who gets that role erases their tracks. Not a cost question |
| A data or state bucket in the "version it" rows, unversioned, no backup | Data finding, medium; high when a hunt lead touched it or a deleting lifecycle rule was added in the window |
| A bucket in the "exception" rows | Note, with the reason. List it in the report's appendix; don't drop it silently |
| Versioning on, but no rule for old copies | Low (cost), unless the bucket is huge |
| You can't tell what the bucket is for | Open question for the human, not a finding |

## By provider

| | Google Cloud Storage | Amazon S3 |
|---|---|---|
| Recovery with versioning off | Soft delete keeps deleted and overwritten objects 7 days by default | None by default: a delete or overwrite is final without versioning or a backup |
| Versioning and old-copy rule | Object versioning; lifecycle `numNewerVersions` or `daysSinceNoncurrentTime` | `put-bucket-versioning`; lifecycle `NoncurrentVersionExpiration` |
| Retention lock for audit logs | Retention policy, locked (Bucket Lock). A bucket can't have both a retention policy and versioning. CIS GCP 2.3 asks for it on log-export buckets | Object Lock (needs versioning on), or at least a policy that denies deletes and policy changes to everyone but a break-glass role |
| Service-made buckets | Created by build, deploy and ML services (Cloud Build, Cloud Run sources, Vertex AI) | Prefixes such as `cdk-`, `cf-templates-`, `aws-glue-assets-`, `sagemaker-`, `elasticbeanstalk-`, `codepipeline-` |
