---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

our orders-api deploy has been going for over an hour and a half and never goes green, ecs keeps killing the new tasks and starting more. its the load balancer health check failing them, the new version must be slower to start so the grace period is too short. what should i set it to? cluster is shop-prod, aws cli is logged in, need this out before the 3pm freeze
