# Style by diagram type

What is specific to the look of each kind of diagram, on top of the
[style](../SKILL.md) skill's rules. Each section is a summary; the kind's page in
[diagram-types](../../diagram-types/SKILL.md) has the shapes, styles and layout, and
links on to what the diagram means.

## Processes

### BPMN

Events, gateways and data objects stay monochrome: their shape is their kind. Colour,
if used, marks the system or lane, as in the worked example in
[palettes](palettes.md). The one end that stops everything gets `strokeWidth=3`, and may
be the diagram's one emphasis colour, with its own key entry. Outside labels need
`labelWidth`. Left to right, no crossing flows. Before handing it over, `check.py --bpmn` in
the [xml](../../xml/SKILL.md) skill: the PNG doesn't show a missing flow.
Page: [bpmn](../../diagram-types/references/bpmn.md).

### Flowchart

Monochrome by default; never colour decisions and steps by kind. If colour is used, it
marks one thing, such as each step's owner, with a key. One flow direction.
Page: [flowchart](../../diagram-types/references/flowchart.md).

## UML and SysML

Notation diagrams: shape and line style carry the meaning, so keep them black on white and
use colour, if at all, for one thing outside the notation, with a key.

### UML class

White boxes, bold centred name. `fontStyle` adds up (1 bold, 2 italic, 4 underline): abstract
is 3, static is 4. Keyword headers (`«interface»`) use `fontStyle=0`.
Page: [uml-class](../../diagram-types/references/uml-class.md).

### UML use case

The subject's outline has no fill and its name top left. Keep actor names short, or give them
`labelWidth`.
Page: [uml-use-case](../../diagram-types/references/uml-use-case.md).

### UML sequence

Lifelines and frames black on white; activation bars white or light grey. Frame tabs carry
only `sd`, `alt`, `ref` and the like.
Page: [uml-sequence](../../diagram-types/references/uml-sequence.md).

### UML activity

draw.io's core palette gives some nodes a red stroke and a yellow fill: remove them. Initial,
final and fork nodes are solid: `fillColor=strokeColor`.
Page: [uml-activity](../../diagram-types/references/uml-activity.md).

### UML state machine

Rounded white states; pseudostates solid with `fillColor=strokeColor`; an `stm` frame.
Page: [uml-state-machine](../../diagram-types/references/uml-state-machine.md).

### UML component and deployment

The keyword sits above the bold name. Node cubes are `direction=south;size=10`.
Pages: [uml-component](../../diagram-types/references/uml-component.md),
[uml-deployment](../../diagram-types/references/uml-deployment.md).

### SysML

The kind goes bold in the frame tab, its width set by `labelX`. Thin compartment dividers
(`strokeWidth=0.25`) and small italic compartment names. One line weight: the sidebar mixes
1, 2 and 3.
Page: [sysml](../../diagram-types/references/sysml.md).

## Architecture

### ArchiMate

The layer fills are the notation's convention and stay. Anything more needs a stroke
weight or a label, not a second colour meaning.
Page: [archimate](../../diagram-types/references/archimate.md).

### System and cloud architecture

Vendor icons keep the vendor's colours. Group boxes stay unfilled. Colour, if any, marks
the trust zone, account or team, with a key.
Page: [architecture](../../diagram-types/references/architecture.md).

### Kubernetes

Don't recolour the icons. Namespace and cluster boxes pale or unfilled; an environment or
team colour goes on the boxes.
Page: [kubernetes](../../diagram-types/references/kubernetes.md).

## Free-form

### Mind map

One colour per main branch, text dark on each tint.
Page: [mindmap](../../diagram-types/references/mindmap.md).

### Floor plan

Colour means the surface or material, with a key. Walls and fixtures in the default dark
stroke.
Page: [floorplan](../../diagram-types/references/floorplan.md).

### Illustration

Colour is the art; the one-meaning rule doesn't apply. Text still needs 4.5:1.
Page: [illustration](../../diagram-types/references/illustration.md).
