---
description: Make one change to the draw.io diagram you have open, and leave the rest alone. The diagrammer does it and reports back.
argument-hint: "<the change, naming the document, page and shape: the diagrammer cannot see this chat>"
context: fork
agent: drawio:diagrammer
allowed-tools: Bash(awk *)
---
!`awk 'f>=2; /^---$/{f++}' ${CLAUDE_PLUGIN_ROOT}/prompts/edit.md`

The task: $ARGUMENTS
