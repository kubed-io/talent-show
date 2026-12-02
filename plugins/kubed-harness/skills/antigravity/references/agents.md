# Subagents & Conversations

How Antigravity spawns subagents, runs `/swarm`, and exposes local conversation
metadata via `ConversationService`. **docs** (`conversations/SKILL.md`, live tool schemas)

## Built-in subagent tools

Available subagent types (`self`, `research`, `browser`, `image-generator`, plus
configured custom agents) are injected into the prompt; there is no `ListAgents` tool.

| Tool | What it does |
|---|---|
| `define_subagent` | Registers a transient subagent type in memory (`Name`, `Description`, `SystemPrompt`, plus coarse booleans `EnableMCPTools`, `EnableWriteTools`, `EnableSubagentTools`) |
| `invoke_subagent` | Spawns an async background subagent (`TypeName`, `Role`, `Prompt`, `Model`, `Workspace: inherit \| branch \| share`) and returns its `conversationId` |
| `manage_subagents` | `list` active direct subagents (`conversationId` + live state), `kill`, `kill_all` |
| `send_message` | Sends a message to another agent by `conversationId` ("such as a subagent or a peer") |
| `swarm` | Shared-board multi-agent coordination (`add`, `status`, `models`, `model`, `kill`, `title`) — only when the user invokes `/swarm` or an active swarm exists |

## Local `ConversationService` API

Shell commands receive `ANTIGRAVITY_LS_ADDRESS` (`host:port`), `ANTIGRAVITY_CSRF_TOKEN`,
`ANTIGRAVITY_CONVERSATION_ID`, and (when in a project) `ANTIGRAVITY_PROJECT_ID`.
Endpoints are Connect HTTP+JSON `POST http://$ANTIGRAVITY_LS_ADDRESS/product.v1.ConversationService/<Method>`
with `Content-Type: application/json`, `Connect-Protocol-Version: 1`, and
`x-antigravity-csrf-token: $ANTIGRAVITY_CSRF_TOKEN`. **docs** (`conversations/SKILL.md`)

| Method | Useful fields |
|---|---|
| `GetConversation` | `id`, `annotations.title`, `annotations.tags`, `state.summary` (display fallback when title empty), `state.runState` (`RUN_STATE_IDLE` \| `RUN_STATE_RUNNING` \| `RUN_STATE_CANCELLING`) |
| `ListConversations` | Lists interactive conversations (filterable by `projectId`, `parentConversationId`, `tags`, `includeArchived`) |
| `UpdateConversation` | Programmatically sets `annotations.title`, `tags`, `pinned`, `starred`, `archived`, `conversationGroupId` |
| `CreateConversation` | Creates a new conversation with optional `title`, `model`, `tags`, `projectId` and initial `prompt` |
| `DeleteConversation` | Permanently deletes a conversation |

## Open checks (to test)

- Does `send_message(Recipient, Message)` accept an unrelated top-level chat's `conversationId` discovered via `ListConversations`, or only descendant/swarm agents?
- How do file-based custom agents (`.agents/agents/*.md`) compare to `define_subagent` for per-subagent MCP server scoping and model allowlists?

## Gotchas

- `ConversationService` has no `SendMessage` method—it can create a new chat with a prompt, not message an existing top-level chat. **docs**
- Subagents defined via `define_subagent` only get coarse capability toggles (`EnableMCPTools`, `EnableWriteTools`, `EnableSubagentTools`), not per-tool or per-server allowlists. **docs**
- Calling `ConversationService` from a sandboxed shell may be blocked by the sandbox HTTP allowlist and require running outside the sandbox. **docs**
