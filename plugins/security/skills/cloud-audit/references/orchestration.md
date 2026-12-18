# Splitting the audit across agents

The lead is the conversation the human is in. It scopes, runs the preflight, hands out lanes and
domains, correlates, and writes the report. It keeps the human in the loop for scope and for
anything urgent.

## Who does what

| Agent | Takes | Gets in its brief |
|---|---|---|
| `threat-hunter` | one hunt lane | provider, how to reach the account, expected account id, regions, window, run folder, the lane, what the preflight found, known-good sources |
| `posture-auditor` | one posture domain | provider, how to reach the account, expected account id, regions, run folder, the domain, any scanner output already in the run folder |
| `finding-verifier` | a batch of finding ids | run folder, the ids, how to reach the account, expected account id |

In Claude Code they are `security:threat-hunter`, `security:posture-auditor` and
`security:finding-verifier`. Served over MCP they appear under the names the server gives them.
Without them, a general-purpose agent given the same brief and told to read this skill will do.

## Briefing with a prompt

This plugin ships a starting brief for each: the prompts `hunt`, `posture` and `verify`.

Where the harness expands prompt URIs for subagents (the `kb-agents` plugin does), make the
prompt's URI the **first line** of the agent's prompt or message, and put the values on the lines
after it:

```text
prompt://security/hunt.md
provider: aws
profile: audit-ro   expected account: 111122223333
regions: all enabled
window: 2026-01-01T00:00Z to 2026-03-31T00:00Z
run folder: /path/to/run
lane: access
preflight: trail is multi-region since 2025; GuardDuty off in ap-south-1
known good: CI role ci-deploy from 198.51.100.0/24
```

The address depends on how the plugin is served (a gateway may prefix it, a library may be named
differently): use it as the server's prompt listing spells it. Placeholders in the prompt stay as
written, so every value goes in your lines.

This is a convenience, not a rule. You may instead read the prompt yourself and write a brief of
your own, for example when a lane needs an unusual focus, or when the harness doesn't expand
prompt URIs. Whatever you send, the agent doesn't see your conversation: the brief is all it has.

## Order

1. Lead: scope, then preflight. Don't fan out before the preflight is written to the run folder:
   every agent needs it.
2. Hunters, in parallel, one per lane. Start `evasion` and `detections` first if you stagger
   them: what they find redirects the others.
3. Posture auditors, in parallel, one per domain. They can run beside the hunters. If a scanner
   is installed, run it once (lead, or one auditor) and point the others at its parsed output.
4. Lead: read `findings.jsonl`, correlate, send follow-up questions to the hunter that owns a
   lead rather than starting a fresh agent.
5. Verifier: every lead, and every gap of medium or above.
6. Lead: report.

## Limits

| Limit | Why |
|---|---|
| One agent per lane or domain per account | Two agents on the same API in the same region hit rate limits and duplicate findings |
| Don't parallelise log lookups within a region | Event-history lookups are rate limited per region |
| Give each agent one account | A brief that says "all accounts" gets uneven coverage |
| The human answers "is this actor known?" | Agents can't; route the question through the lead |

## When an agent reports something urgent

Confirm it yourself with one command, then tell the human at once, with the evidence and the
containment options and their trade-offs. Keep the other lanes running unless told to stop.
