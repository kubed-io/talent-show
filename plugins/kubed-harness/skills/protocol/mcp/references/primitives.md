# MCP server primitives

Tools, resources, resource templates, subscriptions, prompts, and the utilities
around them: completion, pagination, caching, progress, cancellation, logging.
Rules are **spec** 2026-07-28 unless a line says otherwise; links go to the section.

Every example leaves out the `_meta` block that each 2026-07-28 request needs
([SKILL.md](../SKILL.md#a-minimal-modern-exchange)).

## Capabilities

A server declares what it serves in `capabilities` (in `server/discover` on
2026-07-28, in the `initialize` result before): `tools`, `resources` (with
`subscribe` and `listChanged`), `prompts` (`listChanged`), `completions`, `logging`,
and `extensions`. A client may only rely on what is declared, and so may the
server: it must not need a client capability the request didn't declare
(`-32021`).

**Lists don't vary by connection.** `tools/list`, `resources/list` and
`prompts/list` must not change per connection or as a side effect of earlier
requests. They may vary by the authorization on the request, such as granted
scopes. ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#listing-tools))

## Tools

[tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)

- **Names**: 1 to 128 characters, `A-Z a-z 0-9 _ - .`, case-sensitive, unique within
  the server (all SHOULD). A gateway may prefix them: agentgateway writes
  `<target>_<tool>` when it merges servers. **tested** (agentgateway 1.6)
- **Fields**: `name`, `title`, `description`, `icons`, `inputSchema` (JSON Schema,
  2020-12 by default; any keyword allowed since 2026-07-28, with `$ref` resolution
  rules), optional `outputSchema`, `annotations`, `_meta`.
- **No arguments**: `"inputSchema": {"type": "object", "additionalProperties": false}`.
- **Order**: return `tools/list` in a stable order so clients and model prompt
  caches hit (SHOULD, new in 2026-07-28).
- **Annotations** (`readOnlyHint`, `destructiveHint`, `idempotentHint`,
  `openWorldHint`, `title`) are hints. Clients must treat them as untrusted unless
  the server is trusted.

### Results and errors

A result has `content` (text, image, audio, `resource_link`, embedded `resource`),
optional `structuredContent`, optional `isError`.

- With an `outputSchema`, `structuredContent` must conform. It can be any JSON value
  since 2026-07-28 (an array, a string). Send the same data as JSON text in
  `content` too, for clients that read only `content`.
- Two kinds of failure:

| Failure | How | The model sees it |
|---|---|---|
| Unknown tool, malformed request, server fault | JSON-RPC `error` (`-32602`, `-32603`) | Maybe; clients may pass it on |
| The tool ran and failed: bad input, an API error, a business rule | `result` with `isError: true` and a message in `content` | Yes, so it can correct itself and retry |

Put input validation errors in `isError` results with a message a model can act
on ("date must be in the future; today is 2026-12-09"). A JSON-RPC error teaches
the model nothing.

### Stateful tools

[stateful tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#stateful-tools)
(non-normative). With no session, state lives behind a handle: `create_basket`
returns `{"basket_id": "bsk_a1b2c3"}` in `structuredContent`, and `add_item` takes
`basket_id`. Check the caller's authorization against the handle on every call; an
unauthenticated server's handle is a bearer secret (random, bounded lifetime). Say
the lifetime in the tool's description, and answer an expired handle with an
`isError` result that says so.

## Resources

[resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)

| Method | Does |
|---|---|
| `resources/list` | Rows of `uri`, `name`, `title`, `description`, `mimeType`, `size`, `icons`, `annotations`. Paginated |
| `resources/read` | `contents`: each `{uri, mimeType, text}` or `{uri, mimeType, blob}` (base64) |
| `resources/templates/list` | `resourceTemplates` with an RFC 6570 `uriTemplate` (`file:///{path}`). Paginated |

- **Not found** is `-32602` on 2026-07-28 (`-32002` before; clients should accept
  both). Never an empty `contents`: that reads as "exists, but empty".
- **Annotations** on resources and content: `audience` (`["user"]`,
  `["assistant"]`), `priority` 0.0 to 1.0, `lastModified` (ISO 8601).
- **Schemes**: `https://` only when the client can fetch it directly; `file://` for
  file-like things, not necessarily on disk; `git://`; custom schemes per RFC 3986.
- **Templates** are reached by `resources/read` with a filled URI; arguments can be
  completed with `completion/complete` (below).
- A resource read can answer `input_required` too
  ([client-features.md](client-features.md)).

### What clients do with resources

Claude Code reads resources through built-in tools and lists only what
`resources/list` returns; a resource that is never listed is read by URI alone. It
shows every resource refusal as "Resource not found", whatever the server said;
read the server log for the real message. VS Code reads no resources at all.
**tested** (Claude Code 2.1.332, 2026-11). More in [clients.md](clients.md).

## Subscriptions

[subscriptions](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)
(new in 2026-07-28; replaces `resources/subscribe` and the GET stream)

```json
{"jsonrpc": "2.0", "id": "listen-1", "method": "subscriptions/listen",
 "params": {"notifications": {"toolsListChanged": true,
                              "resourceSubscriptions": ["file:///project/config.json"]}}}
```

- Filter fields: `toolsListChanged`, `promptsListChanged`, `resourcesListChanged`
  (booleans), `resourceSubscriptions` (URIs). The server sends nothing the client
  didn't ask for.
- The first message must be `notifications/subscriptions/acknowledged`, carrying
  the subset the server will honour. Check it against what you asked.
- Every notification on the stream carries `_meta["io.modelcontextprotocol/subscriptionId"]`,
  which is the listen request's JSON-RPC id.
- The client ends it by closing the stream (HTTP) or `notifications/cancelled`
  (stdio). A server that ends it gracefully sends a `complete` result for the
  listen request first; a dropped connection sends nothing.
- Several listens may be open at once, told apart by id.

Legacy (2025-11-25): `resources/subscribe` / `unsubscribe`, and
`notifications/*/list_changed` sent on the session's GET stream.

## Prompts

[prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts).
`prompts/list` gives `name`, `title`, `description`, `arguments` (`name`,
`description`, `required`). `prompts/get` with `name` and `arguments` (strings)
returns `messages`, each with `role` `"user"` or `"assistant"` and one content
block. Clients usually surface prompts as slash commands; Claude Code as
`/mcp__<server>__<prompt>`.

## Completion

[completion](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/completion).
Declare `completions: {}`. The client sends `completion/complete` with `ref`
(`{"type": "ref/prompt", "name": ...}` or `{"type": "ref/resource", "uri": <template>}`),
`argument` (`name`, `value` typed so far), and `context.arguments` with values
already chosen. The answer: `completion.values` (at most 100), `total`, `hasMore`.

## Pagination

[pagination](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/pagination).
Opaque `cursor` in, `nextCursor` out; no `nextCursor` means the last page. The
server picks the page size and clients must not assume one. A bad cursor is
`-32602`.

## Caching

[caching](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/caching)
(new in 2026-07-28). `server/discover`, the three lists, `resources/templates/list`
and `resources/read` carry `ttlMs` and `cacheScope`.

- `ttlMs` is how long the result stays fresh. `0`, absent or negative mean stale at
  once. It isn't a polling interval.
- `cacheScope: "public"` lets shared gateways serve it to anyone (tool lists, as a
  rule). `"private"` may be reused only for the same authorization context.
- Never cache a retry that carries `inputResponses` or `requestState`.

Clients cache harder than this in practice: Claude Code keeps tool schemas and the
resource list from connect time until it reconnects ([clients.md](clients.md#caching)).

## Progress

[progress](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/progress).
The client puts `progressToken` (string or integer, unique among its active
requests) in the request's `_meta`. The server sends `notifications/progress` with
`progressToken`, `progress` (must increase), optional `total` and `message`, on
that request's own stream. No token, no notifications.

## Cancellation

[cancellation](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/cancellation).
HTTP: close the response stream. stdio: `notifications/cancelled` with the
`requestId` and an optional `reason`. A server sends `notifications/cancelled`
only to tear down a `subscriptions/listen` stream. Senders should time out every
request (closing the stream is the cancel); resetting the clock on progress is
allowed, but keep a hard maximum. In 2025-11-25 a dropped HTTP stream was not a
cancel ([transports.md](transports.md#streams-resumption-and-cancellation)).

## Logging

[logging](https://modelcontextprotocol.io/specification/2026-07-28/server/utilities/logging)
(Deprecated). A request opts in with `_meta["io.modelcontextprotocol/logLevel"]`
(syslog levels `debug` to `emergency`); the server then may send
`notifications/message` on that request's stream, and must not otherwise. Prefer
stderr or OpenTelemetry.
