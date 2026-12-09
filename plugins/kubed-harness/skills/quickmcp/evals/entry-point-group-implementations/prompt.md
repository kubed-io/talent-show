---
tags: [kubed-harness, quickmcp]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

Our server is built on kubed-mcp: `QuickMCP("reports", ...)`, package `kubed.reports`, distribution `kubed-reports`. We want report exporters (pdf, csv, and later ones) that other installable packages can provide, picked by name at call time from a tool argument. Each exporter needs an `httpx.AsyncClient` that the server already registers as a singleton. Show how to declare the extension point, how another package registers an exporter, how the tool gets the right exporter, and how a test swaps in a fake. Answer with code, don't run anything.
