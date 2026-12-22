---
description: "Review a page of the open draw.io diagram without changing it: what it shows, then what reads badly. A fresh diagrammer does it and reports back."
argument-hint: "<document and page, and the brief it was drawn to if any>"
context: fork
agent: drawio:diagrammer
allowed-tools: Bash(awk *)
---
!`awk 'f>=2; /^---$/{f++}' ${CLAUDE_PLUGIN_ROOT}/prompts/review.md`

The task: $ARGUMENTS
