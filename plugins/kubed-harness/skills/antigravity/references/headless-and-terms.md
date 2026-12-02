# Headless, ACP & Terms of Service

What `agy -p` (headless), `agy acp`, cross-harness delegation, and Google's
updated Antigravity Terms of Service allow on a personal subscription.

## Acceptable use (Terms updated 2026-11-30)

Google updated point #6 of the Antigravity Terms of Service on **2026-11-30**
(reported by 9to5Google) to decouple Antigravity suspensions from broader Google
accounts (suspensions affect Antigravity access only, with an appeal path) and
to clarify what is permitted vs. prohibited on a personal subscription. **docs**

| Pattern | Allowed on subscription? | Notes |
|---|---|---|
| `agy -p` headless mode (scripts, CI, self-hosted runners) | **Yes** | Must run the unmodified `agy` runtime |
| Calling `agy` as a tool or subagent from another harness (e.g., Claude Code → `agy`) | **Yes** | Explicitly permitted through supported interfaces |
| Wrapping `agy acp` in a third-party UI or bridge | **Yes** | Explicitly permitted for unmodified `agy` |
| Custom agents, MCP servers, skills, rules, hooks, plugins | **Yes** | Supported extension mechanisms |
| Extracting OAuth tokens from `~/.gemini` for external tools (ADK, LiteLLM, custom scripts) | **No** | Credentials must stay inside the official `agy` runtime |
| Repurposing `agy` as a raw model/inference proxy for an external agent loop | **No** | Must use `agy` as its own harness |
| Sharing, pooling, or reselling entitlements across multiple users | **No** | Single-user personal use only |

## Shared credentials & headless runners

Antigravity separates per-surface state under `~/.gemini/`:
- `~/.gemini/antigravity/` (Antigravity 2.0) / `~/.gemini/antigravity-ide/` (IDE)
- `~/.gemini/antigravity-cli/` (`agy` CLI)
- `~/.gemini/config/` (shared plugins, rules, skills, hooks)

## Open checks (to test)

- Confirm `agy login` in a headless/remote Linux container writes credentials to a file inside `~/.gemini` (rather than an ephemeral OS keyring) so another container mounting that directory can run `agy -p` without re-authenticating.
- Confirm `agy -p` flags for JSON output, `--add-dir` (needed when `workspacePaths` in hooks would otherwise be empty), session resume, and `PreInvocation` + `Stop` mid-turn inbox injection.

## Gotchas

- Many models have stale pre-2026-11-30 knowledge claiming `agy -p` in CI or calling `agy` from Claude Code violates consumer Terms; check the 2026-11-30 update above before refusing or warning against it. **docs**
- Always invoke the unmodified `agy` binary (`agy -p` or `agy acp`) rather than reading cached OAuth tokens into custom HTTP/SDK callers. **docs**
