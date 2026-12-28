---
name: mermaid
description: "Use when the drawing is Mermaid text (a .mmd file, a mermaid block in Markdown) or is to be written as such."
---

# Mermaid

Text beats a canvas when the drawing lives beside code or docs, changes in the same pull request, and is small. Choose a canvas when place carries meaning, when people without the source will edit it, or when it needs the symbols of BPMN. GitHub [renders Mermaid](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) in Markdown, and not PlantUML.

Checked with Mermaid 12.2. What models get wrong here without help is still to be researched.

## Open

The file, or the block in the page. Find out which version shows it: a block that holds only `info` prints it. A new kind fails in an old renderer.

## Read

The text is the model: nothing else to load.

## Draw

| For | Start with |
|---|---|
| Steps, [infrastructure](../references/infrastructure.md) | `flowchart LR`, with a `subgraph` in a `subgraph` for account and network |
| Steps by who does them | `swimlane-beta LR` (11.16): each top `subgraph` is a lane |
| [UML](modeling:uml) | `classDiagram`, `stateDiagram-v2`, `sequenceDiagram`, `usecase-beta` (12.0) |
| [SysML](modeling:sysml) requirements | `requirementDiagram` |
| Few services, with icons | `architecture-beta` (11.1): only `cloud`, `database`, `disk`, `internet` and `server` are built in |

- Keep `-beta` where the table has it: the names without it need version 13, which still takes both.
- Quote a label with brackets or other signs: `web["checkout (3 instances)"]`. A node can't be called `end`. A `#` in the note of a sequence ends its text without an error.
- The default theme gives each group a colour that means nothing. Switch it off, and put the question, date and source in the title:

```
---
title: How does an order get to the ledger? 2026-12-28, from accounts.md
config:
  theme: neutral
---
```

- There is no key: say what an arrow or a dash means in the title, or in the text around the block.
- A `swimlane-beta` prints that title over the lanes: put it in the text around the block.
- Mermaid places the shapes. You steer with the direction and the order. An inner `direction` is ignored once a shape inside is linked to the outside.

Colours that mean something: `classDef`, by [look](../references/look.md). The rest: [layout](../references/layout.md).

## Look

With Docker, `-s 2` for a sharper picture:

```bash
docker run --rm --network none -v "$PWD:/data" minlag/mermaid-cli -i setup.mmd -o setup.png -s 2
```

Open the PNG even when this ends well: a syntax error can come back as a picture of a bomb, with exit code 0.

## Save

The file is the save.

## Carry IDs

A line of its own above the element, inside the diagram: `%% spec: web = INF-1`. It draws nothing. At the end of a line it breaks a flowchart. A requirement has a field, `id`. Whether a comment outlives an import into another tool is still to be researched.

## Gaps

| Missing | Stands in |
|---|---|
| BPMN, all of it | `swimlane-beta` with the event and gateway kinds written in words. It is not BPMN: say so |
| UML activity, component, deployment | `flowchart`, with `«component»` and the like in the label |
| UML's other kinds, SysML blocks and ports | [PlantUML](../plantuml/SKILL.md) has some, else a canvas |
| History, entry and exit points of a state machine | A state called `H` with a note. `<<history>>` gives no error, and draws a common state |
