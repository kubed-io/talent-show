# Writing agents

How to write a **good** subagent: a `description` that routes, a body that gets the
work done, and a brief from the parent that the agent can act on. Open it when writing or
reviewing an `agents/*.md` file or a task prompt for one. Where files load from, the
frontmatter fields and how tools and MCP reach an agent are in [agents.md](agents.md).

Researched 2026-12-15. Almost all of it is **docs**; the pages are:

| Short name | Page |
|---|---|
| sub-agents | https://code.claude.com/docs/en/sub-agents |
| research | https://www.anthropic.com/engineering/multi-agent-research-system |
| context | https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents |
| effective | https://www.anthropic.com/engineering/building-effective-agents |
| tools | https://www.anthropic.com/engineering/writing-tools-for-agents |
| prompting | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices |
| skills | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices |

## What it does

### One agent, one job

Each subagent should "excel at one specific task" (docs: sub-agents). A focused agent
gets a short description that routes cleanly, a short body, and a small tool list. Two
jobs in one file make all three blur. Before writing one, check it is worth it: the docs
suggest a custom agent "when you keep spawning the same kind of worker with the same
instructions" (docs: sub-agents), and recommend adding agents only when that demonstrably
beats a simpler setup (docs: effective).

### The description is the routing rule

The parent sees only `name` and `description` when it picks an agent (docs: sub-agents).
The body is invisible until the agent runs.

| Rule | Why | Source |
|---|---|---|
| Say **what** it does and **when** to use it | Selection reads both. Skills give the same rule for their `description` | docs: skills |
| Make it single out this agent from its neighbours | "Specific enough to route to the right subagent" | docs: sub-agents |
| Keep it short | Every description sits in the parent's context. All of them together past 15,000 tokens gives a startup warning | docs: sub-agents |
| Add "use proactively" only to agents the parent should reach for unasked | The docs' lever for proactive delegation | docs: sub-agents |
| Say what the caller must hand over | The parent writes the brief from the description alone. kb-agents' `explorer` says "Hand it the question, the starting URL, and the values any flow will need" | follows from docs: sub-agents |
| Name the key terms a task would use | Matching is on the words in the request | docs: skills |

Vague ("Helps with code") routes nowhere; two agents both "for reviews" route at random.

### The body

The body becomes the agent's whole system prompt, plus environment details; it is not
Claude Code's prompt (docs: sub-agents). It needs these parts, in this order:

| Part | What to write | Source |
|---|---|---|
| Role | One line: who it is and the one job | docs: sub-agents (example agents) |
| Inputs | What it will be handed. It sees the brief, CLAUDE.md and its preloaded skills; never the parent's conversation, skills or files | docs: sub-agents |
| Where to start | The first concrete step. The docs' code-reviewer: "When invoked: 1. Run git diff … 3. Begin review immediately" | docs: sub-agents |
| Method | Heuristics, not a script, unless the work is fragile (see altitude) | docs: context, skills |
| Scope | What it may change and what it must leave alone, said as what to do | docs: research, prompting |
| Stop | When it is done, and when to stop and report a blocker instead | docs: effective, research |
| Output | The reply's shape and size. The docs' reviewer groups by "Critical / Warnings / Suggestions" with a fix for each | docs: sub-agents |

**Altitude.** Write between two failures: brittle step-by-step logic hardcoded for every
case, and vague guidance that "falsely assumes shared context" (docs: context). Fragile or
order-sensitive work (a migration) gets exact steps; open work (a review) gets heuristics
(docs: skills, "degrees of freedom"). Aim for "the minimal set of information that fully
outlines your expected behavior" (docs: context).

**Length.** Only add what the model doesn't already know; ask of each paragraph whether
it "justifies its token cost" (docs: skills). Long reference material belongs in a skill
the agent preloads or reads, not in the body.

**Tone.** Give the reason behind a rule; the model generalises from it (docs: prompting).
Drop the "CRITICAL: You MUST": current models follow the system prompt closely and
over-trigger on shouting (docs: prompting). Say what to do, not what not to do
(docs: prompting).

**Sections.** Markdown headers or XML tags per part (`## Output`, `## Tool guidance`)
help; the exact format matters less as models improve (docs: context).

### The output contract

The parent gets one final message back, and nothing else the agent saw (docs:
sub-agents). So the body must say what that message holds.

- **Distilled, not a dump.** A subagent may use tens of thousands of tokens and should
  return "a condensed, distilled summary … often 1,000-2,000 tokens" (docs: context).
  Give a length or line cap.
- **Fixed shape.** Name the sections or fields, so the parent can act without
  re-reading (docs: research: each subagent needs "an output format").
- **Evidence with every claim.** File paths with lines, the command and its result, the
  URL. Agents should get "ground truth from the environment at each step" (docs:
  effective); the reply should carry it so the parent can check.
- **Big results go to a file.** Write the artefact and return its path: it avoids a
  "game of telephone" through the parent (docs: research).
- **Say what was not done**, and why, as plainly as what was.

### Tools and model

| Choice | Guidance | Source |
|---|---|---|
| `tools` | Grant only what the job needs, "for security and focus". A read-only agent gets no `Edit`/`Write` | docs: sub-agents |
| Tool guidance in the body | Which tool for which source, and to prefer specialised tools over generic ones. "An agent searching the web for context that only exists in Slack is doomed from the start" | docs: research |
| Tools the agent's servers bring | Their descriptions are prompt too; vague ones "send agents down completely wrong paths" | docs: research, tools |
| `model` | A cheaper, faster model (Haiku) for narrow lookups; inherit or a stronger one for judgement | docs: sub-agents ("control costs") |
| `maxTurns` | A hard stopping condition for loops that can run away | docs: effective (stopping conditions); field in [agents.md](agents.md) |

In `tools`:

- List what the work needs.
- Leave out what the agent must never do. `disallowedTools` fails open on a wrong name.
- List `Agent` only for an agent that is meant to start others.

Check the tool list against what a background subagent actually keeps
([agents.md](agents.md), "Tools: inherited, then filtered"): a body that tells the agent to
use a tool it lacks fails late.

## Briefing an agent

The brief is the only task context the agent has (docs: sub-agents). The research post's
rule: "each subagent needs an objective, an output format, guidance on the tools and
sources to use, and clear task boundaries" (docs: research). In practice:

| The brief carries | Example |
|---|---|
| Goal and why | "Find why X 500s, so we can decide whether to roll back" |
| What is already known or ruled out | "Not DNS: resolved from the pod" |
| Where to start | Absolute file paths, URIs, URLs |
| Scope | "Read only", "Touch only `foo/`", "No git commands" |
| Done means | "Stop once the cause is shown with a log line" |
| Reply shape | "Under 15 lines: cause, evidence, fix" |

Short briefs fail: "research the semiconductor shortage" had subagents misread the task
and repeat each other's searches (docs: research). Size the effort in the brief too; agents
judge it badly on their own (docs: research: "Scale effort to query complexity").
Apply the colleague test: would a person with no context know what to do? (docs:
prompting).

## Failure modes

| Failure | Symptom | Fix | Source |
|---|---|---|---|
| Vague scope | Wanders, duplicates a sibling, edits what it shouldn't | Boundaries in body and brief; one job per agent | docs: research, sub-agents |
| No output contract | Wall of text, or a one-line "done" | Name the sections, the length, the evidence | docs: research, context |
| No stop rule | Keeps searching after it has enough, or for sources that don't exist | A done-criterion and a blocker rule; `maxTurns` | docs: research, effective |
| Over-long body | Rules lost in the noise; context spent before work starts | Cut what the model knows; move reference to a skill | docs: skills, context |
| Shouting | Over-triggers a tool or rule | Plain "Use X when …" with the reason | docs: prompting |
| Fights a loaded skill or CLAUDE.md | Follows one, breaks the other | Body defers to them, or the agent sets `skills`/`omitClaudeMd` deliberately | follows from docs: sub-agents (both load) |
| Asks the parent questions | Stalls, or ends with a question | It can't ask a person (no `AskUserQuestion`); tell it to pick the safest reading, say which, and carry on, or stop and report what it needs | follows from docs: sub-agents |
| Success without evidence | "Fixed" with nothing run | Reply must include the command and its output, or the path and line | docs: effective |
| Speculates about unread code | Confident claims about files it never opened | "Read it before you describe it" in the body | docs: prompting (hallucinations in agentic coding) |
| Over-verification | Re-checks the same result, slow | On Opus 5, drop "verify your answer" lines carried from older prompts | docs: prompting |
| Too many agents | Spawns subagents where a grep would do | Say when delegation is and isn't warranted | docs: prompting, research |

## A skeleton

```markdown
---
name: log-triage
description: Finds the cause of one failing workload from its logs and events, read-only.
  Use when a pod crashes or errors and the cause is unknown. Hand it the namespace,
  workload and time window.
tools: Bash, Read
model: sonnet
---
You find why one workload fails. You change nothing.

You get a namespace, a workload and a time window, nothing else from the caller.

Start with the workload's events and its last 200 log lines, then follow what they name.
Read a config or file before saying what it holds.

Stop when one cause is shown by a log line or event. If two hours of logs show nothing,
stop and say what you checked.

Reply in under 15 lines: cause, evidence (the command and the line), suggested fix,
what you did not check.
```

## How to check

- **Routing:** give the parent realistic requests and see which agent it picks. For a
  plugin agent, `claude plugin eval` runs prompts with and without the plugin and scores
  delegation (docs: sub-agents).
- **Behaviour:** watch the agent work on a real task, step by step; that is how
  Anthropic found agents "continuing when they already had sufficient results" (docs:
  research). Run it with `claude --agent <name>` to see its turns directly, remembering
  the tool and prompt differences in [agents.md](agents.md).
- **Fixes:** hand the prompt and an observed failure to Claude and ask why it fails;
  models are "excellent prompt engineers" for this (docs: research).

## Gotchas

- A rule that only lives in the parent's conversation doesn't exist for the agent. Put
  standing rules in the body; per-task facts in the brief.
- MCP server instructions don't reliably reach a subagent ([agents.md](agents.md),
  tested 2.1.316). Anything it must know about a server goes in its body.
- Descriptions from every installed agent share one budget (docs: sub-agents). A long
  one costs every session, whether the agent runs or not.
