# MCP client features

How a server gets something back from the client in the middle of a call: input
from the user (elicitation), a model completion (sampling), the client's
directories (roots). 2026-07-28 changed the mechanism entirely, so check which era
you are in before you write a line.

## The two mechanisms

| Era | How the server asks | How the answer comes back |
|---|---|---|
| 2025-11-25 and earlier | It sends its own JSON-RPC request (`elicitation/create`, `sampling/createMessage`, `roots/list`) to the client, on the request's SSE stream or the session's GET stream | The client POSTs a JSON-RPC response with that request's id |
| 2026-07-28 | It returns `resultType: "input_required"` with `inputRequests` | The client re-sends the original request, with a new id, plus `inputResponses` and the echoed `requestState` |

A server that serves both eras implements both. The rest of this page is the
modern shape unless it says otherwise.

## Multi round-trip requests

**spec** ([MRTR](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr), 2026-07-28, SEP-2322)

```json
{"jsonrpc": "2.0", "id": 2, "result": {
  "resultType": "input_required",
  "inputRequests": {
    "github_login": {"method": "elicitation/create", "params": {
      "mode": "form", "message": "Your GitHub username?",
      "requestedSchema": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}}}},
  "requestState": "eyJsb2NhdGlvbiI6Ik5ldyBZb3JrIn0..."}}
```

```json
{"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {
  "name": "get_weather", "arguments": {"location": "New York"},
  "inputResponses": {"github_login": {"action": "accept", "content": {"name": "octocat"}}},
  "requestState": "eyJsb2NhdGlvbiI6Ik5ldyBZb3JrIn0..."}}
```

- Only `tools/call`, `prompts/get` and `resources/read` may answer
  `input_required`.
- An `InputRequiredResult` has `inputRequests`, `requestState`, or both. Each
  request in the map is an `elicitation/create`, `sampling/createMessage` or
  `roots/list`, and only one the client declared a capability for.
- The client must fulfil every input request before it retries, must echo
  `requestState` byte for byte, and must use a new JSON-RPC id. Both fields belong
  to that one retry, never to a parallel request.
- A server may answer the retry with another `input_required`, for instance to ask
  again for something missing. It must not assume the client will ever retry.
- **`requestState` is attacker-controlled input.** If it affects authorization,
  resource access or business logic, protect it with an HMAC or AEAD and reject
  state that fails. Put the principal, a short expiry and the method with a digest
  of its parameters inside, and check each. That bounds replay but doesn't make
  state single-use; enforce one-time redemption on the server.
- A stateless server needs nothing else: everything it needs to resume is in the
  retry.
- With the tasks extension, a task in `input_required` shows `inputRequests` in
  `tasks/get`, and the client answers with `tasks/update` instead of a retry
  ([extensions.md](extensions.md#tasks)).

**tested**: mcp-kb's prompt elicitation answered `resultType: "input_required"` on
the first correctly shaped 2026-07-28 call, while an `initialize` probe made it
look absent (2026-11).

## Elicitation

**spec** ([elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation), 2026-07-28)

The client declares `elicitation: {"form": {}, "url": {}}` in
`clientCapabilities`. An empty `elicitation: {}` means form only. The server must
not use a mode the client didn't declare.

| Mode | For | Shape |
|---|---|---|
| `form` (the default when `mode` is absent) | Structured data the client may see | `message` and `requestedSchema`: a flat object of string (formats `email`, `uri`, `date`, `date-time`), number, boolean and enum properties, with defaults. The only arrays are multi-select enums |
| `url` | Anything that must not pass through the client: API keys, payment, a third party's OAuth | `message` and `url`. The client shows the target host and asks consent before opening it |

- The answer is `action`: `"accept"` (with `content` for a form), `"decline"`
  (an explicit no) or `"cancel"` (dismissed). Handle all three.
- **Never ask for passwords, API keys, tokens or payment details in a form.** Use
  URL mode. A name or email is the server's call, and the user can decline.
- A URL `accept` means the user agreed to go, not that they finished. On the retry
  the server decides, from `requestState` or its own records, whether the
  out-of-band step is done, and otherwise answers `input_required` again.
- URL mode is not for signing the client in to the MCP server itself; that is
  [authorization](authorization.md).
- 2025-11-25 differences: URL mode carried an `elicitationId`, the server sent
  `notifications/elicitation/complete` when the user finished, and `-32042`
  `URLElicitationRequiredError` could refuse a call until the user did. All three
  are gone in 2026-07-28.

Clients in the field: Claude Code declares both `form` and `url`. **tested**
(Claude Code 2.1.332, 2026-11)

## Sampling (Deprecated)

**spec** ([sampling](https://modelcontextprotocol.io/specification/2026-07-28/client/sampling), 2026-07-28; deprecated by SEP-2577)

The server asks the client's model for a completion: `sampling/createMessage` with
`messages`, `systemPrompt`, `maxTokens`, `modelPreferences` (hints and
cost/speed/intelligence priorities). Since 2025-11-25 it may pass `tools` and
`toolChoice` if the client declares `sampling.tools`, and loop over tool results
in later round trips. `includeContext` values other than `"none"` are deprecated.
New servers should call a model API themselves.

## Roots (Deprecated)

**spec** ([roots](https://modelcontextprotocol.io/specification/2026-07-28/client/roots), 2026-07-28)

`roots/list` returns the `file://` directories the client exposes. In 2026-07-28 it
arrives as an input request like the others, and `notifications/roots/list_changed`
is gone. New servers should take directories as tool arguments or configuration.
Claude Code still declares `roots.listChanged` in its capabilities. **tested**
(Claude Code 2.1.332)
