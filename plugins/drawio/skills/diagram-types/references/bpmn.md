# BPMN

Business processes in BPMN 2.0: Pools and Lanes, Tasks, Events and Gateways joined by
Sequence and Message Flows. What a BPMN diagram must *mean* (which event goes where, when
a gateway is needed, what the terms are) is in the `modeling` plugin's
[bpmn skill](skill://drawio/modeling/bpmn/SKILL.md). Read it before drawing anything
beyond a sketch. This page is only how to draw BPMN in draw.io. No import needed: the
styles make the editor load the library. From `Sidebar-BPMN.js`.

## Shapes

Events: 50 × 50. Base, then `<outline>;symbol=<symbol>;`:

```
points=[[0.145,0.145,0],[0.5,0,0],[0.855,0.145,0],[1,0.5,0],[0.855,0.855,0],[0.5,1,0],[0.145,0.855,0],[0,0.5,0]];shape=mxgraph.bpmn.event;html=1;verticalLabelPosition=bottom;labelBackgroundColor=#ffffff;verticalAlign=top;align=center;perimeter=ellipsePerimeter;outlineConnect=0;aspect=fixed;outline=
```

| BPMN position | `outline` |
|---|---|
| Start (top level, or interrupting event sub-process start) | `standard`. `eventInt`, which the sidebar uses for Error, Escalation and Compensation starts, draws exactly the same solid circle |
| Start, non-interrupting | `eventNonint` |
| Intermediate catch | `catching` |
| Intermediate throw | `throwing` |
| Boundary, interrupting | `boundInt` |
| Boundary, non-interrupting | `boundNonint` |
| End | `end` |

`symbol`: `general` (None), `message`, `timer`, `escalation`, `conditional`, `link`,
`error`, `cancel`, `compensation`, `signal`, `multiple`, `parallelMultiple`,
`terminate`. A None End Event is `end;symbol=general;`. Throw and end outlines fill
the marker by themselves.

Gateways: 50 × 50. Base, then the type:

```
points=[[0.25,0.25,0],[0.5,0,0],[0.75,0.25,0],[1,0.5,0],[0.75,0.75,0],[0.5,1,0],[0.25,0.75,0],[0,0.5,0]];shape=mxgraph.bpmn.gateway2;html=1;verticalLabelPosition=bottom;labelBackgroundColor=#ffffff;verticalAlign=top;align=center;perimeter=rhombusPerimeter;outlineConnect=0;outline=
```

| Gateway | After the base |
|---|---|
| Exclusive, with `X` | `none;symbol=none;gwType=exclusive;` |
| Exclusive, no marker | `none;symbol=none;` |
| Inclusive | `end;symbol=general;` |
| Parallel | `none;symbol=none;gwType=parallel;` |
| Complex | `none;symbol=none;gwType=complex;` |
| Event-Based | `catching;symbol=multiple;` |
| Event-Based, starts the process (exclusive) | `standard;symbol=multiple;` |
| Event-Based, starts the process (parallel) | `standard;symbol=parallelMultiple;` |

Activities: 120 × 80. Base, then the parts you need:

```
points=[[0.25,0,0],[0.5,0,0],[0.75,0,0],[1,0.25,0],[1,0.5,0],[1,0.75,0],[0.75,1,0],[0.5,1,0],[0.25,1,0],[0,0.75,0],[0,0.5,0],[0,0.25,0]];shape=mxgraph.bpmn.task2;whiteSpace=wrap;rectStyle=rounded;size=10;html=1;container=1;expand=0;collapsible=0;
```

| Part | Key |
|---|---|
| Task type | `taskMarker=` `abstract` (None), `service`, `send`, `receive`, `user`, `manual`, `businessRule`, `script` |
| Collapsed Sub-Process (`+`) | `taskMarker=abstract;isLoopSub=1;` |
| Expanded Sub-Process | `taskMarker=abstract;` at 180 × 100 or larger, plus `verticalAlign=top;align=left;spacingLeft=5;`, with its children's `parent` set to it |
| Call Activity (thick border) | `bpmnShapeType=call;` |
| Transaction (double border) | `taskMarker=abstract;bpmnShapeType=transaction;` |
| Event Sub-Process (dotted) | `taskMarker=abstract;bpmnShapeType=subprocess;outline=<eventInt or eventNonint>;symbol=<trigger>;` (collapsed adds `isLoopSub=1;`) |
| Loop | `isLoopStandard=1;` |
| Multi-instance | `isLoopMultiParallel=1;` or `isLoopMultiSeq=1;` |
| Compensation | `isLoopComp=1;` |
| Ad-hoc | `isAdHoc=1;` |

Data and artifacts:

| Thing | Style | Size |
|---|---|---|
| Data Object | `shape=mxgraph.bpmn.data2;labelPosition=center;verticalLabelPosition=bottom;align=center;verticalAlign=top;size=15;html=1;` | 40 × 60 |
| … collection, input, output | add `isCollection=1;`, `bpmnTransferType=input;` or `bpmnTransferType=output;` | |
| Data Store | `shape=datastore;html=1;labelPosition=center;verticalLabelPosition=bottom;align=center;verticalAlign=top;` | 100 × 100 in the sidebar; 60 × 60 reads fine |
| Text Annotation | `html=1;shape=mxgraph.flowchart.annotation_2;align=left;labelPosition=right;` | 50 × 100 |
| Group | `rounded=1;arcSize=10;dashed=1;fillColor=none;dashPattern=8 3 1 3;strokeWidth=2;whiteSpace=wrap;html=1;` | any |
| Conversation | `shape=mxgraph.bpmn.conversation2;perimeter=hexagonPerimeter2;whiteSpace=wrap;html=1;aspect=fixed;bpmnConversationType=conv;` (`call` for a Call Conversation, add `isLoopSub=1;` for a Sub-Conversation) | 70 × 60 |

Pool with Lanes (name on the left, lanes stacked): a Pool vertex with
`swimlane;swimlaneCorners=1;html=1;childLayout=stackLayout;resizeParent=1;resizeParentMax=0;horizontal=0;startSize=20;horizontalStack=0;whiteSpace=wrap;`,
and each Lane a child with `swimlane;swimlaneCorners=1;html=1;startSize=20;horizontal=0;`
at `x=20`, as wide as the Pool minus 20.

Black-box Pool (a participant whose process isn't shown, the target of Message
Flows): `swimlane;swimlaneCorners=1;html=1;horizontal=0;startSize=20;collapsible=0;whiteSpace=wrap;`,
about 60 high, no children, as wide as the Pools around it. With `horizontal=0` the
name runs up the left band, so keep the label short or make the band wider
(`startSize=30`).

## Labels

Events, Gateways and Data Objects put their label below the shape
(`verticalLabelPosition=bottom`), and a 40–50 px wide shape wraps it into short lines.
Add `labelWidth=120;` (or wider) to give an outside label its own width. The key only
applies when the label isn't centred. Keep these labels to a few words: the name of
the event or the state, e.g. `Issue [awaiting response]`. Text inside Activities
wraps to the Task's width, so make the Task wider rather than the font smaller. 12 px
is the smallest font that reads at a normal zoom.

## Layout

Left to right inside each Pool, one Pool under another, Message Flows vertical
between them (§7.6 of the spec recommends flows at 90° to the sequence flow). Put
Tasks, Events and Gateways inside a Lane (`parent` = the Lane's id), so they move
with it. Give boundary events the Activity as `parent` and put them on its edge: a
position like `x=-25`, `y=55` on a 120 × 80 Task puts the event half outside the
bottom-left. Labels sit under Events and Gateways, inside Activities. An Event Sub-Process is an
Activity, so it sits inside one Lane like a Task, usually below the main flow of the
Lane whose role handles the event (the bpmn skill's `references/patterns.md`, "Lanes").
Export the page as PNG when it's drawn, and look at it.

## Edges

| Flow | Style |
|---|---|
| Sequence Flow | `edgeStyle=elbowEdgeStyle;fontSize=12;html=1;endArrow=blockThin;endFill=1;` |
| … conditional (from an Activity) | add `startArrow=diamondThin;startFill=0;endSize=6;startSize=10;` |
| … default | add `startArrow=dash;startFill=0;endSize=6;startSize=6;` |
| Message Flow | `dashed=1;dashPattern=8 4;endArrow=blockThin;endFill=1;startArrow=oval;startFill=0;endSize=6;startSize=4;html=1;` |
| Association | `edgeStyle=elbowEdgeStyle;fontSize=12;html=1;endFill=0;startFill=0;endSize=6;startSize=6;dashed=1;dashPattern=1 4;endArrow=none;startArrow=none;` |
| Data Association | the same with `endArrow=openThin;` |
| Conversation Link | `edgeStyle=elbowEdgeStyle;fontSize=12;html=1;shape=link;` |

The sidebar's Message Flow ends in a filled `blockThin` arrowhead. The spec's is open
(unfilled). For a stricter drawing, use `endFill=0`.

## Style

Events, Gateways and Data Objects keep draw.io's monochrome default: shape tells their kind.
Colour, if any, marks the system or the Lane, as in the worked example in the style skill's
[palettes](../../style/references/palettes.md). Mark the one end that stops everything with a
heavier stroke (`strokeWidth=3`), not colour alone; a colour on it as well is the diagram's
one emphasis and gets its own key entry. Give outside labels `labelWidth`.

Everything else: the [style](../../style/SKILL.md) skill.

## Gotchas

- The sidebar's "Inclusive" gateway is `outline=end;symbol=general`: a thick circle
  inside the diamond. It is not a bug.
- `symbol=terminate` is the Terminate End Event. `symbol=terminate2`, which the
  sidebar's plain "End" uses, draws a plain None End Event.
- A Sequence Flow from one Pool into another draws without complaint in draw.io, but
  it is wrong BPMN. So does an End Event nothing flows into, when it sits right after the
  last Task: the PNG looks joined. Run `check.py --bpmn` from the [xml](../../xml/SKILL.md)
  skill on the page's XML, and check the rest against the bpmn skill's rules.
