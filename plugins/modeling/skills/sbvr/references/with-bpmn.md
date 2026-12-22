# SBVR with BPMN

The two standards split the work. BPMN says who does what, in which order. SBVR says
what the words mean and what must, must not or can be the case. A rule lives once,
in SBVR, and the process points at it. It isn't copied into the process.

## Who owns what

| Thing | Lives in | Because |
|---|---|---|
| A business rule: its meaning and its statement | SBVR (§16–18) | BPMN puts "business rules models" outside its scope ([BPMN §7.2, p50](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=50)) |
| The terms the process and the rules both use | SBVR vocabulary | So "order" means the same in both |
| The order of work, waits, messages | BPMN | SBVR rules "take no action" ([SBVR §18.1.2, p130](https://www.omg.org/spec/SBVR/1.5/PDF#page=130)) |
| Calling a rules engine from a process | BPMN Business Rule Task | It sends data to a rules engine and reads the result ([BPMN §10.3.3, p191](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=191)). It holds no rule |
| A decision's logic as tables (conditions → outcome) | OMG's DMN, called from a Business Rule Task | Neither BPMN nor SBVR draws decision tables: https://www.omg.org/spec/DMN/ |

SBVR's Annex K (a separate document, [formal/19-10-10](https://www.omg.org/cgi-bin/doc?formal/19-10-10.pdf))
describes the relationship this way. Processes give rules the context in which they
are evaluated. Rules support and constrain processes. The standards should integrate
"by adoption": a concept is defined once, in an owner standard, and the others use it.

## One rule in both models

OMG publishes no BPMN extension for SBVR. The published approach is the paper
"Extending BPMN Business Process Model with SBVR Business Vocabulary and Rules",
*Information Technology and Control* 41(4), 2012
([PDF](https://itc.ktu.lt/index.php/ITC/article/download/2013/2036)). It links the two
metamodels with a mapping table, and a tool plug-in keeps both models in sync. Its
table of which BPMN element types can carry which SBVR elements:

| BPMN element | SBVR noun concept | SBVR verb concept (the paper says "fact type") | SBVR rule |
|---|---|---|---|
| Event, Activity, Gateway | ✓ | ✓ | ✓ |
| Sequence Flow | ✓ | ✓ | ✓ |
| Lane, Pool | ✓ | ✓ | — |
| Data Object | ✓ | ✓ | ✓ |
| Message Flow, Association, Data Association | — | — | — |

Its example: a Task "Register Order" in the Lane "Supplier" is linked to the noun
concepts "order" and "supplier" and to the verb concept "supplier registers order".
In the diagram, a stereotyped Text Annotation marks each element that has SBVR
entries.

To do the same with standard BPMN XML and no special tool:

| Hook | How | § |
|---|---|---|
| External Relationship | A `relationship` element in `definitions`, e.g. `type="governed by"`, with the BPMN element as `source` and the rule's identifier as `target`. The standard and non-intrusive way | [BPMN §8.3.4, p89](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=89) |
| Extension | An element in your own namespace inside the task's or gateway's `extensionElements`, e.g. `<rb:rule ref="Sub-issue Filing Rule"/>` | [BPMN §8.3.3, p85](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=85) |
| Same words | The gateway's condition and the flow's name use the vocabulary's terms. The flow's `documentation` quotes the rule's statement and its name | — |

A rule needs a stable identifier to point at. Give each guidance entry a `Name:`
(Annex A.6.2, [p300](https://www.omg.org/spec/SBVR/1.5/PDF#page=300)) and refer to it
by that.

## Which rule goes where in the diagram

| Rule shape | What it becomes in BPMN |
|---|---|
| Restricted permission: "X may happen only if C" | A gateway or guard before X, with condition C. The rule names what the condition means |
| Prohibition: "X must not happen in Y" | Nothing drawn. It constrains which Lane or Pool may hold X (e.g. "work that touches git must not run in n8n" → no such Task in the n8n Lane) |
| Obligation with a deadline: "X must happen before T" | A timer boundary event or event-based gateway for the case where it doesn't happen. That path handles the violation |
| Definitional: "each dispatch always performs exactly one task" | Shape of the model: one Task per dispatch. Not a gateway, because it can't be false |
| A characteristic: "issue is awaiting response" | A wait, and the data state `Issue [awaiting response]` (see the bpmn skill's `references/patterns.md`) |
| Business policy | Nothing directly. Refine it into rules first |

Each behavioural rule should leave a mark a reader can check: a gateway that enforces
it, a lane it rules out, or a path for when it's violated. A behavioural rule with
none of these is either enforced outside the process (say so in its Note) or not
enforced at all.
