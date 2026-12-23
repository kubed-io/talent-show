# SysML 1.x requirements

Text requirements, the relationships that tie them to design and test, and how to show
them in diagrams, tables and matrices. In SysML 1.7 a requirement is a UML Class with the
`«requirement»` stereotype. Its `id` and `text` are stereotype properties
([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199),
[16.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=207)).

## In the spec

| § | Title | Page |
|---|---|---|
| 16.1 | Requirements: Overview | [199](https://www.omg.org/spec/SysML/1.7/PDF#page=199) |
| 16.2 | Requirement Diagram (Tables 16.1, 16.2) | [200](https://www.omg.org/spec/SysML/1.7/PDF#page=200) |
| 16.3.1 | Diagram Extensions (notation, callouts, tables) | [202](https://www.omg.org/spec/SysML/1.7/PDF#page=202) |
| 16.3.2 | Stereotypes | [203](https://www.omg.org/spec/SysML/1.7/PDF#page=203) |
| 16.3.3 | Model Libraries (VerdictKind) | [210](https://www.omg.org/spec/SysML/1.7/PDF#page=210) |
| 16.4 | Usage Examples | [211](https://www.omg.org/spec/SysML/1.7/PDF#page=211) |
| D.4.4.4 | Sample Problem: Requirements Table (non-normative) | [260](https://www.omg.org/spec/SysML/1.7/PDF#page=260) |
| 7.3.2.4–7.3.2.5 | Problem, Rationale | [58](https://www.omg.org/spec/SysML/1.7/PDF#page=58) |
| E.3 | Requirements Diagram Extensions (non-normative) | [283](https://www.omg.org/spec/SysML/1.7/PDF#page=283) |
| E.8 | Property-Based Requirements (non-normative) | [355](https://www.omg.org/spec/SysML/1.7/PDF#page=355) |

## Elements

| Element | Drawn as / keyword | Means | § |
|---|---|---|---|
| Requirement | Box with `«requirement»`, name, then `Id = "…"` and `Text = "…"` | A capability or condition that must (or should) be satisfied | [16.2](https://www.omg.org/spec/SysML/1.7/PDF#page=201), [16.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=207) |
| AbstractRequirement | Not drawn; abstract | Holds `id`, `text` and the derived lists (`derived`, `derivedFrom`, `master`, `satisfiedBy`, `verifiedBy`, `refinedBy`, `tracedTo`). New requirement kinds subclass it | [16.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=203) |
| Test case | `«testCase»` on an activity, interaction, state machine or operation | A method for verifying that a requirement is satisfied. Returns a VerdictKind | [16.3.2.4](https://www.omg.org/spec/SysML/1.7/PDF#page=206) |
| VerdictKind | Enumeration `pass`, `fail`, `inconclusive`, `error` | `error` means the test system failed, not the system under test | [16.3.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=211) |
| Rationale | Note with `«rationale»` | Why a decision was made. Attach to a requirement or to any relationship | [7.3.2.5](https://www.omg.org/spec/SysML/1.7/PDF#page=59) |
| Problem | Note with `«problem»` | A deficiency, limitation or failure to satisfy a requirement | [7.3.2.4](https://www.omg.org/spec/SysML/1.7/PDF#page=58) |
| Requirement compartments | `Derived`, `DerivedFrom`, `Master`, `RefinedBy`, `SatisfiedBy`, `TracedTo`, `VerifiedBy` in the box | Show the related elements without drawing the arrows | [16.2](https://www.omg.org/spec/SysML/1.7/PDF#page=201), [16.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=202) |

## Relationships

Each relationship except containment is a dependency. The arrow points at the supplier.
For all but refine and trace, the requirement sits at the supplier end.

| Relationship | Drawn as | From (client) → to (supplier) | Means | § |
|---|---|---|---|---|
| Containment | Line with a circled plus at the parent | Parent owns child | The child is part of the parent; all children must be satisfied for the parent to be. Deleting the parent deletes the children | [16.2](https://www.omg.org/spec/SysML/1.7/PDF#page=201), [16.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=208) |
| Derive | `«deriveReqt»` | Derived requirement → source requirement | Found by analysis, usually at the next level down | [16.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=206) |
| Satisfy | `«satisfy»` | Design element → requirement | The element is intended to fulfil it | [16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=208) |
| Verify | `«verify»` | Test case or other element → requirement | The element can determine whether the system fulfils it | [16.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=210) |
| Refine | `«refine»` | Refining element → refined element, either way round | A model element (use case, activity) refines a text requirement, or a text refines a model element | [16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=200), [16.3.2.5](https://www.omg.org/spec/SysML/1.7/PDF#page=207) |
| Copy | `«copy»` | Slave requirement → master requirement | The slave's text is a read-only copy of the master's, recursively for sub-requirements | [16.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=205) |
| Trace | `«trace»` | Any element → any element; binary | A general link with weak semantics. Table 16.2 draws it between two requirements | [16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=200), [16.2](https://www.omg.org/spec/SysML/1.7/PDF#page=202), [16.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=209) |

Copy, derive, satisfy and verify all specialize SysML's Trace
([16.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=205),
[16.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=206),
[16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=209),
[16.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=210)).
Any relationship may also be shown as a callout note on either end
([16.3.1.3](https://www.omg.org/spec/SysML/1.7/PDF#page=202)).

## Tables and matrices

- A requirements table lists requirements with their properties as columns, a column
  for the other end of derive, verify, refine or trace, a column for what satisfies each,
  and a column for rationale ([16.3.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=203)).
  The spec says "the supplier"; for verify that is the requirement itself, so the column
  shows the client, the verifier (see Known issues).
- Relationships may also be a sparse matrix like the allocation table, naming the
  source, the target and the kind of dependency
  ([16.3.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=203)).
- Tables and matrices are alternative views of the model, framed `«table»` or
  `«matrix»`. Their layout is not standardized
  ([A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229)).
- Annex D's Figure D.14 shows two tables: containment, with `#`, `Id`, `Name` and `Text`
  columns and hierarchical IDs (`2`, `2.1`), and derivation, with each requirement's
  `Id` and `Name` beside the IDs of the requirements related by derive. It says tables
  are not a normative part of SysML
  ([D.4.4.4](https://www.omg.org/spec/SysML/1.7/PDF#page=260),
  [page 261](https://www.omg.org/spec/SysML/1.7/PDF#page=261)).
- Writing a table or matrix by hand in Markdown, with its columns grounded here: the
  [model-to-docs.md](model-to-docs.md) reference.

## Rules that trip people up

- A requirement owns no operations and no attributes, takes part in no associations
  and no generalizations, and types nothing. Its nested classifiers must be
  requirements too ([16.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=208)).
- Containment is not reuse. An element lives in one namespace, so reuse a requirement
  in another context with copy, not by nesting it twice
  ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199)).
- Derive and copy join two requirements only
  ([16.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=205),
  [16.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=206)).
- Satisfy and verify constrain only the supplier. The client can be any named element:
  a verifier need not be a test case
  ([16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=209),
  [16.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=210)).
- Draw satisfy and verify from the design or test element to the requirement, not from
  the requirement ([16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=208),
  [16.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=210)).
- Do not mix trace with the other requirement relationships. Its semantics are weak
  ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=200)).
- A rationale on a satisfy that names a test case is an alternative way to record
  verification ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=200)).
- `id` must be unique, and the spec asks nothing more of it: no format, no stability
  rule. Its examples take IDs from the source document, such as `S5.4.1a`
  ([16.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=204),
  [16.4.2](https://www.omg.org/spec/SysML/1.7/PDF#page=212)).
- A test case is a behaviour or an operation whose return parameter is a VerdictKind
  ([16.3.2.4](https://www.omg.org/spec/SysML/1.7/PDF#page=206)).
- Categories such as functional or performance requirements are not in normative SysML.
  Annex E.3 sketches them as user stereotypes; E.8 sketches property-based requirements
  ([E.3](https://www.omg.org/spec/SysML/1.7/PDF#page=283),
  [E.8](https://www.omg.org/spec/SysML/1.7/PDF#page=355)).
- Requirement is the only normative stereotype built on AbstractRequirement
  ([16.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=203)).
- Nothing in clause 16 is deprecated in 1.7. Annex C deprecates flow ports, flow
  specifications, conjugated ports and ConnectorProperty only
  ([C.1](https://www.omg.org/spec/SysML/1.7/PDF#page=241)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Decompose, parent/child (as a dependency) | Containment | Sub-requirements are nested classifiers, not dependencies ([16.3.2.6](https://www.omg.org/spec/SysML/1.7/PDF#page=208)) |
| Derived from (arrow from the source) | `«deriveReqt»` from the derived requirement | The derived one is the client ([16.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=206)) |
| Implements, realizes (a requirement) | Satisfy | SysML's relationship for design to requirement ([16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=208)) |
| Tests (a requirement) | Verify, from a test case or other element | Inspection, analysis and demonstration verify too ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199)) |
| Reused, linked requirement | Slave requirement via copy | The spec's terms ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199)) |
| Requirement attribute (for verification status) | A property on a user stereotype | Only `id` and `text` are standard ([16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199)). Annex D adds `testDate`, `verdict` and `testAuthorityName` this way ([Figure D.29](https://www.omg.org/spec/SysML/1.7/PDF#page=270)) |
| Issue, comment | Problem, or rationale | Both are stereotyped comments ([7.3.2.4](https://www.omg.org/spec/SysML/1.7/PDF#page=58)) |

## Neighbours

- [v1-structure.md](v1-structure.md): the blocks and properties that satisfy requirements.
- [v1-diagrams.md](v1-diagrams.md): the `req` frame, what a requirement diagram may show,
  and requirements on other diagrams.
- [v1-to-v2.md](v1-to-v2.md): in SysML v2 a requirement is a constraint with a subject.
- The `uml` skill's [use-case.md](../../uml/references/use-case.md): use cases often
  refine functional requirements.

## Known issues in the spec

- Trace's `getTracedFrom()` is said to return requirements that are clients of the
  trace, with the argument as supplier. Its OCL returns requirements whose `tracedTo`
  holds the argument, and `tracedTo` collects the **clients** of traces to the
  requirement. The OCL makes the requirement the supplier
  ([PDF page 204](https://www.omg.org/spec/SysML/1.7/PDF#page=204),
  [PDF page 209](https://www.omg.org/spec/SysML/1.7/PDF#page=209)).
- `getTracedTo()` disagrees with its description too. Its OCL selects traces whose
  **client** is the requirement and returns their suppliers, while `/tracedTo` is
  described as the clients of traces whose supplier is the requirement
  ([PDF page 204](https://www.omg.org/spec/SysML/1.7/PDF#page=204),
  [PDF page 205](https://www.omg.org/spec/SysML/1.7/PDF#page=205)).
- DeriveReqt's constraint `1_supplier_is_requirement` checks the client, and
  `2_client_is_requirement` checks the supplier. Together they still require both ends
  to be requirements ([PDF page 206](https://www.omg.org/spec/SysML/1.7/PDF#page=206)).
- §16.3.1.5 asks for a table column showing "the supplier" of derive, verify, refine or
  trace. For verify the requirement is the supplier, so the useful column is the client,
  the verifier ([PDF page 203](https://www.omg.org/spec/SysML/1.7/PDF#page=203),
  [PDF page 210](https://www.omg.org/spec/SysML/1.7/PDF#page=210)).
