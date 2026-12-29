---
name: drawio
description: "Use when the drawing is in draw.io (diagrams.net) or a .drawio file, or is to be made there."
---

# draw.io

The `drawio` plugin knows this tool. If the library has it, its skills come first, and this page only says which:

| You want to | Skill |
|---|---|
| Work in an open editor | [editor](drawio:editor), before the first call |
| Write or check a `.drawio` file | [xml](drawio:xml) |
| Find the shapes of a kind: BPMN, UML, SysML, cloud, Kubernetes | [diagram-types](drawio:diagram-types) |
| Set colours, fonts and lines | [style](drawio:style) |

Without the plugin, the rest of this page is enough for a plain file.

## Open

A file: the page is a `<diagram>` in it. A live editor: `list-documents`, then `list-pages`, and name the page by its ID.

## Read

A file: its labels and edges, which `scripts/outline.py` of [xml](drawio:xml) prints as words. If a `<diagram>` holds one long string and no tags, it is compressed: don't edit it by hand. A live editor: `list-paged-model` with a filter.

## Draw

A new page: write the whole XML once, uncompressed. In a live editor, change single cells, and never call `import-diagram` without a `mode`: its default replaces the page.

```xml
<mxfile><diagram id="p1" name="Request path"><mxGraphModel><root>
  <mxCell id="0"/><mxCell id="1" parent="0"/>
  <mxCell id="net" value="Network vpc-shop" style="rounded=0;fillColor=none;verticalAlign=top;container=1;html=1;" vertex="1" parent="1">
    <mxGeometry x="40" y="40" width="440" height="160" as="geometry"/></mxCell>
  <mxCell id="web" value="checkout, 3 instances" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="net">
    <mxGeometry x="30" y="60" width="140" height="60" as="geometry"/></mxCell>
  <mxCell id="db" value="orders" style="shape=cylinder3;whiteSpace=wrap;html=1;" vertex="1" parent="net">
    <mxGeometry x="300" y="50" width="100" height="80" as="geometry"/></mxCell>
  <mxCell id="e1" value="SQL" style="edgeStyle=orthogonalEdgeStyle;html=1;" edge="1" parent="net" source="web" target="db">
    <mxGeometry relative="1" as="geometry"/></mxCell>
</root></mxGraphModel></diagram></mxfile>
```

- Inside a box means `parent` is the box, and `x` and `y` count from its corner.
- An edge has a `source`, a `target` and its own `mxGeometry`. It goes around nothing by itself: place the shapes so that its way is free.
- Cloud icons are built in: use them for [infrastructure](../references/infrastructure.md). On AWS a service is `shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.lambda;fillColor=#ED7100;strokeColor=#ffffff;verticalLabelPosition=bottom;verticalAlign=top;` and an account or a network is `shape=mxgraph.aws4.group;grIcon=mxgraph.aws4.group_vpc;fillColor=none;`. A wrong name draws an empty square, without an error: look at the picture, and take a plain shape for that one.

[Look](../references/look.md), [layout](../references/layout.md) and [infrastructure](../references/infrastructure.md) hold here as everywhere.

## Look

A live editor: `export-diagram` as PNG. A file, with Docker:

```bash
docker run --rm --network none -v "$PWD:/data" -w /data rlespinasse/drawio-desktop-headless -x -f png -o setup.png setup.drawio
```

## Save

A file is saved. A live editor: `save-document`, and then check that the file has changed.

## Carry IDs

The property `spec` on the cell. In a file, wrap it: `<object id="web" label="checkout" spec="INF-1"><mxCell …/></object>`, with no `id` or `value` left on the `mxCell`. Live: `set-cell-data`.

## Gaps

None among [BPMN](modeling:bpmn), [UML](modeling:uml) and [SysML](modeling:sysml), with the plugin's shapes. Without them, draw plain shapes, and say that the symbols are not the notation's own.
