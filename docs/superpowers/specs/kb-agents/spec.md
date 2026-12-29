# kb-agents: prompts, commands and skills by name

> **Viewpoint.** For the maintainers of `plugins/kb-agents`, and for authors of plugins whose prompts lead to other prompts, who ask: which ways of naming a prompt work
> where, what does the reader get, and when does the mod keep out? Language: an SBVR vocabulary and rulebook, then SysML parts and requirements. Subject: how the mod
> follows Claude Code when text names a prompt, a command or a skill. Its agents and rules are here only where they touch that. The order of work and the maintainer's
> questions are in [the plan](../../plans/2026-12-28-kb-agents-prompts.md).

The purpose: a person starts one command, it leads agents to prompts, and those lead to more prompts and skills, whether the command is in an installed plugin or served
over MCP.

## Vocabulary

| | |
|---|---|
| Description | the words of this spec: what they mean, once each |
| Speech community | everyone who maintains the mod or writes prompts that it hands on |

| Term | Definition | Synonyms | In the code |
|---|---|---|---|
| **brief** | text that a person or an agent is given to work by: a command file, a served prompt or a skill's `SKILL.md` | | |
| **installed** | in a plugin that this session has loaded | | `$.command.list()`, `source: 'plugin'` |
| **served** | offered by a connected MCP server at an address | | `prompt://`, `skill://` |
| **address** | URI of a served brief, `prompt://<library>/…/<name>.md`, behind a gateway `<target>+prompt://…` | form c | `promptRef` |
| **menu name** | name in Claude Code's menu for a served prompt, `/<server>:<library>_<prompt>`, with or without ` (MCP)` after it | form a | |
| **tool-style name** | `mcp__<server>__<library>_<prompt>`, with or without a leading `/` | form b | |
| **plugin name** | `<plugin>:<name>`, with or without a leading `/`; a command in a folder has more parts, `<plugin>:<folder>:<name>` | form d | `qualified` |
| **first line** | first line of an Agent call's prompt or of a SendMessage | | `agent.spawn`, `session.send` |
| **caller** | agent that writes the first line | | |
| **reader** | agent that has a brief in front of it | | |
| **refusal** | answer that a person, a rule, a hook, auto mode or an administrator gives to stop a call | | |
| **handing on** | leaving the first line as it is and telling the reader to load that name with the Skill tool | | |

## What Claude Code does

Facts, not requirements. "Tested" is 2.1.358 with `claude -p`, haiku, throwaway plugins and a stand-in server. "Docs" is code.claude.com, read 2026-12-28. "Types" is that
version's `claude-code.d.ts`. "Refs" is the skill [providers](kubed-harness:providers)'s `claude/references/`, with the version it names.

**CC-1.** *Slash names are for people.* A slash command at the start of an Agent prompt or a SendMessage arrives as letters: an installed plugin's command, a project's
command and an installed skill (tested). A reader that has the Skill tool may load the name by itself. It did in three tries of four, but nothing makes it.

**CC-2.** *Typed names.* A person's `/<server>:<prompt> (MCP)` and `/mcp__<server>__<prompt>` run the served prompt. Under `-p` the menu name without ` (MCP)` was taken as
plain text (tested). The message of CC-5 is about the Skill tool: in the app where the model's call gets it, people run served prompts from the menu.

**CC-3.** *Unknown skill.* The Skill tool answers a name that it doesn't know with the error `Unknown skill: <name>`. It says so before it looks at the permission rules: a
name with a deny rule gets the same words (tested). Under `-p`, a served prompt's menu name and tool-style name get them too, also when the server is named like the plugin
(tested).

**CC-4.** *Refusals.* The Skill tool has other words for each: `Skill execution blocked by permission rules`, `cannot be used with Skill tool due to
disable-model-invocation`, `is disabled for model invocation in skillOverrides settings`, a hook's own text (all tested).

**CC-5.** *Skills of MCP servers.* From 2.1.331 Claude Code loads skills from servers as `<server>:<skill>`, in the terminal, the desktop app and the VS Code extension, not
under `-p` (docs, `mcp`). On Team and Enterprise plans that is off for directly connected servers unless managed settings turn it on. There, any Skill call of the shape
`<connected server>:<name>` gets "On the Team and Enterprise plans, this app uses the skills of an MCP server that it connects to directly only if managed settings turn
them on", also for a name that nobody serves (tested in the app). So the message tells nothing about the name. The docs say the default for those
plans becomes on at 2027-01-21, unless an administrator keeps it off.

**CC-6.** *What that setting covers.* "Normal resource reads from MCP servers are still allowed when skills are turned off." To stop those, the docs say to deny
`ReadMcpResourceTool` (docs, `mcp`, `permissions`). The docs don't say what they mean for a mod that reads a resource and hands its text on.

**CC-7.** *A mod's own calls pass the rules.* `$.tool.call` asks nobody and ignores deny rules; `$.tool.check` gives the session's verdict, and "a hook that re-issues the
model's call this way answers for its input" (types). `$.tool.check` reports `Skill(<name>)`, `Skill` and `ReadMcpResourceTool` rules, but not `Skill(mcp__<server>__*)` or
`mcp__<server>` for a name Claude Code doesn't know (tested). It runs no settings hook.

**CC-8.** *Which plugins count.* `$.command.list()` names what this session has loaded, commands and skills, also those closed to the model. A plugin that is switched off
is not in it, and its names are "Unknown skill" (tested). No call gives a plugin's folder. `<config folder>/plugins/installed_plugins.json` does, per scope and project, for
installs from a marketplace; a `--plugin-dir` plugin isn't in it (tested).

**CC-9.** *One name twice.* In one plugin, a command and a skill of one name are both listed, and the Skill tool ran the command (tested). In `.claude/` it is the skill
(docs, `skills`). An installed name is found before "Unknown skill" can arise, so it wins over a served one.

**CC-10.** *Arguments* (tested; docs, `skills`). With `one "two three"`:

| In the body | Given | Not given |
|---|---|---|
| `$ARGUMENTS` | all of it as typed, later lines included | nothing: an empty string |
| `$0`, `$1`, `$ARGUMENTS[1]` | that word, counted from 0; quotes group words | the letters stay |
| `$issue`, declared in `arguments:` | the word at its place | an empty string |
| `\$0` | `$0` | `$0` |
| no placeholder that takes one | `ARGUMENTS: …` after the text | nothing |

**CC-11.** *Includes.* `@${CLAUDE_PLUGIN_ROOT}/x.md` in a command puts that file's text in front of the model, one level deep (refs, 2.1.341). In an Agent prompt an `@`
path is only letters (tested).

**CC-12.** *Shell lines.* `` !`cmd` `` runs before the model sees a local command, under the permission rules. In a served skill it never runs, and `allowed-tools`,
`model`, `context`, `agent`, `hooks` and `@` are ignored too (docs, `skills`).

**CC-13.** *Folders.* The Skill tool puts `Base directory for this skill: …` before a skill's text, and nothing before a command's (tested).

**CC-14.** *Depth.* Subagents nest three deep by default, `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` changes it, and an agent at the limit has no Agent tool (docs,
`sub-agents`).

## Which form works where

| Form | First line of an Agent prompt or a SendMessage | The Skill tool's call | A link in a brief being read | A person's own message |
|---|---|---|---|---|
| **a** menu name | the brief's text *(proposed)* | Claude Code's answer stands | not a link to open: put it on a first line | Claude Code's own: runs with ` (MCP)` |
| **b** tool-style name | the brief's text *(proposed)* | Claude Code's answer stands | the same | Claude Code's own: runs with `/` |
| **c** address | the brief's text; from an installed plugin too *(proposed)* | not a name: Claude Code's answer stands | read as a resource, or put on a first line | stays as typed |
| **d** plugin name, installed | the brief's text *(proposed)* | Claude Code loads it | the Skill tool | Claude Code's own: runs with `/` |
| **d** plugin name, only served | the brief's text *(proposed)* | on "Unknown skill": a skill's text, a prompt's text *(proposed)* | the Skill tool; see the first [open point](#open-points) | stays as typed |
| `/<name>`, no plugin | stays as written | Claude Code loads it | the Skill tool | Claude Code's own |

The mod changes no link in a text. In a served text the server may have written names as addresses already: skill names today, prompt names once the servers do that too.
This spec assumes neither. Where it holds, the reader needs no Skill call.

## Rules

| | |
|---|---|
| Description | what must and must not be the case when the mod hands a brief to a reader |
| Vocabulary | [above](#vocabulary) |
| Enforcement | every rule here is behavioural and *checked*: a test fails. The advices are advices of permission |

### Rule set: refusals

**RULE-1.** *Refusal Stands Rule.* The mod must not answer a refused call, or reach the same brief by another route after a refusal.

**RULE-2.** *Only Unknown Rule.* The mod may answer a Skill call only if the result is an error, no hook denied it, and its whole text is `Unknown skill: ` and the name
that was called. Any other words are a refusal, words that Claude Code adds later included.

**RULE-3.** *Ask The Rules Rule.* Before it reads a brief for an agent, the mod must check the session's rules, since "Unknown skill" doesn't show a deny rule (CC-3) and
its own calls pass them (CC-7). It must not hand over the brief if a deny rule covers its name in the Skill tool, `ReadMcpResourceTool`
for a served brief, or the server of a brief that was found by name (`Skill(mcp__<server>__*)`, `mcp__<server>`).

**RULE-4.** *Closed To The Model Rule.* The mod must not hand over a brief with `disable-model-invocation: true`, installed or served.

**RULE-5.** *Nothing Runs Rule.* The mod must not run a shell line of a brief, and must not grant a tool that a brief names.

### Rule set: which brief

**RULE-6.** *Installed First Rule.* If a name is both installed and served, the reader must get the installed brief, and be told that a server has one too. An address names
the served brief: the mod must look for it among installed plugins only if no server has it and it has no gateway prefix.

**RULE-7.** *Command First Rule.* On a first line, a plugin's command or prompt must win over its skill of the same name, as in CC-9. In the Skill tool's place a served
skill must win over a served prompt: a brief that says "read the skill of this name" would otherwise load itself.

**RULE-8.** *Own Library Rule.* If two libraries or servers have the name, the plugin's own library must win, then the server that connected first. The reader is told which
it was. If two enabled plugins have one name, the mod must hand on.

**RULE-9.** *Meant As A Name Rule.* The mod must treat a first line as a name only if it is one of these. Everything else must reach the reader unchanged.
1. An address alone on the line.
2. `/` and a plugin name, a menu name or a tool-style name, then the end of the line or a space. This counts even if nothing has the name: the slash says that a command was
   meant.
3. A plugin name or a tool-style name without `/`, alone on the line, if something has it, or if its plugin is installed or served.

So `/nope:nothing` is a mistake to refuse. `/etc/hosts is wrong`, `note: read this first`, `localhost:8080` and `/name` are text.

### Rule set: the text

**RULE-10.** *Same Arguments Rule.* Arguments must go where CC-10 puts them, with one difference: only the rest of the first line is arguments. The lines after it must
follow the text, since they are the caller's task and not a value for the middle of a sentence. An address takes none, but for the server's own `?arguments=`.

**RULE-11.** *Say Where Rule.* A brief must arrive behind one line that says who read it, what it is, and from which folder or address its relative links go. The same line
must name what was left out: shell lines not run, includes not opened.

**RULE-12.** *One Step Rule.* The mod must resolve the first line of a message once and must not look for names in the text it puts there. The next step is the reader's own
call. So a brief that names itself can't loop inside the mod, and Claude Code's depth limit holds.

**RULE-13.** *Out Of The Caller's Context Rule.* The caller must not get the brief's text, only a refusal. The route that was taken goes to the debug log.

### Rule set: the reader's tools

**RULE-14.** *Author's Tools Rule.* The mod must not give an agent a tool that acts and that its author left out: Bash, Edit, Agent, SendMessage, Skill or a server's own
tools.

### Advices

**ADV-1.** A brief that a person and an agent both use may best be `commands/<name>.md`. It is the one file that has all the forms: `/<plugin>:<name>` for a person, a
served prompt and address, and a first line here. `prompts/<name>.md` is no part of a plugin to Claude Code, so installed it has no name; keep it for a text that a command
includes with `@${CLAUDE_PLUGIN_ROOT}/prompts/<name>.md`, as a launcher with `context: fork` does. Choose a skill if the model should find it by itself, or if it has files
of its own.

**ADV-2.** An author may give a command and a skill of one plugin different names. With one name, the command hides the skill (CC-9).

**ADV-3.** An author may link to another brief by plugin name, and to the plugin's own files with `${CLAUDE_PLUGIN_ROOT}/…`. A relative link works from an installed command
but not from a served one, where the address has no such folder beside it.

**ADV-4.** An author may give an agent's `tools` what the next step needs, from [this table](#one-level-deeper).

## What is done with a brief's front matter

| Key | On a first line | Why |
|---|---|---|
| `disable-model-invocation: true` | refused | its author kept it for a person (RULE-4) |
| `user-invocable: false` | handed over | it closes the menu, not the model |
| `context: fork`, `agent`, `background` | ignored | the reader is already an agent of its own, and the caller chose which |
| `model`, `effort` | ignored | the call and the agent decide; Claude Code ignores `model` too when the model loads a skill |
| `allowed-tools` | ignored | a grant is the person's to give (RULE-5) |
| `disallowed-tools`, `hooks`, installed | handed on | they restrict, and only Claude Code can apply them |
| `disallowed-tools`, `hooks`, served | ignored | as Claude Code does with a served skill (CC-12) |
| `arguments` | followed | CC-10 |

## One level deeper

What a reader needs in order to follow a brief further. An agent without a `tools` list has all of it, up to the depth limit.

| In the brief | The reader needs |
|---|---|
| an address to read | `ReadMcpResourceTool` in the main conversation or the foreground; in the background the mod's `read_resource`, with `ToolSearch` to load it |
| a plugin name to read | `Skill` |
| any form to hand to a new agent | `Agent`, and to be above the depth limit |
| any form to send to a running agent | `SendMessage` |
| a relative link or an include in an installed brief | `Read` |
| a script at an address | `Bash` |

A first line works whatever the reader's tools are, since the mod reads the text. A served agent gets the tools that its author names, translated: the server's own to
`mcp__<server>__…`, the two resource built-ins to the mod's copies. A locally defined agent is left as it is. It has the copies if it has no `tools` list, or if its list
names them; otherwise it gets the text of a first line and can't open an address in it.

## System

| ID | Part | Kind | Where |
|---|---|---|---|
| SYS-1 | first-line reader | functions: which form, which brief | `hooks/agents.ts`; `hooks/names.ts` *(proposed)* |
| SYS-2 | hooks on `agent.spawn` and `session.send` | hooks | `hooks/register.ts` |
| SYS-3 | Skill answer | hook on `tool.call` for Skill | `hooks/register.ts`, `hooks/skills.ts` |
| SYS-4 | installed briefs | functions: a plugin's folder and its files | `hooks/installed.ts` *(proposed)* |
| SYS-5 | renderer | function: a brief and arguments to text | `hooks/render.ts` *(proposed)* |
| SYS-6 | gate | function: may this name be handed over | `hooks/gate.ts` *(proposed)* |
| SYS-7 | agent loader | function `toSpec` | `hooks/agents.ts` |
| SYS-8 | resource-uris | skill that tells agents all this | `skills/resource-uris/SKILL.md` |

## Requirements

**KBP-1.** *Address.* An address alone on a first line must reach the reader as the prompt's text, with the caller's lines after it.

**KBP-2.** *Caller stays clear.* The caller must not get that text, and in auto mode the call must be reviewed as it was written.

**KBP-3.** *Served skill.* A Skill call that ends in "Unknown skill" must be answered with the `SKILL.md` that a server has under that plugin name.

**KBP-4.** *(proposed)* *Refusals stand.* No refusal may be got round, by a first line, a Skill answer, `read_resource`, `list_resources` or a resource in a Bash command.
If the verdict is "ask" by a rule, the first line must be handed on, so that Claude Code asks. "Ask" without a rule is what Claude Code says of any name it doesn't know,
and of a command with `allowed-tools`, which is not granted here: the brief is handed over.\
Mismatch: the code asks no rule. With `Skill(<name>)` denied it still served that skill, and with `ReadMcpResourceTool` denied it still read a prompt and a skill (tested,
0.11.0). It also looks for "Unknown skill" anywhere in the answer, a hook's words included.

**KBP-5.** *(proposed)* *Installed brief.* A plugin name on a first line must reach the reader as the text of the installed command or skill. `${CLAUDE_PLUGIN_ROOT}`,
`${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}` and `${CLAUDE_SESSION_ID}` are filled in, and other variables stay as written.

**KBP-6.** *(proposed)* *Served by name.* A plugin name that is only served, a menu name and a tool-style name must find their brief through the prompt indexes, by the
row's MCP name or address. A prompt of a server that gives it no address must be refused with that reason: a mod can't call `prompts/get`.

**KBP-7.** *(proposed)* *Installed by address.* `prompt://<plugin>/<path>.md` must find `commands/<path>.md` of that installed plugin if no server has the address.

**KBP-8.** *(proposed)* *Arguments.* `/<plugin>:<name> docs/superpowers` must put `docs/superpowers` where `$ARGUMENTS` stands, or after the text if no placeholder takes
it. With nothing given, the letters `$ARGUMENTS` must not reach the reader.

**KBP-9.** *(proposed)* *Folder named.* The line before an installed brief must name the folder of its file, so that `../references/rules.md` opens from there.

**KBP-10.** *(proposed)* *Includes.* A line that is only `@${CLAUDE_PLUGIN_ROOT}/…`, outside a fence and inside the plugin's folder, must be followed by that file's text,
one level deep. Any other `@` stays as written and is named: it would go from the session's folder. Without this, a launcher that only includes its brief would arrive
empty.

**KBP-11.** *(proposed)* *Shell lines.* A shell line must stay as written, not run, and be named as such.

**KBP-12.** *(proposed)* *Handing on.* If Claude Code has the name but the mod can't find its folder, or finds two, or the front matter table says so, the reader must get
the first line as written and one line that says to load it with the Skill tool.

**KBP-13.** *(proposed)* *Nothing found.* A name that nothing has must be refused in one line that names it and the servers that were asked. No agent starts. The mod must
ask only servers that list the plugin or library; for an address whose library no server lists, those that list any `skill://` address.\
Mismatch: the code asks every connected server, and gives each one's error.

**KBP-14.** *(proposed)* *Plain text.* A first line that RULE-9 calls text must reach the reader unchanged.

**KBP-15.** *(proposed)* *Same in a message.* A SendMessage must be treated as an Agent prompt is, and a refusal must come back as "not delivered" with the reason.

**KBP-16.** *(proposed)* *Served prompt.* A Skill call that ends in "Unknown skill" for a plugin name must be answered with the served prompt of that name if there is no
served skill, with its arguments and the same line before it. A menu name or tool-style name there must be left alone.

**KBP-17.** *(proposed)* *Reader can't follow.* `/kb-agents` must list each served agent whose text or preloaded skills hold an address while its `tools` give it nothing to
read one with.

**KBP-18.** *(proposed)* *Said to agents.* The skill `resource-uris` and the README must say which forms work where, that `/<name>` without a plugin is left alone, and what
happens to arguments.

| ID | Requirement | Satisfied by | Verified by | Derived from | Status |
|---|---|---|---|---|---|
| [KBP-1](#requirements) | Address | SYS-1, SYS-2 | `register.test.ts` (test) | RULE-9 | |
| [KBP-2](#requirements) | Caller stays clear | SYS-2 | `register.test.ts`; auto mode, 2.1.332 (demonstration) | RULE-13 | |
| [KBP-3](#requirements) | Served skill | SYS-3 | `register.test.ts`, `skills.test.ts` (test) | RULE-2, RULE-8 | |
| [KBP-4](#requirements) | Refusals stand | SYS-6 | each deny rule against each route (test), and with `claude -p` (demonstration) | RULE-1 to RULE-4 | *(proposed)* |
| [KBP-5](#requirements) | Installed brief | SYS-1, SYS-4, SYS-5 | a throwaway plugin (test) | RULE-6, RULE-7 | *(proposed)* |
| [KBP-6](#requirements) | Served by name | SYS-1 | direct and behind a gateway (test) | RULE-6, RULE-8 | *(proposed)* |
| [KBP-7](#requirements) | Installed by address | SYS-1, SYS-4 | with and without a server that has it (test) | RULE-6 | *(proposed)* |
| [KBP-8](#requirements) | Arguments | SYS-5 | every row of CC-10 (test) | RULE-10 | *(proposed)* |
| [KBP-9](#requirements) | Folder named | SYS-5 | an agent opens a relative link (demonstration) | RULE-11 | *(proposed)* |
| [KBP-10](#requirements) | Includes | SYS-4, SYS-5 | one level, a fence, a path that leaves the folder (test) | RULE-11 | *(proposed)* |
| [KBP-11](#requirements) | Shell lines | SYS-5 | no process starts (test) | RULE-5 | *(proposed)* |
| [KBP-12](#requirements) | Handing on | SYS-1, SYS-4 | a `--plugin-dir` plugin (demonstration) | RULE-8 | *(proposed)* |
| [KBP-13](#requirements) | Nothing found | SYS-1, SYS-2 | the servers read are counted (test) | RULE-9 | *(proposed)* |
| [KBP-14](#requirements) | Plain text | SYS-1 | the examples of RULE-9 (test) | RULE-9 | *(proposed)* |
| [KBP-15](#requirements) | Same in a message | SYS-2 | each form in both places (test) | RULE-9 | *(proposed)* |
| [KBP-16](#requirements) | Served prompt | SYS-3, SYS-5 | the skill's tests, for a prompt (test) | RULE-2, RULE-7 | *(proposed)* |
| [KBP-17](#requirements) | Reader can't follow | SYS-7 | an agent with a planted address (test) | RULE-14 | *(proposed)* |
| [KBP-18](#requirements) | Said to agents | SYS-8 | read against this spec (inspection) | — | *(proposed)* |

## Open points

Each is the maintainer's to decide. The plan has the questions with a recommendation.

Unsettled: may the mod answer the message of CC-5? Where a server is named like a plugin, a followed plugin name gets that message and not "Unknown skill", so KBP-3 and
KBP-16 never start. RULE-2 leaves it alone. The other reading is that the message is about a server's skills and hits a prompt only by its shape.

Unsettled: does reading a served brief as a resource count as allowed where an administrator keeps servers' skills off? If only skills loaded as skills are meant, as CC-6
reads, then first lines and addresses stay as they are. If any instructions from a server are meant, then KBP-1, KBP-3, KBP-6 and KBP-16 must stop there.

Unsettled: does putting a menu name's or tool-style name's text on a first line come too near a refusal, since the same letters in a Skill call may be refused? The text is
the one that its address gives.

Unsettled: a settings hook on the Skill tool isn't asked when a first line is read (CC-7), so it can't stop an installed brief there.

Unsettled: may the mod add `read_resource` to a served agent whose text holds an address and whose author didn't list it? It acts on nothing, but it reads every connected
server.
