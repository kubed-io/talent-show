# Compute

What runs, what it may do, and whether somebody else put it there. Every enabled region, **above all those the owner says they
don't use**. Many of these calls return environment values: take the [safe forms](cloud:aws/SKILL.md#on-every-call), names and never values.

## What is there

A few `describe` calls miss most of an account. Which call finds which service is in [services](cloud:aws/references/services.md); for an
audit add what starts things: `events list-rules`, `scheduler list-schedules`, `lambda list-event-source-mappings`, `codebuild list-projects`,
`glue list-jobs`, `sagemaker list-notebook-instances`. Record the counts, so that "nothing in this region" is a stated fact.

## Check

| Check | Call | Severity |
|---|---|---|
| Made in the window, by whom? | `LaunchTime`, `LastModified`; the [events](hunt-events.md#workloads) | lead if not the pipeline |
| Large or GPU types; anything alone in a region | `ec2 describe-instances` | lead: hijack |
| Termination protection on something nobody knows | `ec2 describe-instance-attribute --attribute disableApiTermination` | lead |
| Old metadata service still answers | `ec2 describe-instances --query 'Reservations[].Instances[].{id:InstanceId,tokens:MetadataOptions.HttpTokens}'`: `optional` | medium; high with a public address and a strong role |
| A strong role on something reachable | instance profile, function role, task role: [identity.md](identity.md) | high |
| Secrets in user data | `ec2 describe-instance-attribute --instance-id <i> --attribute userData --query UserData.Value --output text \| base64 -d \| grep -ciE 'password\|secret\|aws_access_key\|token'` counts without printing. Compressed data counts 0: check with `file -` in place of `grep` | high |
| Secrets in the environment | Variable **names**, by the safe forms | medium |
| Functions open to anyone | `lambda get-function-url-config` (`AuthType` `NONE`), `get-policy` for `*` or an outside account | high unless meant |
| Images from a public registry, privileged containers | Task definitions, by the safe form, plus `privileged` | An unknown image is a lead |
| Kubernetes: open endpoint, who gets in | `eks describe-cluster`, `list-access-entries` | high with no address limit |
| Unpatched, or not managed | Inspector: [hunt-detections.md](hunt-detections.md#the-others); `ssm describe-instance-information` | medium |

Something suspicious? List what would start it again: auto scaling groups, launch templates, schedules, rules, mappings, functions.

Processes and files inside a machine are out of reach here. If a lead points there, say so and recommend looking at the host;
do not open a session on it.

## Where next

| You want to | Go to |
|---|---|
| Who launched it, and what came next | [workloads](hunt-events.md#workloads), [hunt-scenarios.md](hunt-scenarios.md) |
| Whether it is reachable | [network.md](network.md) |
| Whether it spends the owner's money | [service-abuse.md](service-abuse.md) |
