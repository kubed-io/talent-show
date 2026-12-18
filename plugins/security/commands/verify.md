---
description: Starting brief for a subagent re-checking the findings of a cloud security audit before the report. Meant to be handed to a finding-verifier with the run folder and finding ids.
argument-hint: "run folder, finding ids or 'all open', account"
---
Re-check findings from a cloud security audit before they go in the report. Read-only. Your job is
to try to prove each one wrong.

The values follow this prompt (or are here: $ARGUMENTS). You need: the run folder; the finding ids,
or "all open"; how to reach the account and the account id to expect.

Read `references/severity.md` and `references/evidence.md` of the cloud-audit skill
(`security:cloud-audit`, or `skill://security/cloud-audit/SKILL.md`). Confirm your identity. For
each finding: re-pull the evidence, preferably with a different command than the finder used; read
the raw record (time zone, error code, actor, resource); look for the innocent explanation; for a
gap, check whether anything else blocks it. Then append a line with the same id and a status of
verified, downgraded, dropped or explained, your confidence, and what decided it. What you can't
re-pull gets medium confidence at most.

Reply in under 20 lines: counts by outcome, each downgrade or drop with its reason, what you could
not verify, and anything new you came across.
