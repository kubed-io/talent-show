# Events that matter, by lane

What an intruder's steps look like in CloudTrail. Most of these happen every day in a healthy account: a hit is a lead, and
the right column says what makes it one. The names are the ones CloudTrail writes: each was checked on 2026-12-28 against the
API models in AWS CLI 2.44.5 or, where CloudTrail has a name of its own, against the docs. [How to query them](cloudtrail.md).

[Evasion](#evasion) · [Access](#access) · [Workloads](#workloads) · [Data](#data) · [Abuse](#abuse) ·
[Signs across events](#signs-across-events)

## Evasion

Outside a known change, any one of these is a lead by itself, from any address. Tell the person at once.

| Service | Events |
|---|---|
| `cloudtrail` | `StopLogging`, `DeleteTrail`, `UpdateTrail`, `PutEventSelectors`, `DeleteEventDataStore`, `StopEventDataStoreIngestion` |
| `s3`, on the log bucket | `PutBucketLifecycle`, `PutBucketPolicy`, `DeleteBucket` |
| `guardduty` | `DeleteDetector`, `UpdateDetector`, `CreateFilter`, `UpdateFilter`, `CreateIPSet`, `UpdateIPSet`, `DeletePublishingDestination`, `DisassociateFromAdministratorAccount` (once `DisassociateFromMasterAccount`), `DisassociateMembers`, `StopMonitoringMembers`, `DeleteMembers` |
| `config`, `securityhub`, `access-analyzer`, `macie2` | `StopConfigurationRecorder`, `DeleteConfigurationRecorder`, `DeleteDeliveryChannel`, `DisableSecurityHub`, `BatchDisableStandards`, `DeleteAnalyzer`, `DisableMacie`; Security Hub and Macie have `DisassociateFromAdministratorAccount` too |
| `ec2`, `route53resolver`, `logs` | `DeleteFlowLogs`, `DeleteResolverQueryLogConfig`, `DeleteLogGroup`, `DeleteLogStream`, `PutRetentionPolicy` |
| `organizations`, `account` | `LeaveOrganization`, `DisableAWSServiceAccess`, `DetachPolicy`, `DeletePolicy`, `DeregisterDelegatedAdministrator`; `EnableRegion`, which opens a region nobody watches, and `DisableRegion`: a region switched off again is in no sweep |

A GuardDuty filter that archives by itself, or a trusted address list, blinds it quietly: read what each one matches. Posture:
[logging.md](logging.md).

## Access

| Service | Events | A lead when |
|---|---|---|
| `signin` | `ConsoleLogin`, `GetSigninToken` | No MFA; root; a new address or country for that user; failures, then a success; `GetSigninToken` from a tool |
| `sts` | `GetCallerIdentity`, `AssumeRole`, `AssumeRoleWithSAML`, `AssumeRoleWithWebIdentity`, `GetSessionToken`, `GetFederationToken` | `GetCallerIdentity` is a key's first call from a new address; a role taken from an account nobody knows. `GetFederationToken` sessions last up to 36 hours |
| any | `userIdentity.type` is `Root` | Root should be nearly silent |
| `iam`, new ways in | `CreateUser`, `CreateAccessKey`, `CreateLoginProfile`, `UpdateLoginProfile`, `CreateRole`, `UpdateAssumeRolePolicy`, `CreateSAMLProvider`, `CreateOpenIDConnectProvider`, `CreateServiceSpecificCredential`, `UploadSSHPublicKey`, `DeactivateMFADevice` | The key or password is for **another** user than the caller; a trust gains an outside account or `*`; a provider nobody knows |
| `iam`, more rights | `AttachUserPolicy`, `AttachRolePolicy`, `AttachGroupPolicy`, `PutUserPolicy`, `PutRolePolicy`, `PutGroupPolicy`, `AddUserToGroup`, `CreatePolicyVersion`, `SetDefaultPolicyVersion`, `AddRoleToInstanceProfile`, `DeleteUserPermissionsBoundary`, `DeleteRolePermissionsBoundary` | Someone raises their own rights, or those of a principal they use next; denials just before |
| `rolesanywhere`, `sso`, `identitystore` | `CreateTrustAnchor`, `CreateProfile`; `CreatePermissionSet`, `CreateAccountAssignment`, `CreateUser` | An outside certificate authority; a new person in Identity Center |
| `secretsmanager`, `ssm`, `ec2`, `kms` | `GetSecretValue`, `BatchGetSecretValue`, `GetParameter`, `GetParameters`, `GetParametersByPath`, `GetPasswordData`, `CreateGrant`, `PutKeyPolicy` | Many in a short time; a secret this principal never read before; a grantee outside the account |

Posture: [identity.md](identity.md).

## Workloads

| Service | Events | A lead when |
|---|---|---|
| `ec2`, `autoscaling` | `RunInstances`, `StartInstances`, `ModifyInstanceAttribute`, `CreateLaunchTemplate`, `CreateAutoScalingGroup`, `CreateKeyPair`, `ImportKeyPair`, `AssociateIamInstanceProfile`, `ReplaceIamInstanceProfileAssociation` | An unused region; GPU or very large types; user data changed between a stop and a start; termination protection switched on; a stronger profile swapped in |
| `lambda` | `CreateFunction20150331`, `UpdateFunctionCode20150331v2`, `UpdateFunctionConfiguration20150331v2`, `AddPermission20150331v2`, `CreateFunctionUrlConfig`, `UpdateFunctionUrlConfig`, `PublishLayerVersion20181031`, `CreateEventSourceMapping20150331` | Code changed outside the pipeline, or slipped in by a layer; a URL with `authType` `NONE`; permission for `*` or an outside account |
| `ecs`, `cloudformation`, `codebuild`, `glue`, `sagemaker` | `CreateCluster`, `RegisterTaskDefinition`, `CreateService`, `RunTask`, `CreateStack`, `StartBuild`, `CreateJob`, `UpdateNotebookInstance` | Images from a public registry; many at once; a strong role handed to them |
| `ssm`, `ec2-instance-connect` | `SendCommand`, `StartSession`, `CreateDocument`; `SendSSHPublicKey`, `SendSerialConsoleSSHPublicKey` | Many instances in a short time; a principal that never did it |
| `events`, `scheduler` | `PutRule`, `PutTargets`, `CreateSchedule` | It starts something again after you remove it |
| `ec2`, networks | `AuthorizeSecurityGroupIngress`, `CreateVpcPeeringConnection`, `CreateRoute`, `CreateNetworkAclEntry`, `CreateTrafficMirrorSession`, `EnableSerialConsoleAccess` | A door opened to the world, or to an unknown account |

Posture: [compute.md](compute.md), [network.md](network.md).

## Data

| Service | Events | A lead when |
|---|---|---|
| `ec2`, `rds`: copies going out | `ModifySnapshotAttribute`, `ModifyImageAttribute`, `SharedSnapshotCopyInitiated`, `SharedSnapshotVolumeCreated`, `CreateInstanceExportTask`; `ModifyDBSnapshotAttribute`, `ModifyDBClusterSnapshotAttribute`, `StartExportTask`, `ModifyDBInstance` | Shared with another account or `all`; a database made public, or its master password reset |
| `s3`: opened | `PutBucketPolicy`, `PutBucketAcl`, `PutBucketReplication`, `PutBucketPublicAccessBlock`, `PutAccountPublicAccessBlock`, `DeleteBucketPublicAccessBlock`, `DeleteAccountPublicAccessBlock` | It names an outside principal or `*`; a block written with `false`; replication to an unknown account |
| `s3`: damaged | `DeleteBucket`, `PutBucketLifecycle`, `PutBucketVersioning`, `PutBucketEncryption` | A rule that deletes, on a bucket that holds data |
| `ram`, `ecr` | `AssociateResourceShare`, `SetRepositoryPolicy` | Shared outward |
| `kms`, `rds`, `ec2`, `backup` | `ScheduleKeyDeletion`, `DisableKey`; `DeleteDBInstance`, `DeleteDBSnapshot`, `DeleteSnapshot`, `DeregisterImage`, `TerminateInstances`, `DeleteRecoveryPoint`, `DeleteBackupVault` | Backups go before or after other damage |
| `route53`, `route53domains` | `ChangeResourceRecordSets`, `TransferDomainToAnotherAwsAccount`, `DisableDomainTransferLock` | A name that points elsewhere, a domain that leaves |

Reading, rewriting and deleting **objects** is invisible here: those are data events. Posture: [data.md](data.md).

## Abuse

| Service | Events | A lead when |
|---|---|---|
| `bedrock` | `InvokeModel`, `InvokeModelWithResponseStream`, `Converse`, `ConverseStream`, `PutUseCaseForModelAccess`, `CreateFoundationModelAgreement`, `DeleteModelInvocationLoggingConfiguration` | A long-lived key calls; models or regions the owner never uses |
| `ses`, `support` | `PutAccountDetails`, `CreateEmailIdentity`, `VerifyEmailIdentity`, `UpdateAccountSendingEnabled`; `CreateCase` | Leaving the mail sandbox; sender domains that aren't the owner's |
| Sizing it up | `ses`: `GetAccount`, `GetSendQuota`, `ListIdentities`; `servicequotas`: `GetServiceQuota`, `ListServiceQuotas`; `bedrock`: `ListFoundationModels`, `GetFoundationModelAvailability` | From a long-lived key, or beside something above |

Hijacked compute is under [workloads](#workloads). Posture: [service-abuse.md](service-abuse.md).

## Signs across events

| Sign | Weight |
|---|---|
| A long-lived key, a person or root from an address or network never seen for it | Strong. Sessions of machine roles move around more |
| A key or user that was silent for months, active again | Strong |
| One outside address behind several identities | Strong |
| Denials in a row, then a success | They found a door |
| Looking around: `ListUsers`, `ListRoles`, `ListAccessKeys`, `GetAccountAuthorizationDetails`, `ListBuckets`, `DescribeInstances` | Nothing alone. Something when that principal never did it, or beside another sign |
| Odd hours | Weak alone |

What comes next in a known attack: [hunt-scenarios.md](hunt-scenarios.md).
