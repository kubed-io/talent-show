# Adding a provider

A provider is a sub-skill folder beside `aws/`: `<provider>/SKILL.md` and `<provider>/references/`.
The method, evidence rules, severity and report in the parent skill don't change. Write a provider
only from a real run or from the provider's own docs, and say which for each fact.

## `<provider>/SKILL.md` must have

| Section | Content |
|---|---|
| Frontmatter | `name`, and a `description` that says when to use it |
| Access | The read-only role or roles to ask for, and how to confirm identity and scope |
| Pages | A table from "you want to" to one reference file |
| Read calls that are not safe | The read-shaped calls that write, cost money or return secrets |
| Common mistakes | What surprised a real run |

## `<provider>/references/` must cover

| Page | Answers |
|---|---|
| `preflight.md` | Who am I, what regions or locations are in use, what is the organisation shape, which logs and detectors exist and how far back |
| the control-plane log page | How to query the audit log, its limits, the fields to pivot on, query patterns |
| `hunt-<lane>.md`, one per hunt lane | High-signal operations for that lane's attacker goals |
| `hunt-detections.md` | The provider's detectors and how to triage them |
| `hunt-scenarios.md` | Known attacker patterns on this provider and the trail each leaves, with sources |
| one page per posture domain | identity, logging, network, data, compute, service abuse, organisation |
| `scanners.md` | Optional tools, what each adds, how to run it read-only |
| `docs-map.md` | Where the truth lives |

## Rough equivalents

A starting map only; check each against the provider's docs.

| Role | AWS | GCP | Azure |
|---|---|---|---|
| Control-plane audit log | CloudTrail | Cloud Audit Logs | Activity Log, Entra audit and sign-in logs |
| Managed threat detection | GuardDuty | Security Command Center (Event Threat Detection) | Defender for Cloud |
| Posture findings | Security Hub | Security Command Center | Defender for Cloud (secure score) |
| External-access analysis | IAM Access Analyzer | Policy Analyzer, IAM recommender | Entra access reviews, Resource Graph queries |
| Configuration history | Config | Cloud Asset Inventory | Resource Graph, Change Analysis |
| Network flow logs | VPC Flow Logs | VPC Flow Logs | NSG / VNet flow logs |
| Organisation guardrails | Organizations SCPs | Organization policies | Management groups, Azure Policy |
