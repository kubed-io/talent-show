# Service abuse and spend

Attackers with a stolen key often want the account's capacity, not its data: compute for mining,
mail for spam and phishing, models for resale. The signs are usage the owner doesn't recognise.

Cost Explorer calls are billed per request. Use them only if scope allows, and batch.

## Check

| Check | Command | A lead when |
|---|---|---|
| Spend by service and region over the window | `aws ce get-cost-and-usage --time-period Start=…,End=… --granularity DAILY --metrics UnblendedCost --group-by Type=DIMENSION,Key=SERVICE Type=DIMENSION,Key=REGION` | A service or region appears or jumps |
| Anomalies already detected | `aws ce get-anomalies --date-interval StartDate=…,EndDate=…` | Any not dispositioned |
| Quota increase requests | `aws service-quotas list-requested-service-quota-change-history` per region | Requests nobody remembers, for instance or model quotas |
| Activity in regions the owner doesn't use | Write events by region ([cloudtrail.md](cloudtrail.md)); resource counts by region ([compute.md](compute.md)) | Any |
| SES: sandbox or production, sending rate, identities | `aws sesv2 get-account`, `list-email-identities` per region | Production access the owner didn't ask for; identities for domains that aren't theirs |
| Bedrock: is invocation logging on, which models are being called | `aws bedrock get-model-invocation-logging-configuration`; `InvokeModel` and `Converse` events by principal and model in CloudTrail | Calls from long-lived keys; models or regions never used; logging recently deleted |
| SMS | `aws sns get-sms-attributes`, `get-sms-sandbox-account-status` | A raised spend limit |
| Budgets and alerts exist | `aws budgets describe-budgets --account-id <id>` | None: nobody would notice (posture, medium) |

## Posture

| Gap | Why it matters |
|---|---|
| No budget or anomaly alert | Hijacked spend runs until the invoice |
| Model invocation logging off where models are used | Abuse leaves only call counts |
| Unused regions not denied by an organisation policy | Free room to hide |
| Long-lived keys with rights to launch compute, send mail or call models | The usual way in for all of the above |

The sequences these produce are in [hunt-scenarios.md](hunt-scenarios.md).
