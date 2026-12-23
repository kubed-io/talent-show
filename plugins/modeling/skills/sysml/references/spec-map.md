# Map of the SysML specifications

SysML has two lines. Which one a model, a tool or a question means decides every
answer.

| Spec | Version | Status | Document | PDF |
|---|---|---|---|---|
| OMG Systems Modeling Language (SysML) | 2.0 | formal, September 2025. The PDF now served is formal/2026-03-02 | [About](https://www.omg.org/spec/SysML/2.0/About-SysML) | https://www.omg.org/spec/SysML/2.0/Language/PDF (691 pp) |
| Kernel Modeling Language (KerML), what SysML v2 is built on | 1.0 | formal, September 2025 (formal/2026-03-01) | [About](https://www.omg.org/spec/KerML/1.0/About-KerML) | https://www.omg.org/spec/KerML/1.0/PDF (454 pp) |
| SysML v1 to SysML v2 Transformation | 2.0 | formal (formal/2026-03-03) | part of SysML 2.0 | https://www.omg.org/spec/SysML/2.0/Transformation/PDF (661 pp) |
| Systems Modeling API and Services | 1.0 | formal, September 2025 | [About](https://www.omg.org/spec/SystemsModelingAPI/1.0/About-SystemsModelingAPI) | https://www.omg.org/spec/SystemsModelingAPI/1.0/PDF |
| OMG Systems Modeling Language (SysML) v1 | 1.7 | formal, June 2024 (formal/24-01-07) | [About](https://www.omg.org/spec/SysML/1.7/About-SysML) | https://www.omg.org/spec/SysML/1.7/PDF (403 pp) |

Link a page as `<PDF URL>#page=<N>`, with N the PDF page. `scripts/spec.py --spec
sysml|kerml|sysml1|sysml-v1-to-v2` searches each one.

## SysML 2.0 Language

| § | Title | PDF page |
|---|---|---|
| 2 | [Conformance](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=35) | 35 |
| 7 | [Language Description](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=47): one sub-clause per concept, each with textual and graphical notation | 47 |
| 7.6 | [Definition and Usage](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63) | 63 |
| 7.7–7.16 | Structure: [attributes](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77), [enumerations](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=79), [occurrences](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=81), [items](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=88), [parts](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90), [ports](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93), [connections](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=95), [interfaces](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106), [allocations](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110), [flows and messages](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=112) | 77–116 |
| 7.17–7.20 | Behaviour: [actions](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=117), [states](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=145), [calculations](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=154), [constraints](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=157) | 117–160 |
| 7.21–7.25 | [Requirements](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161), [cases](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=169), [analysis](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=170), [verification](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173), [use cases](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=177) | 161–180 |
| 7.26 | [Views and Viewpoints](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181) | 181 |
| 7.27 | [Metadata](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189) | 189 |
| 8.2.2 | [Textual Notation](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=195): the grammar | 195 |
| 8.2.3 | [Graphical Notation](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=225) | 225 |
| 8.3 | [Abstract Syntax](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=287) | 287 |
| 8.4 | [Semantics](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=426) | 426 |
| 9 | [Model Libraries](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=493): Systems Library, quantities and units (p608), geometry, analysis, requirement derivation | 493 |
| 9.3 | [Metadata Domain Library](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=552): `Issue`, `Rationale`, `Refinement`, `StatusInfo` and `StatusKind`, risk | 552 |
| 9.6 | [Requirement Derivation Domain Library](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578): `Derivation` | 578 |
| Annex A | [Example Model](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=667): one vehicle model through every concept | 667 |

## KerML 1.0

| § | Title | PDF page |
|---|---|---|
| 7 | [Language Description](https://www.omg.org/spec/KerML/1.0/PDF#page=41) | 41 |
| 8 | [Metamodel](https://www.omg.org/spec/KerML/1.0/PDF#page=99) | 99 |
| 9 | [Model Libraries](https://www.omg.org/spec/KerML/1.0/PDF#page=307) | 307 |
| 10 | [Model Interchange](https://www.omg.org/spec/KerML/1.0/PDF#page=431): `.kpar` archives, JSON and XMI | 431 |

## SysML v1 to v2 Transformation

| § | Title | PDF page |
|---|---|---|
| 6.1 | [Mapping Approach](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=43) | 43 |
| 7.7 | [Mappings from UML4SysML metaclasses](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=114) | 114 |
| 7.8 | [Mappings from SysML v1.7 stereotypes](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=524) | 524 |

## SysML 1.7

| § | Title | PDF page |
|---|---|---|
| 4 | [Language Architecture](https://www.omg.org/spec/SysML/1.7/PDF#page=37): a UML 2.5.1 profile, and the diagrams (§4.5) | 37 |
| 7 | [Model Elements](https://www.omg.org/spec/SysML/1.7/PDF#page=51) | 51 |
| 7.1.1 | [View and Viewpoint](https://www.omg.org/spec/SysML/1.7/PDF#page=51) | 51 |
| 8 | [Blocks](https://www.omg.org/spec/SysML/1.7/PDF#page=63) | 63 |
| 9 | [Ports and Flows](https://www.omg.org/spec/SysML/1.7/PDF#page=107) | 107 |
| 10 | [Constraint Blocks](https://www.omg.org/spec/SysML/1.7/PDF#page=143) | 143 |
| 11–14 | [Activities](https://www.omg.org/spec/SysML/1.7/PDF#page=151), [Interactions](https://www.omg.org/spec/SysML/1.7/PDF#page=171), [State Machines](https://www.omg.org/spec/SysML/1.7/PDF#page=177), [Use Cases](https://www.omg.org/spec/SysML/1.7/PDF#page=183) | 151–188 |
| 15 | [Allocations](https://www.omg.org/spec/SysML/1.7/PDF#page=189) | 189 |
| 16 | [Requirements](https://www.omg.org/spec/SysML/1.7/PDF#page=199) | 199 |
| 17 | [Profiles & Model Libraries](https://www.omg.org/spec/SysML/1.7/PDF#page=215) | 215 |
| Annex A | [Diagrams](https://www.omg.org/spec/SysML/1.7/PDF#page=225) | 225 |
| Annex C | [Deprecated Elements and Migration](https://www.omg.org/spec/SysML/1.7/PDF#page=241) | 241 |
| Annex D | [Sample Problem](https://www.omg.org/spec/SysML/1.7/PDF#page=251): one example model rendered as diagrams, with requirement tables and views | 251 |

## Other sources

| What | Where | Status |
|---|---|---|
| Pilot implementation: textual editor, Jupyter kernel, the standard libraries | https://github.com/Systems-Modeling/SysML-v2-Release (monthly releases, latest 2026-10) | Reference implementation by the submission team, not a normative part of the spec |
| Machine-readable files (XMI, JSON, `.kpar` libraries) | https://www.omg.org/spec/SysML/machine-readable | Normative |
| Reported issues | https://issues.omg.org/issues/spec/SysML | — |

omg.org sits behind Cloudflare. `scripts/spec.py` fetches with a browser User-Agent.
If it gets HTML instead of a PDF, download the file in a browser to the cache folder.
