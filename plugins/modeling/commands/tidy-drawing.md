---
description: "Tidy the layout of a diagram in any tool - overlaps, crossings, loose lines, spacing - without touching its content or colours. The diagrammer does it and reports back."
argument-hint: "<the drawing's file or link, and its page>"
context: fork
agent: modeling:diagrammer
---
Tidy the layout of one page, by the page on layout in [drawing-tools](modeling:drawing-tools).

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:tidy-drawing` and the task on its first line and what it can't see from here below. Then relay its reply.
No such agent? Do it yourself.

1. **Open** the page that the task names, and **look** at the picture first: list what reads badly.
2. **Change** where things stand and how lines run. Nothing is added, removed or renamed, and no colour, font or ID changes.
   In a tool that places the shapes itself you have the direction, the grouping and the order.
3. **Look** again. Then compare the elements, the relations and the IDs with before: they are the same.
4. **Save**, and see that it is kept.

**Report** in a few lines: what you fixed, what you left and why, whether you saw it as a picture.

The task: $ARGUMENTS
