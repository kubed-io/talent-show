---
name: resource-uris
description: >-
  kb-agents is on: Bash takes an MCP resource URI where a file path goes (python3
  skill://drawio/xml/scripts/check.py, grep -n x n8n+n8n://agents/reference), and an Agent
  prompt or SendMessage whose first line names a prompt, command or skill (/plugin:name args, a
  prompt:// URI, a menu name ending in (MCP)) reaches the agent as that text. A skill or prompt
  linked by name (drawio:style) loads with the Skill tool even when only a server serves it. Read
  this before handing a subagent a command or a prompt, or running a skill's script.
---

# Resource URIs

kb-agents reads everything through this session's own MCP connections, with
`ReadMcpResourceTool`. There is no URL to set and no other sign-in.

## In Bash

Where a file path goes, name the resource:

```bash
python3 skill://drawio/xml/scripts/check.py diagram.drawio
head -40 n8n+n8n://instance/context
grep -n mutate_agent n8n+n8n://agents/reference
head -20 prompt://ultrapowers/review-came-in.md
```

- Any scheme a connected server lists or was read under works, plus `skill://`, `agent://`,
  `prompt://` and `rule://`, which kubed servers serve without listing. A gateway's prefix
  (`kb+skill://`, `n8n+n8n://`) works too: use the URI as the listing spells it.
- `http(s)://`, `file://`, `git://`, `ssh://` and schemes no server serves are left to the command.
- The command runs on a copy in the session's scratchpad (`kb-resources/<scheme>/<path>`), read
  again for every command. A skill's files keep their places beside each other, so a script finds
  its siblings.
- Only unquoted shell code counts: a URI inside quotes or a heredoc stays text.
- Text resources only. A binary one, or one no server serves, runs as written, with a note why.
- **Auto mode:** the first call comes back "no verdict" with the rewritten command, because the
  hook changed it after the review. Send the rewritten command as it is.

Use this for a large resource: search it with `jq` or `grep` instead of reading it whole.

## A brief for a subagent

To have a subagent work by a prompt, a command or a skill, name it on the first line of the Agent
`prompt` or the SendMessage `message`, and put your own lines after it:

```text
prompt://ultrapowers/review-came-in.md
The review is on PR #12. Fix what it found.
```

Don't read it first: the agent gets its text, with your lines below, and your context stays clear.

| First line | Finds |
|---|---|
| `/<plugin>:<name> arguments` | the installed plugin's command or skill, else a served prompt or skill of that plugin |
| `<plugin>:<name>`, alone on the line | the same, without arguments |
| `prompt://<library>/<name>.md`, alone on the line; behind a gateway with its prefix, `kb+prompt://` | the served prompt, else that command of an installed plugin |
| `/<server>:<library>_<prompt> (MCP) arguments`, as the menu shows it | the served prompt |
| `/mcp__<server>__<library>_<prompt> arguments` | the served prompt |
| `/<name>`, no plugin | nothing: it stays text. An agent with the Skill tool can load it |

- **Arguments** are the rest of the first line. They go where the text has `$ARGUMENTS`, `$0` or a
  name that it declares, else after the text. `{{ name }}` stays: put its value in your lines.
- **Relative links** go from the folder or the address in the line above the text.
- **Shell lines** (`` !`cmd` ``) are not run. The line above the text says so.
- **A name that nothing has** is refused: no agent starts. So is one that a rule denies, in
  whatever form you write it. Report that refusal; don't look for another way to the text.
- **"load … with the Skill tool"** in place of the text means that only Claude Code can load it.
- Only the first line is looked up. A name inside the text is the agent's next step, and it needs
  the tool for it: Agent to hand it on, Skill or a resource tool to read it.

## A skill or a prompt by its name

Briefs link to each other by name: `[style](drawio:style)`, `[uml](modeling:uml)`. Load one with
the Skill tool, `skill: drawio:style`. When no installed plugin has it, Claude Code says "Unknown
skill", and kb-agents answers instead with the skill that a connected server serves under that name,
else with its prompt, behind a line naming the address. Its own links are relative to that: read them
with `ReadMcpResourceTool`. An installed plugin's skill always wins, and a refused call stays refused.
Menu names and `mcp__` names are for a first line: the Skill tool doesn't know them.

A link to one of a skill's files, `[use cases](modeling:uml/references/use-case.md)`, is no
skill name: the Skill tool doesn't know it. Load the skill, `modeling:uml`, then read the path
under the skill's folder or its address.

## An agent by its name

A prompt or a skill names an agent `<plugin>:<name>`, as in `drawio:diagrammer`. When no installed
plugin has it, start the served one: `subagent_type: kb-agents:drawio_diagrammer`, the plugin and
the name with `_` between them, whichever library serves it.

## Subagents in the background

A background subagent never gets `ListMcpResourcesTool` or `ReadMcpResourceTool`, whatever its
`tools` says. It keeps every MCP tool, so kb-agents offers subagents copies:
`mcp__kb-agents__read_resource` (`server`, `uri`) and `mcp__kb-agents__list_resources` (`server`).

- An agent kb-agents loads from a server gets them in place of the built-ins its `tools` names.
- One whose text has an address, and whose `tools` have neither the built-in nor Bash, gets `read_resource`
  for its own server alone: a read from another is refused.
- An agent with no `tools` list gets them, as it gets every MCP tool.
- Any other agent has them only if its `tools` names them: `mcp__kb-agents__read_resource`,
  `mcp__kb-agents__list_resources`, `ToolSearch`. kb-agents doesn't change local agents.
- Bash resource URIs work for every agent that has Bash.
