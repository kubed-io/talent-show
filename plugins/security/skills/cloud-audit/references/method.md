# Method

## Scope, before any command

Agree these with the human and write them at the top of the run folder's `scope.md`.

| Item | Why |
|---|---|
| Accounts, by id, and how you reach each (profile, role) | So a wrong-account run is caught by the identity check |
| Regions: all enabled, unless told otherwise | A narrowed list is a coverage gap to report |
| Window: default the last 90 days for the hunt | Matches the shortest common log retention. Go back further where a trail allows and a lead points there |
| What manages the account: a platform, IaC, a vendor, CI roles | Their resources and sessions are the baseline, not anomalies |
| Known-good sources: office and VPN ranges, CI runners, identity provider | To separate strange from normal quickly |
| Off limits | Named resources, reads that cost money (log queries, cost APIs such as Cost Explorer, which bills per request), read-shaped calls that generate something (a credential report), reads that touch data. Paid and generating reads are **denied unless listed**: write down each one allowed, with any cap |
| Who to tell, and how, when something urgent turns up | Decided before it happens |
| Has the owner been told the audit is running? | The sweep looks like reconnaissance and may raise alerts. Record the auditing identity and source address so responders can tell auditor from intruder. Tell them before the hunt starts; preflight is quiet enough to run first |
| Where the report goes, and in what form | So it reaches the people who act on it. A shared channel may not take posts from an agent: plan a draft the human sends |
| Budget | How many agents and how much model time. [orchestration.md](orchestration.md) has the tiers |

## The order, and why

1. **Identity.** Wrong account or a missing region invalidates the rest.
2. **Can the logs be trusted?** Logging off, narrowed or deleted makes silence meaningless, and
   is a top finding by itself.
3. **What do the detectors already say?** The cheapest strong evidence. Include archived and
   suppressed findings: hiding them is an attacker's move.
4. **Who can get in?** Every way to hold access: users, keys, passwords, role trust, identity
   providers. Persistence lives here.
5. **What changed in the window?** Write events, by attacker goal.
6. **What is exposed or leaving?** Public and cross-account resources, shared snapshots, egress.
7. **What is running that shouldn't be?** Unused regions, large compute, mail, model calls, spend.
8. **Posture gaps.** They explain how it could happen and what to fix.

Steps 1 to 3 are the preflight and the lead does them. Steps 4 to 7 are the hunt lanes. Step 8 is
the posture domains.

## Hunt lanes

| Lane | Attacker goal | Question |
|---|---|---|
| access | get in, stay in, gain rights | Which credentials and trusts were created, changed or used strangely? |
| evasion | hide | Was logging or detection stopped, narrowed, filtered or deleted? |
| detections | (whatever was caught) | What do the detectors hold, including what was archived? |
| workloads | run code, move sideways | What compute was created or changed, and by whom? |
| data | take or destroy | What was shared, exposed, copied, encrypted or deleted? |
| abuse | spend the owner's money | What is running or being called that the owner doesn't use? |

A lane is a goal, not a service list. A hunter follows a lead into any service.

## Working a lead

1. **Anchor on the actor**, not the event: the principal, then the credential it used, then the
   source address and user agent.
2. Pull everything that actor did in the window, and everything done **to** it (who created it,
   who changed its rights).
3. Go one step back: how did the actor's credential come to exist or leak?
4. Go one step forward: what did the actor create that can act alone (users, keys, roles,
   functions, schedules, instances)?
5. Try to explain it innocently: a named human, a pipeline, a platform. Ask the human if they
   could know. Explained with evidence, it becomes a note. Not explained, it stays a lead.
6. Stop a thread when the next query would add nothing to the verdict, and write why.

## Correlate

Join the lanes' leads on principal, access key, source address, user agent and time. One actor's
events in time order is a timeline; the report gets one per actor. An item in two lanes that
nobody joined is the commonest miss.

## Verdicts

For the account, per window read:

| Verdict | Means |
|---|---|
| Compromise confirmed | Verified malicious activity |
| Suspicious | Unexplained activity that fits an attack and has not been ruled out |
| No evidence found | The sources read, for the window read, show nothing. The coverage table says what that leaves out |
| Inconclusive | Coverage too thin to say: logs missing, access denied, window not covered |

Never write "the account is clean".
