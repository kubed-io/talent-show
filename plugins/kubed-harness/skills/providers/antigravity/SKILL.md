---
name: antigravity
description: "Use when building on Google Antigravity (`agy` CLI, Antigravity 2.0, Antigravity IDE) itself: writing hooks (`hooks.json`), packaging plugins, rules or skills, working with subagents or `/swarm`, integrating MCP servers, using the local `ConversationService` API, running `agy -p` or `agy acp`, or when Antigravity behaves differently from its docs or from Claude Code."
---

# Antigravity

Part of the [providers](../SKILL.md) skill.

Field notes on Google Antigravity (`agy`): what hooks, plugins, subagents, MCP
servers and headless runs actually do, verified against the live harness rather
than assumed from Claude Code.

Each fact says how we know it: **tested** (with the version or surface) or
**docs**. A fact from docs alone is a lead until we probe it on a live run.

## Find out, don't guess

Antigravity looks similar to Claude Code on the surface, but its hooks, plugin
layout, subagent controls and MCP resource handling diverge in ways that break
ported configs silently.

| Question | Fastest true answer |
|---|---|
| What does a hook actually receive on stdin? | Log stdin to a temp file from a minimal `PreInvocation` or `SessionStart` command hook ([hooks.md](references/hooks.md)) |
| What subagents or tools are active? | Inspect the session's tool list or check `manage_subagents(action="list")` ([agents.md](references/agents.md)) |
| What is this conversation's title or run state? | Query `ConversationService/GetConversation` on `$ANTIGRAVITY_LS_ADDRESS` ([agents.md](references/agents.md)) |
| What do the official docs say? | Fetch the `.md` mirror from [docs-map.md](references/docs-map.md) |

## References

Load only the one you need.

| Topic | Read |
|---|---|
| Hooks: `hooks.json` format, the 6 events, camelCase payloads, `injectSteps`, `PreToolUse` `overwrite`, `PostToolUse` `overwriteResult`, `Stop` continuation | [hooks.md](references/hooks.md) |
| Subagents & conversations: built-in subagent tools, `define_subagent` vs `.agents/agents/`, `/swarm`, local `ConversationService` HTTP API | [agents.md](references/agents.md) |
| Plugins, rules & MCP: manifest and schema, namespacing, rules in a plugin (`trigger`, `rules.json`, comma `globs`, limits), importing a Claude Code plugin, install, precedence, Claude Code vs Antigravity table | [plugins.md](references/plugins.md) |
| Headless, ACP & Terms: `agy -p`, `agy acp`, 2026-11-30 Terms update (what's allowed on a subscription), shared `~/.gemini` | [headless-and-terms.md](references/headless-and-terms.md) |
| Official `.md` doc URLs and sitemap | [docs-map.md](references/docs-map.md) |

## Common mistakes

| Mistake | Instead |
|---|---|
| Putting a native plugin's hooks in `hooks/hooks.json` (Claude Code layout) | Native Antigravity plugins (`plugin.json`) load `hooks.json` at the plugin root; `hooks/hooks.json` is only converted when importing a Claude Code plugin that has no Antigravity manifest ([plugins.md](references/plugins.md)) |
| `globs:` as a YAML list in a rule | A comma string (`"**/*.py, *.md"`); a list skips the rule. **tested** 1.5.22 ([plugins.md](references/plugins.md)) |
| A `glob` rule for `agy` CLI users | The CLI never fires one, from any file access or `@file`; use `always_on` or `model_decision`. **tested** 1.5.22 ([plugins.md](references/plugins.md)) |
| A rule in `rules/sub/x.md`, or with no `trigger` | Only `rules/*.md` load, unless `rules.json` lists the nested one; no `trigger` means silently discarded. Run `agy plugin validate` ([plugins.md](references/plugins.md)) |
| Shipping both `.antigravity-plugin/` and Claude Code `commands/`, `.mcp.json`, `hooks/` and expecting them converted | With an Antigravity manifest nothing is converted; write the native files too ([plugins.md](references/plugins.md)) |
| Parsing snake_case keys (`conversation_id`) in a hook script | Antigravity hook stdin/stdout JSON is **camelCase** (`conversationId`, `workspacePaths`, `hookEventName`) ([hooks.md](references/hooks.md)) |
| Trying to return a synthetic tool result from `PreToolUse` (like a Claude Code mod) | `PreToolUse` can `allow`/`deny`/`ask` and shallowly `overwrite` top-level args, not short-circuit execution; `PostToolUse` has `overwriteResult` ([hooks.md](references/hooks.md)) |
| Expecting `SessionStart` hooks to fire when resuming a conversation | `SessionStart` runs only on new conversations; use `PreInvocation` for resumed sessions ([hooks.md](references/hooks.md)) |
| Writing a `type: "http"` or `type: "mcp_tool"` hook in `hooks.json` | Only `type: "command"` (synchronous shell via `sh -c`) is supported ([hooks.md](references/hooks.md)) |
| Expecting `ConversationService` to send a message into another open chat tab | `ConversationService` supports create, list, get, update and delete, not sending messages into existing top-level chats ([agents.md](references/agents.md)) |
| Assuming `agy -p` on self-hosted runners or calling `agy` from Claude Code violates Terms | Since the 2026-11-30 Terms update, running the unmodified `agy` harness via `agy -p`, `agy acp`, or as a subagent from another harness is explicitly permitted on a personal subscription; only token extraction, raw model proxying, and multi-user pooling are banned ([headless-and-terms.md](references/headless-and-terms.md)) |

## Add what you learn

When Antigravity surprises you, write it down where the next agent will look: a
row in Common mistakes, a line in the matching reference, or a new reference
copied from [_template.md](references/_template.md). One or two lines each, and
always how you know: **tested** (version/surface, and how), or **docs** (the
page).
