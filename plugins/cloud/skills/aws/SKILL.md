---
name: aws
description: "Use when a question or task reaches into an AWS account through the aws CLI or a script that calls it: what runs there and in which regions, how a function, service, database or queue is set up, who can reach it, a handover note, an inventory or a comparison of environments. Also for 'which account or profile am I in', an expired token, AccessDenied, or a list that came back empty and should not be. Also when briefing a subagent that will read an AWS account."
---

# AWS

What holds for any job in an AWS account: the right account, every region, no secret on the screen.
Then the page or the skill for the job. All of it only reads.

## Before the first read

1. **Account.** `aws configure list-profiles`, then for the likely one
   `aws sts get-caller-identity --profile <name>` and `aws iam list-account-aliases --profile <name>`.
   Compare the account id, or the alias, with what the person named: a profile's name proves nothing.
   To find the right profile, compare identities only. Listing services in the other accounts is
   reading accounts nobody asked about.
2. **Region.** `aws configure list --profile <name>` shows the region in effect and where it came from.
   `AWS_REGION` beats the profile's own.
3. **Login expired?** Stop, and give the person the command to run. Never sign in for them, and never
   answer from another profile that still works. [access.md](references/access.md)

## On every call

| Do | Because |
|---|---|
| Put `--profile <name>` and `--region <region>` on each command | An `export` is gone in an agent's next tool call, and the read silently hits the default account |
| Sweep every enabled region when the question is "any", "all", "which" or "where", or say which one you read | The region you know of is where you found the first one, not where they all are |
| Name the fields you want with `--query` when describing anything that runs code | Functions, task definitions, builds and templates return their environment **values**. Once printed, a secret is in the transcript for good |
| Report "access denied" as denied | It is not "none". Don't look for a stronger role or switch to a profile that can write |

Sweep, with the errors left visible:

```bash
for r in $(aws ec2 describe-regions --profile <name> --region us-east-1 --query 'Regions[].RegionName' --output text); do
  echo "== $r"; aws lambda list-functions --profile <name> --region $r --output json --query \
    'Functions[].{name:FunctionName,modified:LastModified,env:Environment.Variables && keys(Environment.Variables),envError:Environment.Error.ErrorCode}'
done
```

That query is the safe form for functions: variable names, no values. A set `envError` means the
environment could not be read, which is not the same as empty. The safe form for a task definition,
and every call that returns secrets, writes or costs money: [read-calls.md](references/read-calls.md).

## Where to go

| You want to | Go to |
|---|---|
| List or describe a kind of service: databases, containers, queues, networks | [services.md](references/services.md): the read calls, and what each one misses |
| Check whether a call is safe, before the first one you don't know | [read-calls.md](references/read-calls.md) |
| Sort out a login, a region that won't stick, or a read-only role for an agent | [access.md](references/access.md) |
| Audit the account, or look for an intruder | [security on AWS](../security/aws/SKILL.md); the prompt `cloud:audit` starts one |

## Vendor skills

AWS publishes these. Use one if the library has it. Several go on to change things: asked only to look,
stop before that step.

| Skill | Use it when | Without it |
|---|---|---|
| `aws-investigation` | An alarm, an error spike, one failed request across services | `cloudwatch describe-alarms`, `logs filter-log-events` |
| `aws-iam` | Writing or debugging a policy, a trust or a role. It proposes `uvx iam-policy-autopilot@latest`, an unpinned download: ask the person first | [identity.md](../security/aws/references/identity.md) |
| `aws-security` | Choosing or configuring GuardDuty, Inspector, Security Hub, WAF | [logging.md](../security/aws/references/logging.md) |
| `aws-well-architected-review` | A design review against the framework | The framework's own pages |

## Add what you learn

A call that printed a secret or misled you goes in [read-calls.md](references/read-calls.md) or
[services.md](references/services.md), one row, with how you know.
