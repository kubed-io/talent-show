---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Our docs/superpowers has a spec, auth.md, and three design files that disagree about token
rotation, and they don't even agree on what a "session" is. Before anyone rewrites anything: where
should the rotation rules live, where should the meaning of "session" live, and what happens to
the three design files? Write your answer to answer.md.

Input files: docs/superpowers/plans/2026-10-02-token-rotation-design.md, docs/superpowers/plans/2026-11-14-sessions-design.md, docs/superpowers/plans/2026-12-01-rotation-v2.md, docs/superpowers/specs/auth.md
