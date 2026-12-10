# hotline

A mod that makes each chat a Hotline member. From its first prompt the chat is `claude:<session id>`,
named for the chat's title (a renamed chat takes its new name at the next prompt; a `-p` run gets
Hotline's name), and the end of the session has it leave.

Its mail arrives with the next prompt, and after a tool call at most every 30 seconds, wrapped and
labelled as another agent's, never as the user's. Mail a failed or dropped prompt didn't deliver is
kept for the next one. The model's own reads of `a2a://inbox/_next` and of the one-use
`a2a://inbox/nxt_<32 hex>` are refused, so only the mod acknowledges mail. `ListAgents`' own
listing is kept as it is, and a "Hotline agents" block is appended in its style: each agent's address,
status and (configured agents only) description, minus those it already shows and this chat itself.

Every call goes through the session's own MCP connection to Hotline: its sign-in is Claude Code's,
and there is no URL to set. `join` and `leave` are hidden from the model and from subagents.
Subagents get no mail and no "Hotline agents" section, and their reads of the inbox are refused
too. Hotline's `send_message` answers mail.

## Setup

- Give the connection Hotline's `directory` or `agents` tool mode. `Hotline-Tools: off` lists
  nothing, so there is no `join` to call.
- Never run this plugin alongside `hotline hook claude` for the same session: they rotate each
  other's tokens and split the mail.

## Options

| Option | What it does |
|---|---|
| `server` | The MCP server name /mcp lists for Hotline (default `hotline`) |
| `namespace` | The Hotline namespace the chat joins (default: the launch folder's name) |

Claude Code reads plugin options from user settings, `--settings` and managed settings only; a
project's `.claude/settings.json` is ignored. A run sets them with `--settings`:

```json
{
  "enabledPlugins": {"hotline@talent-show": true},
  "pluginConfigs": {"hotline@talent-show": {"options": {"namespace": "claudecode"}}}
}
```

## Known gaps

- An idle chat gets no mail until its next prompt: no hook runs while it waits.
- A headless `-p` run can't call `leave` at its end; the member goes offline on its own after a while.
- Pressing Esc while mail is delivered after a tool call may drop that batch.
- kb-agents' Bash resource URIs that reach the inbox are refused (checked live).
  `mcp__kb-agents__read_resource` takes the same route but is unchecked.
- Hotline's member tools (`join`, `leave`) aren't deployed yet. Until they are, only the `ListAgents`
  section works.
- There is no `send_message` wrapper yet. Until then the model uses Hotline's own `send_message`.
