> **History.** Research for the docs-web design, 2026-12-23.

# What BPMN 2.0.2 and UML 2.5.1 say about documents and traceability

What the two OMG specifications offer for writing a model down as Markdown and for linking it to
rules, requirements and diagrams. Every point names its clause, the clause's title and the PDF
page; the link targets are collected at the end. BPMN pages are PDF pages of formal/13-12-09
(printed number + 30); UML pages are PDF pages of formal/2017-12-05 (printed number + 42). Each page
cited was read with the modeling skills' `scripts/spec.py page`. SysML 1.7 is cited where UML
stops short, from the same tool with `--spec sysml1`.

## Findings

### 1. BPMN `documentation`: how a model carries its own prose

- Every BPMN element that inherits from BaseElement has `id` and `documentation [0..*]`. The `id`
  is required only when something references the element or is meant to
  ([§8.3.1 Base Element, Table 8.5][b84]).
- An element may carry one or more Documentation texts. Each has `text` and `textFormat`, which
  must be a MIME type and defaults to `text/plain` ([§8.3.2 Documentation, Table 8.6][b84]). A
  Markdown write-up is therefore a legal `textFormat` of `text/markdown`. In XML the text is the
  element's body ([§8.3.2][b85]).
- Documentation is in the lowest conformance sub-class: Table 2.1 lists `documentation` with
  attribute `text`, and footnote c calls it "not a visible element", an attribute of most elements
  ([§2.2.2 BPMN Process Elements, Table 2.1][b34]).
- A condition may be written in natural language. The Expression class is "underspecified" and not
  executable; its text lives in the inherited `documentation`. A FormalExpression may carry a
  natural-language description beside its formal body ([§8.4.6 Expressions][b112], [p113][b113]).
- A non-executable private process documents behaviour "at a modeler-defined level of detail", and
  formal condition expressions are typically left out ([§7.2.1 Uses of BPMN][b51];
  [§10.2 Table 10.1, `isExecutable`][b176]). That is the status of a spec-folder process.

### 2. ExternalRelationship and extensions: "governed by", "traces to"

- BPMN keeps a typed link to anything outside the model, without changing the model: a
  Relationship with `type` (a free string), `direction` (None, Forward, Backward or Both),
  `sources` (the elements augmented) and `targets` (the elements that extend the sources'
  meaning) ([§8.3.4 External Relationships, Table 8.15][b91]). The spec names traceability and
  derivation as uses, and a UML use case related to a BPMN process as an example ([p90][b90]).
- Relationships are owned by Definitions, not by the element they link
  ([§8.2.1 Definitions, Table 8.1, `relationships`][b81]). Definitions is the outermost container
  and the namespace of everything in it ([§8.2.1][b79]).
- An Import names an outside document by namespace, location and `importType`; BPMN, XML Schema
  and WSDL must be supported and "other types of documents MAY be"
  ([§8.2.2 Import, Table 8.2][b82]). Imports must be explicit ([p81][b81]).
- Extensions add attributes to any BaseElement. An Extension binds an ExtensionDefinition to the
  model with `mustUnderstand` ([§8.3.3 Extensibility, Table 8.7][b86]); its attributes may be
  contained or referenced (`isReference`, [Table 8.9][b87]). In XML, `extensionElements` takes any
  namespace ([§8.3.6, Table 8.17][b92]). Extensions must not contradict BPMN's semantics or change
  the footprint of events, activities and gateways ([§7.7 BPMN Extensibility][b72]).

### 3. Business rule task, text annotation, association, group, category

- **Business Rule Task.** Sends input to a business rules engine and reads back its result through
  the task's InputOutputSpecification. It holds no rule ([§10.3.3 Tasks, "Business Rule"][b191];
  `implementation` in [Table 10.11][b192]). Business rules models are out of BPMN's scope
  ([§7.2 BPMN Scope][b50]). BPMN 2.0.2 never mentions DMN.
- **Text Annotation.** Information "for the reader", with `text` and the same MIME `textFormat`; it
  does not affect flow ([§8.4.1 Artifacts, "Text Annotation", Table 8.24][b99], [p100][b100]).
- **Association.** Links an artifact or text to a flow object. `associationDirection` is None, One
  (arrowhead at the target) or Both ([§8.4.1, "Association", Table 8.20][b95], [p96][b96]).
- **Group.** A visual depiction of one CategoryValue. It may cross Pools and Lanes, has no effect
  on flow, and is used to set part of a diagram apart for reporting and analysis
  ([§8.4.1, "Group"][b96], [p97][b97]).
- **Category.** Has "user-defined semantics" for "documentation or analysis", for example customer
  versus support work, with cost per category ([§8.4.1, "Category", Tables 8.22–8.23][b98],
  [p99][b99]). A Category is the spec's hook for tagging elements by phase, rule family or
  requirement group.

### 4. Conformance sub-classes as levels of detail

- Process Modeling Conformance has three sub-classes ([§2.2.1 BPMN Process Types][b32]):
  **Descriptive** (visible elements, for analysts used to flowcharts), **Analytic** (Descriptive
  plus about half of the full set) and **Common Executable** (what an engine needs).
- Descriptive ([Table 2.1][b33], [p34][b34]): Pool, Lane, unconditional Sequence Flow, Message
  Flow, Exclusive and Parallel Gateways, None, User and Service Tasks, Sub-Process, Call Activity,
  Data Object, Data Store, Text Annotation, Association, Group, None/Message/Timer start, None,
  Message and Terminate end, and `documentation`. Attributes are mostly `id` and `name`.
- Analytic ([Table 2.2][b34], [p35][b35]) adds conditional and default flows, Send and Receive
  Tasks, loops and multi-instance, Inclusive and Event-Based Gateways, Link events, and Message,
  Timer, Signal, Conditional, Error and Escalation events in their positions, interrupting or not.
- Common Executable ([Tables 2.3–2.4][b36], [p37][b37]) adds data inputs and outputs, item
  definitions, `implementation`, `operationRef`, resources and performers, formal condition
  expressions, with XML Schema, WSDL and XPath.
- These map onto document depth. A Descriptive write-up gives each element its ID, name, kind and
  a sentence. An Analytic one adds each gateway's outgoing conditions and default, and each
  boundary event with interrupting or not. An executable-level one adds inputs, outputs, who or
  what performs the task, and what implements it. A mandatory attribute needs "some mechanism"
  to create and view it, not necessarily a drawing ([§2.2.6 Attributes and Model
  Associations][b39]), so a Markdown field is a conforming home for it.

### 5. Describing a process in text

- A private process sits in one Pool and its flow cannot leave it; a public process shows only the
  activities that talk to another participant ([§7.2.1][b51]). `processType` records which, and
  `isClosed` says whether unmodelled interactions may occur ([§10.2, Table 10.1][b175],
  [p176][b176]).
- A Collaboration is participants as Pools plus the Message Flows between them. A Pool may be a
  black box ([§9.2 Basic Collaboration Concepts][b140]). A Participant is a PartnerEntity (a
  company) or a PartnerRole (a buyer) ([§9.3.1 Participants][b143]).
- A Message Flow connects two separate Pools, never two objects in one Pool
  ([§9.4 Message Flow][b149]).
- A Conversation groups the message exchanges that share a correlation key, usually one business
  object such as an order, so a message reaches the right process instance
  ([§9.5 Conversations][b153], [p154][b154]).
- Lanes partition a process; "the meaning of the Lanes is up to the modeler" — roles, systems or
  departments ([§10.8 Lanes][b334], [p335][b335]). A write-up should say what its lanes mean.
- Who does the work is a Performer: an individual, group, role or organisation
  ([§10.3.2 Performer][b184]); the process's own `resources` do not assign its activities'
  ([Table 10.1][b176]).
- What a task needs and makes are Data Inputs and Data Outputs in an InputOutputSpecification. Only
  Tasks and callable elements define them ([§10.4.1 Data Modeling, "Data Inputs and
  Outputs"][b240]).
- An event either catches a *trigger* (all start events) or throws a *result* (all end events)
  ([§10.5 Events][b262], [p263][b263]); the event definitions are the kinds of trigger and result
  ([§10.5.5 Event Definitions][b289]).
- A diagram points at the model, not the reverse: each BPMNShape and BPMNEdge references exactly
  one model element by `bpmnElement`. An element is drawn at most once per diagram, may appear on
  several diagrams, and a diagram may leave elements out ([§12.2.1 Overview][b398]).

### 6. UML state machines in text

- Transition label ([§14.2.4.8 Transition][u373]):
  `[<trigger> [',' <trigger>]* ['[' <guard> ']'] ['/' <behavior-expression>]]`. The whole label is
  optional. Several triggers are "or" ([§14.2.3.8 Transitions][u356]).
- Trigger grammar ([§13.3.4 Notation][u335]): a call or signal event by name, with an optional
  assignment list; `all` for any receive; `when <expr>` for a change event; `after <time>` and
  `at <time>` for time events. Signal and call triggers look the same and are told apart by their
  declaration ([p373][u373]).
- A Transition has exactly one `source` and one `target` vertex, `trigger [0..*]`, `guard
  [0..1]`, `effect [0..1]` and `kind` (external by default). The **guard is a Constraint** and must
  be free of side effects ([§14.5.11 Transition [Class]][u401], [p402][u402]).
- Kinds: external exits the source; local does not exit its containing state; internal is a
  self-transition that never exits, so no exit or entry runs ([§14.2.3.8.1][u356]).
- Completion transition: an implicit trigger fired when the source state's entry and do
  behaviours finish, or on entry if it has none ([§14.2.3.8.3][u356]).
- State compartments ([§14.2.4.4 State][u362], [p363][u363]): name; internal behaviours as
  `<behavior-type-label> ['/' <behavior-expression>]` with labels `entry`, `exit`, `do`; internal
  transitions as `{<trigger>}* ['[' <guard> ']'] [/<behavior-expression>]`. Behaviour expressions
  are in "some textual surface language".
- A State is a situation in which an invariant holds, usually implied only by its name
  ([§14.2.3.4 States][u350]). It may state it: `stateInvariant : Constraint [0..1]`, beside
  `entry`, `exit`, `doActivity` and `deferrableTrigger` ([§14.5.9 State [Class]][u397]). In a
  protocol state machine the invariant is written in brackets under the name ([§14.4.4.1][u386]).
- Showing the same named state twice in one diagram is "undesirable" ([§14.2.4.4][u362]).
- **No tabular notation for state machines.** UML 2.5.1's only table is Annex D, for sequence
  diagrams ([Annex D][u791]), although §6.4.1 says Annex D holds "some alternative tabular
  notations" ([§6.4.1 Specification Format][u58]). UML 2.2's Superstructure had Annex E,
  *Tabular Notations*; its E.2 said the sequence-diagram approach "should also be applicable to"
  state machines and activities, and defined no table ([UML 2.2 Superstructure][uml22], printed
  pp. 707–710). SysML 1.7 has tables for allocations and requirements only ([§15.4.3 Tabular
  Representation][s196]; [§16.3.1.5 Requirements Table][s203]). A transition table is therefore a
  house convention; its columns can still each be a property of the Transition metaclass.
- Annex D's columns are worth copying: a *Diagram ID* column names the file that holds the
  diagram, and a *Generated instance name* is unique in its document ([Annex D][u791]).

### 7. Comment and Constraint

- A Comment adds no semantics but "may represent information useful to the reader" ([§7.2.3.2
  Comments][u64]). It is drawn as a note joined by dashed lines to its annotated elements
  ([§7.2.4 Notation][u64]); it has `body` and `annotatedElement [0..*]` ([§7.8.2 Comment][u83]).
- A Constraint is an assertion every valid realisation must satisfy, attached to its
  `constrainedElement`s ([§7.6.1 Summary][u77]). Its specification is a Boolean
  ValueSpecification; its `context` decides when it is evaluated ([§7.6.3 Semantics][u78]).
- It may be written in OCL, a programming language or natural language
  ([§7.6.4 Notation][u78]; [§7.8.3 Constraint, "natural language text"][u83]). Text form:
  `'{' [<name> ':'] <boolean-expression> '}'`, in a note, beside the element, or on a dashed line
  between two elements, where an arrowhead orders them ([§7.6.4][u78], [p79][u79]). A named
  constraint is how a rule is cited by name inside UML.
- An OpaqueExpression holds body strings with optional languages, shown as `{OCL} …` before the
  body ([§8.3.3.3 Opaque Expressions][u113], [§8.3.4.2][u114]). A guard written in Structured
  English could carry `{SBVR}`.

### 8. Abstraction and the traceability stereotypes

- A Dependency is drawn from client (tail) to supplier (head); the client is not complete without
  the supplier, and the dependency has no run-time meaning ([§7.7.3.1 Dependency][u80];
  [§7.7.4 Notation][u81]).
- An Abstraction relates elements that are the same concept at different levels or viewpoints; its
  optional `mapping` may be formal or informal, one-way or both ([§7.7.3.3 Abstraction][u80];
  [§7.8.1 Abstraction [Class]][u82]). Realization: the client implements the supplier, which is the
  specification ([§7.7.3.4 Realization][u80], [p81][u81]).
- From the Standard Profile ([§22.3 Standard Stereotypes, Table 22.1][u722], [p723][u723],
  [p724][u724]); every conforming tool must support all of them ([§22.1][u721]):

  | Stereotype | On | Client → supplier means |
  |---|---|---|
  | «Trace» | Abstraction | The same concept in two models; for tracking requirements and changes; direction "can often be ignored"; mapping rarely computable |
  | «Refine» | Abstraction | The client is the supplier at a different semantic level, such as analysis to design |
  | «Derive» | Abstraction | The client can be computed from the supplier |
  | «Realization» | Classifier | Not a link: a classifier that defines an implementation |
  | «Document» | Artifact | A human-readable file |
  | «SystemModel» | Model | Holds the models of one system and the relationships between them |

- There is no «satisfy» or «verify» in UML. They are SysML 1.7: «satisfy» points from the
  fulfilling element (client) to the requirement (supplier) ([§16.3.2.7 Satisfy][s208]); «verify»
  from the test case to the requirement ([§16.3.2.9 Verify][s210]); «deriveReqt» from the derived
  requirement to its source ([§16.3.2.3 DeriveReqt][s206]). A SysML requirement has `id` and
  `text`, both required ([§16.3.2, Figure 16.1][s203]). The modeling plugin's
  `sysml/references/v1-requirements.md` already covers these.
- Models of one system may be linked by «Refine» and «Trace»; those links don't change either
  model, because each model is complete, but they keep track of refinements and cross-references
  ([§12.2.3.11 Model][u289], [p290][u290]).

### 9. Packages, namespaces and imports: define once, refer by name

- A Namespace owns named members; a member `x` of `N` is `N::x` ([§7.4.3.1 Namespaces][u69]).
  Two members are distinguishable only by different names, or the same name on unrelated
  metaclasses ([§7.4.3.2 Named Elements][u70]).
- An import adds a name, not the element; a clash with an owned name or between two imports
  leaves the name out, to be qualified ([§7.4.3.3 Packageable Elements and Imports][u70],
  [p71][u71]). Text form: `{import Q::P}`, `{element import Q::E as A}`
  ([§7.4.4.3 Imports][u71], [p72][u72]).
- Every element is owned by exactly one other element ([§7.2.3.1 Elements][u64]): one definition,
  many references.
- A Model describes a whole system from one viewpoint, for one group of stakeholders, at one
  level of abstraction; different Models of one system complement each other
  ([§12.2.3.11 Model][u289], [p290][u290]). One file per model is this, literally.
- A diagram heading is `[<kind>]<name>[<parameters>]`, naming the namespace whose elements it
  shows, such as `stm` ([Annex A][u725]).

## Markdown shapes

### A BPMN process write-up

One file per process or collaboration. Sections follow phases or lanes; each element that a
reader or a cell must point at gets an ID paragraph with fixed fields.

```markdown
# <Process name>

<What the process is for, in one paragraph: the process's own documentation.>

Level: Analytic.                                     <- §2.2.1, the sub-class the text covers
Type: private, not executable.                       <- Table 10.1, processType and isExecutable

| Participant | Role or entity | Drawn | Black box |      <- §9.3.1 Participant
|---|---|---|---|
| <pool name> | PartnerRole <role> | <page> | yes |

| Lane | Means |                                       <- §10.8: lane meaning is the modeler's
|---|---|

Correlation: <the key that routes a message to an instance>.   <- §9.5 Conversation

## <Phase, or lane>

**PROC-n.** <One sentence: what this element does.>   <- §8.3.2 documentation, §8.3.1 id
- Kind: <Service Task | Receive Task | Message intermediate catch event | Exclusive gateway | ...>
- Performed by: <lane, or a Performer>                 <- §10.3.2 Performer
- Starts on: <PROC-m's flow | message "<name>" from <pool> | trigger <definition>>  <- §10.5, §9.4
- Needs: <data inputs>.  Makes: <data outputs, messages, result thrown>             <- §10.4.1
- Flows out: "<label>" to PROC-k when <natural-language condition>; default to PROC-j  <- §8.4.6
- Boundary: PROC-x, <error | message | timer>, <interrupting | non-interrupting>
- Governed by: RULE-n *<rule name>*                    <- §8.3.4 Relationship, source -> target
- Moves: STATE-n                                        <- «Trace» to the state machine
- Drawn: <page>, cell `<cell id>`                       <- §12.2.1: one shape, one element
```

A wait is the event, receive task or event-based gateway that holds the token, written as its
own ID paragraph. An event's "Starts on" is its trigger; an end event's "Makes" is its result.
Descriptive level stops at Kind, Starts on and Drawn; Analytic adds Flows out and Boundary.

### A UML state machine document

```markdown
# <Machine name>

stm <name>. Context: <the classifier whose states these are>. Regions: <one, or their names>.

## States

| ID | State | Kind | Holds while | entry / do / exit | Defers | Drawn |
|---|---|---|---|---|---|---|
| STATE-n | `<name>` | simple / composite / final | <invariant> | <behaviours> | <triggers> | <page>, `<cell>` |

## Transitions

| ID | Source | Trigger | Guard | Effect | Target | Kind | Label as drawn | Drawn |
|---|---|---|---|---|---|---|---|---|
| T-n | `<state>` | `<event>`, or completion | [RULE-n] or text | <behaviour> | `<state>` | external | `ev [g] / e` | <page>, `<cell>` |
```

| Column | Grounded in |
|---|---|
| State, Kind | [§14.2.3.4.1 Kinds of States][u350]; FinalState [§14.2.4.5][u369] |
| Holds while | `stateInvariant : Constraint` ([§14.5.9][u397]); a state is where an invariant holds ([§14.2.3.4][u350]) |
| entry / do / exit | `entry`, `doActivity`, `exit` ([§14.5.9][u397]); compartment syntax ([§14.2.4.4][u362]) |
| Defers | `deferrableTrigger` ([§14.5.9][u397]) |
| Source, Target | exactly one each ([§14.5.11][u402]) |
| Trigger | `trigger [0..*]`, grammar of [§13.3.4][u335]; blank means completion ([§14.2.3.8.3][u356]) |
| Guard | `guard : Constraint`, side-effect free ([§14.5.11][u402]); may be natural language or name a rule ([§7.6.4][u78]) |
| Effect | `effect : Behavior` ([§14.5.11][u402]) |
| Kind | TransitionKind external, local, internal ([§14.2.3.8.1][u356]) |
| Label as drawn | the BNF of [§14.2.4.8][u373], so the cell's label can be checked against the row |
| Drawn | Annex D's *Diagram ID* column ([Annex D][u791]); one shape per named state per diagram ([§14.2.4.4][u362]) |

## Traceability

| From (client, source) | To (supplier, target) | Spec | Write it as |
|---|---|---|---|
| A process element | The rule that governs it | BPMN Relationship: sources are augmented, targets extend their meaning ([§8.3.4][b91]); UML Constraint on its `constrainedElement` ([§7.6.1][u77]) | "Governed by: RULE-n" on the element |
| A transition | The rule its guard tests | The guard is a Constraint ([§14.5.11][u402]) | The Guard cell names the rule: `[RULE-n Name]` |
| A process element, a state, code | The requirement it fulfils | SysML «satisfy», element → requirement ([§16.3.2.7][s208]) | The requirements table's "Satisfied by" column |
| A test | The requirement it checks | SysML «verify», test → requirement ([§16.3.2.9][s210]) | "Verified by" column |
| A process element | The transition it makes | «Trace» between two models of one system ([Table 22.1][u724]; [§12.2.3.11][u290]) | "Moves: STATE-n" |
| A diagram cell | The model element it draws | BPMN DI `bpmnElement`, exactly one per shape ([§12.2.1][b398]); UML DI `modelElement` ([B.2.2][u730]) | The cell's `spec` property names the ID |
| A detailed requirement | The one it comes from | «Derive» ([Table 22.1][u722]); SysML «deriveReqt» ([§16.3.2.3][s206]) | "Derived from: PROC-n" |
| A design document | An analysis one | «Refine» ([Table 22.1][u723]) | A link in the file's opening paragraph |

Two consequences. First, in both specs the drawing points at the model and the model doesn't know
its drawings: a cell names its element, and a requirement's "Drawn:" line is the reverse, derived
link. Keep the cell's ID as the source and check or generate the "Drawn:" line from it. Second,
«Trace» is the weak link whose direction "can often be ignored"; use it only between models.
Rule, requirement and test links have a fixed direction: from the thing that obeys, fulfils or
checks, to the thing obeyed, fulfilled or checked.

## The example, judged

The agent-flow spec (`docs/superpowers/specs/agent-flow/` in kubed-io/github: README, vocabulary,
rules, process, turn and system were present; states and requirements were not yet).

**What it does well.**

- One file per model, each naming its language and diagram page: OMG's Model, one viewpoint per
  model, the models complementary ([§12.2.3.11][u289]).
- Each term defined once in the vocabulary and linked elsewhere: a namespace with references by
  name ([§7.4.3.1][u69]), and SBVR's define-once rule.
- Stable IDs that are never reused match BPMN's referenced `id` ([§8.3.1][b84]) and SysML's
  mandatory requirement `id` ([§16.3.2][s203]).
- Rules live in rules.md and process.md cites them by ID and name: BPMN leaves rules out of scope
  ([§7.2][b50]); a named Constraint is the UML way to cite one ([§7.6.4][u78]).
- rules.md's "Enforced by" is a «satisfy» link from the enforcing element to the rule, with the
  right direction.
- turn.md uses black-box Pools and Message Flows between pools as BPMN defines them
  ([§9.2][b140], [§9.4][b149]).
- process.md's "States: STATE-n" is a cross-model «Trace».
- Gaps are named: "Output?" having no default flow is listed as unsettled, which is the Analytic
  sub-class's default flow ([Table 2.2][b34]).

**What it misses.**

- "Drawn:" names a page, a kind and a label. Labels are not unique: page 1 · Spec has three
  catch events labelled "Reply received". BPMN DI ties a shape to one element by ID
  ([§12.2.1][b398]); name the cell ID.
- The README says each cell's `spec` property names its IDs. The diagram has no such property
  yet, has 4 pages where the README lists 5, and lives in another repository, so the README's
  relative link `../../../diagrams/agent-flow.drawio` leads nowhere from where it stands.
- No file states its conformance level, its lanes' meaning ([§10.8][b335]) or its correlation key.
  The issue key and the turn id are exactly a Conversation's correlation ([§9.5][b154]).
- Process requirements are prose: what triggers an element, what it produces and who performs it
  are in the sentence, not in fields a check can read.
- Rule links go to `rules.md`, not to the rule's anchor; bold `**RULE-1.**` makes no anchor on
  GitHub.

**What it invents, and whether to keep it.**

| Invention | In the specs? | Keep? |
|---|---|---|
| `**PROC-7.**` bold ID paragraphs | IDs yes ([§8.3.1][b84]); bold paragraphs no | Keep, but give each an anchor so links can target it |
| *(proposed)* | No status in BPMN or UML; SysML lets the user add properties "such as verification status" ([§16.1 Overview][s199]) | Keep: a reader needs it in place; requirements.md remains the one list of status |
| "Mismatch:" notes | A Comment: no semantics, information for the reader ([§7.2.3.2][u64]) | Keep, one line each; the plan carries the fix |
| "Unsettled" sections | Comments again | Keep, short; an item leaves when a requirement settles it |
| "Drawn: not yet" | Diagrams may be partial ([§12.2.1][b398]) | Keep |
| " / " for a label's line break | No | Keep: it lets a check match a label exactly |
| A2A state per position | A «Trace» to an outside model ([Table 22.1][u724]) | Keep, as a column of the state list |
| Requirement statements as the IDs, not the elements | SysML separates the requirement from what satisfies it ([§16.3.2.7][s208]) | Keep, but let one PROC-n describe one element where possible, so a cell's `spec` is close to BPMN's one-to-one |

## The skills, judged

**bpmn**

- `references/spec-map.md`: add rows for §8.3.2 Documentation ([p84][b84]), §8.3.4 External
  Relationships ([p89][b89]), §8.4.6 Expressions ([p112][b112]) and §12.2.1 DI Overview
  ([p398][b398]).
- `references/spec-map.md`, known errors: Table 8.6 gives `textFormat`'s default as `text/plain`
  ([p84][b84]) and the XSD as `textplain` ([p93][b93]); the Group label's delimiter is ":" in the
  text and "." in Table 8.21 ([p98][b98]); §7.2.1 and Table 10.1 send execution semantics to
  Clause 14, which is the WS-BPEL mapping, not Clause 13 ([p51][b51], [p176][b176]); Table 2.2
  lists `eventGatewayType` on the inclusive gateway ([p34][b34]).
- `references/elements.md`, conformance table: Descriptive includes `documentation`
  ([Table 2.1][b34]). The Business Rule row's "often a DMN decision" isn't from BPMN 2.0.2, which
  never mentions DMN; say so.
- `references/elements.md`, artifacts: add Category and CategoryValue, and that Text Annotation
  takes a MIME `textFormat` ([p99][b99]).
- `references/glossary.md`: add Documentation, Relationship (external), Category, and Expression
  (natural-language, underspecified). None is there.
- `SKILL.md`: a row in References for "writing a process down as a document", pointing to the
  docs-web skill once it exists, and a Common mistakes row: a rule typed into a Text Annotation
  should be an SBVR rule the element cites.

**uml**

- `references/state-machine.md`: add the state invariant ([§14.5.9][u397]); say the guard is a
  Constraint with no side effects, so it may be natural language or a named rule
  ([§14.5.11][u402]); give the internal-transition BNF, which differs from the transition's
  ([p363][u363]); note the whole label is optional ([p373][u373]); and state that UML has no
  tabular notation for state machines (finding 6).
- `references/class.md`: add Comment and Constraint rows with the `{name: expr}` BNF
  ([§7.2.4][u64], [§7.6.4][u78]), and Abstraction with «Trace», «Refine» and «Derive»
  ([§7.7.3.3][u80], [Table 22.1][u722]).
- `references/profile.md`: add a short table of the Standard Profile's traceability stereotypes,
  and note that «satisfy» and «verify» are SysML, not UML.
- `references/package.md`: add the distinguishability rule ([§7.4.3.2][u70]), one owner per
  element ([§7.2.3.1][u64]), and «SystemModel» and «ModelLibrary» ([p723][u723], [p724][u724]).
- `references/spec-map.md`: Annex D is the only table in 2.5.1 although §6.4.1 says "tabular
  notations"; UML 2.2 had Annex E with a one-paragraph E.2 for other diagrams.
- `SKILL.md`: a Common mistakes row: «satisfy» drawn in a plain UML model (use SysML, or
  «Trace»).

[b32]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=32
[b33]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=33
[b34]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=34
[b35]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=35
[b36]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=36
[b37]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=37
[b39]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=39
[b50]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=50
[b51]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=51
[b72]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=72
[b79]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=79
[b81]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=81
[b82]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=82
[b84]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=84
[b85]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=85
[b86]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=86
[b87]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=87
[b89]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=89
[b90]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=90
[b91]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=91
[b92]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=92
[b93]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=93
[b95]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=95
[b96]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=96
[b97]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=97
[b98]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=98
[b99]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=99
[b100]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=100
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
[b191]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=191
[b192]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=192
[b240]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=240
[b262]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=262
[b263]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=263
[b289]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=289
[b334]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=334
[b335]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=335
[b398]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=398
[u58]: https://www.omg.org/spec/UML/2.5.1/PDF#page=58
[u64]: https://www.omg.org/spec/UML/2.5.1/PDF#page=64
[u69]: https://www.omg.org/spec/UML/2.5.1/PDF#page=69
[u70]: https://www.omg.org/spec/UML/2.5.1/PDF#page=70
[u71]: https://www.omg.org/spec/UML/2.5.1/PDF#page=71
[u72]: https://www.omg.org/spec/UML/2.5.1/PDF#page=72
[u77]: https://www.omg.org/spec/UML/2.5.1/PDF#page=77
[u78]: https://www.omg.org/spec/UML/2.5.1/PDF#page=78
[u79]: https://www.omg.org/spec/UML/2.5.1/PDF#page=79
[u80]: https://www.omg.org/spec/UML/2.5.1/PDF#page=80
[u81]: https://www.omg.org/spec/UML/2.5.1/PDF#page=81
[u82]: https://www.omg.org/spec/UML/2.5.1/PDF#page=82
[u83]: https://www.omg.org/spec/UML/2.5.1/PDF#page=83
[u113]: https://www.omg.org/spec/UML/2.5.1/PDF#page=113
[u114]: https://www.omg.org/spec/UML/2.5.1/PDF#page=114
[u289]: https://www.omg.org/spec/UML/2.5.1/PDF#page=289
[u290]: https://www.omg.org/spec/UML/2.5.1/PDF#page=290
[u335]: https://www.omg.org/spec/UML/2.5.1/PDF#page=335
[u350]: https://www.omg.org/spec/UML/2.5.1/PDF#page=350
[u356]: https://www.omg.org/spec/UML/2.5.1/PDF#page=356
[u362]: https://www.omg.org/spec/UML/2.5.1/PDF#page=362
[u363]: https://www.omg.org/spec/UML/2.5.1/PDF#page=363
[u369]: https://www.omg.org/spec/UML/2.5.1/PDF#page=369
[u373]: https://www.omg.org/spec/UML/2.5.1/PDF#page=373
[u386]: https://www.omg.org/spec/UML/2.5.1/PDF#page=386
[u397]: https://www.omg.org/spec/UML/2.5.1/PDF#page=397
[u401]: https://www.omg.org/spec/UML/2.5.1/PDF#page=401
[u402]: https://www.omg.org/spec/UML/2.5.1/PDF#page=402
[u721]: https://www.omg.org/spec/UML/2.5.1/PDF#page=721
[u722]: https://www.omg.org/spec/UML/2.5.1/PDF#page=722
[u723]: https://www.omg.org/spec/UML/2.5.1/PDF#page=723
[u724]: https://www.omg.org/spec/UML/2.5.1/PDF#page=724
[u725]: https://www.omg.org/spec/UML/2.5.1/PDF#page=725
[u730]: https://www.omg.org/spec/UML/2.5.1/PDF#page=730
[u791]: https://www.omg.org/spec/UML/2.5.1/PDF#page=791
[uml22]: https://www.omg.org/spec/UML/2.2/Superstructure/PDF
[s196]: https://www.omg.org/spec/SysML/1.7/PDF#page=196
[s199]: https://www.omg.org/spec/SysML/1.7/PDF#page=199
[s203]: https://www.omg.org/spec/SysML/1.7/PDF#page=203
[s206]: https://www.omg.org/spec/SysML/1.7/PDF#page=206
[s208]: https://www.omg.org/spec/SysML/1.7/PDF#page=208
[s210]: https://www.omg.org/spec/SysML/1.7/PDF#page=210
