---
type: llm
focus: trace
weight: 1
---

The answer says 2026-07-28 removed SSE resumption (no event ids or Last-Event-ID), that closing the response stream is itself the cancellation signal, and that a client whose stream broke must re-issue the request as a new request with a new JSON-RPC id
