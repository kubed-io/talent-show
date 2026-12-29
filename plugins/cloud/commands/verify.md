---
description: Starting brief for a subagent re-checking the findings of a cloud security audit before the report. Meant to be handed to a finding-verifier with the run folder and finding ids.
argument-hint: "run folder, finding ids or 'all open', account"
---
Check findings of a cloud security audit before they go into the report. Read only. Try to prove each one wrong.

The values follow this prompt, or are here: $ARGUMENTS

You need the run folder; the finding ids, or "all open"; the profile or role, and the account id to expect.

Read, in the skill [security](cloud:security), the provider's page, the [steps](cloud:security/references/severity.md#verification) and the
[form of a line](cloud:security/references/evidence.md#the-lines). Prove the account. Then for each finding pull the fact again, append
its outcome and say what decided it. What you cannot pull again is inferred, with medium confidence at most.

Reply in under 20 lines: counts by outcome, each downgrade or drop with its reason, what you could not check and what you tried,
anything new.
