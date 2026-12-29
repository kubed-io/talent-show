---
name: lucid
description: "Use when the drawing is in Lucid (Lucidchart, Lucidspark) or is to be made there, through Lucid's MCP server."
---

# Lucid

Lucid's server teaches its own tool: read its guides, not your memory. [Its repository](https://github.com/lucidsoftware/lucid-mcp-server) has skills too.

**Only reading?** Go straight to [Read](#read). Before a change: `lucid://skills/readme`, with `get_mcp_resource`; the guide for the kind; then `lucid_load_script_documentation` for each API below that you will use.

| You draw | Guide | Script API |
|---|---|---|
| Anything | `lucid://skills/diagram-layout` | `basecanvasediting`, `lines` for labels, `text` for alignment |
| A flowchart, lanes | `…/diagram-layout-flowchart`, `…/diagram-layout-swimlane` | `swimlanes` |
| BPMN: [meaning](modeling:bpmn) | the two above | `bpmn`, with a check of its rules |
| UML: [meaning](modeling:uml) | | `uml`. States inside a state: `stateContainer`; `stateComposite` holds none |
| Tables of a database | `…/diagram-layout-erd` | `erds` |
| [Infrastructure](../references/infrastructure.md) | `lucid://shape-libraries/aws-2024/common`, and `…/group-shapes` for the account's box. Also `azure-2024`, `gcp-2021` | `shapelibrary` for the rest |
| Mermaid text on the page | | `mermaid`, which keeps the source |

## Open

The link or ID you were given; `getPages()` gives the page's ID, the link's number doesn't. No link? Lucid's readme says to search: [ask instead](../SKILL.md#other-peoples-documents).

A script reaches further than its document: `pages.duplicatePages` with a `sourceDocumentId` copies out of another, `searchdocuments` searches the account, `renameDocument` renames. Only if the task asks for exactly that.

## A new document

Only where [the workspace or the user says](../references/ownership.md#where-a-new-one-goes). It starts in the root of the account, so know the folder first:

1. The folder's number is in its line or link. Only a name? `lucid_list_folder_contents` from the root; not there, or twice: ask.
2. `lucid_create_blank_document`, then move that one with `lucid_update_document_metadata`, `parent` set to the number.
3. `lucid_get_document_metadata` shows where it is. The move failed? Say so, with its link.

Never move, rename or tag a document that you didn't just make. Whoever sees its folder may see it. Nobody here has tried this yet: say what differed.

## Read

`fetch` with `content_format: "doctex"`, `lucid_export_document_as_PNG`, and `lucid_get_document_metadata` for the last change. The default format of `fetch` drops every line that isn't attached at both ends. Neither says which BPMN symbol a shape is: `skills.bpmn.read(id)` does. Where boxes overlap, trust the picture. A big page: `lucid://skills/reading-documents`. Leave comments alone unless asked. To judge it: [review](../references/review.md).

## Draw

`lucid_run_script`, in small steps: shapes, measure, lines.

- An error that isn't caught takes back the whole script, and an edit that changes nothing is an error too.
- Text makes a shape higher: measure before you line up. `setTextAlignment` moves a text block: set its place again.
- Set where a line leaves and arrives, with `connection`: the automatic route can run through a shape, and `rerouteLines` avoids only those you list.
- A cloud icon's name stands below it: lines leave at the sides or the top.
- A locked shape: leave and report it, though a script could unlock it. `batchMove` skips it without a word, and moving its box moves it.

The rest: [look](../references/look.md), [layout](../references/layout.md).

## Look

Both, each time. `validateCanvas` finds lines through shapes, overlaps, loose ends and pale text. It misses a line over a name outside its shape, a label on a border, a nameless shape, tiny text: look for those in the exported PNG. False alarms: an event on a task's border, a title, an AWS box's name. The export stays on your disk: never commit or pass it on.

## Save

There is none: a script changes the document. To show that nothing else moved, `readDocTex({mode: "verbose"})` before and after the edit, in one script, compared by ID. Two pictures don't show it: each is cut to its content.

## Carry IDs

`skills.formulas.addShapeDataField(id, "spec", "PROC-3")`, on a shape, a line or the page. `evaluateForItems('@"spec"', ids)` reads them all; `fetch` doesn't show them. A copied shape keeps its ID: give it its own.

## Gaps

- SysML: a UML class with `«block»` above its name is SysML 1's block ([sysml](modeling:sysml)). Ports, requirements: say what you used.
- UML: no deep history, entry or exit point, and a nested state is a frame with a name tag. Say so.
