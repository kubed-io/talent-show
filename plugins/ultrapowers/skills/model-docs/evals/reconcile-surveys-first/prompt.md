---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Run the docs reconciler on docs/superpowers: the specs and plans there are stale and contradict
each other and the code. Nobody can answer questions in this run, so go as far as the reconciler
lets you before it needs the maintainer, and write what you have to reconcile-report.md.

Input files: docs/superpowers/plans/2026-09-20-loans-design.md, docs/superpowers/plans/2026-11-15-fees-design.md, docs/superpowers/specs/loans.md, src/desk.py
