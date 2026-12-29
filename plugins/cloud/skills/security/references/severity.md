# Severity, confidence, verification

## Severity

By what it means for the owner, not by a benchmark's label.

| Severity | A lead | A gap |
|---|---|---|
| Critical | An attack going on or just over: a stranger with working credentials, logging switched off, data shared outward, compute hijacked | The internet or an outside account has control or data today, with nothing else in the way |
| High | A change nobody can explain to who gets in or what is logged; a high detector finding nobody dealt with | One ordinary failure away from critical, such as a leaked key |
| Medium | Unusual and unexplained, no sign of harm | Weakens a second line of defence, or would slow the response |
| Low | Odd, probably benign | Hygiene |

Raise a gap one level when the hunt shows it was used, or when it lies on the path of a lead, and say so.
A bucket without versioning is rated by what it holds: [bucket-protection.md](bucket-protection.md).

## Confidence

Severity says how bad it is if true; confidence says how sure you are. Report both, never folded into one.

| Confidence | Means | Say |
|---|---|---|
| High | You read it in the primary record: the event, the setting | verified |
| Medium | You inferred it from records that agree, or could not pull it again | inferred, and from what |
| Low | One indirect sign, or a source with holes | inferred, and what would settle it |

## Verification

Every lead, and every gap of medium or above, is checked by someone who did not find it. Try to prove it wrong:

| Step | Ask |
|---|---|
| Pull it again | With another command that should show the same fact |
| Read the record, not the summary | Is the time UTC? Is an error code set, so that it was only an attempt? Is the actor who the finder says? |
| Look for the innocent reason | A pipeline, the platform, a service's own role, this audit |
| Check the reach | Does the gap expose anything, or does another control block it? |
| Decide | `verified`; `downgraded` or `dropped`, with the reason; `explained`, which makes it a note |

What you cannot pull again gets medium confidence at most. A dropped finding stays in the ledger.

## Where next

| You want to | Go to |
|---|---|
| Write the outcome down | [the lines](evidence.md#the-lines) |
| Hand the checking to a fresh pair of eyes | [verify](cloud:verify), the brief for a [finding-verifier](cloud:finding-verifier) |
| Put it in the report | [report.md](report.md) |
