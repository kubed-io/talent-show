---
name: acp
description: "Use when an editor or other client drives a coding agent over the Agent Client Protocol: wiring an agent into Zed, JetBrains, Neovim or a custom UI, or making your own agent speak ACP (sessions, prompt turns, tool calls and permission requests)."
---

# ACP, Agent Client Protocol

Read this when an editor or other client drives a coding agent: you wire an agent
into Zed, JetBrains, Neovim or a custom UI, or you make your own agent speak ACP.
ACP was started by Zed and follows LSP's shape: JSON-RPC 2.0, the client launches
the agent as a subprocess and talks over stdio, both sides negotiate capabilities
at `initialize`. The spec is [agentclientprotocol.com](https://agentclientprotocol.com)
(every page has a `.md` twin; index at [llms.txt](https://agentclientprotocol.com/llms.txt)),
and the schema and SDKs (Rust, TypeScript, Python, Kotlin, Java) are in
[agentclientprotocol/agent-client-protocol](https://github.com/agentclientprotocol/agent-client-protocol).

**Not to be confused with** the Agent Communication Protocol, IBM BeeAI's protocol
for messaging between agents, also called "ACP". It merged into A2A under the Linux
Foundation and its repository was archived in August 2025. An article about "ACP"
and agent-to-agent messaging, BeeAI or IBM means that one. **docs**
([ACP and other protocols](https://agentclientprotocol.com/get-started/related-protocols))

## Where things stand

| Version | Status | Notes |
|---|---|---|
| `protocolVersion: 1` | What agents and editors ship. Schema v1.36.1 (2026-12-07) | Grows by capabilities, not by version bumps |
| `protocolVersion: 2` | Preview: ready to build on, not frozen | Prompt response no longer ends the turn; client `fs/*`, `terminal/*` and session modes removed ([v2.md](references/v2.md)) |

The version is one integer, the major version, negotiated in `initialize`. New
features arrive as capabilities, and a capability missing from `initialize` means
unsupported. **spec** ([initialization](https://agentclientprotocol.com/protocol/v1/initialization))

## Who speaks it

**docs** ([agents](https://agentclientprotocol.com/get-started/agents),
[clients](https://agentclientprotocol.com/get-started/clients), 2026-12)

- **Clients (editors)**: Zed (external agents), JetBrains IDEs (AI Assistant),
  Neovim (agentic.nvim, avante.nvim, CodeCompanion, hermes.nvim), Emacs
  (agent-shell), VS Code and compatible editors through extensions, Visual Studio,
  Qt Creator, Sublime Text, Obsidian, Unity, plus terminal and desktop clients and
  scripted runners such as `acpx`.
- **Agents**: Gemini CLI (`gemini --acp`), GitHub Copilot CLI (`copilot --acp
  --stdio`), Cursor CLI, Kiro CLI, Goose, OpenCode (`opencode acp`), OpenHands,
  Cline, Junie, Qwen Code, Kimi CLI, Mistral Vibe, Docker Agent and many more.
  Claude Code and Codex speak it through adapters: `claude-agent-acp` (on the
  Claude Agent SDK) and `codex-acp`.
- **Antigravity**: `agy acp` runs the unmodified `agy` harness over ACP, which
  Google's 2026-11-30 terms allow, including behind a third-party UI
  ([providers/antigravity headless-and-terms.md](../../providers/antigravity/references/headless-and-terms.md)).
- The [ACP Registry](https://agentclientprotocol.com/get-started/registry) lists
  installable agents for clients that read it.

## Pages

| Topic | Read |
|---|---|
| `initialize`, capabilities, auth, `session/new` / `load` / `resume`, MCP servers, the prompt turn, `session/update`, stop reasons, cancelling, errors | [sessions-and-turns.md](references/sessions-and-turns.md) |
| Tool calls, `session/request_permission`, `fs/read_text_file` and `fs/write_text_file`, `terminal/*` | [tools-and-permissions.md](references/tools-and-permissions.md) |
| What v2 changes and how to serve both | [v2.md](references/v2.md) |

## How it relates to MCP and A2A

- **MCP**: used together. The client passes the user's MCP servers in
  `session/new` and the agent connects to them itself; a client that wants to offer
  its own tools exposes them as an MCP server in that list. ACP reuses MCP's content
  block shapes and adds coding types (diffs, plans, permission requests).
- **A2A**: a different interaction. ACP is a program driving an agent and staying in
  each turn (prompts, streamed updates, permission answers). A2A hands a task to an
  independent agent that works on its own.

**docs** ([ACP and other protocols](https://agentclientprotocol.com/get-started/related-protocols))

## Common mistakes

| Mistake | Instead |
|---|---|
| Writing logs to stdout in an agent | stdout carries only ACP messages; logs go to stderr |
| Calling `fs/*` or `terminal/*` because the client is an editor | Only when `clientCapabilities.fs.readTextFile` / `writeTextFile` / `terminal` is `true` |
| Returning a JSON-RPC error from `session/prompt` when the user cancels | Respond with `stopReason: "cancelled"`; catch the abort exception your LLM library throws |
| Leaving a `session/request_permission` unanswered after `session/cancel` | The client must answer it with `{"outcome": {"outcome": "cancelled"}}` |
| Remembering `allow_always` in the client | The agent owns remembered decisions and their scope |
| Relative paths in `fs/*` or `session/new` `cwd` | Absolute paths |
| Calling `session/load` without checking | Only when `agentCapabilities.loadSession` is `true` |
| Building a v2 agent that still waits to answer `session/prompt` | v2 answers at insertion and reports the end in a `state_update` ([v2.md](references/v2.md)) |
