# Writing vocabularies and rules: SBVR Structured English

Annex A ([p283](https://www.omg.org/spec/SBVR/1.5/PDF#page=283)) is informative. It
is one way of writing English that maps mechanically to SBVR's concepts, and the spec
uses it to define itself. RuleSpeak (Annex H, a separate document) is a looser
alternative aimed at business people. See [spec-map.md](spec-map.md).

## The four styles (A.2, [p283](https://www.omg.org/spec/SBVR/1.5/PDF#page=283))

| Style | Marks | Printed in 1.5 as | Example |
|---|---|---|---|
| term | a general noun concept. Lower case, singular | teal | rental, additional driver |
| Name | an individual concept, or a number in a formal statement | teal, bold | EU-Rent, 25 |
| verb | the verb part of a verb concept wording | blue italic | has, is assigned to |
| keyword | quantifiers, logical and modal words, quotes, periods | orange | each, at most three, it is obligatory that, must |

In plain text with no colours, keep the discipline instead of the colours. Every noun
in a statement is a term or name from the vocabulary, and every verb comes from a
verb concept wording in it. Anything else is a word the vocabulary is missing.

Plurals, passives and the "is of" reversal are implicit. "rental has pick-up branch"
also allows "pick-up branch of rental" and "rentals". A unary verb concept gives a
noun form: "shipment is late" allows "late shipment" (p284).

## Keywords (A.2.1–A.2.2, [p285](https://www.omg.org/spec/SBVR/1.5/PDF#page=285))

| Kind | Keywords |
|---|---|
| Quantification | each · some · at least one · at least *n* · at most one · at most *n* · exactly one · exactly *n* · at least *n* and at most *m* · more than one · no |
| Logic | it is not the case that · and · or · or … but not both · if … then · … if … · if and only if · not both · neither … nor · whether or not |
| Modality, long form | it is obligatory that · it is prohibited that · it is necessary that · it is impossible that · it is possible that · it is permitted that |
| Modality, short form | must · must not · need not · always · never · can · may |
| Inverting with *only* | "may … only if p" = "must not … if not p", and "can … only if p" = "never … if not p". "A car may be rented only to a licensed driver" works too |
| Reference | the (back-reference, or a definite description) · a, an · another · a given · that · who · what |

Qualify an ambiguous signifier with its vocabulary or subject field in parentheses:
`customer (car rental responsibility)` (A.2.4, [p288](https://www.omg.org/spec/SBVR/1.5/PDF#page=288)).

## A vocabulary entry (A.4, [p291](https://www.omg.org/spec/SBVR/1.5/PDF#page=291))

```
<term, name or verb concept wording>
  Definition:        <genus + what sets it apart; no period at the end>
  Source:            <where the definition came from, if adopted>
  Dictionary Basis:  <a common dictionary's sense, for support only>
  General Concept:   <the more general concept, if no definition says it>
  Concept Type:      <e.g. role, characteristic>
  Necessity:         <a definitional rule about it, without "it is necessary that">
  Possibility:       <something possible that might be assumed not to be>
  Reference Scheme:  <how instances are told apart>
  Note:  Example:
  Synonym:           <another term for the same concept>
  Synonymous Form:   <another wording of the same verb concept>
  See:               <the preferred designation; used instead of a definition>
  Subject Field:     <when the signifier means something else elsewhere>
```

Only the captions you need. A verb concept with one placeholder is a characteristic,
and one with two is binary (A.4.6). The preferred designation heads the entry with
the definition, and each other designation gets its own short entry with `See:`
(A.4.11–A.4.13, [p298](https://www.omg.org/spec/SBVR/1.5/PDF#page=298)).

## A rule set and its entries (A.5–A.6, [p300](https://www.omg.org/spec/SBVR/1.5/PDF#page=300))

```
<Rule Set Name>
  Description:  Vocabulary:  Source:  Note:

<the guidance statement>
  Name:                  <stable name, so processes and people can refer to it>
  Guidance Type:         behavioral business rule | definitional business rule |
                         advice of permission | advice of possibility |
                         advice of optionality | advice of contingency
  Description:           <the business user's own wording>
  Source:                <law, policy or decision it comes from>
  Synonymous Statement:  <the same rule worded another way>
  Note:  Example:
  Enforcement Level:     <behavioural rules only: strict, deferred, ...>
```

## A starter file

A team that keeps its vocabulary and rules in one markdown file needs no tooling
beyond this. Each rule names the terms it uses, and each term exists before a rule
uses it.

```markdown
# Agent Flow Vocabulary

Description: the words used to describe how issues are worked by agents.

## Terms

token
  Subject Field: agent flow
  Definition: marker of where a run of the agent flow is waiting or working
  Synonym: coin

coin
  See: token

sub-issue
  Definition: issue that has a parent issue

dispatch performs task
  Definition: the dispatch runs the task's prompt with the task's agent
  Synonymous Form: task is performed by dispatch

## Rules

Each dispatch always performs exactly one task.
  Name: One Task per Dispatch
  Guidance Type: definitional business rule

A proposed sub-issue may be filed only if the checkbox of the proposed sub-issue is ticked.
  Name: Sub-issue Filing Rule
  Guidance Type: behavioral business rule
  Synonymous Statement: A proposed sub-issue must not be filed if its checkbox is not ticked.
  Enforcement Level: strict
```

The example uses this repo's own domain. Replace it with yours.
