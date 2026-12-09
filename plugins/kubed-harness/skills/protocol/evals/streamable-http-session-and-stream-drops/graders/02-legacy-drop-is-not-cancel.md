---
type: llm
focus: trace
weight: 1
---

The answer says that in 2025-11-25 a dropped SSE stream is not a cancellation: the client can resume by an HTTP GET with Last-Event-ID (when the server sent event ids), and to cancel it sends notifications/cancelled
