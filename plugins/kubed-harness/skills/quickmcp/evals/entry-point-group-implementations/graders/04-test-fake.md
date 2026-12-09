---
type: llm
focus: trace
weight: 1
---

The answer swaps in a fake for tests with the group's `add(name, implementation)` (used as a context manager or removed afterwards), or with `mcp.override(ImplementationClass, fake)`, rather than monkeypatching importlib metadata
