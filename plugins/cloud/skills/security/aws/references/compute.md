# Compute

What is running, what it can do, and whether anything running was put there by someone else. Per
enabled region, **including the ones the owner says they don't use**.

Several calls here return secrets among other fields: select fields with `--query`, and take
variable names, never values.

## Inventory first

A handful of `describe` calls misses most of a real account. Sweep all of these per region, and
record counts so a region with nothing is a stated fact.

| Plane | Commands |
|---|---|
| Instances | `ec2 describe-instances`, `autoscaling describe-auto-scaling-groups`, `ec2 describe-launch-templates` (not `describe-launch-template-versions` unfiltered: it returns user data) |
| Containers | `ecs list-clusters`, `list-services`, `list-task-definitions`; `eks list-clusters` |
| Functions | `lambda list-functions --query 'Functions[].[FunctionName,Runtime,Role,LastModified]'` (the bare call returns environment variable values), `list-layers`, `list-event-source-mappings`, `list-function-url-configs --function-name <f>` |
| Schedulers and glue | `events list-rules`, `scheduler list-schedules`, `stepfunctions list-state-machines`, `codebuild list-projects`, `glue list-jobs`, `sagemaker list-notebook-instances` |
| Everything, if available | `resource-explorer-2 search` (only if an index exists), `resourcegroupstaggingapi get-resources`, or a Config query: [scanners.md](scanners.md) |

## Check

| Check | Command | Severity guide |
|---|---|---|
| Instances created inside the window, by whom | `LaunchTime`; `RunInstances` in CloudTrail | lead when the launcher or the type is unusual |
| Large or GPU types, or anything in a region with no other workload | instance types by region | lead: hijack |
| Termination protection on instances nobody recognises | `ec2 describe-instance-attribute --attribute disableApiTermination` | lead |
| Instance metadata v1 still allowed | `describe-instances --query 'Reservations[].Instances[].{id:InstanceId,tokens:MetadataOptions.HttpTokens}'` | medium; high on an internet-facing instance with a strong role |
| Instance profiles with admin or wide rights | profile to role to policies ([identity.md](identity.md)) | high on anything reachable |
| Secrets in user data | Test for presence without printing: `aws ec2 describe-instance-attribute --instance-id <i> --attribute userData --query UserData.Value --output text \| base64 -d \| grep -ciE 'password\|secret\|aws_access_key\|token'` | high. Report the count and the instance, never the text |
| Functions: public URLs, resource policies allowing `*` | `lambda get-function-url-config`, `lambda get-policy` | high for `AuthType` `NONE` unless intended |
| Functions: secret-looking environment variable **names** | `lambda get-function-configuration --function-name <f> --query 'Environment.Variables \| keys(@)'` | medium |
| Functions changed inside the window | `LastModified`; `UpdateFunctionCode…` in CloudTrail | lead when outside a pipeline |
| Task definitions: images from public registries, privileged containers, secret-looking variable names | `ecs describe-task-definition --query 'taskDefinition.containerDefinitions[].{image:image,priv:privileged,env:environment[].name}'` | lead for an unknown image |
| Clusters: public endpoint, who has access | `eks describe-cluster`, `eks list-access-entries` | high for an open endpoint with no CIDR limit |
| Image scanning and findings | `ecr describe-repositories`, Inspector | medium |
| Patch and management state | `ssm describe-instance-information` | medium |
| Key pairs nobody recognises | `ec2 describe-key-pairs` | lead if created in the window |

## Hunt side

[hunt-workloads.md](hunt-workloads.md), and the persistence table in [hunt-access.md](hunt-access.md).
Things that keep an attacker's compute alive after you remove it: auto scaling groups, launch
templates, schedules, rules with targets, event source mappings, and functions that recreate
resources. For anything suspicious, list what would relaunch it.

Inside the workload (processes, files, containers' contents) is beyond the API. If a lead points
at a host, say so and recommend a host investigation; do not open a session to it.
