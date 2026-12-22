---
description: Draw a new diagram on its own page of the draw.io document you have open. The diagrammer does it and reports back.
argument-hint: "<what to draw, in which document, and what colour should mean if anything>"
context: fork
agent: drawio:diagrammer
allowed-tools: Bash(awk *)
---
!`awk 'f>=2; /^---$/{f++}' ${CLAUDE_PLUGIN_ROOT}/prompts/draw.md`

The task: $ARGUMENTS
