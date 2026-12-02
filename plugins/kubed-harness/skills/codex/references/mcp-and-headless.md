# MCP & Headless (`codex exec`)

Configuring MCP servers, skills, and headless probes in Codex CLI. *(Skeleton — fill in from live probes.)*

## What it does

- **MCP config:** Lives in `.codex/config.toml` / `~/.codex/config.toml`. **docs**

## Open checks (to test)

- Confirm Streamable HTTP MCP auth (OAuth vs static bearer headers) in Codex CLI.
- Confirm whether Codex reads MCP resources (`resources/list`, `resources/read`) natively or needs `mcp-kb`'s `?resources=off` tool mirror.
- Confirm MCP Tasks (`io.modelcontextprotocol/tasks` / SEP-1686) support.
- Confirm plugin / bundle install format vs Claude Code (`quick-mcp` bundles).
- Confirm `codex exec` JSON/NDJSON output format, flags, and resume behaviour.

## Gotchas

*(Add as found — one or two lines each, with **tested** version or **docs** source.)*
