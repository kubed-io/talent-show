# High-signal events, by attacker goal

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says.

## Getting in (initial access)

| Source | Events | A lead when |
|---|---|---|
| `signin` | `ConsoleLogin`†, `CheckMfa`†, `GetSigninToken`† | `MFAUsed` is `No`; root; a new address, network or country for that user; failures then a success; `GetSigninToken` from an SDK user agent (a console URL built from stolen keys) |
| `sts` | `GetCallerIdentity`†, `AssumeRole`, `AssumeRoleWithSAML`, `AssumeRoleWithWebIdentity`, `GetSessionToken`† | `GetCallerIdentity` as a key's first call from a new address (the classic test of a stolen key); `AssumeRole` from an unknown account; odd session names |
| any | anything with `userIdentity.type` = `Root` | Root should be nearly silent |

## Staying in (persistence)

| Source | Events | A lead when |
|---|---|---|
| `iam` | `CreateUser`†, `CreateAccessKey`†, `CreateLoginProfile`†, `UpdateLoginProfile`†, `CreateRole`†, `UpdateAssumeRolePolicy`†, `AttachUserPolicy`†, `AttachRolePolicy`†, `AttachGroupPolicy`†, `PutUserPolicy`†, `PutRolePolicy`†, `AddUserToGroup`†, `CreateVirtualMFADevice`†, `CreateSAMLProvider`, `CreateOpenIDConnectProvider`, `CreateServiceSpecificCredential`, `UploadSSHPublicKey` | A key or password made for a **different** user than the caller; a trust policy gaining an outside account or `*`; an admin policy attached; a new identity provider |
| `sts` | `GetFederationToken`† | Its sessions outlive deletion of the key that made them |
| `rolesanywhere` | `CreateTrustAnchor`†, `CreateProfile`† | A new outside certificate authority trusted for role sessions |
| `sso`, `sso-directory`, `identitystore` | `CreateUser`, `CreateGroup`, `CreatePermissionSet`, `CreateAccountAssignment`, changes to MFA or session settings | Identity Center persistence, seen in real intrusions |
| `lambda` | `AddPermission…`†, `CreateFunctionUrlConfig`†, `UpdateFunctionConfiguration…`†, `PublishLayerVersion…`, `CreateEventSourceMapping…` | A function URL with `authType` `NONE`; an invoke permission for `*`; a new layer |
| `ec2` | `CreateKeyPair`†, `ImportKeyPair`, `AuthorizeSecurityGroupIngress`†, `CreateLaunchTemplate`†, `AssociateIamInstanceProfile`, `ReplaceIamInstanceProfileAssociation`, `ModifyInstanceAttribute`† | `disableApiTermination` set (slows responders); a profile swapped for a stronger one |
| `autoscaling`, `events`, `scheduler` | `CreateAutoScalingGroup`†, `PutRule`, `PutTargets`, `CreateSchedule` | Compute that restarts itself; scheduled re-entry |

## Gaining rights (privilege escalation)

| Source | Events | A lead when |
|---|---|---|
| `iam` | `CreatePolicyVersion`, `SetDefaultPolicyVersion`, `AttachUserPolicy`†, `PutUserPolicy`†, `PutGroupPolicy`†, `AddRoleToInstanceProfile`†, `UpdateAssumeRolePolicy`†, `DeleteUserPermissionsBoundary`, `DeleteRolePermissionsBoundary`, `UpdateLoginProfile`† | The caller raises its own rights, or those of a principal it then uses; `AccessDenied` bursts before the success |

## Hiding (defence evasion)

Any of these outside a known change is a lead on its own, from any address. Tell the lead at once.

| Source | Events |
|---|---|
| `cloudtrail` | `StopLogging`†, `DeleteTrail`†, `UpdateTrail`†, `PutEventSelectors`†, `DeleteEventDataStore`, `PutInsightSelectors` |
| `s3`, on the log bucket | `PutBucketLifecycle`†, `DeleteBucket`†, `PutBucketPolicy`†, `PutBucketLogging`† |
| `guardduty` | `DeleteDetector`†, `UpdateDetector`, `CreateFilter`, `UpdateFilter`, `CreateIPSet`, `UpdateIPSet`, `DeletePublishingDestination`, `DisassociateFromMasterAccount`†, `DisassociateMembers`†, `StopMonitoringMembers`†, `DeleteMembers`† |
| `config` | `StopConfigurationRecorder`, `DeleteConfigurationRecorder`, `DeleteDeliveryChannel`, `DeleteConfigRule`† |
| `securityhub`, `access-analyzer`, `macie2`, `detective` | `DisableSecurityHub`, `BatchDisableStandards`, `DeleteAnalyzer`, `DisableMacie`, `DeleteGraph` |
| `ec2`, `route53resolver`, `logs` | `DeleteFlowLogs`†, `DeleteResolverQueryLogConfig`†, `DeleteLogGroup`, `DeleteLogStream`, `PutRetentionPolicy` |
| `organizations` | `LeaveOrganization`†, `DisableAWSServiceAccess`†, `DetachPolicy`, `DeletePolicy`, `DeregisterDelegatedAdministrator` |
| `iam` | `DeactivateMFADevice`†, `DeleteVirtualMFADevice`, `UpdateAccountPasswordPolicy`, `DeleteAccountPasswordPolicy` |
| `account` | `EnableRegion` (opening a region where nothing is monitored) |

GuardDuty filters that auto-archive, and trusted IP lists, are the quiet ways to blind it: read
what each one matches.

## Taking credentials (credential access)

| Source | Events | A lead when |
|---|---|---|
| `secretsmanager` | `GetSecretValue`†, `BatchGetSecretValue`†, `ListSecrets`† | One principal reading many secrets in a short time, or a secret it never read before |
| `ssm` | `GetParameter`†, `GetParameters`†, `GetParametersByPath`, `DescribeParameters`† | The same, with decryption |
| `ec2` | `GetPasswordData`†, `DescribeInstanceAttribute`† (user data) | Across many instances |
| `kms` | `CreateGrant`, `PutKeyPolicy` | A grantee outside the account |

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

## Running code and moving sideways (execution, lateral movement)

| Source | Events | A lead when |
|---|---|---|
| `ec2` | `RunInstances`†, `StartInstances`†, `ModifyInstanceAttribute`† (user data) | An unused region; GPU or very large types; `DryRun` probes; stop, modify, start in sequence |
| `ssm` | `SendCommand`†, `StartSession`†, `CreateDocument` | Many instances in a short window; an unusual principal |
| `lambda` | `CreateFunction…`, `UpdateFunctionCode…`† | A function made by an IAM user; code changed outside a pipeline |
| `ecs` | `CreateCluster`†, `RegisterTaskDefinition`†, `CreateService`†, `RunTask` | Public-registry images; many clusters at once |
| `cloudformation`, `codebuild`, `glue`, `sagemaker` | `CreateStack`, `StartBuild`, `CreateJob`, `UpdateNotebookInstance`† | Compute by proxy, using a passed role |
| `ec2-instance-connect`, `ec2` | `SendSSHPublicKey`†, `SendSerialConsoleSSHPublicKey`†, `EnableSerialConsoleAccess`† | |
| `ec2` | `CreateVpcPeeringConnection`, `CreateRoute`†, `CreateNetworkAclEntry`†, `CreateTrafficMirrorSession` | New paths between networks |

## Taking data (collection, exfiltration)

| Source | Events | A lead when |
|---|---|---|
| `ec2` | `CreateSnapshot`†, `ModifySnapshotAttribute`†, `ModifyImageAttribute`†, `SharedSnapshotCopyInitiated`†, `SharedSnapshotVolumeCreated`†, `CreateImage`, `CreateInstanceExportTask` | A share to another account or to `all` |
| `rds` | `ModifyDBSnapshotAttribute`†, `ModifyDBClusterSnapshotAttribute`, `CreateDBSnapshot`, `StartExportTask`, `ModifyDBInstance` | A snapshot shared; an instance made public; a master password reset |
| `s3` | `PutBucketPolicy`†, `PutBucketAcl`†, `PutBucketReplication`†, `DeleteAccountPublicAccessBlock`†, `DeleteBucketPublicAccessBlock`†, `PutBucketPublicAccessBlock`†; data events `GetObject`†, `CopyObject`† | A policy naming an outside principal; replication to an unknown account |
| `ram`, `ecr`, `kms` | `AssociateResourceShare`†, `SetRepositoryPolicy`, `PutKeyPolicy` | Shares outward |

## Doing damage or spending (impact)

| Source | Events | A lead when |
|---|---|---|
| `ec2`, `autoscaling`, `ecs` | `RunInstances`†, `CreateAutoScalingGroup`†, `CreateService`† | Hijacked compute: see [service-abuse.md](service-abuse.md) |
| `bedrock` | `InvokeModel`†, `InvokeModelWithResponseStream`†, `Converse`†, `ConverseStream`†, `PutUseCaseForModelAccess`†, `CreateFoundationModelAgreement`†, `DeleteModelInvocationLoggingConfiguration`† | Models or regions the owner never uses; a long-lived key calling |
| `ses`, `sns`, `support` | `PutAccountDetails`†, `CreateEmailIdentity`†, `VerifyEmailIdentity`†, `UpdateAccountSendingEnabled`, `CreateCase`† | Leaving the SES sandbox; new sender domains; a support case opened by API |
| `s3` | `DeleteBucket`†, `PutBucketLifecycle`†, `PutBucketVersioning`†, `PutBucketEncryption`†; data events `DeleteObject`†, `DeleteObjects`†, `CopyObject`† | Destruction or ransom |
| `kms` | `ScheduleKeyDeletion`, `DisableKey`, `PutKeyPolicy` | |
| `rds`, `ec2`, `backup` | `DeleteDBInstance`, `DeleteDBSnapshot`, `DeleteSnapshot`†, `DeregisterImage`†, `TerminateInstances`, `DeleteRecoveryPoint`, `DeleteBackupVault` | Backups removed before or after other damage |
| `route53`, `route53domains` | `ChangeResourceRecordSets`, `TransferDomainToAnotherAwsAccount`, `DisableDomainTransferLock` | Hijack |

## Signals across events

| Signal | Detail |
|---|---|
| A new address, network or country for an identity | Judge humans, long-lived keys and root strictly. Machine role sessions get more room |
| One outside address used by several identities | |
| A risky write from outside AWS by a principal that normally acts from inside | |
| A burst of denials, then a success | Probing that found a way |
| Activity at hours the identity never works | Weak alone |
| A tamper event | A lead from any address |
