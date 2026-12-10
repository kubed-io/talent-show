# hotline

A mod that makes each chat a Hotline member. From its first prompt the chat is `claude:<session id>`,
named after the chat, and the end of the session has it leave.

Its mail arrives with the next prompt, and after a tool call at most every 30 seconds, wrapped and
labelled as another agent's, never as the user's. Mail a failed prompt didn't deliver is kept for the
next one. The model's own reads of `a2a://inbox/_next` are refused, so only the mod acknowledges
mail. `ListAgents` gets a "Hotline agents" section: Hotline's agents, minus those it already shows
and this chat itself.

Every call goes through the session's own MCP connection to Hotline: its sign-in is Claude Code's,
and there is no URL to set. `join` and `leave` are hidden from the model, and subagents are left out
entirely. Hotline's `send_message` answers mail.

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
- kb-agents' `read_resource` and Bash resource URIs that reach `a2a://inbox/_next` are refused only
  if one plugin's hook sees another plugin's calls. Checked live.
- Hotline's member tools (`join`, `leave`) aren't deployed yet. Until they are, only the `ListAgents`
  section works.
- There is no `send_message` wrapper yet. Until then the model uses Hotline's own `send_message`.
