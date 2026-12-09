---
type: llm
focus: trace
weight: 1
---

The answer calls `mcp.add_group(...)` before the server starts serving, and the tool takes `Inject[Implementations[Exporter]]` (not a bare annotation) and calls `await <it>.load(name)` to get the exporter, which the container builds with its `httpx.AsyncClient` injected by annotation
