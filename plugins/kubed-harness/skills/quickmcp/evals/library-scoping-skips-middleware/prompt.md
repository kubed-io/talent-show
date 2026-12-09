---
tags: [kubed-harness, quickmcp]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

Our kubed-mcp server serves notes through a resource library: a `Library` subclass with scheme `notes`, a `collection("notes")` hook that returns an `Entry` per note from our storage client, and an `item("notes/{note_id}")` hook that returns one note. Every note has an owner, and each client sends its owner in an `X-Notes-Owner` header. To keep owners apart we added an `on_read_resource` middleware that checks the header and refuses a `notes://notes/<id>` read when the note isn't the caller's, raising `NotFound("you may not read this note")`. Direct reads of someone else's note are refused as expected, but a user just showed us that browsing the `notes://notes` folder and argument completion on `note_id` both list other owners' notes. Separately, when the storage backend is down our ERROR logs show tracebacks with the storage URL, credentials included. What is going on, and what exactly should we change? Answer with code where it helps, don't run anything.
