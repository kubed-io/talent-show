# Evidence

For an audit with a run folder. For a question answered in the chat, only [secrets](#secrets) and
[coverage](#coverage) apply.

## The run folder

One folder per audit, outside any git repository. Every agent writes here and nowhere else.

| File | Holds | Written by |
|---|---|---|
| `scope.md` | What was agreed, and the identity the audit uses | lead |
| `commands.jsonl` | One line per command | everyone, append only |
| `findings.jsonl` | One line per lead, gap or note | everyone, append only |
| `coverage.jsonl` | One line per account, region and domain | everyone, append only |
| `evidence/<tag>/` | Raw output, as it was returned. `<tag>` is the account's tag and your lane or domain, so two agents never overwrite each other | its owner |
| `report.md` | The report | lead |

The provider's helper writes `commands.jsonl` for you and redacts what it saves:
[lib.sh for AWS](../aws/SKILL.md#scripts).

## The lines

```json
{"id":"PRD-ACC-3","t":"2026-01-01T12:00:00Z","agent":"threat-hunter/access","kind":"lead","title":"Key created for ci-deploy by another user","severity":"high","confidence":"high","status":"open","account":"111122223333","region":"us-east-1","actor":"arn:…","when":"2025-12-20T02:40:27Z","evidence":["evidence/PRD-access/createkey.json"],"why":"…","next":"Ask: did jane make this key?"}
```

| Field | Values |
|---|---|
| `id` | `<account tag>-<lane or domain>-<n>`, the tag from the brief |
| `kind` | `lead` (from a hunt), `gap` (from posture), `note` (explained, kept for the record) |
| `status` | `open`, then `verified`, `downgraded`, `dropped` or `explained` |
| `confidence` | `high` when you saw it in the record itself, `medium` when you inferred it, `low` from one indirect sign. [severity.md](severity.md#confidence) |
| `when` | When it happened; for a gap, when it was made or last changed, or `null` |

```json
{"account":"111122223333","region":"eu-west-1","domain":"network","state":"partial","why":"no flow logs; configuration only"}
```

`domain` is the domain or the lane. `state` is `done`, `partial`, `blind` (the source does not exist), `denied` or
`not-done`. Write the line when you start and another when you stop.

Never change a line, yours or another's. To update a finding, append a line with the same `id`, a later `t` and only
the fields that change: a verifier adds `status`, `confidence` and `verify`, which says what decided it. Later
fields win. [merge-ledger.sh](../scripts/merge-ledger.sh), given the run folder, merges both files and counts what is still
open; the last line of an id is not the whole finding. A line that starts with `CHECK` names what it lost: put that right before you write the report.

## Secrets

You will find them: in user data, environment variables, task definitions, templates. Record the resource, the field's
name and the kind of secret, never the value. If a command printed one, say so to the lead, and redact the file.

**A session token is a secret, and event history is full of them**: the response of `AssumeRole`, `GetSessionToken`
and `GetFederationToken` holds one. Select fields; don't print whole events. A key's **id** is not a secret; mask it to
its last four characters in a report. An attacker's address goes in whole.

Which calls return secrets is on the provider's page: [AWS](cloud:aws/references/read-calls.md).

## Coverage

It is a result, like the findings.

| Trap | Do |
|---|---|
| A service that is off looks like one with no findings | Check that it is on before you read it |
| An expired login looks like "nothing there" | After two failures in a row, check your identity, and stop if that fails |
| Access denied | Record `denied` and go on. Don't look for a stronger role |
| "Not configured" and "could not read" are both errors | Read the error's code. The first is an answer; the second is not |
| A loop with `2>/dev/null \|\| echo none` | It writes "none" for a denial. Keep the error |
| A cut or sampled list | Record the total, or say what was sampled |
| The log is younger than the window | Record its first event. The claim starts there |

Times are UTC. When the run ends, write a checksum of every file in `evidence/` to `SHA256SUMS`: it shows later that nothing was changed.

## Where next

| You want to | Go to |
|---|---|
| Rate what you found | [severity.md](severity.md) |
| Turn the files into a report | [report.md](report.md); the prompt is [report](cloud:report) |
