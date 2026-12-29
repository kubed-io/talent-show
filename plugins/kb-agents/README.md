# kb-agents

A mod that loads the subagents the kubed MCP servers serve (kb, selenium-flow, any quick-mcp
server) when a session starts. Each one becomes `kb-agents:<name>`, with its prompt, model and
tools. `/kb-agents` loads them again.

It reads them only through the session's own MCP connections, with `ListMcpResourcesTool` and
`ReadMcpResourceTool`: each server's sign-in is Claude Code's, and there is no URL to set. A
server's agents are at `agent://<namespace>/_index.json` (`<target>+agent://…` behind
agentgateway), and its listed `skill://` resources name the namespaces. The other plugins a
library holds are a folder down, `agent://<library>/<plugin>/`, and their agents load too.

An agent is named by its plugin, `kb-agents:<plugin>_<name>`, in whatever library it is served: the
`security:threat-hunter` a prompt names is `kb-agents:security_threat-hunter`. The agents at a
library's or a server's own address keep the name the server gives them (`explorer`).

A plugin that the session has twice, from two libraries or two servers, brings each agent and each
rule once: from its own library first, then from the first server that connected. Two different
agents with one name are both offered, the second as `<plugin>_<name>` or with a number after it. An
agent's row names its plugin and file. A rule's doesn't, so two rules are the same when their globs,
the end of their address and their text match, whatever the addresses in their links. `/kb-agents`
lists what was left out, and what it is a copy of.

An agent's own server's tools are named as this session names them (`mcp__<server>__<tool>`),
and the skills it preloads, its own plugin's first, are read into its prompt. A subagent run in the background doesn't
get `ReadMcpResourceTool` or `ListMcpResourcesTool`, so where an agent names them, in its
`tools` or its text, it gets the mod's copies instead: `read_resource` and `list_resources`,
offered to subagents only. Local agents are left as they are: one that should read resources
in the background names the copies in its `tools`. A served agent with an
address in its text or its skills, and neither the reader nor Bash in its `tools`, is given
`read_resource` and `ToolSearch`, to read from its own server alone. Its `disallowedTools` keeps that
from it, and `/kb-agents` lists who got it and who still can't open one.

A message whose first line names a prompt, a command or a skill, a new subagent's task or a
SendMessage to a running agent, reaches that agent as its text, with the caller's lines after it.
Any name works: `/<plugin>:<name> arguments`, installed or only served; a `prompt://` URI
(`kb+prompt://` behind a gateway); the menu's `/<server>:<library>_<prompt> (MCP)`; and
`/mcp__<server>__<library>_<prompt>`. A name without its `/` counts alone on the line. So a command
can lead agents to prompts, and those to more, whether a plugin is installed or served. `/<name>`
without a plugin stays text.

The rest of the first line goes where the text has `$ARGUMENTS`, else after it. A line before the
text says where it is from and which folder or address its links go from. Nothing in it is run: shell
lines stay as written. The call itself stays as written too, so auto mode reviews what was sent, and
the caller never reads the text. An installed plugin wins over a server. What only Claude Code can
load, as a `--plugin-dir` plugin or one from a marketplace in a local folder, is left for the agent's
Skill tool. A `--plugin-dir` copy of a plugin that is installed too can't be told apart: the installed
text is read. A name that nothing has is refused, and no agent starts.

A Bash command may name any resource a connected server serves where a file path goes:
`python3 skill://drawio/xml/scripts/check.py f`, `jq .workflows n8n://instance/context`. The
mod reads it into the session's scratchpad and the command runs on that copy, so a large resource
can be searched with `jq` or `grep` instead of read whole. `http(s)://`, `file://` and schemes no
server lists are left to the command. Text resources only. In auto mode the first such call comes
back once with the rewritten command, which the model sends again.

A skill or a prompt linked by name, `[style](drawio:style)`, loads with the Skill tool even when no
installed plugin has it: Claude Code answers "Unknown skill", and the mod answers instead with the
`SKILL.md` a connected server serves as that plugin's, else with its prompt, behind a line naming its
address. On Team and Enterprise plans, where servers' skills are off, the app answers a name that
starts like a connected server with "On the Team and Enterprise plans …". The mod leaves that answer
alone; a `prompt://` address on a first line avoids it. A
server on quick-mcp 0.16 or later names each skill's plugin on its listing row
(`_meta["io.kubed/skill"]`); for an older one the mod goes by the address,
`…/drawio/style/SKILL.md`: the plugin as a library of its own or as a folder in another.

Permission rules hold for all of this. Deny `ReadMcpResourceTool` and the mod reads nothing, the
agents and rules at the start included; deny `ListMcpResourcesTool` and it lists nothing. A denied
`Skill(drawio:style)` isn't served by its name or its address, and with `mcp__drawio` or
`Skill(mcp__drawio__*)` denied no skill or prompt of that server is loaded by name. A rule for one
name closes them all: the plugin's, the menu's, the `mcp__` one and the address. The mod reads a
brief itself, so your settings hooks on the Skill tool aren't asked: close a name with a deny rule.
The answer is one line that names the rule, and `/kb-agents` has that line too when nothing loaded.
Where a rule asks first, the first line goes to the agent as written, so that Claude Code can ask,
and everything else is refused. So is a skill or a prompt with `disable-model-invocation: true`,
and all of it when the rules can't be checked. A server denied only with `--disallowedTools` isn't
seen: put the rule in the settings.

The mod also applies the rules the servers serve (`rule://`), as Claude Code does its own: always-on
rules from the first prompt and in each subagent's start, and a `paths:` rule with the call that
touches a matching file, once per context and again after a compaction. A subagent that compacts
loses the always-on rules until its next start. `/kb-agents` lists them, and the `rules` option
turns it off; changing it takes a restart.

The `kb-agents:resource-uris` skill tells every agent about all this, in its description and in full.
Bash, Agent and SendMessage also carry a line in their descriptions where Claude Code lets a mod
add one: under `-p`, and for deferred tools.

## Options

| Option | What it does |
|---|---|
| `servers` | Only these MCP servers, by the name /mcp lists. Named servers are also waited for, so the start is quicker and certain |
| `namespaces` | Only these namespaces: kb's libraries, or a server's own name |
| `agents` | Only these agents, by the server's name for them or by `<plugin>_<name>` |
| `resource_uris` | Let a Bash command name an MCP resource by its URI (default on) |
| `rules` | Apply the rules the servers serve (default on) |
| `timeout_ms` | How long the start waits for the servers to list their resources (default 5000) |

Claude Code reads plugin options from user settings, `--settings` and managed settings only; a
project's `.claude/settings.json` is ignored. A run sets them with `--settings`:

```json
{
  "enabledPlugins": {"kb-agents@talent-show": true},
  "pluginConfigs": {"kb-agents@talent-show": {"options": {"servers": ["drawio", "selenium-flow"]}}}
}
```
