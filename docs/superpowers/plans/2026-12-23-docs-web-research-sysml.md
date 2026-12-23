# docs web: what SysML says about requirements, traceability, documentation and views — research

> **History.** Research for the docs-web design, 2026-12-23.

What OMG's SysML specifications say about turning a model into documents: requirements and
their relationships, views and viewpoints, documentation attached to elements, identifiers, and
the structure a "system" document lists. It feeds the design for model-shaped spec folders
(`docs/superpowers/specs/<model>/`) and for skills that link agents to the right guidance.

Sources, all read page by page with the modeling plugin's `scripts/spec.py`:

| Spec | Version | PDF |
|---|---|---|
| OMG Systems Modeling Language (SysML) | 1.7 | <https://www.omg.org/spec/SysML/1.7/PDF> |
| OMG Systems Modeling Language (SysML), Part 1 Language | 2.0 | <https://www.omg.org/spec/SysML/2.0/Language/PDF> |
| Kernel Modeling Language (KerML) | 1.0 | <https://www.omg.org/spec/KerML/1.0/PDF> |
| SysML v1 to SysML v2 Transformation | 2.0 | <https://www.omg.org/spec/SysML/2.0/Transformation/PDF> |

Every citation gives the spec, clause, title and the PDF page as a link. Short labels:
**v1** is SysML 1.7, **v2** is SysML 2.0 Language, **KerML** is KerML 1.0, **T** is the
Transformation.

## Findings

### 1. SysML 1.7 requirements

**The requirement and its two standard properties**

- A requirement is a stereotype of UML Class. The standard one carries a unique identifier and
  the text; anything else, verification status included, is for the user to add
  (v1 §16.1 *Overview*, [p. 199][s1-199]).
- `id : String [1]` is "the unique id"; `text : String [1]` is the text or a reference to it.
  The abstract syntax marks `id` with the `{id}` modifier (v1 §16.3.2.1 *AbstractRequirement*,
  Figure 16.1 and attributes, [p. 203][s1-203], [p. 204][s1-204]).
- AbstractRequirement also has derived, read-only lists: `/derived`, `/derivedFrom`, `/master`,
  `/refinedBy`, `/satisfiedBy`, `/tracedTo`, `/verifiedBy`. They are what a requirements table
  shows as columns, and each comes from a relationship drawn elsewhere
  (v1 §16.3.2.1, [p. 204][s1-204]).
- A requirement owns no operations or attributes, takes part in no associations or
  generalizations, and types nothing. Nested classifiers must be requirements
  (v1 §16.3.2.6 *Requirement*, [p. 208][s1-208]).
- A compound requirement is met only when all its sub-requirements are. Deleting the container
  deletes them (v1 §16.3.2.6, [p. 208][s1-208]).
- An element lives in one namespace, so one requirement cannot be nested in two places. Reuse is
  by `«copy»`: the slave's text is a read-only copy of the master's (v1 §16.1, [p. 199][s1-199];
  §16.3.2.2 *Copy*, [p. 205][s1-205]).

**The relationships, their direction, and what may sit at each end**

Every relationship below is a dependency whose arrow runs from client to supplier.

| Relationship | Client (arrow tail) | Supplier (arrow head) | Means | Where |
|---|---|---|---|---|
| `«deriveReqt»` | the derived requirement | the source requirement | Found by analysis, usually one level down. Both ends must be requirements | v1 §16.3.2.3 *DeriveReqt*, [p. 206][s1-206] |
| `«satisfy»` | any named element (a design element) | a requirement | The element is intended to fulfil the requirement. Only the supplier is constrained | v1 §16.3.2.7 *Satisfy*, [p. 208][s1-208], [p. 209][s1-209] |
| `«verify»` | a test case or any other named element | a requirement | The element can decide whether the system fulfils the requirement | v1 §16.3.2.9 *Verify*, [p. 210][s1-210] |
| `«refine»` | the refining element | the refined element | A model element (a use case, an activity) refines a text requirement, or text refines a model element. Exactly one client and one supplier | v1 §16.1, [p. 200][s1-200]; §16.3.2.5 *Refine*, [p. 207][s1-207] |
| `«trace»` | any element | any element | General purpose, weak semantics. Do not use it alongside the others | v1 §16.1, [p. 200][s1-200]; §16.3.2.8 *Trace*, [p. 209][s1-209] |
| `«copy»` | the slave requirement | the master requirement | Read-only copy of the text, recursively for sub-requirements | v1 §16.3.2.2 *Copy*, [p. 205][s1-205] |

- Copy, derive, satisfy and verify all specialize Trace (v1 §16.3.2.2, §16.3.2.3, §16.3.2.7,
  §16.3.2.9, [p. 205][s1-205]–[p. 210][s1-210]).
- The verifier need not be a test case: a test case "or other named element" stands for any of
  inspection, analysis, demonstration or test (v1 §16.1, [p. 199][s1-199]).
- A test case is a behaviour or operation whose return parameter is a VerdictKind (v1 §16.3.2.4
  *TestCase*, [p. 207][s1-207]). VerdictKind is `pass`, `fail`, `inconclusive` or `error`, and
  `error` means the test system failed, not the system under test (v1 §16.3.3.1.1
  *VerdictKind*, [p. 211][s1-211]).
- A rationale on a satisfy that names a test case is an alternative way to record verification
  (v1 §16.1, [p. 200][s1-200]).
- Each relationship also has a callout form on either end, such as `SatisfiedBy` on the
  requirement and `Satisfies` on the element (v1 §16.2.1 Table 16.2, [p. 201][s1-201],
  [p. 202][s1-202]; §16.3.1.3, [p. 202][s1-202]). This is the graphical twin of a "Satisfied
  by:" line written under a requirement.

**Rationale and problem**

- `«rationale»` is a stereotyped comment that justifies a decision. It attaches to any element,
  relationships included, and "may reference" a trade study or an analysis report
  (v1 §7.3.2.5 *Rationale*, [p. 59][s1-59]). The overview gives the example of a rationale on a
  satisfy that points to the trade study (v1 §7.1 *Overview*, [p. 51][s1-51]).
- `«problem»` is a stereotyped comment for a deficiency, limitation, or a failure of elements to
  satisfy a requirement, found in analysis, design, verification or manufacture
  (v1 §7.3.2.4 *Problem*, [p. 58][s1-58]). Annex D shows one beside derived requirements
  (v1 §D.4.4.2, Figure D.12, [p. 260][s1-260]).

**Tables and matrices**

- The requirements table shows requirements with their properties as columns, a column for "the
  supplier" of derive, verify, refine or trace, a column for what satisfies each, and a column
  for the rationale of any of them (v1 §16.3.1.5 *Requirements Table*, [p. 203][s1-203]).
- Relationships may instead be a sparse matrix, like the allocation table, naming the source and
  target elements, optionally their kinds, and the dependency kind (v1 §16.3.1.5,
  [p. 203][s1-203]; the allocation matrix is v1 §15.4.3 *Tabular Representation*, Figure 15.8,
  [p. 196][s1-196], [p. 197][s1-197]).
- An allocation table has one row per dependency, "from" the client and "to" the supplier, each
  with element type and name (v1 §15.3.1.1 *Tables*, [p. 190][s1-190]).
- Tables and matrices are optional alternative notations, consistent with the metamodel, framed
  `«table»` or `«matrix»`. Their layout is left to tools; requirements traceability, interface
  definitions, allocations and N2 charts are the named uses (v1 Annex A.2 *Guidelines*,
  [p. 229][s1-229]).
- The worked example, Figure D.14, shows two tables: one with columns `#`, `Id`, `Name`, `Text`,
  with hierarchical IDs (`2`, `2.1`, `2.2`); one with `Id`, `Name`, then pairs of
  `R1 Id`/`Derived` and `R2 Id`/`Derived 2`. It states that tables "are not a normative part" of
  SysML (v1 §D.4.4.4 *Table - Requirements Table*, [p. 260][s1-260], [p. 261][s1-261]).

### 2. SysML 2.0 requirements

- A requirement definition is a kind of constraint definition. Its required constraints may be
  text ("shall" statements) or expressions, and its assumed constraints, if any, must all hold
  before the required ones apply (v2 §7.21.1 *Requirements Overview*, [p. 161][s2-161]).
- The informal text is the requirement's documentation comments, and its short name, if it has
  one, "is also considered to be its requirement ID" (v2 §7.21.2 *Requirement Definition and
  Usage*, [p. 165][s2-165]).
- Every requirement has a subject, its first parameter, always `in`. With none declared it is
  `Anything`. A requirement can only be satisfied by something that conforms to its subject's
  definition (v2 §7.21.1, [p. 161][s2-161], [p. 162][s2-162]; §7.21.2, [p. 166][s2-166]).
- Actors are external roles needed for satisfaction; stakeholders are part-usage parameters for
  those with concerns. A `concern def` is a kind of requirement, and `frame` makes a concern a
  sub-requirement that must be addressed (v2 §7.21.1, [p. 162][s2-162]; §7.21.3 *Concern
  Definitions and Usages*, [p. 167][s2-167], [p. 168][s2-168]).
- Nested requirement usages are sub-requirements and share the container's subject unless they
  declare one (v2 §7.21.2, [p. 167][s2-167]).
- `satisfy R by x;` is an assertion, not a trace line: it asserts R evaluates true with x bound
  to the subject. `not satisfy` asserts the opposite. Inside a part with no `by`, the part is
  the satisfier (v2 §7.21.1, [p. 162][s2-162]; §7.21.4 *Satisfy Requirement Usages*,
  [p. 168][s2-168]; Table 20, [p. 164][s2-164]).
- A verification case returns a verdict of pass, fail, inconclusive or error. Its objective
  holds `verify R;`, and the verified requirement's subject is bound to the case's subject
  (v2 §7.24.1 *Verification Cases Overview*, [p. 173][s2-173]; §7.24.2 *Verification Case
  Definitions and Usages*, [p. 176][s2-176]). The steps are collect data, analyse, evaluate; the
  resources may be actor parameters ([p. 174][s2-174]).
- The method is metadata, `VerificationMethod`, with `inspect`, `analyze`, `demo` or `test`
  (v2 §7.24.2, [p. 176][s2-176]). It lives in the `VerificationCases` library, and its `kind`
  takes one or more methods (v2 §9.2.17.2.6 *VerificationMethod*, [p. 537][s2-537]).
- Derivation is a library connection, `Derivation`, with one original and one or more derived
  requirements: whatever satisfies the original should satisfy each derived one
  (v2 §9.6.2.2.1 *Derivation*, [p. 578][s2-578]; written with `#original` and `#derive` ends in
  Annex A.8, [p. 684][s2-684]).
- Refinement is a dependency marked by the `Refinement` metadata: the source is the more
  precise representation (v2 §9.3.2.2.3 *Refinement*, [p. 554][s2-554]). v1 copy has no v2
  equivalent (T §7.8.8.2, Table 33, [p. 627][t-627]); v1 trace becomes a plain dependency with
  metadata (T §7.8.8.3.41 *Trace_Mapping*, [p. 654][t-654]).

"Requirement X is satisfied by part Y and verified by test Z", in v2 text, with the pieces cited
above. It is assembled from the spec's own examples and was not run through a parser:

```sysml
part def Runner;
part runner : Runner;

requirement <'TURN-16'> handOffAlways {
    doc /* The last step writes the turn's result to the hand-off, whatever the outcome. */
    subject r : Runner;
}

satisfy handOffAlways by runner;

verification def HandOffTest {
    subject r : Runner;
    objective { verify handOffAlways; }
    metadata VerificationCases::VerificationMethod {
        kind = VerificationCases::VerificationMethodKind::test;
    }
}
```

The ID is the short name `<'TURN-16'>` and the text is the `doc` (v2 §7.21.2,
[p. 165][s2-165]); `satisfy … by` names the part (v2 §7.21.4, [p. 168][s2-168]); `verify` sits in
the objective, and the method is metadata (v2 §7.24.2, [p. 176][s2-176]).

### 3. Views and viewpoints

**v1: a view is the artifact, a viewpoint is the rules for making it**

- SysML's view and viewpoint follow ISO 42010. The system model is one thing; the
  "viewpoint and view model" is a second, description model of what to show stakeholders
  (v1 §7.1.1 *View and Viewpoint*, [p. 51][s1-51]).
- A viewpoint states four things: what the view contains, the modelling language it uses, the
  presentation format, and the file format of the artifact (v1 §7.1.1, [p. 52][s1-52]).
- A viewpoint's attributes: `stakeholder`, `purpose` (required), `presentation`, `/method`,
  `language`, `concernList` and `/concern` (v1 §7.3.2.8 *Viewpoint*, [p. 60][s1-60],
  [p. 61][s1-61]). A stakeholder is a role, group or individual with concerns
  (v1 §7.3.2.6 *Stakeholder*, [p. 59][s1-59]).
- A view represents a real artifact for stakeholders, built by querying models with the
  viewpoint's method. It conforms to exactly one viewpoint, and its stakeholders are derived
  from it (v1 §7.3.2.7 *View*, [p. 59][s1-59], [p. 60][s1-60]; §7.3.2.1 *Conform*,
  [p. 56][s1-56]).
- Views can hold other views as ordered properties, so a document is a view made of section
  views (v1 §7.3.2.7, [p. 59][s1-59]); Annex D composes a verification plan from requirement,
  rationale, trace and test views (v1 §D.4.7.5 *View Hierarchy*, Figure D.30, [p. 271][s1-271]).
- `«expose»` runs from a view to each element that starts the query; the method decides what is
  pulled in from there (v1 §7.3.2.3 *Expose*, [p. 58][s1-58]; Figure D.29, [p. 270][s1-270]).
- The artifact lives outside the model; the view inside the model is its specification
  (v1 §7.1.1, [p. 52][s1-52]).
- Annex D's viewpoints read like a spec file's header: stakeholder Customer; purpose "Describe
  the system requirements"; presentation a requirements table; method a query; language SysML.
  Its stakeholder's concerns are two questions (v1 §D.4.7.3, Figure D.28, [p. 270][s1-270];
  Figure D.27, [p. 269][s1-269]).
- Each diagram's description may record version, description, references, how complete the
  modeller asserts it is, and the view and viewpoint it belongs to (v1 Annex A.1, [p. 228][s1-228]).
  Its heading names the kind and the model element it shows ([p. 226][s1-226],
  [p. 227][s1-227]).
- An `«elementGroup»` comment groups elements by a modeller-stated criterion, such as a release
  or a risk level, without owning them (v1 §7.3.2.2 *ElementGroup*, [p. 57][s1-57]).

**v2: a viewpoint is a requirement, a view satisfies it**

- A viewpoint definition is a requirement definition that frames stakeholder concerns; its
  subject is a view. A view definition is a part definition that says how to make a view
  artifact (v2 §7.26.1 *Views and Viewpoints Overview*, [p. 181][s2-181]; §7.26.3,
  [p. 185][s2-185]).
- A view usage `expose`s part of the model, `filter`s it, then `render`s it, in that order.
  Expose is an import that ignores visibility (v2 §7.26.2 *View Definitions and Usages*,
  [p. 184][s2-184]).
- A viewpoint nested in a view is asserted satisfied by it; elsewhere use `satisfy`
  (v2 §7.26.3, [p. 185][s2-185], [p. 186][s2-186]).
- Nested view usages can render as a document: each nested view is a section and their order is
  the section order (v2 §7.26.1, [p. 181][s2-181]). The library's `View` has `subviews` and a
  `viewpointConformance` assertion (v2 §9.2.19.2.10 *View*, [p. 543][s2-543]).
- A view and its rendering "can preserve a correspondence" between model elements and the
  graphical or textual elements of the artifact (v2 §7.26.1, [p. 181][s2-181]). That is what a
  diagram cell carrying the IDs it draws provides.
- Renderings in the library: `asTreeDiagram`, `asInterconnectionDiagram`, `asTextualNotation`
  and `asElementTable`. A table has one row per exposed element and one column per
  `columnView`, in order (v2 §9.2.19.2 *Elements*, [p. 539][s2-539], [p. 540][s2-540]). The
  grid view family covers tabular views and relationship matrices (v2 §9.2.20.2.5 *GridView*,
  [p. 548][s2-548], [p. 549][s2-549]).
- A diagram, and every compartment of a box, is a view usage (v2 §7.26.5 *Compartments and
  Diagrams as View Usages*, [p. 186][s2-186]).
- v1 view, conform and expose have no mapping to v2 yet; a v1 viewpoint becomes a view
  definition that owns a viewpoint usage (the skill's [v1-to-v2.md][skill-v1v2], citing T
  Table 29 and §7.8.6.3.33).

**Mapped onto one spec file per model**

| SysML | Our spec folder |
|---|---|
| System model | The whole `specs/<model>/` folder: every requirement, rule, term and part, each with an ID |
| Package (namespace) | One file: it owns the elements whose IDs carry its prefix |
| View | The same file read as a document. Its sections are nested views, in order |
| Viewpoint: stakeholders, concerns, purpose | A header block at the top of the file |
| Viewpoint: language | The file's modelling language: SBVR, BPMN, UML state machine, SysML |
| Viewpoint: presentation | The file's layout: "one bold ID per paragraph", "one row per term" |
| Viewpoint: method | The folder's rules and the link checker |
| Expose | Links to IDs owned by other files |
| Composite view | The folder's README, which lists the files in reading order |
| Rendering | A diagram page; a cell's `spec` property is the correspondence |

One difference matters. In SysML the model is stored once and views are generated, so a view
never drifts. In a Markdown folder the file is both the package and the view. Drift stays out
only while each fact has one owning file and every other mention is a link.

### 4. Documentation in the model

- **KerML** defines Documentation as a Comment owned by the element it documents; a plain
  comment is `about` one or more elements, or else about its owning namespace
  (KerML §7.2.4.2 *Comments and Documentation*, [p. 45][k-45]; §8.3.2.3.5 *Documentation*,
  [p. 146][k-146]). Annotation relates one annotating element to one annotated element, and an
  element may carry many (KerML §7.2.4.1 *Annotations Overview*, [p. 44][k-44]).
- Every element has an ordered `documentation` list (KerML §8.3.2.1.2 *Element*,
  [p. 136][k-136]). A comment has a `locale`, and its body may hold markup stored as plain text
  (v2 §7.4.2 *Comments and Documentation*, [p. 54][s2-54]).
- **v2** writes `doc /* … */` inside the element; it can be shown as a `doc` compartment
  (v2 §7.4.2, Table 2, [p. 53][s2-53], [p. 54][s2-54]). `rep language "…"` holds the same
  element written in another language, such as OCL or Python (v2 §7.4.3 *Textual
  Representation*, [p. 54][s2-54]).
- v2's metadata library has `Rationale` (required `text`, optional `explanation` pointing at,
  for example, a trade study) and `Issue` (`text`) (v2 §9.3.2.2.1–2 *Issue*, *Rationale*,
  [p. 553][s2-553]).
- **v1** comments attach to any element; rationale and problem are stereotyped comments
  (v1 §7.1, [p. 51][s1-51]; §7.3.2.4–5, [p. 58][s1-58], [p. 59][s1-59]). Rationale may
  "reference more detailed documentation", which is how a spec points at a plan without copying
  it (v1 §7.3.2.5, [p. 59][s1-59]).

What this means for Markdown: the text of a requirement sits directly under its bold ID, in the
file that owns it, as `doc` sits inside its element. Rationale and problems are short notes on
the requirement that link elsewhere. Neither is a separate document.

### 5. Identifiers

- **v1**: `id` is required and "unique"; the spec says nothing about stability or format. Its
  examples take IDs from the source document, hierarchical and mixed-case, such as `S5.4.1`,
  `S5.4.1a`, `S5.4.1B` (v1 §16.3.2.1, [p. 204][s1-204]; §16.4.2, Figure 16.4, [p. 212][s1-212]).
- **KerML and v2** separate two identifiers:
  - `elementId` is globally unique, set by tools, and "must not change" while the element
    exists. The notation cannot write it (KerML §8.3.2.1.2 *Element*, [p. 136][k-136];
    §7.2.2.2 *Elements*, [p. 42][k-42]; v2 §7.2.2 *Elements*, [p. 49][s2-49]).
  - A short name, `<'1.2.4'>`, is the abbreviated name for referring to an element. It "may act
    as a modeler-specified identifier", and keeping it unique is then the modeller's job
    (KerML §8.3.2.1.2, [p. 136][k-136]; v2 §7.2.2, [p. 49][s2-49]).
- Within one namespace, no two members of conforming kinds may share a name or short name
  (KerML §8.3.2.4.3 *Membership*, `isDistinguishableFrom`, [p. 152][k-152]; §8.3.2.4.5
  *Namespace*, `validateNamespaceDistinguishibility`, [p. 157][k-157]).
- A requirement's short name is its requirement ID (v2 §7.21.2, [p. 165][s2-165]).

So `**TURN-16.**` is a short name, and the rule "an ID never changes and is never reused" gives it
the stability SysML only promises for `elementId`. Uniqueness across a folder comes from the
prefix, since each prefix belongs to one file.

### 6. Blocks, ports and flows (v1); parts, ports and flows (v2)

- **v1**: blocks are modular units; a block's properties are its values, parts and references,
  and ports are properties that fix how it may interact (v1 §8.1 *Overview*, [p. 63][s1-63];
  §9.1.1 *Ports*, [p. 107][s1-107]).
- Proxy ports are typed by interface blocks and expose features of the owner or its parts; full
  ports have features of their own (v1 §9.1.3, [p. 107][s1-107]).
- Flow properties say what **can** flow and in which direction, `in`, `out` or `inout`; item
  flows say what **does** flow on one connector in one context (v1 §9.1.2, §9.1.4,
  [p. 107][s1-107], [p. 108][s1-108]; §9.3.2.7 *FlowDirectionKind*, [p. 121][s1-121]).
- An item flow is labelled with the conveyed classifier, or `itemProperty : Type`. It needs a
  connector or association between source and target, and must match the flow properties at
  each end in type and direction (v1 §9.3.2.12 *ItemFlow*, [p. 125][s1-125], [p. 126][s1-126]).
- Flow ports and flow specifications are deprecated; flow properties are not
  (v1 §9.1.5, [p. 108][s1-108]).
- **v2**: a system is a composite part; parts have attributes, ports, perform actions, and items
  flow over the connections between them (v2 §7.11.1 *Parts Overview*, [p. 90][s2-90]).
- A port's features may be directed `in`, `out` or `inout`; flows go from `out` features to
  matching `in` features of connected ports. Every port definition has a conjugate
  (v2 §7.12.1 *Ports Overview*, [p. 93][s2-93]).
- An interface is a connection whose ends are all ports (v2 §7.14.1 *Interfaces Overview*,
  [p. 106][s2-106]).
- Three kinds of flow: a **message** names source, target and payload but not how it is taken
  or delivered; a **streaming flow** also names the output and input features; a
  **succession flow** adds that the source ends before the transfer and the target starts after
  (v2 §7.16.1 *Flows and Messages Overview*, [p. 112][s2-112], [p. 113][s2-113]). Messages suit
  abstract logical interaction, later realized by flows.

A system document therefore lists parts, then each part's ports with directed features, then the
flows between ports, each with what it carries and its kind.

## Markdown shapes

The IDs in the examples are illustrative.

### Requirements table

`requirements.md` is a view: one row per requirement, defined elsewhere. It owns no IDs.

| ID | Requirement | Satisfied by | Verified by | Derived from | Status |
|---|---|---|---|---|---|
| [TURN-16](turn.md#turn-16) | Hand-off always written | [SYS-4 agent-output](system.md#sys-4) | `tests/test_handoff.py::test_failed_turn` (test) | [RULE-47](rules.md#rule-47) | built |
| [TURN-30](turn.md#turn-30) | Hand-in pulled from the store | [SYS-6 job-started hook](system.md#sys-6) | — | [RULE-57](rules.md#rule-57) | *(proposed)* |

| Column | Based on |
|---|---|
| ID | v1 `id` (§16.3.2.1, [p. 204][s1-204]); v2 short name (§7.21.2, [p. 165][s2-165]) |
| Requirement | The name and a link to the owning file, not the text. v1 tables show the text (Figure D.14, [p. 261][s1-261]) because a tool generates them from one model; copied by hand, the text becomes an unenforced `«copy»` (§16.3.2.2, [p. 205][s1-205]) |
| Satisfied by | v1 `/satisfiedBy`, client any named element (§16.3.2.7, [p. 208][s1-208]); v2 `satisfy … by`, the satisfier conforming to the subject (§7.21.1, [p. 161][s2-161]; §7.21.4, [p. 168][s2-168]). Prefer a system part's ID, which links on to the code |
| Verified by | v1 `/verifiedBy`, client a test case or other element (§16.3.2.9, [p. 210][s1-210]); v2 `verify` in an objective, method one of inspect, analyze, demo, test (§7.24.2, [p. 176][s2-176]). Name the test and, in brackets, the method |
| Derived from | v1 `/derivedFrom` (§16.3.2.1, [p. 204][s1-204]; §16.3.2.3, [p. 206][s1-206]); v2 `Derivation` (§9.6.2.2.1, [p. 578][s2-578]). A system requirement derived from a business rule is the spec's own example (§16.3.2.3) |
| Status | v2 `StatusInfo.status : StatusKind` (§9.3.2.2.4–5, [p. 554][s2-554], [p. 555][s2-555]): built is `done`, *(proposed)* is `open`, unsettled is `tbd` or `tbr`. v1 leaves status to the user (§16.1, [p. 199][s1-199]) |

Two optional columns: **Rationale**, a link to the plan's section (v1 §16.3.1.5,
[p. 203][s1-203]; §7.3.2.5, [p. 59][s1-59]), and **Refined by**, a diagram page or use case
(v1 §16.3.2.5, [p. 207][s1-207]). Built means satisfied and verified with a `pass`, a
verdict that lives in the build ledger, not here (v1 §16.3.3.1.1, [p. 211][s1-211]).

### Trace matrix

Rows are requirements, columns are the elements they relate to, and a cell names the kind. The
direction is fixed by the kind, so the cell needs no arrow.

| | SYS-4 agent-output | SYS-6 job-started hook | `test_handoff.py` | RULE-47 |
|---|---|---|---|---|
| TURN-16 | satisfy | | verify | derive |
| TURN-17 | | satisfy | | |

Based on v1 §16.3.1.5's sparse matrix of source, target and dependency kind ([p. 203][s1-203]),
the allocation matrix (v1 §15.4.3, [p. 196][s1-196]) and v2's relationship matrix view
(§9.2.20.2.5, [p. 549][s2-549]). Generate it from the table: two hand-kept copies of the same
links will disagree.

### System document

`system.md` owns the parts, ports and flows. Three tables, in this order.

**Parts**

| ID | Part | Kind | Part of | Its README |
|---|---|---|---|---|
| SYS-1 | n8n | system | agent flow | link |
| SYS-4 | agent-output | action | runner | link |

Part and composition: v1 part property of a block (§8.1, [p. 63][s1-63]); v2 part usage,
nested in a composite part (§7.11.1, [p. 90][s2-90]). *Kind* is the definition the part is a
usage of. What a part satisfies belongs in the requirements table, not here.

**Ports**

| ID | Part | Port | Type | Feature | Direction |
|---|---|---|---|---|---|
| SYS-10 | runner | hand-off file | hand-off interface | hand-off object | out |
| SYS-11 | broker | `agent.finished` queue | envelope interface | envelope | in |

Port and type: v1 proxy port typed by an interface block (§9.1.3, [p. 107][s1-107]); v2 port
typed by a port definition (§7.12.1, [p. 93][s2-93]). *Feature* and *Direction*: v1 flow
property with `in`, `out`, `inout` (§9.3.2.7, [p. 121][s1-121]); v2 directed feature
([p. 93][s2-93]). This is what **can** flow.

**Flows**

| ID | From | To | Carries | Kind | Over |
|---|---|---|---|---|---|
| SYS-20 | runner.hand-off file | broker.`agent.finished` queue | `agent.finished` envelope | message | job-completed hook |

*From* and *To* are port features; *Carries* is the conveyed item, what **does** flow (v1
§9.1.4, [p. 108][s1-108]; §9.3.2.12, [p. 125][s1-125]). *Kind* is message, streaming flow or
succession flow (v2 §7.16.1, [p. 113][s2-113]). *Over* is the connector or interface it needs
(v1 §9.3.2.12 constraint 1, [p. 125][s1-125]; v2 §7.14.1, [p. 106][s2-106]).

Two optional tables: an **allocation** table, a process task "from" to the part "to" that
performs it (v1 §15.3.1.1, [p. 190][s1-190]), and an **N2 chart** of parts against parts
(v1 Annex A.2, [p. 229][s1-229]).

### A spec file as a view

Each file opens with its viewpoint, the attributes of v1 §7.3.2.8 ([p. 60][s1-60]) and the
framed concerns of v2 §7.26.3 ([p. 185][s2-185]):

```markdown
# A turn

> **Viewpoint.** For the maintainer and the agents that change `agent.yml`, who ask: what does
> one dispatch do, and what must never happen in it? Language: BPMN 2.0.2 collaboration. Each
> requirement is one paragraph, its ID in bold, then "Drawn:" and the element. Subject:
> agent.yml on the runner. Uses: terms from [the vocabulary](vocabulary.md), rules from
> [rules.md](rules.md), parts from [system.md](system.md). Complete for one turn; the decider's
> moves are in [process.md](process.md).
```

| Header part | Based on |
|---|---|
| For … who ask … | Stakeholders and concerns (v1 §7.3.2.6, [p. 59][s1-59]; §7.3.2.8, [p. 60][s1-60]; v2 `frame concern`, §7.26.3, [p. 185][s2-185]) |
| Language | Viewpoint `language` (v1 §7.3.2.8, [p. 60][s1-60]) |
| Each requirement is … | Viewpoint `presentation` ([p. 60][s1-60]) |
| Subject | v2 requirement subject (§7.21.1, [p. 161][s2-161]): what every requirement in the file constrains |
| Uses | Expose (v1 §7.3.2.3, [p. 58][s1-58]; v2 §7.26.2, [p. 184][s2-184]) |
| Complete for … | The diagram description's completeness field (v1 Annex A.1, [p. 228][s1-228]) |

Purpose is the README's *Covers* column; the method is the folder's rules and the link checker
(v1 `/method`, [p. 60][s1-60]). A view conforms to exactly one viewpoint (v1 §7.3.2.7,
[p. 60][s1-60]): one header per file, never a second audience mixed in.

## Source of truth

SysML gives three tools for a "where each kind of fact lives" table:

1. **Ownership.** An element has at most one owner, and deleting the owner deletes it
   (KerML §7.2.2.1, [p. 42][k-42]). An element lives in one namespace; reuse is a copy with a
   master (v1 §16.1, [p. 199][s1-199]), and v2 dropped copy entirely (T Table 33,
   [p. 627][t-627]). So each kind of fact has one home.
2. **Views expose, they do not own.** A view pulls in elements by `expose`, an import (v1
   §7.3.2.3, [p. 58][s1-58]; v2 §7.26.2, [p. 184][s2-184]). Everything other than the home is a
   view of the fact: it links to the ID.
3. **Typed relationships across homes.** Satisfy, verify, derive, refine, rationale and
   problem say how a fact in one home bears on a fact in another. Trace is the weak fallback,
   kept apart from the rest (v1 §16.1, [p. 200][s1-200]).

The pattern, for any repository's `specs/<model>/README.md`:

| Fact | Lives in (owner) | SysML role | Others do | Never in |
|---|---|---|---|---|
| What the system must do, and what must never be | `specs/<model>/<file>.md`, under its ID | Requirement; package | Link to the ID | A README, a wiki page, a code comment |
| What a word means | `specs/<model>/vocabulary.md`, once | The definitions every other file uses | Use the term, link its first use | Any other file |
| The parts, ports and flows | `specs/<model>/system.md` | Parts, ports, flows | Name the part's ID | A README |
| Which requirement each element meets, and its status | `specs/<model>/requirements.md` | Requirements table, trace matrix: a view | — | Owns nothing; it only links |
| A drawing | The diagram; a cell's `spec` property names the IDs it draws | Rendering; model-to-artifact correspondence (v2 §7.26.1, [p. 181][s2-181]) | Name the page and label in "Drawn:" | A second diagram of the same view |
| How to start, install, deploy | That folder's README | A view for a newcomer, outside the model (v1 §7.1.1, [p. 52][s1-52]) | Link to it | The spec |
| How to use or operate it | The wiki | A view for an operator | Link the spec's IDs | The spec |
| Why it is so; what is next | The plan | Rationale, by reference (v1 §7.3.2.5, [p. 59][s1-59]; v2 `Rationale.explanation`, [p. 553][s2-553]) | A requirement may carry "Rationale: link" | The spec's prose |
| Whether a check passed, and when | The build ledger | The verdict of a verification case (v1 §16.3.3.1.1, [p. 211][s1-211]; test-run attributes in Figure D.29, [p. 270][s1-270]; v2 §7.24.1, [p. 173][s2-173]) | The requirements table names the check, not its result | The spec |
| Where the code differs from the spec | A "Mismatch" note under the requirement | Problem (v1 §7.3.2.4, [p. 58][s1-58]); Issue (v2 §9.3.2.2.1, [p. 553][s2-553]) | The plan schedules the fix | A code comment alone |
| Why one line of code is so | A comment beside it, citing the ID | A satisfying element's trace to its requirement (v1 §16.3.2.7, [p. 208][s1-208]) | — | The spec |

To check it, a script needs three rules, one per tool: every ID is defined in exactly one file
(ownership); every link to an ID resolves (expose); every requirement not marked *(proposed)*
has a satisfier and a verifier (satisfy and verify). The third is the requirements-table rule
of v1 §16.3.1.5 ([p. 203][s1-203]) made into a test.

## The example, judged

The example is `kubed-io/github`'s `docs/superpowers/specs/agent-flow/`. When this was written
it held `README.md`, `vocabulary.md`, `rules.md`, `process.md` and `turn.md`; `system.md`,
`requirements.md` and `states.md` were linked but not yet there.

**What it does well**

- **One file per model, in the language that fits.** That is v1's viewpoint `language`
  ([p. 60][s1-60]), and the README's *Language* and *Covers* columns are its language and
  purpose.
- **A text and an ID together, written once.** Each bold ID is followed by its text in the owning
  file, as `doc` sits in its element (v2 §7.21.2, [p. 165][s2-165]).
- **The source-of-truth table.** It gives each kind of fact one home and says where it never
  goes. That is ownership and exposure as above.
- **Diagram cells carry the IDs they draw.** That is v2's model-to-artifact correspondence
  (§7.26.1, [p. 181][s2-181]), and "Drawn:" is v1's callout read the other way
  ([p. 202][s1-202]).
- **`requirements.md` owns no IDs.** It is a trace view, like Annex D's "Requirements VnV Trace"
  view (v1 Figure D.29, [p. 270][s1-270]).
- **Terms defined once and linked.** The vocabulary does what a definition does for its usages,
  and avoids the unenforced copies v1 warns about.
- **"Enforced by" in `rules.md`** names what satisfies a rule: v1's satisfy, whose client can be
  any named element ([p. 209][s1-209]).

**What it misses**

- **No viewpoint per file.** No file says whom it is for or what questions it answers (v1
  §7.3.2.6, §7.3.2.8, [p. 59][s1-59], [p. 60][s1-60]). Add the header shown above.
- **No verifier.** Nothing yet names the test, inspection or acceptance run that verifies a
  requirement (v1 §16.3.2.9, [p. 210][s1-210]; v2 §7.24.2, [p. 176][s2-176]). The rule
  "loses the mark when it is built and verified" has nothing to point at.
- **Untyped citations.** `TURN-1 … (RULE-42 One Task per Dispatch)` relates a requirement to a
  rule without saying how: derive, refine or trace. v1 says trace should not be mixed with the
  others ([p. 200][s1-200]). Write "Derived from: RULE-42" when the requirement follows from the
  rule.
- **"Enforced by" mixes kinds.** Some entries are code, which satisfies; some are diagram pages
  and annotations, which are views and satisfy nothing. Keep code in "Enforced by" and the page
  in "Drawn:".
- **No subject.** Each file's preface implies what its requirements constrain, but none says so.
  v2 requires one (§7.21.1, [p. 161][s2-161]), and it is what "Satisfied by" is checked against.
- **No rationale link.** The folder rightly keeps history out, but SysML attaches rationale to
  the requirement by reference (v1 §7.3.2.5, [p. 59][s1-59]). An optional "Rationale: plan
  link" keeps the prose in the plan and makes it findable from the requirement.
- **Links that led nowhere when read.** The README names `docs/check-links.py` and
  `../../plans/`; neither was in the repository yet. Either may be landing.

**What it invents that isn't SysML, and whether to keep it**

| Invention | Closest SysML | Keep? | Why |
|---|---|---|---|
| A prefix per file (`PROC`, `TURN`, `RULE`, `STATE`, `SYS`) | Short names, unique by the modeller's care (KerML [p. 136][k-136]) | Keep | Uniqueness across the folder without a tool, and the prefix tells a reader which file owns the ID |
| A number is never reused; a removed one leaves a gap | `elementId` must not change (KerML [p. 136][k-136]); nothing for short names | Keep | Code, cells and old plans cite IDs. A reused number would silently re-point them |
| *(proposed)* marker | v2 `StatusInfo`, `StatusKind` (`open`, `done`, `tbd`, …; [p. 554][s2-554], [p. 555][s2-555]) | Keep | Say in the README that it is `open`, and that built is `done` |
| "Mismatch" notes | v1 `«problem»` ([p. 58][s1-58]); v2 `Issue` ([p. 553][s2-553]) | Keep the word | "Mismatch" is narrower and clearer: code differs from the requirement. Name the SysML concept once in the README |
| An "Unsettled" section | v2 `Issue`, with status `tbd` or `tbr` | Keep | Open questions stay beside the model they are about |
| "Statements only": no dates, issue numbers or "used to" | None. v2 `StatusInfo` even has `originator` and `owner` | Keep | History lives in plans; the spec states what is true now. The rationale link is the bridge |
| "Drawn:" under each requirement | v1 callouts ([p. 202][s1-202]); v2 correspondence ([p. 181][s2-181]) | Keep, and check it | It repeats what the cell's property says, so the checker must compare both directions |
| SBVR files (vocabulary, rules) beside SysML ones | v1 viewpoint `language` may be any language ([p. 60][s1-60]) | Keep | SysML itself expects views in more than one language; SBVR says business rules better than requirements do (see the sbvr skill) |

## The skill, judged

Additions and corrections for `plugins/modeling/skills/sysml/`, each naming the file.

**Corrections**

- [`references/v1-requirements.md`][skill-v1req], *Tables and matrices*: the first bullet repeats
  §16.3.1.5's "a column for the supplier" of derive, verify, refine or trace. For verify the
  requirement is the supplier, so the column has to show the **client**, the verifier
  ([p. 203][s1-203], [p. 210][s1-210]). Say "the other end", and list the spec's wording as a
  known issue.
- [`references/v1-requirements.md`][skill-v1req], *Relationships*: the trace row says "Any
  element → requirement, or the reverse". Table 16.2 draws trace between two requirements, and
  §16.3.2.8 constrains only that it is binary ([p. 202][s1-202], [p. 209][s1-209]). Say "any
  element to any element; binary".
- [`references/v1-requirements.md`][skill-v1req], *Known issues*: add that `getTracedTo()`'s OCL
  selects traces whose **client** is the requirement and returns suppliers, while `/tracedTo`'s
  description says the opposite ([p. 204][s1-204], [p. 205][s1-205]). The existing note covers
  only `getTracedFrom()`.
- [`references/v1-requirements.md`][skill-v1req], *Known issues*: DeriveReqt's constraint
  `1_supplier_is_requirement` checks the client and `2_client_is_requirement` checks the
  supplier. Together they still require both ends to be requirements ([p. 206][s1-206]).

**Additions**

- [`references/v1-requirements.md`][skill-v1req]: §16.1's note that a rationale on a satisfy
  naming a test case can stand in for verify ([p. 200][s1-200]); §16.3.1.1, a requirement
  diagram shows only requirements, packages, other classifiers, test cases and rationale
  ([p. 202][s1-202]); Figure D.14's two example tables, with the warning that tables are not
  normative ([p. 261][s1-261]); Figure D.29's user-defined test-run attributes (`testDate`,
  `verdict`, `testAuthorityName`), which back the "verification status is a user stereotype"
  row ([p. 270][s1-270]); and that the spec's examples use source-document IDs such as
  `S5.4.1a` ([p. 212][s1-212]).
- [`references/v1-diagrams.md`][skill-v1diag] (or a new `v1-model-elements.md`): v1 views and
  viewpoints are only mentioned under the package diagram. Add clause 7: viewpoint attributes
  (`stakeholder`, `purpose`, `presentation`, `/method`, `language`, `concernList`), conform as a
  generalization with one viewpoint per view, expose, stakeholder, ordered sub-views, and
  ElementGroup ([p. 51][s1-51]–[p. 61][s1-61]). Add the diagram description's fields (version,
  references, completeness, view, viewpoint) from Annex A.1 ([p. 228][s1-228]).
- [`references/v2-requirements-and-cases.md`][skill-v2req]: the Metadata Domain Library,
  §9.3.2 *Modeling Metadata*: `Issue`, `Rationale` (`text`, `explanation`), `Refinement` and
  `StatusInfo` (`originator`, `owner`, `risk`, `status`) with `StatusKind` (`open`, `tbd`, `tbr`,
  `tbc`, `done`, `closed`), and §9.3.3 *Risk Metadata* ([p. 553][s2-553]–[p. 556][s2-556]).
  None of it is in the skill today. Also add that a requirement can only be satisfied by
  something conforming to its subject's definition ([p. 161][s2-161]), and that
  `VerificationMethod` is an attribute definition in the `VerificationCases` library whose
  `kind` is `[1..*]`, so one case can name several methods ([p. 537][s2-537]).
- [`references/v2-language.md`][skill-v2lang], *Short name* row: add that `elementId` is
  tool-set, global and unchangeable, and not writable in the notation, while a short name's
  uniqueness is the modeller's responsibility; and that names and short names must be
  distinguishable within a namespace (KerML [p. 136][k-136], [p. 152][k-152], [p. 157][k-157]).
- [`references/v2-views.md`][skill-v2views]: a composite view renders as a document, nested
  views as ordered sections, and a rendering can keep a correspondence between model and
  artifact elements ([p. 181][s2-181]); `asElementTable`'s `columnView` feature, one column per
  view in order ([p. 539][s2-539]); the library `View`'s `subviews`, `viewpointSatisfactions`
  and `viewRendering` ([p. 543][s2-543]).
- [`references/v2-views.md`][skill-v2views]: v1 viewpoints carry `purpose`, `presentation`,
  `method` and `language` as attributes; v2 viewpoints carry none of them. In the spec's own
  example the rule is a `require constraint` with a `doc` ([p. 185][s2-185]). A reader migrating
  should put those strings in `doc` or metadata.
- [`references/spec-map.md`][skill-map]: add v1 §7.1.1 *View and Viewpoint* ([p. 51][s1-51]) and
  Annex D *Sample Problem* ([p. 251][s1-251]); add v2 §9.3 *Metadata Domain Library*
  ([p. 552][s2-552]) and §9.6 *Requirement Derivation* ([p. 578][s2-578]).
- [`SKILL.md`][skill-md], *Common mistakes*: add "**v1**: trace mixed with satisfy, verify or
  derive → use the specific one; trace is weak" ([p. 200][s1-200]), and "**Both**: a
  requirements table kept by hand as a second store → it is a view; generate it or link to the
  owning text" (A.2, [p. 229][s1-229]).
- [`SKILL.md`][skill-md], *Neighbours*: there is nowhere to send an agent that is writing a spec
  document from a model. The Markdown shapes above belong in a reference such as
  `references/model-to-docs.md`, linked from here and from the superpowers spec skills.

**Not verified**

- The SysML v2 example in finding 2 was assembled from the spec's examples and not parsed. The
  pilot implementation was not run.
- Figure D.14 is an image; its columns were read from a rendering of
  [p. 261][s1-261], not extracted text.
- ISO 42010, which v1 §7.1.1 says its views follow, was not read.
- The Transformation's DeriveReqt example writes
  `connect SysMLv1RequirementDerived to SysMLv1Requirement` with no `#original` or `#derive` end
  markers ([p. 627][t-627]). Which end the library's `Derivation` treats as the original in that
  form was not checked.

[s1-51]: https://www.omg.org/spec/SysML/1.7/PDF#page=51
[s1-52]: https://www.omg.org/spec/SysML/1.7/PDF#page=52
[s1-56]: https://www.omg.org/spec/SysML/1.7/PDF#page=56
[s1-57]: https://www.omg.org/spec/SysML/1.7/PDF#page=57
[s1-58]: https://www.omg.org/spec/SysML/1.7/PDF#page=58
[s1-59]: https://www.omg.org/spec/SysML/1.7/PDF#page=59
[s1-60]: https://www.omg.org/spec/SysML/1.7/PDF#page=60
[s1-61]: https://www.omg.org/spec/SysML/1.7/PDF#page=61
[s1-63]: https://www.omg.org/spec/SysML/1.7/PDF#page=63
[s1-107]: https://www.omg.org/spec/SysML/1.7/PDF#page=107
[s1-108]: https://www.omg.org/spec/SysML/1.7/PDF#page=108
[s1-121]: https://www.omg.org/spec/SysML/1.7/PDF#page=121
[s1-125]: https://www.omg.org/spec/SysML/1.7/PDF#page=125
[s1-126]: https://www.omg.org/spec/SysML/1.7/PDF#page=126
[s1-190]: https://www.omg.org/spec/SysML/1.7/PDF#page=190
[s1-196]: https://www.omg.org/spec/SysML/1.7/PDF#page=196
[s1-197]: https://www.omg.org/spec/SysML/1.7/PDF#page=197
[s1-199]: https://www.omg.org/spec/SysML/1.7/PDF#page=199
[s1-200]: https://www.omg.org/spec/SysML/1.7/PDF#page=200
[s1-201]: https://www.omg.org/spec/SysML/1.7/PDF#page=201
[s1-202]: https://www.omg.org/spec/SysML/1.7/PDF#page=202
[s1-203]: https://www.omg.org/spec/SysML/1.7/PDF#page=203
[s1-204]: https://www.omg.org/spec/SysML/1.7/PDF#page=204
[s1-205]: https://www.omg.org/spec/SysML/1.7/PDF#page=205
[s1-206]: https://www.omg.org/spec/SysML/1.7/PDF#page=206
[s1-207]: https://www.omg.org/spec/SysML/1.7/PDF#page=207
[s1-208]: https://www.omg.org/spec/SysML/1.7/PDF#page=208
[s1-209]: https://www.omg.org/spec/SysML/1.7/PDF#page=209
[s1-210]: https://www.omg.org/spec/SysML/1.7/PDF#page=210
[s1-211]: https://www.omg.org/spec/SysML/1.7/PDF#page=211
[s1-212]: https://www.omg.org/spec/SysML/1.7/PDF#page=212
[s1-226]: https://www.omg.org/spec/SysML/1.7/PDF#page=226
[s1-227]: https://www.omg.org/spec/SysML/1.7/PDF#page=227
[s1-228]: https://www.omg.org/spec/SysML/1.7/PDF#page=228
[s1-229]: https://www.omg.org/spec/SysML/1.7/PDF#page=229
[s1-251]: https://www.omg.org/spec/SysML/1.7/PDF#page=251
[s1-260]: https://www.omg.org/spec/SysML/1.7/PDF#page=260
[s1-261]: https://www.omg.org/spec/SysML/1.7/PDF#page=261
[s1-269]: https://www.omg.org/spec/SysML/1.7/PDF#page=269
[s1-270]: https://www.omg.org/spec/SysML/1.7/PDF#page=270
[s1-271]: https://www.omg.org/spec/SysML/1.7/PDF#page=271
[s2-49]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=49
[s2-53]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=53
[s2-54]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=54
[s2-90]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90
[s2-93]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93
[s2-106]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106
[s2-112]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=112
[s2-113]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113
[s2-161]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161
[s2-162]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=162
[s2-164]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=164
[s2-165]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165
[s2-166]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166
[s2-167]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=167
[s2-168]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168
[s2-173]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173
[s2-174]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=174
[s2-176]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176
[s2-181]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181
[s2-184]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184
[s2-185]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185
[s2-186]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186
[s2-537]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=537
[s2-539]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=539
[s2-540]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=540
[s2-543]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=543
[s2-548]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=548
[s2-549]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549
[s2-552]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=552
[s2-553]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553
[s2-554]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554
[s2-555]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555
[s2-556]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=556
[s2-578]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578
[s2-684]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=684
[k-42]: https://www.omg.org/spec/KerML/1.0/PDF#page=42
[k-44]: https://www.omg.org/spec/KerML/1.0/PDF#page=44
[k-45]: https://www.omg.org/spec/KerML/1.0/PDF#page=45
[k-136]: https://www.omg.org/spec/KerML/1.0/PDF#page=136
[k-146]: https://www.omg.org/spec/KerML/1.0/PDF#page=146
[k-152]: https://www.omg.org/spec/KerML/1.0/PDF#page=152
[k-157]: https://www.omg.org/spec/KerML/1.0/PDF#page=157
[t-627]: https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=627
[t-654]: https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=654
[skill-md]: ../../../plugins/modeling/skills/sysml/SKILL.md
[skill-map]: ../../../plugins/modeling/skills/sysml/references/spec-map.md
[skill-v1req]: ../../../plugins/modeling/skills/sysml/references/v1-requirements.md
[skill-v1diag]: ../../../plugins/modeling/skills/sysml/references/v1-diagrams.md
[skill-v1v2]: ../../../plugins/modeling/skills/sysml/references/v1-to-v2.md
[skill-v2req]: ../../../plugins/modeling/skills/sysml/references/v2-requirements-and-cases.md
[skill-v2lang]: ../../../plugins/modeling/skills/sysml/references/v2-language.md
[skill-v2views]: ../../../plugins/modeling/skills/sysml/references/v2-views.md
