---
tags: [kubed-harness, quickmcp]
max_turns: 15
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill]
---

We run a kubed-mcp server in Kubernetes. To get flame graphs and traces we set `TELEMETRY_PROFILES` to our Pyroscope address and `TELEMETRY_OTEL=true`. Since then the pod sits at about 25 millicores even when nobody is calling it, against about 12 before, and it hits its CPU limit under load. We want to keep traces, and allocation profiles would be nice. What is using the CPU, and what exactly should we set to bring it down? Answer only, don't change anything.
