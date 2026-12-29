---
description: "Draw a new diagram in the tool this workspace uses - draw.io, Lucid, Mermaid or PlantUML. The diagrammer does it and reports back."
argument-hint: "<what to draw, the facts or where they are, and where it goes if you know>"
context: fork
agent: modeling:diagrammer
---
Make a new drawing, by the steps of [drawing-tools](modeling:drawing-tools).

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:new-drawing` and the task on its first line and what it can't see from here below. Then relay its reply.
No such agent? Do it yourself.

1. **Open.** Settle the tool, then where the drawing goes and what it is called: the task or the workspace says so. Neither
   does, and it isn't a file beside its docs? Make nothing, and reply with the question.
2. **Change.** List the model first. Then draw it whole, as the tool's page says. An element that has an ID in the task or
   the docs, such as `PROC-3`, carries it.
3. **Look** at the picture, fix what reads badly, and look again.
4. **Save**, and see that it is kept.

**Report** in a few lines: the file or link; the question it answers; what colour and arrows mean; what you left out,
replaced or assumed; whether you saw it as a picture.

The task: $ARGUMENTS
