# kb-agents, prompts by any name: plan

> **History.** Drafted 2026-12-28. What must be true is in [the spec](../specs/kb-agents/spec.md): what Claude Code does (CC-n), rules
> (RULE-n), parts (SYS-n) and requirements (KBP-n). This plan says in what order they become true, and what the maintainer has to answer.

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers' subagent-driven-development to run this plan task by task.

**Goal:** an agent can be started or messaged with any name of a prompt, a command or a skill, installed or served, and no refusal is got round.

**Two pull requests.** The first is task 1 alone, as 0.11.1: it closes a gap that is in the released version. The second is tasks 2 to 9, as 0.12.0.

## Where we are

- Built as 0.12.0, all nine tasks. Every requirement of the spec holds but for the Mismatch below.
- In the app on a Team plan, a Skill call named like a connected server gets another message than "Unknown skill" (CC-5). The code leaves that message alone (question 1).

## Global Constraints

- **Tests first.** Each task writes its failing tests, then the code. `claude plugin test plugins/kb-agents`, and `claude plugin validate plugins/kb-agents`.
- **What a mod may import:** its own files by relative path and `claude-code`, nothing else. A helper that takes `$` is a function at the top of a file, and each `$` call is written in full.
- **Pure where possible.** `names.ts`, `render.ts` and the matching half of `installed.ts` and `gate.ts` take no `$`.
- **Public repository.** `example.com` and made-up plugin names, `alpha` and `beta`, in tests and docs.
- **The spec moves along.** A task takes *(proposed)* off the requirements that it makes true, removes their Mismatch, and runs the model-docs check.

## Tasks

### Task 1: refusals stand (KBP-4, RULE-1 to RULE-4)

**Files:** `hooks/gate.ts`, `hooks/gate.test.ts` (new); `hooks/skills.ts`, `hooks/register.ts` and their tests; `plugin.json` (0.11.1).

- [x] Tests for `unknownSkill(result, name)`: true only for an error whose text, without its `<tool_use_error>` tags, is `Unknown skill: <name>`. False for a `deny` that has those words, for each other text in CC-4 and CC-5, and for another name.
- [x] Tests for `denied(verdicts, denyRules, { name, server })`: `Skill`, `Skill(alpha:one)`, `Skill(mcp__beta__*)`, `mcp__beta`, `mcp__beta__*`, `ReadMcpResourceTool`; a rule for another server doesn't count.
- [x] Tests for each route with a rule in place: a first line, a SendMessage, the Skill answer, `read_resource`, `list_resources`, a resource in Bash. Each is refused in one line that names the rule, and nothing is read.
- [x] A served skill or prompt with `disable-model-invocation: true` is refused, by its index row or its front matter.
- [x] Code: `$.tool.check` for the verdicts, `$.settings.read({ key: 'permissions' })` for the server rules that it doesn't report.
- [x] Demonstrate with `claude -p`, a stand-in server and `Skill(beta:style)`, then `ReadMcpResourceTool`, denied.

### Task 2: which form is it (RULE-9, KBP-14)

**Files:** `hooks/names.ts`, `hooks/names.test.ts` (new).

- [x] Tests for `firstLine(text)`, which gives the form, its parts, the arguments and the lines after. Every form with and without `/`, ` (MCP)` before arguments, three-part names, a gateway's address, `?arguments=`, Windows line ends, blank lines first.
- [x] Tests for text: `/etc/hosts is wrong, fix it`, `note: read this first`, `localhost:8080`, `/simplify`, `alpha:one is broken`, `mcp__beta__list fails`, an address with words after it.
- [x] A name without `/` comes back as "maybe": the caller of the function decides once it knows what exists.

### Task 3: the text (KBP-8, KBP-9, KBP-11, RULE-10, RULE-11)

**Files:** `hooks/render.ts`, `hooks/render.test.ts` (new); `body` moves there from `agents.ts`.

- [x] Tests from every row of CC-10, with the outputs of the run as expected values. An argument that holds `$1` stays as it is.
- [x] Shell lines, inline and fenced, stay and are counted in the first line. The variables of KBP-5 are filled in, others stay. `{{ name }}` stays, and its arguments follow the text.
- [x] The line before the text: who read it, name, folder or address, "a server has one too", what was left out. Aim for two short sentences.

### Task 4: installed briefs (KBP-5, KBP-7, KBP-10, KBP-12)

**Files:** `hooks/installed.ts`, `hooks/installed.test.ts` (new).

- [x] Tests for `folderOf(plugin, installed_plugins.json, project root)`: the entry of this project before the user's, none of another project's, two marketplaces with one plugin name give "two". `CLAUDE_CONFIG_DIR` before `HOME`.
- [x] A name counts only if `$.command.list()` has it. Then `commands/<folders>/<name>.md`, `skills/<name>/SKILL.md`, and a skill whose front matter has that `name`. A `commands` key in the manifest: hand on.
- [x] Includes: one level, not in a fence, not outside the plugin's folder (`..` refused, a link that leaves the folder too).
- [x] No folder, two folders, `hooks` or `disallowed-tools`: handed on.

### Task 5: served briefs by name (KBP-6, KBP-13, RULE-8)

**Files:** `hooks/names.ts`, `hooks/register.ts` and their tests.

- [x] Tests: `alpha:one` at `prompt://alpha/one.md` and at `prompt://beta/alpha/one.md`, own library first; `mcp__<server>__…` with a server name that has a dot or a space; a gateway that puts its target before the MCP name; `<name>@<plugin>` rows; a skill when there is no prompt.
- [x] Indexes are read when a name first needs one and kept until the server's next load. `walk` does the reading.
- [x] Tests that count reads: a name whose plugin no server lists reads nothing; a server that hadn't listed yet is listed once more.
- [x] `servedPrompt` errors become one line that names the servers asked.

### Task 6: the first line, wired (KBP-5 to KBP-15)

**Files:** `hooks/register.ts`, `hooks/register.test.ts`.

- [x] One function for `agent.spawn` and `session.send`: form, gate, find, render. The tests run each form through both.
- [x] A resumed run's changed prompt is ignored by Claude Code: leave it, the message itself comes through `session.send`.
- [x] The always-on rules still end a new agent's prompt.

### Task 7: served prompts in the Skill answer (KBP-16, RULE-7)

**Files:** `hooks/skills.ts`, `hooks/register.ts` and their tests.

- [x] Tests: a served prompt answers when no served skill has the name, a skill wins when both exist, arguments go in, a menu name and a tool-style name stay "Unknown skill".

### Task 8: a reader that can't follow (KBP-17, KBP-19)

**Files:** `hooks/agents.ts`, `hooks/register.ts` and their tests.

- [x] A served agent with an address in its text or preloaded skills, and nothing in its `tools` to read one with, gets `read_resource` and `ToolSearch`, unless its
  `disallowedTools` names either or a rule keeps `ReadMcpResourceTool` from it. `/kb-agents` lists it, and those that can't be given it.
- [x] The `read_resource` handler holds such an agent, and its forks, to the server that it came from.

### Task 9: said to agents (KBP-18), and shown

**Files:** `skills/resource-uris/SKILL.md`, `README.md`, `hooks/resourcefiles.ts` (`PROMPT_HINT`), `plugin.json` (0.12.0), the spec.

- [x] The skill gets the spec's table of forms in short, and loses "Placeholders stay as written". Load `skill-creator` for it.
- [x] The advice for authors (ADV-1 to ADV-4) goes to kubed-harness's `claude/references/prompts.md`, with the corrections to that skill's pages that the spec's CC-n show.
- [x] Demonstrate with `claude -p`: an installed command that starts an agent on a served prompt that starts one on an installed command; a relative link opened; a `--plugin-dir` plugin handed on.

## Mismatches

| In the spec | Fixed by |
|---|---|
| KBP-4: a server denied only by `--disallowedTools` is not seen | no task: a mod can't read that rule |

## Questions for the maintainer

1. **May the mod answer the "On the Team and Enterprise plans …" message?** It decides whether a followed link like `drawio:reconcile-diagram` works in the app where a server is named `drawio`.
   - *Leave it.* Such links stay dead there. Under `-p`, or with no server of that name, they work.
   - *Avoid it.* Texts carry addresses in place of names, written by the servers, so nobody calls the Skill tool. Nothing refused is answered. It helps served texts only; an installed command would still have the name.
   - *Answer it when the name is a served prompt.* The mod treats the message as aimed at skills. It then answers words that an administrator's setting produced.

   Recommendation: leave it in the mod, and let the servers write prompt addresses as they write skill addresses. An administrator who turns servers' skills on ends the question for skills.
   **Answer:** Left alone. The README says when it comes and that an address avoids it.
2. **Does reading `prompt://…` count as allowed where servers' skills are turned off?** For it: the docs say that resource reads stay allowed and name `ReadMcpResourceTool` as the way to stop them. Against it: the text still instructs an agent, which is what such a setting may be meant to stop, and the docs don't speak about mods. The same question holds for the skill that the mod serves on "Unknown skill" today, which comes closer: it stands in for a Skill call, asks nobody, and under `-p` the message of question 1 never shows. If the answer is no, task 1 also stops at `disableDirectMcpSkills: true` in managed settings; a plan's default can't be read by a mod.
   Recommendation: ask the administrator where there is one. Until then, change nothing for addresses.
   **Answer:** Reading an address stays as it is.
3. **Does resolving a menu name or tool-style name on a first line come too near?** The first line isn't a Skill call, and the text is what the name's address gives. But the same letters in a Skill call may be refused.
   Recommendation: treat it exactly as question 2 is answered. A name and its address should not differ.
   **Answer:** Resolved, through the same checks as their address, and the server's own rules besides.
4. **Is it all right that a settings hook on the Skill tool isn't asked for a first line?** Deny rules are. The other way is to hand every installed name on to the Skill tool: Claude Code then applies everything itself, for one more call, but it names no folder for a command, and it needs a reader with the Skill tool.
   Recommendation: yes, read the text here, and say in the README that a deny rule is the way to close a name.
   **Answer:** Yes. The README says that a deny rule closes a name and that settings hooks on the Skill tool aren't asked.
5. **May the mod add `read_resource` to a served agent whose text holds an address, if its author left it out?** It only reads, but from every connected server.
   Recommendation: yes for `read_resource` alone, limited to the server that the agent came from. `list_resources` and everything else stay the author's. Until it's answered, `/kb-agents` only names such agents.
   **Decision:** yes, `read_resource` with `ToolSearch`, which loads it, for the agent's own server alone (KBP-17, KBP-19).
6. **`/<name>` without a plugin: leave it out?** Claude Code looks such a name up in managed, user, project, nested, added, synced and bundled places, with an order of its own. The mod would copy all of that.
   Recommendation: leave it out, and say so. An agent that has the Skill tool can load it.
   **Answer:** Left out, and the docs say so.
7. **Should `ReadMcpResourceTool` denied also stop the agents and rules that the mod loads at the start?** They are read the same way.
   Recommendation: yes, in task 1, with one line in `/kb-agents` that says why nothing loaded.
   **Answer:** Yes, in 0.11.1.

## Decisions to revisit

- Lines after the first aren't arguments, though Claude Code takes them when a person types a command (RULE-10). Revisit if authors write `$ARGUMENTS` for several lines.
- Includes inside the plugin's folder are opened (KBP-10). Leaving them as letters is simpler, but a launcher that holds only an include would arrive empty.

## Log

- 2026-12-28: drafted from tests on 2.1.358 and the 0.11.0 code.
- 2026-12-28: task 1 built as 0.11.1. Question 7 was answered yes, for `ListMcpResourcesTool` too. The name rules hold for every route, so `read_resource`, a Bash command and
  a skill that an agent preloads don't give out a denied skill's `SKILL.md` by its address. `disable-model-invocation` is read from the front matter: a skill's row doesn't have
  it, and a prompt's row is in an index that nothing reads before task 5. Shown with `claude -p`, each rule on 0.11.0 and on 0.11.1.
- 2026-12-28: tasks 5 to 9 built as 0.12.0. One fix is 0.11.1's too: `prompt://…?arguments=…` comes back without its front matter, so a prompt with
  `disable-model-invocation` was handed over. The plain address is read first now.
- 2026-12-28: what the runs changed. A missing resource is no error to Claude Code (CC-15), so an address didn't reach the installed command. Readers fetched the address again
  until the line before the text said that it is already read. `body` stayed in `agents.ts`. An index row's `disable-model-invocation` counts since the indexes are read.
- 2026-12-28: not solved: a `--plugin-dir` copy of an installed plugin can't be told from it, so the installed text is read (CC-8). The README says so.
- 2026-12-28: an ask rule for one skill was passed over, in 0.11.1 too: `$.tool.check` doesn't report it, and the tests' stand-in for it did. It is read from the settings now.
- 2026-12-28: question 5 was first answered no, then decided yes by the maintainer. A mod can tell which agent calls (CC-17), so the limit is checked at the call. How the mod
  treats `tools` otherwise, other built-ins and other servers' names, is left for a later release.
