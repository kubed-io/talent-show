---
type: llm
focus: trace
weight: 1
---

The answer says 1.0 uses PascalCase methods (SendStreamingMessage / SendMessage instead of message/stream) and that the client must send the A2A-Version: 1.0 header (or query parameter), because a missing version is treated as 0.3 and a 1.0-only agent answers VersionNotSupportedError (-32009)
