# ACP sessions and prompt turns

From the first `initialize` to the end of a turn: capabilities, auth, sessions,
the prompt turn and its `session/update` stream, stop reasons, cancelling, errors.
Rules are **spec** ACP protocol version 1 (schema v1.36.1,
[protocol/v1](https://agentclientprotocol.com/protocol/v1/overview)) unless a
line says otherwise. v2 differences are in [v2.md](v2.md).

## The connection

- The client spawns the agent and speaks newline-delimited JSON-RPC 2.0 on its
  stdin and stdout, UTF-8, no embedded newlines. The agent logs to stderr only.
  stdio is the only standard transport; a Streamable HTTP and WebSocket transport
  is an RFD. **spec** ([transports](https://agentclientprotocol.com/protocol/v1/transports))
- Both sides send requests: the client calls `session/*`, the agent calls
  `session/request_permission`, `fs/*`, `terminal/*` and `elicitation/create` back.
  Each side picks its own request ids, so the same id can be in flight both ways.
- Paths are absolute everywhere. Line numbers are 1-based.

## Initialize

```json
{"jsonrpc": "2.0", "id": 0, "method": "initialize", "params": {
  "protocolVersion": 1,
  "clientCapabilities": {"fs": {"readTextFile": true, "writeTextFile": true}, "terminal": true},
  "clientInfo": {"name": "my-editor", "title": "My Editor", "version": "1.0.0"}}}
```

```json
{"jsonrpc": "2.0", "id": 0, "result": {
  "protocolVersion": 1,
  "agentCapabilities": {"loadSession": true,
    "promptCapabilities": {"image": true, "audio": false, "embeddedContext": true},
    "mcpCapabilities": {"http": true, "sse": false}},
  "agentInfo": {"name": "my-agent", "version": "0.4.0"},
  "authMethods": []}}
```

- The client sends the latest version it supports; the agent answers with that one,
  or the latest it supports. A client that can't speak the answer closes the
  connection and tells the user.
- Every capability is optional, and anything omitted is unsupported. Don't send
  what the peer didn't declare: no image content without
  `promptCapabilities.image`, no `fs/read_text_file` without `fs.readTextFile`.
- Client capabilities also include `auth.terminal`, `elicitation` (modes; unlike
  MCP, `{}` advertises none), `plan`, `subagents`, `session.notices`,
  `session.compaction`. Agent capabilities include `sessionCapabilities` (`resume`,
  `close`, `list`, `additionalDirectories`, `systemPrompt`) and
  `agentCapabilities.auth.logout`.
- Custom capabilities go in `_meta`.
- Before `initialize`, any other request is `-32600`.

### Authentication

**spec** ([authentication](https://agentclientprotocol.com/protocol/v1/authentication)).
The agent lists `authMethods`. Type `agent` (the default) is a flow the agent runs
itself, started by `authenticate` with a `methodId`; type `terminal` asks the
client to run the agent's command in an interactive terminal (only if the client
declared `auth.terminal`). Until it is done, `session/new` may fail with `-32000`
Authentication required. `logout` exists when the agent declares
`auth.logout`.

## Sessions

**spec** ([session setup](https://agentclientprotocol.com/protocol/v1/session-setup))

```json
{"jsonrpc": "2.0", "id": 1, "method": "session/new", "params": {
  "cwd": "/home/user/project",
  "mcpServers": [{"name": "filesystem", "command": "/usr/local/bin/mcp-fs", "args": ["--stdio"], "env": []}]}}
```

Answer: `{"sessionId": "sess_abc123def456"}`, plus optional modes and config
options.

| Method | When allowed | Does |
|---|---|---|
| `session/new` | Always | New conversation in `cwd`, connecting the listed MCP servers |
| `session/load` | `agentCapabilities.loadSession` | Restores a session and **replays the whole conversation** as `session/update` notifications, then answers |
| `session/resume` | `sessionCapabilities.resume` | Restores without replaying anything |
| `session/close` | `sessionCapabilities.close` | Cancels ongoing work as `session/cancel` would, then frees the session |
| `session/list`, `session/delete`, `session/set_title` | Their capabilities | Session history management |
| `session/set_mode`, `session/set_config_option` | Modes or config options offered | Switch mode (ask, code, ...) or a config value |

- `cwd` must be absolute, is the session's base whatever directory the agent was
  started in, and with `additionalDirectories` forms the root set that tool file
  access should stay inside. The root set only confines shell commands if a sandbox
  enforces it.
- MCP servers: every agent must support stdio entries (`name`, `command` as an
  absolute path, `args`, `env`). HTTP (`type: "http"`, `url`, `headers`) and SSE
  entries only when `mcpCapabilities` says so; new agents should support HTTP.
- On `load` and `resume` the client sends `cwd` and the MCP servers again.

## The prompt turn

**spec** ([prompt turn](https://agentclientprotocol.com/protocol/v1/prompt-turn))

1. The client sends `session/prompt` with `sessionId` and `prompt`, an array of
   content blocks (`text`, `image`, `audio`, `resource` embedded, `resource_link`),
   limited by `promptCapabilities`. Text and resource links are always allowed.
2. The agent streams `session/update` notifications, each
   `{"sessionId", "update": {"sessionUpdate": <kind>, ...}}`:

| `sessionUpdate` | Carries |
|---|---|
| `agent_message_chunk`, `agent_thought_chunk`, `user_message_chunk` | One content block each; replays use the user kind |
| `tool_call`, `tool_call_update` | Tool activity ([tools-and-permissions.md](tools-and-permissions.md)) |
| `plan` | The full list of plan entries (`content`, `priority`, `status`); each update replaces the whole plan |
| `available_commands_update` | Slash commands the agent offers |
| `current_mode_update`, `config_option_update` | Mode or option changed |
| `session_info_update`, `usage_update` | Title and timestamps; context use and cost |
| `notice`, `compaction_update`, `subagent_update`, `session_message` | Only if the client declared `session.notices`, `session.compaction` or `subagents` |

3. Tool calls run, with permission requests as needed, and the model continues
   until it stops.
4. The agent **responds to `session/prompt`** with a `stopReason`. That response is
   the end of the turn.

| `stopReason` | Meaning |
|---|---|
| `end_turn` | The model finished without asking for more tools |
| `max_tokens` | Token limit reached |
| `max_turn_requests` | Too many model requests in one turn |
| `refusal` | The agent refuses to go on |
| `cancelled` | The client cancelled |

Updates are not limited to turns: an agent may send commands right after
`session/new`, and `session/load` replays history the same way.

## Cancelling

```json
{"jsonrpc": "2.0", "method": "session/cancel", "params": {"sessionId": "sess_abc123def456"}}
```

- `session/cancel` is a **notification**: no id, no response of its own.
- The client should mark the turn's unfinished tool calls `cancelled` right away,
  and **must answer every pending `session/request_permission` with
  `{"outcome": {"outcome": "cancelled"}}`**.
- The agent stops model requests and tool calls as soon as it can, may still send
  `session/update` notifications, sends them all before it answers, and then
  **answers the original `session/prompt` with `stopReason: "cancelled"`**.
- LLM client libraries throw on abort. The agent must catch that and return
  `cancelled`, not an error: clients show unknown errors to the user, and a cancel
  isn't one.
- The client should still accept tool call updates that arrive after it sent the
  cancel.

General cancellation of any request is `$/cancel_request` with the request id: the
receiver may stop, and must still answer the original request, either normally
(`cancelled` stop reason or outcome) or with error `-32800`. Internal cancellations
(the editor closes, a context limit) should answer `-32800` too.
**spec** ([cancellation](https://agentclientprotocol.com/protocol/v1/cancellation))

## Errors

**spec** ([errors](https://agentclientprotocol.com/protocol/v1/error))

| Code | Meaning |
|---|---|
| `-32700`, `-32600`, `-32601`, `-32602`, `-32603` | Standard JSON-RPC; `-32600` also for any request before `initialize` |
| `-32800` | Request cancelled |
| `-32000` | Authentication required |
| `-32002` | Resource not found: a session, a file |

v2 states two framing rules outright (request ids are a string or integer, never
`null`; no JSON-RPC batches). Keeping to them on v1 costs nothing and makes a
later move to v2 easier.
