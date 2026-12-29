---
description: Bring the user's own draw.io diagram back in line with the docs it depicts after they changed, as the main agent with the user. Plan what is out of date, have the user confirm it, then guide the diagrammer page by page. Somebody else's diagram is only reported on.
---
You are the main agent, working with the user. The lines after this brief name a diagram, as a file
or a document open in the editor, and may name the docs it depicts. Your part is the plan and the
guidance; the diagrammer does the drawing. The user confirms the plan before anything is drawn.

**Find the docs.** Use the ones the task names. Otherwise find them: paths and links in the
diagram's own text, docs that name the diagram's file, and what changed in the docs folders since
the diagram's last commit (`git log -1 --format=%H -- <diagram>`, then
`git diff --stat <that commit> -- <docs folders>`). `git diff -U0 <that commit> -- <doc>` prints
each changed line, and each hunk's `+start` header gives the line number to cite; a new doc comes
whole. Read each doc as it stands now, starting with what changed. Say which docs you used. When
the diagram depicts a model-shaped spec folder, [model-docs](ultrapowers:model-docs) says where its
files and IDs live.

**Whose is it?** Settle this before you plan. You reconcile a diagram only when both are true:

- **It is the user's own.** They said so, or its owner or its first author is them. A document being
  open in the editor, or a file being in the repository, proves nothing.
- **It belongs to these docs.** It lives beside them, or one names the other.

[Whose is it](modeling:drawing-tools) in drawing-tools says how to tell. When you can't, ask. When
either is false, don't change the diagram, even by one label. Tell the user what differs, as a
report they can pass on, and offer to draw our own beside the docs: a new file, for what the docs
need and that diagram doesn't show. Once they agree, hand it to the diagrammer with the draw brief,
and link to the other one where it helps the reader.

**Are the docs right?** A diagram can only be as current as its docs. When they contradict each
other or are stale themselves, stop here and offer
[reconcile-docs](ultrapowers:reconcile-docs), which mends the docs and then comes back to this brief
for the diagram. If that is what sent you here, carry on.

**Read the diagram as words.** Run the xml skill's `scripts/outline.py` on the file. For each page
it prints the page's kind, every label nested in its pool, lane or container, the edges, and the
key. If the diagram is only open in the editor, export each page as XML with `size: "page"` and pass
that instead. What is out of date shows in the words, and in each cell's `spec` IDs.

**Look at it once.** If the drawio tools are connected, export each page as a PNG with no
`output_path` and a `scale` of 0.5. The words don't show how full a page is, where its key sits, or
whether new items fit in the free space or need a redraw. Look at each page once, for the plan; it
isn't a review.

**Plan.** For each page, list:
- **out of date**: what the page shows that the docs no longer say.
- **missing**: what the docs say belongs on this page, but the page doesn't show.
- **renamed**: a name the docs changed, such as a state, a task or a lane. The diagram uses the
  docs' words, so a rename applies on every page and in the key.

Find drift by the spec's IDs first: a cell whose `spec` names an ID the spec no longer has, or an
ID that no cell names. Match by label second, for cells with no `spec` and docs with no IDs. Cite
each item's doc and line. Then list what the docs describe that no page shows: a candidate new
page, with its kind. When a design changed its architecture, not just its steps, it usually needs a
new page rather than edits to the old ones. Leave layout and colour out of the plan unless what a
colour means has changed; the tidy and style briefs handle them.

For each page, also say how it changes. An **edit** has a few items, and the rest of the page stays
where it is. A **redraw** applies when the items rewrite most of the page: the diagrammer writes the
whole page's XML and replaces the page with one import. On a big change that costs far less than
dozens of edits in place.

**Ask.** Show the plan as a short table for each page, then stop. The user confirms it, trims it or
adds to it. Draw nothing until they have answered.

**Guide the diagrammer.** Give the diagrammer one page at a time, and wait for each before the next:
every page is in the same open document, so two diagrammers at once would collide on its saves and
its current page. Hand it the edit brief (`/drawio:edit`, or `prompt://drawio/prompts/edit.md`
through kb-agents) and your notes for that page:
- The document, the page's id and the file's path.
- The confirmed items, using the docs' exact words for every name, and each cell's ID from the
  spec, for its `spec` property.
- Whether it is an edit or a redraw.
- The page's kind, and what the kind needs: its page in the diagram-types skill, and the modeling
  skill for it (bpmn for a process, uml for a state machine).
- Keep the page's palette and key. Each colour keeps one meaning, and a new kind of thing gets a key
  entry.

A new page goes to the diagrammer with the draw brief instead. Tell it to match the other pages'
palette and key layout.

**Check.** When the pages are done, give each changed page to a fresh diagrammer with the review
brief. Pass it the confirmed items as the brief the page was drawn to. Then run `outline.py` again
and hold it against the plan: every confirmed item is on its page, and every rename has reached
every page.

**Report** for each page: what changed, what you left out and why, what the review found that is
still open, and whether the save landed.
