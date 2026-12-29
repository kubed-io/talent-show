---
name: workspace-setup
description: "Use when a workspace should tell agents about itself: writing or updating its `workspace-context` skill (sources, where things are, whom to ask, what is confidential, what can't be reached), giving the explorer the issue tracker, chat or drive that is connected there, or when an explorer reports that it had no workspace-context, searched in the wrong place, or couldn't reach a source."
---

# Set up a workspace for the explorer

The [explorer](ultrapowers:explorer) answers questions about any workspace. What it can't know is written by the workspace, in two files:

| File | Holds | Without it |
|---|---|---|
| `.claude/skills/workspace-context/SKILL.md` | the index below | it works from `AGENTS.md` alone, and says so |
| `.claude/agents/explorer.md` | a copy of the explorer that also lists the connected sources' tools | it reads files and git, and nothing else |

`AGENTS.md` stays the map that every session reads. The index holds what only a search needs, and links to the map instead of repeating it.

## The index

Write it with the person who knows the workspace: ask, one heading at a time, and leave out a heading that has nothing to say. Never fill one with a
guess, because the explorer takes it as true.

```markdown
---
name: workspace-context
description: This workspace's index - its sources, where things are, whom to ask, what stays confidential, what can't be reached. Read it before searching the workspace.
---
# Workspace context

## Sources
- Issue tracker (`tracker`): what is planned and who asked. Its summaries are written by an AI: quote them as such.
- Chat (`chat`): why something was decided. Nothing older than 90 days.

## Where things are
- Docs: `docs/README.md`. Open questions: `docs/open-questions.md`. Specs and plans: `docs/superpowers/`.
- Repositories: `repos/`, one folder each. `repos/old-shop` is no longer used.

## Who to ask
- Prices and refunds: the box office lead.

## Confidentiality
- Customers' names never go into a report. Write "a customer".

## Access
- The drive is not connected here. What is only there is a gap, not absent.
```

| Heading | Write | Not |
|---|---|---|
| Sources | each one, what it is good for, what is stale or written by a machine | how its tools work: they say so themselves |
| Where things are | the index of the docs, the open questions, specs, the repositories and which are dead | a list of files, which is wrong next week |
| Who to ask | roles | names, which change and are personal |
| Confidentiality | what must not be in a report, and what to write in its place | the secret itself |
| Access | what can't be reached from here, so that a gap isn't reported as absence | logins or addresses |

The folder's name and `name:` must both be `workspace-context`: the explorer loads it by that name. Don't set `disable-model-invocation`, or it can't. A public repository's index
is public too.

## The connected sources

A plugin's agent can't list your tracker or chat: a tool's name starts with the name its server has in your workspace. So copy the agent and add them.

1. Copy the [explorer](https://github.com/kubed-io/talent-show/blob/main/plugins/ultrapowers/agents/explorer.md) to `.claude/agents/explorer.md`.
2. List your tools by name, for instance by asking a session for its tools of that server. [How a name is made up](kubed-harness:providers/claude/references/mcp.md#tools-resources-prompts) depends on where the server is configured.
3. Add the tools that **only read** to `tools`, one by one:

   ```yaml
   tools:
   - Bash
   - Read
   - Grep
   - Glob
   - Skill
   - ReadMcpResourceTool
   - ListMcpResourcesTool
   - mcp__kb-agents__read_resource
   - mcp__kb-agents__list_resources
   - ToolSearch
   # `tracker` and `chat` are the servers' names in this workspace's .mcp.json
   - mcp__tracker__search_issues
   - mcp__tracker__get_issue
   - mcp__chat__search_messages
   - mcp__chat__read_thread
   ```

4. Leave the text below the front matter as it is, so that a newer version can be copied over it. What a source is good for belongs in the index.
5. Start a new session, and ask something that only that source can answer, by [ask-workspace](ultrapowers:ask-workspace). A misspelt tool is missing without a word.

Never the whole server (`mcp__tracker`, `mcp__tracker__*`): that hands over the tools that post and close, now or after its next update. Leave out a tool
whose name or description doesn't settle whether it writes, and a tool that runs any query or request it is given.

`tools` decides what the agent has. That it only reads with Bash is an instruction: to enforce more, use the workspace's `permissions.deny`.
[What an agent gets](kubed-harness:providers/claude/references/agents.md) has the rest.

## Common mistakes

| Mistake | Instead |
|---|---|
| Copying `AGENTS.md` into the index | Link to it. Two copies disagree within a month |
| Giving the explorer web tools | It reads text that strangers wrote and docs that are private: a way out turns one bad page into a leak. It names the page, and you fetch it |
| Asking it for a file | It answers in its reply. Save that yourself |
| An index that claims "everything is in `docs/`" | Say what is not, and what can't be reached: "not found" is only worth what was searched |

## Links out

| Page | Follow it when |
|---|---|
| [ask-workspace](ultrapowers:ask-workspace) | you want to ask the explorer something |
| [model-docs](ultrapowers:model-docs) | the workspace's specs need a shape, not an index |
| [reconcile-docs](ultrapowers:reconcile-docs) | the docs the index would point at contradict each other |
| [drawing-tools](modeling:drawing-tools) | the workspace should also say which drawing tool it uses, in `AGENTS.md` |
| [account-explorer](cloud:account-explorer) | the question is about a live cloud account |
