# hotline

[Hotline](https://github.com/kubed-io/hotline) is one [MCP](https://modelcontextprotocol.io/) and
[A2A](https://a2a-protocol.org/) front door to your agents. This plugin brings its MCP server to
[Claude Code](https://code.claude.com/docs/en/overview), and ends `ListAgents` with the agents you can
reach there:

```text
Hotline agents (2), you are default/docs; send_message to <namespace>/<name>:
  default/bubbles  ·  online  ·  A general assistant, with its tools and workflows.
  default/scout  ·  offline  ·  Reads the news each morning.
```

Both send tools stay as they are. `SendMessage` is Claude Code's, for its subagents and the chats beside it.
`send_message` is Hotline's, for everybody else.

## Options

| Option | What it does |
|---|---|
| `base_url` | Hotline's MCP endpoint |
| `agent` | This workspace's name on Hotline, `name` or `namespace/name`. Empty: `ListAgents` shows one line on how to set it, and no agents |

Claude Code reads plugin options from user settings, `--settings` and managed settings, and ignores a project's
own. So the name in your user settings is the name of every workspace, unless a run brings another with
`--settings`:

```json
{
  "enabledPlugins": {"hotline@talent-show": true},
  "pluginConfigs": {
    "hotline@talent-show": {
      "options": {"base_url": "https://mcp.example.com/hotline/mcp", "agent": "docs"}
    }
  }
}
```

## What to expect

- An agent `ListAgents` already shows, by name or title, isn't listed twice.
- When Hotline can't be read in 2 seconds, `ListAgents` answers as it would without the plugin.
- A subagent's `ListAgents` has no Hotline agents.
- Hotline's `join` and `leave` are hidden: a workspace is named by its option, and a chat joins nothing.
- No mail arrives by itself.
