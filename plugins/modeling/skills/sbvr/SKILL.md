---
name: sbvr
description: "Use when defining a business vocabulary or writing business rules: a glossary of terms with definitions and synonyms, rules in structured English ('each X must...', 'it is necessary that...'), telling definitional from behavioural rules, rules versus advice versus policy, or tying rules and terms to a BPMN process. Also use when someone says SBVR, RuleSpeak, terminological dictionary, rulebook, fact type or verb concept, or argues about what a word means in their domain."
---

# SBVR

SBVR is OMG's Semantics of Business Vocabulary and Business Rules. The current
version is **1.5** (formal/19-10-02, December 2019). It defines two things:

- **a vocabulary for writing vocabularies**: concepts, their terms and names, verb
  concepts (facts the business talks about), definitions, synonyms;
- **a vocabulary for writing rules**: what a rule is, how it differs from advice and
  policy, and how a rule statement is worded.

It's about meaning, not about software. A rule in SBVR "takes no action". It only
says what must or can't be the case. Doing something about it is a process's job
(BPMN) or a system's (§18.1.2).

## The spec, and how to send someone to a page

| Want | Link |
|---|---|
| The specification (landing page, every file) | https://www.omg.org/spec/SBVR/1.5/About-SBVR |
| The PDF, 334 pages | https://www.omg.org/spec/SBVR/1.5/PDF |
| One page of it | `https://www.omg.org/spec/SBVR/1.5/PDF#page=<N>`, N = the **PDF** page. Printed numbers drift from 14 to 12 lower, so don't compute them |
| Structured English (Annex A) | https://www.omg.org/spec/SBVR/1.5/PDF#page=283 |
| Every clause, and the separate annex documents (EU-Rent example, RuleSpeak, concept diagrams) | [references/spec-map.md](references/spec-map.md) |

Give the clause, its title and the `#page=` link. Paraphrase the spec, don't paste
it.

## Look up what this skill doesn't cover

`scripts/spec.py` downloads the PDF once, extracts its text and searches it, with a
page link per hit. It needs PyMuPDF (`pip install pymupdf`). Run it from this skill's
folder:

```
python3 scripts/spec.py fetch
python3 scripts/spec.py search "restricted permission statement"
python3 scripts/spec.py toc "Guidance"
```

## SBVR on one screen

- **Meaning, not words.** A *concept* is a unit of meaning. A *designation* (a term
  for a general concept, a name for an individual one) is a word for it. One concept
  can have many designations, and one word can mean different concepts in different
  subject fields (§8.1, §12.2).
- **Facts are verb concepts.** "rental has pick-up branch", "dispatch performs task".
  A *characteristic* is a verb concept with one role: "issue is awaiting response"
  (§10.2, §11.2).
- **Guidance comes in three kinds**: *rules* remove a degree of freedom, *advices*
  confirm one exists, *policies* guide but can't be enforced directly (§16.1).
- **Rules come in two kinds**: *definitional* (necessity: true by definition, can't
  be violated, only miscategorised) and *behavioural* (obligation: people or systems
  can break it) (§17, §18).
- **Light world.** Anything not prohibited is permitted, and anything not declared
  impossible is possible (§16.4.1).

| Rule kind | Keywords | Example |
|---|---|---|
| Definitional | *it is necessary that*, *always*, *it is impossible that*, *never*, *can … only if* | Each dispatch always performs exactly one task. |
| Behavioural | *it is obligatory that*, *must*, *it is prohibited that*, *must not*, *may … only if* | A proposed sub-issue may be filed only if its checkbox is ticked. |
| Advice (not a rule) | *it is permitted that*, *may*, *need not*, *it is possible that*, *can* (no *only*) | The drop-off branch of a rental need not be its return branch. |

## References

| Need | Read |
|---|---|
| A term, what it means in SBVR, what it's confused with, older names | [references/glossary.md](references/glossary.md) |
| Rule vs advice vs policy, definitional vs behavioural, the statement forms, exceptions and authorizations, enforcement levels, classifying a rule someone wrote | [references/rules.md](references/rules.md) |
| Writing it down: font styles, keywords, the entry templates for a vocabulary and a rulebook | [references/structured-english.md](references/structured-english.md) |
| Writing a vocabulary or rulebook file | [references/structured-english.md#writing-it-as-markdown](references/structured-english.md#writing-it-as-markdown) |
| Using SBVR with BPMN: shared vocabulary, which rule goes where, linking a gateway or task to a rule | [references/with-bpmn.md](references/with-bpmn.md) |
| Clauses, pages, the annex documents | [references/spec-map.md](references/spec-map.md) |

Where such a file sits in a spec folder: see [model-docs](ultrapowers:model-docs).

## Common mistakes

| Mistake | Instead |
|---|---|
| A rule that uses a word nobody defined | Every noun and verb in a rule is a term or verb concept in the vocabulary. Define it first |
| Entries for implementation names (a folder, a table, a class) | The vocabulary is the business's. A container's name isn't a domain concept |
| "Rule" for something that can't be checked ("the scheduler only decides") | That's a policy. Break it into rules someone could observe being kept or broken (§16.1.3) |
| Calling a changeable house rule "definitional" | If the business can decide otherwise tomorrow, it's behavioural |
| *may* in a rule without *only* | Plain *may* is an advice of permission. A permission rule needs *only if* (§18.2.1) |
| Words that depend on the reader: "you", "here", "now", "recently" | A practicable rule can be read anywhere, any time, without help (§16.1.2) |
| Two rules that contradict, with an exception meant | Word them so the exception is explicit (Accommodation Principle, §16.3.2), or use an authorization (§16.4.3) |
| A code identifier listed as a synonym | It is the code's own designation, from another speech community (§19.2.2, [p142](https://www.omg.org/spec/SBVR/1.5/PDF#page=142)). Give it an "In the code" column. See [structured-english.md](references/structured-english.md#house-captions) |
| A behavioural rule with no *must*, *must not*, *may … only*, *it is obligatory that* or *it is prohibited that* | It reads as a fact or a process step. Add the keyword, and keep *never* for definitional rules (RuleSpeak, [H p6](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=6)) |
| A synonym given its own definition | The preferred term has the definition, and the other gets "See:" (A.4.13) |
| "Fact type" in new writing | SBVR 1.5 says *verb concept*. "Fact type" survives in Clause 24's logic |
| Rules written as process steps ("then the agent posts…") | A rule states a state of affairs. Steps belong in BPMN. See [with-bpmn.md](references/with-bpmn.md) |

## Add what you learn

When a real vocabulary or rulebook raises something this skill didn't answer, add it
as a line in the matching reference, with its clause and page. If you can't edit
this skill, tell the user what to add.
