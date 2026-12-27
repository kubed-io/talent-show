# hotline

[Hotline](https://github.com/kubed-io/hotline) is one [MCP](https://modelcontextprotocol.io/) and
[A2A](https://a2a-protocol.org/) front door to your agents. This plugin brings its MCP server to
[Claude Code](https://code.claude.com/docs/en/overview) under your project's name, and ends `ListAgents` with
your mail and the agents you can reach:

```text
Hotline agents (2), you are default/docs, 1 message waiting at a2a://inbox/next; send_message to <namespace>/<name>:
  default/bubbles  ·  online  ·  A general assistant, with its tools and workflows.
  default/scout  ·  offline  ·  Reads the news each morning.
```

Both send tools stay as they are. `SendMessage` is Claude Code's, for its subagents and the chats beside it.
`send_message` is Hotline's, for everybody else.

## Your name

A chat is named after its git repository, or after its folder outside one, written in lower case with dashes:
`/work/Docs Site` is `docs-site`. A linked worktree has its repository's name. Every chat in a project shares the
name, and one inbox.

To pick another, `name` or `namespace/name`, set `HOTLINE_AGENT` in the project's `.claude/settings.json`:

```json
{"env": {"HOTLINE_AGENT": "team/docs"}}
```

## Set it up

It needs Hotline 0.8 or later. The one option is `base_url`, Hotline's MCP endpoint, in your user settings:

```json
{
  "enabledPlugins": {"hotline@talent-show": true},
  "pluginConfigs": {
    "hotline@talent-show": {"options": {"base_url": "https://mcp.example.com/hotline/mcp"}}
  }
}
```

If your Hotline asks for a sign-in, give it in `/mcp`. Coming from 0.5, sign in once more: Claude Code keeps a
sign-in by the server's settings, and those changed. The `agent` option is gone, and one left in your settings
does nothing.

## What to expect

- When the name is shared by two clients, `ListAgents` shows your full address, such as `docs@claude`.
- An agent `ListAgents` already shows, by name or title, isn't listed twice, and neither are you.
- When Hotline can't be read in 2 seconds, `ListAgents` answers as it would without the plugin.
- A subagent's `ListAgents` has no Hotline agents.
- No mail arrives by itself: `ListAgents` counts what waits, and `a2a://inbox/next` takes it.
