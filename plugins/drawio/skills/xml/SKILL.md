---
name: xml
description: "Use when writing, reading or checking draw.io XML: a .drawio file, mxGraph XML for an import-diagram call, a compressed page to decode, a table, a custom stencil shape, a colour-contrast check of a diagram, or a check that a BPMN page's flows join up."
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

For more than a handful of shapes, write a short Python script that prints the page:
styles held once in variables, positions computed from a grid, ids you choose. Run
`check.py` on its output, then load it with one `import-diagram`. A fix is then an
edit and a rerun, not a hunt through the XML. Keep the script in your session's
scratchpad, not `/tmp`.

## Check it

Run from this skill's folder:

```
python3 scripts/check.py diagram.drawio
python3 scripts/check.py --contrast diagram.drawio
python3 scripts/check.py --bpmn diagram.drawio
```

| Check | Catches |
|---|---|
| default | Broken references, a cell that is its own parent (blank page), edges with a missing end or no geometry, an edge's waypoint outside the pool, lane or container that holds it (written in page coordinates), overlapping sibling shapes (one wholly inside an unfilled shape, or inside one drawn behind it, is framed and passes: a BPMN group, a band, a key's border), HTML labels without `html=1`, duplicate ids |
| `--allow-overlap` | Skips the overlap check, for illustrations where shapes overlap on purpose |
| `--contrast` | Text under 4.5:1 on the fill behind it (3:1 for large text), and strokes under 3:1 on what they sit on: the lane, pool or container, else the page. Unset colours count as draw.io's black on white |
| `--bpmn` | What a picture hides when two shapes sit side by side unjoined: a flow node with no incoming sequence flow (other than a start or boundary event) or no outgoing one (other than an end), a sequence flow between pools, a message flow inside one pool, and a splitting exclusive or inclusive gateway whose outgoing flow has no condition label and isn't the one default. Shapes inside a container whose id or label says `key` or `legend` are skipped, as are unjoined shapes and message flows outside every pool on a page with pools |

It reads XML exported from the live editor too, and decodes compressed pages. Pass a
page name after the file to check one page.

## Read it as words

`python3 scripts/outline.py diagram.drawio [page name]` prints what each page says: its
kind, every label nested in its pool, lane or container, the edges as `source -> target:
label`, and the key, marked. It has no geometry or colours, and is about a tenth of the XML's size.
Use it to find what a diagram says that its docs no longer do, before reading any XML. It takes
exported page XML and compressed pages too.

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
| A compressed `<diagram>` you can't read or diff | Write uncompressed; `check.py` and `outline.py` decode compressed pages if you're given one |
| Reading a whole diagram's XML to learn what it says | `outline.py`: the labels and edges, page by page |
| Edge waypoints in page coordinates inside a container | They are in the edge's parent's coordinates; `check.py` reports one that falls outside its parent |
| A stencil path drawn in 0–1000 but encoded in the default 100 box | `--box` the size the path was drawn in |
| Colours picked by eye | `check.py --contrast` before you hand it over |
| A BPMN page judged from its PNG alone | `check.py --bpmn`: a missing flow between two shapes side by side doesn't show |
