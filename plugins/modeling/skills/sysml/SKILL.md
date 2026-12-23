---
name: sysml
description: "Use when modelling, reading, reviewing or migrating a systems engineering model in SysML: SysML v2 textual notation (part def, port, action, state, requirement, satisfy, verify), SysML v1 diagrams (bdd, ibd, parametric, requirement diagrams, blocks, proxy ports, value types), moving a v1 model to v2, writing requirements, a trace matrix or a system's parts and ports as a Markdown spec, or when someone says SysML, MBSE, KerML or block and it matters which SysML they mean. Also for pointing someone to the clause and page of the SysML, KerML or transformation specification."
---

# SysML

There are two SysMLs, and every answer must say which one it means.

| | SysML v1 | SysML v2 |
|---|---|---|
| Current version | 1.7, June 2024 | 2.0, September 2025 |
| What it is | A profile of UML 2.5.1: UML plus stereotypes («block», «requirement») | A new language on KerML 1.0. Not built on UML |
| You write it as | Diagrams (bdd, ibd, par, req, …) in a modelling tool, interchanged as XMI | Text (`.sysml` files) or graphical views of the same model, interchanged as JSON, XMI or `.kpar` |
| Core idea | Blocks and their properties | Definitions and usages: `part def Engine;` and `part engine : Engine;` |
| Spec | https://www.omg.org/spec/SysML/1.7/PDF | https://www.omg.org/spec/SysML/2.0/Language/PDF |

How to tell which you're looking at: `«block»`, "bdd", "ibd", "value type", "flow port"
or a UML tool mean v1. `part def`, `port def`, `:>`, `:>>`, `#keyword` or a `.sysml`
file mean v2. If nothing says, ask. A v2 rule applied to a v1 model is wrong in both.

## The specs, and how to send someone to a page

| Want | Link |
|---|---|
| SysML 2.0 (landing page, every file) | https://www.omg.org/spec/SysML/2.0/About-SysML |
| SysML 2.0 Language PDF, 691 pages | `https://www.omg.org/spec/SysML/2.0/Language/PDF#page=<N>` |
| KerML 1.0, what v2 is built on | `https://www.omg.org/spec/KerML/1.0/PDF#page=<N>` |
| SysML v1 to v2 Transformation | `https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=<N>` |
| SysML 1.7 PDF | `https://www.omg.org/spec/SysML/1.7/PDF#page=<N>` |
| Every clause of all four, and the Systems Modeling API | [references/spec-map.md](references/spec-map.md) |

N is the PDF page. Give the clause, its title and the link. Paraphrase the spec, don't
paste it.

## Look up what this skill doesn't cover

`scripts/spec.py` downloads a spec once and searches it, with a page link per hit. It
needs PyMuPDF (`pip install pymupdf`). Run it from this skill's folder:

```
python3 scripts/spec.py fetch
python3 scripts/spec.py search "redefinition"
python3 scripts/spec.py --spec sysml1 fetch
python3 scripts/spec.py --spec sysml1 search "proxy port"
```

`--spec` takes `sysml` (2.0, the default here), `kerml`, `sysml1` and
`sysml-v1-to-v2`.

## v1 and v2 side by side

From the transformation spec ([v1-to-v2.md](references/v1-to-v2.md) has the full table and the page of each mapping):

| v1 | v2 |
|---|---|
| block | `part def` |
| part property / reference property | `part` / `ref part` |
| value type / value property | `attribute def` / `attribute` |
| proxy port typed by an interface block | `port`, typed by a `port def` |
| interface block | `port def`. Not `interface def`: a v2 interface is a connection between ports |
| full port | `part`, with metadata marking it as a full port |
| connector / binding connector | `connection … connect a to b` / `bind a = b` |
| item flow | `flow`. The transformation makes one flow definition per connector that realizes the item flow |
| constraint block | `constraint def` |
| requirement | `requirement` (a usage) |
| stereotype / applied stereotype | `metadata def` / a metadata usage, written `@Name` (or `#Name` as a prefix) |
| diagram | Not mapped. v2 has views, which render part of the model, and no fixed diagram kinds |

## References

| Need | Read |
|---|---|
| **v2**: definitions and usages, specialization, subsetting, redefinition, packages, imports, occurrences, variability, how KerML fits | [references/v2-language.md](references/v2-language.md) |
| **v2**: attributes, enumerations, items, parts, ports, connections, interfaces, flows, allocations | [references/v2-structure.md](references/v2-structure.md) |
| **v2**: actions, states, calculations, constraints | [references/v2-behavior.md](references/v2-behavior.md) |
| **v2**: requirements, satisfy, cases, analysis, verification, use cases, metadata | [references/v2-requirements-and-cases.md](references/v2-requirements-and-cases.md) |
| **v2**: views, viewpoints, the standard graphical views | [references/v2-views.md](references/v2-views.md) |
| **v1**: the nine diagrams and their frames | [references/v1-diagrams.md](references/v1-diagrams.md) |
| **v1**: blocks, value types, ports and flows, constraint blocks and parametrics, allocations | [references/v1-structure.md](references/v1-structure.md) |
| **v1**: requirements and their relationships | [references/v1-requirements.md](references/v1-requirements.md) |
| Writing requirements, a system or a view as a document: the requirements table, trace matrix, system document and viewpoint header, in Markdown | [references/model-to-docs.md](references/model-to-docs.md) |
| Moving a v1 model to v2, or reading v2 with v1 habits | [references/v1-to-v2.md](references/v1-to-v2.md) |
| Clauses and pages of all four specs | [references/spec-map.md](references/spec-map.md) |

## Check v2 text

OMG's pilot implementation (https://github.com/Systems-Modeling/SysML-v2-Release,
monthly releases) parses and checks SysML v2 text. Its Jupyter kernel installs from
conda-forge (`jupyter-sysml-kernel`) and needs Java, as the repo's `install/jupyter`
folder explains. It's a reference implementation, not part of the spec. When it and
the spec disagree, check both: some of the spec's own examples don't parse (each
reference file lists the ones found).

## Neighbours

- v1's activity, sequence, state machine and use case diagrams are UML's with small
  changes. The [uml](../uml/SKILL.md) skill has the base notation.
- Requirements say what a system must do. Business rules and the vocabulary of the
  business belong to the [sbvr](../sbvr/SKILL.md) skill.
- Business processes across organisations are better in BPMN (the [bpmn](../bpmn/SKILL.md) skill).
- To draw: the `drawio` plugin's [diagram-types](drawio:diagram-types) skill, its
  `references/sysml.md`.
- A spec folder written as models, and where each kind of fact lives in it: the
  [model-docs](ultrapowers:model-docs) skill. The SysML shapes it links to are in
  [references/model-to-docs.md](references/model-to-docs.md).

## Common mistakes

| Mistake | Instead |
|---|---|
| Not saying which SysML | Say v1 (1.7) or v2 (2.0), and check the question's notation |
| **v2**: "block" | `part def`. v2 has no blocks ([§7.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=48)) |
| **v2**: `:>` to redefine | `:>` specializes definitions and subsets usages. `:>>` redefines ([§7.6.3](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72)) |
| **v2**: assuming every usage is `[1..1]` | Only nested attribute, item, part and port usages default to `[1..1]`. Others are `[0..*]` ([§7.6.3](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=73)) |
| **v2**: a requirement usage read as "the design meets it" | Only `satisfy` asserts that a subject meets a requirement ([§7.21.4](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168)) |
| **v2**: a succession to pass data | A succession only orders. Data moves by a flow ([§7.17.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=118)) |
| **v2**: transitions written `if … accept …` | The order is `accept`, `if`, `do`, `then` ([§8.2.2.18.3](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=218)) |
| **v2**: `verify` in a verification case's body | It goes inside the `objective` ([§7.24.2](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176)) |
| **v2**: stereotypes | Metadata, applied as `#Name` ([§7.27.4](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=193)) |
| **v1**: a diagram with no frame, or a heading naming no model element | The frame is mandatory in SysML ([Annex A.1](https://www.omg.org/spec/SysML/1.7/PDF#page=226)) |
| **v1**: flow ports or flow specifications | Deprecated. Use a proxy port typed by an interface block with flow properties ([§9.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=108), [C.4](https://www.omg.org/spec/SysML/1.7/PDF#page=247)) |
| **v1**: a proxy port typed by a block | Type it by an interface block ([§9.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=127)) |
| **v1**: satisfy or verify drawn from the requirement | The arrow goes from the design or test element to the requirement ([§16.3.2.7](https://www.omg.org/spec/SysML/1.7/PDF#page=208), [§16.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=210)) |
| **v1**: trace mixed with satisfy, verify or derive | Use the specific one; trace is weak ([§16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=200)) |
| **v1**: one requirement nested in two places | Use «copy» ([§16.1](https://www.omg.org/spec/SysML/1.7/PDF#page=199)) |
| **Both**: a requirements table that copies each requirement's text, a second store | A table is a view of the model ([A.2](https://www.omg.org/spec/SysML/1.7/PDF#page=229)). Link each row to the owning text ([model-to-docs.md](references/model-to-docs.md#requirements-table)) |
| **Migrating**: interface block → `interface def` | It becomes a `port def` ([Transformation §7.8.7.3.16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623)) |
| **Migrating**: expecting everything to carry over | Units, quantity kinds, copy, extend, activity partitions, control operators and views aren't mapped ([v1-to-v2.md](references/v1-to-v2.md)) |

## Add what you learn

When the spec answers something this skill didn't, add a line to the matching
reference file with its clause and page, saying v1 or v2. If you can't edit this
skill, tell the user what to add.
