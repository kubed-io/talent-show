# SysML written down: requirements, a system and views in Markdown

How to write a SysML-shaped model as Markdown files that people read: a requirements table, a
trace matrix, a system document, and any spec file as a view. In a modelling tool the model is
stored once and tables and documents are generated from it, so they never drift. In a Markdown
folder each file is both the store and the view, so drift stays out only while each fact has one
owning file and every other mention links to its ID.

The folder these files live in, the table of where each kind of fact lives, the ID and note
conventions and the check script belong to the [model-docs](ultrapowers:model-docs) skill. This
file gives each shape and the SysML it rests on.

Citations: **v1** is SysML 1.7, **v2** is SysML 2.0 Language, **KerML** is KerML 1.0 and **T**
is the v1 to v2 Transformation. Each gives the clause, its title and the PDF page. The IDs in the
examples are illustrative.

## Why one owner per fact

SysML gives three tools for it:

1. **Ownership.** An element has at most one owner, and deleting the owner deletes it (KerML
   §7.2.2.1, [p. 42][k-42]). An element lives in one namespace; v1 reuses one by a read-only
   `«copy»` of a master (v1 §16.1 *Overview*, [p. 199][s1-199]), and v2 has no copy at all (T
   §7.8.8.2, Table 33, [p. 627][t-627]). So each kind of fact has one home.
2. **Views expose, they do not own.** A view pulls elements in by `expose`, an import (v1
   §7.3.2.3 *Expose*, [p. 58][s1-58]; v2 §7.26.2 *View Definitions and Usages*,
   [p. 184][s2-184]). Every place other than the home is a view of the fact, and links to its
   ID.
3. **Typed relationships across homes.** Satisfy, verify, derive, refine, rationale and problem
   say how a fact in one home bears on a fact in another. Trace is the weak fallback, kept apart
   from the rest (v1 §16.1, [p. 200][s1-200]).

| SysML | A spec folder |
|---|---|
| System model | The whole folder: every requirement, rule, term and part, each with an ID |
| Package (namespace) | One file. It owns the elements whose IDs carry its prefix |
| View | The same file, read as a document. Its sections are nested views, in order (v2 §7.26.1 *Views and Viewpoints Overview*, [p. 181][s2-181]) |
| Viewpoint | The header line at the top of the file (below) |
| Expose | A link to an ID another file owns |
| Composite view | The folder's README, listing the files in reading order |
| Rendering | A diagram page. A cell that names the ID it draws is the model-to-artifact correspondence v2 allows (§7.26.1, [p. 181][s2-181]) |

A requirement's text sits under its bold ID in the file that owns it, as `doc` sits inside its
element (v2 §7.21.2 *Requirement Definition and Usage*, [p. 165][s2-165]; KerML §7.2.4.2
*Comments and Documentation*, [p. 45][k-45]). The ID is a short name, a modeller-chosen
identifier whose uniqueness is the modeller's job (KerML §8.3.2.1.2 *Element*, [p. 136][k-136]).
The rule that it never changes and is never reused is ours: see the short-name row of
[v2-language.md](v2-language.md#namespaces-imports-and-annotations).

## Typed trace words

Write the relationship's name, never a bare citation. *Derives from*, *refines* and *traces to*
are written under the element at their tail and name the element at their head. Satisfy and
verify are written in one place only, the requirements table: one row per requirement names the
tails from the head, as "Satisfied by" and "Verified by", the way v1's callouts do (v1 §16.2,
Table 16.2, [p. 201][s1-201], [p. 202][s1-202]). A part, a process step or a test never says
which requirement it satisfies or verifies.

| Write | Under | Naming | v1 | v2 |
|---|---|---|---|---|
| *derives from* | the derived requirement | the requirement it follows from | `«deriveReqt»`, both ends requirements (§16.3.2.3 *DeriveReqt*, [p. 206][s1-206]) | `Derivation`, `#original` and `#derive` ends (§9.6.2.2.1 *Derivation*, [p. 578][s2-578]) |
| *refines* | the more precise element: a use case, a process | the element it makes precise | `«refine»`, one client and one supplier (§16.3.2.5 *Refine*, [p. 207][s1-207]) | a dependency marked `Refinement` (§9.3.2.2.3 *Refinement*, [p. 554][s2-554]) |
| *satisfies* | the requirements table's "Satisfied by": a part, a gateway, code | the requirement | `«satisfy»`, any named element as client (§16.3.2.7 *Satisfy*, [p. 208][s1-208]) | `satisfy R by x`, an assertion (§7.21.4 *Satisfy Requirement Usages*, [p. 168][s2-168]) |
| *verifies* | the requirements table's "Verified by": a test, inspection, analysis or demonstration | the requirement | `«verify»` (§16.3.2.9 *Verify*, [p. 210][s1-210]) | `verify` in a verification case's objective (§7.24.2 *Verification Case Definitions and Usages*, [p. 176][s2-176]) |
| *traces to* | any element | any element | `«trace»`, weak, binary (§16.3.2.8 *Trace*, [p. 209][s1-209]) | a plain dependency with metadata (T §7.8.8.3.41 *Trace_Mapping*, [p. 654][t-654]) |

*Traces to* is the fallback when none of the others fits. Never use it beside a specific one for
the same pair (v1 §16.1, [p. 200][s1-200]). A diagram page satisfies nothing: it draws, and goes
under "Drawn:".

## Status, mismatches, open questions and rationale

v1 leaves status to the user (v1 §16.1, [p. 199][s1-199]). v2's metadata library has a status
enumeration and notes for issues and rationale (v2 §9.3.2 *Modeling Metadata*, [p. 553][s2-553];
details in [v2-requirements-and-cases.md](v2-requirements-and-cases.md)). In Markdown they map
like this:

| SysML | In the spec | Note |
|---|---|---|
| `StatusKind::open` | *(proposed)* after the ID | Not built yet. Needs no satisfier or verifier |
| `StatusKind::done` | No mark: built | Satisfied, and verified with a `pass`. The verdict lives in the build ledger, not the spec (v1 §16.3.3.1.1 *VerdictKind*, [p. 211][s1-211]) |
| `StatusKind::tbd`, `tbr`, `tbc` | An "Unsettled: …" note under the requirement | To be determined, resolved or confirmed ([p. 555][s2-555]) |
| `StatusKind::closed` | The requirement is removed. Its ID is left as a gap, never reused | Our rule: code, diagram cells and old plans cite IDs, and a reused one would re-point them |
| `Issue` (v2), `«problem»` (v1) | A "Mismatch: the code …" note under the requirement | The code differs from the requirement. The plan schedules the fix (v2 §9.3.2.2.1 *Issue*, [p. 553][s2-553]; v1 §7.3.2.4 *Problem*, [p. 58][s1-58]) |
| `Rationale` (v2), `«rationale»` (v1) | "Rationale:" and a link to the plan's decision | The reasoning stays in the plan. v1's rationale may reference more detailed documentation; v2's `explanation` points at, for example, a trade study (v1 §7.3.2.5 *Rationale*, [p. 59][s1-59]; v2 §9.3.2.2.2, [p. 553][s2-553]) |

## Requirements table

`requirements.md` is a view: one row per requirement, each defined in another file. It owns no
IDs. It is kept by hand and checked, never generated: a generator would overwrite the edits made
to it. The [model-docs](ultrapowers:model-docs) check fails a row that isn't *(proposed)* and
names no satisfier or verifier, which is v1's requirements table (§16.3.1.5, [p. 203][s1-203])
made into a test.

```markdown
| ID | Requirement | Satisfied by | Verified by | Derived from | Status |
|---|---|---|---|---|---|
| [ORD-3](orders.md#receipts) | Receipt always sent | [SYS-4 mailer](system.md#parts) | `tests/test_receipt.py::test_failed_payment` (test) | [RULE-12](rules.md#payments) | built |
| [ORD-7](orders.md#refunds) | Refund within a day | [SYS-6 refund worker](system.md#parts) | — | [RULE-15](rules.md#refunds) | *(proposed)* |
| [RULE-12](rules.md#payments) | Paid before shipped | [Enforced by](rules.md#payments) | `tests/test_ship.py::test_unpaid` (test) | — | built |
```

A rule's row links to the rule's "Enforced by" caption, which stays in the rulebook as an SBVR
house caption (the [sbvr](modeling:sbvr) skill's `references/structured-english.md`), rather than
restating it.

| Column | Based on |
|---|---|
| ID | v1 `id` (§16.3.2.1 *AbstractRequirement*, [p. 204][s1-204]); v2 short name (§7.21.2, [p. 165][s2-165]) |
| Requirement | A short name and the link, not the text. v1's example tables show the text (Figure D.14, [p. 261][s1-261]) because a tool generates them from one model; copied by hand, the text is an unenforced `«copy»` (§16.3.2.2 *Copy*, [p. 205][s1-205]) |
| Satisfied by | v1 `/satisfiedBy`, any named element (§16.3.2.7, [p. 208][s1-208]); v2 `satisfy … by`, the satisfier conforming to the subject (§7.21.1 *Requirements Overview*, [p. 161][s2-161]; §7.21.4, [p. 168][s2-168]). Prefer a part's ID from `system.md`, which links on to the code |
| Verified by | v1 `/verifiedBy`, a test case or other element (§16.3.2.9, [p. 210][s1-210]); v2 `verify` in an objective, the method one of inspect, analyze, demo or test (§7.24.2, [p. 176][s2-176]). Name the check and, in brackets, the method |
| Derived from | v1 `/derivedFrom` (§16.3.2.1, [p. 204][s1-204]; §16.3.2.3, [p. 206][s1-206]); v2 `Derivation` (§9.6.2.2.1, [p. 578][s2-578]). A system requirement derived from a business rule is v1's own example (§16.3.2.3, [p. 206][s1-206]) |
| Status | v2 `StatusInfo.status` (§9.3.2.2.4–5 *StatusInfo*, *StatusKind*, [p. 554][s2-554], [p. 555][s2-555]), mapped as above |

Two optional columns: **Rationale**, a link to the plan (v1 §16.3.1.5, [p. 203][s1-203];
§7.3.2.5, [p. 59][s1-59]), and **Refined by**, a diagram page or use case (v1 §16.3.2.5,
[p. 207][s1-207]).

## Trace matrix

Rows are requirements, columns the elements they relate to, and a cell names the relationship.
The relationship fixes the direction, so a cell needs no arrow.

| | SYS-4 mailer | SYS-6 refund worker | `test_receipt.py` | RULE-12 |
|---|---|---|---|---|
| ORD-3 | satisfy | | verify | derive |
| ORD-7 | | satisfy | | |

Based on v1's sparse matrix of source, target and dependency kind (§16.3.1.5, [p. 203][s1-203]),
the allocation matrix (v1 §15.4.3 *Tabular Representation*, [p. 196][s1-196]) and v2's grid view
for relationship matrices (§9.2.20.2.5 *GridView*, [p. 549][s2-549]). It repeats the
requirements table's links, so never keep both by hand: build the matrix from the table when
someone needs the grid.

## System document

`system.md` owns the parts, ports and flows, in three tables in this order.

**Parts**

| ID | Part | Kind | Part of | Its README |
|---|---|---|---|---|
| SYS-1 | order service | system | — | link |
| SYS-4 | mailer | service | order service | link |
| SYS-6 | refund worker | job | order service | link |

v1 part property of a block (§8.1 *Overview*, [p. 63][s1-63]); v2 part usage nested in a
composite part (§7.11.1 *Parts Overview*, [p. 90][s2-90]). *Kind* is the definition the part is
a usage of. What a part satisfies goes in the [requirements table](#requirements-table), not
here.

**Ports**

| ID | Part | Port | Type | Feature | Direction |
|---|---|---|---|---|---|
| SYS-10 | order service | `order.paid` topic | event interface | paid event | out |
| SYS-11 | mailer | inbox queue | event interface | paid event | in |

v1 proxy port typed by an interface block (§9.1.3, [p. 107][s1-107]); v2 port typed by a port
definition (§7.12.1 *Ports Overview*, [p. 93][s2-93]). *Feature* and *Direction* are what **can**
flow: v1 flow property, `in`, `out` or `inout` (§9.3.2.7 *FlowDirectionKind*, [p. 121][s1-121]);
v2 directed feature ([p. 93][s2-93]).

**Flows**

| ID | From | To | Carries | Kind | Over |
|---|---|---|---|---|---|
| SYS-20 | order service.`order.paid` topic | mailer.inbox queue | paid event | message | message broker |

*From* and *To* are port features. *Carries* is what **does** flow, the conveyed item (v1 §9.1.4,
[p. 108][s1-108]; §9.3.2.12 *ItemFlow*, [p. 125][s1-125]). *Kind* is message, streaming flow or
succession flow (v2 §7.16.1 *Flows and Messages Overview*, [p. 113][s2-113]). *Over* is the
connector or interface the flow needs (v1 §9.3.2.12 constraint 1, [p. 125][s1-125]; v2 §7.14.1
*Interfaces Overview*, [p. 106][s2-106]).

Two optional tables: an **allocation** table, one row per process task "from" and the part "to"
that performs it (v1 §15.3.1.1 *Tables*, [p. 190][s1-190]), and an **N2 chart** of parts against
parts (v1 Annex A.2 *Guidelines*, [p. 229][s1-229]). The elements behind these tables:
[v1-structure.md](v1-structure.md) and [v2-structure.md](v2-structure.md).

## A spec file as a view

Each file opens with its viewpoint: v1's viewpoint attributes (§7.3.2.8 *Viewpoint*,
[p. 60][s1-60]) and the concerns a v2 viewpoint frames (§7.26.3, [p. 185][s2-185]).

```markdown
# Refunds

> **Viewpoint.** For the maintainers and the agents that change the refund worker, who ask:
> what must a refund do, and what must never happen in it? Language: SysML requirements. Each
> requirement is one paragraph, its ID in bold, then "Drawn:". What satisfies and verifies each
> is in [requirements.md](requirements.md). Subject:
> the refund worker. Uses: terms from [the vocabulary](vocabulary.md), rules from
> [rules.md](rules.md), parts from [system.md](system.md). Complete for refunds; payments are
> in [payments.md](payments.md).
```

| Header part | Based on |
|---|---|
| For … who ask … | Stakeholders and their concerns (v1 §7.3.2.6 *Stakeholder*, [p. 59][s1-59]; §7.3.2.8, [p. 60][s1-60]; v2 `frame concern`, §7.26.3, [p. 185][s2-185]) |
| Language | Viewpoint `language` (v1 §7.3.2.8, [p. 60][s1-60]). It may be any language: SBVR, BPMN, a UML state machine |
| Each requirement is … | Viewpoint `presentation` ([p. 60][s1-60]) |
| Subject | v2 requirement subject (§7.21.1, [p. 161][s2-161]): what every requirement in the file constrains, and what "Satisfied by" is checked against |
| Uses | Expose (v1 §7.3.2.3, [p. 58][s1-58]; v2 §7.26.2, [p. 184][s2-184]) |
| Complete for … | The diagram description's completeness field (v1 Annex A.1, [p. 228][s1-228]) |

A view conforms to exactly one viewpoint (v1 §7.3.2.7 *View*, [p. 60][s1-60]): one header per
file, and never a second audience mixed in. The purpose is the README's description of the file,
and the method is the folder's rules and its check (v1 `/method`, [p. 60][s1-60]). The rest of
viewpoints: [v1-diagrams.md](v1-diagrams.md#views-and-viewpoints) and
[v2-views.md](v2-views.md#a-view-as-a-document).

## Neighbours

- [model-docs](ultrapowers:model-docs): the folder, where each fact lives, when to split, and the
  check.
- [v1-requirements.md](v1-requirements.md) and
  [v2-requirements-and-cases.md](v2-requirements-and-cases.md): the relationships behind the
  trace words.
- The [sbvr](../../sbvr/SKILL.md) skill: business rules and the vocabulary, which requirements
  derive from.

[s1-58]: https://www.omg.org/spec/SysML/1.7/PDF#page=58
[s1-59]: https://www.omg.org/spec/SysML/1.7/PDF#page=59
[s1-60]: https://www.omg.org/spec/SysML/1.7/PDF#page=60
[s1-63]: https://www.omg.org/spec/SysML/1.7/PDF#page=63
[s1-107]: https://www.omg.org/spec/SysML/1.7/PDF#page=107
[s1-108]: https://www.omg.org/spec/SysML/1.7/PDF#page=108
[s1-121]: https://www.omg.org/spec/SysML/1.7/PDF#page=121
[s1-125]: https://www.omg.org/spec/SysML/1.7/PDF#page=125
[s1-190]: https://www.omg.org/spec/SysML/1.7/PDF#page=190
[s1-196]: https://www.omg.org/spec/SysML/1.7/PDF#page=196
[s1-199]: https://www.omg.org/spec/SysML/1.7/PDF#page=199
[s1-200]: https://www.omg.org/spec/SysML/1.7/PDF#page=200
[s1-201]: https://www.omg.org/spec/SysML/1.7/PDF#page=201
[s1-202]: https://www.omg.org/spec/SysML/1.7/PDF#page=202
[s1-203]: https://www.omg.org/spec/SysML/1.7/PDF#page=203
[s1-204]: https://www.omg.org/spec/SysML/1.7/PDF#page=204
[s1-205]: https://www.omg.org/spec/SysML/1.7/PDF#page=205
[s1-206]: https://www.omg.org/spec/SysML/1.7/PDF#page=206
[s1-207]: https://www.omg.org/spec/SysML/1.7/PDF#page=207
[s1-208]: https://www.omg.org/spec/SysML/1.7/PDF#page=208
[s1-209]: https://www.omg.org/spec/SysML/1.7/PDF#page=209
[s1-210]: https://www.omg.org/spec/SysML/1.7/PDF#page=210
[s1-211]: https://www.omg.org/spec/SysML/1.7/PDF#page=211
[s1-228]: https://www.omg.org/spec/SysML/1.7/PDF#page=228
[s1-229]: https://www.omg.org/spec/SysML/1.7/PDF#page=229
[s1-261]: https://www.omg.org/spec/SysML/1.7/PDF#page=261
[s2-90]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90
[s2-93]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93
[s2-106]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106
[s2-113]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113
[s2-161]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161
[s2-165]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165
[s2-168]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168
[s2-176]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176
[s2-181]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181
[s2-184]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=184
[s2-185]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185
[s2-549]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=549
[s2-553]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553
[s2-554]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554
[s2-555]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555
[s2-578]: https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578
[k-42]: https://www.omg.org/spec/KerML/1.0/PDF#page=42
[k-45]: https://www.omg.org/spec/KerML/1.0/PDF#page=45
[k-136]: https://www.omg.org/spec/KerML/1.0/PDF#page=136
[t-627]: https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=627
[t-654]: https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=654
