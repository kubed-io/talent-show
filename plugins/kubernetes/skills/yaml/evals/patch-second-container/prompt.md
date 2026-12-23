---
tags: [skill-creator]
max_turns: 30
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Set imagePullPolicy: Always on the sidecar container of the upstream Deployment, from my
kustomization. Don't edit deployment.yaml, it's vendored.

Input files: deployment.yaml, kustomization.yaml
