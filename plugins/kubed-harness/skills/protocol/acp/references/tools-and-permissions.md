# ACP tool calls, permissions, files and terminals

How an agent reports tool calls, asks the user before acting, and uses the editor's
files and terminals. Rules are **spec** ACP protocol version 1 (schema v1.36.1)
unless a line says otherwise. v2 removed the client file system and terminal
methods ([v2.md](v2.md)).

## Tool calls

**spec** ([tool calls](https://agentclientprotocol.com/protocol/v1/tool-calls))

The agent runs its tools itself and reports them through `session/update`:

```json
{"jsonrpc": "2.0", "method": "session/update", "params": {"sessionId": "sess_1", "update": {
  "sessionUpdate": "tool_call", "toolCallId": "call_001", "title": "Reading configuration file",
  "name": "read_file", "kind": "read", "status": "pending",
  "locations": [{"path": "/home/user/project/config.json"}]}}}
```

- `toolCallId` (unique in the session) and `title` are required. `kind` is one of
  `read`, `edit`, `delete`, `move`, `search`, `execute`, `think`, `fetch`,
  `switch_mode`, `other` (the default); clients use it for icons and display.
  `name` is informational and grants nothing.
- `status`: `pending` (input still streaming, or awaiting approval), `in_progress`,
  `completed`, `failed`.
- Updates are `tool_call_update` with `toolCallId` and only the fields that
  changed. Omitting `rawInput` or `rawOutput`, or sending `null`, leaves the value
  as it was.
- `content` items: `{"type": "content", "content": <content block>}`,
  `{"type": "diff", "path", "oldText", "newText"}` (`oldText` absent for a new
  file), `{"type": "terminal", "terminalId"}` to show a live terminal.
- `locations` (`path`, optional `line`) let the editor follow the agent through
  files.

## Asking permission

**spec** ([requesting permission](https://agentclientprotocol.com/protocol/v1/tool-calls#requesting-permission))

`session/request_permission` is a request from the agent to the client:

```json
{"jsonrpc": "2.0", "id": 5, "method": "session/request_permission", "params": {
  "sessionId": "sess_1",
  "toolCall": {"toolCallId": "call_001"},
  "options": [
    {"optionId": "allow-once", "name": "Allow once", "kind": "allow_once"},
    {"optionId": "allow-npm-test", "name": "Always allow `npm test` in this project", "kind": "allow_always"},
    {"optionId": "reject-once", "name": "Reject", "kind": "reject_once"}]}}
```

The client answers with the user's choice, or with cancelled:

```json
{"jsonrpc": "2.0", "id": 5, "result": {"outcome": {"outcome": "selected", "optionId": "allow-once"}}}
{"jsonrpc": "2.0", "id": 5, "result": {"outcome": {"outcome": "cancelled"}}}
```

- `toolCall` is a tool call update: it can carry the details (title, content, diff,
  locations) the user needs to decide.
- Option `kind`: `allow_once`, `allow_always`, `reject_once`, `reject_always`. It
  is a UI hint; the option's `name` says the scope.
- **The agent owns remembered decisions.** When the user picks `allow_always` or
  `reject_always`, the agent stores it, decides its scope (a tool, a command, a
  directory) and its lifetime, and simply doesn't ask again. The client doesn't
  keep a rule list for it.
- The client may answer automatically from user settings.
- **When the turn is cancelled, the client must answer every pending permission
  request with `cancelled`.** An agent must not read an outcome it doesn't
  recognise as approval.
- Security: clients describe the operation from `kind`, `locations` and content,
  show commands and paths in full, and treat `title` as the agent's words.
  Auto-approval must not rest on `title` or an option's `name`. The agent performs
  only what was approved and asks again if the command or target changes, and
  doesn't switch itself into a mode with less oversight.

The usual shape: report `tool_call` with `status: "pending"`, request permission,
on approval update to `in_progress`, run, update to `completed` or `failed`. v1
has no rejected status, so a rejected call is best closed as `failed` with content
saying why, and the model told (our reading; the spec doesn't say).

## File system

**spec** ([file system](https://agentclientprotocol.com/protocol/v1/file-system))

Lets the agent see the editor's view of files, unsaved changes included, and lets
the editor track the agent's edits. Only if the client declared
`clientCapabilities.fs.readTextFile` / `writeTextFile`; otherwise the agent must not
call them and reads the disk itself.

```json
{"jsonrpc": "2.0", "id": 3, "method": "fs/read_text_file", "params": {
  "sessionId": "sess_1", "path": "/home/user/project/src/main.py", "line": 10, "limit": 50}}
{"jsonrpc": "2.0", "id": 3, "result": {"content": "def hello_world():\n    ...\n"}}

{"jsonrpc": "2.0", "id": 4, "method": "fs/write_text_file", "params": {
  "sessionId": "sess_1", "path": "/home/user/project/config.json", "content": "{\"debug\": true}\n"}}
{"jsonrpc": "2.0", "id": 4, "result": {}}
```

- `path` is absolute; `line` is 1-based; `limit` is a line count.
- The client creates the file on write if it doesn't exist.
- Clients should check paths against the session's root set at the time of use, and
  ask the user before writing files that control execution or approval: version
  control hooks, editor or agent settings, MCP configuration.

## Terminals

**spec** ([terminals](https://agentclientprotocol.com/protocol/v1/terminals))

Only if the client declared `clientCapabilities.terminal: true`. The command runs in
the editor's environment, and the user can watch it.

| Method | Params | Result |
|---|---|---|
| `terminal/create` | `sessionId`, `command`, `args`, `env` (`[{name, value}]`), `cwd`, `outputByteLimit` | `terminalId`; returns at once, the command keeps running |
| `terminal/output` | `sessionId`, `terminalId` | `output`, `truncated`, `exitStatus` (`exitCode`, `signal`) once exited |
| `terminal/wait_for_exit` | `sessionId`, `terminalId` | `exitCode`, `signal` |
| `terminal/kill` | `sessionId`, `terminalId` | Kills the command, keeps the terminal |
| `terminal/release` | `sessionId`, `terminalId` | Kills if still running, frees everything; the id is then invalid |

- **The agent must call `terminal/release`** when it is done, after a kill too.
- With `outputByteLimit`, the client truncates from the start, at a character
  boundary, and reports `truncated: true`.
- Embed `{"type": "terminal", "terminalId": ...}` in a tool call's content to show
  live output; the client keeps showing it after release.
- A timeout is the agent's: create, race a timer against `wait_for_exit`, on expiry
  `kill`, read `output`, then `release`.
- On cancel, the agent may send `$/cancel_request` for its own outstanding
  `terminal/*` requests; that propagation is optional.

## MCP for the client's own tools

A client that wants to give the agent tools of its own (beyond files and terminals)
serves them as an MCP server and lists it in `session/new`'s `mcpServers`. An RFD
proposes carrying those MCP requests over the ACP connection itself.
**docs** ([architecture](https://agentclientprotocol.com/get-started/architecture),
[MCP-over-ACP RFD](https://agentclientprotocol.com/rfds/mcp-over-acp))
