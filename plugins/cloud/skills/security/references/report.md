# The report

Written for the account's owner and whoever must act on it. Built from the run folder, not from
memory, and **without running any command against an account or platform**: the report writer
reads files only. One file, `report.md`, in this order.

Read the ledger merged: lines for one id merge in time order, later fields override
([evidence.md](evidence.md)). [`scripts/merge-ledger.sh`](../scripts/merge-ledger.sh) does it and
counts what is still open.

| # | Section | Holds |
|---|---|---|
| 1 | Summary | The verdict per account ([method.md](method.md)), in one sentence each. The three to five things to do first. Counts by severity. One paragraph a non-specialist can read |
| 2 | Urgent items | Anything raised during the run, what was said to whom and when. Omit if none |
| 3 | Scope and method | Accounts, regions, window asked for, sources read, the auditing identity and source address, tools and versions, dates of the run. That it was read-only and assume-breach |
| 4 | Coverage | The table below. Comes **before** the findings so nobody reads "nothing found" without it |
| 5 | Signs of compromise | Verified and suspicious leads, most severe first, then one timeline per actor |
| 6 | Unexplained | Leads nobody could explain or rule out, each with the question that would settle it and who could answer |
| 7 | Posture findings | Gaps by domain, most severe first |
| 8 | Recommendations | Ordered: contain, then close the way in, then harden, then improve detection. Each names its findings |
| 9 | Indicators | Source addresses, user agents, key ids (masked), principal and resource names an attacker created, domains, image names |
| 10 | Appendix | Explained notes, dropped findings and why, exceptions with their reason (for example buckets left unversioned by [bucket-protection.md](bucket-protection.md)), the command log's location and checksum file |

## Coverage table

One row per account and domain; regions in the cell when they differ.

| Account | Domain | State | Window covered | Why not complete |
|---|---|---|---|---|
| 111122223333 | logging | done | 90 days | |
| 111122223333 | data | partial | configuration only | no object-level logging, so object reads and writes are invisible |
| 111122223333 | organisation | denied | | audited from a member account |

## One pattern, many accounts

When the same gap or lead appears in several accounts (one CI role trusting every repository,
GuardDuty off everywhere, no security contact anywhere), write **one** finding with an
affected-accounts list, not one per account. Keep the ledger ids it merges in its evidence line.
Severity is the worst of the accounts; say where it differs.

## A finding

| Field | Content |
|---|---|
| Id and title | The title states the fact: "Access key created for `ci-deploy` by `jane` from a new address", not "IAM issue" |
| Severity and confidence | From [severity.md](severity.md), separately |
| What we saw | The facts, with time (UTC), actor, source and resource |
| Evidence | The files in `evidence/`, and the event or finding ids |
| Why it matters | What an attacker gains, or gained |
| What we could not determine | And what would settle it |
| Recommendation | What to do, and the trade-off for containment (it may alert the intruder or destroy evidence; preserve first) |

## Wording

- "No evidence of X was found in Y for the window Z", never "there is no X".
- Say "unknown" when it is.
- Past activity in the past tense with times. Configuration in the present tense with the date read.
- No secret values. Masked key ids unless the owner asked otherwise.
- A recommendation is something the owner does. The audit changed nothing; say so once. That
  statement covers the audit's own actions only.
- If the owner fixes something while the audit runs, keep the finding as it was found and add a
  line: "Remediated <date> by the owner; verified by <command>" (or "reported, not verified").
  Don't drop it or rewrite it as if it had never been there.
