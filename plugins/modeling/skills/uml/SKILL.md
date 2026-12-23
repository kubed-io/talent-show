---
name: uml
description: "Use when drawing, reading, reviewing or explaining a UML diagram (class, object, package, component, composite structure, deployment, profile, use case, activity, state machine, sequence, communication, timing or interaction overview), when choosing which UML diagram fits a question, or when someone uses a UML term (association, composition, stereotype, lifeline, combined fragment, guard, include/extend) and the precise meaning matters. Also for writing a state machine down as a Markdown document, and for pointing someone to the clause and page of the UML specification."
---

# UML

UML is OMG's Unified Modeling Language. The current version is **2.5.1**
(formal/2017-12-05, December 2017). It defines one model (classes, behaviours,
interactions and so on) and **14 diagram types** that each show part of it. A diagram
is a view. The same class can appear on many diagrams (Annex A).

## The spec, and how to send someone to a page

| Want | Link |
|---|---|
| The specification (landing page, every file) | https://www.omg.org/spec/UML/2.5.1/About-UML |
| The PDF, 796 pages | https://www.omg.org/spec/UML/2.5.1/PDF |
| One page of it | `https://www.omg.org/spec/UML/2.5.1/PDF#page=<N>`, N = the **PDF** page. Printed numbers are 42 lower |
| The diagram types (Annex A) | https://www.omg.org/spec/UML/2.5.1/PDF#page=725 |
| Every clause with its page | [references/spec-map.md](references/spec-map.md) |

Give the clause, its title and the `#page=` link. Paraphrase the spec, don't paste
it.

## Look up what this skill doesn't cover

`scripts/spec.py` downloads the PDF once, extracts its text and searches it, with a
page link per hit. It needs PyMuPDF (`pip install pymupdf`). Run it from this skill's
folder:

```
python3 scripts/spec.py fetch
python3 scripts/spec.py search "composite aggregation"
python3 scripts/spec.py toc "Interactions"
```

Notation tables in the spec are mostly pictures, so a search finds the clause but not
the drawing. Open the page. Annex B.6 (p746) shows every element's notation.

## The 14 diagrams

| Diagram | Answers | Frame | Read |
|---|---|---|---|
| **Structure** | | | |
| Class | What types exist, their attributes, operations and relationships | `class` | [class.md](references/class.md) |
| Object | A snapshot: which instances exist and how they link, at one moment | — | [object.md](references/object.md) |
| Package | How the model is grouped, and what depends on or imports what | `pkg` | [package.md](references/package.md) |
| Component | Replaceable parts, the interfaces they provide and require, and their wiring | `cmp` | [component.md](references/component.md) |
| Composite structure | The inside of one classifier: parts, ports, connectors, collaborations | `class` | [composite-structure.md](references/composite-structure.md) |
| Deployment | Which artifacts run on which nodes, and how nodes connect | `dep` | [deployment.md](references/deployment.md) |
| Profile | Stereotypes that extend UML for a domain or platform | `pkg` | [profile.md](references/profile.md) |
| **Behaviour** | | | |
| Use case | Who uses the system for what. Scope, not steps | `uc` | [use-case.md](references/use-case.md) |
| Activity | A flow of actions with decisions, concurrency and data | `act` | [activity.md](references/activity.md) |
| State machine | The states one thing goes through, and what moves it | `stm` | [state-machine.md](references/state-machine.md) |
| Sequence | Messages between participants, in time order | `sd` | [sequence.md](references/sequence.md) |
| Communication | The same messages, laid out by who talks to whom | `sd` | [communication.md](references/communication.md) |
| Timing | State or value changes against a time axis | `sd` | [timing.md](references/timing.md) |
| Interaction overview | Control flow between whole interactions | `sd` | [interaction-overview.md](references/interaction-overview.md) |

The last four are all *interaction* diagrams (Clause 17). Older material counts
differently: UML 2.0 had 13 types, before the profile diagram was added, and some
books leave out object or timing diagrams. Annex A of 2.5.1 lists 14.

## Choosing a diagram

| The question | Diagram |
|---|---|
| "What are the things and how do they relate?" | Class (types), object (an example) |
| "What does this one thing go through?" | State machine |
| "What happens, step by step, and in what order?" | Activity. Across organisations, BPMN is the better notation (the [bpmn](../bpmn/SKILL.md) skill) |
| "Who calls whom, and when?" | Sequence |
| "What runs where?" | Deployment |
| "What are the system's boundaries and its users' goals?" | Use case |
| "What do our words mean, and what rules hold?" | Not UML: SBVR (the [sbvr](../sbvr/SKILL.md) skill). A class diagram can sketch a vocabulary, but it can't state rules |
| "How does a system of hardware and software fit together, and does it meet its requirements?" | SysML (the [sysml](../sysml/SKILL.md) skill). SysML v1 is a UML profile, and v2 is a separate language |

## Drawing it

In draw.io, use the `drawio` plugin: its [diagram-types](drawio:diagram-types) skill has a
page per common UML diagram, and each reference here names its page under **Tools**. Its
[style](drawio:style) skill has edge styles and
the actor and lifeline shapes. In text, PlantUML and Mermaid can draw most of these
diagrams. Neither is part of UML, and both cut corners: check what they render
against the notation in the matching reference here.

## Writing it down

A state machine written as a document, a states list and a transition table, is in
[state-machine.md](references/state-machine.md#writing-it-as-a-table). UML has no tabular
notation for it, so the table is a convention whose columns are UML's own properties. Where such
a file sits in a spec folder: see [model-docs](ultrapowers:model-docs).

## Common mistakes

| Mistake | Instead |
|---|---|
| Hollow diamond to mean "owns" | Only the filled diamond (composition) means one owner and delete-with-whole. Shared aggregation has no fixed meaning ([§9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=154)) |
| Reading an association arrow as "owned by" | Navigability, end ownership (the dot) and aggregation are separate. The ownership reading is deprecated ([§11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244)) |
| Assuming an end with no multiplicity is 1 | An attribute without one is exactly 1. An association end without one is unspecified ([§9.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=155), [§11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244)) |
| `«import»` and `«access»` used interchangeably | Import is public and passes names on. Access is private ([§7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71)) |
| Deploying a component on a node | Artifacts are deployed, and an artifact `«manifest»`s the component ([§19.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=703)) |
| Drawing a stereotype extension as a generalization | Extension has a filled triangle, and applying a profile needs `«apply»` ([§12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304)) |
| «satisfy» or «verify» drawn in a plain UML model | They are SysML, not UML. Use SysML, or «Trace» between the two models ([Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724)) |
| A connector treated as an association | A connector links only the parts' instances inside one whole ([§11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226)) |
| «include» and «extend» arrows the same way | «include» points from base to included. «extend» points from extension to base ([§18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684)) |
| Two flows straight into an activity action, expecting either to start it | That's an implicit join: the action waits for both. Put a merge node in front. BPMN behaves the opposite way ([§15.5.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=445)) |
| Activity final to end one branch | Activity final ends every flow. Use a flow final ([§15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)) |
| Overlapping guards on a decision | The order guards are tested in is undefined, so make them exclusive or add `[else]` ([§15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=432)) |
| A state transition with no label read as "never fires" | It's a completion transition and fires as soon as the state completes ([§14.2.3.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)) |
| `when x` read as "while x is true" | A change event fires once, when x becomes true ([§13.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=335)) |
| Self-transition to "stay put" | An external self-transition runs exit and entry again. Use an internal transition ([§14.2.3.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)) |
| Mixing up sequence-diagram arrowheads | Filled arrowhead: synchronous call. Open arrowhead: asynchronous. Dashed: reply ([§17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)) |
| `seq` fragment to force an order across lifelines | `seq` is weak sequencing. Use `strict` ([§17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625)) |

## Add what you learn

When the spec answers something this skill didn't, add a line to the matching
diagram file with its clause and page, or a row in Common mistakes. If you can't edit
this skill, tell the user what to add.
