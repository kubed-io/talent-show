---
description: Write, or rewrite, the security audit report from an audit's run folder.
argument-hint: "<run folder>"
---
Write the security audit report for the run in: $ARGUMENTS

Read `references/report.md`, `references/severity.md` and `references/method.md` of the
cloud-audit skill (`security:cloud-audit`, or `skill://security/cloud-audit/SKILL.md`). Build the
report only from the run folder: `scope.md`, `findings.jsonl` (the last line per id is current),
`coverage.jsonl`, `commands.jsonl` and `evidence/`. Run no command against the account.

Before writing, check the ledger: any lead, or gap of medium severity or above, still `open` has
not been verified. Tell me which, and put them under "Unexplained" or hold them, as I say.

Write `report.md` in the order `report.md` gives, coverage before findings. Give a verdict per
account, from the four in `method.md`. No secret values; mask key ids. Then tell me the verdicts,
the first things to do, and what the coverage table says was not looked at.
