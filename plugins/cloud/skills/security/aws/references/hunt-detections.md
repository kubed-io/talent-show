# What the detectors already say

The cheapest strong evidence, so read it before the trail. For each: is it on **in this region**, has anyone blinded it, what does
it hold? Off is a gap, not a clean result.

## GuardDuty

| Step | Call |
|---|---|
| On? Since when, with which protection plans? | `guardduty list-detectors`, `get-detector` (`CreatedAt`, `Features`) |
| Blinded? | `list-filters` and `get-filter`, `list-ip-sets`, `list-publishing-destinations`, `get-administrator-account` |
| Which findings, **archived ones too**? | `list-findings --detector-id <id>` returns both unless you filter on `service.archived`. Then `get-findings`, and read `Service.Archived` |
| Worst first | `list-findings --sort-criteria '{"AttributeName":"severity","OrderBy":"DESC"}'` |

Severity: critical from 9.0, high from 7.0, medium from 4.0, low below. A finding is kept 90 days at most
([docs](https://docs.aws.amazon.com/guardduty/latest/ug/guardduty_limits.html)). It reads S3 object calls only with S3 Protection on, and never those
made without credentials ([docs](https://docs.aws.amazon.com/guardduty/latest/ug/s3-protection.html)): no finding says nothing about strangers reading
a public bucket.

| Type starts with, or contains | Read as |
|---|---|
| `AttackSequence:` | Several signs GuardDuty has joined into one attack. Critical until disproved |
| `UnauthorizedAccess:IAMUser/`, `InstanceCredentialExfiltration`, `AnomalousBehavior` | A credential used where it shouldn't be. Take the key id to [cloudtrail.md](cloudtrail.md#event-history) |
| `CryptoCurrency:`, `Trojan:`, `Backdoor:` | A workload that talks to a bad address. Who launched it? |
| `Stealth:`, `DefenseEvasion:` | Logging was touched: [evasion](hunt-events.md#evasion) |
| `Exfiltration:`, `Impact:` | Data leaving, or damage |
| `Recon:`, `Discovery:`, `PenTest:` | Looking around. It may be this audit: compare the actor and the time |
| `Policy:` | A weak setting, not an attack |

## The others

| Service | Calls | Holds |
|---|---|---|
| Security Hub | `securityhub describe-hub`; `get-findings` with `--filters` on `SeverityLabel` and `RecordState`, and again with `WorkflowStatus` `SUPPRESSED` | What GuardDuty, Inspector, Macie and Access Analyzer send it, and failed controls. An aggregation region has all regions: `list-finding-aggregators` |
| Access Analyzer | `accessanalyzer list-analyzers` (read `type`: only `ACCOUNT` and `ORGANIZATION` report outside access, and the second not what is shared inside the organisation); `list-findings-v2 --analyzer-arn <arn>`; `list-archive-rules --analyzer-name <name>` for what is hidden | Buckets, roles, keys, functions, queues, secrets, topics, repositories, file systems, EBS and RDS snapshots, DynamoDB tables that an outsider can reach. **Not machine images** ([docs](https://docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-resources.html)). Per region |
| Inspector | `inspector2 batch-get-account-status`, `list-findings` | Vulnerabilities. One that is critical, on an instance the internet reaches, is a likely way in |
| Macie | `macie2 get-macie-session`, `list-findings`, `get-findings` | Buckets with sensitive data, and how open they are |

What each says when it is off: [preflight.md](preflight.md#off-not-denied).

Each critical or high finding gets an answer: worked, explained by what, or open. One that nobody has answered is a finding
itself: nobody is watching.

## Where next

| You want to | Go to |
|---|---|
| Find out whether a finding reaches a person | [logging.md](logging.md#does-a-finding-reach-a-person) |
| See what the actor did next | [hunt-scenarios.md](hunt-scenarios.md) |
| Choose or configure a detector | `aws-security`, from the vendor: [when to use it](cloud:aws/SKILL.md#vendor-skills) |
