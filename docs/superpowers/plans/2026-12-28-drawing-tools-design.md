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
  commands/                     draw, edit-drawing, tidy-drawing, style-drawing, review-drawing, reconcile-diagram
  rules/drawing.md              for drawing files: three links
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
        ownership.md            whose a drawing is, and where a new one goes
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

## Who has to know what

Dr K's aim: however many plugins one server holds, the session a person talks to should not have to know its skills. It knows a few prompts,
suggests the one that fits, and the rest unfolds below it.

| Layer | Knows | Costs the main session |
|---|---|---|
| The main session | the prompts a person would ask for, by one line each | those lines |
| A prompt | which agents do the work, in what order, and what to hand them | nothing until it is used |
| An agent | which brief and which skill it needs | its name and one line |
| A brief | the steps of one job, whatever the tool | nothing: the agent reads it |
| A skill | how it is done, one page at a time | nothing: the agent reads it |
| A rule | that a file or a word calls for a skill: two or three lines and links | its lines, once, when it applies |

So `ultrapowers` brings `modeling` with it, and its prompts can use the drawing agent beside its own and superpowers'. `reconcile-docs` already
needs both: it takes the docs to their shape, and then has the drawing brought in step. One server, `ultrapowers`, is then enough for a workspace. The
`modeling` library stays for whoever wants drawing alone.

What stands in the way today, seen on the live server and in the code:

| | State |
|---|---|
| Skills of an included plugin | Served, at `ultrapowers/modeling/…`, and linked by name |
| Rules of an included plugin | Loaded: kb-agents walks down the folders. But a plugin that two libraries include gives its rule **twice**. The YAML rule came in twice in one session, as `coding` and as `kubernetes/coding` |
| Agents of an included plugin | **Not loaded.** kb-agents reads the top of each library only, so `modeling`'s agent would be missing in `ultrapowers` |
| Prompts of an included plugin | Named `<library>_<prompt>`, without the plugin. Two called `review` clash, which is why `ultrapowers` has its dependencies switched off |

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
- **The draw.io plugin stays, small.** Its library has a gateway of its own beside the live editor. It keeps its prompts under their names. Its own
  `diagrammer` goes once kb-agents loads the agents of included plugins. It does now, so that is release 3's to do.
- **New prompts have names of their own.** `modeling`'s prompts say what they are about, such as `review-drawing`, so they never clash with another plugin's `review` in
  one library. `draw` is the exception: the draw.io plugin has one too, so the later of the two is served as `draw@<plugin>`, until release 3 folds them together. *Cost:* the draw.io prompts keep their short names, so for draw.io there are two ways in.
- **Where a vendor teaches its tool, we only point there** (Dr K). Lucid's server serves 11 guides and documents its own script calls, and Lucid publishes
  [18 skills](https://github.com/lucidsoftware/lucid-mcp-server) besides. So `lucid/` is one short page: read the server's `lucid://skills/readme` first, which guide for which kind, and the few things
  that are ours. We don't serve, pin or copy Lucid's skills. *Cost:* the link goes one way, since a third party won't link back to us.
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
| Can a Lucid shape hold a spec ID? | Yes: a data field, on a shape, a line or the page. It stays through edits and a new script, and one call reads them all. A copy carries the same ID. `fetch` doesn't show the field, so a drawing list must come from a script | Tried on a test document, 2026-12-28 |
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
