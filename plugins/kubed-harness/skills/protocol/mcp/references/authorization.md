# MCP authorization

OAuth for HTTP servers: what the server publishes, what the client does, and where
real clients and gateways trip. stdio servers don't use this; they take
credentials from the environment. Rules are **spec** 2026-07-28
([authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization))
unless a line says otherwise.

## Roles

The MCP server is an OAuth 2.1 **resource server**. A separate **authorization
server** (Keycloak, Auth0, Entra, your own) issues tokens. The MCP client is an
OAuth **client**. Authorization is optional for a server; if it does it over HTTP,
it follows this page.

## The flow

1. The client calls the server with no token. The server answers `401` with
   `WWW-Authenticate: Bearer resource_metadata="https://mcp.example.com/.well-known/oauth-protected-resource", scope="files:read"`.
2. The client fetches the **Protected Resource Metadata** (RFC 9728). It must
   include `resource` and `authorization_servers` (at least one), and usually
   `scopes_supported`.
3. The client fetches the authorization server's metadata (RFC 8414 or OpenID
   Connect Discovery), checks it supports PKCE, and records its `issuer`.
4. The client gets a client id (below), then runs authorization code with PKCE
   (`S256`), sending `resource=<the MCP server's canonical URI>` in both the
   authorization and the token request.
5. On the redirect it validates `iss` against the recorded issuer before it
   redeems the code (RFC 9207). The authorization server should send `iss`.
6. It calls the server with `Authorization: Bearer <token>` on **every** HTTP
   request. Never a token in the query string.

### Where the client looks

| What | Order |
|---|---|
| Protected Resource Metadata | The `resource_metadata` URL from `WWW-Authenticate` if present; else `/.well-known/oauth-protected-resource/<endpoint path>` (`https://example.com/.well-known/oauth-protected-resource/public/mcp` for `https://example.com/public/mcp`); else `/.well-known/oauth-protected-resource` at the root |
| Authorization server metadata, issuer with a path (`https://auth.example.com/tenant1`) | `/.well-known/oauth-authorization-server/tenant1`, then `/.well-known/openid-configuration/tenant1`, then `/tenant1/.well-known/openid-configuration` |
| Authorization server metadata, issuer without a path | `/.well-known/oauth-authorization-server`, then `/.well-known/openid-configuration` |

PKCE: if the metadata has no `code_challenge_methods_supported`, the client must
refuse to go on. An OpenID provider must include the field for MCP clients.
([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations))

### Getting a client id

**spec** ([client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration)). A client that supports every option uses, in order:

1. **Pre-registered** credentials it was configured with.
2. **Client ID Metadata Documents** (CIMD), when the authorization server
   advertises `client_id_metadata_document_supported: true`. The client id is an
   HTTPS URL (with a path) of a JSON document holding at least `client_id` (equal
   to that URL), `client_name` and `redirect_uris`. The server fetches it and checks
   the redirect URI against it.
3. **Dynamic Client Registration** (RFC 7591), when there is a
   `registration_endpoint`. Deprecated in 2026-07-28 in favour of CIMD. A DCR
   client must set `application_type` (SEP-837).
4. Ask the user.

Credentials belong to the authorization server that issued them: key them by
issuer, never reuse them with another, re-register when it changes (SEP-2352).

## Server rules

- Validate every token as OAuth 2.1 section 5.2 says, **including the audience**:
  it must have been issued for this server (RFC 8707). A token for another
  resource is refused.
- **No token passthrough.** The server must not forward the client's token to an
  upstream API, and must not accept tokens issued for something else. To call
  upstream, get a token of its own.
- Invalid or expired token: `401`. Insufficient scope at runtime: `403` with
  `WWW-Authenticate: Bearer error="insufficient_scope", scope="a b",
  resource_metadata="..."`. Put every scope the operation needs in one challenge;
  challenging one scope at a time costs the user a sign-in per scope.
- The client then re-authorizes with the challenged scopes plus those it already
  had (step-up). It must treat the challenged scopes as authoritative and assume
  nothing about how they relate to `scopes_supported`.
- `scopes_supported` is the minimum for basic use. Don't list `offline_access`
  there or in a challenge; a client that wants refresh tokens asks for it itself.
- Lists (`tools/list` and the others) may differ by the token's scopes.

## Extensions

**spec** ([auth extensions](https://modelcontextprotocol.io/extensions/auth/overview)).
Two Stable extensions add flows the core doesn't have:

| Extension | Id | For |
|---|---|---|
| OAuth Client Credentials | `io.modelcontextprotocol/oauth-client-credentials` | Machine-to-machine: CI, services, no user |
| Enterprise-Managed Authorization | `io.modelcontextprotocol/enterprise-managed-authorization` | An enterprise identity provider decides which servers a user may reach |

## What real clients do

- **Claude Code** takes a fixed client in the server entry:
  `"oauth": {"clientId": "my-client", "callbackPort": 33420}`. Without a
  `clientId` it falls back to Dynamic Client Registration without asking. A
  non-interactive session can't sign in: the server shows as `needs-auth` and its
  tools are missing. `headersHelper` (a command that prints headers) is the way to
  give a headless run a token. **tested** (Claude Code, 2026-10; see
  [providers/claude mcp.md](../../../providers/claude/references/mcp.md))
- **"needs-auth" isn't always auth.** A server behind a gateway that forwards the
  caller's Host answered `403` from its DNS-rebinding Host allowlist, and Claude
  Code showed only `needs-auth`. Probe the server directly with the gateway's Host
  header to tell a Host refusal from a token refusal. **tested** (agentgateway 1.6,
  2026-10)
- **VS Code in a browser** (code-server) redirects through `vscode.dev/redirect`,
  which refuses most targets; cancelling the browser flow falls back to the device
  code grant. VS Code sends no `code_challenge` on the device grant, so an
  authorization server that requires PKCE for that client refuses it ("Missing
  parameter: code_challenge_method" from Keycloak). **tested** (2026-10)
- **One public client for many MCP apps** works when the authorization server
  allows it: Claude Code and VS Code read the same `.mcp.json`, so one `clientId`
  must serve both. **tested** (Keycloak, 2026-10)
- **claude.ai custom connectors** send only header names on Anthropic's allowlist
  (`x-workspace`, `x-tenant-id`, `x-environment` and others); any other custom
  header is dropped unless Anthropic approves it. **tested** (2026-11)

## Probe it

```bash
U=https://mcp.example.com/mcp
curl -sS -o /dev/null -D - "$U" -X POST -H 'Content-Type: application/json' -d '{}' | grep -i www-authenticate
curl -sS https://mcp.example.com/.well-known/oauth-protected-resource/mcp
curl -sS https://auth.example.com/.well-known/oauth-authorization-server | jq '{issuer, code_challenge_methods_supported, registration_endpoint, client_id_metadata_document_supported}'
```

A `401` with no `WWW-Authenticate`, or metadata with no `authorization_servers`,
is the server's bug: clients have nowhere to go.
