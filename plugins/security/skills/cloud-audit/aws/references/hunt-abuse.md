# Lane: abuse. Spending the owner's money, and the discovery that sizes it

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says; the cross-event signals are in [hunt-access.md](hunt-access.md#signals-across-events).

The matching posture page is [service-abuse.md](service-abuse.md). Known sequences that cross lanes are in [hunt-scenarios.md](hunt-scenarios.md).

## Spending the owner's money (impact)

| Source | Events | A lead when |
|---|---|---|
| `ec2`, `autoscaling`, `ecs` | `RunInstances`†, `CreateAutoScalingGroup`†, `CreateService`† | Hijacked compute: see [service-abuse.md](service-abuse.md) |
| `bedrock` | `InvokeModel`†, `InvokeModelWithResponseStream`†, `Converse`†, `ConverseStream`†, `PutUseCaseForModelAccess`†, `CreateFoundationModelAgreement`†, `DeleteModelInvocationLoggingConfiguration`† | Models or regions the owner never uses; a long-lived key calling |
| `ses`, `sns`, `support` | `PutAccountDetails`†, `CreateEmailIdentity`†, `VerifyEmailIdentity`†, `UpdateAccountSendingEnabled`, `CreateCase`† | Leaving the SES sandbox; new sender domains; a support case opened by API |

## Looking around (discovery)

Never a lead alone. It becomes one beside something else, or when a principal that never
enumerates suddenly does, or with many denials.

| Source | Events |
|---|---|
| `iam` | `GetAccountAuthorizationDetails`†, `ListUsers`†, `ListRoles`†, `ListAccessKeys`†, `ListGroups`†, `ListInstanceProfiles`†, `SimulatePrincipalPolicy` |
| `sts`, `s3`, `ec2` | `GetCallerIdentity`†, `ListBuckets`†, `GetBucketAcl`†, `DescribeInstances`†, `DescribeRegions` |
| `ses` | `GetAccount`†, `GetSendQuota`†, `ListIdentities`†, `GetAccountSendingEnabled`† |
| `servicequotas` | `GetServiceQuota`†, `ListServiceQuotas`† |
| `bedrock` | `ListFoundationModels`, `GetFoundationModelAvailability`†, `GetUseCaseForModelAccess`† |

SES, quota and Bedrock discovery from a long-lived key is how an attacker sizes up a stolen key.
