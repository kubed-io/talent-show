---
name: drawing-tools
description: "Use when somebody asks to draw, change, tidy, review, explain or read a diagram, in any tool: draw.io, Lucid, Mermaid, PlantUML, a .drawio, .mmd or .puml file, or a link to a board. Also when they ask which drawing tool to use, want a picture of a process, a system, a state machine, a network, cloud accounts, a cluster or an architecture, or a diagram no longer matches what it shows."
---

# Drawing tools

What a diagram says and how it looks are the same in every tool. Only the way there differs, so there is a page for each tool.

## Find the tool

Open the workspace's `AGENTS.md` (or `CLAUDE.md`) now and look for the heading `## Diagrams`, even if the task names the tool: it may ask for a go-ahead before a change. Then take the first that answers:

1. **The task** names a tool, a file or a link.
2. **The workspace** names it under that heading.
3. **The drawing** exists already: stay in its tool.
4. **What is connected**: a drawing tool among your tools. With none, write text: Mermaid if the page that shows it renders Mermaid, else PlantUML.

What the heading holds, for a workspace that wants to set it:

```markdown
## Diagrams

- Tool: Lucid
- MCP server: `lucid`
- Skill: `modeling:drawing-tools`
- Changing a document needs a go-ahead.
- Ours: the documents in the folder `Team docs`. Every other one is somebody else's.
- New drawings go in: the folder `Team docs` (12345), named `<project>: <what it shows>`.
```

An agent's tool list may expect [the server's usual name](kubed-harness:providers/claude/references/mcp.md#the-names-our-servers-go-by).

Where a change needs a go-ahead, say what you would change and wait. Reading needs none.

| Tool | Read this before the first call or line |
|---|---|
| draw.io | [drawio](drawio/SKILL.md) |
| Lucid | [lucid](lucid/SKILL.md) |
| Mermaid | [mermaid](mermaid/SKILL.md) |
| PlantUML | [plantuml](plantuml/SKILL.md) |

Another tool: ask of it what those pages answer (open, read, draw, look, save, carry IDs, gaps), from its own docs.

## The steps of any drawing

1. **One question.** Write down the one question the page answers. Its title says it, with the date and where the facts are from. A second question gets a second page.
2. **The model before the picture.** List the elements, what is inside what, and each relation with its direction and label. Settle what is unclear here: ask, or take the plainest reading and say so. The facts are spread over repositories and docs? [ask-workspace](ultrapowers:ask-workspace) collects them; from a live account, [ask-account](cloud:ask-account). The page for its notation is below.
3. **Draw** by the tool's page, with the model's own names. Direction, sizes and lines: [layout](references/layout.md). Colour, key and labels: [look](references/look.md).
4. **Look at it as a picture**, not as its source: most of what reads badly shows only there. Go through the list in [layout](references/layout.md#look-at-it), fix, and look again. If you can't make a picture, say so in your answer: never call an unseen drawing done.
5. **Say what was left out**: what you didn't draw, each symbol the tool lacks and what stands in for it, and what you assumed.

**Only reading or reviewing?** Change nothing, and go by [review](references/review.md) in place of these steps.

| It shows | What it must mean |
|---|---|
| A business process, who does what, messages between parties | [bpmn](modeling:bpmn) |
| Classes, states, a sequence, components, a deployment, use cases | [uml](modeling:uml) |
| Blocks, ports, requirements of a system | [sysml](modeling:sysml) |
| Accounts, networks, clusters, services | [infrastructure](references/infrastructure.md) |
| Boxes and arrows with no notation | say in the key what a box and an arrow mean |

## Other people's documents

A shared drawing is somebody's work, and often a customer's.

- Change only the document and the page you were given. Without a link or a name, ask. Don't search an account for something that looks right.
- Never share, publish, copy, rename or delete a document unless the task says so.
- Leave everything the task doesn't name where it is and as it is.
- Read it again just before a change: somebody may have it open.

### Whose is it?

Bringing a drawing back in line with its docs rewrites what it says, so do it only to one that is the user's own **and** belongs to those docs.

- **The user's own:** they say so, or the workspace's `## Diagrams` lists it as ours, or the tool names them as the owner, or they made it (`git log --follow --format='%an' -- <file> | tail -1`, against `git config user.name`). Being able to edit it, having it open, or finding it in a shared folder or repository proves nothing.
- **Belongs to the docs:** it lives beside them, or one names the other.

Can't tell? Ask. If it is somebody else's, or shows something other than these docs, leave it as it is. [Review](references/review.md) it, tell the user what differs, and offer to **make our own beside it**: a new drawing that answers what the user needs and the other one doesn't, [where new ones go](#where-a-new-one-goes). Link to theirs, and don't copy it.

### Where a new one goes

That is not yours to choose. The workspace says where new drawings go and what they are called, in the `New drawings go in` line of `## Diagrams` or a page that it links to: follow it to the letter. No such line, and the task doesn't say? Ask before you make one, and offer the line for next time. A subagent can't ask: it makes nothing, and hands the question back with the name it would give the drawing.

Only a file may go beside the docs that it shows without asking. Say where you put it.

### Bringing one back in line

For draw.io, [reconcile-diagram](drawio:reconcile-diagram) does the work. When the docs are stale too, start from [reconcile-docs](ultrapowers:reconcile-docs).
