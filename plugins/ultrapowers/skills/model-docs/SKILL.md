---
name: model-docs
description: Use when writing, splitting, reviewing or checking a spec under docs/superpowers/, and before drafting any spec at all - which model (SBVR vocabulary and rules, BPMN process, UML states, SysML system and requirements) each fact belongs in, when one spec.md splits into a folder, stable IDs, (proposed), Mismatch and Unsettled notes, diagram cells that name the IDs they draw, and the shape of a living plan. Use it too when a README, wiki page, plan or code comment cites a spec, to know which file owns the fact.
---

# Model-shaped docs

A spec is a set of models, each written in the language that fits its facts: a vocabulary and
rulebook in SBVR, a process in BPMN, a state machine in UML, the system and its requirements table
in SysML. Each fact has one owner, under a stable ID, and every other place links to that ID.

This skill owns the choosing and the folder. Each model's document shape lives in its modeling
skill, linked below: read the one you are writing, not all of them.

## Which model fits which fact

| The fact is about | Model | File | Its shape |
|---|---|---|---|
| what a word means | SBVR vocabulary | `vocabulary.md` | the [sbvr](modeling:sbvr) skill's `references/structured-english.md` |
| what must, must not or may be | SBVR rulebook | `rules.md` | the [sbvr](modeling:sbvr) skill's `references/structured-english.md` and `references/rules.md` |
| ordered work, waits and events | BPMN process | `process.md` | the [bpmn](modeling:bpmn) skill's `references/write-up.md` |
| an exchange between parties | BPMN collaboration, or a UML sequence | one file per exchange | the [bpmn](modeling:bpmn) skill's `references/write-up.md` |
| the positions a thing moves through | UML state machine | `states.md` | the [uml](modeling:uml) skill's `references/state-machine.md` |
| the parts, their ports, what flows between them | SysML blocks | `system.md` | the [sysml](modeling:sysml) skill's `references/model-to-docs.md` |
| what satisfies and verifies each requirement | SysML requirements table | `requirements.md` | the [sysml](modeling:sysml) skill's `references/model-to-docs.md` |

Write the vocabulary first. Every other model uses its terms, and a term defined twice is the
first contradiction a folder grows.

## One file or a folder

A small area keeps one `spec.md`: a viewpoint line, then one section per model in the table's
order, vocabulary first. Twenty requirements in one area need no folder.

Split when a model outgrows a screen, or when it gets a diagram page of its own. The model then
moves to the file the table names, keeps its IDs, and the folder gains a README: its contract,
from [references/folder-contract.md](references/folder-contract.md). The contract holds the files
table, the where-each-fact-lives table and the folder's rules.

## The conventions

Each convention is ours, and each one rests on an OMG clause where one exists.

| Convention | Write it | Grounding |
|---|---|---|
| Stable IDs | `**PREFIX-n.**` once, opening the paragraph that defines it. One prefix per file. A number is never reused: a removed one leaves a gap | A KerML short name is a modeller-chosen identifier whose uniqueness is the modeller's job (KerML §8.3.2.1.2 *Element*, [p. 136][k-136]); a requirement's short name is its ID (SysML v2 §7.21.2, [p. 165][s2-165]) |
| Built or proposed | *(proposed)* after a requirement not yet built; nothing after a built one | SysML v2 `StatusKind`: proposed is `open`, built is `done` (§9.3.2.2.4–5, [p. 554][s2-554], [p. 555][s2-555]) |
| Where the code differs | "Mismatch: the code …" under the requirement | SysML v1 «problem» (§7.3.2.4, [p. 58][s1-58]); v2 `Issue` (§9.3.2.2.1, [p. 553][s2-553]) |
| An open question | "Unsettled: …" beside the model it is about | v2 `Issue` with status `tbd` or `tbr` ([p. 553][s2-553], [p. 555][s2-555]) |
| Why it is so | "Rationale:" and a link to the plan's decision. The reasoning stays in the plan | v1 «rationale» (§7.3.2.5, [p. 59][s1-59]); v2 `Rationale.explanation` ([p. 553][s2-553]) |
| Whom a file is for | One viewpoint line at the top: for whom, answering what | v1 *Viewpoint* (§7.3.2.8, [p. 60][s1-60]); v2 framed concerns (§7.26.3, [p. 185][s2-185]). A file is a view, and serves one viewpoint |
| How two facts relate | *derives from*, *refines*, *satisfies*, *verifies*. *Traces to* only when none fits | v1 keeps trace apart from the others: its meaning is weak (§16.1, [p. 200][s1-200]); UML «Derive», «Refine», «Trace» (Table 22.1, [p. 722][u-722]–[p. 724][u-724]) |
| What satisfies a rule | "Enforced by:" naming code, a gateway's behaviour or a check, never a diagram page | A house caption: SBVR leaves enforcement out of its scope (K.1.4.1, [K p. 10][k10]), and Annex G adds captions of its own under each rule (G.7, [G p. 66][g66]). The page that draws it goes in "Drawn:" |
| Statements only | What is true now. No dates, issue numbers or "used to" | History lives in plans; the rationale link is the bridge |

The [sysml](modeling:sysml) skill's `references/model-to-docs.md` has the full viewpoint header,
for a file that needs more than one line.

### From a real reconciliation

A run that took a stale folder to this shape added these. Put them in every writer's brief from
the start, so the polish pass stays small.

- **Write as intended, note the code.** State a requirement as the maintainer's rulings and the
  diagram mean it, then add "Mismatch: the code …" where the code differs. Never adopt the code's
  behaviour silently. That run's real findings, a security gap among them, surfaced this way.
- **Fixed note forms.** Always "Mismatch: the code …" and "Unsettled: …", word for word, so the
  plan can collect them.
- **Anchors.** GitHub gives a `**X-n.**` paragraph no anchor, so a link to an ID points at the
  section heading above it.
- **Advices get their own prefix,** `ADV-n`. SBVR keeps an advice apart from a rule: an advice
  permits, and is never a rule (16.1.2, [p. 111][sbvr-111]).
- **Code identifiers go in the vocabulary's "In the code" column,** never in Synonyms. A synonym
  must work in place of the term in a statement (A.4.11, [p. 298][sbvr-298]); the code's names
  are another speech community's ([p. 52][sbvr-52]), and listing them as synonyms makes homonyms.
- **`requirements.md` is kept by hand.** It is checked, never generated: a generator would
  overwrite the edits.
- **A gitignored ledger** (such as `.superpowers/sdd/`) is cited by name, never linked: the link
  resolves nowhere.
- **A repository under a personal account** is named by its path, never linked: the link would
  carry a personal name.

## Where each fact lives

Each kind of fact has one owner. Everything else is a view of it, and links to its ID. A table that
repeats another file's facts is a view too: it links, or it is generated.

The full table, ready for a README, is in
[references/folder-contract.md](references/folder-contract.md). In short: the spec owns what must
be, the vocabulary owns what words mean, the diagram owns the drawing, the README owns how to
start, the wiki owns how to operate, the plan owns why and what is next, and the build ledger owns
whether a check passed.

## Diagrams point at the spec

The diagram lives beside the spec, in its folder. A cell's `spec` data property names the IDs it
draws, comma-separated: `PROC-3, RULE-2`. The cell is the source; a requirement's "Drawn:" line is
the reverse link, checked against the cells and never matched by label.

BPMN DI backs this: each shape references exactly one model element, and an element is drawn at
most once per diagram (BPMN 2.0.2 §12.2.1, [p. 398][b-398]). UML DI does the same with
`modelElement` (UML 2.5.1 B.2.2, [p. 730][u-730]).

The drawio [draw](drawio:draw) and [edit](drawio:edit) briefs set `spec` on each cell whose IDs a
task gives, and [reconcile](drawio:reconcile) finds drift by these IDs before it falls back to
labels.

## The living plan

A spec folder has one living plan in `docs/superpowers/plans/`. It overlays
[writing-plans](superpowers:writing-plans) for this one plan, and doesn't replace it. Its sections,
in order:

1. A History header: when, from what, and that the spec carries no history of its own.
2. **Where we are:** five to eight bullets.
3. **Next**, in order. Each item names the IDs it makes true and why it is there.
4. A table mapping each Mismatch to the Next item that fixes it.
5. Questions for the maintainer, grouped by the Next item that needs them.
6. Decisions to revisit, each with a recommendation.
7. A **Log**, newest last.

## Superpowers docs stay apart

Specs, plans and their diagrams live only under `docs/superpowers/`, apart from the README and the
wiki. They are working docs, pruned and reshaped as the work moves. A README or wiki page links to
a spec's IDs; it never copies a requirement. [docs-round](ultrapowers:docs-round) owns the README
and the wiki, and its claims ledger cites the spec's IDs.

## Check it

The check script ships beside this skill. From this skill's folder:

```sh
python3 scripts/check.py <spec folder> [--diagram <file.drawio>] [--cite <path>...] [--drawn] [--labels]
```

It prints one line per problem and exits 1, or prints `ok`. It fails when an ID is defined twice,
a cited ID or a relative link resolves nowhere, a cell's `spec` names an unknown ID, or a
requirement not marked *(proposed)* lacks a satisfier or a verifier. It warns on a behavioural
rule without *must*, *must not* or *may … only*, and on a term spelt otherwise than the vocabulary
has it.

- `--cite` names other places whose citations of the spec's IDs must resolve: plans, code,
  READMEs. That is how a sweep is proven.
- `--drawn` lists each diagram page's cells with their labels and `spec` IDs, for a reconcile to
  read; `--labels` lists every label. Both need `--diagram`.
- A cited ID counts only when the folder uses its prefix, so `HTTP-2` in prose is left alone. A
  "Drawn" entry is checked only with `--diagram`, and "not yet" says nothing is drawn.

Run it before a change to a spec folder is called done.

## Links out

| Skill | Follow it when |
|---|---|
| [sbvr](modeling:sbvr) | you write the vocabulary or the rulebook |
| [bpmn](modeling:bpmn) | you write a process or an exchange between parties |
| [uml](modeling:uml) | you write a state machine, or a sequence for an exchange |
| [sysml](modeling:sysml) | you write the system, the requirements table, a trace matrix or a full viewpoint header |
| [editor](drawio:editor) | you are about to touch the diagram in a live draw.io editor |
| [reconcile](drawio:reconcile) | the diagram no longer matches the spec |
| [brainstorming](superpowers:brainstorming) | there is no spec yet, and what to build is still open |
| [writing-plans](superpowers:writing-plans) | you write any plan; the living plan above overlays it |
| [reconcile-docs](ultrapowers:reconcile-docs) | the folder is stale, contradicts itself or carries history |
| [natural-writing](ultrapowers:natural-writing) | always: a model-shaped spec is still prose for people |
| [docs-round](ultrapowers:docs-round) | the README and the wiki that advertise the spec |

[k-136]: https://www.omg.org/spec/KerML/1.0/PDF#page=136
[s2-165]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165
[s2-185]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185
[s2-553]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553
[s2-554]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554
[s2-555]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555
[s1-58]: https://www.omg.org/spec/SysML/1.7/PDF#page=58
[s1-59]: https://www.omg.org/spec/SysML/1.7/PDF#page=59
[s1-60]: https://www.omg.org/spec/SysML/1.7/PDF#page=60
[s1-200]: https://www.omg.org/spec/SysML/1.7/PDF#page=200
[u-722]: https://www.omg.org/spec/UML/2.5.1/PDF#page=722
[u-724]: https://www.omg.org/spec/UML/2.5.1/PDF#page=724
[u-730]: https://www.omg.org/spec/UML/2.5.1/PDF#page=730
[b-398]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=398
[sbvr-52]: https://www.omg.org/spec/SBVR/1.5/PDF#page=52
[sbvr-111]: https://www.omg.org/spec/SBVR/1.5/PDF#page=111
[sbvr-298]: https://www.omg.org/spec/SBVR/1.5/PDF#page=298
[g66]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=66
[k10]: https://www.omg.org/cgi-bin/doc?formal/19-10-10.pdf#page=10
