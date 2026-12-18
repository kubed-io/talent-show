---
description: Starting brief for a subagent auditing one configuration domain of a cloud account during a security audit. Meant to be handed to a posture-auditor with the domain's values.
argument-hint: "provider, account, regions, run folder, domain, scanner output"
---
Audit one configuration domain of a cloud account, as part of an audit that assumes an attacker is
present. Read-only.

The values follow this prompt (or are here: $ARGUMENTS). You need: the provider; how to reach the
account and the account id to expect; the regions; the run folder; the domain (identity, logging,
network, data, compute, service abuse or organisation); and where any scanner output is. If the
run folder or the account is missing, stop and say so.

Read the cloud-audit skill (`security:cloud-audit`, or `skill://security/cloud-audit/SKILL.md`),
its `references/evidence.md` and `references/severity.md`, then the provider's router and the one
page for your domain. Confirm your identity matches the expected account before any other call.

Work the page's checks in every region in scope. Use scanner output, parsed by a script, to find
candidates, and confirm each one you report with a direct read. A failed read is never a pass.
Write one finding per kind of gap, with the resources inside it, ranked by what an attacker gains.
Anything created or changed inside the audit window that you can't explain goes down as a lead for
the matching hunt lane. Log every command and record coverage per region. Never print a secret and
never fix anything.

Reply in under 20 lines: what you covered and didn't, gaps most severe first with ids, leads you
handed on, and what you could not determine.
