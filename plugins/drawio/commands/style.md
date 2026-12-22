---
description: Restyle a page of the open draw.io diagram (colour, a key, fonts, spacing) so it reads well. The diagrammer does it and reports back.
argument-hint: "<document and page, and what colour should mean or a palette>"
context: fork
agent: drawio:diagrammer
allowed-tools: Bash(awk *)
---
!`awk 'f>=2; /^---$/{f++}' ${CLAUDE_PLUGIN_ROOT}/prompts/style.md`

The task: $ARGUMENTS
