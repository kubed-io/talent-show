# Communication diagram

Shows an Interaction laid out on the structure: lifelines placed freely, joined by
lines, with numbered messages along the lines. Reach for it when *who is connected
to whom* matters more than the time order. The frame is `interaction`, short form `sd`
([Annex A, PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 17.9 | Communication Diagrams | [641](https://www.omg.org/spec/UML/2.5.1/PDF#page=641) |
| 17.9.1 | Notation (Tables 17.3, 17.4, sequence expression) | [641](https://www.omg.org/spec/UML/2.5.1/PDF#page=641) |
| 17.9.2 | Example (Figure 17.26) | [643](https://www.omg.org/spec/UML/2.5.1/PDF#page=643) |
| 17.3.4 | Lifeline notation | [614](https://www.omg.org/spec/UML/2.5.1/PDF#page=614) |
| 17.4.4 | Message notation and labels | [618](https://www.omg.org/spec/UML/2.5.1/PDF#page=618) |
| 17.12.18 | Message (the `connector` it is sent on) | [665](https://www.omg.org/spec/UML/2.5.1/PDF#page=665) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Frame | Rectangle, pentagon top left with `sd Name` | The Interaction | [17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642) |
| Lifeline | Rectangle with `name[selector] : Type`; no vertical line | One participant | [17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642), [17.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=614) |

## Paths

| Path | Drawn as | Means | § |
|---|---|---|---|
| Line between lifelines | Plain solid line | The connector the messages travel on | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619), [17.12.18](https://www.omg.org/spec/UML/2.5.1/PDF#page=666) |
| Message | Label `seq: name(args)` beside the line, with a small arrow showing the direction | One message; its place in the order comes from the number | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619), [17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642) |

## How it behaves

Order comes only from the **sequence expression** in front of each message
([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642)):

| Written | Means |
|---|---|
| `3.1.4:` | Sent after `3.1.3:`, both inside activation `3.1` (procedural nesting) |
| `3.1a:` and `3.1b:` | Concurrent threads within activation `3.1` |
| `2:` after `1a:` and `1b:` | Waits for both threads (Figure 17.26) |
| `*[i := 1..n]` | Iteration, run sequentially; clause format is free |
| `*\|\|` | Iteration whose messages run concurrently |
| `[x > y]` | Branch: sent only if the guard holds |

- Each dot is one level of nested calls, not a version number. `1.2` is the second
  message sent while handling message `1` ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642)).
- In nested structures the recurrence is not repeated at inner levels; each level
  states its own ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)).
- Message kinds (synchronous, asynchronous, reply) follow the same rules as in
  [sequence.md](sequence.md) ([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)).

## Rules that trip people up

- No combined fragments and no `ref`: a communication diagram matches only a simple
  sequence diagram. Use a sequence diagram for `alt`, `loop`, `par` and the rest
  ([17.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=641)).
- It assumes messages do not overtake each other, or that it does not matter. If
  receive order differs from send order, draw a sequence diagram
  ([17.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=641)).
- Without sequence numbers there is no order at all; positions on the page mean
  nothing ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642)).
- A branch is written like an iteration without the star. Do not write `*[x > y]`
  for a one-off condition ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=643)).
- The guard and iteration clause syntax is not prescribed by UML; keep it readable
  pseudocode ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Collaboration diagram | Communication diagram | The spec's name for this diagram ([17.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=641)). A Collaboration is a different element, a structured classifier ([11.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=257)) |
| Object | Lifeline | As in sequence diagrams ([17.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=614)) |
| Link / association (for the line) | Connector | The message is sent on a Connector ([17.12.18](https://www.omg.org/spec/UML/2.5.1/PDF#page=666)) |
| Step number | Sequence expression | Dots are nesting, letters are threads ([17.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=642)) |

## Neighbours

- [sequence.md](sequence.md): the same interaction with time order, fragments and
  overtaking.
- [interaction-overview.md](interaction-overview.md) to chain several interactions.
- The structure diagrams in this folder (composite structure, class) for the parts
  and connectors the lifelines stand for.
- Message flow between organisations: the sibling `bpmn` skill.
