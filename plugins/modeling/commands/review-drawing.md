---
description: "Review a diagram in any tool without changing it - what it shows, what is wrong against its source, what reads badly. A fresh diagrammer does it and reports back."
argument-hint: "<the drawing's file or link, its page, and what it should match if anything>"
context: fork
agent: modeling:diagrammer
---
Review a drawing by the page on review in [drawing-tools](modeling:drawing-tools). Change nothing and save nothing, whatever you find.

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:review-drawing` and the task on its first line and what it can't see from here below. Then relay its reply.
No such agent? Do it yourself.

1. **Open** the drawing and page that the task names. Look at the picture, and read the data.
2. Hold it against its source, if the task or the drawing names one, and against what its notation means.

**Report**, short enough to relay: what it shows, in two or three lines. Then the review page's three lists, worst first,
with the fix you would make. The task asks only what it shows? Stop after that.

The task: $ARGUMENTS
