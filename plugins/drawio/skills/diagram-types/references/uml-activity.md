# UML activity diagram

What is done in what order: actions joined by control and object flows, with decisions,
forks, partitions and the objects passed between steps.
What the diagram means, and its rules: [modeling › uml › activity](skill://drawio/modeling/uml/references/activity.md).

## Shapes

| Thing | Style | Size |
|---|---|---|
| Action | `html=1;align=center;verticalAlign=middle;rounded=1;absoluteArcSize=1;arcSize=10;dashed=0;whiteSpace=wrap;roundedPerimeter=1;` | 140 × 40 |
| Call behavior action (rake) | `shape=mxgraph.uml25.behaviorAction;html=1;rounded=1;absoluteArcSize=1;arcSize=10;align=left;spacingLeft=5;whiteSpace=wrap;` | 190 × 60 |
| Send signal action | `html=1;shape=mxgraph.infographic.ribbonSimple;notch1=0;notch2=20;align=center;verticalAlign=middle;fontSize=14;fontStyle=0;fillColor=#FFFFFF;whiteSpace=wrap;` | 160 × 40 |
| Accept event action | `html=1;shape=mxgraph.infographic.ribbonSimple;notch1=20;notch2=0;align=center;verticalAlign=middle;fontSize=14;fontStyle=0;fillColor=#FFFFFF;flipH=0;spacingRight=0;spacingLeft=14;whiteSpace=wrap;` | 170 × 40 |
| Wait time (hourglass) | `shape=collate;html=1;` with the label below: add `verticalLabelPosition=bottom;verticalAlign=top;` | 40 × 40 |
| Initial node | `ellipse;fillColor=strokeColor;html=1;` | 30 × 30 |
| Activity final | `ellipse;html=1;shape=endState;fillColor=strokeColor;` | 30 × 30 |
| Flow final | `shape=sumEllipse;perimeter=ellipsePerimeter;html=1;backgroundOutline=1;` | 30 × 30 |
| Decision / merge | `rhombus;` | 30 × 30 |
| Fork / join | `html=1;points=[];perimeter=orthogonalPerimeter;fillColor=strokeColor;` (swap to 80 × 5 for a flow running down) | 5 × 80 |
| Object node | `html=1;align=center;verticalAlign=middle;rounded=0;absoluteArcSize=1;arcSize=10;dashed=0;whiteSpace=wrap;`, label `name: Type<br>[state]` | 140 × 60 |
| Input pin / output pin | `shape=mxgraph.uml25.inputPin;html=1;points=[[0,0.5],[1,0.5]];` / the same with `flipH=1;` | 30 × 30 |
| Interruptible region | `html=1;align=center;verticalAlign=top;rounded=1;absoluteArcSize=1;arcSize=20;dashed=1;whiteSpace=wrap;roundedPerimeter=1;` | 200 × 100 |
| Expansion region | `html=1;dashed=1;rounded=1;absoluteArcSize=1;arcSize=20;verticalAlign=top;align=left;spacingTop=20;spacingLeft=20;whiteSpace=wrap;roundedPerimeter=1;`, label `«iterative»` | 300 × 300 |
| … expansion node | four 20 × 20 children in a row, each `resizeWidth=0;resizeHeight=0;points=[[0,0],[0.5,0],[1,0]];html=1;`, straddling the region's edge | 80 × 20 |
| Activity frame | `shape=umlFrame;whiteSpace=wrap;html=1;pointerEvents=0;recursiveResize=0;container=1;collapsible=0;width=160;`, label `act Name` | the whole diagram |
| Pre/postcondition note | `shape=note2;boundedLbl=1;whiteSpace=wrap;html=1;size=25;verticalAlign=top;align=left;spacingLeft=5;` | 160 × 60 |

From `Sidebar-UML25.js`. The partitions below are from `Sidebar.js` (Container palette).

Partitions (swimlanes), each a container whose actions are its children:

| Lanes run | Style |
|---|---|
| Left to right, name on the left | `swimlane;swimlaneCorners=1;horizontal=0;whiteSpace=wrap;html=1;` |
| Top to bottom, name on top | `swimlane;swimlaneCorners=1;whiteSpace=wrap;html=1;` |

## Edges

| Flow | Style |
|---|---|
| Control flow | `edgeStyle=orthogonalEdgeStyle;html=1;verticalAlign=bottom;endArrow=open;endSize=8;` |
| Object flow (pin to pin) | the same |
| Guard | the edge's label `[condition]`, or a child at the source end: `resizable=0;html=1;align=left;verticalAlign=bottom;labelBackgroundColor=none;` at `x="-1"` |
| Interrupting edge (zig-zag) | `shape=mxgraph.lean_mapping.electronic_info_flow_edge;html=1;` |

From `Sidebar.js` (flow, with its red stroke taken out) and `Sidebar-UML25.js` (guard label,
interrupting edge).

## Layout

One main path, top to bottom or left to right: start at the top or left, final node at the
other end. Decisions branch sideways and the branches meet again at a merge. A fork's
outgoing flows leave the bar side by side; a join collects them on one bar. 40 px between
nodes along the flow. With partitions, make the lanes children of one pool (as on the
[BPMN page](bpmn.md)) and each action a child of its lane, so it moves with the lane. Pins
straddle the action's edge on the side the flow comes from or goes to.

## Style

- Actions white with black text and round corners; object nodes square-cornered.
- Initial, final and fork bars filled with the line colour (`fillColor=strokeColor`), so they
  follow any stroke colour change.
- Wrap the diagram in an `act` frame when it names the activity.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- The core palette (`Sidebar.js`) draws activities in red lines on yellow
  (`strokeColor=#ff0000`, `fillColor=#ffffc0`) on every node and edge. Take both out, or use
  the UML25 styles.
- The core Fork/Join is `shape=line;html=1;strokeWidth=6;` 200 × 10: a thick line in a taller
  box. Flows attach to the box. The UML25 bar above is a filled rectangle.
- The UML25 Activity Partition is a `shape=table` grid. Actions can't be children of its
  cells in a useful way; use swimlanes.
- `sumEllipse` is both Flow Final and the state machine Exit Point in `Sidebar-UML25.js`.
- The send and accept action ribbons set `fontSize=14` and `fillColor=#FFFFFF`. Drop both to
  match the other nodes.
