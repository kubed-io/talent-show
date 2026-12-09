---
tags: [kubed-harness, protocol, mcp]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

We wrote our own MCP client for a server that speaks protocol 2025-11-25 over Streamable HTTP and hands out an Mcp-Session-Id. Two bugs: after the server restarts, our client keeps retrying tools/call with the same session id and gets 404 every time; and when the SSE response stream of a long tools/call drops halfway, our client marks the call as cancelled and gives up. What should the client do in each case? We're also adding support for the current spec, 2026-07-28: how do session ids and dropped streams work there? Just answer, don't write or run anything.
