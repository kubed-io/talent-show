# Interaction overview diagram

Shows how several interactions fit together, using activity-diagram control flow
whose nodes are interactions or references to them. Reach for it when one sequence
diagram would get too big: each scenario stays its own diagram and the overview
shows the order, branches and loops between them. It is an Interaction, so the
frame is `interaction`, short form `sd`
([Annex A, PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 17.1.4 | Interaction Diagram Variants (do not read it as an activity) | [608](https://www.omg.org/spec/UML/2.5.1/PDF#page=608) |
| 17.10 | Interaction Overview Diagrams | [643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643) |
| 17.10.1 | Notation (how fragments map to activity nodes, Table 17.5) | [643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643) |
| 17.10.2 | Example (Figure 17.27) | [645](https://www.omg.org/spec/UML/2.5.1/PDF#page=645) |
| 17.2.4 | Interaction frame, lifeline clause in the heading | [610](https://www.omg.org/spec/UML/2.5.1/PDF#page=610) |
| 17.6.3 | Combined fragment semantics the control nodes stand for | [624](https://www.omg.org/spec/UML/2.5.1/PDF#page=624) |
| 17.7.4 | InteractionUse (`ref`) notation | [633](https://www.omg.org/spec/UML/2.5.1/PDF#page=633) |
| 15.3.4 | Control node shapes borrowed from activities | [433](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Frame | `sd Name lifelines :A, :B` in the pentagon | The Interaction; the heading may list the lifelines involved, which are not drawn | [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=610), [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644) |
| Inline Interaction | A small `sd` frame (named or anonymous) holding a sequence or other interaction diagram | A step whose detail is shown in place | [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644) |
| InteractionUse | `ref` frame with the interaction's name and arguments | A step defined in another diagram | [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644), [17.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=633) |
| Initial / final node | Solid circle / bull's eye | Start and end of the overview | [17.10.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=645), [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| Decision / merge | Diamond | Stands for an `alt` combined fragment | [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644) |
| Fork / join | Bar | Stands for a `par` combined fragment | [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644) |
| Duration constraint | `{0..25}` with a dimension arrow beside the nodes | Time limit between steps | Figure 17.27, [PDF page 645](https://www.omg.org/spec/UML/2.5.1/PDF#page=645) |

## Flows

| Flow | Drawn as | Means | § |
|---|---|---|---|
| Control flow | Arrow between nodes | Weak sequencing (`seq`) of the two interactions | [17.10.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=645) |
| Guarded flow | `[pin ok]` on a branch out of a decision | The guard (InteractionConstraint) of that `alt` operand | [17.10.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=645) |
| Cycle | A flow back to an earlier node | A `loop` combined fragment | [17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644) |

## How it behaves

It is an Interaction, not an Activity. The activity shapes are only a way to draw
combined fragments ([17.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=608),
[17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644)):

| Drawn | Read as |
|---|---|
| A → B | `seq`: weak sequencing. Events of B on a lifeline follow those of A on the same lifeline; different lifelines may overlap |
| Decision … merge | `alt` |
| Fork … join | `par` |
| Cycle | `loop` |
| `ref X` | InteractionUse of X |

- Weak sequencing is the trap: A → B does not mean A finishes before B starts
  across all lifelines ([17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625)).
- No tokens: there are no object flows and no object nodes; only interactions and
  interaction uses stand in for actions ([17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)).

## Rules that trip people up

- Branches and joins must be properly nested, which is stricter than in activity
  diagrams. Every decision needs its merge, every fork its join, in nesting order
  ([17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644)).
- Nodes are only inline interactions or interaction uses; no ordinary actions or
  object nodes ([17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)).
- Lifelines and messages do not appear at the overview level, only inside inline
  interactions; list the lifelines in the heading instead
  ([17.10](https://www.omg.org/spec/UML/2.5.1/PDF#page=643), [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=610)).
- Do not read activity semantics into it: no implicit join at a node with two
  incoming flows, no activity final killing other flows. The meaning is the
  combined fragment it stands for ([17.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=608)).
- A tool may expand a `ref` into an inline copy with arguments in place of
  parameters; the model is the same ([17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Activity diagram of sequence diagrams | Interaction overview diagram | It is an Interaction with its own meaning ([17.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=608)) |
| Sub-diagram, link | InteractionUse (`ref`) or inline Interaction | Say which: referenced or drawn in place ([17.10.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=644)) |
| Activity (for a node) | Interaction | Its nodes are interactions ([17.10](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)) |

## Neighbours

- [sequence.md](sequence.md): the diagrams the overview links, and the `alt`, `par`,
  `loop` and `seq` it stands for.
- [activity.md](activity.md) when the steps are actions rather than interactions,
  and token semantics are wanted.
- [use-case.md](use-case.md): an overview often lays out the scenarios of one use
  case.
- A business process with hand-offs between organisations: the sibling `bpmn`
  skill (a collaboration or choreography diagram).

## Known issues in the spec

- §17.10 says the diagram is a variant of activity diagrams "described in Clause
  12"; activities are clause 15 ([PDF page 643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643), [PDF page 415](https://www.omg.org/spec/UML/2.5.1/PDF#page=415)).
- §17.10.1 calls the diagram a "specialization of Activity Diagrams", while §17.1.4
  says not to interpret it as an activity diagram
  ([PDF page 643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643), [PDF page 608](https://www.omg.org/spec/UML/2.5.1/PDF#page=608)).
- Table 17.5 calls inline interactions and interaction uses "ActivityInvocation",
  a name that is not a UML 2.5.1 metaclass; the text above it says
  CallBehaviorAction ([PDF page 644](https://www.omg.org/spec/UML/2.5.1/PDF#page=644), [PDF page 643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)).
- Figure 17.27 ends its `alt` with two flows into the final node and no merge,
  though §17.10.1 says an alternative is a decision with a corresponding merge
  ([PDF page 645](https://www.omg.org/spec/UML/2.5.1/PDF#page=645), [PDF page 644](https://www.omg.org/spec/UML/2.5.1/PDF#page=644)).
