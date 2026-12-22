# UML sequence diagram

Which messages pass between participants, in time order: lifelines side by side, messages
top to bottom, fragments for branches and loops.
What the diagram means, and its rules: [modeling › uml › sequence](skill://drawio/modeling/uml/references/sequence.md).

## Shapes

Lifeline, 100 × 300. A container: its activation bars, destruction and state invariants are
its children. From `Sidebar.js` (`addUmlPalette`):

```
shape=umlLifeline;perimeter=lifelinePerimeter;whiteSpace=wrap;html=1;container=1;dropTarget=0;collapsible=0;recursiveResize=0;outlineConnect=0;portConstraint=eastwest;newEdgeStyle={"edgeStyle":"sequenceEdgeStyle","libavoidRouting":0,"curved":0,"rounded":0};
```

In XML the quotes in `newEdgeStyle` are written `&quot;`. The head is 40 high (`size=40`
in `Shapes.js`); `lifelineMirror=1` repeats the head at the foot.

Activation bar, 10 × 80, child of its lifeline at `x` = (lifeline width − 10) / 2:

```
html=1;points=[[0,0,0,0,5],[0,1,0,0,-5],[1,0,0,0,5],[1,1,0,0,-5]];perimeter=orthogonalPerimeter;outlineConnect=0;targetShapes=umlLifeline;portConstraint=eastwest;newEdgeStyle={"edgeStyle":"sequenceEdgeStyle","libavoidRouting":0,"curved":0,"rounded":0};
```

| Thing | Style | Size |
|---|---|---|
| Actor, boundary, entity, control lifeline | the lifeline plus `participant=umlActor;` (or `umlBoundary`, `umlEntity`, `umlControl`) | 20, 50, 40, 40 wide × 300 |
| Destruction (X) | `shape=umlDestroy;whiteSpace=wrap;html=1;strokeWidth=3;targetShapes=umlLifeline;`, child of the lifeline, centred on its line at the bottom | 30 × 30 |
| `sd` frame | `shape=umlFrame;whiteSpace=wrap;html=1;pointerEvents=0;recursiveResize=0;container=1;collapsible=0;width=160;` label `sd Name` | 340 × 180 or more |
| Combined fragment | the frame with `width=50;`, label `alt`, `opt`, `loop`, `par`, `break` | 290 × 250 |
| … operand separator | `line;strokeWidth=1;dashed=1;labelPosition=center;verticalLabelPosition=bottom;align=left;verticalAlign=top;spacingLeft=20;spacingTop=15;html=1;whiteSpace=wrap;`, child of the fragment, full width, label `[else]` | width × 10 |
| … first guard | `text;html=1;`, child at 20, 40, label `[condition]` | 100 × 20 |
| Interaction use | the frame with `width=50;`, label `ref`, and a child `text;align=center;html=1;` naming the interaction | 260 × 120 |
| State invariant | `rounded=1;dashed=0;point=[];connectable=0;targetShapes=umlLifeline;html=1;`, child of the lifeline | 80 × 30 |
| Continuation | `rounded=1;dashed=0;whiteSpace=wrap;html=1;roundedPerimeter=1;` across the lifelines | 160 × 30 |
| Note | `shape=note2;boundedLbl=1;whiteSpace=wrap;html=1;size=25;verticalAlign=top;align=center;` | 120 × 60 |

From `Sidebar.js` (lifelines, bar, destruction) and `Sidebar-UML25.js` (frames, fragments,
invariant, continuation). The frame's `width` and `height` size its name tab (60 × 30 by
default, `Shapes.js`).

## Edges

Every message carries `edgeStyle=sequenceEdgeStyle;libavoidRouting=0;curved=0;rounded=0;`
after its own style. Draw it between activation bars, or lifelines when there is no bar.

| Message | Style before the routing keys |
|---|---|
| Synchronous call | `html=1;verticalAlign=bottom;endArrow=block;` and, into the top of a bar, `entryX=0;entryY=0;entryDx=0;entryDy=5;` |
| Reply | `html=1;verticalAlign=bottom;endArrow=open;dashed=1;endSize=8;` and, out of the bottom of a bar, `exitX=0;exitY=1;exitDx=0;exitDy=-5;` |
| Asynchronous call or signal | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=open;endFill=0;` |
| Create (to the new lifeline's head) | `html=1;verticalAlign=bottom;labelBackgroundColor=none;endArrow=open;endFill=0;dashed=1;` |
| Found | `html=1;verticalAlign=bottom;startArrow=oval;startFill=1;endArrow=block;startSize=8;`, source a loose point |
| Self call | `html=1;align=left;spacingLeft=2;endArrow=block;`, both ends on one lifeline, two waypoints |
| Lost | `edgeStyle=none;html=1;endArrow=sysMLLost;endSize=12;verticalAlign=bottom;`, target a loose point |
| Duration constraint | `endArrow=open;html=1;endSize=12;startArrow=open;startSize=14;startFill=0;edgeStyle=orthogonalEdgeStyle;align=center;verticalAlign=bottom;endFill=0;`, label `{d..3*d}` |

From `Sidebar.js`, `Sidebar-UML25.js` (asynchronous, create, duration) and
`Sidebar-Sysml.js` (lost). For a call into the right side of a bar, use `entryX=1`, as the
core Callback entry does.

## Layout

Lifeline heads in one row at the same `y`, 40–60 px apart (the sidebar packs them 20 apart,
too tight for message labels). Messages run down the page 30–40 px apart. A message enters a
bar 5 px below its top and the reply leaves 5 px above its bottom, which is what the pinned
`entryDy=5` and `exitDy=-5` do. A self call leaves at its first waypoint's `y` and returns at
the second's, as far out as the first waypoint's `x` (30 px in the sidebar). Put the
lifelines and fragments inside the `sd` frame as its children, with the heads at least 40 px
below its top so the name tab stays clear. Fragments span the lifelines they cover.

## Style

- Lifelines and frames black on white. Activation bars white or light grey.
- Frame labels are the operator only: `sd Name`, `alt`, `loop`, `ref`. Guards in `[ ]`.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- `newEdgeStyle` on the lifeline only styles edges drawn by hand in the editor. A message
  written in XML needs `edgeStyle=sequenceEdgeStyle` in its own style.
- Without a pinned end or a waypoint, a message between two floating ends sits halfway
  between their centres (`Shapes.js`, `SequenceMessage`). Pin the ends or give it one
  waypoint at the `y` you want.
- With `participant=` set, the lifeline draws only the icon, no head box.
- The core Frame (`shape=umlFrame;whiteSpace=wrap;html=1;pointerEvents=0;`) is not a
  container: lifelines dropped on it don't move with it. Use the UML25 frame above.
- The core Return and UML25 Create are both dashed with an open head. Only the target (an
  existing bar, or a new lifeline's head) tells them apart.
