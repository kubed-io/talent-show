# What real MCP clients and gateways do

The spec says what a client may do; this page says what the ones we captured
actually send. Open it when a server works with one client and not another, when
you need to tell clients apart, or when a gateway sits in the middle. Claude Code's
own configuration side (`.mcp.json`, deferred tools, subagents, the instructions
cut) is in [providers/claude mcp.md](../../../providers/claude/references/mcp.md);
Codex's in [providers/codex mcp-and-headless.md](../../../providers/codex/references/mcp-and-headless.md).

## Identities

**tested** (2026-12-08, an echo server over stdio and HTTP, each client pointed at
it with no model call)

| Client | `clientInfo.name` / version | HTTP `User-Agent` |
|---|---|---|
| Claude Code 2.1.332 | `claude-code` / 2.1.332, title "Claude Code", plus `description` and `websiteUrl` | `claude-code/2.1.332 (sdk-cli)` for `claude -p`; `(claude-vscode, agent-sdk/…)` from VS Code |
| Antigravity `agy` 1.5.22 | `antigravity-client` / `v1.0.0` (not the CLI's version) | `Go-http-client/1.1` |
| Codex CLI 0.172.0 | `codex-mcp-client` / 0.172.0, title "Codex" | `codex-mcp-client/0.172.0` |
| Gemini CLI 0.71.1 | `gemini-cli-mcp-client` / 0.71.1 | `node` |
| VS Code | `Visual Studio Code` / its version | not captured (name from source) |
| Cursor | `cursor-vscode` | not captured (name from a forum trace) |

- Over stdio only `clientInfo` reaches the server; the names match HTTP.
- `Go-http-client` and `node` name a language's HTTP library. Any Go or Node
  program sends them, so they identify nothing on their own.
- Claude Code sends the same `clientInfo` interactively, under `claude -p` and from
  the Agent SDK; only the `User-Agent` names the entrypoint.
- `clientInfo` is the client's own word, and the spec says not to change behaviour
  or make security decisions on it. Use it for logs and defaults, never for access.

## Who speaks which era

**tested** (same capture; Claude Code also 2026-11-27)

| Client | Opens with | Then |
|---|---|---|
| Claude Code 2.1.332 | `server/discover` at 2026-07-28, `clientInfo` in `_meta`, `Mcp-Method` header | Falls back to `initialize` at 2025-11-25 if discover is refused |
| Antigravity 1.5.22 | `server/discover` | `initialize`. Over HTTP it also sends two bare GETs besides the usual SSE GET |
| Codex CLI 0.172.0 | `initialize` at 2025-06-18 only | Declares `experimental.codex/auth-change` |
| Gemini CLI 0.71.1 | `initialize` at 2025-11-25 only | |

A server that only speaks 2026-07-28 loses Codex and Gemini CLI today.

## Claude Code in detail

**tested** (2.1.332, 2026-11)

- **Declares**: `roots.listChanged`, elicitation `form` and `url`, and the
  `io.modelcontextprotocol/tasks` extension on every request. Under `claude -p` and
  the Agent SDK, nothing more.
- **Interactive order**: `server/discover`, `prompts/list`, `skills/list`,
  `resources/list`, `tools/list`. The `skills/list` request alone adds
  `io.modelcontextprotocol/skills` to its declared extensions. It never sent
  `initialize` (to a server that answered discover), `subscriptions/listen`,
  `resources/templates/list`, `resources/directory/read` or `skills/get`.
- **A server can't tell interactive from `-p` at discover.** The discover requests
  are byte-identical; the only signal is whether `skills/list` arrives.
- **Resources**: reads use plain `resources/read`, a skill's `SKILL.md` included.
  Any refusal shows as "Resource not found"; the server log has the real error.
- **Slow lists lose prompts.** Servers connect in the background and the slash
  menu is built from those that have answered. A server whose `resources/list`
  took 5 s never showed its prompts, because the same slow scan held up every list.
  Time each list call before blaming the client. (2.1.270, 2026-09)

### Caching

After a deploy that changed a tool's arguments, Claude Code kept sending the old
schema (an array argument went as a string) until the session reconnected. The
resource list is cached from connect time the same way, and subagents share those
caches; resource reads are always current. To check a listing change, reconnect
the client or build the server in-process and call it with an SDK client.
**tested** (2026-11-17 and 2026-11-20)

## Other clients

- **VS Code** reads no MCP resources. Give it the content as tools as well.
  **tested** (2026-10)
- **claude.ai connectors** need a public HTTPS endpoint, can't let their model read
  resources, and send only allowlisted custom headers ([authorization.md](authorization.md#what-real-clients-do)).
  **tested** (2026-10 and 2026-11)
- **Skills extension clients** beyond Claude Code are few; see
  [extensions.md](extensions.md#skills-sep-2640).

## Gateways

**tested** against agentgateway 1.6 source and deployments, 2026-10; 1.7.0 where
it says so.

- **Host**: agentgateway forwards the caller's authority as `Host`, not the
  backend Service's. A server with a DNS-rebinding Host allowlist answers `403`,
  which Claude Code shows as `needs-auth`.
- **Multiplexing** several servers behind one endpoint: tool and prompt names get a
  `<target>_` prefix (the default `prefixMode`); resource URIs are always rewritten
  to `<target>+<uri>` and a bare URI is refused; tool arguments are not rewritten.
  A server whose tools return resource URIs must write them with the prefix itself.
- **Instructions** merge as `[<target>]` sections under one preamble, so they share
  one client's length budget (Claude Code cuts at 4,096 characters, the last
  section first).
- **One dead target fails the session** under the default `failureMode: FailClosed`.
- **Timeouts**: a `tools/call` dies at 10 s unless the route's
  `backend.http.requestTimeout` is raised.
- **No session at the backend**: the gateway may send its own `clientInfo`
  (`agentgateway`), so the backend reads the client from `User-Agent` or a header
  the route injects.
- **Unknown methods**: 1.7.0 answers `skills/list` with `404` method not found.
- Route-level request transformations (setting a header) do reach the MCP backend;
  a failed `set` removes the header instead of leaving it.

## How to capture a client yourself

Point the client at a tiny echo server that logs every request's headers and body
and answers `server/discover` and `initialize` with empty capabilities. MCP clients
connect before any model call, so no model credits are spent. Use a scratch
`HOME` for CLIs that write config there, and never commit the echo server's entry
in a shared `.mcp.json`.
