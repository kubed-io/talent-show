# Azure and GCP: no page yet

Nobody has run this audit there. What holds: [the method](method.md), the rules, [severity](severity.md),
[evidence](evidence.md) and [the report](report.md). For the account, the calls that print secrets, and who can reach or change a
thing, start at [azure](cloud:azure) or [gcp](cloud:gcp). What you do not have is a list of event names and hunts, so check
each call against its own help before you run it, and say in the answer that this part is untried.

Where the record of who did what is, and how far back it goes. All from the vendors' docs, read on 2026-12-28:

| | GCP | Azure |
|---|---|---|
| Changes to resources and rights | [Admin Activity audit logs](https://docs.cloud.google.com/logging/docs/audit): always on, nobody can disable them, [400 days](https://docs.cloud.google.com/logging/quotas) | [Activity log](https://learn.microsoft.com/en-us/azure/azure-monitor/platform/activity-log): 90 days, then deleted unless it is exported |
| Reads of data | Data Access audit logs: 30 days by default, and they can be disabled. Check that they are on | Not in the activity log: look for diagnostic settings on the resource |
| Sign-ins and changes to users | [User log events](https://support.google.com/a/answer/4580120) of Google Workspace or Cloud Identity, not in the project | [Entra audit and sign-in logs](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention): 7 days on the free tier, 30 on P1 and P2 |
| A detector | [Event Threat Detection](https://docs.cloud.google.com/security-command-center/docs/concepts-event-threat-detection-overview), in Security Command Center | Defender for Cloud |

Our own calls first, then the vendors' skills:

| You want | First | Then |
|---|---|---|
| A best-practice scan of a subscription, expiring Key Vault items | `az keyvault secret list`, and [who can reach it](cloud:azure/references/services.md) | `azure-compliance`, if the library has it. It reads expiry dates with a call that prints the secret: leave that one out |
| Security Command Center's findings | `gcloud scc findings list projects/<id> --location=<location>` | `google-cloud-scc-query`, if you have it. With data residency on, it runs `gcloud config set` without asking. That stays, and later queries miss other regions' findings: put `CLOUDSDK_API_ENDPOINT_OVERRIDES_SECURITYCENTER=<regional endpoint>` before the one command instead |

A window of 90 days that a log keeps for 7 is mostly unread: say so in the coverage.

What you learn there starts that provider's page. How the AWS half is laid out: [aws/SKILL.md](../aws/SKILL.md).
