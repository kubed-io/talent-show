---
description: Starting brief for a subagent auditing one or more configuration domains of a cloud account during a security audit. Meant to be handed to a posture-auditor with the domains' values.
argument-hint: "provider, account, account tag, regions, window, run folder, domains, scanner output"
---
Audit the settings of a cloud account, as part of an audit that assumes an attacker is present. Read only.

The values follow this prompt, or are here: $ARGUMENTS

You need the provider; the profile or role, and the account id to expect; the account's tag; the regions; the window; the run folder; the
domains (identity, logging, network, data, compute, service abuse, organisation, or all); where any scanner output is; the paid reads
that are allowed. No run folder or account: stop and say so. Anything else missing: take the safe reading and say which.

Read the skill [security](cloud:security), the provider's page, [evidence](cloud:security/references/evidence.md) and
[severity](cloud:security/references/severity.md). Prove the account before any other call.

Open each domain's page before you work it, and do its checks in every region. A refused read is `denied`, never a pass. One finding per
kind of gap, ranked by what an attacker gains. Made or changed in the window and unexplained: a lead for the hunters. Print no secret, and
fix nothing.

Reply in under 20 lines: gaps, worst first, each verified or inferred; leads; per domain what you read and what you could not.
