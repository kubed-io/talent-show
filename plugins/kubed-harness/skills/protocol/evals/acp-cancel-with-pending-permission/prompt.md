---
tags: [kubed-harness, protocol, acp]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

I'm building both sides of an Agent Client Protocol integration (protocol version 1): an editor plugin and the coding agent it launches over stdio. During a prompt turn the agent sent `session/request_permission` to run `rm -rf build`, and while that dialog is still open the user clicks Stop. Our LLM SDK then throws an AbortError inside the agent, which currently surfaces as a JSON-RPC error on `session/prompt`, and the editor shows it as a failure. What exactly should the editor send, what happens to the open permission request, and what should the agent return? Also: when a user picks "Always allow" for a command, should the editor or the agent remember that? Answer only, no code changes.
