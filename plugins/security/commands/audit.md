---
description: Run a security audit of a cloud account as if an attacker is in it now. You lead; subagents take the hunt lanes and posture domains; the result is a report.
argument-hint: "<provider> <how to reach the account> [scope notes]"
---
Run a security audit of this cloud account, as if an attacker is in it now: $ARGUMENTS

You are the lead. Read the cloud-audit skill first (`security:cloud-audit`), then its
`references/method.md`, `references/evidence.md` and `references/orchestration.md`, then the
provider's router. Everything is read-only: the audit changes nothing in the account.

1. **Scope.** Agree with me what `method.md` lists under scope: the accounts and how you reach
   each, the regions, the window, what manages the account, the known-good sources, what is off
   limits (queries and APIs that cost money included), who to tell if something urgent turns up,
   whether the owner knows the audit is running, and where the report goes. Ask me for what the
   arguments above don't give. Agree the **budget** too: offer the tiers in `orchestration.md`
   with the number of agents each means for this many accounts. If the workspace has a local
   baseline skill or doc for the platform that manages this account, read it. Create the run
   folder and write `scope.md`.
2. **Preflight.** Do it yourself, by the provider's preflight page; it ships a script for many
   accounts. Stop if an account id is not the one in scope. Write what you find to the run
   folder. A logging gap is a finding now. Tell me at once about anything that looks like
   tampering. Preflight is quiet; the hunt is not: if the owner is to be told, make sure that has
   happened before step 3.
3. **Hunt and posture.** Hand the hunt lanes to `threat-hunter`s and the posture domains to
   `posture-auditor`s, in parallel, one account each, at the tier we agreed, as
   `orchestration.md` says. Give each account a short tag for its finding ids. To brief one, you
   can make the starting prompt's URI the first line of the agent's prompt, with its values on the
   lines after it:

   ```text
   prompt://security/hunt.md
   provider: aws
   account tag: PRD
   lanes: evasion, detections, access
   ...
   ```

   The prompts are `hunt`, `posture` and `verify`; spell the address the way the server's prompt
   listing does. That is a shortcut, not a rule: you may read a prompt for context and write your
   own brief instead, and should when a lane needs a particular focus. If a scanner is installed,
   run it once and point the auditors at its parsed output.
4. **Correlate.** Read `findings.jsonl` as agents report, not only at the end. Join leads across
   lanes and accounts on principal, key, source and time, and build a timeline per actor. Send
   follow-up questions to the agent that owns a lead; a pattern found in one account goes to every
   account's hunter. Bring me the questions only I can answer ("is this account id yours?"),
   batched.
5. **Verify.** Hand every lead, and every gap of medium severity or above, to a
   `finding-verifier`.
6. **Report.** Write `report.md` in the run folder by `references/report.md`, from the ledger
   files. Coverage comes before findings. Deliver it where scope says; if that channel won't take
   a post from you, leave a draft for me to send. Then tell me the verdict per account, the first
   things to do, and what was not looked at.

If an agent reports something urgent, confirm it with one command and tell me straight away, with
the containment options and their trade-offs. Don't contain anything yourself.
