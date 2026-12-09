# MCP transports

stdio and Streamable HTTP, in the modern (2026-07-28) and legacy (2025-11-25)
shapes. Open it for session ids, 404s and 405s, stream drops, resumption,
cancellation, request headers, or to probe a server with `curl`.

## stdio

**spec** ([stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio), 2026-07-28; the same rules held before)

- The client launches the server as a subprocess and writes JSON-RPC to its stdin,
  one message per line. Messages must not contain embedded newlines.
- The server writes only MCP messages to stdout. Logs go to stderr, and the client
  must not take stderr output as an error.
- Cancel with `notifications/cancelled` naming the request id. On stdio every
  subscription shares the one channel, so notifications carry
  `io.modelcontextprotocol/subscriptionId` and the client sorts them by it.
- Shutdown: the client closes stdin; the server should exit when stdin closes.
- A dual-era client probes with `server/discover` first ([versions.md](versions.md#telling-the-eras-apart)).
- Over stdio only `clientInfo` identifies the client. There are no headers.
  **tested** (Claude Code, Codex, Gemini CLI, Antigravity; 2026-12)

## Streamable HTTP, 2026-07-28

**spec** ([Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), 2026-07-28)

One endpoint, POST only. Every message is its own POST:

| Client sends | Server answers |
|---|---|
| A request | `application/json` (one object) or `text/event-stream` (an SSE stream for this request: related notifications such as progress, then the response). The client must handle both |
| A notification | `202 Accepted`, no body. The core protocol defines no client notifications over HTTP in this revision |
| GET or DELETE (legacy habit) | `405 Method Not Allowed` from a modern-only server |
| An unknown method | `404` with JSON-RPC `-32601` |
| An unsupported version | `400` with `-32022` and `data.supported` |
| Headers that don't match the body | `400` with `-32020` |

### Request headers

| Header | Value | Required on |
|---|---|---|
| `Accept` | `application/json, text/event-stream` | Every POST |
| `MCP-Protocol-Version` | Equal to `_meta["io.modelcontextprotocol/protocolVersion"]` | Every POST |
| `Mcp-Method` | The body's `method` | Every request |
| `Mcp-Name` | `params.name`, or `params.uri` for `resources/read` | `tools/call`, `resources/read`, `prompts/get` |
| `Mcp-Param-{Name}` | A tool argument the tool's schema marks with `x-mcp-header` | `tools/call`, when that argument has a value |
| `Authorization` | `Bearer <token>`, on every request when the server needs auth | See [authorization.md](authorization.md) |

Header values that aren't plain visible ASCII (non-ASCII, control characters,
leading or trailing spaces) are sent as `=?base64?<base64 of UTF-8>?=`. The server
decodes before it compares. Header names are case-insensitive, values are not.

`x-mcp-header` lets a gateway route on an argument without parsing the body:
`"region": {"type": "string", "x-mcp-header": "Region"}` makes the client send
`Mcp-Param-Region: us-west1`. Only for string, integer or boolean properties reached
through `properties` alone (no arrays, `$ref` or `oneOf`). A client on HTTP must
drop a tool whose annotation breaks those rules from its `tools/list`, and log why.

A gateway that enforces policy on mirrored headers should refuse requests whose
`MCP-Protocol-Version` predates header validation: the body might say something
else.

### Streams and cancellation

- A response SSE stream belongs to one request. The server must not send its own
  JSON-RPC requests on it: elicitation and sampling travel inside
  `InputRequiredResult` ([client-features.md](client-features.md)).
- **Closing the response stream cancels the request.** The server should stop and
  must send nothing more for it. There is no `notifications/cancelled` over HTTP.
- **A broken stream is gone.** There are no SSE event ids and no `Last-Event-ID`.
  The client re-sends the request as a new request with a new id. Make tools that
  change things safe to repeat, or return a task handle ([extensions.md](extensions.md#tasks)).
- Long-lived change notifications come on the response to `subscriptions/listen`
  ([primitives.md](primitives.md#subscriptions)). Progress and log messages never
  go there; they stay on the stream of the request they belong to.
- Send `X-Accel-Buffering: no` on SSE responses so nginx-style proxies don't
  buffer them, and an SSE comment line (`:`) now and then on a quiet listen stream.

### Security

Validate `Origin` on every request (DNS rebinding) and answer `403` to a bad one.
Bind to `127.0.0.1` when running locally. A Host or Origin allowlist breaks behind
a gateway that forwards the caller's Host: see [clients.md](clients.md#gateways).

### What a modern-only server does with legacy traffic

`405` to GET and DELETE; ignore an `Mcp-Session-Id` header and never mint or echo
one; ignore `Last-Event-ID`. A request with no `MCP-Protocol-Version` may be read
as `2025-03-26` by a server that still serves pre-2025-06-18 clients; otherwise it
is rejected.

## Streamable HTTP, 2025-11-25 (legacy)

**spec** ([transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), 2025-11-25).
Most clients in the field still speak this.

### Sessions

1. The server may assign a session at `initialize`: the response carries
   `MCP-Session-Id` (visible ASCII, cryptographically random).
2. The client must send that header on every later request. A server that requires
   it answers `400` to a request without it.
3. The server may end the session at any time, and then answers `404` to that id.
4. **On `404` for a request with a session id, the client must start over: a new
   `initialize` without the header.** It doesn't retry with the old id.
5. A client that is done sends `DELETE` with the header. The server may answer
   `405` if it doesn't let clients end sessions.

After `initialize`, every request also carries `MCP-Protocol-Version` with the
negotiated version (since 2025-06-18).

### Streams, resumption and cancellation

- A POSTed request is answered with JSON or an SSE stream. On that stream the
  server may send its own requests (sampling, elicitation, roots) and notifications
  before the response.
- `GET` on the endpoint opens a standalone SSE stream for server-initiated
  messages, or gets `405` if the server offers none.
- Event ids are per stream, a cursor within it. To resume, the client sends `GET`
  with `Last-Event-ID`; the server may replay what followed on that stream only,
  never another stream's messages.
- The server should start each SSE stream with an event that has an id and empty
  data, so the client can reconnect from it. It may then close the connection
  without ending the stream, after sending a `retry` field; the client must wait
  that many milliseconds and reconnect with `Last-Event-ID`.
- **A disconnect is not a cancellation here.** To cancel, the client sends
  `notifications/cancelled`. This is the opposite of 2026-07-28.
- A server sends each message on one stream only, never broadcast.

### Legacy probe (2025-11-25)

```bash
U=http://localhost:8000/mcp
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')
curl -sS -D h.txt "${H[@]}" "$U" -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"probe","version":"0"}}}'
SID=$(grep -i '^mcp-session-id' h.txt | awk '{print $2}' | tr -d '\r')
H+=(-H "Mcp-Session-Id: $SID" -H 'MCP-Protocol-Version: 2025-11-25')
curl -sS "${H[@]}" "$U" -d '{"jsonrpc":"2.0","method":"notifications/initialized"}'
curl -sS "${H[@]}" "$U" -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
```

Leave out the session header when the `initialize` response had none. SSE replies
put the JSON on `data: ` lines. The `initialize` result's `protocolVersion` is the
one the server chose; if the client doesn't support it, it should disconnect.

## Deprecated HTTP+SSE (2024-11-05)

Two endpoints: a GET that opens an SSE stream whose first event is `endpoint`, and
a POST URL that event names. A client that wants to reach such servers POSTs first,
and on `400`, `404` or `405` without a modern JSON-RPC error body tries the GET and
waits for `endpoint`. **spec** (2026-07-28, backward compatibility)

## Gotchas

- **Timeouts are the client's.** A tool that runs for minutes needs progress
  notifications to keep an idle timer alive, or a task. Gateways cut calls too:
  agentgateway kills an MCP `tools/call` at 10 s by default (`-32603 … upstream call
  timeout`) until the route policy's `backend.http.requestTimeout` is raised.
  **tested** (agentgateway 1.6, 2026-10)
- **A server behind a gateway that keeps no session** may get the gateway's own
  `clientInfo` (`agentgateway`), so read the `User-Agent` too. **tested**
  (agentgateway 1.7)
