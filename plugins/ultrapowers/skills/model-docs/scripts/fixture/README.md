# Book loans

> **Viewpoint.** For a library's desk staff, who ask: who may borrow a book, for how long, and
> what happens when it comes back late?

This folder specifies how a library lends books to its members and takes them back. Fines beyond
a late fee, and buying books, are left to other folders. It states only what is true now.

## Files

| File | Language | IDs | Diagram page | Covers |
|---|---|---|---|---|
| [vocabulary.md](vocabulary.md) | SBVR vocabulary | none: a term is its own key | `diagram.drawio`, page `1 · Loans` | the words of book loans |
| [rules.md](rules.md) | SBVR rulebook | `RULE-n`, `ADV-n` | — | who may borrow, and for how long |
| [process.md](process.md) | BPMN 2.0.2 process | `PROC-n` | `diagram.drawio`, pages `1 · Loans` and `2 · Fees` | lending a book, its return, and a late fee |
| [requirements.md](requirements.md) | SysML requirements table | none: a view, it owns no IDs | — | every requirement, its satisfier and verifier |

## Rules

- An ID is written `**PREFIX-n.**` once, in the file that owns its prefix. A link to an ID points
  at the section heading above it, such as [the borrowing rules](rules.md#borrowing).
- The build ledger, `.superpowers/sdd/ledger.md`, is gitignored: it is named, never linked.
- A change to this folder is done when the check prints `ok`:
  `python3 check.py fixture --diagram fixture/diagram.drawio`.
