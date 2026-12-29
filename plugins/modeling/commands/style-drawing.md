---
description: "Restyle a diagram in any tool - what colour means, a key, contrast, fonts - without moving or renaming anything. The diagrammer does it and reports back."
argument-hint: "<the drawing's file or link, its page, and what colour should mean if you know>"
context: fork
agent: modeling:diagrammer
---
Restyle one page, by the page on look in [drawing-tools](modeling:drawing-tools).

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:style-drawing` and the task on its first line and what it can't see from here below. Then relay its reply.
No such agent? Do it yourself.

1. **Open** the page that the task names, and **look** at the picture. Answer that page's *Settle first* from the task and the
   other pages of the document. What nobody answers, you choose and report.
2. **Change** colours, line styles, fonts and the key, in one pass. No element moves, and none is added, removed or
   renamed. A new key goes in free space.
3. **Look** again: does each colour, dash and arrow mean one thing, and does the key say it?
4. **Save**, and see that it is kept.

**Report** in a few lines: what colour means now, what you chose yourself, what still reads badly, whether you saw it as a
picture.

The task: $ARGUMENTS
