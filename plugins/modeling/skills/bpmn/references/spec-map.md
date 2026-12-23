# Map of the BPMN 2.0.2 specification

Business Process Model and Notation, version 2.0.2, OMG document formal/13-12-09,
published January 2014. It's the current version: OMG's BPMN page lists 1.0, 1.1,
1.2, 2.0, 2.0.1 and 2.0.2, and nothing later. ISO published the same text as
ISO/IEC 19510:2013.

Link a page as `https://www.omg.org/spec/BPMN/2.0.2/PDF#page=<N>`. N is the PDF page
in the tables below. The page footers carry printed numbers, which are 30 lower. The
"see page N" cross-references inside the spec use printed numbers and are often a
few pages off, so trust the clause number.

## Clauses

| § | Title | PDF page | Go here for |
|---|---|---|---|
| 2 | [Conformance](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=31) | 31 | The Descriptive, Analytic and Common Executable sub-classes and their element lists (Tables 2.1–2.4), execution and choreography conformance |
| 4 | [Terms and Definitions](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=46) | 46 | Only a pointer to Annex C |
| 7 | [Overview](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=49) | 49 | Private, public, collaboration, choreography and conversation. Tokens |
| 7.3 | [BPMN Elements](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=55) | 55 | Pictures of every element with a one-paragraph description (Tables 7.1, 7.2) |
| 7.5 | [Text, Color, Size, and Lines](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=69) | 69 | What may and may not be restyled |
| 7.6 | [Flow Object Connection Rules](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=70) | 70 | What can connect to what, by Sequence Flow (Table 7.3) and Message Flow (Table 7.4). The tables are images |
| 7.7 | [Extensibility](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=72) | 72 | Extension attributes and what they may not change |
| 8 | [Core Structure](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=77) | 77 | Definitions, Import, BaseElement, Documentation, extensions |
| 8.3.2 | [Documentation](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=84) | 84 | The `documentation` every element may carry: text plus a MIME `textFormat` (Table 8.6). Where a Markdown write-up fits the model |
| 8.3.4 | [External Relationships](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=89) | 89 | Typed links from model elements to anything outside the model, such as traceability or "governed by" (Table 8.15, p91) |
| 8.4 | [Common Elements](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=94) | 94 | Artifacts (Association, Group, Text Annotation), Correlation, Error, Escalation, Expressions, Item Definition, Message, Resources, Sequence Flow (§8.4.13, p125) |
| 8.4.6 | [Expressions](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=112) | 112 | Conditions in natural language (the underspecified Expression) versus FormalExpression |
| 8.5 | [Services](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=131) | 131 | Interface, Operation, EndPoint |
| 9 | [Collaboration](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=137) | 137 | Pools and Participants (§9.3, p141), Message Flow (§9.4, p149), Conversations (§9.5, p153) |
| 10 | [Process](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=173) | 173 | The longest clause: everything inside a Pool |
| 10.3 | [Activities](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=179) | 179 | Task types (p184), human tasks (p193), Sub-Processes (p201: event p204, transaction p206, ad-hoc p209), Call Activity (p212), loops and multi-instance (p218) |
| 10.4 | [Items and Data](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=232) | 232 | Data Objects, Stores, Inputs/Outputs, Data Associations, XPath access to data |
| 10.5 | [Events](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=262) | 262 | Start (p267), End (p275), Intermediate and boundary (p278), Event Definitions with Table 10.93 (p289), handling and scopes (p304) |
| 10.6 | [Gateways](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=316) | 316 | Exclusive (p319), Inclusive (p321), Parallel (p322), Complex (p324), Event-Based (p326) |
| 10.7 | [Compensation](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=331) | 331 | Handlers, triggering, how it relates to errors |
| 10.8 | [Lanes](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=334) | 334 | Lane sets, nesting |
| 10.9 | [Process Instances, Unmodeled Activities, Public Processes](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=338) | 338 | Instance attributes and states |
| 11 | [Choreography](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=345) | 345 | Choreography Tasks, Sub-Choreographies, events and gateways in a choreography |
| 12 | [Notation and Diagrams (BPMN DI)](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=397) | 397 | The DI metamodel (p398), the depiction library: which attribute values draw which picture (§12.3, p410), worked examples (p442) |
| 12.2.1 | [BPMN DI Meta-model: Overview](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=398) | 398 | Each shape or edge references exactly one model element. An element is drawn at most once per diagram, and a diagram may leave elements out |
| 13 | [Execution Semantics](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=455) | 455 | Instantiation (p456), Activity lifecycle (p458), Gateways (p464, Inclusive join p466), Events (p469), Compensation (p471), End Events (p473) |
| 14 | [Mapping to WS-BPEL](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=475) | 475 | Of historical interest only |
| 15 | [Exchange Formats](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=505) | 505 | XSD vs XMI, how the XSD files reference each other |
| Annex A | [Changes from v1.2](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=509) | 509 | What 2.0 renamed and added |
| Annex B | [Diagram Interchange](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=511) | 511 | The generic OMG DD classes that BPMN DI builds on |
| Annex C | [Glossary](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=529) | 529 | Informative and partly stale: see [glossary.md](glossary.md) |

The PDF's bookmarks leave out Annexes A and C. `scripts/spec.py fetch` adds them back
to its table of contents.

## Other files and sources

| What | Where | Status |
|---|---|---|
| Specification landing page | https://www.omg.org/spec/BPMN/2.0.2/About-BPMN | Normative |
| The PDF | https://www.omg.org/spec/BPMN/2.0.2/PDF | Normative |
| The PDF with change bars against 2.0.1 | https://www.omg.org/spec/BPMN/2.0.2/PDF/changebar | Normative |
| XML Schema (entry point, includes the rest) | https://www.omg.org/spec/BPMN/20100501/BPMN20.xsd, with `Semantic.xsd`, `BPMNDI.xsd`, `DC.xsd`, `DI.xsd` beside it | Normative |
| XMI metamodel | https://www.omg.org/spec/BPMN/20100501/BPMN20.cmof | Normative |
| Every machine-readable file | https://www.omg.org/spec/BPMN/machine-readable | — |
| Reported issues, and which were fixed | https://issues.omg.org/issues/spec/BPMN | Where to check whether a spec oddity is known |
| ISO/IEC 19510:2013 | https://www.iso.org/standard/62652.html | The same standard, sold by ISO |
| *BPMN 2.0 by Example* | https://www.omg.org/cgi-bin/doc?dtc/10-06-02 | OMG, non-normative. Worked models, from small to big, and good for seeing idiomatic use |
| Model Interchange Working Group test suite | https://github.com/bpmn-miwg/bpmn-miwg-test-suite | Reference `.bpmn` files that exercise every element, and the tools that pass them |

## Fetching from omg.org

omg.org sits behind Cloudflare. Some readers and fetch tools get a "You have been
blocked" page instead of the content, and repeated requests can be blocked too. A
plain HTTP client with a browser User-Agent gets the PDF and the XSDs, and
`scripts/spec.py` and `scripts/check.py` do that and cache the result. If a fetch
returns HTML instead of a PDF, ask the user to download the file in a browser into
the cache folder.

## Known errors and contradictions in the spec

When the spec contradicts itself, the specific clause outranks the overview, and
normative text outranks an informative annex.

| Where | Says | Resolution |
|---|---|---|
| §7.3.2, Table 7.2 (p67) | Three vertical lines mean *sequential* multi-instance | A typo: §10.3.3 and §10.3.8 say vertical means parallel, horizontal means sequential |
| §13.5.3 (p470) | Only Message, Signal, Timer and Conditional boundary events can be non-interrupting | Table 10.93 and §10.5.4 also allow Escalation, Multiple and Parallel Multiple |
| §13.5.1 (p470) | An Event-Based Gateway is the only Gateway that can lack an incoming flow | §10.6.1 lets any Gateway without an incoming flow fire when its process starts, if there is no Start Event |
| Annex C | Stale entries from BPMN 1.x | Listed in [glossary.md](glossary.md#stale-entries-in-annex-c) |
| Clause 7 | "See page N" cross-references | Off by a few pages. Use the clause number |
| §8.3.2, Table 8.6 (p84) and the XSD (p93) | `textFormat` defaults to `text/plain` in the table, `textplain` in the schema | `text/plain` is the MIME type the text asks for. Write it in full |
| §8.4.1, "Group" (p98) | The Group's label joins the Category name and value with ":" in the text and "." in Table 8.21 | The spec doesn't settle it. Pick one and use it in every diagram |
| §7.2.1 (p51), Table 10.1 (p176) | Execution semantics are in Clause 14 | Clause 14 is the WS-BPEL mapping. Execution semantics are Clause 13 |
| §2.2.2, Table 2.2 (p34) | Lists `eventGatewayType` on the inclusive gateway | Only the event-based gateway has that attribute |
