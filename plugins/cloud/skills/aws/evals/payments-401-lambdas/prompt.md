---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

invoice-sender has been failing with 401s from our payments provider since around dec 1st. thats when we rotated their api key, every deploy since then picks up the new one on its own. can you have a look at how that lambda is set up in aws and tell me whats going on, and if any of our other functions are in the same boat? aws cli is set up here
