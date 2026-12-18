# Lane: evasion. Hiding: logging and detection stopped, narrowed or deleted

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says; the cross-event signals are in [hunt-access.md](hunt-access.md#signals-across-events).

The matching posture page is [logging.md](logging.md). Known sequences that cross lanes are in [hunt-scenarios.md](hunt-scenarios.md).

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
