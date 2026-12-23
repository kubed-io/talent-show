# The folder contract

A spec folder opens with a README that says what each file holds, where each kind of fact lives,
and the rules every file in the folder keeps. Copy the template, fill each `<…>`, and delete the
rows for files the folder doesn't have. The reasons behind each rule are in
[the conventions](../SKILL.md#the-conventions); the README states the rules, not their grounding.

A one-file area (`spec.md`) needs no README. It opens with its viewpoint line, and its sections
follow the files table's order.

## Template

````markdown
# <Area>

> **Viewpoint.** For <who reads this folder>, who ask: <the questions it answers>.

<One paragraph: what this area is, and what it leaves to other folders.> Why each part is so, and
what is next, is in [the plan](../../plans/<plan>.md). This folder states only what is true now.

## Files

| File | Language | IDs | Diagram page | Covers |
|---|---|---|---|---|
| [vocabulary.md](vocabulary.md) | SBVR vocabulary | none: a term is its own key | `<file>.drawio`, page `<page>` | <the terms of this area> |
| [rules.md](rules.md) | SBVR rulebook | `RULE-n`, `ADV-n` | — | <what must, must not or may be> |
| [process.md](process.md) | BPMN 2.0.2 process | `PROC-n` | `<file>.drawio`, page `<page>` | <the ordered work, its waits and events> |
| [<exchange>.md](<exchange>.md) | BPMN 2.0.2 collaboration | `<PREFIX>-n` | `<file>.drawio`, page `<page>` | <one exchange between parties> |
| [states.md](states.md) | UML 2.5.1 state machine | `STATE-n`, `T-n` | `<file>.drawio`, page `<page>` | <the positions a <thing> moves through> |
| [system.md](system.md) | SysML parts, ports and flows | `SYS-n` | `<file>.drawio`, page `<page>` | <the parts and what flows between them> |
| [requirements.md](requirements.md) | SysML requirements table | none: a view, it owns no IDs | — | <every requirement, its satisfier and verifier, built or proposed> |

## Where each fact lives

Each kind of fact has one owner. Every other place links to the owner's ID and never restates it.

| Fact | Lives in | Others do | Never in |
|---|---|---|---|
| What the system must do, and what must never be | The model file that owns its prefix, under its ID | Link to the ID | A README, a wiki page, a code comment |
| What a word means | `vocabulary.md`, once | Use the term; link its first use in a file | Any other file |
| The parts, their ports and what flows between them | `system.md` | Name the part's ID | A README |
| Which element meets each requirement, and whether it is built | `requirements.md`, a view | — | Nowhere else: the table only links |
| A drawing | The diagram; each cell's `spec` property names the one ID it draws | "Drawn:" names the page and the cell's id | A second diagram of the same view |
| How to start, install or deploy | The README of the folder that holds the code | Link to it | The spec |
| How to use or operate it | The wiki | Link the spec's IDs | The spec |
| Why it is so, and what is next | [The plan](../../plans/<plan>.md) | "Rationale:" and a link, under a requirement | The spec's prose |
| Whether a check passed, and when | The build ledger, `<ledger path>` (named, not linked, when it is gitignored) | The requirements table names the check, not its result | The spec |
| Where the code differs from the spec | "Mismatch: the code …" under the requirement | The plan schedules the fix | A code comment alone |
| A question still open | "Unsettled: …" beside the model it is about | The plan groups it under the work that needs it | A chat or an issue alone |
| Why one line of code is so | A comment beside it, citing the ID | — | The spec |

## Rules

- An ID is written `**PREFIX-n.**` once, at the start of the paragraph that defines it, in the
  file that owns its prefix. A number is never reused; a removed one leaves a gap.
- A link to an ID points at the section heading above it.
- *(proposed)* marks a requirement not yet built: SysML's status `open`. One without the mark is
  built, `done`, and names what satisfies it and what verifies it.
- A requirement says what is intended. Where the code differs, a note says so, in the words
  "Mismatch: the code …" (SysML's Issue). An open question reads "Unsettled: …".
- Each file opens with a one-line viewpoint: for whom, answering what.
- Two facts are related by *derives from*, *refines*, *satisfies* or *verifies*; *traces to* only
  when none of them fits. Satisfy and verify are written only in `requirements.md`.
- "Enforced by:" names the code, behaviour or check that keeps a rule. "Drawn:" names the page
  and the cell's id, never a label alone. A rule's row in `requirements.md` links to its "Enforced
  by:" and doesn't restate it.
- Code identifiers sit in the vocabulary's "In the code" column, never among the synonyms.
- Statements only: no dates, no issue numbers, no "used to". History lives in the plan.
- A change to this folder is done when the check prints `ok`:
  `python3 <model-docs>/scripts/check.py <this folder> --diagram <file>.drawio`.
````

## Filling it in

- **Viewpoint.** Name a reader and their questions, not a topic: "For the operators of the relay,
  who ask: what happens to a delivery that fails?"
- **Files.** Keep the table's order: vocabulary first, the requirements table last. A file's
  Covers cell is its purpose, one line.
- **IDs.** One prefix per kind of element, short and upper-case: `RULE-n` and `ADV-n` in the
  rulebook, `STATE-n` and `T-n` in a state machine. An exchange file takes a prefix of its own.
- **Diagram page.** The diagram lives beside the README. Write "—" for a file no page draws.
- **The vocabulary's columns,** "In the code" among them, are the [sbvr](modeling:sbvr) skill's
  `references/structured-english.md`.
- **Where each fact lives.** Delete a row only when the project has no such place (no wiki, no
  build ledger). Add a row for a kind of fact the project keeps somewhere else, with its owner.
- **The check line.** `<model-docs>` is where the [model-docs](../SKILL.md) skill is installed;
  give the path the project's contributors use.
