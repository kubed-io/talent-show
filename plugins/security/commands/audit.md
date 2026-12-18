---
description: Run a security audit of a cloud account as if an attacker is in it now. You lead; subagents take the hunt lanes and posture domains; the result is a report.
argument-hint: "<provider> <how to reach the account> [scope notes]"
---
Run a security audit of this cloud account, as if an attacker is in it now: $ARGUMENTS

You are the lead. Read the cloud-audit skill first (`security:cloud-audit`, or
`skill://security/cloud-audit/SKILL.md`), then its `references/method.md`,
`references/evidence.md` and `references/orchestration.md`, then the provider's router. Everything
is read-only: the audit changes nothing in the account.

1. **Scope.** Agree with me what `method.md` lists under scope: the accounts and how you reach
   each, the regions, the window, what manages the account, the known-good sources, what is off
   limits (queries that cost money included), who to tell if something urgent turns up, and
   whether the owner knows the audit is running. Ask me for what the arguments above don't give.
   If the workspace has a local baseline skill or doc for the platform that manages this account,
   read it. Create the run folder and write `scope.md`.
2. **Preflight.** Do it yourself, by the provider's preflight page. Stop if the account id is not
   the one in scope. Write what you find to the run folder. A logging gap is a finding now. Tell
   me at once about anything that looks like tampering.
3. **Hunt and posture.** Hand each hunt lane to a `threat-hunter` and each posture domain to a
   `posture-auditor`, in parallel, one account each, as `orchestration.md` says. To brief one,
   you can make the starting prompt's URI the first line of the agent's prompt, with that lane's
   values on the lines after it:

   ```text
   prompt://security/hunt.md
   provider: aws
   lane: access
   ...
   ```

   The prompts are `hunt`, `posture` and `verify`; spell the address the way the server's prompt
   listing does. That is a shortcut, not a rule: you may read a prompt for context and write your
   own brief instead, and should when a lane needs a particular focus. If a scanner is installed,
   run it once and point the auditors at its parsed output.
4. **Correlate.** Read `findings.jsonl`. Join leads across lanes on principal, key, source and
   time, and build a timeline per actor. Send follow-up questions to the agent that owns a lead.
   Bring me the questions only I can answer ("is this account id yours?").
5. **Verify.** Hand every lead, and every gap of medium severity or above, to a
   `finding-verifier`.
6. **Report.** Write `report.md` in the run folder by `references/report.md`, from the ledger
   files. Coverage comes before findings. Then tell me the verdict per account, the first things
   to do, and what was not looked at.

If an agent reports something urgent, confirm it with one command and tell me straight away, with
the containment options and their trade-offs. Don't contain anything yourself.
