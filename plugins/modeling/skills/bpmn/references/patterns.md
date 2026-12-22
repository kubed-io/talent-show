# Modelling patterns

How to draw situations BPMN has no single element for. Each pattern came up while
modelling something real. Add one when a model needs a choice the spec leaves open,
and keep the clause it rests on.

## A named state ("awaiting response", "approval needed")

BPMN has no state element. The state of a process instance is wherever its tokens
are sitting. Three tools name that position, and they combine:

| Draw | When | § |
|---|---|---|
| Name the wait after what it waits for: a Message catch event "Reply received", or a Receive Task "Await reply" | Always. The catch event or Receive Task is the state, and its name should say what ends it | 10.5.4, 10.3.3 |
| The business object with a state: a Data Object Reference labelled `Issue [awaiting response]`, joined by a Data Association to the wait, or to the Activity that puts it in that state | The state belongs to something outside the process (an issue, an order) that other people see, such as a GitHub label | 10.4.1 (PDF p234) |
| A Group around the wait and what follows it, labelled with the state | Several elements together make up one state, e.g. an Event-Based Gateway and its three catches. A Group has no effect on flow | 8.4.1 |

A Data Object can't carry a state itself. Each Data Object *Reference* (one drawing of
it) can, and the spec writes its name as `<Data Object name> [<state>]`. Draw the same
issue several times along the flow, once per state it passes through.

When the states and the moves between them matter more than the flow (what may follow
"approval needed", which events are allowed in each state), draw a companion UML state
machine of the business object as well. BPMN shows who does what in which order, and a
state machine shows what the object may become. Name each state the same in both
diagrams. Don't try to make one diagram do the other's job.

Not this: a Text Annotation reading "state: awaiting response" works on a whiteboard
but carries no meaning in the model. An Intermediate *throw* event named after a state
is wrong, because throwing sends something.

## Lanes: which Lane an element goes in

A Lane partitions a Process's flow nodes: each Lane lists the Activities, Events and
Gateways in it (`flowNodeRefs`, [§10.8, p338](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=338)).
It means "whose job", nothing more.

| Element | Lane |
|---|---|
| Activity | The role or system that does the work |
| Intermediate throw or end event that sends a Message to another Pool | The Lane of whoever sends it, usually the Lane of the Activity just before. The Message Flow leaves the Pool from there |
| Catch event, or a Receive Task, for a Message | The Lane of whoever waits for it |
| Gateway | The Lane of whoever decides, usually the Lane of the Activity before it |
| Event Sub-Process | It's an Activity, so one Lane: the one whose role handles the event. Draw it apart from the main flow, at the bottom or end of that Lane. If no single role owns it, a Lane for the process's own control ("Flow", "Coordinator") is clearer than straddling two |

## An external event that stops everything

For something that can happen at any point and ends the run, such as "the `agent`
label is removed": draw an interrupting Event Sub-Process. Its start is a **Message**
start event, because the trigger arrives from outside the Pool. A None start can't
start an Event Sub-Process. Table 10.93 gives Event Sub-Process starts only for
triggered events ([p289](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=289)). Draw it
solid: interrupting. It ends with an End Event, or a Terminate End Event if any work
in flight must stop at once.
