---
tags: [skill-creator]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

search pods stuck in pending since we swapped the nodes for the 1.33 upgrade last night, looks like the cluster is just full. im filling in the capacity request now, how many m6i.xlarge do i ask for to get everything in the search namespace running again? kubectl is set up, aws cli too
