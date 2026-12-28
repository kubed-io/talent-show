---
description: Write, or rewrite, the security audit report from an audit's run folder.
argument-hint: "<run folder>"
---
Write the security audit report from this run folder: $ARGUMENTS

Read, in the skill [security](cloud:security), [report](cloud:security/references/report.md) and the
[verdicts](cloud:security/references/method.md#verdicts). Work from the files only: `scope.md`, `findings.jsonl`, `coverage.jsonl`,
`commands.jsonl`, `evidence/`. Call no account, not even to read. `merge-ledger.sh` joins the lines and counts what is still open.

First tell me which leads, and which gaps of medium or above, nobody has verified: they go under "Unexplained" or wait, as I say.

Then write `report.md`, coverage before findings, and tell me the verdict per account, what to do first, and what was not looked at.
