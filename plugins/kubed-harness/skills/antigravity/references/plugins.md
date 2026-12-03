# Plugins, Rules & MCP

Plugin layout, manifest, rules in a plugin, importing a Claude Code plugin,
install and discovery, and how it all compares with Claude Code. **docs**
(`plugins.md`, `build-plugins.md`, `rules.md`, `customization-discovery.md`);
**tested** facts name the `agy` version.

## Native plugin layout

The manifest is `plugin.json` at the plugin root, or in `.antigravity-plugin/`
(wins over the root one) or `.gemini-plugin/` (1.3.2). Components stay at the
plugin root either way. **docs**, changelog

```text
<plugin-root>/
  plugin.json             # or .antigravity-plugin/plugin.json, .gemini-plugin/plugin.json
  README.md               # Marketplace detail view only, never read by the agent
  assets/logo.svg         # optional square icon
  skills/<name>/SKILL.md  # frontmatter name must match the folder
  agents/<name>.md        # or agents/<name>/agent.md
  rules/AGENTS.md         # always on, no frontmatter (or rules/GEMINI.md)
  rules/<name>.md         # needs trigger frontmatter (below)
  hooks.json              # at the root, NOT hooks/hooks.json
  mcp_config.json         # ${PLUGIN_ROOT}, ${PLUGIN_DATA}, per-server variables
  scripts/                # helper scripts (0755)
  bin/                    # tools the agent runs by name (1.3.2)
  skills.json, rules.json, agents.json   # list extra or nested items (1.1.15, 1.3.3)
  sidecar.json, sidecars.json            # sidecars (1.4.3, 1.5.0)
  auth.json               # API-key providers (1.4.12)
```

## Manifest schema

Live schema: `https://antigravity.google/schemas/v1/plugin.json`. The copy
embedded in `build-plugins.md` is stale.

| Rule | Detail |
|---|---|
| Required | `name` only; `additionalProperties: false` |
| `name` pattern | `^[a-zA-Z0-9_-]+$`. Kebab-case is only a Marketplace warning (1.4.9); `validate` even passed `probe.rules` with a warning. **tested** 1.5.22 |
| No `rules` or `components` field | `validate`: `unknown field "rules" is ignored`. **tested** 1.5.22 |
| `skills` | Adds skill paths on top of `skills/` |
| `category` | Accepted silently (1.5.3). **tested** 1.5.22 |
| Branding | Don't start `name`/`displayName` with Antigravity, Gemini, Claude or Cursor. **docs** |

## Names in a session

| Component | Name | Clash |
|---|---|---|
| Skill | `<plugin>:<skill>` | None with your own skills. **docs** (`customization-discovery`) |
| MCP server | `<plugin>_<server>` | **docs** |
| Rule | No namespace: listed by file name (`agy plugin list --json`) | Rules are cumulative, never replaced. **tested** 1.5.22 |

## Rules in a plugin

Plugin rules apply by themselves while the plugin is enabled. **docs**

| Fact | How we know |
|---|---|
| Only the immediate `.md` children of `rules/` load. A nested rule loads only if `rules.json` lists it; unlisted, it is dropped with no warning | **tested** 1.5.22 (`validate` counts) |
| A plugin-root `rules.json` works: `{"entries":[{"path":"rules","include_only":["nested/deep.md"]}]}`; a top-level `"exclude": ["x.md"]` works too | **tested** 1.5.22 |
| `trigger` is required: `always_on`, `model_decision`, `glob` or `manual` (snake_case) | **docs** |
| `description` is required for `model_decision` (`validate` warns without it) | **tested** 1.5.22 |
| `globs` is required for `glob` (`validate`: `a glob rule needs globs, or it never applies`); singular `glob:` and an absolute-path glob pass `validate` | **tested** 1.5.22 |
| **`globs` must be a comma string** (`"**/*.py, *.md"`). A YAML list is a hard error and the rule is skipped (`cannot unmarshal !!seq into string`). Quote a leading `*` | **tested** 1.5.22 |
| No frontmatter, or an unknown trigger (`alwaysOn`): silently discarded at run time; `validate` says `✗ no valid trigger in the frontmatter, so the rule never applies`. `rules/AGENTS.md`/`GEMINI.md` is the exception: inlined as always on | **tested** 1.5.22, 2026-12-03 (`-p`) |
| 24,000 bytes per file (truncated, after `@[label](path)` includes) | **docs** |
| **Plugin rules count toward the 20,000-token always-on budget.** Over it, the largest are demoted whatever their name, to `- <path>: <description>` (`- <path>` with no description) under `…exceeded the rules token budget…`. The kept rules came to 59 KB; with the 20 KB one, 79 KB, it was over | **tested** 1.5.22, 2026-12-03 (`-p`, six 12–22 KB rules: the 20 and 22 KB ones demoted) |
| **The CLI never activates a `glob` rule**, plugin or workspace `.agents/rules/` (below) | **tested** 1.5.22, 2026-12-03 (`-p`) |
| `manual`: not in the CLI prompt at all, and `-p` passes `@rules:x`, `@[x]`, `@[x](path)` through as plain text. Only the App's `@`-mention (`@rules:`) reaches it | **tested** 1.5.22, 2026-12-03 (`-p`); App **docs** |

**The prompt shape**, **tested** CLI 1.5.22, 2026-12-03 (`-p`; read from the saved request):

- `always_on` rules and `rules/AGENTS.md` are inlined as `<RULE[/abs/path]>…</RULE[/abs/path]>` inside `<user_rules>`: plugin rules first, then the workspace's.
- `model_decision` rules appear as `- file:///…: <description>` under the conditional rules.
- `glob` and `manual` rules are not listed anywhere, even a `glob` rule with a `description`.

**`glob` in the CLI**, **tested** 1.5.22, 2026-12-03, `gemini-4-carbon-low` (`claude-sonnet-5-5-low` for read and write):

- Shapes tried, plugin and workspace: `"*.py"`, `"**/*.py"`, `"src/**/*.py"`, `"src/lib.py"`, `"lib.py"`, `"*.md"`, an absolute `"/…/ws/src/**/*.py"`, and singular `glob:`.
- Triggers tried: `read_file`, `edit_file`, `write_file` (new file and append), `@src/lib.py` in the prompt (`-p` passes it as plain text), and a `-c` second turn after all of them. None put a marker in the request.
- So what globs match against (relative, absolute or basename) can't be seen from the CLI.
- Why, from the binary: triggered rules hang off the IDE's `view_file` and code-action steps (`ShowTriggeredMemories`). The CLI's `read_file`/`edit_file`/`write_file` record as `GENERIC` steps, so nothing checks the globs. Ship CLI guidance as `always_on` or `model_decision`.
- Gemini Carbon Low invented a `<system_notification>` of matched rules, with made-up files, when asked whether it saw any. Ask for a random marker and check the request, never the model's word.
- The request is in `~/.gemini/antigravity-cli/conversations/<id>.db`, table `gen_metadata`; only the last model call's prompt is kept in full. `transcript_full.jsonl` has the steps, not the prompt.

## Importing a Claude Code plugin

`agy plugin install <dir>` on a Claude Code plugin (no Antigravity manifest)
converts it. **tested** 1.5.22, scratch `HOME`:

| Claude Code part | Becomes |
|---|---|
| `.claude-plugin/plugin.json` | Root `plugin.json` |
| `commands/<x>.md` | Skill `<plugin>-cmd-<x>`, `$ARGUMENTS` left as is |
| `.mcp.json` | `mcp_config.json`; `${CLAUDE_PLUGIN_ROOT}` resolved to the install path; an http server's `url` becomes `serverUrl` |
| `hooks/hooks.json` | Root `hooks.json`; matcher `Bash` → `run_command`; `UserPromptSubmit` skipped with a warning |
| `rules/` | Copied verbatim, but a `paths:` rule has no trigger, so it is dead |
| `agents/` | Copied; a comma-string `tools:` (`Read, Grep`) fails to load |

With `.antigravity-plugin/plugin.json` beside `.claude-plugin/`, the Antigravity
manifest wins and **nothing is converted**: no `-cmd-` skills, no
`mcp_config.json`, no `hooks.json`, though the summary still says the commands
were converted. **tested** 1.5.22. `agy plugin validate` on a Claude-only plugin
fails: `This looks like a Claude Code plugin: plugin install converts it, but it
doesn't load as is`. **tested** 1.5.22

## Install and distribution

Antigravity has no custom URL-catalog marketplace and no `--plugin-url`.

| Source | Command / path | Notes |
|---|---|---|
| Marketplace | `agy plugin install <name>`, `<name>@antigravity-plugins-official`, `<name>@antigravity-plugins-partners` | Needs `agy` sign-in |
| GitHub | `agy plugin install https://github.com/<owner>/<repo>` | Subpath and branch (`/tree/<branch>/<path>`) since 1.0.7 |
| Local directory | `agy plugin install ./my-plugin` | Copies into `~/.gemini/config/plugins/<name>/`; converts a Claude Code plugin |
| A zip | Refused: `install target must be a directory`. **tested** 1.5.22 | Unpack it, then install the folder |
| Drop a folder | `.agents/plugins/<name>/` or `~/.gemini/config/plugins/<name>/` | Auto-discovered |
| `plugins.json` | `.agents/plugins.json` or `~/.gemini/config/plugins.json` | `entries`, `inherits`, `exclude`, `include_only`; one level deep. A workspace one can't point outside the repo (1.5.2) |
| Import | `agy plugin import claude` / `gemini` | Reads Claude Code's installed list, skips disabled and project-only plugins |

`agy plugin validate [--strict] [--json] <target>` runs the real loader. The
target can be a folder, a `.zip` (file or https URL), a GitHub URL with
`/tree/<branch>/<path>`, or a `marketplace.json` (1.5.11). It only reads; nothing
is installed. **tested** 1.5.22 (`--help`)

Enabled state lives in `config.json` at `plugins.<dir>.enabled`, keyed by the
directory name, not `name`, and survives updates. **docs**

## Which one wins

For skills and custom agents with the same name, highest first. **docs**
(`customization-discovery`)

1. The personal folder in the repository (`.gemini/config.json` `personal_customization_dir`, such as `people/{user}`).
2. The workspace, with the manifests in its `.agents/` folders.
3. `~/.gemini/config/`, with its manifests.
4. Built-in skills and agents.

The CLI's `~/.gemini/antigravity-cli/skills/` and `~/.gemini/skills/` beat all of
these, and `exclude` lists don't hide them; the App doesn't read them. Rules don't
compete: every rule found is loaded.

## Claude Code vs Antigravity plugins

| | Claude Code | Antigravity |
|---|---|---|
| Manifest | `.claude-plugin/plugin.json` | `plugin.json`, `.antigravity-plugin/` (wins) or `.gemini-plugin/` |
| Name | Reserved `claude-…`, `cc-plugin-…` refused by `validate` | `^[a-zA-Z0-9_-]+$`; kebab-case only for the Marketplace |
| Skills | `/<plugin>:<skill>` | `<plugin>:<skill>` |
| Commands | `commands/<x>.md` → `/<plugin>:<x>` | None; imported as skill `<plugin>-cmd-<x>` |
| Rules | **No component** (`rules` key: unknown field); ship a skill or a mod ([claude rules.md](../../claude/references/rules.md)) | `rules/AGENTS.md` + `rules/<name>.md` with `trigger`, always loaded while enabled |
| Hooks | `hooks/hooks.json`, five handler types, mods | Root `hooks.json`, `command` only ([hooks.md](hooks.md)) |
| MCP | `.mcp.json`, `${CLAUDE_PLUGIN_ROOT}` | `mcp_config.json`, `${PLUGIN_ROOT}`, servers `<plugin>_<server>` |
| Output styles | `output-styles/`, `<plugin>:<name>` | None |
| Install a zip | `--plugin-dir x.zip`, `--plugin-url`, `archive` source | Refused; `validate` reads one |
| Marketplaces | Any git repo or URL with `marketplace.json` | Official and partners only |

## Path variables

| Context | How to reference bundled files |
|---|---|
| `mcp_config.json` (`args`, `cwd`, `env`) | `${PLUGIN_ROOT}`, `${PLUGIN_DATA}` (also exported as env vars to the server process) |
| `SKILL.md` | Paths relative to the skill folder (`scripts/...`, `references/...`), not `${CLAUDE_PLUGIN_ROOT}` |
| `hooks.json` | Relative paths from `<plugin-root>` (`./scripts/...`); `cwd` is `<plugin-root>`, and `PLUGIN_ROOT`/`PLUGIN_DATA` are exported as env vars |

## Agent Plugins 1.0

A `plugin.json` that declares the agent-plugins.org `$schema` loads only behind
the `enable-agent-plugins-spec` flag (the string is in the 1.5.22 binary). That
spec has no rules.

## Open checks (to test)

- Confirm MCP Tasks (`io.modelcontextprotocol/tasks` / SEP-1686) behaviour in Antigravity across CLI, IDE and 2.0 app.
- Confirm how Antigravity handles MCP `resources/list` + `resources/read` vs hidden tools and MCP server instruction length limits.
- Confirm a `glob` rule fires in the App or IDE (never in CLI 1.5.22), and what its globs match: a workspace-relative path, an absolute path or the basename.
- Confirm a builtin plugin's rules skip the budget (the CLI's embedded rules doc says so).

## Gotchas

- `hooks/hooks.json` is never read from a native plugin; `validate` warns (changelog 1.4.3). Importing a Claude Code plugin converts it to a root `hooks.json` (**tested** 1.5.22).
- `commands/` is ignored in a native plugin; package prompts as `skills/<name>/SKILL.md`. **docs**
- A root `AGENTS.md` in a plugin is ignored on purpose: plugin rules load only from `rules/`. **docs**
- `variables` for user-prompted credentials go inside `mcpServers.<server>.variables` in `mcp_config.json`, not at the root. **docs**
- `agy plugin install` writes `~/.gemini/config/`; probe with a throwaway `HOME`. **tested** 1.5.22
