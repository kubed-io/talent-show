# Plugins, Rules & MCP

Discovery roots, plugin structure, installation paths, validation, modular rules
and MCP client details in Antigravity. **docs** (`antigravity.google/docs/plugins.md`,
`build-plugins.md`, `agy-customizations/docs/json_configs.md`)

## Discovery roots & precedence

From highest to lowest priority:

1. Workspace hierarchical walk from `cwd` up to repo root (`.agents/`, `.agent/`, `_agents/`, `_agent/`, `AGENTS.md`, `GEMINI.md`)
2. Workspace declared JSON configs (`skills.json`, `plugins.json`)
3. Global discovery (`~/.gemini/config/`)
4. Built-in customizations
5. Global declared JSON configs

## Native plugin layout

```text
plugins/<plugin-name>/
  plugin.json             # required manifest (or .antigravity-plugin/plugin.json for multi-tool repos)
  README.md               # optional Marketplace/UI detail doc (never read by agent)
  assets/logo.svg         # optional 1:1 square icon (>= 128x128)
  scripts/                # optional helper scripts (executable 0755)
  mcp_config.json         # optional MCP servers (${PLUGIN_ROOT}, ${PLUGIN_DATA}, per-server variables)
  hooks.json              # optional lifecycle hooks (at plugin root, NOT hooks/hooks.json)
  skills/<name>/SKILL.md  # optional skills (frontmatter name must match folder name)
  agents/<name>.md        # optional custom agents & subagents
  rules/AGENTS.md         # optional always-on rule (or rules/<name>.md with trigger frontmatter)
```

Official manifest JSON Schema: `https://antigravity.google/schemas/v1/plugin.json`
(`name` is strict kebab-case `^[a-z0-9]+(-[a-z0-9]+)*$`; do not prefix `name` or
`displayName` with `Antigravity`, `Gemini`, `Claude`, or `Cursor`). **docs**

## Ways a plugin installs

Antigravity has **no custom URL-catalog marketplace** and no `--plugin-url <zip>`
flag like Claude Code. **docs** (`plugins.md`, `json_configs.md`)

| Source | Command / Path | Notes |
|---|---|---|
| Official / partner Marketplace | `agy plugin install <name>` or `<name>@antigravity-plugins-partners` | Requires active `agy` sign-in; syncs across App, IDE and CLI |
| GitHub repository URL | `agy plugin install https://github.com/<owner>/<repo>` | Stages into `~/.gemini/config/plugins/<name>/` |
| Local directory | `agy plugin install ./my-plugin` (or `/plugin install <path>` in TUI) | Stages into `~/.gemini/config/plugins/<name>/`; also imports Claude/Gemini extensions |
| Drop unpacked folder on disk | `.agents/plugins/<name>/` (workspace) or `~/.gemini/config/plugins/<name>/` (global) | Auto-discovered with no CLI call |
| External directory (`plugins.json`) | `.agents/plugins.json` or `~/.gemini/config/plugins.json` | `{"entries": [{"path": "..."}]}` scanned 1 level deep; supports `include_only`, `exclude`, `inherits` |
| Import existing extensions | `agy plugin import claude` or `agy plugin import gemini` | Migrates from `~/.claude/plugins/` or `~/.gemini/extensions/` |

Remote `.zip` bundles (e.g., served over HTTP by `quick-mcp`) install by fetching
and unpacking to a local directory, then running `agy plugin install <dir>` or
extracting straight into `~/.gemini/config/plugins/<name>/` (or `.agents/plugins/<name>/`).

## Validation & multi-tool repos

`agy plugin validate [--strict] [--json] ./my-plugin` runs the real loader:

- `.antigravity-plugin/plugin.json` takes precedence over root `plugin.json` and lets one repo ship alongside `.claude-plugin/plugin.json`.
- `.mcp.json`, `mcp.json`, root `AGENTS.md`, `hooks/hooks.json`, and `commands/` are safely ignored in native Antigravity plugins (emitting warnings under `--strict`, which CI can filter via `--json`).
- Antigravity has **no `commands/` folder**—slash-invoked prompts live as skills under `skills/<name>/SKILL.md` (invoked via `/<name>`).

## Path variables

| Context | How to reference bundled files |
|---|---|
| `mcp_config.json` (`args`, `cwd`, `env`) | `${PLUGIN_ROOT}`, `${PLUGIN_DATA}` (also exported as env vars to the server process) |
| `SKILL.md` | Paths relative to the skill folder (`scripts/...`, `references/...`), not `${CLAUDE_PLUGIN_ROOT}` |
| `hooks.json` | Relative paths from `<plugin-root>` (`./scripts/...`); `cwd` is `<plugin-root>`, and `PLUGIN_ROOT`/`PLUGIN_DATA` are exported as env vars |

## Open checks (to test)

- Confirm whether `agy plugin install https://github.com/<owner>/<repo>` supports subdirectory paths or branch/tag refs.
- Confirm MCP Tasks (`io.modelcontextprotocol/tasks` / SEP-1686) behaviour in Antigravity across CLI, IDE and 2.0 app.
- Confirm how Antigravity handles MCP `resources/list` + `resources/read` vs hidden tools and MCP server instruction length limits.
- Confirm how `agy plugin install <local-dir>` stages a Claude-format bundle (`commands/`, `hooks/hooks.json`, `.mcp.json`) vs a native Antigravity bundle.

## Gotchas

- Native plugins (`plugin.json` / `.antigravity-plugin/plugin.json`) load `hooks.json` strictly from the plugin root; `hooks/hooks.json` is only staged when importing a pure Claude Code or Gemini CLI extension. **docs**
- `commands/` is ignored with a warning in native plugins; prompts/commands must be packaged as `skills/<name>/SKILL.md`. **docs**
- Modular rules under `rules/*.md` require YAML frontmatter with a snake_case `trigger` (`always_on`, `model_decision`, `glob`, `manual`), and `globs` must be a comma-separated string, not a YAML array. Nested subdirectories are ignored unless listed in `rules.json`. **docs**
- `variables` for user-prompted credentials go inside `mcpServers.<server>.variables` in `mcp_config.json`, not at the root. **docs**
- A plugin's enabled/disabled state is stored in `config.json` under `plugins.<dir>.enabled` (keyed by directory name, not `plugin.json` `name`) and survives updates. **docs**
