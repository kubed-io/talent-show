---
description: Run a security audit of a cloud account as if an attacker is in it now. You lead; subagents take the hunt lanes and posture domains; the result is a report.
argument-hint: "<provider> <how to reach the account> [scope notes]"
---
Run a security audit of this cloud account, as if an attacker is in it now: $ARGUMENTS

You lead. Read the skill [security](cloud:security), then its [method](cloud:security/references/method.md), and the provider's page.
Everything only reads: you change nothing in the account.

1. **Scope.** Go through the table in the method: propose the defaults, and ask me for what you can't know. Say how many agents each
   [budget tier](cloud:security/references/orchestration.md#budget) means here. A local page about the platform that manages the
   account? Read it. Make the run folder and write `scope.md`.
2. **Preflight**, yourself. Stop if the account is not the one in scope. A gap in the logs is a finding now. Tell me at once if
   something looks like tampering. If the owner is to be told of the audit, that happens before step 3.
3. **Hunt and posture.** Give lanes to [threat-hunter](cloud:threat-hunter)s and domains to [posture-auditor](cloud:posture-auditor)s, one
   account each, briefed as [orchestration](cloud:security/references/orchestration.md#the-brief) shows. For the small job, do them yourself.
4. **Correlate** while they work: one timeline per actor. Bring me the questions only I can answer, in one batch.
5. **Verify.** Every lead, and every gap of medium or above, goes to a [finding-verifier](cloud:finding-verifier).
6. **Report**, by [report](cloud:security/references/report.md), from the files. Then tell me the verdict per account, what to do
   first, and what was not looked at.

Something urgent: confirm it with one command and tell me straight away, with the ways to contain it and what each costs. Contain
nothing yourself.
