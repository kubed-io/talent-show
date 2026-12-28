# Known attacks, and the trail each leaves

From published write-ups, the linked ones, all of them **report**. Use them to recognise a sequence when you see a part of it, and to know
what to look for next.

| Scenario | In the logs | Look next for |
|---|---|---|
| A stolen key is tried ([Datadog](https://securitylabs.datadoghq.com/articles/following-attackers-trail-in-aws-methodology-findings-in-the-wild)) | `GetCallerIdentity` from a new address, then SES, quotas, users and buckets within seconds, often denied | What the key may do, and whether another principal was made or opened before anyone noticed |
| Staying in after the key is gone ([Datadog](https://securitylabs.datadoghq.com/articles/tales-from-the-cloud-trenches-the-attacker-doth-persist-too-much)) | A function behind an API that makes new IAM users on request; new Identity Center users; changed MFA settings; services switched off in the organisation | Functions, URLs and gateways made in the window; users whose creator is a function |
| Mining ([AWS](https://aws.amazon.com/blogs/security/cryptomining-campaign-targeting-amazon-ec2-and-amazon-ecs)) | `GetServiceQuota`, `RunInstances` as a dry run, then EC2 and ECS at once, running in ten minutes; `ModifyInstanceAttribute` sets `disableApiTermination` | Every region, and the auto scaling groups that start again what is stopped |
| Mail for phishing ([Wiz](https://www.wiz.io/blog/wiz-discovers-cloud-email-abuse-campaign)) | `GetSendQuota`, `GetAccount`, `PutAccountDetails` in all regions within seconds, `CreateCase` from the API, then new sender domains | Identities and sending statistics per region |
| Models for resale ([Permiso](https://permiso.io/blog/exploiting-hosted-models)) | A long-lived key calls `GetFoundationModelAvailability`, `PutUseCaseForModelAccess`, `CreateFoundationModelAgreement`, then `InvokeModel` | Models and regions the owner never used; the bill |
| From a public bucket to admin in minutes ([Sysdig](https://www.sysdig.com/blog/ai-assisted-cloud-intrusion-achieves-admin-access-in-8-minutes)) | Keys found in a bucket; `UpdateFunctionCode…` on a function with a strong role, which makes keys for an admin; then models and a GPU instance | Function changes by a principal that never deploys; new keys for others |
| Ransom of a bucket ([Halcyon](https://www.halcyon.ai/blog/abusing-aws-native-services-ransomware-encrypting-s3-buckets-with-sse-c)) | Objects rewritten under a key only the attacker has: visible **only** with data events. Then `PutBucketLifecycle`, deleting within seven days: always visible | Whether versions survive; the ransom note among the keys |
| Keys from exposed `.env` files ([Unit 42](https://unit42.paloaltonetworks.com/large-scale-cloud-extortion-operation)) | `GetCallerIdentity`, `ListUsers`, `ListBuckets`, then SES discovery | Configuration files on public web servers and in public buckets |
| A role's trust opened to an outside account | `UpdateAssumeRolePolicy`, or `CreateRole` with an outside principal | `AssumeRole` by type `AWSAccount`, in **every** region: the stranger picks the endpoint |
| A pipeline taken over | Changes by the CI role that match no merged change, or sessions from another branch or repository | Whether its trust names one repository and branch: [identity.md](identity.md#who-is-trusted). Compare with the pipeline's own history |
| A snapshot carried off | `CreateSnapshot`, `ModifySnapshotAttribute` or `ModifyDBSnapshotAttribute`, then `SharedSnapshotCopyInitiated` | Who may read each snapshot now, since the share may be older than the window |

## The key is off. Is it over?

Not yet. Switching off a key leaves alive what was made with it ([AWS](https://repost.aws/articles/ARTdf-AQfbTy--wzQmf2JOOg/managing-exposed-aws-access-keys-part-3-recovery-responding-to-an-exposed-aws-access-key)):

| Still open | What the owner does |
|---|---|
| Sessions from `AssumeRole` | Revoke the role's sessions |
| Sessions from `GetSessionToken` and `GetFederationToken`, up to 36 hours | A deny on the user for tokens issued before now. "Revoke sessions" does not reach them |
| A trust that was opened, a second key, a user, a function with a URL | Close each; pull all the key did to find them |
| Secrets that were read | Change them where they are used, not only in the store |

## Ways in that leave no trail here

Ask about them even when the logs show nothing: keys committed to a repository or baked into an image; secret files served by a public web
server; a data store made public "for a moment"; an unpatched machine on the internet with a strong role.

## Where next

| You want to | Go to |
|---|---|
| Pull everything an actor did | [cloudtrail.md](cloudtrail.md#event-history) |
| The events of one lane | [hunt-events.md](hunt-events.md) |
| Put the sequence in order | [correlate](../../references/method.md#correlate) |
