---
name: diagram-types
description: "Use when drawing a recognisable kind of diagram in draw.io: BPMN, UML (class, use case, sequence, activity, state machine, component, deployment), SysML, ArchiMate, Kubernetes, cloud or system architecture, a flowchart, a mind map, a floor plan, or an illustration. Gives the draw.io shapes, exact style strings, layout and gotchas for that kind."
---

# Diagram types in draw.io

One page per kind of diagram: the draw.io shapes and the exact style strings that
render, how the kind is laid out, its edges, a short note on its style, and its
gotchas. Read the one page you need.

A page says how to *draw* the kind in draw.io, never what the diagram *means*. For
the meaning and the rules of a notation, each page links to its skill in the
`modeling` plugin, and that skill links back here under **Tools**.

| Kind | Page | What it means |
|---|---|---|
| BPMN process, collaboration | [bpmn](references/bpmn.md) | [modeling › bpmn](skill://drawio/modeling/bpmn/SKILL.md) |
| UML class | [uml-class](references/uml-class.md) | [modeling › uml › class](skill://drawio/modeling/uml/references/class.md) |
| UML use case | [uml-use-case](references/uml-use-case.md) | [modeling › uml › use case](skill://drawio/modeling/uml/references/use-case.md) |
| UML sequence | [uml-sequence](references/uml-sequence.md) | [modeling › uml › sequence](skill://drawio/modeling/uml/references/sequence.md) |
| UML activity | [uml-activity](references/uml-activity.md) | [modeling › uml › activity](skill://drawio/modeling/uml/references/activity.md) |
| UML state machine | [uml-state-machine](references/uml-state-machine.md) | [modeling › uml › state machine](skill://drawio/modeling/uml/references/state-machine.md) |
| UML component | [uml-component](references/uml-component.md) | [modeling › uml › component](skill://drawio/modeling/uml/references/component.md) |
| UML deployment | [uml-deployment](references/uml-deployment.md) | [modeling › uml › deployment](skill://drawio/modeling/uml/references/deployment.md) |
| SysML | [sysml](references/sysml.md) | [modeling › sysml](skill://drawio/modeling/sysml/SKILL.md) |
| ArchiMate | [archimate](references/archimate.md) | — |
| System and cloud architecture (AWS, GCP, Azure) | [architecture](references/architecture.md) | — |
| Kubernetes | [kubernetes](references/kubernetes.md) | — |
| Flowchart | [flowchart](references/flowchart.md) | — |
| Mind map, tree | [mindmap](references/mindmap.md) | — |
| Floor plan, site plan | [floorplan](references/floorplan.md) | — |
| Illustration, scene, icon | [illustration](references/illustration.md) | — |

Links into the `modeling` plugin use kb's address in the drawio library; behind a
gateway, read them at `skill://kb/drawio/…`.

For how any diagram should look (colour, fonts, spacing, flow, routing), read the
[style](../style/SKILL.md) skill: its [by-diagram-type](../style/references/by-diagram-type.md)
view sums up each kind and links back to its page. For the tools that put shapes on
the page, the [editor](../editor/SKILL.md) skill; for writing the XML yourself, the
[xml](../xml/SKILL.md) skill.

## A kind that isn't here

Find its library in draw.io's source (`Sidebar-<Library>.js`, see the editor skill's
docs map), copy the style strings from it rather than guessing a shape name, and
write a new page from [references/_template.md](references/_template.md). Add it to
the table above, and a section for it in the style skill's by-diagram-type view.
