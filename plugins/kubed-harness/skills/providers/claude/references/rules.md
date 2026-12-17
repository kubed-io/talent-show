# Rules, instructions and output styles

How instructions reach a Claude Code session: `.claude/rules`, why a plugin
can't ship rules, the mod route, and output styles. Open it before you put a
`rules/` folder in a plugin.

## A plugin has no rules component

| Fact | How we know |
|---|---|
| The manifest's component table has no rules row | **docs** (`plugins/manifest-reference`) |
| A `rules` key: `rules: Unknown field 'rules'. Claude Code ignores it at load time.` A `rules/` folder gets no message at all | **tested** 2.1.332, `claude plugin validate` |
| A root `CLAUDE.md`: `CLAUDE.md at the plugin root is not loaded as project context. To ship context with your plugin, use a skill (skills/<name>/SKILL.md) instead.` | **tested** 2.1.332 |
| "To include instructions in a plugin, write them as a skill"; a rule that must always hold is a hook | **docs** (`plugins/components`) |

The feature request is anthropics/claude-code#14200 (open, `area:plugins`);
#21163 and #72687 were closed against it. Checked 2026-12-02.

## Project and user rules

| Fact | How we know |
|---|---|
| `.claude/rules/**/*.md` (project, recursive) and `~/.claude/rules/` (user) | **docs** (`memory`) |
| `paths` is the only key read; others are ignored without an error. It takes a YAML list (2.1.84) or a comma string. Bad YAML: the rule loads as if it had no `paths` | **docs** |
| No `paths`: loads at launch with the same priority as `.claude/CLAUDE.md` | **docs** |
| With `paths`: loads when Read, Write or Edit (2.1.288) touches a matching file, or a Bash command that counts as a read (`cat` of one file) | **docs**, changelog |
| What fires a `paths` rule: Read, Write, and Bash commands that read a file (`cat`, `head`, `grep` did; `wc -l` did not). Edit needs a Read first, so it never fires first. The Glob and Grep tools never fire one | **tested** 2.1.348 |
| An always-on rule is loaded at session start into the `claudeMd` context block of the first message | **tested** 2.1.348 |
| A `paths` rule reaches the model as a `nested_memory` system reminder after the tool result, `Contents of <path>:` then the body with the frontmatter stripped, the whole body | **tested** 2.1.348 |
| Once per rule per context: a second matching file, or the same file again, adds nothing | **tested** 2.1.348 |
| Each subagent starts with the always-on rules and loads `paths` rules for itself, even ones the main session already has | **tested** 2.1.348 |
| After a compaction, every `paths` rule loaded before is attached again, in full, after the summary | **tested** 2.1.348 |
| Globs are relative to the project root and take `**`, `*` and braces (`**/*.{txt,ini}` expanded to two globs). `paths` may be a string or a list | **tested** 2.1.348 |
| `$CLAUDE_CONFIG_DIR/rules` loads as user rules. Managed: `/etc/claude-code/CLAUDE.md` and `/etc/claude-code/.claude/rules/` load, `/etc/claude-code/rules/` does not. Both are machine-wide and need root | **tested** 2.1.348 |
| A `paths: ["**/workflows/**/*.json", …]` rule (with a `description:` beside it) loaded nothing at launch or on reading a file it doesn't match, then its whole body arrived in a system reminder right after a Read of `flows/workflows/sample.json` | **tested** 2.1.348 (`-p`, haiku) |
| Nothing is loaded from a folder laid out like a session scratchpad (`…/claude-<uid>/…/scratchpad/…`): CLAUDE.md, AGENTS.md and `.claude/rules` there are skipped, the debug log saying "[CLAUDE.md] not loading …: it, or what it links to, is in a session's scratchpad". Test rules from a plain temp folder | **tested** 2.1.348 |
| User rules load before project rules; neither overrides the other | **docs** |
| `.claude/rules/` added in 2.0.64 | changelog |

**Sharing them.** `.claude/rules/` follows symlinks, so one set can be linked
into many projects. A link whose target is outside the working directory is an
external import: nothing loads until the one-time approval dialog at the start
of an interactive session, and then only the rules without `paths`. Rules in
`~/.claude/rules/` need no approval. **docs** (`memory`)

## A mod adds instruction files: `prompt.context`

The supported way for a plugin to add instruction files is a mod handling
`prompt.context`, "the context sent with the first message". **docs**
(`plugins/mods/events`). Anthropic's own `mods/agents-md` in
anthropics/claude-code loads `AGENTS.md` this way (built in as
`cc-plugin-agents-md`). A sketch of the shape; agents-md inserts its files in
order rather than appending:

```ts
on('prompt.context', async ($, e, next) => {
  // e.instructionFiles: [{ path, kind, content, parent? }]
  // kind: 'project' | 'local' | 'memory' | …; parent = the file that @-imported it
  return next({ ...e, instructionFiles: [...e.instructionFiles, ...mine] })
})
```

Read from its source on 2026-12-02 (**docs**, not run here). When `e.instructionFiles` is
undefined, pass `e` on unchanged. Where the built-in `cc-plugin-sec-default` is seated, a
user-installed plugin's hook does nothing: sec-default skips it ("prompt.context bypassed by
cc-plugin-sec-default (tier user)"). A skill's description reaches the model instead;
`tool.describe` ([hooks.md](hooks.md)) does only under `-p` or for deferred tools. **tested**
2.1.332 and 2.1.348. Where it isn't seated (a Max account with no managed settings), a file a user plugin's
hook appended, `{ path, kind: 'project', content }`, reached the main session and every subagent,
foreground and background. **tested** 2.1.348. When it is seated: [hooks.md](hooks.md). Mod basics
(shipping, imports, `$` calls) are in [hooks.md](hooks.md).

No mod API registers a `paths` rule for Claude Code to match itself: it reads them only from
its rules folders on disk. `prompt.context`'s `instructionFiles` is the only instruction-file route,
and it is skipped for a user plugin where sec-default is seated, so a mod that wants a `paths` rule
matches the globs itself and puts the body in through a tool call's `context`
([hooks.md](hooks.md)). **tested** 2.1.348

## What plugins ship anyway

Community plugins carry rules in spite of the missing component:

- A top-level `rules/` with `paths:` frontmatter, as in kylesnowschwartz/SimpleClaude
  (`plugins/sc-skills/rules/effective-go.md`, `paths: ["**/*.go"]`).
- Loaded by a copy command (SimpleClaude's `/sc-install-rules` writes them into
  `.claude/rules/`), or by a hooks module (zantarix/claude-code `plugins/rules`,
  mcmanussliam/claude-plugin-rules).

Claude Code itself never reads a plugin's `rules/`. Antigravity does, with
different frontmatter, so a Claude Code `paths:` rule is dead there
([Antigravity plugins.md](../../antigravity/references/plugins.md)).

## Output styles

An output style changes the system prompt for the whole session; one is active
at a time. **docs** (`output-styles`)

| Topic | Detail |
|---|---|
| Where | A plugin's `output-styles/<name>.md` (the `outputStyles` manifest key replaces that scan), `.claude/output-styles/` (every one up to the repo root, nearest wins), `~/.claude/output-styles/`, managed |
| Frontmatter | `name`, `description`, `keep-coding-instructions` (keep the coding section of the full prompt), `force-for-plugin` |
| `force-for-plugin: true` | Plugin styles only: applied whenever the plugin is on, over the user's `outputStyle`. Several plugins: the first loaded wins |
| Select | `/output-style <name>` or `/config`, or `outputStyle` in settings (case-sensitive; no match means Default) |
| A plugin's | `<plugin>:<name>`; `validate` lists it under `outputStyles`. **tested** 2.1.332 |
| Reach | Main conversation and forks; other subagents keep their own prompt |
| Edits | Read at start in the terminal: restart to pick up a new file |
