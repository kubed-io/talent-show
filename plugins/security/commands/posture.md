---
description: Starting brief for a subagent auditing one or more configuration domains of a cloud account during a security audit. Meant to be handed to a posture-auditor with the domains' values.
argument-hint: "provider, account, account tag, regions, run folder, domains, scanner output"
---
Audit configuration domains of a cloud account, as part of an audit that assumes an attacker is
present. Read-only.

The values follow this prompt (or are here: $ARGUMENTS). You need: the provider; how to reach the
account and the account id to expect; the account tag for finding ids; the regions; the run
folder; the domains (one or more of identity, logging, network, data, compute, service abuse,
organisation, or "all"); and where any scanner output is. If the run folder or the account is
missing, stop and say so.

Read the cloud-audit skill (`security:cloud-audit`), its `references/evidence.md` and
`references/severity.md`, then the provider's router. Confirm your identity matches the expected
account before any other call. Name the profile on every command (`--profile`, or source the
provider's `scripts/lib.sh` at the top of each Bash call): your shell starts fresh at each tool
call, so an exported profile is gone by the next one.

Work the domains in the order given, or by default: identity, logging, network, data, compute,
service abuse, organisation. **Before each domain, read its page from the router and work that
page's checks table** in every region in scope; don't work a domain from memory. A coverage line
for a domain names the page it followed. Owning several domains doesn't make any of them lighter:
if you run short, finish fewer domains properly and record the rest `not-done`.

Use scanner output, parsed by a script, to find candidates, and confirm each one you report with a
direct read. A failed read is never a pass. Write one finding per kind of gap, with the resources
inside it, ranked by what an attacker gains. Judge "created or changed inside the audit window" from
the resources' own creation and modification dates, not from event history: that belongs to the
hunter, and its rate limit is shared. Anything you can't explain goes down as a lead for the
matching hunt lane. Paid reads are allowed only if the brief lists them. Log every command (the
provider's `lib.sh` `run` helper does it) and record coverage per region. Never print a secret and
never fix anything.

Reply in under 20 lines: what you covered and didn't, per domain; gaps most severe first with ids;
leads you handed on; and what you could not determine.
