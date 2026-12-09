---
tags: [kubed-harness, protocol, a2a]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

Our client was written from an older A2A tutorial and now talks JSON-RPC to an agent whose Agent Card says protocolVersion 1.0. It calls `message/stream` with no extra headers, checks `task.status.state === "input-required"` to know when to ask the user, and keeps reading the stream until an event has `final: true`. When the user answers the question, it sends a new message carrying only the `contextId`. When a task is completed and the user wants a change, it sends another message with that task's `taskId`. Which of these are wrong for A2A 1.0, and what should each be instead? Answer only, don't write code or run anything.
