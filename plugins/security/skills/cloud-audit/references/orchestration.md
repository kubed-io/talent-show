# Splitting the audit across agents

The lead is the conversation the human is in. It scopes, runs the preflight, hands out lanes and
domains, correlates, and writes the report. It keeps the human in the loop for scope and for
anything urgent.

## Who does what

| Agent | Takes | Gets in its brief |
|---|---|---|
| `threat-hunter` | one or more hunt lanes of one account | provider, how to reach the account, expected account id, account tag, regions, window, run folder, the lanes, what the preflight found, known-good sources |
| `posture-auditor` | one or more posture domains of one account | provider, how to reach the account, expected account id, account tag, regions, run folder, the domains, any scanner output already in the run folder |
| `finding-verifier` | a batch of finding ids | run folder, the ids, how to reach the account, expected account id |

Give each account a short tag (`PRD`, `STG`, `LOGS`) in its briefs. Finding ids start with it, so
agents on different accounts writing to one ledger never collide.

## Budget

Agree a tier with the human during scope, and say how many agents it means. Agents cost tokens
in proportion to what they read and run, and a team of them spends quickly.

| Tier | Per account | Agents for 1 / 4 / 8 accounts | When |
|---|---|---|---|
| Small | 1 hunter (all lanes) + 2 posture auditors (identity + organisation + data; logging + network + compute + service abuse) | 3 / 12 / 24 | Many accounts, a first pass, a tight budget. Default above two accounts |
| Medium | 3 hunters (evasion + detections, access, workloads + data + abuse) + 2 or 3 auditors (identity + organisation, logging + data, network + compute + service abuse) | about 6 / 24 / 48 | Production and management accounts, or busy trails |
| Full | One agent per lane and per domain | 13 / 52 / 104 | One or two accounts that matter most, or an active incident |

Tiers can mix: medium for the accounts that matter most, small for quiet ones. Plus one verifier
per batch of findings at the end.

Why two posture auditors even in the small tier: one auditor owning all seven domains, on a
mid-size model, repeatedly read one or two domain pages and worked the rest from memory. Its
findings looked fine, but its coverage claims didn't rest on the pages' checks. Three or four
domains each keeps the page-per-domain rule realistic.

Measure before scaling: start the first account, check usage after its agents finish, then size
the rest from that.

**Models.** Posture work is checklist work and suits a mid-size model (the auditor's default).
Hunting is judgement: keep the strongest model for production, management and busy accounts, and
use the mid-size one for quiet accounts. Verifying is cheap next to hunting: the mid-size model
suits accounts whose findings are mostly posture gaps; keep the strongest model for verifying
hunt leads and high or critical findings.

In Claude Code they are `security:threat-hunter`, `security:posture-auditor` and
`security:finding-verifier`. Served over MCP they appear under the names the server gives them
(for example `<plugin>:security_threat-hunter`).
Without them, a general-purpose agent given the same brief and told to read this skill will do.

## Briefing with a prompt

This plugin ships a starting brief for each: the prompts `hunt`, `posture` and `verify`.

Where the harness expands prompt URIs for subagents (the `kb-agents` plugin does), make the
prompt's URI the **first line** of the agent's prompt or message, and put the values on the lines
after it:

```text
prompt://security/hunt.md
provider: aws
profile: audit-ro   expected account: 111122223333   account tag: PRD
regions: all enabled
window: 2026-01-01T00:00Z to 2026-03-31T00:00Z
run folder: /path/to/run
lanes: evasion, detections, access
preflight: trail is multi-region since 2025; GuardDuty off in ap-south-1
known good: CI role ci-deploy from 198.51.100.0/24
```

The address depends on how the plugin is served (a gateway may prefix it, a library may be named
differently): use it as the server's prompt listing spells it. Placeholders in the prompt stay as
written, so every value goes in your lines.

**Paid reads are denied unless the brief lists them.** Name each one allowed (the credential
report, Logs Insights up to a cap, Athena up to a cap); "not listed" means "not allowed", Cost
Explorer included.

**Event history belongs to the hunter.** Its rate limit is per account and region and shared by
every agent on the account. Posture auditors judge "changed recently" from resource creation and
modification dates and hand anything that needs the event record to the hunter as a lead.

**Each agent keeps its own files.** Helpers and temp files go under `<run folder>/scripts/<tag>/`
and raw output under `evidence/<tag>/`, where `<tag>` is the account tag plus the agent's role or
lane. Two agents writing `sweep.sh` to a shared path overwrite each other's work.

A brief inherits the skill's rules **and its exceptions**: reading the trail's own log files is
allowed (the provider page says so), and so is anything scope explicitly allows. If scope narrows
an exception (no log-file reads, no billed queries), the brief says so; if it widens one (Athena up
to a cap), the brief says that too. Agents can't ask; they follow the brief.

This is a convenience, not a rule. You may instead read the prompt yourself and write a brief of
your own, for example when a lane needs an unusual focus, or when the harness doesn't expand
prompt URIs. Whatever you send, the agent doesn't see your conversation: the brief is all it has.

## Order

1. Lead: scope, then preflight. Don't fan out before the preflight is written to the run folder:
   every agent needs it.
2. Hunters, in parallel, at the agreed tier. Start `evasion` and `detections` first if you
   stagger them: what they find redirects the others. A hunter with several lanes works them in
   that order.
3. Posture auditors, in parallel, at the agreed tier. They can run beside the hunters. If a
   scanner is installed, run it once (lead, or one auditor) and point the others at its parsed
   output.
4. Lead: read `findings.jsonl` as reports arrive, correlate, send follow-up questions to the
   agent that owns a lead rather than starting a fresh agent. A pattern found in one account (a
   role trusting every repository of a CI provider, a reused key, an unknown source address) goes
   to every account's hunter.
5. Verifier: every lead, and every gap of medium or above.
6. Lead: report.

## Limits

| Limit | Why |
|---|---|
| One owner per lane or domain per account | Two agents on the same API in the same region hit rate limits and duplicate findings |
| Two hunters on one account share its event-history rate limit | The limit is per account and region: keep each to one request a second per region, or give the broad sweeps to one of them. Agents on different accounts don't contend |
| Don't parallelise log lookups within a region | Event-history lookups are rate limited per region |
| Give each agent one account | A brief that says "all accounts" gets uneven coverage |
| The human answers "is this actor known?" | Agents can't; route the question through the lead |

## When an agent reports something urgent

Confirm it yourself with one command, then tell the human at once, with the evidence and the
containment options and their trade-offs. Keep the other lanes running unless told to stop.
