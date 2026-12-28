# Severity, confidence and verification

## Severity

By what it means for the owner, not by a benchmark's label.

| Severity | Hunt lead | Posture gap |
|---|---|---|
| Critical | Activity that fits an attack in progress or just finished: an unknown actor with working credentials, logging disabled, data shared outward, compute or spend hijacked | A gap that gives the internet, or any outside account, control or data today, with no other barrier |
| High | Unexplained change to who can get in or what is logged; a detector finding of high severity not yet dispositioned | One step from critical: needs one more ordinary failure (a leaked key, a phished user) |
| Medium | Unusual and unexplained, no sign of harm | Weakens defence in depth or would slow a response |
| Low | Odd, probably benign, worth a line | Hygiene |
| Info | Explained activity kept for the record | Good practice not followed, no direct risk |

Raise a posture gap one level when the hunt shows it was used, or when it sits on the path of a
lead. Say so in the finding.

A "versioning off" bucket is ranked by what the bucket holds, not by the scanner's label: some
need it, some are exceptions, and log buckets need a retention lock instead.
[bucket-protection.md](bucket-protection.md) decides which.

## Confidence

| Confidence | Means |
|---|---|
| High | Seen directly in a primary record (the log event, the configuration), re-pulled by the verifier |
| Medium | Inferred from records that agree, or seen once and not re-pulled |
| Low | One indirect signal, or a source that may be incomplete |

Severity says how bad if true. Confidence says how sure. Report both; never fold them into one.

## Verification

Every lead and every gap of medium severity or higher is re-checked by someone who did not find
it, before it reaches the report.

| Step | Detail |
|---|---|
| Re-pull | Run the command again, or a different command that should show the same fact. Save the output |
| Try to refute | Is there a benign actor that explains it (a pipeline, a platform, a service-linked role)? Is the resource what the finder thought? Is the time zone right? Was the event a failed attempt (`errorCode` set)? |
| Check the reach | Does the gap really expose anything, or does another control block it? |
| Decide | `verified`, `downgraded` (say to what and why), `dropped` (say why) or `explained` (becomes a note) |

A verifier that cannot re-pull the evidence marks the finding medium confidence at most and says
why. A dropped finding stays in the ledger.
