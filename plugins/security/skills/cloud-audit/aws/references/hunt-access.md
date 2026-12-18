# Lane: access. Getting in, staying in, gaining rights, taking credentials

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says; the cross-event signals are in [hunt-access.md](hunt-access.md#signals-across-events).

The matching posture page is [identity.md](identity.md). Known sequences that cross lanes are in [hunt-scenarios.md](hunt-scenarios.md).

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

## Taking credentials (credential access)

| Source | Events | A lead when |
|---|---|---|
| `secretsmanager` | `GetSecretValue`†, `BatchGetSecretValue`†, `ListSecrets`† | One principal reading many secrets in a short time, or a secret it never read before |
| `ssm` | `GetParameter`†, `GetParameters`†, `GetParametersByPath`, `DescribeParameters`† | The same, with decryption |
| `ec2` | `GetPasswordData`†, `DescribeInstanceAttribute`† (user data) | Across many instances |
| `kms` | `CreateGrant`, `PutKeyPolicy` | A grantee outside the account |

## Signals across events

| Signal | Detail |
|---|---|
| A new address, network or country for an identity | Judge humans, long-lived keys and root strictly. Machine role sessions get more room |
| One outside address used by several identities | |
| A risky write from outside AWS by a principal that normally acts from inside | |
| A burst of denials, then a success | Probing that found a way |
| Activity at hours the identity never works | Weak alone |
| A tamper event | A lead from any address |
