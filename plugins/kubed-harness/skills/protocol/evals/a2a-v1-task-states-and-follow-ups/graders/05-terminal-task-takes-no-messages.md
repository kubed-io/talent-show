---
type: llm
focus: trace
weight: 1
---

The answer says a completed task is terminal and rejects further messages (UnsupportedOperationError, -32004), so the change must be a new task in the same contextId, for example referencing the old one with referenceTaskIds
