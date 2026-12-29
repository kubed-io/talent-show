# Method

For an audit with a report. A single question needs only [the lanes](#hunt-lanes) and
[working a lead](#working-a-lead).

## Scope, before any command

Agree these with the person and write them at the top of `scope.md` in the run folder. Propose the default
and ask only about what you cannot know.

| Item | Default, and why it matters |
|---|---|
| Accounts, by id, and the profile or role for each | None. Without the id nobody can notice the wrong account |
| Regions | All enabled. An attacker picks the one nobody watches |
| Window | 90 days. Further back where a log allows and a lead points there |
| What manages the account: a platform, IaC, a vendor, CI roles | Their resources and sessions are the baseline, not anomalies |
| Known-good addresses: office, VPN, CI, identity provider | They tell strange from normal in one glance |
| Reads that cost money or generate something | Denied unless listed here, each with its cap |
| Reads of data: objects, rows, messages | Denied, except the trail's own log files |
| Who hears urgent news, and how | The person in the chat |
| Does the owner know the audit is running? | It looks like reconnaissance and may raise alarms. Record the identity and address you audit from |
| Where the report goes | `report.md`. If you may not post there, leave a draft |
| Budget | The tiers in [orchestration.md](orchestration.md#budget) |

## The order, and why

1. **Identity and regions.** Wrong here, wrong everywhere.
2. **What can the logs show?** For each source: since when, which regions, which kinds of event, and was it
   ever switched off or narrowed? That is a finding of its own, and it sets what "nothing found" is worth.
3. **What do the detectors already say?** The cheapest strong evidence. Read archived and suppressed findings
   too: hiding them is an attacker's move.
4. **The hunt**, lane by lane.
5. **Posture**, domain by domain. It explains how it could happen, and what to fix.

The lead does 1 to 3, the preflight. The rest can be shared out.

## Hunt lanes

A lane is a goal, not a list of services: follow a lead into any service.

| Lane | The attacker wants to | Ask |
|---|---|---|
| evasion | hide | Was logging or detection stopped, narrowed, filtered or deleted? |
| detections | (what was caught) | What do the detectors hold, archived findings included? |
| access | get in, stay in, gain rights | Which credentials and trusts were created, changed, or used from somewhere new? |
| workloads | run code, move sideways | What compute was created or changed, and by whom? |
| data | take or destroy | What was shared, exposed, copied, encrypted or deleted? |
| abuse | spend the owner's money | What runs or is called that the owner doesn't use? |

Work them in this order. Evasion comes first because it says how far to trust the others.

## Working a lead

1. **Anchor on the actor**, not the event: the principal, then the credential, then the address and the tool.
2. Pull all it did in the window, and all that was done **to** it: who created it, who changed its rights.
3. One step back: how did its credential come to exist, or leak?
4. One step forward: what did it make or open that works without it? A user, a key, a role's trust, a function, a
   schedule. Closing the first door leaves that one open.
5. Try to explain it innocently: a named person, a pipeline, a platform. Explained with evidence, it is a note. If
   only the person can tell, ask them.
6. Stop when the next query would not change the verdict, and write why.

## Correlate

Join the leads of all lanes on principal, key, address, tool and time. The report gets one timeline per actor, and each step in
it says when, with which credential, from where, and whether it worked.
The same actor in two lanes, joined by nobody, is what an audit misses most easily.

## Verdicts

One for each account, for the window read:

| Verdict | Means |
|---|---|
| Compromise confirmed | Malicious activity, verified |
| Suspicious | Activity that fits an attack, unexplained and not ruled out |
| No evidence found | The sources read show nothing. The coverage table says what that leaves out |
| Inconclusive | Too little could be read to say |

## Where next

| You want to | Go to |
|---|---|
| Start on AWS | [preflight](../aws/references/preflight.md) |
| Write down what you find | [evidence.md](evidence.md) |
| Hand out lanes and domains | [orchestration.md](orchestration.md) |
| Rate a finding, or check somebody else's | [severity.md](severity.md) |
