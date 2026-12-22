# Sequence diagram

Shows an Interaction as messages exchanged between lifelines, in order down the
page. Reach for it to show one scenario of who calls whom, with branches and loops
as combined fragments. It is the most common interaction diagram
([17.8](https://www.omg.org/spec/UML/2.5.1/PDF#page=637)). The frame is
`interaction`, short form `sd`, for all four interaction diagrams
([Annex A, PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 17.1 | Interactions: Summary (trace semantics, partial order) | [607](https://www.omg.org/spec/UML/2.5.1/PDF#page=607) |
| 17.2.4 | Interaction, ExecutionSpecification, StateInvariant notation | [610](https://www.omg.org/spec/UML/2.5.1/PDF#page=610) |
| 17.3 | Lifelines | [613](https://www.omg.org/spec/UML/2.5.1/PDF#page=613) |
| 17.4 | Messages (semantics, notation, label syntax) | [615](https://www.omg.org/spec/UML/2.5.1/PDF#page=615) |
| 17.5 | Occurrences (general ordering) | [621](https://www.omg.org/spec/UML/2.5.1/PDF#page=621) |
| 17.6 | Fragments (combined fragments, operators) | [623](https://www.omg.org/spec/UML/2.5.1/PDF#page=623) |
| 17.7 | Interaction Uses (`ref`, part decomposition) | [632](https://www.omg.org/spec/UML/2.5.1/PDF#page=632) |
| 17.8 | Sequence Diagrams (Tables 17.1, 17.2) | [637](https://www.omg.org/spec/UML/2.5.1/PDF#page=637) |
| 17.12 | Classifier Descriptions (constraints) | [648](https://www.omg.org/spec/UML/2.5.1/PDF#page=648) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Interaction frame | Solid rectangle, pentagon top left with `sd Name(params)` | The Interaction | [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=610) |
| Lifeline | Head rectangle `name[selector] : Type`, then a vertical (often dashed) line | One participant (a part or role, not a class) | [17.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=614) |
| ExecutionSpecification | Thin grey or white bar on the lifeline; overlapping bars for nesting | The participant is executing a behaviour or action | [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=611) |
| DestructionOccurrenceSpecification | X at the bottom of the lifeline | The instance is destroyed | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=620) |
| CombinedFragment | Solid rectangle, operator in a pentagon top left, operands split by dashed lines | Branch, loop, parallel and so on | [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627) |
| InteractionConstraint (guard) | `[expr]` or `[else]` on the lifeline where the operand's first event is | Operand runs only if true | [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627) |
| InteractionUse | Combined-fragment frame with `ref` and the interaction's name and arguments | Inline another interaction | [17.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=633) |
| PartDecomposition | `ref Name` in the lifeline head | The lifeline's insides are shown in another interaction | [17.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=634) |
| StateInvariant | `{constraint}` on the lifeline, or a state symbol on it | Must hold at that point | [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=611) |
| Continuation | State-like rounded box across lifelines | Joins the end of an `alt` operand to a later fragment | [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627) |
| Coregion | Square brackets along part of one lifeline | Events inside may occur in any order (shorthand for `par`) | [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=628) |
| Gate | Point on a frame where a message ends | Connects a message inside to one outside | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=620) |
| Duration / time constraint | `{d..3*d}`, `{t..t+3}` with brackets beside the lifeline; `d=duration`, `t=now` observations | Timing limits on events | [17.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=639) |

## Messages

| Kind (`messageSort`) | Drawn as | § |
|---|---|---|
| Synchronous call (`synchCall`) | Solid line, **filled** arrowhead | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Asynchronous call or signal (`asynchCall`, `asynchSignal`) | Solid line, **open** arrowhead | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Reply (`reply`) | **Dashed** line, open or filled arrowhead | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Create (`createMessage`) | Dashed line, open arrowhead | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Delete (`deleteMessage`) | Ends in the X of a destruction | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Lost | Small black dot at the arrow end | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Found | Small black dot at the start end | [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| General ordering | Dotted line with an arrowhead in the middle | [17.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=623) |

Labels: request `name(arg, …)`, with `-` for "any value" or `param=value` for all
arguments; reply `target=name(out: v) : returnValue`; `*` for any message
([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)). A message to a signal is
always asynchronous ([17.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=617)).

## How it behaves

An Interaction means a set of valid traces and a set of invalid traces. Events on one
lifeline are ordered top to bottom. Across lifelines the only order is "send before
receive" and general orderings. Vertical distance is not time
([17.1.2–17.1.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=607), [17.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=614)).

| Operator | Operands | Means | § |
|---|---|---|---|
| `alt` | 2+ | At most one operand with a true guard runs. `[else]` is "no other guard true". None true: skip the fragment | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625) |
| `opt` | 1 | Operand runs or nothing does. Same as `alt` with an empty second operand | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625) |
| `loop(min, max)` | 1 | At least `min`, at most `max` times; stops after `min` once the guard is false. `loop` alone is `0..*`; `loop(n)` is exactly n | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626), [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=628) |
| `break` | 1 | If its guard is true, run it **instead of the rest of the enclosing fragment**. Must cover all its lifelines | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625), [17.12.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=650) |
| `par` | 2+ | Operands interleave in any way; each keeps its own order | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625) |
| `seq` | 2+ | Weak sequencing: order is kept only on the same lifeline. The default between fragments | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625) |
| `strict` | 2+ | Strict sequencing: operand 1 fully before operand 2, across all lifelines | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626) |
| `critical` | 1 | Atomic: no other events on covered lifelines interleave | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626) |
| `neg` | 1 | The operand's traces are **invalid** (must not happen) | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626) |
| `assert` | 1 | The operand's traces are the **only** valid continuations | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626) |
| `ignore {m1, m2}` | | These message types may occur anywhere and are not shown | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626), [17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627) |
| `consider {m1, m2}` | | Only these messages count; all others are ignored | [17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626) |

- Operators can share one pentagon as shorthand for nesting, e.g. `assert consider
  {msgA, msgB}` ([17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627)).
- Asynchronous messages may overtake each other: receive order can differ from send
  order (Figure 17.3, [PDF page 612](https://www.omg.org/spec/UML/2.5.1/PDF#page=612)).

## Rules that trip people up

- A message line never goes upward: each segment is horizontal or downward
  ([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=618)).
- `break` ends the **enclosing** fragment, not just a loop. Put it directly in the
  loop it should leave ([17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=625)).
- `seq` is weak: two operands on different lifelines may interleave. Use `strict`
  when order across lifelines matters ([17.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=626)).
- `opt`, `loop`, `break`, `assert` and `neg` have exactly one operand
  ([17.12.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=650)).
- A guard belongs on the lifeline of the operand's first event, in square brackets
  ([17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627)).
- A reply arrow is dashed. A solid arrow back is a new call or signal, not a return
  ([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)).
- Open vs filled arrowhead matters: open is asynchronous, filled is a synchronous
  call ([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)).
- An interaction is usually partial: traces not shown are neither valid nor invalid
  unless `neg`, `assert` or `consider` says so ([17.1.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=607), [17.1.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=607)).
- The lifeline head names a part or role (`name : Type`); it cannot be empty, and
  `self` means the owning classifier's instance ([17.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=615)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Activation (bar) | ExecutionSpecification | The spec's term for the thin bar ([17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=611)) |
| Object (at the top) | Lifeline | A lifeline represents a ConnectableElement, a part or role ([17.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=614)) |
| Frame, box, loop box | CombinedFragment with operator `…` | Name the operator; the box itself means nothing ([17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627)) |
| Return message | Reply message | `messageSort = reply` ([17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619)) |
| Condition | Guard (InteractionConstraint) | ([17.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=627)) |
| Sub-diagram, call | InteractionUse (`ref`) | ([17.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=633)) |

## Tools

| Tool | Page |
|---|---|
| draw.io | [drawio › diagram-types › uml-sequence](skill://drawio/diagram-types/references/uml-sequence.md): shapes, styles and layout in draw.io |

## Neighbours

- [communication.md](communication.md): the same interaction drawn around links
  between parts, numbered instead of ordered by position.
- [interaction-overview.md](interaction-overview.md): many interactions joined by
  control flow.
- [timing.md](timing.md): when exact times and state changes matter.
- [use-case.md](use-case.md): a sequence diagram often details one use case.
- Message exchange between organisations in a business process: BPMN
  collaboration or choreography diagrams in the sibling `bpmn` skill.

## Known issues in the spec

- §17.4.4 says the `*` message label matches "asterisk triggers in State Machines",
  but §13.3.4 writes the any-receive trigger as `all`
  ([PDF page 619](https://www.omg.org/spec/UML/2.5.1/PDF#page=619), [PDF page 335](https://www.omg.org/spec/UML/2.5.1/PDF#page=335)).
- §17.6.3 says a `break` "should" cover all lifelines; the `break` constraint in
  §17.12.3 says "must" ([PDF page 625](https://www.omg.org/spec/UML/2.5.1/PDF#page=625), [PDF page 650](https://www.omg.org/spec/UML/2.5.1/PDF#page=650)).
- The constraint named `opt_loop_break_neg` also covers `assert`
  ([PDF page 650](https://www.omg.org/spec/UML/2.5.1/PDF#page=650)).
