# Service abuse and spend

A stolen key is often wanted for the account's capacity: machines for mining, mail for phishing, models for resale. The sign is
use the owner doesn't recognise.

| Check | Call | A lead when |
|---|---|---|
| Regions nobody uses | `scripts/events.sh <profile> 90 ReadOnly=false`, counted by region | Any change there |
| Quota requests of the last 90 days | `service-quotas list-requested-service-quota-change-history`, per region | Nobody remembers asking, for instances or models above all |
| Mail | `sesv2 get-account`, `list-email-identities`, per region | Out of the sandbox without the owner's asking; domains that aren't theirs |
| Models | `InvokeModel` and `Converse` by key and region; `bedrock get-model-invocation-logging-configuration` | Long-lived keys; regions never used; logging removed lately |
| Text messages | `sns get-sms-attributes` | A raised spend limit |
| Spend by service and region | `ce get-cost-and-usage --region us-east-1 --granularity MONTHLY --metrics UnblendedCost --time-period Start=…,End=… --group-by Type=DIMENSION,Key=SERVICE Type=DIMENSION,Key=REGION`. Add the filter that leaves credits out: they hide spend. Billed per request: only if the scope allows. A `NextPageToken` in the reply means that regions are missing: [the bill on AWS](cloud:cost/references/aws.md) has the filter and the pages | A service or region appears or jumps |

| Gap | Severity |
|---|---|
| No budget and no anomaly alert: `budgets describe-budgets --account-id <id>`. Nobody notices until the invoice | medium |
| Long-lived keys that may launch, mail or call models | high |
| Unused regions not denied from above: [organization.md](organization.md) | medium |
| Models used without invocation logs: abuse leaves only call counts | medium |

## Where next

| You want to | Go to |
|---|---|
| The events, and what makes them a lead | [abuse](hunt-events.md#abuse) |
| Why the bill rose, when nobody broke in | [cost](cloud:cost) |
| How such an attack goes on | [hunt-scenarios.md](hunt-scenarios.md) |
