# State machine diagram

Shows the states an object (or a protocol) can be in and the events that move it
between them. Reach for it when behaviour depends on history: what happens next
depends on what already happened. Annex A names the frame `state machine`, short
form `stm` ([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).
Events and triggers come from clause 13.

## In the spec

| § | Title | Page |
|---|---|---|
| 13.3.3 | Events: Semantics (change, time, message events) | [333](https://www.omg.org/spec/UML/2.5.1/PDF#page=333) |
| 13.3.4 | Events: Notation (trigger syntax) | [335](https://www.omg.org/spec/UML/2.5.1/PDF#page=335) |
| 14.2.3.4 | States: configurations, entry/exit/do, history, deferred events | [350](https://www.omg.org/spec/UML/2.5.1/PDF#page=350) |
| 14.2.3.7 | Pseudostate and PseudostateKind | [354](https://www.omg.org/spec/UML/2.5.1/PDF#page=354) |
| 14.2.3.8 | Transitions: kinds, completion, guards, compound | [356](https://www.omg.org/spec/UML/2.5.1/PDF#page=356) |
| 14.2.3.9 | Event processing: run-to-completion, conflicts, priorities | [358](https://www.omg.org/spec/UML/2.5.1/PDF#page=358) |
| 14.2.4 | Notation | [361](https://www.omg.org/spec/UML/2.5.1/PDF#page=361) |
| 14.4 | ProtocolStateMachines | [382](https://www.omg.org/spec/UML/2.5.1/PDF#page=382) |
| 14.5 | Classifier Descriptions (constraints) | [387](https://www.omg.org/spec/UML/2.5.1/PDF#page=387) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| State | Rounded rectangle; optional compartments: name, internal behaviours, internal transitions | A condition the object stays in while it waits | [14.2.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=361) |
| State invariant | Not drawn in a behaviour state machine. In a protocol state machine, `[invariant]` under the name ([14.4.4.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=386)) | What holds while the state is active. Usually only implied by the name; `stateInvariant` makes it a Constraint ([14.2.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=350), [14.5.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=397)) | [14.5.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=397) |
| Internal behaviours | `entry / expr`, `exit / expr`, `do / expr` lines in the state | Run on entry, on exit, and while in the state | [14.2.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=362) |
| Composite state | State with a decomposition compartment holding a nested diagram | Has substates | [14.2.4.4.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=363) |
| Region | Part of a composite state, split from the others by dashed lines | Orthogonal (concurrent) part; one substate active in each | [14.2.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=361) |
| Submachine state | State named `name : MachineName` | Uses a whole other StateMachine | [14.2.4.4.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=365) |
| FinalState | Circle around a small filled circle | Its region has completed | [14.2.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=369) |
| Initial | Small filled circle | Where a region starts on default entry | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=369) |
| Shallow / deep history | Circle with `H` / circle with `H*` | Return to the last active substate / the whole last configuration | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=369) |
| Entry point / exit point | Small circle on the border / circle with a cross on the border | Named ways into and out of an encapsulated state or machine | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=370) |
| Junction | Small filled circle | Static branch or merge of transition segments | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=370) |
| Choice | Diamond | Dynamic branch: guards evaluated when reached | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=371) |
| Fork / join | Short heavy bar | Enter / leave several orthogonal regions at once | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=371) |
| Terminate | A cross (X) | Ends the machine at once, no exit behaviours | [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=371) |
| Deferred trigger | `event / defer` inside the state | Keep this event for later | [14.2.4.8.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=375) |
| Protocol state machine | Same notation with `«protocol»` next to the name; transitions `[precondition] event / [postcondition]`, no effects | Legal order of calls on a classifier | [14.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=386) |

## Transitions

Label syntax: `trigger[, trigger]* [guard] / effect`. Several triggers are "or"
([14.2.4.8](https://www.omg.org/spec/UML/2.5.1/PDF#page=373),
[14.2.3.8](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)). Every part is optional, the
whole label included ([PDF page 373](https://www.omg.org/spec/UML/2.5.1/PDF#page=373)). An
internal transition, a line inside the state, has a grammar of its own: triggers with no commas
between them, then the guard and effect
([14.2.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=363)).

The guard is a Constraint, and evaluating it must have no side effects
([14.5.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=402)). A Constraint may be written in
natural language and may have a name ([7.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=78)), so
a guard can name a business rule, `[RULE-3]`, rather than restate it. The [class.md](class.md)
Comment and Constraint rows give the notation.

| Trigger | Written | Fires when | § |
|---|---|---|---|
| Signal or call event | `name` or `name(a, b)` | That signal arrives or that operation is called. The two look the same | [13.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=335) |
| Any receive | `all` | Any signal or call, if no other transition from the same source names a signal or call trigger | [13.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=335), [14.2.3.9.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=359) |
| Change event | `when cond` | `cond` changes from false to true. Not "while true" | [13.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=335) |
| Time event | `after 5 s` (relative), `at <time>` (absolute) | That time is reached | [13.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=335) |
| Completion | No trigger at all | The state's entry and do behaviours finished, and for a composite state every region reached a FinalState | [14.2.3.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=356) |

| Kind | Drawn as | Exits the source? | § |
|---|---|---|---|
| External (default) | Arrow leaving the source border | Yes, runs exit and entry, also on a self-transition | [14.2.3.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=356), [14.2.4.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=376) |
| Local | From the inner border of a composite state to a substate | No, the containing state is not exited | [14.2.3.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=356), [14.2.4.9](https://www.omg.org/spec/UML/2.5.1/PDF#page=376) |
| Internal | A line in the internal transitions compartment, no arrow | No; no exit, no entry, do activity keeps running | [14.2.3.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=356), [14.2.3.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=351) |

## How it behaves

**Run-to-completion.** Events are taken from the event pool one at a time. The next
is dispatched only when the previous step reached a stable configuration. An event
no transition takes and no state defers is discarded. Completion events go ahead of
all other pending events ([14.2.3.9.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=358),
[14.2.3.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=357)). This is not "cannot be
interrupted": a thread may be pre-empted mid-step ([PDF page 359](https://www.omg.org/spec/UML/2.5.1/PDF#page=359)).

**Priority.** When transitions conflict (they exit a common state), the one from the
**innermost** substate wins. Transitions at the same level with true guards: one is
picked, which one is undefined. Each bottom-level orthogonal region fires at most one
transition per event ([14.2.3.9.3–5](https://www.omg.org/spec/UML/2.5.1/PDF#page=359)).

**Order of actions.** Exit behaviours run innermost first, up to the least common
ancestor region; then the transition effect; then entry behaviours outermost first.
Figure 14.2 gives `xS11; t1; xS1; t2; eT1; eT11; t3; eT111`
([14.2.3.9.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=360)). A do activity starts
after entry finishes and is aborted before exit runs
([14.2.3.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=351), [14.2.3.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=352)).

**Entering a composite state** ([14.2.3.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=351)):

| Arrow ends on | What happens |
|---|---|
| The composite's border | Default entry: entry behaviour, then the initial pseudostate's transition in each region |
| A substate inside | Explicit entry: composite's entry, then the substate's. Other regions use default entry |
| `H` | Last active substate of that region, which then enters by default |
| `H*` | Last full configuration, all entry behaviours outermost first |
| History, first visit | The history's single outgoing (default history) transition, else default entry |

**Deferred events** stay in the pool while a deferring state is active. They are
handled once a configuration no longer defers them, or by a transition from the
deferring state that names the event explicitly ([14.2.3.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=351)).

**Junction vs choice.** Guards after a junction are evaluated before the compound
transition starts (static). Guards after a choice are evaluated when it is reached,
so they can see values set by earlier effects. A choice with no true guard makes the
model ill formed; give it an `[else]` ([14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=355)).

## Rules that trip people up

- An unlabelled arrow is a completion transition. It fires the moment the source
  completes; a simple state with no entry or do completes on entry
  ([14.2.3.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)).
- An external self-transition runs exit and entry again and restarts the do
  activity. Use an internal transition to avoid that ([14.2.3.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)).
- The transition out of an initial pseudostate has no trigger and no guard (except
  the creation event in a classifier behaviour); one per region at most
  ([14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=354), [14.2.4.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=369)).
- A FinalState has no outgoing transitions, no regions and no entry, exit or do
  behaviour ([14.5.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=388)).
- A FinalState ends its region; the machine ends only when every top-level region
  has. Terminate ends at once without running exits
  ([14.2.3.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=357), [14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=355)).
- Fork targets and join sources must be in different orthogonal regions; their
  segments carry no guards or triggers ([14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=355), [14.5.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=392)).
- No transition between two regions of the same composite state
  ([14.2.3.9.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=360)).
- History pseudostates belong to composite states, at most one of each kind per
  region ([14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=354)).
- Overlapping guards on transitions with the same trigger are not an error but the
  choice is undefined. Make guards exclusive ([14.2.3.9.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=359)).
- In a protocol state machine the precondition comes **before** the event, the
  reverse of a guard: `[pre] event / [post]` ([14.4.4.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=387)).
- A guard is evaluated before the transition fires, not after the effect (choice is
  the exception) ([14.2.3.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=357)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Action (on a state) | entry / exit / do behaviour | The spec calls them Behaviors; "do" is a doActivity ([14.2.3.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=351)) |
| Event (on an arrow) | Trigger | The arrow names a Trigger for an Event type ([14.2.3.8](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)) |
| Condition | Guard, or change event | `[x]` is checked when an event comes; `when x` is itself the event ([13.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=335)) |
| Concurrent states | Orthogonal regions | One state with several regions, not several states ([14.2.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=361)) |
| End state | FinalState or terminate | One completes a region, the other kills the machine ([14.2.3.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=355)) |
| Statechart | State machine diagram | Harel's statecharts are the origin; UML's semantics differ in detail ([14.2.3.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=351)) |

## Writing it as a table

UML 2.5.1 has no tabular notation for state machines. Its only table is Annex D, for sequence
diagrams ([Annex D][u791]), although §6.4.1 speaks of "alternative tabular notations"
([§6.4.1 Specification Format][u58]). UML 2.2's Annex E said the approach should also apply to
state machines and defined no table ([UML 2.2 Superstructure][uml22], printed pp. 707–710). So the
tables below are a convention, ours, not UML. Each column is still a property UML defines, so a
row says nothing the model couldn't.

One file per state machine. Where it sits in a spec folder is the folder's rule: see
[model-docs](ultrapowers:model-docs).

```markdown
# Order

stm Order. Context: the Order class. Regions: one.

## States

| ID | State | Kind | Holds while | entry / do / exit | Defers | Drawn |
|---|---|---|---|---|---|---|
| STATE-1 | `placed` | simple | the order has at least one line | entry / reserve stock | — | page 2, `st-placed` |
| STATE-2 | `confirmed` | simple | the supplier has confirmed every line | — | `cancel` | page 2, `st-confirmed` |
| STATE-3 | `closed` | final | — | — | — | page 2, `st-closed` |

## Transitions

| ID | Source | Trigger | Guard | Effect | Target | Kind | Drawn |
|---|---|---|---|---|---|---|---|
| T-1 | `placed` | `supplierConfirmed` | [RULE-3] | notify customer | `confirmed` | external | page 2, `tr-confirm` |
| T-2 | `confirmed` | `after 30 days` | — | — | `closed` | external | page 2, `tr-close` |
| T-3 | `placed` | `note(text)` | — | log the note | `placed` | internal | not yet |
```

| Column | Grounded in |
|---|---|
| State, Kind | Kinds of states ([§14.2.3.4.1][u350]); FinalState ([§14.2.4.5][u369]) |
| Holds while | `stateInvariant : Constraint` ([§14.5.9][u397]); a state is a situation in which an invariant holds ([§14.2.3.4][u350]) |
| entry / do / exit | `entry`, `doActivity`, `exit` ([§14.5.9][u397]); the compartment syntax ([§14.2.4.4][u362]) |
| Defers | `deferrableTrigger` ([§14.5.9][u397]) |
| Source, Target | Exactly one each ([§14.5.11][u402]) |
| Trigger | `trigger [0..*]` in the grammar of [§13.3.4][u335]. Blank means a completion transition ([§14.2.3.8.3][u356]) |
| Guard | `guard : Constraint [0..1]`, side-effect free ([§14.5.11][u402]). Natural language, or a rule's ID in brackets ([§7.6.4][u78]) |
| Effect | `effect : Behavior [0..1]` ([§14.5.11][u402]) |
| Kind | external (the default), local or internal ([§14.2.3.8.1][u356]) |
| Drawn | The page and the cell ID, or "not yet". Annex D's tables carry a column naming the diagram, the same idea ([Annex D][u791]). Draw a named state once per diagram ([§14.2.4.4][u362]) |

The ID column is the folder's, not UML's. A table may add "Label as drawn", the label written in
the [§14.2.4.8][u373] grammar, so a check can compare it with the cell's label.

A guard that names a rule points from the transition to the rule, never the reverse: the rule
lives once, in the [sbvr](modeling:sbvr) skill's rulebook. A step in a process that moves a thing
into a state cites the state's ID; that is a «Trace» between two models of one system
([profile.md](profile.md#traceability-stereotypes)).

[u58]: https://www.omg.org/spec/UML/2.5.1/PDF#page=58
[u78]: https://www.omg.org/spec/UML/2.5.1/PDF#page=78
[u335]: https://www.omg.org/spec/UML/2.5.1/PDF#page=335
[u350]: https://www.omg.org/spec/UML/2.5.1/PDF#page=350
[u356]: https://www.omg.org/spec/UML/2.5.1/PDF#page=356
[u362]: https://www.omg.org/spec/UML/2.5.1/PDF#page=362
[u369]: https://www.omg.org/spec/UML/2.5.1/PDF#page=369
[u373]: https://www.omg.org/spec/UML/2.5.1/PDF#page=373
[u397]: https://www.omg.org/spec/UML/2.5.1/PDF#page=397
[u402]: https://www.omg.org/spec/UML/2.5.1/PDF#page=402
[u791]: https://www.omg.org/spec/UML/2.5.1/PDF#page=791
[uml22]: https://www.omg.org/spec/UML/2.2/Superstructure/PDF

## Tools

| Tool | Page |
|---|---|
| draw.io | the [diagram-types](drawio:diagram-types) skill's `references/uml-state-machine.md`: shapes, styles and layout in draw.io |

## Neighbours

- [activity.md](activity.md) when the behaviour is a flow of steps rather than
  waiting in states.
- [timing.md](timing.md) to show state changes of several lifelines against time.
- [sequence.md](sequence.md) for the messages that cause the events.
- A state machine describes one object. For a process across parties, use the
  sibling `bpmn` skill.

## Known issues in the spec

- §14.2.3.4.4 first says the default history transition is used when the state "has
  not been entered before … or it had reached its FinalState", then that it is
  taken only if the state "had never been active before"
  ([PDF page 351](https://www.omg.org/spec/UML/2.5.1/PDF#page=351)).
- §14.2.3.4.3 says the entry behaviour runs when a state is entered "through an
  external Transition", but §14.2.3.8.2 has local transitions run the target's
  entry behaviour too ([PDF page 351](https://www.omg.org/spec/UML/2.5.1/PDF#page=351), [PDF page 356](https://www.omg.org/spec/UML/2.5.1/PDF#page=356)).
- The notation subclause heads one compartment "Internal activities Behaviors"
  ([PDF page 362](https://www.omg.org/spec/UML/2.5.1/PDF#page=362)).
