---
name: aws
description: "Use when auditing an AWS account's security or hunting for an intruder in one: CloudTrail, GuardDuty, Security Hub, IAM Access Analyzer, IAM users, keys and role trust, S3 and snapshot exposure, security groups, EC2, Lambda, ECS, Bedrock and SES abuse, Organizations. Read-only aws CLI, with Prowler or Steampipe when installed."
---

# AWS

The AWS half of the [security skill](../SKILL.md). Read that first: it has the method, the
evidence rules and the report. This page gets you to the one reference you need.

## Access

Proving which account you are in, an expired login, the profile and region on every call, and which
managed policies make a read-only role hold for any job in an account: read [aws](cloud:aws)
first, and [its access page](cloud:aws/references/access.md) for the policies. An audit adds:

| Need | Detail |
|---|---|
| Role | `SecurityAudit` and `ViewOnlyAccess` together. `ReadOnlyAccess` is broader than an audit needs |
| To read a trail | `s3:ListBucket` and `s3:GetObject` on the trail bucket, `kms:Decrypt` on its key if it has one, and Athena rights if you query it there |
| Wrong account | Stop. Don't audit the account you happen to be in |
| Profile on every call | `--profile`, or source `scripts/lib.sh` at the top of each call |
| An organisation | Trails, GuardDuty, Security Hub and Config are often run from **another account** (log archive, security tooling). Ask for it; don't conclude there are no logs |

## Pages

Start with preflight. Then open only the page for your lane or domain. The pages live in
`aws/references/` and the scripts in `aws/scripts/`, both beside this file: over MCP, that is
`…/security/aws/references/<page>.md`, not `…/security/references/`.

| You are | Read |
|---|---|
| Starting: identity, regions, organisation, which logs and detectors exist | [preflight.md](references/preflight.md) |
| Querying CloudTrail: event history, Athena, limits, fields, query patterns | [cloudtrail.md](references/cloudtrail.md) |
| Hunting a lane: which events matter | the lane's page, in the table below |
| Hunting: GuardDuty, Security Hub, Access Analyzer, Inspector, Macie | [hunt-detections.md](references/hunt-detections.md) |
| Hunting: what known attacks look like end to end | [hunt-scenarios.md](references/hunt-scenarios.md) |
| Auditing identity: root, users, keys, roles, trust, federation | [identity.md](references/identity.md) |
| Auditing logging and detection: is it on, complete, protected | [logging.md](references/logging.md) |
| Auditing network exposure, and reading flow and DNS logs | [network.md](references/network.md) |
| Auditing data: S3, snapshots, databases, KMS, secrets | [data.md](references/data.md) |
| Auditing compute: EC2, Lambda, containers | [compute.md](references/compute.md) |
| Auditing service abuse and spend: SES, Bedrock, quotas, unused regions | [service-abuse.md](references/service-abuse.md) |
| Auditing the organisation: SCPs, delegated admins, account settings | [organization.md](references/organization.md) |
| Using Prowler, Steampipe or another tool that is installed | [scanners.md](references/scanners.md) |
| Choosing or configuring GuardDuty, Inspector, Security Hub or WAF, or debugging a policy | The vendor's `aws-security` and `aws-iam`, if the library has them: [when to use each](cloud:aws/SKILL.md#vendor-skills) |
| Logging every command without writing the JSON by hand | [scripts/lib.sh](scripts/lib.sh): `source lib.sh <run folder> <profile> <account> <agent> \|\| exit 2` at the top of each Bash call (it checks the identity and pins the profile), then `run <evidence name> <region> <command>` |
| Looking for the source | [docs-map.md](references/docs-map.md) |

Hunt lanes, each with its events page and the posture page beside it:

| Lane | Events | Also read |
|---|---|---|
| access | [hunt-access.md](references/hunt-access.md): initial access, persistence, privilege escalation, credential access, cross-event signals | [identity.md](references/identity.md) |
| evasion | [hunt-evasion.md](references/hunt-evasion.md): logging and detection tampering | [logging.md](references/logging.md) |
| detections | [hunt-detections.md](references/hunt-detections.md) | |
| workloads | [hunt-workloads.md](references/hunt-workloads.md): execution, lateral movement | [compute.md](references/compute.md) |
| data | [hunt-data.md](references/hunt-data.md): collection, exfiltration, damage to data | [data.md](references/data.md) |
| abuse | [hunt-abuse.md](references/hunt-abuse.md): hijacked compute, mail and models, and the discovery that sizes them | [service-abuse.md](references/service-abuse.md) |

## Read calls that are not safe

The calls that return secrets, read data, write or cost money, with safe forms, are in
[read-calls](cloud:aws/references/read-calls.md). Read it before your first call. In an audit:

| Kind | Rule here |
|---|---|
| Read data | Reading trail log files is allowed. Other objects, rows and messages are out of scope unless the human names them |
| Write or cost | Only if scope allows. Log each one, with bytes scanned for queries |

## Common mistakes

| Mistake | Instead |
|---|---|
| Treating `cloudtrail lookup-events` as "CloudTrail" | It is management events only, 90 days, the current region only, one filter per call. A trail's bucket has more. [cloudtrail.md](references/cloudtrail.md) |
| Looking for IAM events in the workload's region | IAM records in `us-east-1`. STS and sign-in events can be in any region: sweep them all |
| Matching `UpdateFunctionCode` and finding nothing | Lambda event names carry an API version suffix (`UpdateFunctionCode20150331v2`). Match on a prefix |
| Reading only active GuardDuty findings | Read archived ones and the suppression filters too |
| "GuardDuty has no findings here" in a region where it is off | Check the detector first, in every enabled region |
| Planning queries on CloudTrail Lake | It stopped taking new customers on 2026-05-31. Use it only if an event data store already exists |
| Sweeping only regions with resources | Sweep every enabled region, and treat a recently enabled opt-in region as a lead |
| An `--no-paginate` or a first page taken as the whole | Let the CLI paginate; record totals |
| Assuming an IP in an AWS range is benign | An attacker on EC2, Lambda or CloudShell has one |
| Running every lookup in parallel | Event history allows two requests a second per region. Go one at a time per region |

## Add what you learn

Per the [security skill](../SKILL.md): a row here, a line on the matching page, or a new scenario with its
source. If an event name on these pages matches nothing in a real trail, fix it and say how you
checked.
