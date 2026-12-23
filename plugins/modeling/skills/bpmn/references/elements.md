# BPMN elements and their notation

What each shape, marker and line means, so a diagram can be read or checked. Clause
numbers refer to BPMN 2.0.2. [spec-map.md](spec-map.md) has the page for each one.

## Events (§10.5, Table 10.93)

The outline gives the position, the marker gives the trigger or result:

| Outline | Meaning |
|---|---|
| Single thin circle | Start |
| Double thin circle | Intermediate (in normal flow, or on an Activity's boundary) |
| Single thick circle | End |
| Dashed outline | Non-interrupting (event sub-process start, or boundary) |
| Hollow marker | Catching (waits for the trigger) |
| Filled marker | Throwing (produces the result) |

Which trigger goes where. ✓ marks an allowed combination, taken from Table 10.93
([PDF pages 289–290](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=289)). Some
columns have short names: *ESP* is Event Sub-Process start, *int* is interrupting
and *non-int* is non-interrupting.

| Type (marker) | Start, top level | Start, ESP int | Start, ESP non-int | Intermediate catch | Boundary int | Boundary non-int | Intermediate throw | End |
|---|---|---|---|---|---|---|---|---|
| None (empty) | ✓ | | | | | | ✓ | ✓ |
| Message (envelope) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Timer (clock) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | | |
| Error (lightning) | | ✓ | | | ✓ | | | ✓ |
| Escalation (arrowhead) | | ✓ | ✓ | | ✓ | ✓ | ✓ | ✓ |
| Cancel (X) | | | | | ✓ | | | ✓ |
| Compensation (rewind) | | ✓ | | | ✓ | | ✓ | ✓ |
| Conditional (lined page) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | | |
| Link (arrow) | | | | ✓ | | | ✓ | |
| Signal (triangle) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Terminate (filled disc) | | | | | | | | ✓ |
| Multiple (pentagon) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Parallel Multiple (+) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | | |

Reading the gaps:

- Only None, Message, Timer, Conditional, Signal, Multiple and Parallel Multiple can
  start a top-level Process. Error, Escalation and Compensation can only start an
  Event Sub-Process.
- Error, Cancel and Compensation are never non-interrupting.
- Cancel works only with a Transaction: a Cancel End Event inside it, and a Cancel
  boundary event on it (§10.3.5).
- A Compensation boundary event is not an exception path. It has no outgoing
  Sequence Flow. An Association links it to the compensation Activity, which runs only
  if the Activity completed and compensation is later thrown (§10.7).
- Timer and Conditional are never thrown. They fire when a time comes or a condition
  becomes true.
- *Multiple* fires on any one of its triggers. *Parallel Multiple* waits for all of
  them. A thrown Multiple sends every result.
- An embedded Sub-Process's Start Event must be None: it starts when a token reaches
  it (§13.3.4).
- Timer values are ISO 8601: `timeDate`, `timeDuration` or `timeCycle`. Use only one
  of them (§10.5.5).

## Activities (§10.3)

All are rounded rectangles. The border says what kind:

| Border | Kind |
|---|---|
| Thin solid | Task, or embedded Sub-Process |
| Thick solid | Call Activity (calls a global Process or Global Task) |
| Double thin | Transaction |
| Thin dotted | Event Sub-Process (its start event's marker sits top-left) |

Task types, shown by a marker in the top-left corner (§10.3.3):

| Type | Marker | Meaning |
|---|---|---|
| None (abstract) | — | Unspecified work |
| Service | Gears | Calls an automated service |
| Send | Filled envelope | Sends a Message, then completes |
| Receive | Hollow envelope | Waits for a Message. With `instantiate=true` and no incoming flow it can start the Process |
| User | Person | A person does it with software help (a work-list item) |
| Manual | Hand | A person does it with no process engine involved |
| Business Rule | Table | Sends data to a business rules engine and reads back its result. It holds no rule ([p191](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=191)). BPMN 2.0.2 never mentions DMN, so a DMN decision behind the task is a choice made outside the spec |
| Script | Scroll | The engine runs a script |

Markers at the bottom centre. These can be combined, except loop with
multi-instance (§10.3.3, §10.3.5):

| Marker | Means |
|---|---|
| `+` in a small square | Collapsed Sub-Process (its inside is elsewhere) |
| Circular arrow | Standard loop |
| `|||` (three vertical bars) | Parallel multi-instance |
| `≡` (three horizontal bars) | Sequential multi-instance |
| `~` | Ad-hoc Sub-Process |
| `◀◀` (rewind) | Compensation Activity |

The overview table in §7.3.2 says three *vertical* lines are "sequential". That is a
typo in the spec: §10.3.3 and §10.3.8 say vertical means parallel, and horizontal
(the same bars turned 90°) means sequential.

## Gateways (§10.6)

| Gateway | Marker | Splitting | Merging |
|---|---|---|---|
| Exclusive | `X`, or no marker | One path: first true condition, else default | Passes each token through, no waiting |
| Inclusive | Thick circle `O` | Every path whose condition is true, else default | Waits for every token that can still arrive |
| Parallel | `+` | All paths, no conditions | Waits for a token on every incoming flow |
| Complex | `*` (asterisk) | Like Inclusive, by expression | By its `activationCondition` expression, e.g. 3 of 5 |
| Event-Based | Pentagon in a double circle | The first event (or Receive Task) to occur wins | — |
| Event-Based, instantiating (exclusive) | Pentagon in a single circle | Starts the Process on the first event | — |
| Event-Based, instantiating (parallel) | `+` in a single circle | Starts on the first event, then waits for the rest | — |

Rules:

- A Gateway must split or merge: either several incoming or several outgoing flows
  (§10.6.1).
- Within one diagram, show the `X` on every Exclusive Gateway or on none of them
  (a SHOULD in §10.6.2). In the XML this is the `isMarkerVisible` attribute of each
  Gateway's `BPMNShape`.
- What follows an Event-Based Gateway is intermediate catch events or Receive Tasks,
  never both message events and Receive Tasks in one Gateway, and its outgoing flows
  carry no conditions (§10.6.6).
- A gateway never receives or sends a Message Flow.
- An Event-Based Gateway may have several incoming flows. It merges them itself
  (pass-through), so no merging Gateway is needed in front
  ([§13.4.4, p467](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=467)). The events or
  Receive Tasks after it must have no other incoming flow
  ([§10.6.6, p327](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=327)).

## Data (§10.4)

| Shape | Element |
|---|---|
| Page with folded corner | Data Object (one Process instance's data). `[state]` under the name is optional |
| The same with three vertical bars | Collection |
| The same with a hollow arrow / a filled arrow | Data Input / Data Output |
| Cylinder | Data Store (persists beyond the instance) |
| Dotted line with an open arrowhead | Data Association (the direction is the data's) |
| Envelope, white or shaded | Message. White is the one that starts the exchange, shaded is a reply |

## Connecting objects

| Line | Element | Connects |
|---|---|---|
| Solid line, filled arrowhead | Sequence Flow | Flow Objects in the same process level |
| ... with a mini-diamond at its start | Conditional flow from an Activity | — |
| ... with a slash at its start | Default flow | — |
| Dashed line, hollow circle at its start, open arrowhead | Message Flow | Two different Pools (the Pool, or an Activity or message Event inside it) |
| Dotted line | Association | An Artifact to an element, or a compensation boundary event to its handler |
| Dotted line with an arrowhead | Data Association | Data to or from an Activity or Event |

## Swimlanes and artifacts

| Shape | Element |
|---|---|
| Large rectangle with a name band | Pool (a Participant). Empty means a black box |
| Strip inside a Pool, its own name band | Lane. Lanes can nest |
| Pool with `|||` at its bottom | Multi-instance participant (several suppliers, say) |
| Dash-dot rounded rectangle | Group. It can cross Lanes and Pools |
| Open bracket with text | Text Annotation. Its text takes a MIME `textFormat`, as `documentation` does ([p99](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=99)) |
| Not drawn | Category and CategoryValue: user-defined tags for documentation or analysis, such as customer versus support work. A Group draws one CategoryValue ([§8.4.1, p98–99](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=98)) |

The spec allows any colours, sizes and label positions, with three exceptions: throw
markers must be filled, a non-initiating Choreography participant band must be
shaded, and no new line style may look like Sequence Flow, Message Flow or
Association (§7.5).

## Choreography and conversation (§11, §9.5)

| Shape | Element |
|---|---|
| Rounded rectangle with a band at the top and bottom | Choreography Task. The bands name the two participants, and the initiator's band is white |
| The same, `+` marker | Sub-Choreography, collapsed |
| The same, thick border | Call Choreography |
| Hexagon | Conversation. With `+` it is a Sub-Conversation, with a thick border a Call Conversation |
| Double line | Conversation Link (Pool to Conversation) |

## Conformance classes (§2.2.2)

A tool that claims process modelling conformance supports one of three sub-classes:

| Sub-class | Elements | Who it's for |
|---|---|---|
| Descriptive (Table 2.1) | Pool, Lanes, unconditional Sequence Flow, Message Flow, Exclusive and Parallel Gateways, None, User and Service Tasks, Sub-Process (collapsed or expanded), Call Activity, Data Object, Data Store, Text Annotation, Association, Group. Events: None Start and End, Message Start and End, Timer Start, Terminate End. The `documentation` attribute, which the table counts though it isn't drawn ([p34](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=34)) | A readable map of a business process |
| Analytic (Table 2.2) | Descriptive, plus conditional and default flows, Send and Receive Tasks, loop and multi-instance, Inclusive and Event-Based Gateways, Link events, and Message, Timer, Signal, Conditional, Error and Escalation events in the positions Table 10.93 allows, including the non-interrupting boundary ones | Analysts modelling the exceptions and the real logic |
| Common Executable (Tables 2.3, 2.4) | The attributes an engine needs to run a Process. Data types in XML Schema, service interfaces in WSDL, data access in XPath | Process engines |

No sub-class includes Compensation, Cancel, Transaction, Event Sub-Process, Complex
Gateway, Ad-Hoc Sub-Process or the Manual, Script and Business Rule Tasks. A tool can
offer them and still conform. Check the tables
([PDF page 33](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=33)) before you tell
someone a tool "conforms". Choreography modelling is a separate conformance type
(§2.5).
