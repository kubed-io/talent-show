---
name: model-docs
description: Use when writing, splitting, reviewing or checking a spec under docs/superpowers/, and before drafting any spec at all - which model (SBVR vocabulary and rules, BPMN process, UML states, SysML system and requirements) each fact belongs in, when one spec.md splits into a folder, stable IDs, (proposed), Mismatch and Unsettled notes, diagram cells that name the ID they draw, and the shape of a living plan. Use it too when a README, wiki page, plan or code comment cites a spec, to know which file owns the fact.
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
order, vocabulary first, and a requirements section last. The requirements section is the table
that names what satisfies and what verifies each ID, *(proposed)* rows included, even when nothing
is built yet: it is where the gaps show. Twenty requirements in one area need no folder.

Split when a model outgrows a screen, or when it gets a diagram page of its own. The model then
moves to the file the table names, keeps its IDs, and the folder gains a README: its contract,
from [references/folder-contract.md](references/folder-contract.md). The contract holds the files
table, the where-each-fact-lives table and the folder's rules.

## The conventions

Each convention is ours. Where it rests on an OMG clause, the clause and page are in the
[sysml](modeling:sysml) skill's `references/model-to-docs.md`, which owns them.

- **Stable IDs:** `**PREFIX-n.**` once, opening the paragraph that defines it. One prefix per kind
  of element: a rulebook has `RULE-n` and `ADV-n`, a state machine `STATE-n` and `T-n`. A number
  is never reused: a removed one leaves a gap.
- **Built or proposed:** *(proposed)* after a requirement not yet built; nothing after a built one.
- **To be removed:** *(to go)* after a built one that a plan removes; it goes when that work ships.
- **Where the code differs:** "Mismatch: the code …" under the requirement.
- **An open question:** "Unsettled: …" beside the model it is about.
- **Why it is so:** "Rationale:" and a link to the plan's decision. The reasoning stays in the plan.
- **Whom a file is for:** one viewpoint line at the top, for whom and answering what. The full
  header is in model-to-docs.
- **How two facts relate:** *derives from*, *refines*, *satisfies*, *verifies*; *traces to* only
  when none fits. Satisfy and verify are written only in `requirements.md`.
- **What keeps a rule:** "Enforced by:" under the rule, naming code, a gateway's behaviour or a
  check, never a diagram page. It is an SBVR house caption: the [sbvr](modeling:sbvr) skill's
  `references/structured-english.md`, *House captions*.
- **Statements only:** what is true now. No dates, issue numbers or "used to".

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
- **Advices get their own prefix,** `ADV-n`, as the sbvr skill's `references/structured-english.md`
  says under *Rule IDs*.
- **Code identifiers go in the vocabulary's "In the code" column,** never in Synonyms: the sbvr
  skill's *House captions* says why.
- **`requirements.md` is kept by hand:** the sysml skill's `references/model-to-docs.md`,
  *Requirements table*.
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

The diagram lives beside the spec, in its folder. A cell's `spec` data property names the one ID
it draws: `PROC-3`. Where another tool keeps it is on that tool's page in
[drawing-tools](modeling:drawing-tools), under *Carry IDs*. The cell is the source; a "Drawn:" entry is the reverse link, naming the page
and the cell's id, never a label alone, and checked against the cells.
A term has no ID, so its cell carries no `spec`; its Drawn still names the page and the cell's id.

BPMN DI backs this: each shape references exactly one model element, and an element is drawn at
most once per diagram (BPMN 2.0.2 §12.2.1, [p. 398][b-398]). UML DI does the same with
`modelElement` (UML 2.5.1 B.2.2, [p. 730][u-730]).

Hand the drawing to the [diagrammer](modeling:diagrammer), which works in the tool your workspace uses. Its
briefs [new-drawing](modeling:new-drawing) and [edit-drawing](modeling:edit-drawing) put in the IDs that the task gives, and
[reconcile-diagram](modeling:reconcile-diagram) finds drift by them before it falls back to labels.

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
python3 scripts/check.py <spec folder> [--diagram <file>]... [--cite <path>...] [--drawn] [--labels]
```

It prints one line per problem and exits 1, or prints `ok`. It fails when an ID is defined twice,
a cited ID or a relative link resolves nowhere, a reference link has no definition, a cell's `spec` names an unknown ID or an
element that a text drawing no longer has, or a requirement not marked *(proposed)* lacks a satisfier or a verifier. It warns, and still passes:

- on a behavioural rule without *must*, *must not*, *may … only*, *it is obligatory that* or *it
  is prohibited that*; never on an advice;
- on a reference definition no link uses;
- on a term spelt otherwise than the vocabulary has it;
- on a "Drawn" entry that no cell's `spec` names. Drawing by label alone is normal until a
  reconcile adds `spec`, so this stays a warning.

Its options:

- `--diagram` takes a `.drawio` file, Mermaid (`.mmd`), PlantUML (`.puml`), or a Markdown page with
  blocks of those two. Give it once for each file: a "Drawn" ID may be in any of them.
- `--cite` names other places whose citations of the spec's IDs must resolve: plans, code,
  READMEs. That is how a sweep is proven.
- `--drawn` lists each diagram page's cells with their labels and `spec` IDs, for a reconcile to
  read; `--labels` lists every label. Both need `--diagram`. Of a text drawing they show the
  elements that carry an ID; the rest is there to read.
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
| [drawing-tools](modeling:drawing-tools) | you draw something of the spec: which tool, and how it carries an ID |
| [reconcile-diagram](modeling:reconcile-diagram) | the diagram may no longer match the spec |
| [brainstorming](superpowers:brainstorming) | there is no spec yet, and what to build is still open |
| [writing-plans](superpowers:writing-plans) | you write any plan; the living plan above overlays it |
| [ask-workspace](ultrapowers:ask-workspace) | a fact for the spec is somewhere in the code or in another repository |
| [reconcile-docs](ultrapowers:reconcile-docs) | the folder is stale, contradicts itself or carries history |
| [natural-writing](ultrapowers:natural-writing) | always: a model-shaped spec is still prose for people |
| [docs-round](ultrapowers:docs-round) | the README and the wiki that advertise the spec |

[u-730]: https://www.omg.org/spec/UML/2.5.1/PDF#page=730
[b-398]: https://www.omg.org/spec/BPMN/2.0.2/PDF#page=398
