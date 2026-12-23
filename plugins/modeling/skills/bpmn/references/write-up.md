# Writing a process down as a document

A process write-up is a Markdown file that says what a BPMN process or collaboration does, element
by element, so a reader can follow it without the diagram and a check can match it against the
diagram. One file per process or collaboration. The ID form and where the file sits in a spec
folder are the folder's rules: see [model-docs](ultrapowers:model-docs).

The shape is a convention. BPMN has no document format, but everything in it has a home in the
spec:

- Every element may carry `documentation`: text with a MIME `textFormat`, `text/plain` by default
  ([§8.3.2 Documentation, Table 8.6][b84]). A Markdown paragraph is that text, with
  `text/markdown`.
- An element's `id` is required once something refers to it
  ([§8.3.1 Base Element, Table 8.5][b84]). The write-up's IDs are those references.
- A condition may be natural language. A plain Expression is "underspecified" and not executable
  ([§8.4.6 Expressions][b112], [p113][b113]).
- A non-executable private process documents behaviour at a level of detail the modeler picks
  ([§7.2.1 Uses of BPMN][b51]; `isExecutable` in [Table 10.1][b176]). That is what a spec
  folder's process is.
- An attribute a sub-class requires needs "some mechanism" to create and view it, not
  necessarily a drawing ([§2.2.6 Attributes and Model Associations][b39]). A field in the
  write-up is such a mechanism.

## The file

```markdown
# Order fulfilment

What the process is for, in one paragraph. This is the process's own documentation.

Level: Analytic.
Type: private, not executable.

| Participant | Partner | Drawn | Black box |
|---|---|---|---|
| Shop | PartnerRole seller | page 1, cell `pool-shop` | no |
| Supplier | PartnerRole supplier | page 1, cell `pool-supplier` | yes |

| Lane | Means |
|---|---|
| Sales | the people who take orders |
| Warehouse | the stock system |

Correlation: the order number.

## Taking the order

**PROC-1.** The shop receives an order from a customer.
- Kind: Message start event
- Starts on: message "order" from Customer
- Makes: an order, in state `received`
- Drawn: page 1, cell `start-order`

**PROC-2.** The shop checks stock for each line of the order.
- Kind: Service Task
- Performed by: Warehouse
- Starts on: PROC-1
- Needs: the order. Makes: a stock report
- Flows out: "in stock" to PROC-4 when every line is in stock; default to PROC-3
- Boundary: PROC-6, error "stock system down", interrupting
- Governed by: RULE-3 *Stock check before confirmation*
- Moves: STATE-2
- Drawn: page 1, cell `check-stock`

## Waiting for the supplier

**PROC-3.** The shop waits for the supplier's confirmation, at most two days.
- Kind: Event-based gateway
- Starts on: PROC-2's default flow
- Flows out: to PROC-5 on message "confirmed" from Supplier; to PROC-7 after 2 days
- Governed by: RULE-4 *Supplier answer deadline*
- Drawn: not yet
```

### The opening

| Line | Says | Grounded in |
|---|---|---|
| Purpose paragraph | What the process is for | The process's `documentation` ([§8.3.2][b84]) |
| Level | Descriptive, Analytic or Common Executable: how much the file covers (below) | [§2.2.1 BPMN Process Types][b32] |
| Type | Private or public, executable or not. Add "closed" if no interaction outside the model may occur | `processType`, `isExecutable`, `isClosed` ([§10.2, Table 10.1][b175], [p176][b176]) |
| Participants | Each Pool: a PartnerEntity (a named party) or a PartnerRole (a role), whether it is a black box, and its page and cell id | [§9.2 Basic Collaboration Concepts][b140], [§9.3.1 Participants][b143] |
| Lanes | What each lane stands for: a role, a system or a department. BPMN leaves that to the modeler, so the file says it | [§10.8 Lanes][b334], [p335][b335] |
| Correlation | The key that routes a message to the right instance, usually one business object | [§9.5 Conversations][b153], [p154][b154] |

A file with one participant and no messages leaves out Participants and Correlation.

### Sections

One `##` section per phase or per lane, whichever the reader thinks in. A phase that matters for
reporting can also be a Category drawn as a Group, which crosses lanes and doesn't affect flow
([§8.4.1, "Group"][b96], [p97][b97]; "Category", [p98][b98]).

### One paragraph per element

Every task, wait and event a reader or a diagram cell must point at gets an ID paragraph: the ID,
one sentence on what it does, then fields. Leave out a field that has nothing to say.

| Field | Says | Grounded in |
|---|---|---|
| Kind | The element type, as [elements.md](elements.md) names it: Service Task, Message intermediate catch event, Exclusive gateway | Clause 10 |
| Performed by | The lane, or a named Performer. A lane only draws it; a Performer says who does it | [§10.3.2 Performer][b184] |
| Starts on | Its trigger: the element before it, a message and its sender, or an event definition | Events catch a trigger ([§10.5 Events][b262], [p263][b263]; [§10.5.5][b289]); messages cross pools only ([§9.4 Message Flow][b149]) |
| Needs, Makes | Its inputs, and its outputs: data, a message sent, a result thrown | Data Inputs and Outputs ([§10.4.1][b240]); events throw a result ([p263][b263]) |
| Flows out | Each outgoing flow: its label, its target ID, its condition in words, and which is the default | Natural-language conditions ([§8.4.6][b112]) |
| Boundary | Each boundary event's ID, its trigger, and whether it interrupts | The positions [elements.md](elements.md) lists |
| Governed by | The rule's ID and name, linked to the rule | A Relationship from the element to what extends its meaning ([§8.3.4 External Relationships, Table 8.15][b91]) |
| Moves | The state the element moves a thing into | A trace to another model of the same system |
| Drawn | The page and the cell ID, or "not yet" | One shape per element per diagram, and a diagram may leave elements out ([§12.2.1 Overview][b398]) |

**A wait** is whatever holds the token until something happens: an intermediate catch event, a
Receive Task or an event-based gateway. Write it as its own ID paragraph, never as a clause in the
task before it, so the wait itself can be cited and drawn. Its "Starts on" is the flow into it,
and its "Flows out" names what ends the wait.

**An event's** "Starts on" is its trigger. An end event's "Makes" is its result.

## Depth: the conformance levels

BPMN's three process-modelling sub-classes are sets of elements a tool must support
([§2.2.1][b32]). [elements.md](elements.md#conformance-classes-222) lists them. Here they set how
much a write-up says, and the opening's Level line names which one it reaches.

| Level | Fields | Use it for |
|---|---|---|
| Descriptive | The sentence, Kind, Performed by as a lane, Starts on, Drawn | A map of the work for people who know flowcharts ([Table 2.1][b33], [p34][b34]) |
| Analytic | Adds Flows out with conditions and defaults, and Boundary with interrupting or not | The exceptions and the real logic: what a spec folder usually wants ([Table 2.2][b34], [p35][b35]) |
| Common Executable | Adds Needs and Makes as typed data, what implements a task, and its performer as a resource | A process an engine will run ([Tables 2.3–2.4][b36], [p37][b37]) |

Governed by and Moves are links to other models, not BPMN detail, so a file at any level carries
them. A gap the level calls for is worth a line: an exclusive gateway with no default is an
Analytic gap, and the file names it as unsettled rather than leaving it out.

## What belongs elsewhere

The write-up cites these by ID. It never restates them.

| Fact | Owner | Link from the write-up |
|---|---|---|
| A rule: what must, must not or may happen | The [sbvr](modeling:sbvr) skill's rulebook. BPMN leaves business rules out of scope ([§7.2 BPMN Scope][b50]) | "Governed by". How a rule shows in the diagram and the XML is the sbvr skill's `references/with-bpmn.md` |
| A word's meaning | The sbvr skill's vocabulary | Use the term as the vocabulary spells it |
| The states a thing moves through | The [uml](modeling:uml) skill's `references/state-machine.md` | "Moves" |
| What satisfies and verifies a requirement | `requirements.md`, the requirements table in the [sysml](modeling:sysml) skill's `references/model-to-docs.md` | Nothing: the table names the PROC IDs, and the write-up never says what it satisfies |

A rule's link points from the element that obeys it to the rule, never the other way. The diagram
points at the model too: a cell names the ID it draws, and "Drawn" is the reverse, derived from
the cell, so check it against the cell rather than writing it from memory.

## Mistakes

| Mistake | Instead |
|---|---|
| A rule typed into a Text Annotation or into a task's sentence | A rule in the rulebook, cited by "Governed by". An annotation is for the reader and doesn't affect flow ([§8.4.1, "Text Annotation"][b99]) |
| "Drawn" naming a label | Name the cell ID. Labels repeat; a shape refers to exactly one element ([§12.2.1][b398]) |
| One ID paragraph covering a task and the wait after it | Two paragraphs. The wait is an element of its own |
| Lanes with no stated meaning | The Lanes table. BPMN gives lanes no meaning of their own ([§10.8][b334]) |
| A message flow between two lanes of one pool | A Sequence Flow. Messages only cross pools ([§9.4][b149]) |

[b32]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=32
[b33]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=33
[b34]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=34
[b35]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=35
[b36]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=36
[b37]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=37
[b39]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=39
[b50]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=50
[b51]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=51
[b84]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=84
[b91]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=91
[b96]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=96
[b97]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=97
[b98]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=98
[b99]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=99
[b112]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=112
[b113]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=113
[b140]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=140
[b143]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=143
[b149]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=149
[b153]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=153
[b154]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=154
[b175]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=175
[b176]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=176
[b184]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=184
[b240]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=240
[b262]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=262
[b263]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=263
[b289]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=289
[b334]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=334
[b335]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=335
[b398]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=398
