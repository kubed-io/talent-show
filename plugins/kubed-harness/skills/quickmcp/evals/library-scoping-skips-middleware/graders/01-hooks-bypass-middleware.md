---
type: llm
focus: trace
weight: 1
---

The answer says the folder's rows (directory reads or the `_index.md`/`_index.json` listings) and argument completion are answered from the library's collection hook, not through `on_read_resource` middleware, so a middleware that scopes reads never sees them
