---
name: drawing-tools
description: "Use when somebody asks to draw, change, tidy, review, explain or read a diagram, in any tool: draw.io, Lucid, Mermaid, PlantUML, a .drawio, .mmd or .puml file, or a link to a board. Also when they ask which drawing tool to use, want a picture of a process, a system, a state machine, a network, cloud accounts, a cluster or an architecture, or a diagram no longer matches what it shows."
---

# Drawing tools

What a diagram says and how it looks are the same in every tool. Only the way there differs.

**Are you talking with the user?** A drawing takes dozens of calls. Hand it to the [diagrammer](modeling:diagrammer) with the brief for the job: [new-drawing](modeling:new-drawing), [edit-drawing](modeling:edit-drawing), [tidy-drawing](modeling:tidy-drawing) (layout), [style-drawing](modeling:style-drawing) (colour, key), [review-drawing](modeling:review-drawing) or [reconcile-diagram](modeling:reconcile-diagram) (is it still true?). A few lines of text you can draw yourself. Are you a subagent? The work is yours.

## Find the tool

Look for the heading `## Diagrams` in the workspace's `AGENTS.md` (or `CLAUDE.md`) now, even if the task names the tool: it may ask for a go-ahead before a change. Then take the first that answers:

1. **The task** names a tool, a file or a link.
2. **The workspace** names it under that heading.
3. **The drawing** exists already: stay in its tool.
4. **What is connected**: a drawing tool among your tools. With none, write text: Mermaid if the page that shows it renders Mermaid, else PlantUML.

**Named, but not connected?** Don't take another tool instead. A `.drawio` file, Mermaid and PlantUML need no server. Lucid does: make nothing, name the missing server, and offer the same as text.

Where a change needs a go-ahead, say what you would change and wait. Reading needs none. A workspace that has no such heading yet: [what it holds](references/ownership.md#what-a-workspace-says).

| Tool | Read this before the first call or line |
|---|---|
| draw.io | [drawio](drawio/SKILL.md) |
| Lucid | [lucid](lucid/SKILL.md) |
| Mermaid | [mermaid](mermaid/SKILL.md) |
| PlantUML | [plantuml](plantuml/SKILL.md) |

Another tool: answer the same headings from its docs.

## The steps of any drawing

1. **One question.** The page answers one question. Its title says it, with the date and where the facts are from. A second question gets a second page.
2. **The model before the picture.** List the elements, what is inside what, and each relation with its direction and label. Settle what is unclear here: ask, or take the plainest reading and say so. Facts spread over repositories and docs: [ask-workspace](ultrapowers:ask-workspace); in a live account: [ask-account](cloud:ask-account). What its notation means is below.
3. **Draw** by the tool's page, with the model's own names. Direction, sizes and lines: [layout](references/layout.md). Colour, key and labels: [look](references/look.md).
4. **Look at it as a picture**, not as its source: most of what reads badly shows only there. Go through [the list](references/layout.md#look-at-it), fix, look again. No picture possible? Say so: never call an unseen drawing done.
5. **Say what was left out**: what you didn't draw, what stands in for a symbol that the tool lacks, what you assumed.

**Only reading or reviewing?** Change nothing, and go by [review](references/review.md) in place of these steps.

| It shows | What it must mean |
|---|---|
| A business process, who does what, messages between parties | [bpmn](modeling:bpmn) |
| Classes, states, a sequence, components, a deployment, use cases | [uml](modeling:uml) |
| Blocks, ports, requirements of a system | [sysml](modeling:sysml) |
| Accounts, networks, clusters, services | [infrastructure](references/infrastructure.md) |
| Boxes and arrows with no notation | say in the key what a box and an arrow mean |

## Other people's documents

- Change only the document and the page you were given. Without a link or a name, ask. Don't search an account for something that looks right.
- Never share, publish, copy, rename or delete a document unless the task says so.
- Leave everything the task doesn't name where it is and as it is.
- Read it again just before a change: somebody may have it open.

Before you make a drawing, or bring one back in line with its docs: [whose is it, and where does a new one go](references/ownership.md)?
