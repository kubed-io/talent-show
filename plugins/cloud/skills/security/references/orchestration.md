# Sharing an audit among agents

The lead is the chat the person is in. It agrees the scope, does the preflight, hands out the work, joins the leads
and writes the report. For one account and a small question, do it yourself: agents cost more than they save.

| Agent | Takes | Its brief |
|---|---|---|
| [threat-hunter](cloud:threat-hunter) | hunt lanes of one account | [hunt](cloud:hunt) |
| [posture-auditor](cloud:posture-auditor) | posture domains of one account | [posture](cloud:posture) |
| [finding-verifier](cloud:finding-verifier) | findings to refute | [verify](cloud:verify) |

A server may offer them under a longer name, such as `<plugin>:cloud_threat-hunter`: use the name your list of agents
shows. Without them, give a general agent the same brief and tell it to read `cloud:security`.

## Budget

Agree a tier with the person, and say how many agents it means.

| Tier | Per account | When |
|---|---|---|
| Small | 1 hunter for all lanes; 2 auditors (identity, organisation, data; and logging, network, compute, service abuse) | A first pass, or more than two accounts |
| Medium | 3 hunters (evasion with detections; access; workloads, data and abuse); 2 or 3 auditors | Production, management and busy accounts |
| Full | One agent per lane and per domain, 13 in all | An incident, or the one account that matters most |

One auditor with all seven domains read one or two of the pages and did the rest from memory (**tested**, the first
audit, 2026). Hence two, even in the small tier.

Run one account first and look at what it used before you start the others. A mid-size model does for posture and
for quiet accounts; keep the strongest for hunting in busy ones and for checking high and critical findings.

## The brief

An agent does not see your conversation: the brief is all it has. Give it every line that applies.

```text
provider: aws
profile: audit-ro   expected account: 111122223333   account tag: PRD
regions: all enabled
window: 2026-01-01T00:00Z to 2026-03-31T00:00Z
run folder: /path/to/run
lanes: evasion, detections, access
preflight: one multi-region trail since 2025; GuardDuty off in ap-south-1
known good: CI role ci-deploy from 198.51.100.0/24
paid reads: none
```

The prompts `hunt`, `posture` and `verify` hold the standing part. Where your harness turns a prompt's address into its
text for a subagent, put the address on the brief's first line, spelled as the server's own list of prompts spells it:
a gateway may put something in front. Otherwise read the prompt and paste it, or write your own.

## Order

1. Scope, then preflight. Nobody starts before its result is in the run folder: every brief quotes it.
2. Hunters, evasion and detections first if you stagger them, since they redirect the rest. Auditors beside them.
3. Read `findings.jsonl` while they work, not at the end. Send a follow-up to the agent that owns the lead. A pattern
   in one account goes to the hunters of all.
4. Take the questions only the person can answer to them, in one batch: "is this account id yours?"
5. Verify every lead, and every gap of medium or above. Then [report](report.md).

## Limits

| Limit | Because |
|---|---|
| One account per agent, one owner per lane or domain | Two agents on one job double the findings and leave holes |
| Only hunters read the event history | Its rate limit is per account and region, and they share it. Auditors use creation and change dates |
| Paid and generating reads only if the brief names them | An agent cannot ask |

## Something urgent

Confirm it with one command of your own. Then tell the person at once: the evidence, how to contain it, and what
containing it costs. The other lanes go on unless they say stop.

## Where next

| You want to | Go to |
|---|---|
| Fix the scope the briefs repeat | [method.md](method.md#scope-before-any-command) |
| Know what the agents write, and where | [evidence.md](evidence.md) |
| Do the preflight on AWS | [preflight](../aws/references/preflight.md) |
