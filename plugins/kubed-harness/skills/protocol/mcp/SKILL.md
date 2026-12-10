---
name: mcp
description: "Use when building or debugging an MCP server, client or gateway: spec versions 2026-07-28 and 2025-11-25, transports and sessions, tools, resources and prompts, client features such as elicitation and sampling, authorization, extensions, and what real clients actually send."
---

# MCP, Model Context Protocol

Read this when you build or debug an MCP server, client or gateway. The spec is at
[modelcontextprotocol.io/specification](https://modelcontextprotocol.io/specification/2026-07-28),
and every page there has a raw Markdown twin: add `.md` to the URL
(`.../2026-07-28/basic/transports/streamable-http.md`). The whole index is
[llms.txt](https://modelcontextprotocol.io/llms.txt).

## Where things stand

| Revision | Status | Shape |
|---|---|---|
| **2026-07-28** | Current (**spec**, [versioning](https://modelcontextprotocol.io/specification/versioning)) | Stateless. No handshake, no session. Every request carries `_meta` with its protocol version and client capabilities. `server/discover` replaces `initialize` |
| 2025-11-25 | Final | `initialize` handshake, optional `Mcp-Session-Id`, server-to-client requests on SSE, resumable streams. Tasks core and experimental. URL elicitation |
| 2025-06-18 | Final | Handshake era; added `MCP-Protocol-Version` header, structured tool output, elicitation |
| 2025-03-26 | Final | Introduced Streamable HTTP and OAuth |
| 2024-11-05 | Final | HTTP+SSE transport (two endpoints), now Deprecated |

The spec calls 2026-07-28 and later **modern** and 2025-11-25 and earlier
**legacy**; an implementation that speaks both is **dual-era**. In December 2026
most clients we captured still open with a legacy `initialize`
([clients.md](references/clients.md)). Plan for both.

## Pages

| Topic | Read |
|---|---|
| Versions: what 2026-07-28 changed, deprecations, how to detect an era and fall back, error codes | [versions.md](references/versions.md) |
| Transports: stdio, Streamable HTTP in both eras, session ids, resumption, request headers, `curl` probes | [transports.md](references/transports.md) |
| Server primitives: tools, resources, templates, subscriptions, prompts, completion, pagination, caching, progress, logging | [primitives.md](references/primitives.md) |
| Client features: multi round-trip requests, elicitation, sampling, roots | [client-features.md](references/client-features.md) |
| Authorization: OAuth 2.1, protected resource metadata, discovery, client registration, scopes | [authorization.md](references/authorization.md) |
| `_meta` and extensions: tasks, Skills (SEP-2640), MCP Apps, Events, auth extensions | [extensions.md](references/extensions.md) |
| Real clients and gateways: identities, which era each speaks, call order, caching, gateway rewrites | [clients.md](references/clients.md) |

## A minimal modern exchange

**spec** ([discover](https://modelcontextprotocol.io/specification/2026-07-28/server/discover),
[streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http),
2026-07-28). Every request needs the three headers and the `_meta` block; the
headers must match the body.

```bash
U=https://mcp.example.com/mcp
META='"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientInfo":{"name":"probe","version":"0"},"io.modelcontextprotocol/clientCapabilities":{}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2026-07-28')
curl -sS "${H[@]}" -H 'Mcp-Method: server/discover' "$U" \
  -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"server/discover\",\"params\":{$META}}"
curl -sS "${H[@]}" -H 'Mcp-Method: tools/call' -H 'Mcp-Name: get_weather' "$U" \
  -d "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"name\":\"get_weather\",\"arguments\":{\"city\":\"Oslo\"},$META}}"
```

A `DiscoverResult` carries `supportedVersions`, `capabilities`, `instructions`,
`_meta["io.modelcontextprotocol/serverInfo"]`, and the cache fields `ttlMs` and
`cacheScope`. Every result carries `resultType`: `"complete"`, `"input_required"`,
or `"task"` with the tasks extension.

The legacy probe (`initialize`, then `notifications/initialized`, with the session
id) is in [transports.md](references/transports.md#legacy-probe-2025-11-25).

## Common mistakes

| Mistake | Instead |
|---|---|
| An `initialize` probe that offers `2026-07-28` and reads the answer as "the server is old" | A dual-era server answers `initialize` at 2025-11-25 with legacy capabilities. Ask `server/discover` (**tested**, Python SDK `mcp` 2.2.0 / FastMCP 4.x) |
| A modern request with `Mcp-Method` missing, or not equal to the body's `method` | `400` and `-32020` `HeaderMismatch`. `tools/call`, `resources/read` and `prompts/get` also need `Mcp-Name` (**spec** 2026-07-28; **tested** kubed-mcp 0.5) |
| `_meta` keys spelled `io.modelcontextprotocol/client-capabilities` | camelCase: `clientCapabilities`, `clientInfo`, `protocolVersion`. A missing required key is `-32602` with HTTP `400` (**spec**; **tested**) |
| Returning `-32002` for a missing resource on 2026-07-28 | `-32602`. Clients should still accept `-32002` from older servers (**spec**, [resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources#error-handling)) |
| Keeping per-connection state in a server | There is no connection to hang it on. Return a handle from a tool and take it as an argument ([primitives.md](references/primitives.md#stateful-tools)) |
| Treating `clientInfo` as identity | Self-reported, for display and logs only. A gateway can replace it (**spec**; **tested** agentgateway) |
| Tool annotations (`readOnlyHint`, `destructiveHint`) used as a security boundary | Clients must treat them as untrusted unless the server is trusted (**spec**, tools) |
| Logging to stdout from a stdio server | stdout carries only MCP messages; log to stderr (**spec**, stdio) |
