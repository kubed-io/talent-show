# Drawing tools: one way to draw, in any tool — design

> **History.** Drafted 2026-12-28 from Dr K's idea: `modeling` becomes the generalist, with one skill
> for drawing and a sub-skill for each tool. It follows
> [the drawio split](2026-12-22-drawio-skills-design.md), which left a place for "PlantUML, Mermaid
> or Lucid when their skills exist". What must be true is in [the spec](../specs/drawing-tools/spec.md),
> and the order of work in [the plan](2026-12-28-drawing-tools.md).

## Why

People switch between draw.io, Lucid, Mermaid and PlantUML. Today the advice on how a diagram should look
sits inside the draw.io plugin, so a drawing made in another tool gets none of it. The same process
comes out with another direction, other colours and sometimes other symbols. `modeling` says what a
BPMN gateway means, and then points to draw.io alone.

What should be the same everywhere is the **model** and the **look**. What differs is how a tool gets
there. So the split is by that line, and not by tool.

## The shape

```text
modeling/
  agents/diagrammer.md          draws in whatever tool is there
  prompts/, commands/           draw, edit, tidy, style, review, reconcile
  skills/
    bpmn/ sbvr/ uml/ sysml/     what a diagram means (as today)
    drawing-tools/
      SKILL.md                  which tool, the steps of every drawing, the way to each tool
      references/
        look.md                 colour, key, contrast, labels, emphasis
        palettes.md             the colour-blind-safe set
        layout.md               sizes, spacing, direction, edges
        kinds.md                each kind: its symbols, its layout, where its meaning is
        infrastructure.md       accounts, networks, clusters and apps, drawn one way
        spec-ids.md             how a shape carries the ID of what it draws
        review.md               what to look for in a finished drawing
      drawio/  lucid/  mermaid/  plantuml/      a sub-skill each
drawio/                         what is left: the small agent, its prompts, its rule
```

| A fact about | Its home | Example |
|---|---|---|
| What a symbol means | `bpmn`, `uml`, `sysml` | An inclusive gateway waits for every token that can still arrive |
| How a drawing should look | `drawing-tools/references/` | Colour has one meaning, and the key says which |
| How one tool does it | that tool's sub-skill | The style string, the script call, the line of Mermaid |

## Every tool answers the same questions

This is what lets one agent and one set of briefs serve all four. Each sub-skill has the same
headings, in this order:

| Heading | Question | draw.io | Lucid | Mermaid, PlantUML |
|---|---|---|---|---|
| Open | Which document and page? | `list-documents`, `list-pages` | the link or id, then its pages | the file, or the block in a page |
| Read | What is the cheapest way to see it? | filtered `list-paged-model` | a script that reads the page | the text itself |
| Draw | What makes and changes shapes? | one XML import, then cell edits | a script; it lands whole or not at all | edit the text |
| Look | How do I see it? | export as PNG | export as PNG, and its own check of the canvas | render it |
| Save | How do I know that it is kept? | `save-document`, and check the file | saved as it is made: read it back | the file is the save |
| Carry IDs | Where does the spec's ID go? | the cell's `spec` property | a shape data field, `spec` | a comment line per element |
| Gaps | What can't it draw, and what stands in for it? | | | |

A brief then says "open it, change it, look, save", and the sub-skill says how.

## How the tool is chosen

A workspace says it once, in its `AGENTS.md`, and the skills stay neutral:

```markdown
## Diagrams

- Tool: Lucid
- MCP server: `claude.ai Lucid`
- Skill: `modeling:drawing-tools`
- Changing a document needs a go-ahead.
```

The router reads the heading and leads on to the tool's sub-skill. Without it, the agent goes by what the drawing is in already, then
by what is connected.

## What stays the same, and what may differ

| The same in every tool | May differ, and the tool's page says so |
|---|---|
| Every element and every relation of the model, by the same name | Who places the shapes: you, or the tool's layout |
| The kind's own symbols, where the tool has them | The stand-in for a symbol that it lacks |
| Direction of flow; what is grouped with what | Exact spacing |
| What colour means, and the key | The exact tint, if the tool has themes |
| The IDs | Where they are kept |

## Decisions

- **One plugin, not one per tool.** A `lucid` plugin beside `drawio` would copy the look a second time, and
  Mermaid would make it three. *Cost:* `modeling` grows, but only its router is listed, and a tool's pages are
  read by those who have the tool.
- **The draw.io know-how moves in, in a second step.** A link from `modeling` to the draw.io plugin goes nowhere
  when a library serves `modeling` alone (tried on mcp-kb 0.5.0). `drawio` already depends on `modeling`, so whoever has the first
  has the second. The first step adds and changes no name; the second moves. *Cost:* for one release, draw.io is reached in two hops.
- **No stand-ins for the old names.** After the move, `drawio:style` and its like are gone, and every link in this repository moves in the same
  change. A stub skill for each would sit in the listing of every session. *Cost:* a link from outside breaks, so the changelog has the table of old and new.
- **The draw.io plugin stays, small.** Its library has a gateway of its own beside the live editor, and kb-agents offers only the agents at the
  top of a library. So it keeps a `diagrammer` that loads the same skill, and its prompts under their names.
- **The vendor's own skills come first.** Lucid publishes a plugin with 18 skills, under the MIT licence
  ([lucid-mcp-server](https://github.com/lucidsoftware/lucid-mcp-server), read at `696335c`): cloud architecture, BPMN, code, flowcharts, ERDs, keeping a drawing in step
  with its source, and more. We serve or install it beside ours at a pinned commit, "if the library has it", as `cloud` does with the vendors' cloud skills. So
  `lucid/` is one page, a bridge: which of their skills for which kind, where the spec ID goes, what to add for the look to match, SysML, and care with other people's documents.
  *Cost:* their text changes without us, so the pin moves only after somebody has read the difference.
- **Link to a vendor's guide, never copy it.** Dr K wants the Lucid part light: how to use the real server and learn from it. Lucid's server ships its own guides for layout, flowcharts, swimlanes and cloud shapes, and a check for
  BPMN. Our page says when to read which, and what to add for the look to match.
- **Research first, and only the difference is written.** For each tool we find out what models know without help, hold it
  against the vendor's docs and a real render, and write down only what they get wrong or can't know. Mermaid and PlantUML may need one page
  of gaps; Lucid's script calls are new enough that models may know little. *Cost:* a round of runs per tool before any text.
- **Every tool gives the same list.** A tool's skill says how to save a drawing as a small JSON file: each shape's id, label, spec ID, container,
  connections and place. The spec check and the drift report read that one form, so neither has to know Lucid or draw.io. *Cost:* one more file to make before a check.
- **Telling what is out of date is a job of its own.** Many drawings are read more than they are changed. So `reconcile` has a first half that
  only reports, and can stop there.
- **Customers' documents are somebody else's.** The agent changes the page it was given, and never shares, publishes, copies or renames a document on its own.

## What was checked, and what was not

| Question | Answer | How we know |
|---|---|---|
| Can a Lucid shape hold a spec ID? | It has shape data fields that a script can add, set and read | Lucid's script documentation (`formulas`). **Not tried on a document yet** |
| Does Lucid have the notations' own symbols? | BPMN with a check of its rules; UML class, use case, state, sequence, component and deployment | The same documentation (`bpmn`, `uml`). SysML is not there |
| Can a tool take another's text? | Lucid keeps a Mermaid block with its source; draw.io imports Mermaid | Lucid's documentation; the draw.io editor skill |
| Does Lucid's plugin cover SysML, or IDs that tie a shape to a spec? | No word of SysML in its skills. It keeps a drawing in step with a source by a note on the page with the source's version, not by an ID on each shape | Its files, searched and partly read; not run |
| Does a library that names `drawio` alone serve `modeling` too? | Yes, with the same addresses | Tried on mcp-kb 0.5.0 |
| Do sub-skills and their links work when served? | Yes | The same trial, with a rough copy |
| Do Mermaid and PlantUML comments survive as carriers? | Open | The plan's first task |

## What one real drawing taught

One page of a cloud account, drawn by people, read twice: as a picture, and as the data that the tool returns.

| It showed | So |
|---|---|
| Nested boxes and one main path from left to right read at once | Keep both as the ground of the infrastructure page |
| Two lines ran across a cache and a proxy that they don't connect to. The picture shows stops that the data doesn't have | The drawing list has places as well as connections, and the check names such lines (RULE-15) |
| Icons with no name, or with the name in a text box beside them | Each shape is named in the shape: nothing can be matched to an inventory otherwise |
| Arrows with no label, some for the request and some for the reply | One meaning for an arrow, and the key says which |
| Services of the whole account drawn inside a network's box | Inside means inside. What belongs to the account goes in the account's box |
| Zones and subnets drawn over each other, so a shape has two parents | One container per shape. The other grouping is a label |
| A box that stands for several, and doesn't say so | Write how many |
| A third of the page for services that every account has | One line of text |
| Three questions on one page: how a request travels, what runs, what is switched on | One question a page (RULE-16) |

## Left out

- Turning a drawing in one tool into the same drawing in another, automatically. The shared model makes a
  redraw easy, and that is enough for now.
- Any other tool. A new one is a folder with the seven headings.
