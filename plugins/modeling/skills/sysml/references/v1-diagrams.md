# SysML 1.x diagrams

The nine diagram kinds of SysML 1.7, what each answers, and how each relates to UML 2.5.1.
SysML 1.x is a profile of UML: a diagram shows stereotyped UML elements. The taxonomy is in
Annex A, which is informative; §4.5 points there
([PDF page 42](https://www.omg.org/spec/SysML/1.7/PDF#page=42),
[PDF page 225](https://www.omg.org/spec/SysML/1.7/PDF#page=225)).

## In the spec

| § | Title | Page |
|---|---|---|
| 4.5 | SysML Diagrams | [42](https://www.omg.org/spec/SysML/1.7/PDF#page=42) |
| 7.1.1 | Model Elements: View and Viewpoint | [51](https://www.omg.org/spec/SysML/1.7/PDF#page=51) |
| 7.2 | Model Elements: Diagram Elements (package diagram) | [52](https://www.omg.org/spec/SysML/1.7/PDF#page=52) |
| 7.3.2 | Model Elements: Stereotypes (Conform, ElementGroup, Expose, Stakeholder, View, Viewpoint) | [56](https://www.omg.org/spec/SysML/1.7/PDF#page=56) |
| 8.2 | Blocks: Diagram Elements (bdd, ibd) | [63](https://www.omg.org/spec/SysML/1.7/PDF#page=63) |
| 10.2 | Constraint Blocks: Diagram Elements (par) | [144](https://www.omg.org/spec/SysML/1.7/PDF#page=144) |
| 11.2 | Activities: Diagram Elements | [152](https://www.omg.org/spec/SysML/1.7/PDF#page=152) |
| 12.2 | Interactions: Sequence Diagram | [171](https://www.omg.org/spec/SysML/1.7/PDF#page=171) |
| 13.2 | State Machines: Diagram Elements | [177](https://www.omg.org/spec/SysML/1.7/PDF#page=177) |
| 14.2 | Use Cases: Diagram Elements | [183](https://www.omg.org/spec/SysML/1.7/PDF#page=183) |
| 16.2 | Requirements: Diagram Elements | [200](https://www.omg.org/spec/SysML/1.7/PDF#page=200) |
| Annex A | Diagrams (taxonomy, frame, heading, guidelines) | [225](https://www.omg.org/spec/SysML/1.7/PDF#page=225) |
| Annex B | SysML Diagram Interchange | [231](https://www.omg.org/spec/SysML/1.7/PDF#page=231) |

## The nine diagrams

Figure A.1 sorts them into three groups: same as UML 2, modified from UML 2, and new
([PDF page 225](https://www.omg.org/spec/SysML/1.7/PDF#page=225)).

| Diagram | Heading | From UML | Answers | Frame names | Defined in | UML file |
|---|---|---|---|---|---|---|
| Block definition | `bdd` | Modified class diagram | What kinds of thing exist, their features, and how they relate (composition, generalization) | Block, package, constraint block | [8.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=63), [8.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=69) | [class.md](../../uml/references/class.md) |
| Internal block | `ibd` | Modified composite structure diagram | How the parts of one block connect, and what flows between them | Block or constraint block | [8.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=68), [8.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=72) | [composite-structure.md](../../uml/references/composite-structure.md) |
| Parametric | `par` | New | Which equations bind which value properties | Block or constraint block | [10.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=144), [10.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=145) | none |
| Requirement | `req` | New | What the text requirements are and what derives, satisfies, verifies or refines them | Package or requirement | [16.2](https://www.omg.org/spec/SysML/1.7/PDF#page=200), [16.3.1](https://www.omg.org/spec/SysML/1.7/PDF#page=202) | none |
| Activity | `act` | Modified activity diagram | What is done in what order, with what inputs and outputs, including continuous flow | Activity | [11.2](https://www.omg.org/spec/SysML/1.7/PDF#page=152), [11.3.1](https://www.omg.org/spec/SysML/1.7/PDF#page=157) | [activity.md](../../uml/references/activity.md) |
| Sequence | `sd` | Same as UML | Which messages pass between parts over time | Interaction | [12.2](https://www.omg.org/spec/SysML/1.7/PDF#page=171) | [sequence.md](../../uml/references/sequence.md) |
| State machine | `stm` | Same as UML | Which states a block goes through on which events | State machine | [13.2](https://www.omg.org/spec/SysML/1.7/PDF#page=177) | [state-machine.md](../../uml/references/state-machine.md) |
| Use case | `uc` | Same as UML | What the system offers to its actors | Package | [14.2](https://www.omg.org/spec/SysML/1.7/PDF#page=183) | [use-case.md](../../uml/references/use-case.md) |
| Package | `pkg` | Same as UML | How the model is organised, and views and viewpoints (see [Views and viewpoints](#views-and-viewpoints)) | Package or model | [7.2](https://www.omg.org/spec/SysML/1.7/PDF#page=53), [17.2](https://www.omg.org/spec/SysML/1.7/PDF#page=215) | [package.md](../../uml/references/package.md) |

The "frame names" column is the second list in Annex A
([PDF page 227](https://www.omg.org/spec/SysML/1.7/PDF#page=227)). The headings are the
abbreviations Annex A gives ([PDF page 227](https://www.omg.org/spec/SysML/1.7/PDF#page=227),
[PDF page 228](https://www.omg.org/spec/SysML/1.7/PDF#page=228)).

"Same as UML" is not quite literal. Sequence and state machine diagrams add notation for
behaviours as blocks and their parameters on a bdd
([12.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=175),
[13.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=180)). Use cases add nothing
([14.3](https://www.omg.org/spec/SysML/1.7/PDF#page=184)).

## Left out of UML

| UML diagram or notation | Status in SysML 1.7 | § |
|---|---|---|
| Object, deployment, profile diagrams | Not used. Deployment goes on an ibd; profiles on a package diagram | [Annex A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=225) |
| Communication, interaction overview, timing diagrams | Excluded. Timing for "maturity and suitability" concerns | [12.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=175) |
| Protocol state machines | Excluded; behaviour state machines are thought enough | [13.1](https://www.omg.org/spec/SysML/1.7/PDF#page=177) |
| Package merge (`«merge»`) | Not included | [7.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=55) |
| N-ary and qualified associations, arrowheads on both ends, the `x` and the ownership dot, association-like attribute notation, `«primitive»` | Excluded from the bdd | [8.3.1.3](https://www.omg.org/spec/SysML/1.7/PDF#page=74) |

## Views and viewpoints

Clause 7 defines them, and they are drawn on a package diagram. They follow ISO 42010: the
system model is one model, and the views and viewpoints are a second model, of what to show
whom ([7.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=51)).

| Element | Drawn as / keyword | Means | § |
|---|---|---|---|
| Viewpoint | Class with `«viewpoint»` | The conventions for making a view for some stakeholders' concerns. Attributes: `stakeholder`, `purpose` (required), `presentation`, `/method`, `language`, `concernList`, `/concern` | [7.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=60), [page 61](https://www.omg.org/spec/SysML/1.7/PDF#page=61) |
| Stakeholder | Classifier with `«stakeholder»` | A role, group or individual whose concerns a view addresses | [7.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=59) |
| View | Class with `«view»` | A real artifact for stakeholders, made by querying models with the viewpoint's method. It may own other views as ordered properties, so a document is a view of section views | [7.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=59), [page 60](https://www.omg.org/spec/SysML/1.7/PDF#page=60) |
| Conform | `«conform»` on a generalization, view → viewpoint | The view meets the viewpoint. A view conforms to exactly one viewpoint, and its stakeholders come from it | [7.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=56), [7.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=60) |
| Expose | `«expose»` dependency, view → element | Each element the view's query starts from; the method decides what else comes in | [7.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=58) |
| ElementGroup | Comment with `«elementGroup»` | Groups elements by a stated criterion, such as a release or a risk level, without owning them | [7.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=57) |

- A viewpoint says what the view contains, its modelling language, its presentation format
  and the file format of the artifact
  ([7.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=52)).
- The artifact lives outside the model. The view inside the model is its specification
  ([7.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=52)).
- Annex D builds a verification plan as a view of requirement, rationale, trace and test
  views ([D.4.7.5, Figure D.30](https://www.omg.org/spec/SysML/1.7/PDF#page=271)).
- A spec file written as a view, with its viewpoint as a header line: the
  [model-to-docs.md](model-to-docs.md) reference. v2's views are in
  [v2-views.md](v2-views.md).

## The frame and heading

| Rule | § |
|---|---|
| Every SysML diagram has a frame. In UML it is optional | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=226) |
| The frame designates a model element, the default namespace for what is drawn inside. Use qualified names for anything outside it | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=226) |
| Heading, in a name tag top left: `diagramKind [modelElementType] modelElementName [diagramName]`. The kind is bold; the type is in brackets, starting lower case | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=227) |
| A stereotyped element may give the stereotype as its type (`modelLibrary`, `controlOperator`), without guillemets | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=227) |
| The frame border may carry ports, entry/exit points, gates, activity parameters or constraint parameters of the framed element | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=227) |
| An ibd heading must name a block; everything inside belongs to that block | [8.3.1.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=72) |
| A diagram usage (`«ContextDiagram»` and the like) goes above the kind in the header. Define one by stereotyping a SysMLDiagram from Annex B | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=228) |
| A diagram description is a comment on the frame: version, description, references, how complete the modeller asserts it is, user fields, and the view and viewpoint it belongs to | [A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=228) |
| Tables and matrices may be framed with a bold `«table»` or `«matrix»` heading; graphs and trees with `«graph»` or `«tree»`. Their layout is left to tools | [A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229) |

## Rules that trip people up

- The frame is mandatory, and the heading names a model element, not just a title
  ([A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=226)).
- An unlabelled box on a bdd is a block, as if `«block»` were written
  ([8.3.1.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=70)).
- A parametric diagram is a restricted ibd. Every property on it, other than the
  constraints, must be bound to a constraint parameter or contain one that is
  ([10.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=145)).
- A requirement diagram shows only requirements, packages, other classifiers, test cases
  and rationale ([16.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=202)).
  Requirements can still appear on other diagrams through compartments and callouts
  ([16.3.1.4](https://www.omg.org/spec/SysML/1.7/PDF#page=203)).
- Allocation compartments and callouts may appear on some or all diagram kinds
  ([15.2](https://www.omg.org/spec/SysML/1.7/PDF#page=189)).
- The rake symbol means "elaborated on another diagram", not always formal
  decomposition ([A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229)).
- A table or matrix is an alternative view of the same model, not a separate store.
  It must agree with the metamodel ([A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229)).
- Do not draw an object, timing, communication, interaction overview, deployment or
  profile diagram and call it SysML. They are not in the language
  ([A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=225),
  [12.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=175)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Class diagram | Block definition diagram (`bdd`) | Based on the class diagram but restricted and extended ([8.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=69)) |
| Composite structure diagram | Internal block diagram (`ibd`) | Same reason ([8.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=72)) |
| Constraint diagram | Parametric diagram (`par`) | The spec's name; constraint blocks are its elements ([10.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=144)) |
| Context diagram | A diagram usage of a bdd, ibd or uc | Not a tenth diagram kind ([A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=228)) |
| Allocation table, traceability matrix | A `«table»` or `«matrix»` view | Not part of the diagram taxonomy ([A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=225), [A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229)) |
| Title (of a diagram) | Heading | Kind, element type, element name and diagram name ([A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=227)) |

## Tools

| Tool | Page |
|---|---|
| draw.io | the [diagram-types](drawio:diagram-types) skill's `references/sysml.md`: shapes, styles and layout in draw.io |

## Neighbours

- [v1-structure.md](v1-structure.md): what goes on a bdd, ibd and par.
- [v1-requirements.md](v1-requirements.md): what goes on a req.
- [v1-to-v2.md](v1-to-v2.md): SysML v2 has no fixed diagram kinds; it has views.
- The UML files linked above, for the diagrams SysML reuses.

## Known issues in the spec

- Annex A gives two lists of model elements per diagram kind, one for what each kind
  represents and one for what its frame designates. They differ: the first adds an
  activity for bdd, a model library or profile for pkg, a model or model library for
  req, and a block, model or model library for uc. The text does not say which governs
  the frame ([PDF page 226](https://www.omg.org/spec/SysML/1.7/PDF#page=226),
  [PDF page 227](https://www.omg.org/spec/SysML/1.7/PDF#page=227)).
- Annex A.1 repeats part of a sentence ("it was felt that the SysML internal block
  diagram") and says profile definitions can be captured on "a package diagram and the
  parametric diagram". Read the parametric part as a slip
  ([PDF page 225](https://www.omg.org/spec/SysML/1.7/PDF#page=225)).
