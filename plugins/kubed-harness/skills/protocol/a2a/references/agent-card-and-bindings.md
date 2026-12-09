# A2A Agent Cards, bindings, versions, auth and errors

How an agent describes itself, how a client reaches it, and what goes wrong at the
edges. Rules are **spec** A2A v1.0.1
([specification](https://a2a-protocol.org/latest/specification/),
[`a2a.proto`](https://github.com/a2aproject/A2A/blob/v1.0.1/specification/a2a.proto))
unless a line says otherwise.

## The Agent Card

Section 8. A JSON document describing one agent.

| Field | Required | Holds |
|---|---|---|
| `name`, `description`, `version` | Yes | Identity; `version` is the agent's own version |
| `supportedInterfaces` | Yes | Ordered list, preferred first: `{url, protocolBinding, protocolVersion, tenant?}` |
| `capabilities` | Yes | `streaming`, `pushNotifications`, `extendedAgentCard`, `extensions[]` |
| `defaultInputModes`, `defaultOutputModes` | Yes | Media types, such as `text/plain`, `application/json` |
| `skills` | Yes | `{id, name, description, tags, examples?, inputModes?, outputModes?, securityRequirements?}` |
| `securitySchemes`, `securityRequirements` | No | How to authenticate (below) |
| `provider`, `documentationUrl`, `iconUrl`, `signatures` | No | |

There is no `metadata` field on a 1.0 card (fields 1 to 14 in the proto). Data of
your own goes in an extension's `params` under `capabilities.extensions`.
**docs** (kubed-io/hotline spec A2A-19)

### Discovery

- `https://{domain}/.well-known/agent-card.json` (0.3 and 1.0 alike). Also
  registries, or a configured URL.
- Serve it with `Cache-Control: max-age` and an `ETag`; clients revalidate with
  `If-None-Match`.
- More than one agent on a host needs its own path per agent: Hotline serves
  `/agents/{namespace}/{name}/.well-known/agent-card.json` and the default agent's
  card at the root. **docs** (hotline A2A-5, A2A-6)
- A gateway may rewrite card URLs so they point at itself; agentgateway rewrites
  cards as raw JSON and passes unknown fields through. **docs** (hotline A2A-19)

### Choosing an interface

Take the first entry of `supportedInterfaces` whose `protocolBinding` you speak
(`JSONRPC`, `GRPC`, `HTTP+JSON`, or a custom binding's URI), use its `url`, and if it
has a `tenant`, put exactly that value in the `tenant` field of every request.
`protocolVersion` lives on each interface since 1.0, so one card can offer `1.0`
and `0.3` endpoints side by side.

### Extended card and signatures

- With `capabilities.extendedAgentCard: true`, an authenticated client can call
  `GetExtendedAgentCard` (REST `GET /extendedAgentCard`) for more skills or detail,
  and should use it in place of the public card for that session. Without the
  capability: `-32004`; declared but not configured: `-32007`.
- `signatures` are JWS (RFC 7515) over the card canonicalized with JCS (RFC 8785),
  with default-valued fields dropped and `signatures` itself excluded. Clients
  should verify at least one before trusting the card. Field presence rules matter:
  a re-serialized card that adds default values won't verify.

## Bindings

Section 5.3; one data model, three standard wire forms.

| Operation | JSON-RPC method | REST |
|---|---|---|
| Send message | `SendMessage` | `POST /message:send` |
| Send streaming message | `SendStreamingMessage` | `POST /message:stream` (SSE) |
| Get task | `GetTask` | `GET /tasks/{id}` |
| List tasks | `ListTasks` | `GET /tasks` |
| Cancel task | `CancelTask` | `POST /tasks/{id}:cancel` |
| Subscribe to task | `SubscribeToTask` | `POST /tasks/{id}:subscribe` (SSE) |
| Push config create / get / list / delete | `CreateTaskPushNotificationConfig`, `GetTaskPushNotificationConfig`, `ListTaskPushNotificationConfigs`, `DeleteTaskPushNotificationConfig` | `POST`, `GET`, `GET`, `DELETE` on `/tasks/{id}/pushNotificationConfigs[/{configId}]` |
| Extended card | `GetExtendedAgentCard` | `GET /extendedAgentCard` |

gRPC uses the same names on the `A2AService` service in `a2a.proto`, over HTTP/2
with TLS.

| Binding | Content type | Streaming | Errors |
|---|---|---|---|
| JSON-RPC 2.0 over HTTP | `application/json` | SSE, each `data:` a JSON-RPC response wrapping a `StreamResponse` | `error.code` from the table below, `error.data` an array of `@type` objects |
| HTTP+JSON (REST) | `application/a2a+json` (SHOULD, since 1.0.1) | SSE of bare `StreamResponse` objects | `google.rpc.Status` JSON with an `ErrorInfo` whose `reason` is the error name (`TASK_NOT_FOUND`) and `domain` `a2a-protocol.org` |
| gRPC | protobuf | Server streaming | gRPC status codes |

JSON-RPC method names are PascalCase. A 1.0-only agent need not keep 0.3 aliases
(`message/send`); Hotline keeps none. **docs** (hotline A2A-4)

A custom binding is named by a URI in `protocolBinding` and must document every
operation, its errors and its version (sections 5.8 and 12).

## Versions

Section 3.6.

- The client sends `A2A-Version: 1.0` on every request (header, or the
  `A2A-Version` query parameter). Only `Major.Minor`.
- **An empty or missing version means 0.3.** An agent that doesn't serve the
  requested version answers `VersionNotSupportedError` (`-32009`).
- Agents may expose several versions as separate interfaces. SDKs should let a
  client pin a version rather than silently fall back.
- Other service parameters travel the same way (HTTP headers, gRPC metadata):
  `A2A-Extensions`, a comma-separated list of extension URIs the client wants.

## Authentication

Section 7.

- Credentials are out of band and go in the transport: `Authorization` header, API
  key header, mTLS. Never inside A2A messages. HTTPS is required in production.
- `securitySchemes` is a map of name to one of `apiKeySecurityScheme`,
  `httpAuthSecurityScheme`, `oauth2SecurityScheme`, `openIdConnectSecurityScheme`, `mtlsSecurityScheme`. OAuth flows in 1.0:
  authorization code (with `pkceRequired`), client credentials, device code. 0.3's
  implicit and password flows are removed.
- `securityRequirements` lists which schemes (and scopes) a request needs; skills
  can carry their own.
- The spec's sample card (section 8.5) still writes requirements as
  `"security": [{"google": ["openid"]}]`, the 0.3 shape. The proto field is
  `security_requirements`, so 1.0 JSON is
  `"securityRequirements": [{"schemes": {"google": {"list": ["openid"]}}}]`. The
  sources disagree; follow the proto and check what your SDK emits.
- The server authenticates every request and authorizes per skill, action or data.
  Another caller's task is reported as not found, never as forbidden, so ids don't
  leak.
- Mid-task credentials use `TASK_STATE_AUTH_REQUIRED`
  ([tasks-and-messages.md](tasks-and-messages.md#auth-inside-a-task)).

## Errors

Sections 3.3.2, 5.4 and 9.5.

| Error | JSON-RPC | HTTP | When |
|---|---|---|---|
| `TaskNotFoundError` | `-32001` | 404 | Unknown, expired, purged or not yours |
| `TaskNotCancelableError` | `-32002` | 400 | Cancel of a terminal task |
| `PushNotificationNotSupportedError` | `-32003` | 400 | No `pushNotifications` capability |
| `UnsupportedOperationError` | `-32004` | 400 | Streaming not offered, message to a terminal task, extended card not offered |
| `ContentTypeNotSupportedError` | `-32005` | 400 | A part's media type isn't accepted |
| `InvalidAgentResponseError` | `-32006` | 500 | The agent broke the spec |
| `ExtendedAgentCardNotConfiguredError` | `-32007` | 400 | |
| `ExtensionSupportRequiredError` | `-32008` | 400 | The card marks an extension `required: true` and the client didn't ask for it |
| `VersionNotSupportedError` | `-32009` | 400 | Version missing (read as 0.3) or not served |

Standard JSON-RPC codes keep their meaning (`-32602` invalid params, and so on).
Watch the overlap with MCP: in MCP `-32001` to `-32004` were draft codes for other
things, so a proxy that speaks both must not map errors by number alone.

## Extensions

Section 4.6. An extension is a URI declared in `capabilities.extensions` with
`description`, `required` and `params`. A client opts in per request with the
`A2A-Extensions` service parameter; messages and artifacts name the extensions they
use in `extensions`, and put their data in `metadata` keyed by the extension URI.
A changed extension gets a new URI.

## Moving from 0.3

**docs** ([What's new in v1.0](https://a2a-protocol.org/latest/whats-new-v1/))

| 0.3 | 1.0 |
|---|---|
| `message/send`, `message/stream`, `tasks/get`, `tasks/cancel`, `tasks/resubscribe`, `agent/getAuthenticatedExtendedCard` | `SendMessage`, `SendStreamingMessage`, `GetTask`, `CancelTask`, `SubscribeToTask`, `GetExtendedAgentCard` |
| `TextPart` / `FilePart` / `DataPart` with `kind` | One `Part` with `text`, `raw`, `url` or `data` |
| Events with `kind`, `final: true` | `StreamResponse` wrapper keys; the stream closes at the end |
| `"completed"`, `"input-required"`, `"user"` | `"TASK_STATE_COMPLETED"`, `"TASK_STATE_INPUT_REQUIRED"`, `"ROLE_USER"` |
| Card `url`, `preferredTransport`, `additionalInterfaces`, `protocolVersion` | `supportedInterfaces[]` with per-interface `protocolVersion` |
| `supportsAuthenticatedExtendedCard` | `capabilities.extendedAgentCard` |
| Page-number listing | Cursor (`pageToken`) |
| `file.mimeType` | `mediaType` |
| `configuration.blocking: true` to wait (0.3 JSON schema) | `returnImmediately: true` to not wait; blocking is the default |

Errors also moved to the `google.rpc` model, and cards gained signatures. A client
that must talk to both runs both shapes behind the version it negotiated.
