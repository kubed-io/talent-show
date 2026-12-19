---
description: Write, or rewrite, the security audit report from an audit's run folder.
argument-hint: "<run folder>"
---
Write the security audit report for the run in: $ARGUMENTS

Read `references/report.md`, `references/severity.md` and `references/method.md` of the
cloud-audit skill (`security:cloud-audit`). Build the
report only from the run folder: `scope.md`, `findings.jsonl`, `coverage.jsonl`, `commands.jsonl`
and `evidence/`. Read the ledgers merged (lines for one id merge in time order, later fields
override; the skill's `scripts/merge-ledger.sh` does it). Run no command against any account or
platform, not even a read: you work from files only. If something is missing, say so.

Before writing, check the ledger: any lead, or gap of medium severity or above, still `open` has
not been verified. Tell me which, and put them under "Unexplained" or hold them, as I say.

Write `report.md` in the order `report.md` gives, coverage before findings. Merge one pattern
found in several accounts into one finding with an affected-accounts list. Give a verdict per
account, from the four in `method.md`. No secret values; mask key ids. Then tell me the verdicts,
the first things to do, and what the coverage table says was not looked at.
