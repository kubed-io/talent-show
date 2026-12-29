---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

we deployed billing-web about 3 hrs ago and invoices at checkout started 500ing. i rolled it back to the previous task def over an hour ago and its STILL 500ing, so it isnt our code. dba team patched the prod database last nite and im pretty sure they broke something, can you find what they changed so i can go back to them with it? its ecs, cluster shop-prod, aws cli works
