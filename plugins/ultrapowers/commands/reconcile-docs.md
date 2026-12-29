---
description: Take a docs/superpowers/ folder, or one area of it, from stale and contradictory to model-shaped specs, a redrawn diagram and a living plan, asking the maintainer three questions before anything is written. Use when the superpowers docs themselves are stale, contradict each other or carry history, or when a new spec round starts on an area with many dated designs. Not for a diagram that has drifted from docs that are still current; that is modeling:reconcile-diagram.
argument-hint: "[the folder or area, and its diagram if there is one]"
---
Reconcile the superpowers docs at: $ARGUMENTS (`docs/superpowers/` in this repository if none is
named).

Read [model-docs](ultrapowers:model-docs) first. Its conventions are the target shape, and they go
into every writer's brief from the start. You are the lead: you survey, ask, brief and read
reports. Subagents read the corpus and write the files.

## Steps

Run them in order. Each one leaves what the next one reads.

| Step | Skills | What it produces |
|---|---|---|
| 1. Survey, read-only, one [explorer](ultrapowers:explorer) per corpus | [dispatching-parallel-agents](superpowers:dispatching-parallel-agents) | Per file: its status (current, partly, overtaken, history) and what it decided. The live requirements by area; contradictions, each with file:line; off-track items; a proposed layout. For each diagram: which docs it belongs to, and whose it is |
| 2. Ask the maintainer the three questions below, each with your recommendation | [brainstorming](superpowers:brainstorming) | Three answers. Wait for them |
| 3. Write the folder contract; move the diagram beside the spec, if it is [ours](#the-diagram); run the check once | [model-docs](ultrapowers:model-docs) | The README, the diagram in place, a first check run |
| 4. The vocabulary and the rules first; start the notes file | [sbvr](modeling:sbvr) | Terms defined once, each word clash in the vocabulary's "Other designations", rules typed and named with "Mismatch: the code …" under any the code breaks, and the notes file with their ID maps |
| 5. The other model files, in parallel, each written as intended with the code noted | [bpmn](modeling:bpmn), [uml](modeling:uml), [sysml](modeling:sysml), [dispatching-parallel-agents](superpowers:dispatching-parallel-agents) | Each file. Its ID map, mismatches, unsettled questions, spec gaps and diagram changes go in the notes file. The check is green before the writer reports |
| 6. The requirements table, and a pass for contradictions between files | [sysml](modeling:sysml) | Every ID with its satisfier and verifier, built or *(proposed)*. Each contradiction between files fixed, or listed as unsettled |
| 7. The diagram, by a [diagrammer](modeling:diagrammer), with the notes file's diagram changes | [reconcile-diagram](modeling:reconcile-diagram), twice: the list, then what the maintainer confirmed of it | Pages that match the spec, each element carrying its ID. For [somebody else's](#the-diagram): a report, and our own if the maintainer wants one |
| 8. The living plan, from the notes file | [writing-plans](superpowers:writing-plans), and model-docs' living plan | Proposed requirements in the use case's order, mismatches as tasks, gaps, decisions to revisit, a log |
| 9. The sweep | [natural-writing](ultrapowers:natural-writing) | Old IDs rewritten through the notes file's ID maps. An old ID with no counterpart loses the ID and keeps its prose, and its behaviour is reported to the plan as "code behaviour no requirement covers": no requirement is invented. Overtaken docs deleted; history moved to plans/ under a History header; code comments say why |
| 10. The check | model-docs' `scripts/check.py` with `--cite` over plans, code and READMEs, never over `.superpowers/`, whose ID maps keep the old IDs; the [xml](drawio:xml) skill's `scripts/check.py` | Green, with labels settled after the diagram. The second only for a `.drawio` file |
| 11. Hand back | [verification-before-completion](superpowers:verification-before-completion) | Each mismatch and open question to the maintainer, as a decision or a plan task |
| After: the public face | [docs-round](ultrapowers:docs-round) | The README and the wiki link to the spec, and their commands run |

## The diagram

The docs and their diagram are reconciled in one run: the docs first, then the diagram from them, by
[reconcile-diagram](modeling:reconcile-diagram), in whatever tool it is drawn. Don't hand back with only one of the two done.

That holds for a diagram that is the maintainer's own and belongs to these docs. Never move, edit or
redraw one that somebody else made: [whose is it](modeling:drawing-tools/references/ownership.md) says how to tell, and when
you can't, ask with the three questions. Such a diagram stays as it is. Report what differs, and
offer to draw our own beside the spec, for what the docs need and the other one doesn't show.

## The three questions

Ask them in step 2, together, each with a recommendation drawn from the survey. Write nothing
until they are answered.

1. **Where do the docs live?** The spec folder, the plan, and the diagram's home. Check visibility
   first: a public README never cites a private spec, and a public spec never links a private
   repository's.
2. **What is the ID scheme?** One prefix per kind of element, and whether old IDs carry over or
   map to new ones.
3. **Where does each fact live?** The source-of-truth table, from the
   [model-docs](ultrapowers:model-docs) skill's `references/folder-contract.md`, with any row this
   project needs changed.

## The notes file

`.superpowers/reconcile/notes.md` is the run's memory. Every writer appends to it, and the lead
reads only the writers' reports. Steps 7 to 9 point their briefs at this file, never at the lead's
memory. It lives outside every path the spec, the plan or the check reads, and `.superpowers/` is
gitignored (add it to `.gitignore` if it isn't), so the file is named by its path and never
linked.

Its sections, each entry naming its file and ID:

- **Mismatches:** every clash the writers found. A word clash is also in the vocabulary's "Other
  designations"; a behaviour clash also reads "Mismatch: the code …" under its rule or
  requirement.
- **Unsettled:** questions only the maintainer can answer.
- **Diagram changes:** what step 7 must redraw, by page and ID.
- **Spec gaps:** behaviour the corpus implies and no requirement covers.
- **ID maps:** one per model file, for the sweep: a TSV block, an old ID and its new ID on each
  line, tab-separated. An old ID with no counterpart has an empty second column.

## Briefs and tokens

- Surveyors and writers are background subagents on the strongest model, two or three at a time.
  The mechanical sweep goes to a cheaper one. A surveyor's brief also gives a length that fits its corpus, since an
  explorer keeps to 300 words unless told otherwise.
- One agent at a time edits any one file, and the vocabulary has one writer at a time.
- Every brief names the folder contract, the overturned list and the truth order: the plan's
  decisions, then the newest specs, then brainstorms, then the code. The code wins on what is
  built.
- Every brief carries model-docs' conventions, "write as intended, note the code" first.
- Line budgets are aims, not caps. Ten to twenty-five per cent over is fine.
- Nothing is committed until the set is whole.
