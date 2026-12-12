# hotline

Brings Hotline's MCP server, and one `SendMessage` that reaches both Claude Code's agents and
Hotline's (`<namespace>/<name>`): replies come back as its result, and a send from a joined chat
goes out as that chat's member, so answers land in its inbox.

A mod that makes each chat a Hotline member. From its first prompt the chat is `claude:<session id>`,
named for the chat's title (a renamed chat takes its new name at the next prompt; a `-p` run gets
Hotline's name), and the end of the session has it leave.

In an interactive or stream-json chat, an idle chat wakes on Hotline mail and late replies: they
arrive as notifications of one background task, "Hotline mail and replies for this chat", which you
can stop (mail then comes with prompts until the next session). A reply slower than 10 seconds comes
later the same way. A plain `-p` run delivers as before.

Its mail arrives with the next prompt, and after a tool call at most every 30 seconds, wrapped and
labelled as another agent's, never as the user's. Mail a failed or dropped prompt didn't deliver is
kept for the next one. The model's own reads of `a2a://inbox/_next` and of the one-use
`a2a://inbox/nxt_<32 hex>` are refused, so only the mod acknowledges mail. `ListAgents`' own
listing is kept as it is, and a "Hotline agents" block is appended in its style: each agent's address,
status and (configured agents only) description, minus those it already shows and this chat itself.

Every call goes through the plugin's own MCP connection to Hotline, signed in by Claude Code.
Hotline's `join`, `leave` and `send_message` are hidden from the model and from subagents, and
the built-in `SendMessage` from the main loop. Subagents get no mail and no "Hotline agents"
section, and their reads of the inbox are refused too; they keep the built-in for local agents,
and their Hotline sends go out as the chat's member. `SendMessage` answers mail. A call is
allowed only as far as the call it makes would be.

## Setup

- Set `base_url` to your Hotline's MCP endpoint.
- Allow `mcp__hotline__SendMessage` (and `mcp__plugin_hotline_a2a__*` for any Hotline tool
  the model may call) in your permission rules.
- Remove any MCP server of your own named `hotline`: with one, `SendMessage` can't register and
  the built-in and Hotline's `send_message` stay as they are.
- Never run this plugin alongside `hotline hook claude` for the same session: they rotate each
  other's tokens and split the mail.

## Options

| Option | What it does |
|---|---|
| `base_url` | Hotline's MCP endpoint (default `https://mcp.example.com/hotline/mcp`) |
| `agent` | The `Hotline-Agent` a send names before the chat has joined (default empty: anonymous) |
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

- A plain `-p` run gets no mail until its next prompt: nothing wakes it while it waits.
- A headless `-p` run can't call `leave` at its end; the member goes offline on its own after a while.
- Pressing Esc while mail is delivered after a tool call may drop that batch.
- A stream-json run whose input closes keeps its events watch and doesn't exit until it is killed:
  no hook says the input ended. A VS Code chat's close ends the process, which cleans up.
- kb-agents' Bash resource URIs that reach the inbox are refused (checked live).
  `mcp__kb-agents__read_resource` takes the same route but is unchecked.
- `SendMessage` carries the built-in's description as of Claude Code 2.1.341. When the session's
  built-in reads otherwise, it carries a short summary instead.
