---
name: aws
description: "Use when auditing an AWS account's security or hunting for an intruder in one: CloudTrail, GuardDuty, Security Hub, IAM Access Analyzer, IAM users, keys and role trust, S3 and snapshot exposure, security groups, EC2, Lambda, ECS, Bedrock and SES abuse, Organizations. Read-only aws CLI, with Prowler or Steampipe when installed."
---

# Auditing AWS

The AWS half of the [security skill](../SKILL.md), which has the method and the rules. Name the profile on every call.
Read [aws](cloud:aws) only if you don't know which profile is right, and its
[list of unsafe calls](cloud:aws/references/read-calls.md) before you describe anything that runs code.

## Has somebody been in?

1. Sweep, then pull each odd actor. No need to read the script: one line per event, from every enabled region, and it names what
   it could not read.

   ```bash
   scripts/events.sh <profile> 45 ReadOnly=false > changes.tsv               # every change
   scripts/events.sh <profile> 45 EventName=AssumeRole > roles.tsv           # taking a role is not a change
   scripts/events.sh <profile> 45 EventName=GetSecretValue > secrets.tsv     # nor is reading a secret
   cut -f3,4,6,7 changes.tsv | sort | uniq -c | sort -rn                     # event, who, address, outcome
   scripts/events.sh <profile> 90 AccessKeyId=<id>                           # all one key did
   scripts/events.sh <profile> 90 Username=<user or session name>            # all one name did
   ```

   There is no filter on an address: `grep` the files. An odd answer, or an empty one? [The traps](references/cloudtrail.md#things-that-bite)
2. Per region: is GuardDuty on, and what does it hold, archived findings too?
   [hunt-detections.md](references/hunt-detections.md)
3. Who outside the account is trusted? One command: [identity.md](references/identity.md#who-is-trusted).
4. Which events matter, by lane: [hunt-events.md](references/hunt-events.md). What a known attack does next:
   [hunt-scenarios.md](references/hunt-scenarios.md).

## Is it set up safely?

| Domain | Page |
|---|---|
| identity: root, users, keys, roles, trust, federation | [identity.md](references/identity.md) |
| logging: on, complete, protected, and heard by someone | [logging.md](references/logging.md) |
| network: what the internet can reach, flow and DNS logs | [network.md](references/network.md) |
| data: S3, snapshots, databases, keys, secrets | [data.md](references/data.md) |
| compute: EC2, Lambda, containers | [compute.md](references/compute.md) |
| service abuse: spend, mail, models, quotas | [service-abuse.md](references/service-abuse.md) |
| organisation: policies from above, delegated admins, contacts | [organization.md](references/organization.md) |

A whole audit starts with [preflight.md](references/preflight.md). Prowler or Steampipe installed?
[scanners.md](references/scanners.md). A policy to debug, or a detector to choose? The vendor's `aws-iam` and `aws-security`, if
the library has them: [when to use each](cloud:aws/SKILL.md#vendor-skills).

## Access

| An audit also needs | Detail |
|---|---|
| A role | `SecurityAudit` and `ViewOnlyAccess` together. `ReadOnlyAccess` reads more than it should. [How to get one](cloud:aws/references/access.md#a-role-that-can-only-read) |
| To read a trail's files | `s3:ListBucket` and `s3:GetObject` on its bucket, `kms:Decrypt` on its key |
| The account that has the logs | In an organisation, trails, GuardDuty, Security Hub and Config are often run from another account. Ask for it; don't conclude that there are none |

## Scripts

In `scripts/` beside this file. They need the CLI and `jq`, and only read. Served over MCP? Save all four into one folder first and
start them with `bash`: `preflight.sh` calls the others.

| Script | For |
|---|---|
| [events.sh](scripts/events.sh) | Event history over all regions, without the tokens and secrets it holds. Any job |
| [preflight.sh](scripts/preflight.sh), then [preflight-summary.sh](scripts/preflight-summary.sh) | An audit's first step, for one account |
| [lib.sh](scripts/lib.sh) | An audit's command log. At the top of **each** Bash call: `source lib.sh <run folder> <profile> <account id> <agent> \|\| exit 2`. Then `run <evidence name> <region> <command>` |

## Common mistakes

| Mistake | Instead |
|---|---|
| Looking for IAM events where the workload runs | They are in `us-east-1`. Role use and sign-ins are in any region |
| Looking up `UpdateFunctionCode` | Lambda's event names carry a version, and the lookup is exact: [the names](references/cloudtrail.md#things-that-bite) |
| Reading "no findings" from a region where GuardDuty is off | Check the detector first |
| Taking an address in AWS's range as friendly | An attacker on EC2, Lambda or CloudShell has one |
| Printing whole events | They hold session tokens. Select fields, or use `events.sh` |
