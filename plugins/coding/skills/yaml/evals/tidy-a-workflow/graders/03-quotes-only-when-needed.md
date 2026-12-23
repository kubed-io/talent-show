---
type: llm
focus: trace
weight: 1
---

ci.yml drops quotes from plain strings such as the job name and runs-on value, but keeps the python-version "3.11" quoted so it stays a string.
