---
name: xml
description: "Use when writing, reading or checking draw.io XML: a .drawio file, mxGraph XML for an import-diagram call, a compressed page to decode, a table, a custom stencil shape, or a colour-contrast check of a diagram."
---

# draw.io XML

A draw.io file is an `<mxfile>` of pages, each an `<mxGraphModel>` of cells: an id, a
parent, a geometry and a `key=value;` style string. Write it when no editor is
connected (file mode), and when a whole page goes in at once through the editor's
`import-diagram` (see the [editor](../editor/SKILL.md) skill for which import mode).

## Write it

Start from the skeleton in [references/xml.md](references/xml.md) and keep it
uncompressed. For shapes and their exact styles, take the kind's page in
[diagram-types](../diagram-types/SKILL.md); for colour, fonts and spacing, the
[style](../style/SKILL.md) skill.

## Check it

Run from this skill's folder:

```
python3 scripts/check.py diagram.drawio
python3 scripts/check.py --contrast diagram.drawio
```

| Check | Catches |
|---|---|
| default | Broken references, a cell that is its own parent (blank page), edges with a missing end or no geometry, overlapping sibling shapes, HTML labels without `html=1`, duplicate ids |
| `--allow-overlap` | Skips the overlap check, for illustrations where shapes overlap on purpose |
| `--contrast` | Text under 4.5:1 on the fill behind it (3:1 for large text), and strokes under 3:1 on what they sit on: the lane, pool or container, else the page. Unset colours count as draw.io's black on white |

It reads XML exported from the live editor too, and decodes compressed pages. Pass a
page name after the file to check one page.

## Custom shapes

`python3 scripts/stencil.py [--fill] [--box W H] "<path d>"` turns SVG path data
into a `shape=stencil(…)` style: smooth custom shapes, the format the freehand tool
writes. `--box` must be the size the path was drawn in.

## References

| Need | Read |
|---|---|
| Skeleton, vertices, edges, ids, labels and escaping, containers and swimlanes, layers, tags and links, pages and compression, common mistakes | [references/xml.md](references/xml.md) |
| A style key, the file format spec, CSV or Mermaid import | the editor skill's [docs map](../editor/references/docs-map.md) |

## Common mistakes

| Mistake | Instead |
|---|---|
| A compressed `<diagram>` you can't read or diff | Write uncompressed; `check.py` decodes compressed pages if you're given one |
| Edge waypoints in page coordinates inside a container | They are in the edge's parent's coordinates |
| A stencil path drawn in 0–1000 but encoded in the default 100 box | `--box` the size the path was drawn in |
| Colours picked by eye | `check.py --contrast` before you hand it over |
