# Known attacks and the trail each leaves

Patterns from published incident write-ups. Use them to recognise a sequence when you see part
of it, and to know what to look for next. Each names its source; add new ones the same way.

| Scenario | The sequence | Look next for | Source |
|---|---|---|---|
| Stolen long-lived key, first touch | `GetCallerIdentity` from a new address, then discovery of SES, quotas, IAM or Bedrock, often with denials | What the key could do; whether a second principal was created before the key was noticed | Datadog Security Labs, "Following attackers' trail in AWS" |
| IAM persistence | `CreateUser` and an admin policy attach, `CreateAccessKey` for other users, `CreateLoginProfile` attempts, `GetFederationToken`, sometimes a Lambda function that recreates users | Sessions from `GetFederationToken` outlive the key: check for activity after the key was deleted. Identity Center users and permission sets | Datadog Security Labs, "The attacker doth persist too much" |
| Cryptomining | Quota checks, `RunInstances` with `DryRun`, new roles, many ECS clusters with a public-registry image, launch templates and auto scaling groups for large or GPU types, `disableApiTermination` set, a function URL with no auth, a new user with SES access. Miners run within minutes | Every region. Auto scaling groups that relaunch what is terminated. The entry key | AWS Security Blog, cryptomining campaign targeting EC2 and ECS (2025) |
| SES abuse | `GetSendQuota` and `GetAccount`, a burst of `PutAccountDetails` across regions within seconds, a support case by API, policy attach attempts, `CreateEmailIdentity` for outside domains | Sending statistics and new identities per region | Wiz, cloud email abuse campaign |
| Model abuse (LLMjacking) | A long-lived key calling `ListFoundationModels`, `GetFoundationModelAvailability`, model access and agreement calls, then `InvokeModel` or `Converse` at volume; invocation logging deleted | Models and regions the owner never used; spend on the model service | Permiso, Sysdig and Wiz write-ups on hosted-model abuse |
| Fast escalation through Lambda | Credentials read from a public bucket, a function's code changed to act as its stronger role, new keys and an admin user, then model calls and GPU instances, all in minutes | Function code changes by principals that never deploy | Sysdig, AI-assisted cloud intrusion |
| S3 ransom with customer-provided keys | Objects rewritten with `CopyObject` or `PutObject` under a key the attacker holds, then a lifecycle rule that deletes. **Visible only with S3 data events** (`x-amz-server-side-encryption-customer-algorithm` in the request) | Lifecycle changes on buckets (a management event, always visible); whether versioning would allow recovery | Halcyon; AWS Security Blog on unintended S3 encryption |
| Snapshot exfiltration | `CreateSnapshot`, then `ModifySnapshotAttribute` sharing it with an outside account or everyone; the same for database snapshots and images | Current share settings on all snapshots and images, since the share may predate the window | Stratus Red Team technique list |
| Role trust backdoor | `UpdateAssumeRolePolicy` adding an outside account, or a new role whose trust names one | `AssumeRole` events from that account afterwards | Stratus Red Team technique list |
| Harvested environment files | Keys taken from exposed `.env` files, then IAM role creation, Lambda-based scanning and S3 exfiltration | Public web roots and buckets holding configuration | Unit 42, large-scale cloud extortion |
| Pipeline takeover | A CI role with wide rights that any branch can use: changes made by the pipeline's role that match no merged change | The role's trust conditions; the pipeline's own history | Common in incident reviews; confirm against the repository |

## Ways in worth checking even with no trail

| Way in | Check |
|---|---|
| Secrets committed to a repository or baked into an image | Outside the account. Ask; and check key last-used addresses |
| A data store made public "temporarily" | Network and data pages |
| Secret files served from a web root | Outside the account. Ask |
| An unpatched internet-facing workload with a strong instance role | Inspector findings joined to instance profiles |
