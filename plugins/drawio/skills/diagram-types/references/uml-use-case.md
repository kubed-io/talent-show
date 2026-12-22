# UML use case diagram

What a system offers to the people and systems around it: actors, use cases, the subject
they belong to, and include, extend and generalization between them.
What the diagram means, and its rules: [modeling › uml › use case](skill://drawio/modeling/uml/references/use-case.md).

## Shapes

| Thing | Style | Size |
|---|---|---|
| Actor (stick figure) | `shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;` | 30 × 60 |
| Actor as a box | `html=1;align=center;verticalAlign=middle;dashed=0;whiteSpace=wrap;` with label `«actor»<br><br><b>Name</b>` | 160 × 70 |
| Use case | `ellipse;whiteSpace=wrap;html=1;` | 140 × 70 |
| Subject (system boundary) | `shape=rect;html=1;verticalAlign=top;fontStyle=1;whiteSpace=wrap;align=center;` | as large as its use cases need |
| Use case with extension points | container `shape=ellipse;perimeter=ellipsePerimeter;container=1;horizontal=1;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;html=1;dashed=0;collapsible=0;` (children below) | 180 × 120 |
| Extend condition note | `shape=note2;boundedLbl=1;whiteSpace=wrap;html=1;size=25;verticalAlign=top;align=left;spacingLeft=5;` with a 25-high child `resizeWidth=1;part=1;strokeColor=none;fillColor=none;align=left;spacingLeft=5;whiteSpace=wrap;html=1;` holding `condition: {…}` | 140 × 60 |
| Note anchor | edge `endArrow=none;html=1;edgeStyle=none;dashed=1;` | |

From `Sidebar.js` (actor, use case), `Sidebar-UML25.js` (actor box, extension points,
extend note) and `Sidebar-Sysml.js` (subject, note anchor).

The children of the use case with extension points, each `parent` = the ellipse:

| Child | Style | Geometry |
|---|---|---|
| Name | `html=1;strokeColor=none;fillColor=none;align=center;verticalAlign=middle;rotatable=0;whiteSpace=wrap;` | 0, 0, 180 × 30 |
| Divider | `line;strokeWidth=1;fillColor=none;rotatable=0;labelPosition=right;points=[];portConstraint=eastwest;dashed=0;resizeWidth=1;` | 9, 30, 162 × 10 |
| `extension points` | `text;html=1;align=center;verticalAlign=middle;rotatable=0;fillColor=none;strokeColor=none;whiteSpace=wrap;` | 0, 40, 180 × 30 |
| One point per line | `text;html=1;align=left;verticalAlign=middle;rotatable=0;spacingLeft=25;fillColor=none;strokeColor=none;whiteSpace=wrap;` | 0, 70, 180 × 30 |

## Edges

| Relationship | Style |
|---|---|
| Association (actor to use case) | `edgeStyle=none;html=1;endArrow=none;verticalAlign=bottom;` |
| Include, label `«include»`, from the base use case | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=open;endFill=0;dashed=1;` |
| Extend, label `«extend»`, from the extending use case | the same style |
| Generalization (actor or use case) | `endArrow=block;endSize=16;endFill=0;html=1;` |

From `Sidebar-UML25.js` (include, extend), `Sidebar.js` (generalization) and
`Sidebar-Sysml.js` (association, which it calls Communication Path).

## Layout

The subject is a rectangle with its use cases inside: give each use case the subject as
`parent` so they move with it. Use cases stack top to bottom, 30–40 px apart. Primary actors
stand outside on the left, secondary actors (other systems) on the right, level with the use
cases they touch. Included and extending use cases go beside or below their base. Keep
association lines straight (`edgeStyle=none`): they cross less than elbows here.

## Style

- Actors and use cases black on white; the subject a plain outline with no fill colour that
  would hide the ellipses.
- The spec puts the subject's name top left: add `align=left;spacingLeft=10;` to the subject.
- The actor's label sits under the figure and wraps at its 30 px width: keep names short, or
  add `labelWidth=100;`.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- Include and Extend share one style in `Sidebar-UML25.js`; only the label tells them apart,
  and the direction is opposite. Check every arrow against the modeling page.
- The SysML palette's Extend is `startArrow=open;endArrow=none`: the arrowhead sits at the
  source. Copied, it makes the extended case the edge's source, the reverse of the model.
  Use the UML25 style.
- The core Generalization template is labelled `Extends`, which reads like `«extend»`. Clear
  the label.
- A use case is a plain `ellipse`: long names wrap inside it. Widen the ellipse rather than
  shrink the font.
