# kb-agents

A mod that loads the subagents the kubed MCP servers serve (kb, selenium-flow, any quick-mcp
server) when a session starts. Each one becomes `kb-agents:<name>`, with its prompt, model and
tools. `/kb-agents` loads them again.

It reads them only through the session's own MCP connections, with `ListMcpResourcesTool` and
`ReadMcpResourceTool`: each server's sign-in is Claude Code's, and there is no URL to set. A
server's agents are at `agent://<namespace>/_index.json` (`<target>+agent://…` behind
agentgateway), and its listed `skill://` resources name the namespaces.

An agent's own server's tools are named as this session names them (`mcp__<server>__<tool>`),
and the skills it preloads are read into its prompt. Subagents also get `read_resource`, the
mod's `ReadMcpResourceTool`: a subagent run in the background doesn't get the built-in.

## Options

| Option | What it does |
|---|---|
| `servers` | Only these MCP servers, by the name /mcp lists. Named servers are also waited for, so the start is quicker and certain |
| `namespaces` | Only these namespaces: kb's libraries, or a server's own name |
| `agents` | Only these agents |
| `skill_uris` | Let a Bash command name a skill's file by its `skill://` URI (default on) |
| `timeout_ms` | How long the start waits for the servers to list their resources (default 5000) |

A run sets them with `--settings`:

```json
{
  "enabledPlugins": {"kb-agents@talent-show": true},
  "pluginConfigs": {"kb-agents@talent-show": {"options": {"servers": ["drawio", "selenium-flow"]}}}
}
```

A skill's scripts run where they are served: `python3 skill://drawio/drawio/scripts/check.py f`
runs a copy fetched into the session's scratchpad just before the command. Text files only.
