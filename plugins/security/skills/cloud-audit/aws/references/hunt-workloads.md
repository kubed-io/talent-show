# Lane: workloads. Running code and moving sideways

Event names as CloudTrail records them. Names marked † were checked against a primary source
(AWS docs or blog, the AWS CIRT threat technique catalogue, or Stratus Red Team's docs) on
2026-12-18. The rest are API names from memory: if one matches nothing, check the service's
CloudTrail page before concluding nothing happened. Lambda names carry a version suffix; match on
a prefix.

A hit is a lead, not a finding. Most of these happen every day in a healthy account; the right
column says what turns one into a lead. Work each as [method.md](../../references/method.md) says; the cross-event signals are in [hunt-access.md](hunt-access.md#signals-across-events).

The matching posture page is [compute.md](compute.md). Known sequences that cross lanes are in [hunt-scenarios.md](hunt-scenarios.md).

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
