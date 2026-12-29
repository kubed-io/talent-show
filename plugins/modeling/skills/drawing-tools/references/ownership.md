# Whose drawing it is, and where a new one goes

For any tool. The short rules for a shared document are in [the router](../SKILL.md#other-peoples-documents).

## Whose is it?

Bringing a drawing back in line with its docs rewrites what it says, so do it only to one that is the user's own **and** belongs to those docs.

- **The user's own:** they say so, or the workspace's `## Diagrams` lists it as ours, or the tool names them as the owner, or they made it (`git log --follow --format='%an' -- <file> | tail -1`, against `git config user.name`). Being able to edit it, having it open, or finding it in a shared folder or repository proves nothing.
- **Belongs to the docs:** it lives beside them, or one names the other.

Can't tell? Ask. If it is somebody else's, or shows something other than these docs, leave it as it is. [Review](review.md) it, tell the user what differs, and offer to **make our own beside it**: a new drawing that answers what the user needs and the other one doesn't. Link to theirs, and don't copy it.

## Where a new one goes

That is not yours to choose. The workspace says where new drawings go and what they are called, in the `New drawings go in` line of [`## Diagrams`](../SKILL.md#find-the-tool) or a page that it links to: follow it to the letter. No such line, and the task doesn't say? Ask before you make one, and offer the line for next time. A subagent can't ask: it makes nothing, and hands the question back with the name it would give the drawing.

Only a file may go beside the docs that it shows without asking. Say where you put it.

## Bringing one back in line

[reconcile-diagram](modeling:reconcile-diagram) does it, in any tool: first a list of what is out of date, then the change, once the user has said which items. When the docs are stale too, start from [reconcile-docs](ultrapowers:reconcile-docs).

## What a workspace says

Once, in its `AGENTS.md`, and every drawing follows it:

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
