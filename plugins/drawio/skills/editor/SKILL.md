---
name: editor
description: "Use before the first drawio MCP tool call (list-documents, list-paged-model, edit-cell, add-edge, import-diagram, export-diagram, save-document), and when deciding whether to hand a draw.io job to the diagrammer subagent: drawing, changing, tidying, restyling or reviewing a diagram open in a live draw.io editor."
---

# draw.io editor

A draw.io diagram is mxGraph XML: cells with an id, a parent, a geometry and a
`key=value;` style string. Getting a diagram right is rarely the hard part. Doing
it without wasting a hundred thousand tokens, and without tripping over the live
editor, is what this skill is for.

## Hand it off

A drawing job takes dozens of tool calls. Unless the change is one or two cells,
give it to the **diagrammer** subagent so the calls stay out of your context. It
preloads this skill and [style](../style/SKILL.md), and reports back in a few
lines.

| Job | Brief (`prompts/`) | kb address |
|---|---|---|
| A new diagram on its own page | `draw.md` | `prompt://drawio/prompts/draw.md` |
| One change, leaving the rest alone | `edit.md` | `prompt://drawio/prompts/edit.md` |
| Fix the layout: overlaps, loose edges, spacing, alignment (never colours) | `tidy.md` | `prompt://drawio/prompts/tidy.md` |
| Colours, fonts, a key, by the style rules | `style.md` | `prompt://drawio/prompts/style.md` |
| Read-only: what a page shows, then what reads badly | `review.md` | `prompt://drawio/prompts/review.md` |

After a draw of more than a few shapes, or of any page that will be published, have a
**fresh** diagrammer run `review` on it: the author misses what reads badly in its own work.

To bring the user's own diagram back in line with docs that changed since it was drawn, follow the
`reconcile-diagram.md` brief yourself (`/drawio:reconcile-diagram`,
`prompt://drawio/prompts/reconcile-diagram.md`). [Somebody else's](modeling:drawing-tools) is never
reconciled: report on it, and offer to draw our own. It is not a diagrammer's brief. You plan what is out of date, the user confirms the plan, then
you guide the diagrammer through each page with the edit brief and your notes.

The subagent is `drawio:diagrammer` where the plugin is installed, and
`kb-agents:drawio_diagrammer` where kb serves it. Through kb-agents, make the
brief's address the first line of the Agent prompt (behind a gateway,
`kb+prompt://…`), then the task: the document, the page id and the file path if
you know it, and what to do. A person types `/drawio:<brief>` for the same.

## Pick the mode

| You have | Do |
|---|---|
| drawio MCP tools, and `list-documents` returns a document | **Live mode**, below. Edit the open diagram in place |
| No connected editor | **File mode**: write the `.drawio` XML yourself, with the [xml](../xml/SKILL.md) skill |
| A whole new diagram to draw in live mode | Write the XML once ([xml](../xml/SKILL.md)), then one `import-diagram` with `mode: new-page` or `add`, instead of dozens of add calls |
| A recognisable kind (BPMN, UML, Kubernetes, a flowchart, …) | Read its page in [diagram-types](../diagram-types/SKILL.md) first |

## Live mode

The tools come from [lgazo/drawio-mcp-server](https://github.com/lgazo/drawio-mcp-server).
Each call acts on a draw.io tab someone has open, so what you change appears in
front of them. Our agents' tool lists go by
[the server's expected name](kubed-harness:providers/claude/references/mcp.md#the-names-our-servers-go-by).

**Load only the tools you need.** Where tool schemas load on demand (Claude
Code's ToolSearch), select them by name. Loading all thirty costs about 25 KB.
An edit needs `list-documents`, `list-pages`, `export-diagram`, `edit-cell`,
`add-rectangle`, `add-edge`, `edit-edge`; a new page needs `list-documents`,
`list-pages`, `import-diagram`, `export-diagram`.

**Target.** Call `list-documents` first. With one document connected,
`target_document` is optional; with several, pass it on every call. Its id is a
browser tab, not a file. Name pages by `{id}` from `list-pages`: indexes shift
when someone adds a page. Touch only the page you were asked about — another
person or agent may be working on the next one.

### Read the least you can

Cheapest first:

1. **`get-selected-cell`** — when the user says "this box", ask them to select it.
   A subagent can't ask: it reports that it needs a selection or a cell id.
2. **`list-paged-model` with a `filter`** and a small `page_size`. Filter by
   `ids`, `parent_ids`, `cell_type`, or `attributes`, which also matches style
   keys: `["and", ["equal", "shape", "cylinder3"], ["equal", "fillColor", "#fff2cc"]]`.
   `cell_type: "vertex"` still returns the root and layer cells; skip them.
3. **`export-diagram` with `format: "xml"` and `size: "page"`** — the whole page
   in about half the bytes of `list-paged-model`'s JSON. Without `size: "page"`
   it exports every page.

To *see* the page, export it as PNG with no `output_path`: the server returns an
image you can look at, at about the cost of a screenshot. `scale` shrinks it (0.5
keeps labels readable, 0.2 is a thumbnail). Never SVG: that is 12–30 KB of markup
you can't see.

### Change

Leave what is already there where it is. Put new shapes in free space beside or
below; move or resize existing ones only when the user asks for a rearrangement.

| To | Use | Watch out |
|---|---|---|
| Put a shape between two connected ones | `add-rectangle`, then `edit-edge` to re-point the existing edge at it, then one `add-edge` | Re-pointing keeps the edge's id, style and label; `edit-edge` can relabel it in the same call |
| Add any shape | `add-rectangle` with a full `style` | Takes any style, not only rectangles. Use the id it returns: ids are generated, and on a copied page one can even be `"0"` |
| Add a library shape | `get-shape-by-name`, `add-cell-of-shape` | Takes the stencil id (`mxgraph.aws4.athena`), not a title like "Lambda". Lists only libraries the editor has loaded: general, AWS, GCP, Azure, Cisco. Kubernetes and the rest: `add-rectangle` with the style from [diagram-types](../diagram-types/SKILL.md) or the shape index in the [docs map](references/docs-map.md). A guessed `mxgraph.*` name renders an empty box with no error |
| Move, resize, relabel, restyle | `edit-cell` | `style` replaces the whole string. Read it, change one key, send all of it back |
| Connect two shapes | `add-edge` | Needs a source and a target cell. For a free line, add a vertex with `shape=line;rotation=<deg>` |
| Re-route or re-point an edge | `edit-edge` | `points: []` clears the waypoints. Waypoints are in the edge's **parent's** coordinates, and re-pointing can change the parent: clear or recompute them, or the edge cuts diagonally across the page |
| Put shapes in a box | a vertex with `container=1`, then `parent_id` on its children (or `set-cell-parent`) | Child `x`/`y` are relative to the container |
| Add many cells at once | `import-diagram` | **The default `mode` is `replace`, which wipes the page.** Pass `add` or `new-page`. `new-page` keeps your ids and `<object>` data, so data goes in that way; check its name with `list-pages` (some editors ignore `<diagram name="…">`) and `rename-page` it. `add` gives the cells new ids (read them back), puts everything on the active layer, and **empties every `<object>`** (data, label, link) while its children lose their parent: import plain `<mxCell>`s, then `set-cell-data`. Layer cells in `add` XML become ordinary nested cells, so write it flat (`parent="1"`) |
| Attach data (Edit Data) | `set-cell-data` | The first key wraps the shape in `<object>` and moves its text to the `label` key: change the text with `set-cell-data` `label` from then on. `placeholders=1` lets the label show `%key%`; `tooltip`, `link` and `tags` are keys too. Find shapes by them with the `attributes` filter |

Geometry: `x`/`y` is the top-left corner, relative to the parent. `rotation` is
degrees clockwise about the centre. Leave 40 px or more between shapes so edges
and their labels have room.

### Editor features and their tools

| In the editor | Through the MCP | Gap |
|---|---|---|
| Edit Style, Arrange (geometry, rotation) | `edit-cell` | — |
| Edit Data, Link, Tooltip, Tags | `set-cell-data` (`link`: `data:page/id,<page id>` jumps to a page) | — |
| A cell's spec ID, the one element it draws | `set-cell-data` key `spec`, as `PROC-3`; the [xml](../xml/SKILL.md) skill's `outline.py` prints them beside the label | — |
| Layers | `create-layer` (returns the id), `set-active-layer` (new cells and `add` imports land there), `move-cell-to-layer` (lands on top of that layer), `list-layers`; or `parent_id` = a layer id | No tool renames, hides or locks a layer. `edit-cell` accepts `locked=1` on a layer, but `list-layers` still says unlocked |
| Tables | import the table XML ([xml](../xml/SKILL.md)); `edit-cell` `text` on a cell | — |
| Freehand, smooth custom shapes | the [xml](../xml/SKILL.md) skill's `stencil.py` turns SVG path data into a `shape=stencil(…)` style | Its `--box` must match the path's coordinates |
| Page size, background, grid | none | Only through `import-diagram` `new-page` |
| Style from data (`stylePlaceholders`) | none | In jgraph's style reference, not in the shipped editor: `%color%` stays literal |
| Any library shape (ArchiMate, BPMN, AWS, …) | its style string, e.g. from the library's `Sidebar-*.js` | None: the editor fetches a library's code the first time a style names it. Nothing to import, and it renders even when the shape tools don't list that library |
| Plugins (Extras ▸ Plugins: `props`, `trees`, …) | none: they are JavaScript in the user's tab, enabled per browser (or `p=props;trees` in the editor URL) | You can't turn them on or call them. Draw for them instead: [mindmap](../diagram-types/references/mindmap.md) for `trees`; `props` shows a selected shape's data fields |

### Check, then say what is saved

- **Look at it.** Export the page as PNG (no `output_path`) once you've finished
  drawing, and fix what reads badly. Geometry checks miss most of what makes a
  diagram hard to read: fonts too small, a crushed title, empty strips, a lane
  with almost nothing in it, labels wrapping into three short lines, a label on a
  border, a long detour, wasted space.
- Then re-read only the cells you touched (`list-paged-model` with `ids`), not the
  whole page's XML, to check for overlaps, edges missing a source or target, and
  empty labels.
- Don't pass `output_path`. It writes on the machine running the MCP server, not
  yours, and a server with no writable export folder fails with "Cannot access
  export directory … ENOENT". Take the image or text the call returns.
- `get-selected-cell`, `import-diagram` and selection exports work through the
  visible page and may switch what the user is looking at.
- **Save, then say so.** Edits live in the open tab until its host saves them.
  Nextcloud's draw.io app autosaves; the VS Code Draw.io extension does not, and
  closing that tab drops every MCP edit since the last save. Call
  `save-document` when you finish, in any host (it runs File ▸ Save, and can open
  a prompt), then tell the user it is saved.
- **Check the save landed.** In the VS Code extension, a save right after an
  import has reported success while the file stayed unchanged (0 bytes on a new
  file). When you know the file's path, compare its size or modification time
  before and after, and save again if nothing changed.
- **The person's editor may save over you.** VS Code's draw.io editor doesn't
  count MCP changes as edits, so the tab can stay "clean" and a save from the
  person's side writes its stale copy over yours. After MCP edits, ask them to
  nudge any cell before they save. Before trusting a save from either side,
  check the file holds what you just set (grep for a label you changed), and
  after they save, check again that your last changes survived.

## The other skills

Load only the one you need.

| Need | Read |
|---|---|
| Colour, fonts, sizes, spacing, layout, edge routing, a key, the review by eye | [style](../style/SKILL.md) |
| A particular kind of diagram: its shapes, styles and layout in draw.io | [diagram-types](../diagram-types/SKILL.md), one page per kind |
| Writing or checking `.drawio` XML, tables, decoding, custom stencils | [xml](../xml/SKILL.md) |
| What a BPMN, UML or SysML diagram must mean | the `modeling` plugin's [bpmn](modeling:bpmn), [uml](modeling:uml) and [sysml](modeling:sysml) skills |
| Anything else: a style key, an icon name, CSV import, embed mode | [references/docs-map.md](references/docs-map.md). Look it up rather than guess |

## Common mistakes

| Mistake | Instead |
|---|---|
| Doing a whole drawing job in the main conversation | Hand it to the diagrammer with a brief |
| `list-paged-model` with `page_size: 200` to find one shape | Filter, or ask the user to select it |
| SVG export, or the whole page's XML, to check the result | One PNG export with no `output_path`: you see the image |
| Finishing without looking at the page | Export it as PNG and fix what reads badly |
| Passing `output_path`, or retrying it after an ENOENT or "directory does not exist" | It's the server's disk. Use the returned image or text |
| Trusting `save-document`'s success in VS Code | Check the file's size or time changed; save again if not |
| Assuming the person's save keeps your MCP edits | Have them nudge a cell first; grep the file for what you set |
| `import-diagram` with no `mode` | `add` or `new-page`; the default replaces the page |
| `edit-cell` with only the key you wanted to change in `style` | Send the whole style string |
| Hunting the shape library for Kubernetes icons | [kubernetes](../diagram-types/references/kubernetes.md) |
| Re-pointing an edge and keeping its waypoints | Clear them (`points: []`) or recompute them in the new parent's coordinates |
| Moving existing shapes to make room | Place the new one in free space |
| Finishing without `save-document` | Save; in VS Code an unsaved tab loses everything on close |
| `<object>` wrappers in an `add` import | Plain `<mxCell>`s, then `set-cell-data` |
| `fillColor=%key%` to colour from data | Write the colour; the editor doesn't substitute it |

## Add what you learn

When a tool surprises you, or a kind of diagram needs knowledge that isn't
here, write it down where the next agent will look: a row in Common mistakes, a
line in the matching [diagram-types](../diagram-types/SKILL.md) page, or a new page
there copied from its `_template.md`. Keep each note to one or two lines. If you can't edit this
skill, tell the user what to add.
