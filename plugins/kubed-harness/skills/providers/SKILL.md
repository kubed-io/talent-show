---
name: providers
description: "Use for anything about the AI coding harnesses themselves: Claude Code, OpenAI Codex CLI and Google Antigravity (`agy` CLI, Antigravity 2.0, Antigravity IDE). Covers writing subagents and agent files and deciding which tools, MCP servers or other agents they get; hooks (`hooks.json`, lifecycle hooks) and mods; plugins, marketplaces and plugin sources; skills, commands, prompts and rules; configuring MCP servers as a client (`config.toml`, `--strict-mcp-config`) and serving skills over MCP; headless runs (`claude -p`, `--agent`, `codex exec`, `agy -p`, `agy acp`); session IDs and `/rename`; `/swarm` and the local `ConversationService` API; and what each harness really does when its docs or the other harnesses say otherwise. Use it before telling anyone what a subagent can see or do, and whenever a harness behaves in a way its docs did not prepare you for."
---

# Providers

Field notes on the three big AI coding harnesses: Claude Code, Codex and
Antigravity (`agy`). They hold the features, nuances, quirks and secrets we find
by running each one, not by reading about it. The official docs are good and
change fast; these pages hold what they leave out and how to find out the next
thing quickly.

Each fact says how we know it: **tested** (with the version or surface) or
**docs** (the page). A tested fact from an older version is a lead, not a
guarantee: re-test before you build on it. Codex is still a skeleton, mostly
**docs** and open checks.

The three harnesses look alike on the surface and differ underneath. Never
assume a subagent, a plugin or a headless run behaves like the session you are in,
or like the other harness.

## Why are you here?

Pick the harness first, then open only the page you need. Each harness folder has a
`README.md` with its own "find out, don't guess" table and common mistakes.

| You are working on | Start at |
|---|---|
| Claude Code, anything | [claude/README.md](claude/README.md) |
| Codex CLI, anything | [codex/README.md](codex/README.md) |
| Antigravity (`agy`), anything | [antigravity/README.md](antigravity/README.md) |
| A Claude Code subagent or agent file, its tools and MCP servers | [claude/references/agents.md](claude/references/agents.md) |
| Claude Code MCP servers, `--strict-mcp-config`, skills served over MCP | [claude/references/mcp.md](claude/references/mcp.md) |
| Claude Code hooks and mods | [claude/references/hooks.md](claude/references/hooks.md) |
| A Claude Code plugin or marketplace | [claude/references/plugins.md](claude/references/plugins.md) |
| `claude -p` and `--agent` runs | [claude/references/headless.md](claude/references/headless.md) |
| Claude Code rules, instructions, output styles | [claude/references/rules.md](claude/references/rules.md) |
| Claude Code prompts and slash commands | [claude/references/prompts.md](claude/references/prompts.md) |
| Antigravity hooks (`hooks.json`) | [antigravity/references/hooks.md](antigravity/references/hooks.md) |
| Antigravity plugins, rules, MCP, porting a Claude Code plugin | [antigravity/references/plugins.md](antigravity/references/plugins.md) |
| Antigravity subagents, `/swarm`, `ConversationService` | [antigravity/references/agents.md](antigravity/references/agents.md) |
| `agy -p`, `agy acp`, the 2026-11-30 Terms | [antigravity/references/headless-and-terms.md](antigravity/references/headless-and-terms.md) |
| Codex hooks, session IDs, `/rename` | [codex/references/hooks.md](codex/references/hooks.md) |
| Codex MCP config, skills, `codex exec` | [codex/references/mcp-and-headless.md](codex/references/mcp-and-headless.md) |

## Side by side

Only what the pages already say. Read the linked page before relying on a cell.

| | Claude Code | Codex | Antigravity |
|---|---|---|---|
| Subagents | Agent files with frontmatter; a background subagent loses some built-in tools ([agents.md](claude/references/agents.md)) | Open question ([mcp-and-headless.md](codex/references/mcp-and-headless.md)) | `define_subagent` and `invoke_subagent`, `.agents/agents/`, `/swarm` ([agents.md](antigravity/references/agents.md)) |
| Hooks | Five handler types, plus mods ([hooks.md](claude/references/hooks.md)) | Lifecycle hooks get JSON on stdin; schema still to confirm ([hooks.md](codex/references/hooks.md)) | `hooks.json`, `command` handlers only, camelCase JSON ([hooks.md](antigravity/references/hooks.md)) |
| MCP as a client | `.mcp.json`, agent `mcpServers`, `--strict-mcp-config` ([mcp.md](claude/references/mcp.md)) | `config.toml`; resources support unconfirmed ([mcp-and-headless.md](codex/references/mcp-and-headless.md)) | `mcp_config.json` in a plugin, servers named `<plugin>_<server>` ([plugins.md](antigravity/references/plugins.md)) |
| Plugins and skills | `.claude-plugin/plugin.json`, any git marketplace ([plugins.md](claude/references/plugins.md)) | Install format still to confirm ([mcp-and-headless.md](codex/references/mcp-and-headless.md)) | `plugin.json`, official marketplace only, no commands ([plugins.md](antigravity/references/plugins.md)) |
| Rules | No plugin component; `.claude/rules` or a mod ([rules.md](claude/references/rules.md)) | Not covered yet | `rules/*.md` with a `trigger` ([plugins.md](antigravity/references/plugins.md)) |
| Headless | `claude -p`, `--agent` ([headless.md](claude/references/headless.md)) | `codex exec`; flags still to confirm ([mcp-and-headless.md](codex/references/mcp-and-headless.md)) | `agy -p`, `agy acp`, allowed on a personal subscription ([headless-and-terms.md](antigravity/references/headless-and-terms.md)) |

## Evals

`evals/<case>/` holds the test cases for these notes, one folder per case with a
`case.yaml`, a `prompt.md` and `graders/`. Tag a case `providers` plus the harness
(`claude`, `codex` or `antigravity`).

## Add what you learn

When a harness surprises you, write it down where the next agent will look: a row
in that harness's Common mistakes, a line in the matching reference, or a new
reference copied from the harness's `references/_template.md`. One or two lines
each, and always how you know: **tested** (version, and how) or **docs** (the
page). A new surprise that changes a row above belongs in this table too. If you
can't edit these notes, tell the user what to add.
