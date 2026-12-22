# UML deployment diagram

Where the software runs: nodes, devices and execution environments as 3D boxes, the
artifacts deployed on them, and the communication paths between them.
What the diagram means, and its rules: [modeling › uml › deployment](skill://drawio/modeling/uml/references/deployment.md).

## Shapes

| Thing | Style | Size |
|---|---|---|
| Node, device, execution environment | `verticalAlign=top;align=center;shape=cube;size=10;direction=south;html=1;boundedLbl=1;spacingLeft=5;whiteSpace=wrap;`, label `«device»<br><b>Name</b>` | 100 × 80 |
| Node that holds other nodes or artifacts | `verticalAlign=top;align=left;shape=cube;size=10;direction=south;fontStyle=0;html=1;boundedLbl=1;spacingLeft=5;whiteSpace=wrap;` | 130 × 140 or more |
| Node instance (name underlined) | `verticalAlign=top;align=left;spacingTop=8;spacingLeft=2;spacingRight=12;shape=cube;size=10;direction=south;fontStyle=4;html=1;whiteSpace=wrap;`, label `name : Type` | 180 × 120 |
| Artifact | `html=1;align=center;verticalAlign=middle;dashed=0;whiteSpace=wrap;`, label `«artifact»<br><br><b>Name</b>` | 180 × 60 |
| Deployment specification | the same, label `«deployment spec»<br><br><b>Name</b>` | 180 × 60 |
| Component deployed on a node | the component of [uml-component.md](uml-component.md) | 180 × 90 |
| Note | `shape=note2;boundedLbl=1;whiteSpace=wrap;html=1;size=25;verticalAlign=top;align=center;` | 120 × 60 |

From `Sidebar-UML25.js` (nodes, artifact, deployment spec, note) and `Sidebar.js` (the core
Block, which is the underlined node instance).

Nested nodes, from the UML25 Deployment template: the inner node is a child of the outer one,
placed under the outer one's name.

```xml
<mxCell id="srv" value="«device»&lt;br&gt;&lt;b&gt;app-server&lt;/b&gt;" style="verticalAlign=top;align=left;shape=cube;size=10;direction=south;fontStyle=0;html=1;boundedLbl=1;spacingLeft=5;whiteSpace=wrap;" vertex="1" parent="1">
  <mxGeometry x="40" y="40" width="240" height="180" as="geometry"/>
</mxCell>
<mxCell id="jvm" value="«executionEnvironment»&lt;br&gt;&lt;b&gt;JVM&lt;/b&gt;" style="verticalAlign=top;align=center;shape=cube;size=10;direction=south;html=1;boundedLbl=1;spacingLeft=5;whiteSpace=wrap;" vertex="1" parent="srv">
  <mxGeometry x="10" y="60" width="200" height="100" as="geometry"/>
</mxCell>
```

## Edges

| Relationship | Style |
|---|---|
| Communication path | `edgeStyle=none;html=1;endArrow=none;verticalAlign=bottom;` |
| … routed at right angles | `endArrow=none;html=1;edgeStyle=orthogonalEdgeStyle;` |
| Deployment, label `«deploy»`, artifact to node | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=open;endFill=0;dashed=1;` |
| Manifestation, label `«manifest»`, artifact to component | the same |
| Dependency between artifacts | `endArrow=open;html=1;rounded=0;align=center;verticalAlign=bottom;dashed=1;endFill=0;labelBackgroundColor=none;` |

From `Sidebar-UML25.js` (deploy, dependency), `Sidebar-Sysml.js` (communication path) and
`Sidebar.js` (orthogonal association). Multiplicities on a communication path are edge-label
children, as on the [class page](uml-class.md).

## Layout

Nodes left to right by tier (client, server, database), or top to bottom by layer. A node
inside another is its child, starting below the parent's name (about 50 px down) and 10 px
in from its front face. Artifacts sit inside the node they are deployed on; that is the
deployment, and a `«deploy»` arrow is then not needed. Communication paths run between the
outer nodes, 80–100 px apart.

## Style

- Nodes are white cubes with the keyword above the bold name; an instance underlines
  `name : Type` (`fontStyle=4`).
- Draw the cube with `direction=south`, so the depth faces show on top and to the right.
- Artifacts are plain rectangles with `«artifact»`; keep them smaller than their node.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- Every cube in the UML palettes has `direction=south`. Without it `shape=cube` draws its
  depth faces on the top and left (`Shapes.js`), not the UML top and right.
- `shape=cube` defaults to a 20 px depth; the palettes set `size=10`. The depth lies inside
  the bounds. `boundedLbl=1` keeps the label
  on the front face; children placed at `y` < 10 sit on the top face.
- The core "Block" template is this underlined cube with the label `Block`. It is a node
  instance in UML, not a SysML block ([sysml.md](sysml.md)).
