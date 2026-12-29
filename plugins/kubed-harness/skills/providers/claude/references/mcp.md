# MCP

## Where a session's servers come from

| Source | Notes |
|---|---|
| `.mcp.json` in the project | Needs approval, or `enableAllProjectMcpServers: true`. `${VAR}` is expanded from the environment |
| The user config (`claude mcp add`) | In `.claude.json` under `CLAUDE_CONFIG_DIR` or the home directory |
| claude.ai connectors | Added on claude.ai, show up as `claude.ai <Name>`, tools `mcp__claude_ai_<Name>__…`. Can be disabled per project in `/mcp` |
| An enabled plugin's MCP servers | Load into the main session, for every conversation the plugin is on |
| `--mcp-config <file>` | Added to the above |
| An agent file's `mcpServers` | Only that agent ([agents.md](agents.md)) |

`claude mcp list` shows each server's status: connected, needs authentication,
or disabled for this project.

### `--strict-mcp-config`

Tested 2.1.316: the session gets **only** the `--mcp-config` servers. `.mcp.json`,
the user config and the claude.ai connectors are all gone. An agent's inline
`mcpServers` still connect for that agent; a name reference to a server strict
removed is silently missing. Without strict, `--mcp-config` adds to everything
else. kubed-io/actions' issue-agent merges into one file because
claude-code-action keeps only the last of several `--mcp-config` flags.

## Server entry keys worth knowing

| Key | Does |
|---|---|
| `headers` | Static headers. `${VAR}` expands |
| `headersHelper` | A command whose stdout is a JSON object of headers, e.g. `{"Authorization": "Bearer …"}`. Good for client-credentials tokens in CI |
| `oauth: {clientId, callbackPort}` | OAuth with a fixed client and callback port. A non-interactive session can't sign in: the server shows `needs-auth` and its tools are missing |
| `alwaysLoad: true` | Startup waits for this server (capped at 5 s, tested 2.1.270), **and** every one of its tools is in every prompt, never deferred behind tool search, unless the server marks a tool `_meta["anthropic/alwaysLoad"]: false` (2.1.332's own schema text). Don't use it to make a server's resources ready for a mod: a mod can wait for `ListMcpResourcesTool` ([hooks.md](hooks.md)) |

## Instructions

A server's `instructions` (from `initialize`) go into the main session's system
prompt and survive compaction; resource reads don't. Claude Code cuts them at
**4,096 characters** (`CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH` changes it). A
gateway that merges several servers merges their instructions into one budget,
and whatever comes last is cut first. A subagent may not see them at all
([agents.md](agents.md)).

## Tools, resources, prompts

| Primitive | In Claude Code |
|---|---|
| Tools | `mcp__<server>__<tool>`; spaces and dots in the server name become `_`. Most are **deferred**: only names are listed until `ToolSearch` (`select:<name>`) loads the schema |
| Resources | Read through the built-ins `ListMcpResourcesTool`, `ReadMcpResourceTool`, `ReadMcpResourceDirTool` (deferred). Directory listing needs server support; FastMCP has none |
| Prompts | Slash commands `/mcp__<server>__<prompt>` ([prompts.md](prompts.md)) |

A plugin's `.mcp.json` servers are `plugin:<plugin>:<key>`, their tools
`mcp__plugin_<plugin>_<key>__<tool>`, and an allow rule is `mcp__plugin_<plugin>_<key>__*`
([plugins.md](plugins.md)). **tested** 2.1.341

A binary resource isn't inlined: `ReadMcpResourceTool` answers `{ contents: [{ uri, mimeType,
blobSavedTo: "<session>/tool-results/mcp-resource-….bin", text: "[Resource from <server> at <uri>]
Binary content (<mime>, <size>) saved to <path>" }] }`. kb serves extensionless scripts as
`application/octet-stream`, so they come back this way; read `blobSavedTo`, not `text`. **tested**
2.1.332

The resource tools are built-ins, so a **background subagent doesn't have
them**. On 2.1.332 it had none, named in its `tools` or not, interactive and `-p`; a foreground one had them every time. 2.1.323 with them named worked (**tested**). Anything a subagent must
read should be a tool ([agents.md](agents.md)).

`ListMcpResourcesTool` answers "No resources found" both for a server with no
resources and for one whose listing hasn't come in yet: under `-p` a gateway's
listing (agentgateway, kb's targets) arrived 0.5–1.7 s after it connected.
A server's `resources/list` is all it shows, so resources a server leaves unlisted
(kubed-mcp's `agent://`) are read by URI. **tested** 2.1.332

## The names our servers go by

An agent's `tools` names an MCP tool in full, so it only finds a server that has the name below.
A workspace that names a server otherwise changes the list in its own copy of the agent.

| Server | Name in `.mcp.json` | Its tools | Relied on by |
|---|---|---|---|
| [draw.io editor](https://github.com/lgazo/drawio-mcp-server), the key in its README | `drawio` | `mcp__drawio__…` | modeling's and drawio's `diagrammer` |
| Lucid, your own entry | `lucid` | `mcp__lucid__…` | modeling's `diagrammer` |
| Lucid, the claude.ai connector | nobody chooses it | `mcp__claude_ai_Lucid__…` | modeling's `diagrammer` |
| selenium-flow | `selenium-flow` | `mcp__selenium-flow__…` | kubed-runner; its own `explorer` uses bare names |
| kb's libraries | the library's name | resources | kubed-runner |
| `jina`, `grafana`, `kubernetes`, `project-docs`, `hotline` | the same | `mcp__<name>__…` | kubed-runner |
| the job's own server | `agent-flow` | `mcp__agent-flow__…` | kubed-runner |
| one that a plugin brings | nobody chooses it | `mcp__plugin_<plugin>_<key>__…` | kubed-runner, hotline |
| kb-agents' copies of the resource built-ins | nobody chooses it | `mcp__kb-agents__read_resource`, `…__list_resources` | every agent that reads resources |

Lucid's public README gives the key `Lucid Software`, which makes `mcp__Lucid_Software__…`: pasted
as it is, an agent here gets no Lucid tool until the entry is renamed `lucid`.

## Skills served over MCP

A server can serve skills as resources (`skill://<library>/<name>/SKILL.md`), as
kubed-io/mcp-kb does. From 2.1.331 Claude Code loads such skills itself, as `<server>:<skill>`, in the
terminal, the desktop app and the VS Code extension. Under `-p` it doesn't, and on Team and Enterprise
plans not for a directly connected server unless managed settings turn it on; there a Skill call
that starts with a connected server's name is answered "On the Team and Enterprise plans …", also for a
name that nobody serves (**docs** `mcp`; the default changes on 2027-01-21). Read as plain resources they work everywhere:

| Reader | Works |
|---|---|
| The main session | Yes, with `ReadMcpResourceTool`. Instructions that name the index help it start |
| A foreground subagent | Yes, deferred: `ToolSearch` loads `ReadMcpResourceTool` (**tested** 2.1.332) |
| A background subagent | No, whatever its `tools` says. Give it a tool that reads: a mod's `$.tool.register` wrapper of `ReadMcpResourceTool` on the session's connection (kb-agents' `read_resource`). An inline server in tools mode also works but needs the server's URL; kubed-io agents never use one |
| A client without resources (n8n, claude.ai) | Tools mode again |
| Behind a multiplexing gateway (agentgateway) | Resource URIs are rewritten to `<target>+<uri>` and bare ones refused. Tools mode, or a resource prefix the server applies itself. kb's skills list in path form instead (`skill://kb/drawio/…`), while its agents read as `kb+agent://drawio/…` (**tested** 2.1.332) |

## Long-running work

**docs** (`mcp`, Claude Code 2.1.316; MCP spec 2026-07-28):

- **No monitors in MCP.** A plugin monitor (`monitors/monitors.json`) is a shell
  command whose output reaches Claude as notifications. It is interactive only, and
  never starts under `-p`.
- **MCP tasks** ([docs](https://code.claude.com/docs/en/mcp#mcp-tasks-that-run-on-the-server), read 2026-12-26):
  - **What it is.** The tasks extension, `io.modelcontextprotocol/tasks`. In
    2025-11-25 tasks were core and experimental; in 2026-07-28 they are an
    extension.
  - **How it runs.** A server answers `tools/call` with `resultType: "task"`, and decides so call by
    call. Claude Code then polls `tasks/get`, may send `tasks/cancel`, and doesn't use `tasks/result`,
    `tasks/list` or `notifications/tasks`.
  - **What a call needs.** An HTTP, stdio or claude.ai connector server connected on revision
    2026-07-28 (so not `MCP_SDK_GENERATION=v1`), and a call from the main conversation. A subagent the
    main conversation started also gets them, if it is no fork and the server isn't from its own file:
    2.1.331+, interactive terminal; it waits for the result.
  - **Where it works.**

    | Session | MCP tasks |
    |---|---|
    | Interactive terminal | 2.1.304+; with feature-flag fetching off, 2.1.317+ |
    | VS Code, the desktop app's local sessions | 2.1.331+, with feature-flag fetching |
    | Agent SDK, `claude -p --input-format stream-json` | With `CLAUDE_AUTO_BACKGROUND_TASKS=1`, and the input kept open until the task ends. Feature-flag fetching must be on |
    | One-shot `claude -p "…"` | None |
    | Cloud sessions | claude.ai connectors only: a server from `.mcp.json` or a plugin gets none |

  - **Turned off by** `CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS=0` or `CLAUDE_CODE_DISABLE_MCP_TASK_BACKGROUND=1`:
    in a terminal Claude then waits for the result; elsewhere the call may be no task at all.
  - **Time.** In the background a task has no Claude Code limit by default. The tool call limits hold
    until the server answers with the task, and for all of it when Claude waits.
  - **A task that asks** (`input_required`) opens a dialog in a terminal, and in VS Code can from 2.1.346.
    In `claude -p` and Agent SDK sessions Claude Code asks the server to cancel the task.
  - **Leaving.** After `/clear` the result arrives in the current conversation. A resumed session
    follows its tasks again, a new, forked or one-shot one doesn't. A task moves with a session sent to
    the background (2.1.330+) only if its server is remote and has no `headers` or `headersHelper`.
- **Plain long calls.** A main-conversation call past two minutes moves to
  `/tasks` (`CLAUDE_CODE_MCP_AUTO_BACKGROUND_MS`). `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1`
  turns that off, and issue-agent sets it. Progress notifications keep a call
  alive against the idle timeout, not the wall-clock one.
- **Watching data.** Claude Code acts on `list_changed`. Its docs never mention
  `resources/subscribe` / `notifications/resources/updated`, so assume they're not
  used until tested.
- **A hook can start a `Monitor` under `-p`** (the "never starts under `-p`" above is about
  plugin `monitors/monitors.json`, not tested): see [hooks.md](hooks.md). **tested** 2.1.345
- **No-plugin Hotline `send_message`, a reply that comes late.** The send comes back at once as
  `state: working` with a resource link `a2a://tasks/<id>`; when the receiver replies later, nothing
  reaches the model. Reading `a2a://tasks/<id>?wait=30` (and the bare URI) with
  `ReadMcpResourceTool` gives `completed` and the reply, so a session can read its own send's task.
  Without `CLAUDE_AUTO_BACKGROUND_TASKS=1` the send is a plain call. With it (stream-json) Claude
  Code ran it as an `mcp_task` (`task_started`, `task_type: mcp_task`) that ended as soon as the
  server answered, its notification carrying the same `still working` link, not the reply. A
  session with no member has no inbox of its own: nothing delivers mail sent to it. **tested**
  2.1.345 (`-p`, stream-json, haiku, `--mcp-config` with `Hotline-Agent`)
- **Why a plugin's registered tool can't be an MCP task.** `ToolSpec` (what `$.tool.register`
  takes) has `name`, `description`, `inputSchema`, `isDeferred`, `isReadOnly`,
  `isConcurrencySafe`, `isDestructive`, `runsCode`, `searchHint`, `whenToUse`, `title`, and no task
  field; the answer is the `tool.run` hook's `{ result }` (a string). `$.tool.call` is "the event
  `tool.call`, the same call the engine makes for the model's tool calls", and its input type carries no task
  augmentation (no `task`/`taskSupport` anywhere in the 2.1.345 `claude-code.d.ts`). The tool is
  served over loopback HTTP (`127.0.0.1:<port>/<plugin>`). Read from the types, not a wire capture.

## Probe a server by hand

```bash
U='http://server.example.svc:8000/mcp'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')
curl -sS -D headers.txt "${H[@]}" "$U" -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"0"}}}'
SID=$(grep -i mcp-session-id headers.txt | awk '{print $2}' | tr -d '\r')
curl -sS "${H[@]}" -H "Mcp-Session-Id: $SID" "$U" -d '{"jsonrpc":"2.0","method":"notifications/initialized"}'
curl -sS "${H[@]}" -H "Mcp-Session-Id: $SID" "$U" -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
```

Replies arrive as server-sent events: take the `data: ` line. The `initialize`
reply shows the capabilities and the instructions exactly as Claude Code gets
them. Time `tools/list`, `resources/list` and `prompts/list` when something is
missing from a session ([prompts.md](prompts.md)).

## `claude mcp serve`

Claude Code as an MCP server: **tools only** (no resources, no prompts), and no
model. `Bash`, `Read`, `Write` really run, with no approval prompt, so never
expose it. `Skill` and `Agent` are stubs. To run an agent, use `claude -p`.
(Tested 2.1.220.)
- **A library address takes no query.** An inbox's `a2a://inbox/nxt_<grant>?wait=5` answered
  "a library address takes no query" (the error quotes the grant); reads of the grant on an empty
  inbox answered in about 40 ms, so poll with backoff. **tested** 2.1.345
