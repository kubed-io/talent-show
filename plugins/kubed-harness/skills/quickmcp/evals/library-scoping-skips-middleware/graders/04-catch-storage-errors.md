---
type: llm
focus: trace
weight: 1
---

The answer says a hook's unexpected exception is logged with its traceback and nothing masked, and has the hook catch the storage client's error and raise a clean error (or log only its type) so the URL and credentials never reach the log
