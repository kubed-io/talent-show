# Scanners, if one is installed

The CLI is enough. Use one of these only if it is there already: `command -v prowler steampipe powerpipe cloudsplaining`. Never
install one during an audit. A scanner covers posture; it does not hunt.

| Tool | Adds | Mind |
|---|---|---|
| [Prowler](https://docs.prowler.com/user-guide/cli/tutorials/reporting) | Hundreds of posture checks in all regions, as CSV and JSON-OCSF | Never `--fixer`: it changes the account. Slow, so run it detached |
| Steampipe, Powerpipe | SQL over the live API: open groups joined to what they are on, and to its role | Calls the API live, within the same rate limits |
| [cloudsplaining](https://github.com/salesforce/cloudsplaining) | Ranks over-wide IAM policies, offline: `cloudsplaining scan --input-file` on the saved `get-account-authorization-details` | Its report is a map of the account: summarise |
| AWS Config, if it records | `configservice select-resource-config --expression "SELECT resourceId, resourceType, awsRegion WHERE resourceCreationTime > '<date>'"` finds what is new | Only recorded types, one region per call |

| Not in an audit | Because |
|---|---|
| [TruffleHog](https://github.com/trufflesecurity/trufflehog) without `--no-verification` | It tries out the credentials it finds |
| [CloudFox](https://github.com/BishopFox/cloudfox) | It writes connection strings and secrets to "loot" files |
| Attack emulators, account cleaners, kits that deploy a stack | They change the account |

## Reading the output

| Rule | Because |
|---|---|
| Parse it with a script; never load it whole | It is thousands of lines |
| `FAIL` is a candidate. Confirm with a direct read, and rank by what an attacker gains | The tool doesn't know what a bucket holds |
| `PASS` covers what it could read. Count its errors and "manual" checks | A denied read is not a pass |
| One finding per kind, with the resources listed inside | Four hundred rows for one setting hide the rest |
| A flag that doesn't apply is an exception with a reason | Otherwise it is back next time. Buckets: [bucket-protection.md](../../references/bucket-protection.md) |

## Where next

| You want to | Go to |
|---|---|
| The checks behind a flag | the domain's page, from [aws](../SKILL.md#is-it-set-up-safely) |
| Rate what you confirmed | [severity.md](../../references/severity.md) |
