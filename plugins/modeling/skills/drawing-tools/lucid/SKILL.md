---
name: lucid
description: "Use when the drawing is in Lucid (Lucidchart, Lucidspark) or is to be made there, through Lucid's MCP server."
---

# Lucid

Lucid teaches its own tool, and this page only points there. Its server serves guides and the documentation of its script calls: read those, not your memory. [Its public repository](https://github.com/lucidsoftware/lucid-mcp-server) has skills too, such as `lucid-diagram-cloud-architecture`, `lucid-diagram-bpmn` and `lucid-review-diagram`: use one if you have it.

**Only reading?** Go straight to [Read](#read). Before you change anything, in this order: `lucid://skills/readme`, read with `get_mcp_resource`; then the guide for the kind; then `lucid_get_script_catalog`, and `lucid_load_script_documentation` for each script API you will use.

| You draw | Lucid's guide | Script API |
|---|---|---|
| Anything | `lucid://skills/diagram-layout` | `basecanvasediting` |
| A flowchart, lanes | `…/diagram-layout-flowchart`, `…/diagram-layout-swimlane` | `swimlanes` |
| BPMN: [meaning](modeling:bpmn) | the two above | `bpmn`, with a check of BPMN's rules |
| UML: [meaning](modeling:uml) | | `uml` |
| Tables of a database | `…/diagram-layout-erd` | `erds` |
| [Infrastructure](../references/infrastructure.md) | `lucid://shape-libraries/…`: AWS, Azure and Google Cloud, `common` first | `shapelibrary` for the rest |
| Mermaid text on the page | | `mermaid`, which keeps the source |

## Open

The link or the ID you were given, and the page in it. Lucid's readme says to search when there is none: ask instead, by [our rule](../SKILL.md#other-peoples-documents). `getPages()` gives the page's ID. Don't count pages from the link.

## A new document

Only where [the workspace or the user says](../SKILL.md#where-a-new-one-goes). `lucid_create_blank_document` takes a name and no folder, so the document starts in the root of the account. Know the folder before you make it:

1. The folder's number is in its line or link. Only a name? `lucid_list_folder_contents` from the root finds it. Not there, or there twice: ask.
2. Create the document, then move that one with `lucid_update_document_metadata`, `parent` set to the folder's number.
3. `lucid_get_document_metadata` shows whether it is there. If the move failed, say that the document is in the root, with its link.

Never move, rename or tag a document that you didn't just make. A new document may be visible to everybody who can see its folder. Nobody here has tried these steps yet: say what differed.

## Read

To read or [review](../references/review.md), three calls are enough: `fetch` for the shapes and lines, `lucid_export_document_as_PNG` for the picture, and `lucid_get_document_metadata` for the date of the last change. Leave the comments alone unless you are asked about them. For a big page, `lucid://skills/reading-documents` first: it has a form in parts. In a script, `summarizeDocTex` for the whole and `readDocTex` for some shapes.

## Draw

`lucid_run_script`, in small steps: shapes, then measure, then lines. An error that a script doesn't catch takes back all of that script. A locked shape says which kind of change it refuses: leave it, and report it. Colours, key and labels by [look](../references/look.md); the rest by Lucid's layout guide and [layout](../references/layout.md).

## Look

Both, each time: `validateCanvas` on what you changed (overlaps, lines through shapes, loose ends, contrast), then `lucid_export_document_as_PNG`, and look at the picture. The export can leave a copy on your disk: it is still the owner's drawing, so never commit or pass it on.

## Save

There is no save: a script changes the document as it runs. Read the changed shapes back.

## Carry IDs

`formulas` documents data fields on a shape: `addShapeDataField(shapeId, "spec", "PROC-3")` writes one, and `getShapeDataField` reads it. Nobody here has tried it on a document yet. Try one shape and read it back before you rely on it.

## Gaps

SysML has no shapes of its own. A UML class with `«block»` above its name is how SysML 1 writes a block ([sysml](modeling:sysml)); what stands in for ports and requirements is still to be researched, so say what you used.
