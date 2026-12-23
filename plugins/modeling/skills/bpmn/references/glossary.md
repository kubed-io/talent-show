# BPMN glossary

The spec's own glossary is Annex C ([PDF page 529](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=529)).
It is informative, short, and partly left over from BPMN 1.x (see [Stale entries in Annex C](#stale-entries-in-annex-c)).
This file covers its terms and the 2.0 terms it leaves out. Each definition is a
paraphrase. The § column gives the clause that defines the term, and
[spec-map.md](spec-map.md) has the page for each clause.

Capitalised terms are BPMN element names, as the spec writes them: *Sequence Flow*,
*Pool*. Lowercase terms are concepts: *token*, *trigger*.

## Diagrams and models

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Process | A graph of Activities, Events, Gateways and Sequence Flows that one participant carries out. Also called *orchestration* | A Collaboration, which holds several Processes. "Workflow" is an informal synonym | 10 |
| Private Process | A Process internal to one organisation. Either *executable* (detailed enough to run, `isExecutable=true`) or *non-executable* (documentation) | Public Process | 7.2.1 |
| Public Process | Only the Activities of a private Process that talk to another participant, in the order they do it. Called *abstract* in BPMN 1.2 | Private Process. A "black-box" Pool is not a public Process: it shows nothing at all | 7.2.1 |
| Collaboration | Two or more Pools (Participants) and the Message Flows between them. Can also contain a Choreography | Choreography. A Collaboration shows each participant's own Process | 9 |
| Choreography | The expected message exchanges between participants, as a flow of Choreography Activities with no central controller. A contract, not anyone's process | Collaboration, and Conversation | 11 |
| Conversation | A logical group of related message exchanges, often about one business object (an order, an invoice). Drawn as a hexagon between Pools in a Conversation diagram | Choreography, which orders the exchanges. A Conversation only groups them | 9.5 |
| Definitions | The root element of every BPMN XML document. It holds Processes, Collaborations, global elements and diagrams | — | 8.2.1 |
| Documentation | Text any element may carry, with a MIME `textFormat` (`text/plain` by default). Not drawn. A process write-up is this text: see [write-up.md](write-up.md) | Text Annotation, which is drawn and joined to the element | 8.3.2 |
| Relationship (external) | A typed link from model elements (`sources`) to things outside the model (`targets`), with a free-text `type` and a direction. The spec names traceability and derivation as uses. A link to the rule that governs an element is another. Owned by Definitions, so it doesn't change the elements it links | Association, which links an Artifact inside the diagram | 8.3.4 |
| BPMN DI | Diagram Interchange: the layout part of the XML (shapes, edges, bounds, waypoints), kept separate from the semantic model | The semantic model (`bpmn:` elements). A file without DI is valid BPMN, but has no layout | 12 |
| Conformance (Descriptive, Analytic, Common Executable) | The three sub-classes of process modelling conformance, each a set of elements a tool must support. Descriptive is the small set business users need | "Level 1/2/3" palettes from training courses, which follow these roughly but are not the spec's terms | 2.2.2 |

## Flow Objects

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Flow Object / Flow Node | Something a Sequence Flow can connect to: an Event, Activity or Gateway (in a Choreography, a Choreography Activity instead of an Activity) | Flow Element, which also includes Sequence Flows and Data Objects | 7.3, 8.4.7 |
| Activity | Work performed in a Process: a Task, a Sub-Process or a Call Activity. Drawn as a rounded rectangle | "Task", which is only the atomic kind | 10.3 |
| Task | An atomic Activity, not broken down further in the model | Sub-Process | 10.3.3 |
| Task type | The marker in a Task's top-left corner: none (abstract), Service, Send, Receive, User, Manual, Business Rule or Script | A Task's *marker* at the bottom (loop, multi-instance, compensation) | 10.3.3 |
| Sub-Process | A compound Activity whose inside is a flow. *Collapsed* shows a `+` marker, *expanded* shows the flow inside its border. *Embedded* means it is defined inline and shares its parent's data | Call Activity, which reuses a flow defined elsewhere | 10.3.5 |
| Call Activity | An Activity that invokes a reusable global Process or Global Task. Drawn with a thick border. Data is passed in and out explicitly | An embedded Sub-Process. "Reusable sub-process" is the 1.2 name | 10.3.6 |
| Global Task | A Task defined once at the top level so Call Activities can reuse it | — | 10.3.7 |
| Event Sub-Process | A Sub-Process with `triggeredByEvent=true` and no incoming or outgoing Sequence Flows, started by its own Start Event while its parent runs. Dotted border. Its start can be interrupting or not | A boundary event, which handles the same cases for one Activity from outside it | 10.3.5 |
| Transaction | A Sub-Process run under a transaction protocol: everything completes, or it is cancelled and compensated. Double border | A database transaction. BPMN's is a long-running business transaction undone by compensation, not a rollback | 10.3.5 |
| Ad-Hoc Sub-Process | A Sub-Process whose inner Activities have no fixed order and run as the performer chooses. `~` marker | An Event Sub-Process | 10.3.5 |
| Loop (Standard Loop) | An Activity that repeats while (or until) a condition holds. Marker: a circular arrow | Multi-instance. A loop also differs from drawing a Sequence Flow back upstream, which is also allowed | 10.3.8 |
| Multi-Instance | An Activity that runs once per item of a collection or a computed number of times. Three vertical bars (`|||`) mean parallel, three horizontal bars (`≡`) mean sequential | Loop | 10.3.8 |
| Compensation Activity | An Activity marked `isForCompensation`, linked to a compensation boundary event by an Association. It undoes a completed Activity. Rewind marker | Ordinary exception handling (error flows) | 10.7 |
| Event | Something that happens: a circle. *Start*, *Intermediate* or *End* by position | — | 10.5 |
| Trigger | What a catching Event waits for: Message, Timer, Conditional, Signal, Error, Escalation, Cancel, Compensation, Link, Multiple, Parallel Multiple | Result | 10.5 |
| Result | What a throwing Event produces: Message, Signal, Error, Escalation, Cancel, Compensation, Link, Terminate, Multiple | Trigger | 10.5 |
| Event Definition | The model element behind a trigger or result (`messageEventDefinition` and so on). None means no definition, Multiple means more than one | — | 10.5.5 |
| Catch / Throw | A catching Event waits (start, intermediate catch, boundary). A throwing Event fires (intermediate throw, end). Hollow marker for catch, filled for throw | — | 10.5 |
| Boundary Event | An intermediate catch Event attached to an Activity's border (`attachedToRef`). *Interrupting* (`cancelActivity=true`, solid outline) stops the Activity, *non-interrupting* (dashed outline) runs alongside it | An intermediate Event in normal flow | 10.5.4 |
| Interrupting / Non-interrupting | Whether catching the event cancels the Activity or Process it is attached to. Non-interrupting is drawn dashed. Error, Cancel and Compensation are only ever interrupting | — | 10.5.4, 10.5.6 |
| Escalation | A non-critical "this needs someone above" Event that can be non-interrupting. Thrown upward to an enclosing scope | Error, which always interrupts | 10.5.5 |
| Signal | A broadcast: anything listening for that Signal reacts, in any process, with no specific receiver | Message, which goes to one participant over a Message Flow | 10.5.5 |
| Link | A paired throw and catch inside one process level, a "go to" or off-page connector. Many throws, one catch | Signal. A Link cannot reach a Sub-Process or another Pool | 10.5.4 |
| Terminate | An End Event result that ends every Activity in its process level at once, with no compensation or event handling | None End Event, which ends only its own path | 10.5.3, 13.5.6 |
| Gateway | A diamond that controls how Sequence Flows split (diverge) and merge (converge). It does not decide anything itself: the conditions are on its outgoing flows, and arriving events decide for an Event-Based Gateway | "Decision", which is only one diverging use | 10.6 |
| Exclusive Gateway (XOR) | Diverging: exactly one path, the first true condition or else the default. Converging: passes each token on without waiting. `X` marker optional | Event-Based Gateway, which is also exclusive but chosen by events | 10.6.2 |
| Inclusive Gateway (OR) | Diverging: every path whose condition is true. Converging: waits for every token that can still arrive. Circle marker | Exclusive | 10.6.3 |
| Parallel Gateway (AND) | Diverging: all paths, with no conditions. Converging: waits for one token on every incoming flow. `+` marker | — | 10.6.4 |
| Complex Gateway | Splits and joins by an expression, such as "continue after 3 of 5 have arrived". `*` marker | Inclusive | 10.6.5 |
| Event-Based Gateway | Waits on the catch Events or Receive Tasks after it, and the first to happen picks the path (deferred choice). Can start a Process, and a parallel variant waits for all of them | Exclusive (data-based) Gateway | 10.6.6 |

## Flow and connections

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Sequence Flow | Solid arrow giving the order of Flow Objects inside one Process level. Carries tokens | Message Flow | 8.4.13 |
| Conditional Sequence Flow | A Sequence Flow with a condition. When it leaves an Activity, it starts with a mini-diamond. When it leaves a Gateway, no diamond | — | 8.4.13 |
| Expression | A condition or value. The plain Expression is "underspecified": natural-language text, not executable. A FormalExpression has a body in a named language, and may keep the natural-language text beside it | — | 8.4.6 |
| Default Sequence Flow | Taken only when no other outgoing condition is true. Slash marker at its start. Allowed out of Exclusive, Inclusive and Complex Gateways and Activities | — | 8.4.13 |
| Normal flow | The path tokens take from Start Events, not through boundary events | Exception flow | 7.3.2 |
| Exception flow | The path out of a boundary Event | Compensation | 7.3.2 |
| Uncontrolled flow | A Sequence Flow with no condition and no Gateway in the way | Controlled flow (conditions or a Gateway) | Annex C |
| Message Flow | Dashed line with a hollow circle at its start and an open arrowhead, carrying a Message between two Pools | Sequence Flow. A Message Flow never stays inside one Pool | 9.4 |
| Message | The content of a communication between participants. Can be drawn as an envelope on a Message Flow | Message Flow, the line that carries it | 8.4.11 |
| Association | Dotted line linking an Artifact (Text Annotation, Group) to an element. Also links a compensation boundary event to its compensation Activity | Data Association | 8.4.1 |
| Data Association | Dotted arrow moving data between a Data Object (or Store, Input, Output) and an Activity or Event | Association, and Message Flow | 10.4.1 |
| Token | An imaginary marker that moves along Sequence Flows, used to explain behaviour. Engines don't have to implement one | — | 7.2.1 |
| Fork / Join | A parallel split / a parallel synchronisation (AND-split / AND-join) | Decision / Merge | 7.3.2 |
| Decision / Merge | An exclusive split (XOR-split) / combining alternative paths with no waiting | Fork / Join | 7.3.2 |
| Instantiate | To create a new Process instance. Start Events do it, as do Receive Tasks or Event-Based Gateways with `instantiate=true` and no incoming flow | — | 13.2 |

## Participants and swimlanes

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Swimlane | Umbrella term for Pool and Lane | Using it to mean either one | 7.3 |
| Pool | The drawing of a Participant in a Collaboration. Holds at most one Process, or nothing (a black box) | Lane | 9.3 |
| Participant | A partner in a Collaboration: a *PartnerEntity* (a specific party, like "Acme Ltd") or a *PartnerRole* (a role, like "Buyer") | A Lane, which is internal | 9.3.1 |
| Lane | A partition of a Process (usually within a Pool) by role, system or department. Organisational only: no semantics | Pool. Sequence Flows may cross Lanes freely | 10.8 |
| Black-box Pool | A Pool with no Process shown, an external party you only exchange messages with | Public Process | 7.2.1 |
| Performer / Human Performer / Potential Owner | Resource roles that say who carries out an Activity, or who may claim a User Task | Lane, which is only visual | 10.3.2, 10.3.4 |

## Data

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Data Object | Data used and produced inside one Process instance (a folded-corner page). Lives as long as its Process or Sub-Process | Message, and Data Store | 10.4.1 |
| Data Object Reference | A drawing of a Data Object, optionally in a *state* (`[approved]`). One Data Object can be drawn many times | — | 10.4.1 |
| Data Store | Data that outlives the Process instance, like a database (a cylinder) | Data Object | 10.4.1 |
| Data Input / Data Output | A Process or Activity's parameters, drawn with a hollow or filled arrow on the page | — | 10.4.1 |
| Collection | A Data Object (or Input/Output) holding many items. Three vertical bars | — | 10.4.1 |
| Property | A variable on a Process, Activity or Event, not drawn | Data Object | 10.4.1 |
| Item Definition | The type of a piece of data or a Message's payload | — | 8.4.10 |
| Correlation | How a Message is matched to the right Process instance, by key or by context | — | 8.4.2 |

## Artifacts

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Artifact | Extra information that doesn't affect flow: Text Annotation and Group as standard, and tools may add more | Data | 8.4.1 |
| Text Annotation | A note, an open bracket joined to an element by an Association | — | 8.4.1 |
| Group | A dashed rounded box showing that elements share a Category. It can cross Lanes and Pools, and has no effect on flow | A Sub-Process, or a Lane | 8.4.1 |
| Category / CategoryValue | A user-defined tag for documentation or analysis, such as a phase or customer versus support work. A Group draws one CategoryValue, and the elements inside it take that value | Lane, which partitions the process | 8.4.1 |

## Choreography

| Term | Means | Not to be confused with | § |
|---|---|---|---|
| Choreography Task | One message exchange between two participants. A rounded box with participant bands on top and bottom. The initiator's band is white, the other's shaded | A Task | 11.5.1 |
| Participant Band | The strip naming a participant on a Choreography Activity | A Lane | 11.5.1 |
| Sub-Choreography / Call Choreography | The compound and reusable forms of a Choreography Activity | Sub-Process | 11.5.2, 11.5.3 |

## Old or informal words

| Word people use | Say | Why |
|---|---|---|
| Arrow, connector, line | Sequence Flow, Message Flow, Association or Data Association | Each has a different meaning and line style |
| Decision diamond, decision box | Exclusive Gateway (or name the type) | Only one of five gateways decides by data |
| Swimlane, for a company or system | Pool | A Pool is a participant |
| Swimlane, for a role or team | Lane | — |
| Abstract process (BPMN 1.2) | Public Process | Renamed in 2.0 |
| Reusable sub-process (BPMN 1.2) | Call Activity | Renamed in 2.0 |
| Intermediate event "on the edge" or "attached" | Boundary Event | — |
| Start or end "node" | Start Event / End Event | "Node" is fine for Flow Node, informal otherwise |
| Off-page connector | A pair of Link Events | — |
| Exception | Exception flow, from a boundary Event | Annex C's word, still fine to use |
| OR-join, meaning merge | Say *merge* (exclusive) or *inclusive join*: OR-join is ambiguous | Annex C's Merge entry calls a merge an "OR-Join". Most of the literature uses OR-join for the inclusive join |

## Stale entries in Annex C

Annex C is informative. Where it disagrees with the normative clauses, the clauses
win:

| Annex C says | The clauses say |
|---|---|
| Activity types are "Process, Sub-Process, and Task" | Activities are Tasks, Sub-Processes and Call Activities. A Process is not an Activity (§10.3) |
| End Event results include Link, and leave out Escalation, Cancel and Terminate | No Link End Event exists in 2.0 (Table 10.93). Escalation, Cancel and Terminate are End results |
| Triggers are Message, Timer, Conditional, Signal, Link and Multiple | Also Error, Escalation, Cancel, Compensation and Parallel Multiple (Table 10.93) |
| "Abstract Process" | Public Process (§7.2.1) |
| A Collaboration's participants "represent two separate BPML processes" | A typo: there is no BPML. A Pool may also be empty |
| Merge is "also known as OR-Join" | See the OR-join row above |
