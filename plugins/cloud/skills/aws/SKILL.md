---
name: aws
description: "Use when a question or task reaches into an AWS account: what runs there and in which regions, how a Lambda function, ECS service, database, bucket or queue is set up, who can reach it, a handover note, an inventory or a comparison of environments. Also for 'which account or profile am I in', an expired token, AccessDenied, or a list that came back empty and should not be. Also when briefing a subagent that will read an AWS account. Not for writing Terraform or CloudFormation, list prices, or S3-compatible storage outside AWS."
---

# AWS

All of it only reads.

## Before the first read

1. **Account.** `aws configure list-profiles`. `aws configure get sso_account_id --profile <name>`, or
   the id inside `role_arn`, says which account a profile is for without calling AWS. Prove the one that
   fits with `aws sts get-caller-identity --profile <name>` and
   `aws iam list-account-aliases --profile <name>`. Two fit? Ask, with their ids.
   Call nothing through the others: that signs in to accounts nobody asked about.
2. **Region.** `aws configure list --profile <name>` shows the region in effect and where it came from.
3. **Login expired?** Stop, and give the person the command to run. Never sign in for them, and never
   answer from another profile that still works. [access.md](references/access.md)

## On every call

| Do | Because |
|---|---|
| Put `--profile <name>` and `--region <region>` on each command | An `export` is gone by your next tool call, and the read silently hits the default account |
| Sweep every enabled region when the question is "any", "all", "which" or "where", or say which one you read | Others may hold more |
| Name the fields you want with `--query` when describing anything that runs code | Functions, task definitions, builds and templates return their environment **values**. Once printed, a secret is in the transcript |
| Report "access denied" as denied | It is not "none". Don't look for a stronger role or switch to a profile that can write |

For many calls, define `a() { aws --profile <name> --region <region> "$@"; }`: zsh takes options kept in a
variable as one word.

Two safe forms, names without values. Names and dates usually answer the question; if only a value can,
ask before reading it. Functions in every region, errors left visible:

```bash
for r in $(aws ec2 describe-regions --profile <name> --region us-east-1 --query 'Regions[].RegionName' --output text); do
  echo "== $r"; aws lambda list-functions --profile <name> --region $r --output json --query \
    'Functions[].{name:FunctionName,modified:LastModified,env:Environment.Variables && keys(Environment.Variables),envError:Environment.Error.ErrorCode}'
done
```

A set `envError` means unreadable, not empty. A task definition:

```bash
aws ecs describe-task-definition --profile <name> --region <region> --task-definition <family> --query \
  'taskDefinition.{revision:revision,cpu:cpu,memory:memory,taskRole:taskRoleArn,executionRole:executionRoleArn,containers:containerDefinitions[].{name:name,image:image,ports:portMappings,env:environment[].name,secrets:secrets,logOptions:logConfiguration.options && keys(logConfiguration.options)}}'
```

## Where to go

| You want to | Go to |
|---|---|
| Describe anything else that runs code, read logs, or make a call you don't know | [read-calls.md](references/read-calls.md): what returns secrets, writes or costs money |
| Find every one of a kind: databases, caches, queues, APIs | [services.md](references/services.md): what each list call misses |
| Sort out a login, a region that won't stick, or a read-only role for an agent | [access.md](references/access.md) |
| Find why a deployment failed | [diagnose on ECS](cloud:diagnose/references/aws-ecs.md) |
| Audit the account, or look for an intruder | [security on AWS](cloud:security/aws/SKILL.md); [audit](cloud:audit) starts one |
| Explain a bill | [cost](cloud:cost), [on AWS](cloud:cost/references/aws.md) |
| Go on in another cloud | [azure](cloud:azure), [gcp](cloud:gcp) |

## Vendor skills

If the library has them. Asked only to look? Stop before they change things.

| Skill | Use it when | Without it |
|---|---|---|
| `aws-investigation` | An alarm, an error spike, one failed request across services | `cloudwatch describe-alarms`, `logs filter-log-events` |
| `aws-billing-and-cost-management` | Savings, commitments, budgets | [cost](cloud:cost) |
| `aws-containers` | Building or running ECS and EKS | [diagnose on ECS](cloud:diagnose/references/aws-ecs.md) |
| `aws-iam` | Writing or debugging a policy, a trust or a role. Its `uvx iam-policy-autopilot@latest` is an unpinned download: ask first | [identity](cloud:security/aws/references/identity.md) |
| `aws-security` | Choosing or configuring GuardDuty, Inspector, Security Hub, WAF | [logging](cloud:security/aws/references/logging.md) |
| `aws-well-architected-review` | A design review | Its own pages |
