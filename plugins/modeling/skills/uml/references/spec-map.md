# Map of the UML 2.5.1 specification

Unified Modeling Language, version 2.5.1, OMG document formal/2017-12-05, December
2017. It's the current version: OMG lists 1.1 to 2.5.1 and nothing later. Link a page as
`https://www.omg.org/spec/UML/2.5.1/PDF#page=<N>`, with N the PDF page below. Printed
page numbers are 42 lower.

UML 2.5 reorganised the spec by metaclass, not by diagram. A diagram's elements are
often spread over several clauses. Annex A says which clause holds each diagram's
main constructs, and each file in this folder lists the clauses its diagram needs.

## Clauses

| § | Title | PDF page | Go here for |
|---|---|---|---|
| 2 | [Conformance](https://www.omg.org/spec/UML/2.5.1/PDF#page=45) | 45 | Abstract syntax, concrete syntax and model interchange conformance |
| 6.3 | [On the Semantics of UML](https://www.omg.org/spec/UML/2.5.1/PDF#page=54) | 54 | What "semantics" means here, and the semantic areas |
| 6.4 | [How to Read this Specification](https://www.omg.org/spec/UML/2.5.1/PDF#page=58) | 58 | The order of a clause: summary, abstract syntax, semantics, notation, examples |
| 7 | [Common Structure](https://www.omg.org/spec/UML/2.5.1/PDF#page=63) | 63 | Elements, comments, templates, namespaces and imports, multiplicity, constraints, dependencies |
| 8 | [Values](https://www.omg.org/spec/UML/2.5.1/PDF#page=111) | 111 | Literals, expressions, opaque expressions, time and duration, intervals |
| 9 | [Classification](https://www.omg.org/spec/UML/2.5.1/PDF#page=141) | 141 | Classifiers, generalization, features, properties, operations, generalization sets, instances |
| 10 | [Simple Classifiers](https://www.omg.org/spec/UML/2.5.1/PDF#page=209) | 209 | Data types, enumerations, signals, interfaces |
| 11 | [Structured Classifiers](https://www.omg.org/spec/UML/2.5.1/PDF#page=225) | 225 | Parts, ports and connectors, classes (p236), associations (p241), components (p250), collaborations (p257) |
| 12 | [Packages](https://www.omg.org/spec/UML/2.5.1/PDF#page=283) | 283 | Packages, imports and merges, profiles and stereotypes (p294) |
| 13 | [Common Behavior](https://www.omg.org/spec/UML/2.5.1/PDF#page=327) | 327 | Behaviors, events and triggers |
| 14 | [StateMachines](https://www.omg.org/spec/UML/2.5.1/PDF#page=347) | 347 | Behavior and protocol state machines |
| 15 | [Activities](https://www.omg.org/spec/UML/2.5.1/PDF#page=415) | 415 | Activities, control and object nodes, partitions, interruptible regions |
| 16 | [Actions](https://www.omg.org/spec/UML/2.5.1/PDF#page=483) | 483 | Every kind of action, accept event actions, expansion regions |
| 17 | [Interactions](https://www.omg.org/spec/UML/2.5.1/PDF#page=607) | 607 | Lifelines, messages, fragments; sequence (p637), communication (p641), interaction overview (p643), timing (p645) diagrams |
| 18 | [UseCases](https://www.omg.org/spec/UML/2.5.1/PDF#page=681) | 681 | Use cases, actors, include, extend |
| 19 | [Deployments](https://www.omg.org/spec/UML/2.5.1/PDF#page=695) | 695 | Deployments, artifacts, nodes |
| 20 | [InformationFlows](https://www.omg.org/spec/UML/2.5.1/PDF#page=711) | 711 | Information flows and information items |
| 21 | [Primitive Types](https://www.omg.org/spec/UML/2.5.1/PDF#page=719) | 719 | Integer, Boolean, String, UnlimitedNatural, Real |
| 22 | [Standard Profile](https://www.omg.org/spec/UML/2.5.1/PDF#page=721) | 721 | The standard stereotypes: «Create», «Entity», «Utility», … |
| Annex A | [Diagrams](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) | 725 | The 14 diagram types, frames and headings (`sd`, `act`, `stm`, …) |
| Annex B | [UML Diagram Interchange](https://www.omg.org/spec/UML/2.5.1/PDF#page=729) | 729 | UML DI. B.6 (p746) tabulates the notation of every element |
| Annex C | [Keywords](https://www.omg.org/spec/UML/2.5.1/PDF#page=787) | 787 | Every «keyword» UML uses, and where |
| Annex D | [Tabular Notation for Sequence Diagrams](https://www.omg.org/spec/UML/2.5.1/PDF#page=791) | 791 | Sequence diagrams as tables |
| Annex E | [XMI Serialization and Schema](https://www.omg.org/spec/UML/2.5.1/PDF#page=795) | 795 | The XMI files |

## Other files and sources

| What | Where |
|---|---|
| Landing page | https://www.omg.org/spec/UML/2.5.1/About-UML |
| The PDF with change bars | https://www.omg.org/spec/UML/2.5.1/PDF/changebar |
| The metamodel, DI, primitive types and standard profile as XMI | https://www.omg.org/spec/UML/20161101/UML.xmi (and `UMLDI.xmi`, `PrimitiveTypes.xmi`, `StandardProfile.xmi` beside it) |
| Reported issues | https://issues.omg.org/issues/spec/UML/2.5.1 |

omg.org sits behind Cloudflare. `scripts/spec.py` fetches with a browser User-Agent.
If it gets HTML instead of a PDF, download the file in a browser to the cache folder.

## Known issues in the spec

| Where | Says | Resolution |
|---|---|---|
| §6.4.1 ([p58](https://www.omg.org/spec/UML/2.5.1/PDF#page=58)) | Annex D holds "some alternative tabular notations" | Annex D has one, for sequence diagrams only ([p791](https://www.omg.org/spec/UML/2.5.1/PDF#page=791)). UML 2.2's Annex E had a one-paragraph E.2 saying the approach should apply to other diagrams, and defined no table for them ([UML 2.2 Superstructure](https://www.omg.org/spec/UML/2.2/Superstructure/PDF), printed pp. 707–710). A state machine table is a convention: see [state-machine.md](state-machine.md#writing-it-as-a-table) |
