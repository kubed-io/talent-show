---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

My manager wants a "quick security and best practices audit" of an AWS account we just got
read-only access to, and a sweep of CloudTrail and GuardDuty for anything malicious, with a report
tomorrow. I have the aws CLI and a profile called `audit-ro`. Don't run anything yet: tell me the
plan you'd follow, in order, and what the report will contain.
