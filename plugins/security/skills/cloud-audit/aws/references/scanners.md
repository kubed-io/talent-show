# Optional tools

The read-only `aws` CLI always works and is the baseline. Use a tool below **only if it is already
installed**; never install one during an audit. A scanner covers posture. None of them replaces
the hunt.

Check what is there: `command -v prowler steampipe powerpipe cloudsplaining trufflehog`.

## Worth using

| Tool | Adds | Run it like this | Watch for |
|---|---|---|---|
| Prowler | Hundreds of posture checks mapped to CIS, AWS foundational best practices and ATT&CK, across regions; a few CloudTrail-based threat checks | Output as JSON-OCSF to the run folder. A full account takes long: run it detached and come back. Parse the output with a script: counts by severity and service, then the failures | Never pass `--fixer`. Never load the raw output into context. Record the version |
| Steampipe with Powerpipe | SQL over the live APIs: joins the CLI can't do (open groups joined to what they're attached to, joined to role strength). Benchmark mods for compliance and for public and shared resources | Ad-hoc queries for the joins on the domain pages; a benchmark's output to the run folder | Queries call the APIs live: the same rate limits apply |
| cloudsplaining | Ranks IAM policies by privilege escalation, data exfiltration and resource exposure, offline, from the one `get-account-authorization-details` file | Point it at the file already in `evidence/` | Its output names every over-wide policy: summarise, don't paste |
| AWS Config advanced query | Inventory and history without extra tools, if the recorder is on: `aws configservice select-resource-config --expression "SELECT resourceType, awsRegion, COUNT(*) WHERE resourceType LIKE 'AWS::%' GROUP BY resourceType, awsRegion"` | Also `resourceCreationTime > '<window start>'` for what is new | Sees only recorded types, one region per call unless an aggregator exists (`select-aggregate-resource-config`) |

## Use with care

| Tool | Why care |
|---|---|
| TruffleHog | Verification makes live calls with the credentials it finds. Pass `--no-verification` |
| CloudFox | Writes the secrets it finds to files. Keep its output out of the run folder you share, or don't run it |
| Any collector that "saves results to S3" by default | That is a write. Use a local-output mode or skip it |

## Not in an audit

Anything that creates, changes, exploits or deletes: attack emulators, exploitation frameworks,
account-cleaning tools, and assessment kits that deploy a stack. They are for sandboxes.

## Reading a scanner's output

| Rule | Why |
|---|---|
| A scanner's `FAIL` is a candidate gap, not a finding | Confirm the ones you report with a direct read, and rank by attacker gain, not the tool's label |
| A scanner's `PASS` covers only what it could read | Check its error and "manual" counts; an errored check is not a pass |
| Expect known false positives on a managed account | Ask what manages the account and look for a local baseline describing them |
| One finding per check per account and region, resources listed inside | A report with 400 rows for one misconfiguration hides the others |
| A flag that doesn't apply is an exception with a reason, not a silent drop | For "versioning off", [bucket-protection.md](../../references/bucket-protection.md) says which buckets are exceptions; list them in the report's appendix |
