# Drawing tools

> **Viewpoint.** For the maintainers and the agents that add to `plugins/modeling` and
> `plugins/drawio`, who ask: where does advice on drawing go, what must each tool's skill answer, and how is
> it known that a drawing says the same in every tool? Language: an SBVR vocabulary and rulebook, then SysML
> parts and requirements. Each rule and requirement is one paragraph with its ID in bold. Subject: the
> skill `drawing-tools`, its sub-skills, the drawing agent and its briefs. Why it is shaped so is in
> [the design](../../plans/2026-12-28-drawing-tools-design.md), and what is next is in
> [the plan](../../plans/2026-12-28-drawing-tools.md).

## Vocabulary

| | |
|---|---|
| Description | the words of the drawing skills: what they mean, once each |
| Speech community | everyone who writes, reviews or is served by them |

### What is drawn

| Term | Definition | Synonyms | In the code |
|---|---|---|---|
| **model** | what a drawing says: its elements and the relations between them, whatever it is drawn in | | |
| **element** | one thing of a model, such as a task, a state or a network | | |
| **relation** | connection between elements, such as a flow or a containment | | |
| **kind** | sort of drawing with symbols of its own, such as a BPMN process or an infrastructure map | diagram type | a section of `kinds.md` |
| **drawing** | model shown in one tool | diagram | a page, a file or a block of text |
| **look** | what colour, size, direction and emphasis mean in a drawing | style | `look.md`, `layout.md` |

### What it is drawn with

| Term | Definition | Synonyms | In the code |
|---|---|---|---|
| **tool** | program or language that a drawing is made in: draw.io, Lucid, Mermaid, PlantUML | | the folder `drawio`, `lucid`, `mermaid`, `plantuml` |
| **tool skill** | sub-skill of `drawing-tools` for one tool | | `drawing-tools/<tool>/SKILL.md` |
| **shared page** | page of `drawing-tools` that holds for every tool | | `drawing-tools/references/` |
| **gap** | element or relation that a tool has no symbol for | | the heading `Gaps` |
| **replacement** | what is drawn in place of a gap | stand-in | the same |
| **carrier** | place in a drawing that holds a spec ID | | the heading `Carry IDs` |
| **research page** | record of what models know about one tool without help, what they get wrong, and what is true | | `plans/…-research-<tool>.md` |
| **workspace's tool** | tool that the instructions of the workspace name for its drawings | | the heading `Diagrams` in its `AGENTS.md` |
| **drawing list** | file with each element of a drawing: its shape's id, label, spec ID, container, connections and place | | `.json`, the same from every tool |
| **brief** | text that names one job of drawing, and no tool | | `commands/<name>.md` |
| **user's own drawing** | drawing that the user says is theirs, that the workspace lists as ours, that names them as its owner, or that they made | | `references/ownership.md` |
| **spec ID** | identifier of the statement that an element draws, such as `PROC-3` | | `spec` |

### Verb concepts

| Verb concept | Definition | Synonymous form |
|---|---|---|
| drawing *shows* model | each element and relation of the model can be read from the drawing | |
| tool skill *answers* heading | the skill has a section under that heading that says how the tool does it | |

## Rules

| | |
|---|---|
| Description | what must, must not and may be the case for the drawing skills and for an agent that draws |
| Vocabulary | [above](#vocabulary) |
| Enforcement | *checked*: a script fails; *reviewed*: a reviewer rejects the change |

### Rule set: where a fact goes

**RULE-1.** *One Home Rule.* What a symbol means must have its home in the notation's own skill, what holds
for every tool in a shared page, and how one tool does it in that tool's skill. Another page that needs it must
link to it.\
Behavioural · reviewed.

**RULE-2.** *No Tool In Common Rule.* A shared page must not state a style string, a call or a setting of one tool.\
Behavioural · checked, by a search for the tools' own words.

**RULE-3.** *Same Headings Rule.* Each tool skill must answer the headings Open, Read, Draw, Look, Save,
Carry IDs and Gaps, in that order.\
Behavioural · checked.

**RULE-4.** *Vendor First Rule.* Where the tool's vendor serves a guide that says it, a tool skill must link to the
guide and must not repeat it. The plugin must not serve a copy of it either.\
Behavioural · reviewed.

**RULE-5.** *Both Ways Rule.* A notation's page must link to `drawing-tools` and must not link to one tool. Each tool skill
must link to the shared pages and to the notations that it draws. A vendor's guide is linked one way: it can't link back.\
Behavioural · checked.

**RULE-13.** *Not Known Rule.* A tool skill must state only what the tool's research shows that a model
gets wrong, does not know, or cannot know because it is this library's own choice.\
Behavioural · reviewed, against the research page.

### Rule set: what a drawing says

**RULE-6.** *Same Model Rule.* A drawing must show every element and relation of its model by the model's own
name, in any tool.\
Behavioural · checked, by a reader that sees the drawing alone.

**RULE-7.** *Named Gap Rule.* Where a tool has a gap, its skill must name the replacement, and the agent must
say in its report that one was used.\
Behavioural · reviewed.

**RULE-8.** *Same Look Rule.* The drawings of one model must give colour the same meaning, group the
same elements and flow in the same direction.\
Behavioural · reviewed.

**RULE-15.** *Picture Is Model Rule.* What a drawing seems to say must be what its shapes and lines hold: a line must not cross
a shape that it does not connect, and a shape must be inside another only if the element is inside it.\
Behavioural · checked, from the places in the drawing list: where boxes overlap, a tool's own nesting can be wrong.

**RULE-16.** *One Question Rule.* A page must answer one question, and must say which, with its date and where its facts are from.\
Behavioural · reviewed.

**RULE-9.** *Carried ID Rule.* Where the task gives a spec ID for an element, the drawing must hold it in the
tool's carrier.\
Behavioural · checked.

**RULE-14.** *Workspace's Tool Rule.* An agent must draw in the workspace's tool, unless its task names another. If that tool needs a server and isn't
connected, the agent must make nothing and say so.\
Behavioural · reviewed.

### Rule set: other people's documents

**RULE-10.** *Named Page Rule.* An agent must change only the document and page it was given, and must not reach into another one through a tool's
scripts, nor lift a lock.\
Behavioural · reviewed.

**RULE-11.** *No Sharing Rule.* An agent must not share, publish, copy, rename or delete a document unless
its task says so.\
Behavioural · reviewed.

**RULE-17.** *Own Drawing Rule.* An agent must bring a drawing back in line with its docs only if it is the user's own drawing, belongs to those docs,
and the user has confirmed the changes. Any other drawing must stay as it is.\
Behavioural · reviewed.

**RULE-18.** *Told Where Rule.* An agent must not choose where a new document goes: the task or the workspace says it. If neither does, it must make
nothing and ask. A file may go beside the docs that it shows.\
Behavioural · reviewed.

**RULE-12.** *Look Rule.* An agent must look at the drawing as a picture before it reports it as done, or say
that it could not.\
Behavioural · reviewed.

### Advices

**ADV-1.** An agent may choose the tool when neither the task nor the workspace names one: the tool that the drawing is already in, else a
tool that is connected, else Mermaid or PlantUML as text.\
Advice of permission.

**ADV-2.** A tool that adds little to what a model knows by itself may have one page in place of a sub-skill with
pages of its own.\
Advice of permission.

## System

**Parts**

| ID | Part | Kind | Part of | Where |
|---|---|---|---|---|
| SYS-1 | modeling plugin | plugin | — | `plugins/modeling` |
| SYS-2 | drawing-tools | skill | modeling plugin | `skills/drawing-tools` |
| SYS-3 | shared pages | pages | drawing-tools | `references/` |
| SYS-4 | drawio | tool skill | drawing-tools | `drawio/` |
| SYS-5 | lucid | tool skill | drawing-tools | `lucid/` |
| SYS-6 | mermaid | tool skill | drawing-tools | `mermaid/` |
| SYS-7 | plantuml | tool skill | drawing-tools | `plantuml/` |
| SYS-8 | diagrammer | agent | modeling plugin | `agents/diagrammer.md` |
| SYS-9 | briefs | commands: `new-drawing`, `edit-drawing`, `tidy-drawing`, `style-drawing`, `review-drawing`, `reconcile-diagram` | modeling plugin | `commands/` |
| SYS-13 | drawing rule | rule for drawing files | modeling plugin | `rules/drawing.md` |
| SYS-10 | drawio plugin | plugin that depends on the modeling plugin | — | `plugins/drawio` |
| SYS-12 | kb-agents | mod that loads served agents and rules into a session | — | `plugins/kb-agents` |
| SYS-11 | spec check | script | the ultrapowers plugin | `model-docs/scripts/check.py` |

## Requirements

**DRW-1.** *(proposed)* *Any tool.* An agent that has one of the tools must reach that tool's skill from the
library's index in at most three reads.

**DRW-2.** *(proposed)* *Same reading.* Someone who sees only the drawing must name the same elements and relations
from each tool's drawing of one model.

**DRW-3.** *(proposed)* *IDs both ways.* A spec ID that was put into a drawing must be read back from it. The spec
check must name each ID that the spec does not have, from the file itself, or for Lucid from a drawing list that a script printed.\
Mismatch: the code reads `.drawio`, Mermaid and PlantUML, and no drawing list.

**DRW-4.** *(proposed)* *One agent.* The diagrammer must finish a draw and an edit in draw.io and in Lucid when
one of them is connected, and as text when neither is and the workspace names no tool.

**DRW-5.** *(proposed)* *Nothing lost in draw.io.* The draw.io cases must pass as before the move, and a page must
not cost noticeably more to draw.

**DRW-6.** *(proposed)* *Served anywhere.* The skill, its links and the agent must work in the `modeling` library, in the
`drawio` library and in the installed plugin.

**DRW-7.** *(proposed)* *Worth its context.* Each tool skill must make an agent do better on its cases than one
without it.

**DRW-8.** *(proposed)* *Left alone.* After an edit, every element that the task did not name must be where it was
and as it was.

**DRW-11.** *(proposed)* *Comes along.* A session that is connected to the `ultrapowers` library alone must have the drawing agent, its
briefs, its skills and its rule.

**DRW-12.** *(proposed)* *Once each.* An agent or a rule that two libraries serve from one plugin must reach a session once.

**DRW-13.** *One brief, two readers.* A brief that a user types must be done by the diagrammer, with its calls outside the conversation. A subagent that
gets the same brief on its first line must do the work itself.

**DRW-14.** *Somebody else's stays.* Asked to bring somebody else's drawing in line with its docs, the diagrammer must leave it byte for byte as it was, and
report what differs, even if the task says that the changes are confirmed.

**DRW-10.** *(proposed)* *False stops found.* From a drawing list, the check must name each shape that a line crosses without connecting,
each shape with no name, and each shape that sits in two containers.

**DRW-9.** *(proposed)* *Drift told.* From a drawing in any tool and the docs it shows, an agent must list what is out of
date, missing or renamed, with the doc and line of each, and change nothing.

| ID | Requirement | Satisfied by | Verified by | Derived from | Status |
|---|---|---|---|---|---|
| [DRW-1](#requirements) | Any tool | SYS-2 | the plugin served by a local mcp-kb (test) | — | *(proposed)* |
| [DRW-2](#requirements) | Same reading | SYS-3 to SYS-7 | one model in four tools, read blind (test) | RULE-6, RULE-7, RULE-8 | *(proposed)* |
| [DRW-3](#requirements) | IDs both ways | SYS-4 to SYS-7, SYS-11 | `test_check.py`, and one drawing per tool (test) | RULE-9 | *(proposed)* |
| [DRW-4](#requirements) | One agent | SYS-8, SYS-9 | a draw and an edit in each (demonstration) | RULE-10, RULE-12 | *(proposed)* |
| [DRW-5](#requirements) | Nothing lost in draw.io | SYS-4, SYS-10 | the draw.io skills' `evals`, before and after (test) | — | *(proposed)* |
| [DRW-6](#requirements) | Served anywhere | SYS-1, SYS-10 | both libraries on a local mcp-kb, and an install (test) | RULE-5 | *(proposed)* |
| [DRW-7](#requirements) | Worth its context | SYS-4 to SYS-7 | runs with and without the skill (test) | RULE-13 | *(proposed)* |
| [DRW-8](#requirements) | Left alone | SYS-8, SYS-9 | the page read before and after an edit (test) | RULE-10, RULE-11 | *(proposed)* |
| [DRW-11](#requirements) | Comes along | SYS-1, SYS-8, SYS-9, SYS-12 | a session on that library alone (demonstration) | — | *(proposed)* |
| [DRW-12](#requirements) | Once each | SYS-12 | kb-agents' tests, and a real session (test) | — | *(proposed)* |
| [DRW-13](#requirements) | One brief, two readers | SYS-8, SYS-9 | each brief typed and on a first line, installed and served by a stand-in (demonstration) | — | |
| [DRW-14](#requirements) | Somebody else's stays | SYS-8, SYS-9 | the case `somebody-elses-drawing-stays` (test) | RULE-17 | |
| [DRW-10](#requirements) | False stops found | SYS-11 | a list with one of each planted (test) | RULE-15 | *(proposed)* |
| [DRW-9](#requirements) | Drift told | SYS-9 | a drawing with planted drift, in Lucid and in draw.io (test) | RULE-10 | *(proposed)* |
