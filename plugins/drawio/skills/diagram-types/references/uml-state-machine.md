# UML state machine diagram

Which states one object or system goes through, and which events move it between them:
states, pseudostates and labelled transitions, nested in composite states and regions.
What the diagram means, and its rules: [modeling › uml › state machine](skill://drawio/modeling/uml/references/state-machine.md).

## Shapes

| Thing | Style | Size |
|---|---|---|
| Simple state | `shape=rect;rounded=1;html=1;whiteSpace=wrap;align=center;roundedPerimeter=1;` | 100 × 40 |
| State list | the same, label `State1, State2` | 120 × 40 |
| Composite state (name on top, substates inside) | `html=1;align=center;verticalAlign=top;rounded=1;absoluteArcSize=1;arcSize=10;dashed=0;whiteSpace=wrap;roundedPerimeter=1;` and `container=1;`, substates as children | 300 × 200 or more |
| Region divider | `line;strokeWidth=1;direction=south;html=1;dashed=1;dashPattern=20 20;` (drop `direction=south` for regions stacked top to bottom), child of the composite state | 10 × the state's height |
| Submachine state | `shape=umlState;rounded=1;verticalAlign=top;spacingTop=5;umlStateSymbol=collapseState;absoluteArcSize=1;arcSize=10;html=1;whiteSpace=wrap;points=[[0.5,0,0],[0.5,1,0],[0,0.5,0],[1,0.5,0],[0,0,0,2.93,2.93],[1,0,0,-2.93,2.93],[1,1,0,-2.93,-2.93],[0,1,0,2.93,-2.93]];`, label `name : Machine` | 140 × 60 |
| Submachine with entry / exit point reference | `shape=umlState;rounded=1;verticalAlign=middle;align=center;absoluteArcSize=1;arcSize=10;umlStateConnection=connPointRefEntry;boundedLbl=1;whiteSpace=wrap;html=1;points=[[0.5,0,0,5,0],[0.5,1,0,5,0],[0,0.5,0],[1,0.5,0],[0,0,0,12.93,2.93],[1,0,0,-2.93,2.93],[1,1,0,-2.93,-2.93],[0,1,0,12.93,-2.93]];` (`connPointRefExit` for an exit) | 140 × 50 |
| Initial | `ellipse;fillColor=strokeColor;html=1;` | 30 × 30 |
| Final state | `ellipse;html=1;shape=endState;fillColor=strokeColor;` | 30 × 30 |
| Shallow / deep history | `ellipse;html=1;` with label `H` / `H*` | 30 × 30 |
| Entry point | `ellipse;` on the state's border | 30 × 30 |
| Exit point | `shape=sumEllipse;perimeter=ellipsePerimeter;html=1;backgroundOutline=1;` on the border | 30 × 30 |
| Junction | `ellipse;fillColor=strokeColor;html=1;` | 20 × 20 |
| Choice | `rhombus;` | 30 × 30 |
| Fork / join | `html=1;points=[];perimeter=orthogonalPerimeter;fillColor=strokeColor;` | 5 × 80 |
| Terminate | `shape=umlDestroy;html=1;` | 30 × 30 |
| `stm` frame | `shape=umlFrame;whiteSpace=wrap;html=1;pointerEvents=0;recursiveResize=0;container=1;collapsible=0;width=160;`, label `stm Name` | the whole diagram |

From `Sidebar-UML25.js`; simple state and state list from `Sidebar-Sysml.js`.

State with compartments (internal behaviours, internal transitions), a stacked container:

```
swimlane;swimlaneCorners=1;fontStyle=4;align=center;verticalAlign=top;childLayout=stackLayout;horizontal=1;startSize=60;horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;html=1;rounded=1;absoluteArcSize=1;arcSize=50;whiteSpace=wrap;
```

with `fontStyle=0;startSize=30;` for a one-line name. Each `entry / …`, `do / …`, `exit / …`
line is a 25-high child `fillColor=none;strokeColor=none;align=left;verticalAlign=middle;spacingLeft=5;whiteSpace=wrap;html=1;`,
compartments split by the class divider (see [uml-class.md](uml-class.md)).

## Edges

| Transition | Style |
|---|---|
| Transition, label `trigger [guard] / effect` | `endArrow=open;html=1;rounded=0;align=center;verticalAlign=bottom;endFill=0;labelBackgroundColor=none;` |
| … routed at right angles | `edgeStyle=orthogonalEdgeStyle;html=1;verticalAlign=bottom;endArrow=open;endSize=8;` |
| … through an entry or exit point | a child label `(via point)`: `resizable=0;html=1;align=center;verticalAlign=top;labelBackgroundColor=none;` |

From `Sidebar-UML25.js` and `Sidebar.js` (orthogonal, with its red stroke taken out).
An internal transition has no edge: it is a line in the state's compartment.

## Layout

The initial pseudostate top left, the flow running right or down, final states at the far
end. A self-transition loops outside the state: same source and target, two waypoints off
one side. Substates are children of their composite state, below its name. Orthogonal
regions sit side by side split by the dashed divider. Entry and exit points straddle the
border: a child of the state, its centre on the edge. 60–80 px between states leaves room
for transition labels.

## Style

- States white, round-cornered, black text. Pseudostates filled with the line colour
  (`fillColor=strokeColor`).
- Label every transition with its trigger; put the label above the line (`verticalAlign=bottom`).
- Frame the machine with `stm Name` when it has a name.
- Everything else: [the style skill](../../style/SKILL.md).

## Gotchas

- The core palette's state shapes (`Sidebar.js`) are red on yellow and its "Composite State"
  is not a container (`container=0`). Use the UML25 and SysML styles above.
- The UML25 state with compartments underlines its name (`fontStyle=4`) and has a 60-high
  header for three lines. Reset both for a plain state.
- `umlStateConnection` draws the entry/exit circle inside the left edge of the state, so its
  `points` shift by 10 px on that side (`12.93` in the source). Keep that `points` list.
- The SysML transition (`Sidebar-Sysml.js`) has `strokeWidth=3`. Drop it for UML.
- History states are plain ellipses with a text label; `H*` needs the asterisk in the label.
