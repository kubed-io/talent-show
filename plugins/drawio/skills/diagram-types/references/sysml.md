# SysML

Systems models in SysML v1: block definition (`bdd`), internal block (`ibd`), parametric
(`par`), requirement (`req`), activity, sequence, state machine, use case and package
diagrams, each in a frame. draw.io's SysML library is v1 only.
What the diagram means, and its rules: [modeling › sysml](skill://drawio/modeling/sysml/SKILL.md).

## Shapes

Every SysML diagram has a frame with a heading tab. `labelX` is the tab's width (90 by
default, `mxSysML.js`). The heading is HTML: the kind bold, then the element.

```
html=1;shape=mxgraph.sysml.package;labelX=120;align=left;spacingLeft=10;overflow=fill;recursiveResize=0;
```

with label `<p style="margin:0px;margin-top:4px;margin-left:10px;text-align:left;"><b>bdd</b>   Namespace1</p>`.

Blocks, requirements, value types, interface and constraint blocks are one stacked
container, 200 × 100 or more, with one child per row:

| Row | Style | Height |
|---|---|---|
| Container | `fontStyle=1;align=center;verticalAlign=middle;childLayout=stackLayout;horizontal=1;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;marginBottom=0;` | |
| Keyword (`«block»`, `«requirement»`, `«valueType»`) | `html=1;align=center;spacing=0;verticalAlign=middle;strokeColor=none;fillColor=none;whiteSpace=wrap;` | 20 |
| Name | the keyword style plus `fontStyle=1;` | 14 |
| Divider | `line;strokeWidth=0.25;fillColor=none;align=left;verticalAlign=middle;spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;points=[];portConstraint=eastwest;` | 8 |
| Compartment name (`parts`, `values`, `references`, `operations`, `constraints`) | the keyword style plus `fontStyle=2;fontSize=10;` | 16 |
| Entry (`property1 : Block2`, `text="…"`, `id="…"`) | `html=1;align=left;spacing=0;spacingLeft=8;verticalAlign=middle;strokeColor=none;fillColor=none;whiteSpace=wrap;` | 16 |

| Thing | Style | Size |
|---|---|---|
| Block, name only | `shape=rect;fontStyle=1;html=1;whiteSpace=wrap;align=center;` | 100 × 50 |
| Part property (ibd), label `p1: Type1` | `shape=rect;html=1;fontStyle=1;whiteSpace=wrap;align=center;` | 100 × 50 |
| Port on a block or part | `html=1;shape=mxgraph.sysml.port;sysMLPortType=empty;`; flow ports `flowN`, `flowE`, `flowS`, `flowW`, `doubleH`, `doubleV` | 20 × 20 |
| Constraint property (par) | `html=1;shape=mxgraph.sysml.consProp;overflow=fill;whiteSpace=wrap;` | 150 × 120 |
| Flow direction on a connector | `shape=triangle;perimeter=trianglePerimeter;fillColor=strokeColor;` (`direction=south` to point down) | 10 × 10 |
| Actor | `shape=umlActor;html=1;verticalLabelPosition=bottom;verticalAlign=top;align=center;` | 30 × 60 |
| Use case | `shape=ellipse;html=1;strokeWidth=3;fontStyle=1;whiteSpace=wrap;align=center;perimeter=ellipsePerimeter;` | 120 × 60 |
| Action | `shape=rect;html=1;rounded=1;whiteSpace=wrap;align=center;roundedPerimeter=1;` | 160 × 80 |
| Call behavior action | `html=1;shape=mxgraph.sysml.callBehAct;whiteSpace=wrap;align=center;` | 160 × 80 |
| Accept event / send signal | `html=1;shape=mxgraph.sysml.accEvent;strokeWidth=2;whiteSpace=wrap;align=center;` / `sendSigAct` in place of `accEvent` | 100 × 60 |
| Initial node | `shape=ellipse;html=1;fillColor=strokeColor;strokeWidth=2;verticalLabelPosition=bottom;perimeter=ellipsePerimeter;` | 40 × 40 |
| Activity final / flow final | `html=1;shape=mxgraph.sysml.actFinal;strokeWidth=2;verticalLabelPosition=bottom;perimeter=ellipsePerimeter;` / `flowFinal` in place of `actFinal` | 40 × 40 |
| State, composite state | `shape=rect;rounded=1;html=1;whiteSpace=wrap;align=center;roundedPerimeter=1;`; `html=1;shape=mxgraph.sysml.compState;align=left;verticalAlign=top;spacingTop=-3;spacingLeft=18;` | 100 × 40, 200 × 160 |
| Package | `shape=folder;tabWidth=80;tabHeight=20;tabPosition=left;strokeWidth=2;html=1;whiteSpace=wrap;align=center;` | 160 × 90 |
| Comment, rationale, callout | `shape=note;size=15;align=left;spacingLeft=10;html=1;whiteSpace=wrap;` | 160 × 60 |

From `Sidebar-Sysml.js`. Lifelines and messages for `sd` are on the
[sequence page](uml-sequence.md).

## Edges

| Relationship | Style |
|---|---|
| Part association (filled diamond at the whole) | `verticalAlign=bottom;html=1;endArrow=none;edgeStyle=orthogonalEdgeStyle;startFill=1;startSize=12;startArrow=diamondThin;` |
| Shared association | the same with `startFill=0` |
| Reference association, directed | `verticalAlign=bottom;html=1;endArrow=open;endSize=12;edgeStyle=orthogonalEdgeStyle;` |
| Generalization | `edgeStyle=none;html=1;endSize=12;endArrow=block;endFill=0;` |
| Connector (ibd), label `c1:a1` | `verticalAlign=bottom;html=1;endArrow=none;edgeStyle=orthogonalEdgeStyle;` |
| Binding connector (par) | the same with `strokeWidth=2;` |
| `«satisfy»`, `«verify»`, `«refine»`, `«deriveReqt»`, `«copy»`, `«trace»`, `«allocate»` | `endArrow=open;edgeStyle=none;endSize=12;dashed=1;html=1;` |
| Containment (crosshair at the container) | `edgeStyle=none;html=1;startArrow=sysMLPackCont;startSize=12;endArrow=none;` |
| Realization | `edgeStyle=none;html=1;endSize=12;endArrow=block;endFill=0;dashed=1;` |
| Control or object flow (act) | `edgeStyle=elbowEdgeStyle;html=1;elbow=vertical;verticalAlign=bottom;endArrow=open;rounded=0;labelBackgroundColor=none;endSize=12;` |
| Transition (stm) | `edgeStyle=none;html=1;endArrow=open;endSize=12;strokeWidth=3;verticalAlign=bottom;` |
| Comment anchor | `endArrow=none;html=1;edgeStyle=none;dashed=1;` |

From `Sidebar-Sysml.js`. End names and multiplicities are edge children with
`resizable=0;html=1;align=left;verticalAlign=top;labelBackgroundColor=none;fontSize=10`
at `x="-1"` (source) or `align=right` at `x="1"` (target).

## Layout

Each diagram is one frame, its contents as children. bdd: the top block above, parts and
specializations below, diamonds and triangles pointing up. ibd: the frame is the block;
parts inside, ports straddling their borders (a child with relative geometry and an offset of
minus half its size), connectors port to port. par: constraint properties in the middle,
value properties around the frame's edge. req: the top requirement above, contained and
derived ones below; satisfying and verifying elements to the side. 60–80 px between boxes.

## Style

- Frame heading: kind bold, then the element name, in the top-left tab sized with `labelX`.
- Blocks and requirements white with a thin divider (`strokeWidth=0.25`) between compartments;
  compartment names small and italic.
- The SysML palette draws use cases, actions and transitions heavier (`strokeWidth=2` or `3`);
  keep one weight across a diagram.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- SysML v2 has no draw.io shapes. Build v2 boxes from the same stacked container with the
  v2 keyword in the keyword row.
- Several sidebar styles carry misspelt keys that draw.io ignores: `verticalAlignment=top`
  (final nodes, time event, decision), `labelPositin=left` (conjugated port label),
  `paart=1` (full port label). Write `verticalAlign`, `labelPosition`, `part`.
- The sidebar's derive edge is labelled `«deriveReq»`; SysML 1.7's keyword is `«deriveReqt»`.
- The sidebar's Extend is `startArrow=open;endArrow=none`: the head sits at the source. Use
  the UML Extend on the [use case page](uml-use-case.md).
- `compState` draws a fixed 110 × 20 name tab (`mxSysML.js`); long names overflow it.
- `sysMLPackCont`, `sysMLx`, `sysMLLost` and `sysMLFound` are markers from `mxSysML.js`;
  the editor loads it when a style first names one (`Editor.js`).
