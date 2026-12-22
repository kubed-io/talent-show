# Activity diagram

Shows a behaviour as a graph of actions joined by control and object flows, with
tokens deciding what runs when. Reach for it for an algorithm, a use case's steps or
a workflow inside one system. Annex A names the frame `activity`, short form `act`
([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)). Actions, the
only executable nodes, are defined in clause 16.

## In the spec

| § | Title | Page |
|---|---|---|
| 15.2.3 | Activities: Semantics (tokens, edges, execution) | [416](https://www.omg.org/spec/UML/2.5.1/PDF#page=416) |
| 15.2.4 | Activities: Notation | [421](https://www.omg.org/spec/UML/2.5.1/PDF#page=421) |
| 15.3.3 | Control Nodes: Semantics | [429](https://www.omg.org/spec/UML/2.5.1/PDF#page=429) |
| 15.3.4 | Control Nodes: Notation | [433](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| 15.4.3 | Object Nodes: Semantics | [439](https://www.omg.org/spec/UML/2.5.1/PDF#page=439) |
| 15.4.4 | Object Nodes: Notation | [441](https://www.omg.org/spec/UML/2.5.1/PDF#page=441) |
| 15.5.3 | Executable Nodes: Semantics (implicit join, exception handlers) | [445](https://www.omg.org/spec/UML/2.5.1/PDF#page=445) |
| 15.6.3 | Activity Groups: partitions, interruptible regions | [448](https://www.omg.org/spec/UML/2.5.1/PDF#page=448) |
| 15.6.4 | Activity Groups: Notation | [450](https://www.omg.org/spec/UML/2.5.1/PDF#page=450) |
| 16.2.4 | Actions and Pins: Notation | [488](https://www.omg.org/spec/UML/2.5.1/PDF#page=488) |
| 16.3.4 | Invocation Actions: Notation (call, send signal) | [495](https://www.omg.org/spec/UML/2.5.1/PDF#page=495) |
| 16.10 | Accept Event Actions | [514](https://www.omg.org/spec/UML/2.5.1/PDF#page=514) |
| 16.12 | Expansion Regions | [522](https://www.omg.org/spec/UML/2.5.1/PDF#page=522) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Activity | Round-cornered border (or frame) with the name top left; parameter nodes on the border | The behaviour as a whole | [15.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=421) |
| Action | Round-cornered rectangle | One step. The only kind of executable node | [16.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=488) |
| CallBehaviorAction of an Activity | Action with a rake symbol inside | Calls another Activity (a decomposition) | [16.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=496) |
| SendSignalAction | Convex pentagon (arrow-shaped) | Sends a signal and goes on | [16.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=497) |
| AcceptEventAction | Concave pentagon (notched) | Waits for an event | [16.10.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=516) |
| Wait time action | Hourglass, name below | AcceptEventAction with one TimeEvent trigger | [16.10.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=516) |
| Pin | Small square on the action's edge, `name: type` nearby | Input or output of an action | [16.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=488) |
| ObjectNode | Rectangle, `name:type`, states in `[…]` below | Holds object tokens | [15.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=441) |
| ActivityParameterNode | ObjectNode rectangle overlapping the border | An input or output parameter of the activity | [15.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=442) |
| CentralBufferNode / DataStoreNode | Rectangle with `«centralBuffer»` / `«datastore»` | Shared buffer / buffer whose tokens persist and are copied out | [15.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=440), [15.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=443) |
| InitialNode | Solid circle | Starts a flow | [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| ActivityFinalNode | Bull's eye: solid circle inside a hollow circle | Ends the **whole** activity | [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| FlowFinalNode | Circle with an X | Ends **one** flow | [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| ForkNode / JoinNode | Bar (line segment). One bar can be both | Split into concurrent flows / synchronise them | [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433) |
| DecisionNode / MergeNode | Diamond. One diamond can be both | Choose one path / bring alternatives together | [15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=434) |
| ActivityPartition | Swimlane: two parallel lines with a name box; or `(Name)` above the node name | Who is responsible. No effect on token flow | [15.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=450) |
| InterruptibleActivityRegion | Dashed round-cornered rectangle | Nodes that are all stopped when an interrupting edge fires | [15.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=451) |
| ExpansionRegion | Dashed rounded box with `«parallel»`, `«iterative»` or `«stream»`; expansion nodes as segmented boxes on its edge | Runs its contents once per element of a collection | [16.12.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=524) |

## Flows

| Flow | Drawn as | Means | § |
|---|---|---|---|
| ControlFlow | Line with open arrowhead | Target may start only when the source has finished | [15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=418), [15.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=423) |
| ObjectFlow | Same line, between pins or object nodes | Carries object tokens, in order | [15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=418) |
| Guard | `[condition]` near the tail of the edge | Tokens pass only if true. Allowed on any edge | [15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=418), [15.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=422) |
| Weight | `{weight=n}`, `*` for all | How many tokens must traverse together | [15.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=422) |
| Connector | Small circle with a label, in pairs | One edge drawn in two pieces. Notation only | [15.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=422) |
| Interrupting edge | Lightning bolt, or zig-zag on a straight line | Leaving the region by this edge stops the region | [15.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=451) |
| Exception handler | Lightning bolt from the protected node to a small square on the handler | Catches an exception of the named type | [15.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=446) |

## How it behaves

Tokens move on offers: a token moves only when the target can take it. Control
tokens carry no data; object tokens carry a value, or none (a null token)
([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=416)).

| Node | Behaviour | § |
|---|---|---|
| Action with several incoming control flows | **Implicit join**: waits for a token on every one of them. Not a merge | [15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=417), [15.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=445) |
| Action with several outgoing control flows | **Implicit fork**: a token on each | [15.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=445) |
| Fork | Copies each token to every outgoing edge. A token that cannot move yet waits on its edge | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430) |
| Join | Default joinSpec is "and": a token on every incoming edge. Emits one control token; if object tokens arrive, passes only those | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=431) |
| Merge | Passes every token on. No synchronisation | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=431) |
| Decision | Each token takes at most one edge. Guard order is **not defined**. `[else]` on at most one edge. Overlapping true guards make the choice non-deterministic | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=432) |
| Initial | One control token per initial node at start; several initial nodes start concurrent flows. Its token waits there if blocked | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=429) |
| Activity final | First token to reach any activity final ends the whole activity: tokens destroyed, synchronous calls stopped, asynchronous ones left running | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430) |
| Flow final | Destroys the tokens that reach it. Other flows go on | [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430) |
| Interruptible region | A token crossing an interrupting edge stops every node in the region and removes their tokens; that token still arrives | [15.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=449) |
| AcceptEventAction without incoming edges | Enabled when the activity (or its region) starts and stays enabled after each event | [16.10.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=515) |
| DataStoreNode | A token taken out is copied back; duplicates of the same object are not stored | [15.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=440) |

- Without an activity final, the activity completes when no node is running and none
  is enabled ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=420)).
- Nodes with no edge ordering them may run concurrently, in either order or in
  parallel ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=417)).
- A token offered to several targets is taken by at most one. Which one is not
  defined: a race the modeller must avoid ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=417)).
- A guard on an edge out of a fork drops that copy when false. A join downstream
  then waits forever; put a decision there instead ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)).

## Rules that trip people up

- Two alternative paths drawn straight into one action never start it: the action
  waits for both. Put a merge diamond in front ([15.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=445)).
- Using an activity final at the end of one parallel branch kills the others. Use a
  flow final for a branch that just stops ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)).
- A fork has exactly one incoming edge; a join and a merge exactly one outgoing edge;
  a decision one incoming edge plus an optional decision input flow
  ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)).
- Control and object flows do not mix through a fork, merge or decision: the edges
  out are the same kind as the edge in ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)).
- An initial node has no incoming edges, only control flows out; a final node has no
  outgoing edges ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=429)).
- Partitions (swimlanes) change no behaviour. An edge crossing lanes is in neither
  lane ([15.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=448), [15.6.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=451)).
- Transformation, selection and decisionInput behaviours may run many times per
  token and must have no side effects ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=419), [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=432)).
- Node and edge names need not be unique within an activity
  ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=416)).
- `isSingleExecution` (`«singleExecution»`) makes all calls share one execution, so
  one activity final ends every caller's flow ([15.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=420), [15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Activity (for one box) | Action | An Activity is the whole graph; the boxes are Actions ([15.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=415)) |
| End / stop node | Activity final or flow final | They differ: one ends everything, one ends a flow ([15.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=430)) |
| Gateway | Decision, merge, fork or join | Gateway is BPMN. UML has four control nodes with their own shapes ([15.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=429)) |
| Swimlane | ActivityPartition | "Swimlane" is the spec's colloquial name for the notation ([15.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=450)) |
| Flowchart | Activity diagram | Activities are concurrent token flow, not a single thread of control ([15.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=415)) |
| Sync bar | Fork or join | Same bar, opposite job; say which ([15.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=433)) |

## Tools

| Tool | Page |
|---|---|
| draw.io | [drawio › diagram-types › uml-activity](skill://drawio/diagram-types/references/uml-activity.md): shapes, styles and layout in draw.io |

## Neighbours

- [state-machine.md](state-machine.md) when the thing reacts to events in states
  rather than flowing through steps.
- [interaction-overview.md](interaction-overview.md) when each step is an
  interaction between parts.
- [sequence.md](sequence.md) when the order of messages between participants matters
  more than the flow.
- A business process across organisations, with pools, message flows between
  parties, or compensation: the sibling `bpmn` skill. Note the difference: in BPMN
  two flows into a task start it twice; in UML they start it once, after both arrive.

## Known issues in the spec

- §15.2.3 says weight "must evaluate to a positive LiteralUnlimitedNatural";
  §15.2.4 says "non-zero unlimited natural value". Same meaning, but
  LiteralUnlimitedNatural is a model element, not a value
  ([PDF page 418](https://www.omg.org/spec/UML/2.5.1/PDF#page=418), [PDF page 423](https://www.omg.org/spec/UML/2.5.1/PDF#page=423)).
- §15.6.3 mentions "ActivationPartitions"; the metaclass is ActivityPartition
  ([PDF page 449](https://www.omg.org/spec/UML/2.5.1/PDF#page=449)).
