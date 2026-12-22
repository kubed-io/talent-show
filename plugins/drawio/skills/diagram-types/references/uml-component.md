# UML component diagram

Replaceable parts of a system and the interfaces they offer and need: components, provided
and required interfaces, ports, and the connectors that wire them.
What the diagram means, and its rules: [modeling › uml › component](skill://drawio/modeling/uml/references/component.md).

## Shapes

Component with the icon in the upper right, 180 × 90: a box, and the icon as its child with
a relative position. From `Sidebar.js` (`addUmlPalette`):

```xml
<mxCell id="c1" value="&amp;laquo;component&amp;raquo;&lt;br/&gt;&lt;b&gt;Orders&lt;/b&gt;" style="html=1;dropTarget=0;whiteSpace=wrap;" vertex="1" parent="1">
  <mxGeometry x="40" y="40" width="180" height="90" as="geometry"/>
</mxCell>
<mxCell id="c1-icon" value="" style="shape=module;jettyWidth=8;jettyHeight=4;" vertex="1" parent="c1">
  <mxGeometry x="1" width="20" height="20" relative="1" as="geometry">
    <mxPoint x="-27" y="7" as="offset"/>
  </mxGeometry>
</mxCell>
```

| Thing | Style | Size |
|---|---|---|
| Component with compartments | stacked container `fontStyle=1;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;marginBottom=0;`, rows `html=1;align=left;spacingLeft=4;verticalAlign=top;strokeColor=none;fillColor=none;whiteSpace=wrap;` (headings `provided interfaces`, `required interfaces` with `align=center`), icon `shape=module;jettyWidth=10;jettyHeight=4;` 16 × 20 on the name row | 140 × 161 |
| Component, UML 1 look (tabs on the left edge) | `shape=module;align=left;spacingLeft=20;align=center;verticalAlign=top;whiteSpace=wrap;html=1;` | 100 × 50 |
| Port | `fontStyle=0;labelPosition=right;verticalLabelPosition=middle;align=left;verticalAlign=middle;spacingLeft=2;`, child of the component, centred on its border | 30 × 30 (20 × 20 reads closer to the spec) |
| Ball and socket together (assembly) | `shape=providedRequiredInterface;html=1;verticalLabelPosition=bottom;sketch=0;` | 20 × 20 |
| Socket alone | `shape=requiredInterface;html=1;verticalLabelPosition=bottom;sketch=0;` | 10 × 20 |
| Ball on a port's line | `ellipse;html=1;fontSize=11;align=center;fillColor=none;points=[];aspect=fixed;resizable=0;verticalAlign=bottom;labelPosition=center;verticalLabelPosition=top;flipH=1;` | 8 × 8 |
| Interface in full | the class container with `«interface»` (see [uml-class.md](uml-class.md)) | 140 × 70 |
| Part (internal structure) | `html=1;whiteSpace=wrap;`, label `name : Type`, child of the component | 110 × 50 |
| Artifact | `html=1;align=center;verticalAlign=middle;dashed=0;whiteSpace=wrap;`, label `«artifact»<br><br><b>Name</b>` | 180 × 60 |

From `Sidebar-UML25.js`, except the UML 1 look, the assembly and socket shapes and the part
(`Sidebar.js`).

## Edges

| Relationship | Style |
|---|---|
| Provided interface (ball at the loose end) | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=oval;endFill=0;endSize=8;` |
| Required interface (socket at the loose end) | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=halfCircle;endFill=0;endSize=2;` |
| Assembly or delegation connector | `endArrow=none;html=1;rounded=0;align=center;verticalAlign=top;endFill=0;labelBackgroundColor=none;` |
| Component realization | `endArrow=block;startArrow=none;endFill=0;startFill=0;endSize=8;html=1;verticalAlign=bottom;dashed=1;labelBackgroundColor=none;` |
| Dependency, `«use»`, `«manifest»` | `endArrow=open;html=1;rounded=0;align=center;verticalAlign=bottom;dashed=1;endFill=0;labelBackgroundColor=none;` |

From `Sidebar-UML25.js`. The interface name is the edge's label, at the loose end.

## Layout

Components left to right in the order requests travel; a provided ball faces the socket that
uses it, and the two meet in one assembly shape when they are joined. Ports sit on the
border, half in, half out: a child of the component at a relative position (`x="1"` for the
right edge) with an offset of minus half the port's size. Parts go inside the component
below its name, connected port to port. 60 px between components leaves room for interface
names.

## Style

- Components and parts white with black text; the keyword above the bold name.
- The icon top right is enough: the `«component»` keyword may be left out with it.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- The core Component template's label is `«Annotation»`. Replace it with `«component»` or
  remove it.
- The core component has `dropTarget=0`: shapes dragged onto it in the editor don't nest.
  For parts inside, set the parts' `parent` in XML, or add `container=1;`.
- `module` and `component` are both registered shapes (`Shapes.js`). `module` puts its two
  tabs near the top, `component` at 30 % and 70 % of the height; both read as the icon.
- The UML25 socket (`endSize=2`) is small; the core lollipop template uses
  `endArrow=halfCircle;endFill=0;endSize=6;`. Pick one size per diagram.
