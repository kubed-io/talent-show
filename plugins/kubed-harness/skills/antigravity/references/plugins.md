# Plugins, Rules & MCP

Discovery roots, plugin structure, modular rules and MCP client details in
Antigravity. **docs** (`agy-customizations/SKILL.md`, `agy-customizations/docs/plugins.md`)

## Discovery roots & precedence

From highest to lowest priority:

1. Workspace hierarchical walk from `cwd` up to repo root (`.agents/`, `.agent/`, `_agents/`, `_agent/`, `AGENTS.md`, `GEMINI.md`)
2. Workspace declared JSON configs (`skills.json`, `plugins.json`)
3. Global discovery (`~/.gemini/config/`)
4. Built-in customizations
5. Global declared JSON configs

## Native plugin layout

```text
plugins/<plugin_name>/
  plugin.json       # required marker (name, author, homepage, repository, disabled)
  mcp_config.json   # optional MCP servers
  hooks.json        # optional lifecycle hooks (at plugin root, NOT hooks/hooks.json)
  rules/AGENTS.md   # optional rules
  skills/<name>/SKILL.md
```

## Open checks (to test)

- Confirm MCP Tasks (`io.modelcontextprotocol/tasks` / SEP-1686) behaviour in Antigravity across CLI, IDE and 2.0 app.
- Confirm how Antigravity handles MCP `resources/list` + `resources/read` vs hidden tools and MCP server instruction length limits.
- Confirm how `agy plugin install` stages a remote `quick-mcp` bundle archive (`marketplace.json` + `.zip`).

## Gotchas

- Native plugins (`plugin.json`) load `hooks.json` strictly from the plugin root; `hooks/hooks.json` is only staged by `agy plugin install` when importing a Claude Code or Gemini CLI extension. **docs**
- Modular rules under `rules/*.md` require YAML frontmatter with a snake_case `trigger` (`always_on`, `model_decision`, `glob`, `manual`); nested subdirectories are ignored unless listed in `rules.json`. **docs**
- A plugin's enabled/disabled state is stored in `config.json` under `plugins.<dir>.enabled` and survives plugin updates. **docs**
