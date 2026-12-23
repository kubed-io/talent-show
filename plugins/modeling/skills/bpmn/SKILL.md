---
name: bpmn
description: "Use when reading, drawing, reviewing or explaining a BPMN diagram (process, collaboration, choreography or conversation), writing or checking BPMN 2.0 XML (.bpmn files), or when someone uses a BPMN term and the wording matters: to use the right term, correct a misused one, or send them to the clause of the OMG specification that settles it. Also for writing a process down as a Markdown document."
---

# BPMN

BPMN is OMG's Business Process Model and Notation. The current version is **2.0.2**
(formal/13-12-09, January 2014), also published as ISO/IEC 19510:2013. No later
version exists. It defines three things together: the notation (the shapes), a
metamodel with an XML interchange format (the semantic model plus diagram layout,
BPMN DI), and execution semantics, described with tokens. BPMN is not UML. It is a
separate OMG standard that overlaps with UML activity diagrams.

The spec is the authority. When this skill and the spec disagree, the spec wins:
fix the skill.

## The spec, and how to send someone to a page

| Want | Link |
|---|---|
| The specification (landing page, every file) | https://www.omg.org/spec/BPMN/2.0.2/About-BPMN |
| The PDF, 532 pages | https://www.omg.org/spec/BPMN/2.0.2/PDF |
| One page of it | `https://www.omg.org/spec/BPMN/2.0.2/PDF#page=<N>`, where N is the **PDF** page. The printed page number is N − 30 |
| Its glossary (Annex C, informative) | https://www.omg.org/spec/BPMN/2.0.2/PDF#page=529 |
| Every clause with its page | [references/spec-map.md](references/spec-map.md) |

When someone asks where something is defined, give the clause number, its title and
the `#page=` link. Browsers open the PDF at that page. Don't paste the spec's text:
paraphrase it, cite the clause, and link the page.

## Look up what this skill doesn't cover

`scripts/spec.py` downloads the PDF once, extracts its text and searches it. Each hit
comes with its clause and a page link. It needs PyMuPDF (`pip install pymupdf`). Run
it from this skill's folder:

```
python3 scripts/spec.py fetch
python3 scripts/spec.py search "always interrupts"
python3 scripts/spec.py toc "Gateway"
python3 scripts/spec.py page 466
```

The tables of shapes and connection rules (Tables 7.3, 7.4 and 10.93, for example)
are images, so their cells don't show up in a search. Open the page, or use
[elements.md](references/elements.md).

## BPMN on one screen

- **Four kinds of diagram.** A *Process* is one participant's flow (orchestration).
  A *Collaboration* is two or more *Pools* exchanging *Message Flows*. A
  *Choreography* is the message exchanges between participants, with nobody in
  charge. A *Conversation* diagram is a bird's-eye view of a collaboration (§7.2.1).
- **Five categories of element.** Flow Objects (Events, Activities, Gateways), Data,
  Connecting Objects (Sequence Flow, Message Flow, Association, Data Association),
  Swimlanes (Pool, Lane) and Artifacts (Group, Text Annotation) (§7.3).
- **Tokens.** Behaviour is described as tokens that travel along Sequence Flows. A
  Message Flow carries a message, never a token (§7.2.1).

The rules that trip people up most:

| Rule | § |
|---|---|
| A Sequence Flow stays inside one Pool and one process level. It never crosses a Pool or an expanded Sub-Process boundary | 7.6.1 |
| A Message Flow only connects two different Pools (their boundaries or objects inside them). Never two objects in the same Pool, and never a Gateway | 7.6.2, 9.4 |
| A Pool is a *Participant*. A Lane only partitions a Pool (by role, system or department) and has no execution semantics | 9.3, 10.8 |
| Two flows into an Activity with no Gateway is not a join. The Activity runs once for each token that arrives. UML activities do the opposite: an implicit join | 10.3 |
| Several unconditioned flows out of an Activity are a parallel split. Conditioned ones (mini-diamond) behave like an inclusive split | 7.3.2, 10.3 |
| An Exclusive Gateway takes the first condition that is true, else the default flow. With none true and no default, that is an exception | 13.4.2 |
| An Inclusive join waits for every token that can still reach it, not for every incoming flow | 13.4.3 |
| Start events are drawn with a thin line, intermediate events with a double line, end events with a thick line. Catch markers are hollow, throw markers are filled. A dashed outline means non-interrupting | 10.5, Table 10.93 |
| An Error boundary event always interrupts. Cancel only works with a Transaction. A Link pair stays in one process level. A Signal is broadcast, while a Message is addressed to one participant | 10.5.4, 10.5.5 |
| A Terminate End Event ends its whole process level at once, with no compensation. A None End Event ends only the path its token took | 10.5.3, 13.5.6 |

## References

Open only the one you need.

| Need | Read |
|---|---|
| A term, what it means, what it's often confused with | [references/glossary.md](references/glossary.md) |
| Which shape, marker or line means what. Event triggers by position. Task types, gateways, data, conformance classes | [references/elements.md](references/elements.md) |
| How a model behaves: gateways, implicit splits and joins, boundary events, event sub-processes, compensation, transactions, start and end | [references/semantics.md](references/semantics.md) |
| Something BPMN has no single element for, such as a named state like "awaiting response" | [references/patterns.md](references/patterns.md) |
| BPMN 2.0 XML: namespaces, a minimal file with layout, validating against the XSD | [references/xml.md](references/xml.md) |
| A clause, its page, the XSDs, BPMN by Example, the interchange test suite, known errors in the spec | [references/spec-map.md](references/spec-map.md) |
| Writing a process down as a document: a section per phase or lane, an ID paragraph per task, wait and event, and how deep to go | [references/write-up.md](references/write-up.md) |

Where a write-up sits in a spec folder, beside the vocabulary, the rules and the diagram: see
[model-docs](ultrapowers:model-docs).

## Drawing it

To draw BPMN in draw.io, use the `drawio` plugin: its
[diagram-types](drawio:diagram-types) skill's `references/bpmn.md` has the shape and
edge styles that render. This skill says what the diagram must mean. The
drawio plugin says how to get it on the page.

## Business rules and vocabulary

BPMN puts business rules outside its scope (§7.2). A Business Rule Task only calls a
rules engine. Write the rules and the shared terms with the [sbvr](modeling:sbvr) skill. Its
`references/with-bpmn.md` shows how to tie a gateway or task to a named rule.

## Correcting someone's terms

When a user misuses a term, give the right term in a line and say why, then carry
on. Don't lecture. For example: "That's a *Message Flow*, not a Sequence Flow: it
crosses from your Pool to the supplier's (§9.4)." If they meant something BPMN has
no element for, say so. Inventing a shape for it isn't BPMN.

## Common mistakes

| Mistake | Instead |
|---|---|
| "Swimlane" for both Pool and Lane | A Pool is a participant, and a Lane sits inside one. Swimlane is the umbrella term (§7.3) |
| Sequence Flow from one Pool into another | Message Flow. Each Pool holds its own process |
| "Decision diamond" as a generic name | Name the Gateway type: Exclusive, Inclusive, Parallel, Complex or Event-Based |
| A Gateway that only merges, drawn where alternative paths meet before an Activity | Allowed, but not required: alternative paths can flow straight into the Activity. Parallel paths need a join, or the Activity runs twice |
| Conditions on the flows out of an Event-Based Gateway | Its outgoing flows go to catch events or Receive Tasks, and they carry no conditions. The first event to arrive wins (§10.6.6) |
| A non-interrupting Error boundary event | No such thing. Use Escalation for a non-interrupting "something's wrong" signal |
| A Message Flow into a Gateway or a Lane | Message Flows end on a Pool, an Activity or a message Event |
| Data Object passed between Pools | Data Objects live inside one process. Between Pools, it's a Message on a Message Flow |
| Treating Annex C's glossary as current | It is informative and partly left over from BPMN 1.x. [glossary.md](references/glossary.md) lists its stale entries |
| "BPMN 2.1" or "BPMN 3" | No such version. 2.0.2 is current |
| A rule written as a chain of gateways ("if gold customer, then …" spread across a diagram) | State the rule once in SBVR, then let the gateway test it and name it |
| A rule typed into a Text Annotation | A Text Annotation is for the reader and doesn't affect flow (§8.4.1). Write the rule in SBVR and let the element cite it by name |

## Add what you learn

When the spec answers something this skill didn't, add it where the next agent
will look: a term in the glossary, a row in Common mistakes, or a line in the
matching reference, with its clause and page. Keep each note to a line or two. If
you can't edit this skill, tell the user what to add.
