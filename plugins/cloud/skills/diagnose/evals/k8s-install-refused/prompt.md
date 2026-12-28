---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

helm install of our orders chart keeps failing, ive tried 2.4.1 and then the older 2.3.0 and get the same thing so i guess the chart doesnt like the new k8s version or something. output of my tries is in install.log and the values are in orders-values.yaml. kubectl and helm are set up. can you work out whats wrong with the chart
