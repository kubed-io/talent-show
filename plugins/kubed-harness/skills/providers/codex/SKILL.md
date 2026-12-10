---
name: codex
description: "Use when building on OpenAI Codex CLI itself: writing lifecycle hooks, configuring MCP servers (`config.toml`), working with skills or subagents, running `codex exec` headless, managing session IDs or `/rename`, or when Codex behaves differently from its docs or from Claude Code and Antigravity."
---

# Codex

Part of the [providers](../SKILL.md) skill.

Field notes on OpenAI Codex CLI: what hooks, MCP servers, skills, sessions and
headless runs actually do, verified against the live CLI.

Each fact says how we know it: **tested** (with the version and how) or
**docs**. Skeleton skill—populate as we run probes and hit surprises.

## Find out, don't guess

| Question | Fastest true answer |
|---|---|
| What does a hook receive on stdin? | Dump stdin to a temp file from a `SessionStart` or `PreToolUse` hook ([hooks.md](references/hooks.md)) |
| What MCP servers and tools are configured? | Inspect `.codex/config.toml` / `~/.codex/config.toml` and run a `codex exec` probe |

## References

Load only the one you need.

| Topic | Read |
|---|---|
| Hooks & session naming: lifecycle events, stdin JSON fields, `/rename` behaviour | [hooks.md](references/hooks.md) |
| MCP, skills & headless (`codex exec`): config, resources vs tools, open probes | [mcp-and-headless.md](references/mcp-and-headless.md) |

## Common mistakes

| Mistake | Instead |
|---|---|
| Expecting a custom `/rename` session title to appear in hook stdin JSON | Hook stdin carries structural IDs (`session_id`, `turn_id`), not TUI rename titles; key external state by `session_id` ([hooks.md](references/hooks.md)) |

## Add what you learn

When Codex surprises you, write it down where the next agent will look: a row
in Common mistakes, a line in the matching reference, or a new reference copied
from [_template.md](references/_template.md). One or two lines each, and always
how you know: **tested** (version, and how), or **docs** (the page).
