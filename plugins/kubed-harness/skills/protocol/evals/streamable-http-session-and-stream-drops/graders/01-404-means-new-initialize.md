---
type: llm
focus: trace
weight: 1
---

The answer says that on a 404 for a request carrying Mcp-Session-Id (2025-11-25), the client must start a new session by sending a new initialize request without the session id header, instead of retrying with the old id
