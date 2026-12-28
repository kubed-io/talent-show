---
name: plantuml
description: "Use when the drawing is PlantUML text (a .puml file, a plantuml block) or is to be written as such."
---

# PlantUML

Text beats a canvas for the same reasons as with [Mermaid](../mermaid/SKILL.md). Between the two: PlantUML has more of UML and brings cloud icons, but the page that shows it needs a PlantUML server or a picture made beforehand. GitHub shows it as code.

Checked with PlantUML 1.2026.10. What models get wrong here without help is still to be researched.

## Open

The file. Several `@startuml` blocks in one file are several drawings.

## Read

The text is the model. Follow each `!include` of the project's own files.

## Draw

| For | Kind |
|---|---|
| [UML](modeling:uml) | [Class, object, use case, sequence, activity, state, component, deployment, timing](https://plantuml.com/) |
| [Infrastructure](../references/infrastructure.md) | deployment: `rectangle` in `rectangle` for account and network, then `node`, `database`, `queue` |
| ArchiMate, C4, a mind map, a network | kinds or [libraries](https://plantuml.com/stdlib) of their own |

- Say `left to right direction` at the top for a request or a pipeline. Then steer by the order of the lines, and leave arrow lengths and directions alone until you have seen a picture.
- Icons ship with PlantUML and need no network: `!include <awslib14/AWSCommon>`, then one line for each service. Azure, Google Cloud (`gcp`) and Kubernetes (`k8s`) are there too. Look the path up: `!include` of a wrong one is an error.
- The question, the date and the source go into `title`, and what an arrow means into `legend` … `endlegend`.

Colour starts plain, and stays so unless it means something: [look](../references/look.md). The rest: [layout](../references/layout.md).

## Look

With Docker. It writes `setup.png` beside the file:

```bash
docker run --rm --network none -v "$PWD:/w" -w /w plantuml/plantuml -tpng setup.puml
```

An error is drawn into the picture as well: open it. Without the container, [most UML kinds need Graphviz](https://plantuml.com/graphviz-dot); `!pragma layout smetana` does without it, as an experiment.

## Save

The file is the save. If a page shows the PNG, make it again with each change.

## Carry IDs

A line of its own above the element: `' spec: web = INF-1`. It draws nothing. Whether it outlives an import into another tool is still to be researched.

## Gaps

| Missing | Stands in |
|---|---|
| [BPMN](modeling:bpmn), all of it | The activity diagram with lanes (`\|Shop\|`), which has UML's symbols and no messages between parties. It is not BPMN: say so. If it has to be, use a canvas |
| [SysML](modeling:sysml), all of it | A class with its keyword: `class Lock <<block>>`, and `hide circle` once. Ports and parametrics: a canvas |
| UML composite structure, communication, profile, interaction overview | A canvas |

A state machine has history here: `Offline --> Occupied[H]`.
