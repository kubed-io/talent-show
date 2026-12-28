# The report

For the account's owner and whoever must act. Written from the run folder, **without a single call to the
account**: what is not in the files is not in the report. Merge the ledger first
([how](evidence.md#the-lines)).

| # | Section | Holds |
|---|---|---|
| 1 | Summary | The [verdict](method.md#verdicts) for each account in one sentence, the three to five things to do first, counts by severity. A non-specialist can read it |
| 2 | Urgent | What was raised during the run, to whom, when. Leave it out if nothing was |
| 3 | Scope and method | Accounts, regions, window, sources, the auditing identity and address, dates. That it only read |
| 4 | Coverage | The table below, **before** the findings, so that nobody reads "nothing found" without it |
| 5 | Signs of compromise | The leads, worst first, then one timeline per actor |
| 6 | Unexplained | Each with the question that would settle it, and who can answer |
| 7 | Posture | The gaps by domain, worst first |
| 8 | Recommendations | Contain, close the way in, harden, detect better. Each names its findings |
| 9 | Indicators | Addresses, tools, masked key ids, names the attacker made |
| 10 | Appendix | Notes, dropped findings and why, exceptions with their reason, where the command log is |

## Coverage

| Account | Domain | State | Window | Why not complete |
|---|---|---|---|---|
| 111122223333 | logging | done | 90 days | |
| 111122223333 | data | partial | settings only | object reads are not logged |
| 111122223333 | organisation | denied | | audited from a member account |

## A finding

Id, and a title that states the fact: "Key made for `ci-deploy` by `jane` from a new address", not "IAM issue". Then
severity; verified or inferred; what we saw, with time, actor and source; the evidence files and event ids; what an
attacker gains; what we could not tell and what would settle it; what to do.

- One pattern in many accounts is **one** finding with a list of accounts, at the worst one's severity.
- Containment has a price: it can warn the intruder or destroy evidence. Say so, and say what to save first.
- Closing the stolen credential does not close what it opened. List both.
- If the owner fixed something during the audit, keep the finding and add when, and whether you checked.

## Wording

"No evidence of X was found in Y between A and B", never "there is no X". Say "unknown" when it is. What happened is
in the past tense with times; what is set is in the present tense with the day it was read. No secrets.

## Where next

| You want to | Go to |
|---|---|
| Have it written from a finished run | [report](cloud:report), the prompt |
| Verify what is still open first | [severity.md](severity.md#verification) |
