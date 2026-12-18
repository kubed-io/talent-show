# Testing the commands a project documents

An "easy" one-liner that fails is worse than no one-liner. Before anyone rewrites a page, run
every command it shows on a machine that has only what the page says it needs.

## What counts as a command

- a fenced block a reader would paste: shell, `docker`, `curl`, an install line
- a command named inline in prose (`tool --help`, `tool schema`)
- a config snippet the page says will work: load it with the real program
- an example of code: run it, or import-check it when it needs a live service
- the claim around a command ("starts on port 8000", "check `/ready`"): check the result too
- the install lines in the latest release's notes

## Where to run each kind

| Kind | Where | Why |
|---|---|---|
| `pip install …` and the installed command | a fresh virtual environment per test, installed from the index as the page says | the developer's own environment hides a missing dependency |
| `uvx …`, `npx …` | as written, with a cache directory of its own | a warm cache hides a version that was never published |
| `docker …`, `docker compose …`, `curl` against a container | a throwaway Docker-in-Docker container or pod, reached with `exec` | nothing of yours is on it |
| a command that mounts a file | the same place; write the file first, exactly as the page shows it | |
| Kubernetes manifests | `kubectl apply --dry-run=server`, never applied | |
| dev setup in CONTRIBUTING | a fresh environment against the checkout; time-box the suite | |
| client registration (`claude mcp add`, an editor's CLI) | a scratch home directory, or checked against `--help` only | it must never touch the real configuration |
| steps in a UI | not runnable: parse whatever JSON or YAML they show | |

A Docker-in-Docker pod that listens only on its socket needs no network listener:

```sh
kubectl run docs-dind --image=docker:dind --privileged --restart=Never \
  --command -- dockerd-entrypoint.sh dockerd --host=unix:///var/run/docker.sock
kubectl exec docs-dind -- docker run --rm hello-world
```

It is privileged: pin it to a node that can take it, give each tester its own, and delete it when
the round ends. A port published inside it is reachable from outside at the pod's IP.

A stdio server passes when it answers a request, not when it starts. Pipe it an `initialize` and
read one line back:

```sh
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"t","version":"0"}}}' \
  | timeout 30 <the command> | head -1
```

## Verdicts

| Verdict | Means |
|---|---|
| `PASS` | ran as written, with only the values the page told the reader to supply |
| `FAIL` | did not run as written; the ledger gives the version that does, verified by running it |
| `NEEDS-INPUT` | needs something the page never mentions; the ledger says what, and the sentence the page needs |
| `CHECKED` | not run, checked another way (flags against `--help`, names against a schema) |
| `NOT-RUN` | could not be tested, and why |

Run it as written first. Only when it fails do you look for what it needs. A fix nobody ran is a
guess, and the ledger labels it as one.

## The ledger

```markdown
# Commands: <repo>, tested <date> against <version>

## Summary
<n> commands: <n> PASS, <n> FAIL, <n> NEEDS-INPUT, <n> CHECKED, <n> NOT-RUN.
The findings that matter most, one line each.

## Results
| # | Where | Command (as documented) | Result | Evidence |
|---|---|---|---|---|

## Fixes
By number: the command that works, and the sentence the page needs before it.

## Product faults
What the program gets wrong, with the output. A right command and a wrong program is a finding
for the maintainers, not something to word around.

## How to reproduce
The setup for each environment, so a writer can re-run one test.
```

## What the first rounds found

Each of these was on a page as a working example:

- a pinned version that was never published to the index
- a YAML example that doesn't parse (`{css: button[type=submit]}` needs quotes)
- `host.docker.internal`, which doesn't resolve on Linux without `--add-host=host.docker.internal:host-gateway`
- a `curl` example whose selector no longer matches the page it fetches
- a glob in a config example that the loader rejects
- a sample response whose fields had moved one level down
- an install one-liner that starts and serves nothing, because the settings it needs are named two
  sections later

## Safety

- Never use, print or look up a real credential. A command that needs one is `NEEDS-INPUT`.
- Test against containers you start, never a shared or production service.
- Time-box every command, stop every server you start, and leave no container behind.
- The tester changes no file in the repository. Its one output is the ledger.
