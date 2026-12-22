# Timing diagram

Shows how the state or value of one or more lifelines changes along a linear time
axis, with the messages and time constraints that cause or bound the changes. Reach
for it when exact timing matters: deadlines, durations, signal timing in embedded
work. It is an Interaction, so the frame is `interaction`, short form `sd`
([Annex A, PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)). Tools
are not required to support it ([17.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=608)).

## In the spec

| § | Title | Page |
|---|---|---|
| 17.11 | Timing Diagrams | [645](https://www.omg.org/spec/UML/2.5.1/PDF#page=645) |
| 17.11.1 | Notation (Table 17.6) | [646](https://www.omg.org/spec/UML/2.5.1/PDF#page=646) |
| 17.11.2 | Examples (Figures 17.28–17.30) | [647](https://www.omg.org/spec/UML/2.5.1/PDF#page=647) |
| 17.2.4 | StateInvariant (what a state line asserts) | [611](https://www.omg.org/spec/UML/2.5.1/PDF#page=611) |
| 8.4 | Time: observations, time expressions, durations | [115](https://www.omg.org/spec/UML/2.5.1/PDF#page=115) |
| 8.5.4 | Interval and interval constraint notation | [120](https://www.omg.org/spec/UML/2.5.1/PDF#page=120) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Frame | Rectangle, pentagon top left with `sd Name` | The Interaction | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646) |
| Lifeline | Horizontal band with the name at the left; bands stacked for several lifelines | One participant | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646) |
| State or condition timeline | States listed up the left; a line steps between levels as time passes. May be continuous (e.g. a temperature) | The participant's state or a testable condition at each moment | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646) |
| General value lifeline (compact form) | Two parallel lines with the value written between; a cross where it changes | The value as a function of time | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646), Figure 17.29 on [PDF page 648](https://www.omg.org/spec/UML/2.5.1/PDF#page=648) |
| Timing ruler | Tick marks with values under the diagram | The time axis | Figure 17.28, [PDF page 647](https://www.omg.org/spec/UML/2.5.1/PDF#page=647) |
| Event or stimulus | Label (e.g. `Code`) at the step | The received event that caused the change | [17.11.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=647) |
| DestructionOccurrenceSpecification | X | The instance is destroyed | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=647) |

## Paths and annotations

| Item | Drawn as | Means | § |
|---|---|---|---|
| Message | Arrow between lifeline bands; same arrowheads as sequence diagrams | A call, signal or reply | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646), [17.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=619) |
| Message label | Two matching labelled tags, one at each end | A message split to avoid lines across the diagram. Notation only | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646) |
| General ordering | Dotted line, arrowhead in the middle | One event before another | [17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=647) |
| Duration constraint | `{d..3*d}` between two marks with a dimension arrow | The time between two events lies in that interval | Figure 17.28, [8.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=120) |
| Time constraint | `{t..t+3}` next to an event | The event happens within that interval | Figure 17.28, [8.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=120) |
| Time / duration observation | `t=now`, `d` attached to an event | Names a moment or length for use in constraints | Figure 17.30, [8.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=117) |

## How it behaves

- Time runs left to right on a linear axis, unlike sequence diagrams where vertical
  distance means nothing ([17.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=645),
  [17.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=614)).
- A state on a timeline is a StateInvariant: a constraint that the lifeline is in
  that state, from the inside (its state machine) or seen as a black box. The name
  should match the state machine's state when there is one
  ([17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646), [17.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=611)).
- An interval is written `min..max`. Units are not set by UML; pick one and say it
  ([8.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=120), [8.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=118)).
- Three forms are shown: one lifeline with a state timeline (17.28), the compact
  value form (17.29), and several lifelines with messages (17.30)
  ([17.11.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=647)).

## Rules that trip people up

- A message is sent before it is received, so its receiving end never lies earlier
  on the time axis than its sending end ([17.1.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=608)).
- Labels on the state axis are states or conditions, not events. Events are written
  at the steps ([17.11.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=647)).
- Constraints go in braces: `{0..13}`. Bare numbers are tick values on the ruler
  (Figure 17.28, [PDF page 647](https://www.omg.org/spec/UML/2.5.1/PDF#page=647)).
- No combined fragments are listed for timing diagrams (Table 17.6). For branches,
  draw a sequence diagram or an interaction overview
  ([17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Waveform | State or condition timeline | The spec's name ([17.11.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=646)) |
| Timeout | Duration constraint, or a time event in a state machine | A constraint here only limits a trace; it does not trigger anything ([8.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=120)) |
| Gantt chart | Timing diagram only if lifelines change state | A timing diagram shows the state or value of participants over time, not task durations ([17.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=645)) |

## Neighbours

- [sequence.md](sequence.md): the same messages in order, where vertical distance is
  not time; it also takes time and duration constraints (Figure 17.5).
- [state-machine.md](state-machine.md): the states a timing line moves through.
- The sibling `bpmn` skill for business process timers and deadlines.

