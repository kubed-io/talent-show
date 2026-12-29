---
description: "Make one change, or a list of them, to an existing diagram in any tool, and leave the rest as it is. The diagrammer does it and reports back."
argument-hint: "<the drawing's file or link, its page, and the change>"
context: fork
agent: modeling:diagrammer
---
Change an existing drawing, and only what the task names, by [drawing-tools](modeling:drawing-tools).

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:edit-drawing` and the task on its first line and what it can't see from here below. Then relay its reply.
No such agent? Do it yourself.

1. **Open** the drawing and page that the task names. More than one could be meant? Report what you found, and stop.
2. **Read** what the change touches. An element that the task describes and you can't find is a question, not a guess.
3. **Change** that and nothing else. What is new goes in free space, in the look that the page has, and carries its ID if the
   task gives one. What would read better otherwise goes in your report.
4. **Look** at the picture. Then compare with before: a file by its diff, a document by reading it back. Undo what the task
   didn't ask for.
5. **Save**, and see that it is kept.

**Report** in a few lines: each change by the element's name; what else you noticed and left; what you couldn't do;
whether you saw it as a picture.

The task: $ARGUMENTS
