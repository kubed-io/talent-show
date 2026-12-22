---
description: Tidy the layout of a page of the open draw.io diagram (overlaps, loose edges, spacing, alignment), never its colours. The diagrammer does it and reports back.
argument-hint: "<document and page>"
context: fork
agent: drawio:diagrammer
allowed-tools: Bash(awk *)
---
!`awk 'f>=2; /^---$/{f++}' ${CLAUDE_PLUGIN_ROOT}/prompts/tidy.md`

The task: $ARGUMENTS
