# What the detectors already say

Cheapest strong evidence, so read it before the trail. For each service: is it on, has anyone
blinded it, then what does it hold. Per enabled region unless an aggregator exists.

## GuardDuty

Finding types read `ThreatPurpose:ResourceType/ThreatFamilyName.DetectionMechanism!Artifact`.
Severity bands: critical 9.0 to 10.0, high 7.0 to 8.9, medium 4.0 to 6.9, low 1.0 to 3.9.

| Step | Check | Command |
|---|---|---|
| 1 | On in every enabled region, with which protection plans | `guardduty list-detectors`, `get-detector`, `list-coverage` |
| 2 | Blinded? Suppression filters, trusted IP lists, where findings are sent, who administers it | `list-filters` and `get-filter` for each, `list-ip-sets`, `list-publishing-destinations`, `get-administrator-account` |
| 3 | Counts by type and severity | `get-findings-statistics` |
| 4 | Findings, **archived ones too** | `list-findings --detector-id <id> --finding-criteria '{"Criterion":{"service.archived":{"Eq":["true"]}}}'`, and again with `false`; then `get-findings` |
| 5 | `AttackSequence:` types and severity 7 and up first | criterion on `severity` with `Gte` |
| 6 | Credential findings: pivot to CloudTrail on the access key | [cloudtrail.md](cloudtrail.md) |
| 7 | `Stealth:` and `DefenseEvasion:` findings: go back to the preflight's logging checks | [preflight.md](preflight.md) |

| Family | Read as |
|---|---|
| `AttackSequence:*` | Several signals GuardDuty has already joined into one attack. Treat as critical until disproved |
| `UnauthorizedAccess:IAMUser/*`, `*InstanceCredentialExfiltration*`, `*AnomalousBehavior*` | A credential used from somewhere it shouldn't be. Anchor on the key |
| `CryptoCurrency:*`, `Trojan:*`, `Backdoor:*` | A workload talking to known-bad infrastructure. Find who launched it |
| `Recon:*`, `Discovery:*`, `PenTest:*` | Enumeration. The audit itself may be the cause: compare the actor and time with your own identity |
| `Policy:*` | Posture, not attack |
| `Exfiltration:*`, `Impact:*` | Data leaving or damage |

A detector that is absent or newly enabled is a finding and a coverage gap. Findings are kept
about 90 days.

## Security Hub

| Check | Command |
|---|---|
| On, and which standards | `securityhub describe-hub`, `get-enabled-standards` |
| Critical and high findings that are active | `securityhub get-findings --filters '{"SeverityLabel":[{"Value":"CRITICAL","Comparison":"EQUALS"},{"Value":"HIGH","Comparison":"EQUALS"}],"RecordState":[{"Value":"ACTIVE","Comparison":"EQUALS"}]}'` |
| Suppressed findings | The same with `WorkflowStatus` = `SUPPRESSED`: who suppressed what |

It gathers GuardDuty, Inspector, Macie, Access Analyzer and Config results. Its control failures
feed the posture domains; don't re-derive what it already states, cite it.

## IAM Access Analyzer

| Check | Command |
|---|---|
| Analyzers in the region, and their type | `accessanalyzer list-analyzers` |
| Active external-access findings | `accessanalyzer list-findings-v2 --analyzer-arn <arn> --filter '{"status":{"eq":["ACTIVE"]}}'`, then `get-finding-v2` |
| Archive rules | `accessanalyzer list-archive-rules --analyzer-name <name>`: what is being hidden |

Each active finding is a resource someone outside the account or organisation can reach. For
each, find when the grant was made (CloudTrail on the resource) and by whom. An unused-access
analyzer is paid: read it if present, never create one.

## Others

| Service | Commands | Adds |
|---|---|---|
| Inspector | `inspector2 list-coverage`, `list-findings` | Vulnerabilities on instances, images and functions; network reachability. An internet-reachable instance with a critical vulnerability is a likely way in |
| Macie | `macie2 get-macie-session`, `list-findings`, `get-findings` | Sensitive data and bucket policy findings |
| Detective | `detective list-graphs` | Entity timelines, if a graph exists |
| Config | `configservice describe-compliance-by-config-rule` | Rule failures, for posture |
| Cost | see [service-abuse.md](service-abuse.md) | Spend spikes |

## Disposition

For every critical and high detector finding, the ledger gets a line: verified and worked, or
explained (by what), or open. An undispositioned high-severity finding is itself a finding for the
report: nobody is watching the detector.
