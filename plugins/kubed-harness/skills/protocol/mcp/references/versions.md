# MCP versions and eras

What changed in 2026-07-28, what is deprecated, and how a client or server tells
the two eras apart. Open it when a peer seems to lack a feature, or before you
add 2026-07-28 support next to a working legacy implementation.

## What 2026-07-28 changed

**spec** ([Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog),
since 2025-11-25). The major changes, each with its SEP:

| Change | What to do |
|---|---|
| No `initialize` / `notifications/initialized` handshake (SEP-2575) | Send `io.modelcontextprotocol/protocolVersion` and `io.modelcontextprotocol/clientCapabilities` in every request's `params._meta`; `clientInfo` should be there too |
| `server/discover` added, and servers MUST implement it (SEP-2575) | Clients may call it first; it returns `supportedVersions`, `capabilities`, `instructions`, `serverInfo` |
| No protocol sessions, no `Mcp-Session-Id` (SEP-2567) | List results no longer vary per connection. Keep cross-call state in server-minted handles passed as tool arguments |
| `subscriptions/listen` replaces the HTTP GET stream and `resources/subscribe` / `unsubscribe` (SEP-2575) | One long-lived POST whose SSE response carries only the notification types the client asked for |
| `ping`, `logging/setLevel` and `notifications/roots/list_changed` removed (SEP-2575) | Log level goes per request in `_meta["io.modelcontextprotocol/logLevel"]`; a server sends no `notifications/message` for a request without it |
| Tasks moved out of core into the `io.modelcontextprotocol/tasks` extension (SEP-2663) | Polling with `tasks/get`, input with `tasks/update`; `tasks/result` and `tasks/list` are gone ([extensions.md](extensions.md#tasks)) |
| Multi round-trip requests (MRTR) replace server-to-client requests (SEP-2322) | Elicitation, sampling and roots come back as `resultType: "input_required"`; the client retries with `inputResponses` ([client-features.md](client-features.md)) |
| `resultType` required on every result (SEP-2322) | A client treats a result without it, from an older server, as `"complete"` |
| SSE resumability and redelivery removed (SEP-2575) | No event ids, no `Last-Event-ID`. A broken stream loses the request; the client re-sends it with a new id |

Minor changes worth knowing: an `extensions` map in both sides' capabilities;
OpenTelemetry `traceparent`, `tracestate` and `baggage` keys in `_meta` (SEP-414);
deterministic `tools/list` order (SHOULD); required `Mcp-Method` and `Mcp-Name`
headers and `x-mcp-header` tool parameters (SEP-2243); `ttlMs` and `cacheScope` on
discover, list and read results (SEP-2549); resource-not-found moves from `-32002`
to `-32602` (SEP-2164); `iss` validation in OAuth responses (SEP-2468); any JSON
Schema 2020-12 keyword in `inputSchema` / `outputSchema`, any JSON value in
`structuredContent` (SEP-2106); URL elicitation loses `elicitationId` and
`notifications/elicitation/complete`.

## Deprecated

**spec** ([Deprecated Features](https://modelcontextprotocol.io/specification/2026-07-28/deprecated)).
Deprecated features still work and stay at least twelve months (SEP-2596). New
implementations shouldn't adopt them.

| Feature | Migrate to |
|---|---|
| Roots, Sampling, Logging (SEP-2577) | Directories in tool parameters or config; call an LLM API yourself; log to stderr or OpenTelemetry |
| HTTP+SSE transport (2024-11-05) | Streamable HTTP |
| `includeContext: "thisServer"` / `"allServers"` in sampling | Omit it or `"none"` |
| OAuth Dynamic Client Registration (RFC 7591) | Client ID Metadata Documents ([authorization.md](authorization.md)) |

## Telling the eras apart

**spec** ([Versioning and Compatibility](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning),
2026-07-28).

- **A modern server** answers a request whose version it doesn't support with
  `-32022` `UnsupportedProtocolVersion`, `data.supported` listing what it takes.
  The client retries with one of those.
- **A dual-era server** picks the era from how the client opens: a request with
  modern `_meta` is served statelessly, an `initialize` starts a legacy session
  (per process on stdio, per session on HTTP). It may serve both on one endpoint.
- **A dual-era client on HTTP** tries a modern request first. On `400` it reads the
  body: a recognised modern JSON-RPC error (unsupported version, missing
  capability, header mismatch) means a modern server, so fix the request and stay
  modern. An empty or unrecognised body means legacy: fall back to `initialize`,
  and from there possibly to the deprecated HTTP+SSE transport.
- **A dual-era client on stdio** sends `server/discover` first. A `DiscoverResult`
  or `-32022` means modern. Any other error, or a timeout, means legacy. Don't key
  the fallback to one error code.
- **Cache the answer** per server process (stdio) or origin (HTTP), and re-probe
  when it stops working.
- **A modern-only server** should name its supported versions in the error it
  returns to `initialize`: a legacy client has no way forward and that message is
  all its user sees.

| Client | Server | Outcome |
|---|---|---|
| Modern | Legacy | Fails. On stdio, send `server/discover` first so it fails clearly |
| Legacy | Modern | Fails: HTTP `400` for missing headers, or an `initialize` error on stdio |
| Any | Dual-era | Works |
| Dual-era | Legacy | Works, by falling back to `initialize` |

### What we saw

- **The Python SDK and FastMCP split the eras.** `mcp` / `mcp-types` 2.2.0 under
  FastMCP 4.x lists `2025-11-25` as its last handshake version and `2026-07-28`
  alone as modern. An `initialize` that offers `2026-07-28` doesn't fail: it is
  answered at `2025-11-25`, so every modern-only feature looks unimplemented. We
  once reported a live elicitation feature as dormant from exactly that probe.
  **tested** (2026-11, mcp-kb)
- **Legacy `initialize` drops `extensions`.** FastMCP 4.0.5 strips
  `capabilities.extensions` from a legacy `initialize` result, and Claude Code's
  fallback `initialize` sends none. Extensions are a modern-era feature in practice.
  **tested** (FastMCP 4.0.5, Claude Code 2.1.332)
- **Who opens how**, December 2026: Claude Code and Antigravity send
  `server/discover` first and fall back to `initialize`; Codex CLI and Gemini CLI
  send only `initialize` ([clients.md](clients.md#who-speaks-which-era)).

## Error codes

**spec** ([base protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic/index#error-codes),
2026-07-28). Standard JSON-RPC codes (`-32700`, `-32600` to `-32603`) mean what
they always did. `-32000` to `-32019` are implementation-defined (SDKs used them;
grandfathered). `-32020` to `-32099` are reserved for the spec:

| Code | Name | When |
|---|---|---|
| `-32020` | `HeaderMismatch` | A required header is missing or disagrees with the body (HTTP `400`) |
| `-32021` | `MissingRequiredClientCapability` | The request needs a capability the client didn't declare; `data.requiredCapabilities` (HTTP `400`) |
| `-32022` | `UnsupportedProtocolVersion` | `data.supported`, `data.requested` (HTTP `400`) |
| `-32602` | Invalid params | Also: missing required `_meta` keys, unknown tool, resource not found |
| `-32601` | Method not found | On HTTP with status `404`, which tells it apart from a legacy server's bare `404` |

Earlier drafts of 2026-07-28 numbered the first three `-32001`, `-32003` and
`-32004`; code written against a draft may still send those. Legacy codes still
seen: `-32002` resource not found (up to 2025-11-25) and `-32042` URL elicitation
required (2025-11-25 only).

New application errors should use codes outside `-32768` to `-32000`.
