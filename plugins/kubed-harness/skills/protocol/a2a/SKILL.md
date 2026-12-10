---
name: a2a
description: "Use when an agent hands work to another agent it doesn't run: publishing an Agent Card, calling a remote A2A agent, or building a server that tracks tasks, messages and artifacts for its callers (A2A 1.0)."
---

# A2A, Agent2Agent

Read this when an agent hands work to another agent it doesn't run: you publish an
Agent Card, call a remote agent, or build a server that tracks tasks for callers.
A2A is a Linux Foundation project started by Google. The spec is
[a2a-protocol.org/latest/specification](https://a2a-protocol.org/latest/specification/),
its source and the normative `specification/a2a.proto` are in
[a2aproject/A2A](https://github.com/a2aproject/A2A), and SDKs (Python `a2a-sdk`,
JS, Java, Go, .NET) are in the same org.

## Where things stand

| Release | Date | Notes |
|---|---|---|
| **v1.0.1** | 2026-05-28 | Current. Patch: prefer `application/a2a+json` in the HTTP binding, error and `TaskStatus` fixes |
| v1.0.0 | 2026-03-12 | First stable. Renamed every method and enum, unified `Part`, `supportedInterfaces`, signed cards, multi-tenancy |
| v0.3.0 | 2025-07-30 | Still common in older SDKs and articles: `message/send`, `kind` discriminators, lowercase states |

**spec** ([releases](https://github.com/a2aproject/A2A/releases)). The protocol
version on the wire is `Major.Minor`: `1.0`. Patch numbers never go in requests or
cards.

## The model in one paragraph

A client sends a **Message** (`role` `ROLE_USER`, one or more **Parts**). The agent
answers with either a Message (a quick reply, no tracking) or a **Task**: an id,
a `contextId` grouping related work, a `status` with a `state`, `artifacts` (the
outputs, made of Parts) and optional `history`. The task moves through states until
a terminal one. The client follows it by polling `GetTask`, by streaming
(`SendStreamingMessage`, `SubscribeToTask`), or by a **push notification** webhook.
Everything the agent offers is described in its **Agent Card**, a JSON document at
`/.well-known/agent-card.json`. **spec** (v1.0.1, sections 2.2 and 3)

## Pages

| Topic | Read |
|---|---|
| Tasks and states, multi-turn, messages, parts, artifacts, streaming, push notifications | [tasks-and-messages.md](references/tasks-and-messages.md) |
| Agent Card and discovery, the three bindings, methods, `A2A-Version`, auth, errors, extensions, moving from 0.3 | [agent-card-and-bindings.md](references/agent-card-and-bindings.md) |

## A2A and MCP

| | MCP | A2A |
|---|---|---|
| The other side is | A server of tools, resources and prompts that the model calls | An agent with its own model, judgement and state |
| Unit of work | A tool call, usually short; tasks are an extension | A task with a lifecycle, often long, possibly needing more input or auth |
| Discovery | `server/discover`, `tools/list` | The Agent Card and its `skills` |
| Who decides how | The calling model picks the tool and its arguments | The remote agent decides how to do the task |

A2A's v1 docs call them complementary: MCP for tool and resource integration, A2A
for coordination between agents. An agent can be both: an A2A server outside, an
MCP client inside. A gateway can front both (agentgateway has `a2a` and `mcp`
backends). One bridge in the other direction exists in our stack: Hotline serves
each agent as an A2A endpoint and as MCP tools on the same app.

"ACP" in older A2A material means IBM's Agent Communication Protocol, which merged
into A2A in 2025. It is unrelated to the Agent Client Protocol in
[../acp/SKILL.md](../acp/SKILL.md).

## Minimal call

**spec** (v1.0.1, sections 9.1, 9.4.1 and 3.6.1)

```bash
curl -sS https://agent.example.com/.well-known/agent-card.json | jq '.supportedInterfaces'
curl -sS https://agent.example.com/a2a/v1 \
  -H 'Content-Type: application/json' -H 'A2A-Version: 1.0' \
  -H 'Authorization: Bearer <token>' \
  -d '{"jsonrpc":"2.0","id":1,"method":"SendMessage","params":{"message":{"messageId":"msg-1","role":"ROLE_USER","parts":[{"text":"What is the weather in Oslo?"}]}}}'
```

The URL is the `url` of the card's first interface whose `protocolBinding` you
speak. The result is `{"task": {...}}` or `{"message": {...}}`.

## Common mistakes

| Mistake | Instead |
|---|---|
| 0.3 names against a 1.0 agent: `message/send`, `"kind": "text"`, `"state": "completed"`, `"role": "user"` | `SendMessage`, `{"text": ...}`, `"TASK_STATE_COMPLETED"`, `"ROLE_USER"` |
| No `A2A-Version` header | An empty version means 0.3; a 1.0-only agent answers `-32009` `VersionNotSupportedError` |
| Waiting for `"final": true` on a stream | 1.0 has no `final` flag. The stream closes at a terminal or interrupted state |
| Following up on an `input-required` task with a fresh message | Send the same `taskId` (and `contextId`) in the new message |
| Sending more input to a completed task | Terminal tasks take no messages (`-32004`). Start a new task in the same `contextId`, with `referenceTaskIds` |
| Putting results in agent Messages | Results go in Artifacts; Messages are for talk and status |
| Reading `agentCard.url` | 1.0 cards have `supportedInterfaces[]`, each with `url`, `protocolBinding`, `protocolVersion` |
