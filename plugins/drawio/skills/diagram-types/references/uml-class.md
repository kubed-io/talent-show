# UML class diagram

Classes, interfaces and enumerations and how they relate: the static structure of a system
or a domain. A SysML bdd is drawn the same way ([sysml.md](sysml.md)).
What the diagram means, and its rules: [modeling › uml › class](skill://drawio/modeling/uml/references/class.md).

## Shapes

A class is a stacked container: the header holds the name, each child is one line or a
divider. 160 × 90. From `Sidebar.js` (`addUmlPalette`):

```
swimlane;swimlaneCorners=1;fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize=26;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=1;marginBottom=0;whiteSpace=wrap;html=1;
```

Each attribute or operation is a child 26 high and as wide as the class:

```
text;strokeColor=none;fillColor=none;align=left;verticalAlign=top;spacingLeft=4;spacingRight=4;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;whiteSpace=wrap;html=1;
```

A divider between compartments is a child 8 high:

```
line;strokeWidth=1;fillColor=none;align=left;verticalAlign=middle;spacingTop=-1;spacingLeft=3;spacingRight=3;rotatable=0;labelPosition=right;points=[];portConstraint=eastwest;strokeColor=inherit;
```

| Thing | Style | Size |
|---|---|---|
| Interface, enumeration, data type (keyword above the name) | `swimlane;swimlaneCorners=1;fontStyle=0;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize=40;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;html=1;whiteSpace=wrap;` with label `«enumeration»<br><b>Name</b>`; three header lines (adding `{abstract}`) need `startSize=55` | 140 × 70 |
| Inherited member line | the line style plus `fontColor=#808080;` | |
| Class as one box (no children) | `verticalAlign=top;align=left;overflow=fill;html=1;whiteSpace=wrap;` with label `<p style="margin:0px;margin-top:4px;text-align:center;"><b>Class</b></p><hr size="1" style="border-style:solid;"/><p style="margin:0px;margin-left:4px;">+ field: Type</p><hr size="1" style="border-style:solid;"/><p style="margin:0px;margin-left:4px;">+ method(): Type</p>` | 160 × 90 |
| Object (instance) | the same box, title `<p style="margin:0px;margin-top:4px;text-align:center;text-decoration:underline;"><b>name:Type</b></p>` | 160 × 90 |
| Package | `shape=folder;fontStyle=1;spacingTop=10;tabWidth=40;tabHeight=14;tabPosition=left;html=1;whiteSpace=wrap;` | 70 × 50 |
| Package holding classes | `shape=folder;fontStyle=1;tabWidth=110;tabHeight=30;tabPosition=left;html=1;boundedLbl=1;labelInHeader=1;container=1;collapsible=0;recursiveResize=0;whiteSpace=wrap;` | 150 × 100 |
| Template parameters (dashed box on the top-right corner) | `shape=partialRectangle;html=1;top=1;align=left;dashed=1;` | 200 × 20 |
| N-ary association diamond | `rhombus;aspect=fixed;` | 20 × 20 |
| Note | `shape=note2;boundedLbl=1;whiteSpace=wrap;html=1;size=25;verticalAlign=top;align=center;` | 120 × 60 |

From `Sidebar.js` and `Sidebar-UML25.js` (keyword header, inherited line, container package,
template, diamond, note).

## Edges

| Relationship | Style |
|---|---|
| Association | `endArrow=none;html=1;edgeStyle=orthogonalEdgeStyle;` |
| … navigable end | `endArrow=open;startArrow=none;endFill=0;startFill=0;endSize=8;html=1;verticalAlign=bottom;labelBackgroundColor=none;strokeWidth=1;` |
| … non-navigable end (`x`) | `endArrow=none;startArrow=sysMLx;endFill=0;startFill=0;html=1;verticalAlign=bottom;labelBackgroundColor=none;strokeWidth=1;startSize=8;` |
| … end owned by the class (dot) | `endArrow=none;html=1;rounded=0;align=center;verticalAlign=top;endFill=0;labelBackgroundColor=none;endSize=6;startArrow=oval;startFill=1;` |
| Shared aggregation (hollow diamond at the source) | `endArrow=none;startArrow=diamondThin;endFill=0;startFill=0;html=1;verticalAlign=bottom;labelBackgroundColor=none;strokeWidth=1;startSize=8;endSize=8;` |
| Composition (filled diamond at the source) | the same with `startFill=1` |
| Generalization | `endArrow=block;endSize=16;endFill=0;html=1;` |
| Realization | `endArrow=block;dashed=1;endFill=0;endSize=12;html=1;` |
| Dependency, `«use»` | `endArrow=open;endSize=12;dashed=1;html=1;` |
| Keyword dependency (`«substitute»`, `«import»`) | `endArrow=open;startArrow=none;endFill=0;startFill=0;endSize=8;html=1;verticalAlign=bottom;dashed=1;labelBackgroundColor=none;` |
| Template binding, label `«bind»` | `endArrow=open;html=1;rounded=0;align=center;verticalAlign=bottom;dashed=1;endFill=0;labelBackgroundColor=none;` |
| Nesting (circle-plus at the outer class) | `endArrow=circlePlus;startArrow=none;endFill=0;startFill=0;endSize=8;html=1;labelBackgroundColor=none;` |
| Association class link | `edgeStyle=none;html=1;endArrow=none;dashed=1;` from the class to the association's middle |

From `Sidebar.js` and `Sidebar-UML25.js`; the association class link from `Sidebar-Sysml.js`.
Diamonds sit at the source: draw a whole-part edge from the whole.

End names and multiplicities are children of the edge, one per label:
`resizable=0;html=1;align=left;verticalAlign=bottom;labelBackgroundColor=none;` with
`<mxGeometry x="-1" relative="1" as="geometry"/>` at the source end; `align=right` and
`x="1"` at the target end; `verticalAlign=top` puts it under the line (multiplicity),
`bottom` above it (role name).

## Layout

General classes above their subclasses, generalization arrows pointing up, and lines that
share an arrowhead meet in one point. Associations run sideways. Leave 60–80 px between
boxes so end labels have room. Give stacked children `y` in order (26, 52, 60 …) and the
class's width; the stack layout keeps them so when the class is edited.

## Style

- Class boxes white with black text; the name bold and centred (`fontStyle=1` on the header).
- A keyword header is `fontStyle=0` with only the name in `<b>`.
- `fontStyle` adds up: 1 bold, 2 italic, 4 underline. An abstract class header is
  `fontStyle=3` (or `<i>` in an HTML label); a static member's line is `fontStyle=4`.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- The core class has `collapsible=1`: a +/- appears on the header and a click folds the
  class. `collapsible=0` (as in `Sidebar-UML25.js`) keeps it still.
- The core Generalization template carries the label `Extends`. Clear it.
- The two palettes put circle-plus at opposite ends: `Sidebar.js` has `startArrow=circlePlus`
  with an open arrow at the end, `Sidebar-UML25.js` `endArrow=circlePlus`. Pick one and draw
  the edge to match.
- The core Aggregation and Composition templates add `endArrow=open` at the part end, which
  also says "navigable". Use the UML25 styles above unless that is meant.
- `sysMLx` is a SysML marker. The editor loads its library the first time it draws one
  (`Editor.js`), so it renders even with no SysML shape on the page.
