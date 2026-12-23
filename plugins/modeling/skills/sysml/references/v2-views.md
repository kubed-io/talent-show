# SysML v2: views, viewpoints and the graphical notation

In v2 a diagram is not a separate kind of thing. A view is a part usage that exposes some
of the model, filters it and names a rendering; a diagram is a view usage, and so is
every compartment of a box. A viewpoint is a requirement, framing stakeholder concerns,
that a view satisfies
([§7.26.1, page 181](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181),
[§7.26.5, page 186](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186)).

## In the spec

| § | Title | Page |
|---|---|---|
| 2 | Conformance (textual and graphical notation conformance) | [35](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=35) |
| 7.26 | Views and Viewpoints | [181](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181) |
| 7.26.5 | Compartments and Diagrams as View Usages; Table 25 example diagrams | [186](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186) |
| 8.2.2 | Textual Notation | [195](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=195) |
| 8.2.3 | Graphical Notation (graphical BNF, one subclause per concept) | [225](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225) |
| 8.2.3.26 | Views and Viewpoints Graphical Notation (view frame, expose) | [283](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=283) |
| 9.2.19 | Views library (renderings) | [539](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=539) |
| 9.2.20 | Standard View Definitions, Table 34 | [545](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=545) |
| A.11 | Example Model: View and Viewpoint | [687](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=687) |

## Elements

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| View | `view def V { ... }` / `view v : V { ... }` | `«view def»` / `«view»` box with `viewpoints`, `exposes`, `filters`, `rendering` compartments | A part that specifies how to produce a view artifact | [7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184), [Table 24, page 182](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=182) |
| Expose | `expose P::x;`, `expose P::*;`, `expose P::**;` | Arrow `«expose»`, `«expose»*`, `«expose»**` to the view | What the view covers: an import, always protected | [7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184), [8.2.3.26, page 286](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=286) |
| Filter | `filter @SysML::PartUsage;`, `expose P::**[@Safety];` | `filters` compartment | Keeps exposed elements whose condition is true | [7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184) |
| Render | `render Views::asTreeDiagram;` | `rendering` compartment | How the result is drawn | [7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184) |
| Rendering | `rendering def R;` / `rendering r : R;` | No node of its own in 8.2.3.26; shown in a `rendering` compartment | A part naming a way to render; SysML gives no constructs to say how | [7.26.4, page 186](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186) |
| Viewpoint | `viewpoint def VP { frame c; require constraint { ... } }` | `«viewpoint def»` / `«viewpoint»` box | A requirement whose subject is a view | [7.26.3, page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185), [Table 24, page 183](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=183) |
| Frame | `frame concern c : C;`, `frame c;` | `«frame»` arrow; `frame concerns` compartment | The viewpoint addresses this stakeholder concern | [7.21.3, page 167](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=167), [Table 24, page 183](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=183) |
| Satisfy (viewpoint) | `satisfy vp;` in a view, or a viewpoint usage nested in a view | `«satisfy»` arrow | The view meets the viewpoint | [7.26.3, page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185) |
| View frame | the view usage itself | Frame with a `«view» name : Def` tab; optional info compartments at three corners | A diagram: header is the name compartment, contents a compartment | [8.2.3.26, page 286](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=286), [8.2.3.1, page 225](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225) |

## Standard views

Table 34 lists eight standard view definitions that a tool conforming to the graphical
notation shall support ([§9.2.20.1, page 545](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=545)).

| View definition | Short | Default compartment of | Shows | § |
|---|---|---|---|---|
| `GeneralView` | gv | a package | Any exposed elements as nodes and edges; the most general view | [9.2.20.2.3, page 547](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=547) |
| `InterconnectionView` | iv | a part | Features as nested nodes, ports and parameters on borders, connections as edges | [9.2.20.2.6, page 549](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549) |
| `ActionFlowView` | afv | an action | Actions, parameters, flows, successions, control nodes, swim lanes, send and accept | [9.2.20.2.1, page 546](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=546) |
| `StateTransitionView` | stv | a state | States, entry/do/exit, transitions with triggers, guards, actions | [9.2.20.2.8, page 550](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=550) |
| `SequenceView` | sv | an occurrence | Lifelines, event occurrences, messages; time runs downward | [9.2.20.2.7, page 549](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549) |
| `GeometryView` | gev | none | Spatial items and shapes in 2D or 3D | [9.2.20.2.4, page 548](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=548) |
| `GridView` | grv | none | Elements and relationships in a grid: tables, matrices | [9.2.20.2.5, page 548](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=548) |
| `BrowserView` | bv | none | The membership tree as an indented, collapsible list | [9.2.20.2.2, page 547](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=547) |

The Views library gives four standard renderings: `asTreeDiagram`,
`asInterconnectionDiagram`, `asTextualNotation` and `asElementTable`
([§9.2.19.2, page 539](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=539)).
`asElementTable` has one row per exposed element and one column per `columnView`, in order
([page 539](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=539),
[page 540](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=540)).
The library's `View` has `subviews`, `viewpointSatisfactions` and `viewRendering`
([§9.2.19.2.10, page 543](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=543)).

Table 25 draws a general view, a tree view, a nested view, a table view and matrix views
([page 187](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=187)).

```sysml
private import StandardViewDefinitions::*;
part def Vehicle { part engine; part wheels[4]; }
part vehicle_b : Vehicle;
view vehicleTree : GeneralView {
    expose vehicle_b::**;
    render Views::asTreeDiagram;
}
view vehicleInterconnection : InterconnectionView {
    expose vehicle_b;
}
```

```sysml
part def Vehicle { part engine; part wheels[4]; }
part vehicle_b : Vehicle;
part def SafetyEngineer;
concern def VehicleSafety {
    subject;
    doc /* Vehicle must have necessary safety features. */
    stakeholder se : SafetyEngineer;
}
viewpoint safetyViewpoint {
    frame concern vs : VehicleSafety;
}
view def TreeView { render Views::asTreeDiagram; }
view def PartsTreeView :> TreeView { filter @SysML::PartUsage; }
view vehiclePartsTree : PartsTreeView {
    satisfy safetyViewpoint;
    expose vehicle_b::**;
}
```

Adapted from [A.11, pages 687–688](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=687);
`subject;` added, see Known issues.

## A view as a document

- Nested view usages can render as a document: each nested view is a section, in order
  ([§7.26.1, page 181](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181)).
- A view and its rendering can keep a correspondence between model elements and the
  elements of the artifact
  ([§7.26.1, page 181](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181)).
  A diagram cell that names the IDs it draws is that correspondence.
- v1 viewpoints carry `purpose`, `presentation`, `method` and `language` as attributes
  ([v1-diagrams.md](v1-diagrams.md#views-and-viewpoints)); v2 viewpoints carry none of
  them. The spec's own example states the rule as a `require constraint` with a `doc`
  ([§7.26.3, page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185)).
  When migrating, put those strings in a `doc` or in metadata.
- Writing a Markdown spec file as a view, with a viewpoint line at its top: the
  [model-to-docs.md](model-to-docs.md) reference.

## Graphical and textual notation

- Both notations are concrete syntax for one abstract syntax; a model in either parses to
  the same form ([§6.1, page 43](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=43), [§2, page 35](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=35)).
- The graphical notation is a graphical BNF that mixes shapes with textual productions;
  `<=>` maps a graphical production to a textual one. Lowercase-hyphenated names are
  graphical; names with capitals come from the textual grammar
  ([§8.2.3.1, pages 225–226](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225)).
- Every node may carry compartments; each is a textual compartment (text in the textual
  notation) or a graphical one (nested nodes and edges)
  ([§8.2.3.1, page 225](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225)).
- A tool may conform to the textual notation, the graphical notation, or both. A graphical
  tool must handle enough textual notation to render the text inside shapes. Every tool must
  interchange models; textual files use `.sysml` inside a `.kpar` archive
  ([§2, page 35](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=35), [page 36](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=36)).
- Some things have only one notation: an inherited feature `^name` and the performed-by and
  exhibited-by compartments have no textual notation
  ([Table 4, page 67](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=67), [Table 15, page 124](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=124), [Table 17, page 149](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=149)).

## Rules that trip people up

- A view artifact is built in order: import what is exposed, filter it, render it. No `expose`, nothing to show; `filter` only narrows ([7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184)).
- `expose` takes no visibility keyword; it is always protected ([7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184)).
- A view usage inherits its definition's filters and adds its own. Its `render` redefines the definition's and must be consistent with it ([7.26.2, page 184](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184)).
- A viewpoint usage nested in a view is asserted satisfied by that view; no `satisfy` needed ([7.26.3, page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185)).
- A viewpoint's subject must be a view ([7.26.3, page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185)).
- Only geometry, grid and browser views lack a default compartment, and the view-frame grammar lists only general, interconnection, action flow, state transition and sequence views ([Table 34, page 546](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=546), [8.2.3.26, page 286](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=286)).
- User-defined views may use or extend the graphical notation, but need not ([8.2.3.1, page 225](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Diagram (as a model element kind) | View usage | "A diagram is also a view usage" ([7.26.5, page 186](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186)) |
| Diagram type | View definition, e.g. a standard view | [9.2.20, page 545](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=545) |
| Block definition diagram | General view, filtered as needed | The most general view; filters specialize it ([9.2.20.2.3, page 547](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=547)) |
| Internal block diagram | Interconnection view | Nested features and connections ([9.2.20.2.6, page 549](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549)) |
| Activity diagram | Action flow view | [9.2.20.2.1, page 546](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=546) |
| State machine diagram | State transition view | [9.2.20.2.8, page 550](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=550) |
| Parametric diagram, requirements table | No standard view of that name; use a general or grid view with filters | Table 34 lists eight ([page 545](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=545)) |
| Diagram frame header | View frame name compartment `«view» name : Def` | [8.2.3.26, page 286](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=286) |
| Compartment (as decoration) | A view usage with a filter | [7.26.5, page 186](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=186) |

## Neighbours

- [v2-requirements-and-cases.md](v2-requirements-and-cases.md): concerns, frames and satisfy, which viewpoints reuse.
- [v2-language.md](v2-language.md): imports and filters, which expose builds on.
- [v2-structure.md](v2-structure.md) and [v2-behavior.md](v2-behavior.md): what each standard view draws.

## Known issues in the spec

- §9.2.20.2.5 says "GeometryView is the generalization of" tabular and matrix views,
  under GridView ([page 549](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549)).
- The note in §8.2.3.26 places the standard view definitions in 9.2.18; they are in
  9.2.20 ([page 287](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=287), [page 545](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=545)).
- Table 30 defines a partial production as `=|`, but some productions, such as
  `usage-node |=` in §8.2.3.26, write `|=`
  ([page 225](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225), [page 284](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=284)).
- The concerns in §7.26.3 and A.11 declare a stakeholder with no subject; the pilot
  parser rejects that ("Subject must be first parameter")
  ([page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185), [page 687](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=687)).
- A.11 says the view satisfies "the SafetyViewpoint", a definition in the figure, while
  the text declares the usage `safetyViewpoint`; the figure's packages differ from the
  text's ([page 687](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=687)).
