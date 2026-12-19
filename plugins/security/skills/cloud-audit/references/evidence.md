# Evidence

## The run folder

One folder per audit, outside any git repository unless the human says otherwise. Every agent on
the audit writes here and nowhere else.

| File | Holds | Written by |
|---|---|---|
| `scope.md` | What was agreed in phase 0, and the auditing identity | lead |
| `commands.jsonl` | One line per command run | everyone, append only |
| `findings.jsonl` | One line per lead, gap or note | everyone, append only |
| `coverage.jsonl` | One line per account, region and domain | everyone, append only |
| `evidence/` | Raw outputs, named `<finding or step>-<short name>.json` | everyone |
| `report.md` | The report | lead |

Append with `>>`, one line per command (the provider's `lib.sh` `run` helper writes it for you;
a single summary line for a whole session is not a log). Never rewrite another agent's lines; to change a finding, append a new line with
the same `id` and a later time.

**Lines for one id merge in time order; later fields override.** A verifier appends only `id`,
`status`, `confidence` and `verify`; the finder's title, account and evidence stay from the
earlier line. Read the ledger merged, never by taking the last line alone:

```bash
jq -s 'map(select(.id)) | sort_by(.t // "") | group_by(.id) | map(reduce .[] as $l ({}; . + $l))' findings.jsonl
```

[`scripts/merge-ledger.sh`](../scripts/merge-ledger.sh) writes the merged findings and coverage
and prints counts.

```json
{"t":"2026-01-01T12:00:00Z","agent":"threat-hunter/access","account":"111122223333","region":"us-east-1","cmd":"aws iam list-users","exit":0,"showed":"4 users, 1 created in window","finding":"ACC-003"}
```

```json
{"id":"ACC-003","t":"...","agent":"threat-hunter/access","kind":"lead","title":"Access key created for user x by a different principal","severity":"high","confidence":"medium","status":"open","account":"111122223333","region":"global","actor":"arn:...","when":"...","evidence":["evidence/ACC-003-createaccesskey.json"],"why":"...","next":"..."}
```

`kind` is `lead` (hunt), `gap` (posture) or `note` (explained, kept for the record). `status` is
`open`, `verified`, `downgraded`, `dropped` or `explained`. Ids are `<account tag>-<lane or domain
prefix>-<n>` (`PRD-ACC-003`), the tag from the brief, so agents on different accounts sharing one
ledger never collide. A verifier's appended line adds a `verify` field saying what decided the
outcome. `when` is the time of the activity for a lead; for a gap, when it was created or last
changed if the record shows it, else `null`.

`agent` is `<role>/<lane or domain>`, or `<role>/all` for an agent that owns them all:
`threat-hunter/access`, `posture-auditor/all`, `lead/preflight`.

```json
{"account":"111122223333","region":"eu-west-1","domain":"network","state":"partial","why":"flow logs not enabled; configuration read only"}
```

`domain` is the posture domain, or for a hunter the lane name. `state` is `done`, `partial`, `blind` (the source doesn't exist), `denied` or `not-done`. Add `page` with the skill page the agent followed. Coverage has no id: lines for one account, region and domain merge the same way, so write one when you start and another when you stop.

## Read-only

| Do | Don't |
|---|---|
| Calls that list, describe, get, look up, search or select | Anything that creates, updates, puts, deletes, attaches, starts, stops, runs or invokes |
| Check a call you don't know against its docs before running it | Assume a verb is safe from its name |
| Hold read-only rights in the **role** you use | Rely on this page as the only guard |

Three kinds of read need care. The provider page lists the actual calls.

| Kind | Rule |
|---|---|
| Read-shaped calls that write or cost (start a log query, generate a report, cost APIs) | Use only if scope allows; log them; record bytes scanned or the charge unit |
| Reads that return secret values | Never call the ones whose purpose is the secret. For calls that return secrets among other fields, select the fields you need so the value never reaches your output |
| Reads of data itself (objects, rows, messages) | Out of scope unless the human names the object |

## Secrets

You will find them: in user data, function environment variables, task definitions, templates,
parameters. Record the resource, the field name and the kind of secret ("AWS access key in Lambda
environment variable `X`"). Never the value, not in the ledger, the evidence folder, the report or
your reply. If a command printed one, say so to the lead; the file is redacted before the run
folder is shared.

**STS session tokens are secrets.** Event-history output for `AssumeRole`, `GetSessionToken`,
`GetFederationToken` and sign-in events carries them in `responseElements`. Redact on save, not
later: the provider's `lib.sh` `run` helper does it. Expired tokens are still redacted before the
folder is shared.

Access key ids are identifiers, not secrets, but mask them to the last four characters in the
report unless the owner wants them whole. Attacker source addresses go in whole: they are
indicators.

## Coverage

Coverage is a deliverable, the same as findings. Write a line when you start a domain in a region
and update it when you stop.

| Trap | Rule |
|---|---|
| A service that isn't enabled looks the same as one with no findings | Check that it is on before reading its findings |
| Expired credentials look like "service absent" | After two auth-shaped failures in a row, re-check your identity and stop if it fails |
| Access denied | It is a result. Record `denied` and move on; never retry with other credentials |
| Truncated lists | Let the CLI paginate, or follow the token. Record totals |
| A sample | Say what was sampled and how |
| Retention shorter than the window | The claim covers only what the source held. Record each source's earliest record |

## Time

UTC everywhere. Record the window asked for and the window each source actually covered.

## Integrity

Keep raw outputs as returned. Keep event ids and finding ids so anyone can pull the record again.
When the run ends, write a `SHA256SUMS` over `evidence/`.
