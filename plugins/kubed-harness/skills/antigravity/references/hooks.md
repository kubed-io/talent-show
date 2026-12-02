# Hooks

Lifecycle hooks configured in `.agents/hooks.json`, `~/.gemini/config/hooks.json`,
or at the root of an Antigravity plugin (`<plugin>/hooks.json`). **docs** (`agy-customizations/docs/hooks.md`)

## What it does

- **Handler type:** `type: "command"` only (synchronous `sh -c`, default timeout `30`s). No HTTP, prompt, MCP-tool or JS/TS mod hooks.
- **Working directory:** The directory containing `hooks.json` (not the agent's `cwd`). Plugin hooks receive `PLUGIN_ROOT` and `PLUGIN_DATA` env vars.
- **Payload casing:** All stdin and stdout JSON keys use **camelCase** (`conversationId`, `workspacePaths`, `transcriptPath`, `artifactDirectoryPath`, `modelName`, `lastUserInput`, `hookEventName`, `cwd`).

| Event | Structure | Stdin extras | Stdout contract |
|---|---|---|---|
| `SessionStart` | Flat list | Common fields | `injectSteps` (`systemMessage`, `userMessage`, `errorMessage`) |
| `PreInvocation` | Flat list | `invocationNum`, `initialNumSteps` | `injectSteps`, `terminationBehavior` (`""` \| `"terminate"`) |
| `PostInvocation` | Flat list | Same as `PreInvocation` | `injectSteps`, `terminationBehavior` (`""` \| `"force_continue"` \| `"terminate"`) |
| `PreToolUse` | Grouped (`matcher` regex + `hooks`) | `toolCall` (`id`, `name`, `args`), `stepIdx` | `decision` (`allow` \| `deny` \| `ask` \| `force_ask`), `reason`, `permissionOverrides`, `overwrite` (shallow top-level arg merge) |
| `PostToolUse` | Grouped (`matcher` regex + `hooks`) | `toolCall`, `stepIdx`, `error` | `{}` or `overwriteResult` (replaces tool output string; hook does not receive original output) |
| `Stop` | Flat list | `executionNum`, `terminationReason`, `error`, `fullyIdle`, `continuationActive` | `decision` (`"continue"` blocks stop), `reason` (injected as system message) |

### Injecting messages

`injectSteps` accepts `{"systemMessage": {"systemMessage": "...", "metadata": {...}}}` (nested object, not a bare string). Setting `metadata.user_markdown` renders markdown inline to the human without sending it to the model (leave `systemMessage` as `""` for UI-only output).

## Open checks (to test)

- Confirm whether `ANTIGRAVITY_LS_ADDRESS` and `ANTIGRAVITY_CSRF_TOKEN` are present inside hook subprocesses, not only `run_command` shells.
- Confirm `PreInvocation` inbox injection behaviour on resumed conversations and across tool-call loops.
- Confirm whether `PostToolUse` `overwriteResult` works cleanly on MCP or built-in tools without breaking trajectory replay.

## Gotchas

- `SessionStart` runs only on brand-new conversations; resumed sessions skip it. **docs**
- `PreToolUse` `overwrite` is a shallow top-level merge—nested objects replace wholesale, and the tool result gets prefixed with a notice naming the changed keys. **docs**
- Check `continuationActive` in `Stop` hooks to avoid infinite continue loops. **docs**
