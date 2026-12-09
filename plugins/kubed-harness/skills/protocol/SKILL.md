---
name: protocol
description: "Use when building or debugging MCP (Model Context Protocol), A2A (Agent2Agent) or ACP (Agent Client Protocol, Zed's editor-to-agent protocol) servers and clients. MCP: spec 2026-07-28 vs 2025-11-25, server/discover vs initialize, tools, resources, templates, subscriptions, prompts, completions, elicitation, sampling, input_required, tasks, stdio and Streamable HTTP, Mcp-Session-Id, Last-Event-ID resumption, MCP-Protocol-Version and Mcp-Method headers, OAuth and protected resource metadata, _meta, Skills extension (SEP-2640), and what Claude Code, Codex, Gemini CLI and gateways really send. A2A: Agent Cards, task states, parts, artifacts, streaming, push notifications, bindings, A2A-Version, how it relates to MCP. ACP: sessions, prompt turns, session/update, tool calls, session/request_permission, fs and terminal methods, v1 vs v2, which editors and agents speak it. Use before answering from memory: all three changed in 2026."
---

# Agent protocols

Field notes on the three protocols agents speak, for agents that build or debug
servers and clients. The specs are long and moved a lot in 2026. These pages hold
what you need to get a message right, the mistakes we and others made, and where
the full truth lives.

Each fact says how we know it: **spec** (with the section and version), **docs**
(the page), or **tested** (what, and which version). A tested fact from an older
version is a lead: re-test before you build on it.

## The three protocols

**MCP, Model Context Protocol** ([modelcontextprotocol.io](https://modelcontextprotocol.io)).
An application (the host, with one client per server) gets tools, resources and
prompts from servers. You are here when you build an MCP server or client, put a
gateway in front of one, or a client does something the server didn't expect. The
current revision is **2026-07-28**, which made MCP stateless: no `initialize`, no
session id, every request carries its version and capabilities in `_meta`. Most
clients in the field still speak 2025-11-25 or earlier, so a server usually has
to serve both eras. Start at [mcp/README.md](mcp/README.md).

**A2A, Agent2Agent** ([a2a-protocol.org](https://a2a-protocol.org),
[a2aproject](https://github.com/a2aproject)). One agent hands a task to another
agent it doesn't control, and that agent works on it on its own. You are here when
you publish an Agent Card, call a remote agent, or track a task through
`TASK_STATE_*` states. The current release is **v1.0.1** (protocol version `1.0`),
which renamed every method, enum and part type from 0.3. Start at
[a2a/README.md](a2a/README.md).

**ACP, Agent Client Protocol** ([agentclientprotocol.com](https://agentclientprotocol.com)).
An editor or other client drives a coding agent over JSON-RPC on stdio, much as an
editor drives a language server with LSP. You are here when you wire an agent into
Zed, JetBrains, Neovim or a custom client, or make your agent speak it (`gemini
--acp`, `agy acp`, the Claude and Codex adapters). Protocol version `1` is what's
deployed; v2 is in preview. "ACP" once also meant IBM's Agent Communication
Protocol, which merged into A2A in 2025; an article about "ACP" for agent-to-agent
messaging, BeeAI or IBM means that one. Start at [acp/README.md](acp/README.md).

## Why are you here?

| You want to | Read |
|---|---|
| Know which MCP revision a client or server speaks, and serve both eras | [mcp/references/versions.md](mcp/references/versions.md) |
| Fix a Streamable HTTP problem: session ids, 404s, resumption, headers, `curl` | [mcp/references/transports.md](mcp/references/transports.md) |
| Shape tools, resources, templates, prompts, completions, errors, caching | [mcp/references/primitives.md](mcp/references/primitives.md) |
| Ask the user or the model something mid-call: elicitation, sampling, roots | [mcp/references/client-features.md](mcp/references/client-features.md) |
| Put OAuth in front of an MCP server, or sign a client in | [mcp/references/authorization.md](mcp/references/authorization.md) |
| Use `_meta`, extensions, tasks, Skills (SEP-2640), MCP Apps | [mcp/references/extensions.md](mcp/references/extensions.md) |
| Learn what Claude Code, Codex, Gemini CLI, Antigravity and gateways send | [mcp/references/clients.md](mcp/references/clients.md) |
| Track an A2A task: states, multi-turn, streaming, push | [a2a/references/tasks-and-messages.md](a2a/references/tasks-and-messages.md) |
| Publish or read an Agent Card, pick a binding, version, auth, errors | [a2a/references/agent-card-and-bindings.md](a2a/references/agent-card-and-bindings.md) |
| Run an ACP session: initialize, sessions, prompt turns, cancel | [acp/references/sessions-and-turns.md](acp/references/sessions-and-turns.md) |
| Handle ACP tool calls, permission requests, files and terminals | [acp/references/tools-and-permissions.md](acp/references/tools-and-permissions.md) |
| Move an ACP implementation to v2 | [acp/references/v2.md](acp/references/v2.md) |

Claude Code as an MCP client (`.mcp.json`, deferred tools, the 4,096-character
instructions cut, subagents and resources) is in the providers skill:
[providers/claude/references/mcp.md](../providers/claude/references/mcp.md).
Building a server on kubed-mcp or FastMCP is the
[quickmcp](../quickmcp/SKILL.md) skill.

## How they compare

| | MCP | A2A | ACP |
|---|---|---|---|
| Who talks to whom | A host's client to a server of tools and data | A client agent to a remote, independent agent | An editor (client) to a coding agent it launched |
| Who drives | The model, through the host | The remote agent works on its own; the client polls, streams or gets pushed | The user, turn by turn, through the editor |
| Wire | JSON-RPC 2.0 | JSON-RPC 2.0, gRPC or HTTP+JSON (REST), all one data model from `a2a.proto` | JSON-RPC 2.0 |
| Transport | stdio, or Streamable HTTP (one POST per message, SSE replies) | HTTPS; SSE for streaming; webhooks for push | stdio, the client spawning the agent |
| State | None in the protocol since 2026-07-28; handles in tool arguments | Tasks with ids, grouped by `contextId` | Sessions with ids, owned by the agent |
| What's exchanged | Tools, resources, prompts; elicitation and sampling back to the client | Messages and parts in, artifacts out | Prompts in; `session/update` streams of messages, tool calls, plans; permission requests out |
| Version marker | `io.modelcontextprotocol/protocolVersion` in `_meta`, `MCP-Protocol-Version` header | `A2A-Version` header, `Major.Minor` | `protocolVersion` integer in `initialize` |

They stack. An ACP agent is usually an MCP client too: the editor passes its MCP
servers in `session/new`. An A2A agent may use MCP for its own tools. A2A's v1
docs call the two complementary: MCP for tools and resources, A2A for agent-to-agent
coordination.

## Common mistakes

| Mistake | Instead |
|---|---|
| Probing an MCP server with `initialize` and concluding a 2026-07-28 feature is missing | A dual-era server answers `initialize` at 2025-11-25. Probe with `server/discover` and full `_meta` ([versions.md](mcp/references/versions.md)) |
| Building on `Mcp-Session-Id` or `Last-Event-ID` for a new MCP server | Both are gone in 2026-07-28. State goes in server-minted handles; a broken stream is re-sent as a new request ([transports.md](mcp/references/transports.md)) |
| Sending `elicitation/create` as a server-to-client request on 2026-07-28 | Return `resultType: "input_required"` with `inputRequests`; the client retries ([client-features.md](mcp/references/client-features.md)) |
| Checking `state === "input-required"` against an A2A 1.0 agent | 1.0 enums are `TASK_STATE_INPUT_REQUIRED`; roles are `ROLE_USER` ([tasks-and-messages.md](a2a/references/tasks-and-messages.md)) |
| Calling an A2A 1.0 agent without `A2A-Version: 1.0` | No version means 0.3; a 1.0-only agent answers `-32009` ([agent-card-and-bindings.md](a2a/references/agent-card-and-bindings.md)) |
| Returning an error from ACP `session/prompt` when the user cancels | Respond with `stopReason: "cancelled"` ([sessions-and-turns.md](acp/references/sessions-and-turns.md)) |
| Calling ACP `fs/*` or `terminal/*` without checking the client's capabilities, or on v2 | Check `clientCapabilities` in v1; v2 removed both ([tools-and-permissions.md](acp/references/tools-and-permissions.md)) |

## Add what you learn

When a protocol or an implementation surprises you, write it where the next agent
will look: a row in Common mistakes, a line on the matching page, or a new page in
the protocol's `references/` folder (under 300 lines, linked from its README and
from the table above). One or two lines each, and always how you know: **spec**
(section and version), **docs** (the page), or **tested** (what, which version, and
how). If sources disagree, say so on the page and name both. If you can't edit this
skill, tell the user what to add.
