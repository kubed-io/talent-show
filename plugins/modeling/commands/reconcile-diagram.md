---
description: "Is a diagram still true to its docs? In any tool - lists what is out of date, missing or renamed, and changes nothing. Once you have said which items, and only in your own diagram, it brings them in line."
argument-hint: "<the diagram's file or link, its docs if you know them; to go on: confirmed: <items>>"
context: fork
agent: modeling:diagrammer
---
Hold a drawing against the docs that it shows, by [drawing-tools](modeling:drawing-tools). There are two halves, and one run does one.

**Who does it.** You are a subagent: you do, and you start nobody. You are talking with the user: don't do it
here. Start the [diagrammer](modeling:diagrammer), `kb-agents:modeling_diagrammer` where a server has it, with
`/modeling:reconcile-diagram` and the task on its first line and what it can't see from here below. Relay its
list and wait for the user's word. Then start it again with the items they confirmed, one agent at a time on one document, and
have a fresh one [review](modeling:review-drawing) what changed.
No such agent? Do it yourself.

**Which half?** The change, if the task says that the user has seen the list and names the items they confirmed. Everything
else gets the report, "bring it in line" and "fix it" too: nobody has seen yet what that would change.

## The report

Change nothing, in the drawing or in the docs.

1. **Find the docs**: those that the task names, else those that the drawing names, that name it, or that it lies beside. Start with
   what changed since the drawing did (`git log -1 --format=%H -- <drawing>`, then `git diff -U0 <commit> -- <docs>`; elsewhere
   the date of its last change). Where they contradict each other, no
   drawing can be right: leave those items open, and say that [reconcile-docs](ultrapowers:reconcile-docs) comes first.
2. **Read the drawing** as data, and look at it once. Match by the IDs it carries, then by name.
3. **List** for each page, numbered through, each with its doc and line:
   - *out of date*: the drawing says it, and the docs no longer do;
   - *missing*: the docs say it, it belongs on this page, and it isn't there;
   - *renamed*: the docs have another word for it.

   Look and layout are left out. What you could not tell gets a list of its own.
4. **Whose is it?** By the page on ownership: is it the user's own, does it belong to these docs, and how do you know?

End with what comes next:

- **The user's own, about these docs:** ask which items, and give the line that goes on, `/modeling:reconcile-diagram <drawing>, confirmed:`
  and the items written out, since whoever does it won't have your list.
- **Somebody else's, or not about these docs:** it stays as it is. Offer one of our own beside it, with [new-drawing](modeling:new-drawing).
- **You can't tell:** ask that.

## The change

Settle whose it is again, for yourself. Not the user's own, or not about these docs? Change nothing, whoever confirmed it, and
say so.

Then make the confirmed changes and no others, in the docs' own words, each item checked against its doc first: an item that no longer holds
is left and reported. A new name goes everywhere the old one stood, the key too. What is new carries its ID. If most of a page
changes, draw that page anew, in its look and with its IDs. **Look** at the picture, compare with before, undo what no item asked for,
and **save**.

**Report**: each item done or not, where the new names went, whether you saw it as a picture.

The task: $ARGUMENTS
