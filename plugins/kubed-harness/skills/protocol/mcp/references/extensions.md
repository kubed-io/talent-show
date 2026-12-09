# MCP `_meta` and extensions

How to carry your own data in a message, how extensions are negotiated, and the
official extensions: Tasks, Skills (SEP-2640), MCP Apps, Events, Server Cards and
the auth extensions. Open it before you put a key in `_meta`, declare an
extension, or wonder why a client never calls one.

## `_meta`

**spec** ([base protocol, `_meta`](https://modelcontextprotocol.io/specification/2026-07-28/basic/index#_meta), 2026-07-28)

- Allowed on requests, results, notifications and most objects (tools, resources,
  content).
- A key is `prefix/name`. The prefix is dot-separated labels, reverse DNS
  (`com.example/`). Any prefix whose second label is `modelcontextprotocol` or
  `mcp` is reserved (`io.modelcontextprotocol/`, `dev.mcp/`); `com.example.mcp/` is
  not. The name starts and ends with a letter or digit.
- Reserved keys: `progressToken`; `io.modelcontextprotocol/protocolVersion`,
  `clientInfo`, `clientCapabilities`, `logLevel` (requests); `serverInfo` (results);
  `subscriptionId` (listen notifications); and, as an exception to the prefix rule,
  OpenTelemetry's `traceparent`, `tracestate`, `baggage`.
- Don't assume anything about other parties' keys; ignore what you don't know.

Examples of vendor keys in the wild: Claude Code reads
`_meta["anthropic/alwaysLoad"]: false` on a tool to keep that tool deferred when
the server entry sets `alwaysLoad: true` (**docs**, 2.1.332's own schema text).
kubed-mcp servers report what a request resolved as
`_meta["io.kubed/delivery"]` on discover and initialize results.

## Negotiating an extension

**spec** ([versioning, extension negotiation](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning#extension-negotiation))

Both sides list extensions in `capabilities.extensions`, a map of identifier to a
settings object (`{}` for none). The client declares them per request, in
`_meta["io.modelcontextprotocol/clientCapabilities"].extensions`; the server in
`server/discover`. When one side doesn't support an extension, the other falls back
to core behaviour or rejects the request. Each extension documents its fallback.

```json
"io.modelcontextprotocol/clientCapabilities": {
  "elicitation": {"form": {}, "url": {}},
  "extensions": {"io.modelcontextprotocol/tasks": {}}}
```

What we saw:

- **Per-request means per-request.** Interactive Claude Code declares only `tasks`
  on most requests and adds `io.modelcontextprotocol/skills` on its `skills/list`
  request alone. Don't decide a client's mode from one request's declaration.
  **tested** (Claude Code 2.1.332, 2026-11)
- **Legacy sessions lose extensions.** FastMCP 4.0.5 strips
  `capabilities.extensions` from an `initialize` result, and Claude Code's fallback
  `initialize` sends none. **tested**
- **FastMCP advertises every registered extension to every client.** Toggling one
  per request takes middleware on discover and initialize. **tested** (FastMCP
  4.0.5)

## Official extensions

**docs** ([extensions overview](https://modelcontextprotocol.io/extensions/overview),
[client matrix](https://modelcontextprotocol.io/extensions/client-matrix), 2026-12)

| Extension | Identifier | Stage |
|---|---|---|
| MCP Apps | `io.modelcontextprotocol/ui` | Stable |
| OAuth Client Credentials | `io.modelcontextprotocol/oauth-client-credentials` | Stable |
| Enterprise-Managed Authorization | `io.modelcontextprotocol/enterprise-managed-authorization` | Stable |
| Tasks | `io.modelcontextprotocol/tasks` | Beta, heading to core |
| Skills over MCP | `io.modelcontextprotocol/skills` | Beta (SEP-2640 is Final) |
| Server Cards | (SEP-2127) | Beta |
| Events | `io.modelcontextprotocol/events` | Beta |

Stages: Experimental (anything changes), Beta (breaking changes rare and
documented), Stable (fixed within a core revision). The client matrix page is
community-kept and its marks didn't survive a text fetch; open it in a browser.

## Tasks

**spec** ([SEP-2663](https://modelcontextprotocol.io/seps/2663-tasks-extension), [overview](https://modelcontextprotocol.io/extensions/tasks/overview))

A server answers a request with a durable handle and the client polls. Only
`tools/call` supports it so far.

```json
{"jsonrpc": "2.0", "id": 1, "result": {
  "resultType": "task", "taskId": "786512e2-...", "status": "working",
  "statusMessage": "The operation is now in progress.",
  "createdAt": "2025-11-25T10:30:00Z", "lastUpdatedAt": "2025-11-25T10:40:00Z",
  "ttlMs": 60000, "pollIntervalMs": 5000}}
```

| Method | Does |
|---|---|
| `tasks/get` | Current status; `result` when `completed`, `error` when `failed`, `inputRequests` when `input_required` |
| `tasks/update` | Sends `inputResponses` for an `input_required` task |
| `tasks/cancel` | Asks to cancel; cooperative. Never `notifications/cancelled` for a task |
| `notifications/tasks` | Optional pushes of the full task, opted into through `subscriptions/listen` |

- Statuses: `working`, `input_required`, `completed`, `failed`, `cancelled`. The
  last three are terminal.
- The server decides per request whether to make a task, and only for a client that
  declared the extension on that request. It must not answer before `tasks/get`
  would find the task.
- Over HTTP, `tasks/get`, `tasks/update` and `tasks/cancel` carry
  `Mcp-Name: <taskId>`.
- Respect `pollIntervalMs`; persist task ids so polling survives a restart.
- `notifications/progress` and `notifications/message` aren't supported on
  tasks; report progress in the task's `statusMessage`.
- 2025-11-25 had tasks in core, experimental, with per-request opt-in,
  `tasks/result` (blocking) and `tasks/list`. All replaced.

Claude Code: polls `tasks/get`, may send `tasks/cancel`, uses neither `tasks/result`
nor `tasks/list`; main conversation only, beta, 2.1.304+. **docs** (Claude Code,
see [providers/claude mcp.md](../../../providers/claude/references/mcp.md#long-running-work)).
A client that doesn't declare the extension just waits for the plain result, so
cap the wait inside a tool that waits on a person.

## Skills (SEP-2640)

**spec** ([SEP-2640](https://modelcontextprotocol.io/seps/2640-skills-extension), [overview](https://modelcontextprotocol.io/extensions/skills/overview))

A server serves Agent Skills (a folder with `SKILL.md`) as resources and lists them.

- Declare `resources` and `"io.modelcontextprotocol/skills": {"directoryRead": true}`
  (or `{}` without directory reads). Then implement `skills/list` and `skills/get`;
  the files themselves are read with `resources/read`.
- Each entry has `uri` (the `SKILL.md`), `frontmatter` (every field, verbatim) and
  `resources`: a manifest of every file with `sha256:` digest and byte size, or
  `"dynamic"` for generated skills. A manifest is never split across pages.
- `skills/get` must answer for every skill the server serves, listed or not. Hosts
  must load by URI too.
- `resources/directory/read` (when `directoryRead`) lists a folder's children,
  folders as `inode/directory`.
- Hosts must read only URIs in the manifest they loaded, verify each file's size and
  digest, compare frontmatter field by field, and bind approval to the whole set of
  URIs and digests: any changed file revokes it. So a skill's links must stay inside
  its own folder; a read outside it is an ordinary, unverified resource read.
- Limits a host must support: 512 files or 16 MiB per skill.
- Identity is server plus URI; names aren't unique. Use `skill://`, but hosts must
  not decide something is a skill from the scheme alone.
- Unknown skill or file: `-32602`.

What clients and gateways do (**tested**, 2026-11 and 2026-12):

- **Claude Code** turns its Skills client on in interactive sessions from 2.1.331:
  skills show as `server:skill`, at most 100 per server. It calls `skills/list`,
  then reads `SKILL.md` with plain `resources/read`; it never sends `skills/get` or
  `resources/directory/read`. `claude -p`, the Agent SDK, GitHub Actions and cloud
  sessions don't call `skills/list` at all, so serve skills as plain resources too.
- **agentgateway 1.7.0** answers `skills/list` with `404` method not found. Skills
  support is merged upstream but wasn't released past 1.7.0.
- **FastMCP 4.0.x** has no SEP-2640 implementation and no
  `resources/directory/read`. Its Skills Provider (`skill://x/SKILL.md`, a
  `_manifest` resource) is plain resources, a different thing.

## MCP Apps

**docs** ([MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview))

Interactive HTML that a host draws inline. A tool's `_meta.ui.resourceUri` points
at a `ui://` resource (`text/html;profile=mcp-app`), which the host may preload and
renders sandboxed under the CSP in `_meta.ui.csp`. A `ui://` resource is for a host
to draw, not for a model to read.

## Events

**docs** ([Events](https://modelcontextprotocol.io/extensions/events/overview))

Upstream events (a new email, a push, an incident) without the client polling a
tool. The client discovers types with `events/list` and receives them by `poll`
(`events/poll`, stateless), `push` (`events/stream`, a long-lived request) or
`webhook`. Implementations listed so far mostly track a draft.
