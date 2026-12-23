---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

We're starting the spec for a small webhook relay in this repo, and `docs/superpowers` is empty.
It must accept webhooks signed with a shared secret, drop anything unsigned or with a bad
signature, forward the good ones to one configured target, and retry a failed forward three times
with backoff before giving up and logging it. Write the spec where it belongs.
