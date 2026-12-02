# Hooks & Sessions

Lifecycle hooks and session identification in OpenAI Codex CLI. **docs** (needs live verification)

## What it does

- **Stdin JSON fields:** Lifecycle hooks (`SessionStart`, `PreToolUse`, `UserPromptSubmit`, etc.) receive JSON on `stdin` carrying `session_id`, `transcript_path`, `cwd`, `hook_event_name`, and `model` (plus `turn_id` where applicable). **docs**
- **Session naming:** Interactive TUI supports `/rename <name>`, which updates local session/TUI state only; hook stdin does not stream custom rename titles. **docs**

## Open checks (to test)

- Confirm exact hook config file path, schema, and supported events on our installed Codex CLI version.
- Confirm whether hooks can inject context into the model turn (stdout JSON contract) and whether `PostToolUse` / `Stop` hooks exist.
- Confirm whether `transcript_path` records `/rename` titles (like Claude Code's `custom-title` line) so a hook can recover the human name from the transcript.
- Confirm whether `codex exec` headless runs always populate `session_id`.

## Gotchas

- Treat `session_id` as the canonical key for external state (e.g., Redis inboxes) rather than relying on `/rename` titles in hook stdin. **docs**
