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

Qualify an ambiguous signifier with its vocabulary or subject field in parentheses,
`customer (car rental responsibility)` (A.2.4,
[p288](https://www.omg.org/spec/SBVR/1.5/PDF#page=288)).

## Introducing a vocabulary

A vocabulary is described in a sub-clause of glossary-like entries. It opens with the
vocabulary's name, in the Name style, and then any of these captions. Only the name is required
(A.3, *Describing a Vocabulary*, [p290](https://www.omg.org/spec/SBVR/1.5/PDF#page=290),
[p291](https://www.omg.org/spec/SBVR/1.5/PDF#page=291)).

```
<Vocabulary Name>
  Description:          <scope and purpose>
  Source:               <the glossary or document it is based on, if any>
  Speech Community:     <who controls the vocabulary and answers for it>
  Language:             <ISO 639-2 language name; English by default>
  Included Vocabulary:  <another vocabulary, all of whose designations and wordings join this one>
  Note:
```

In practice SBVR introduces its own vocabularies as an entry with `General Concept: vocabulary`,
`Language:` and `Namespace URI:`, set off by horizontal rules (7.1, *Vocabulary Registration
Vocabulary*, [p31](https://www.omg.org/spec/SBVR/1.5/PDF#page=31),
[p32](https://www.omg.org/spec/SBVR/1.5/PDF#page=32); Annex G, G.6.2 and G.6.3,
[G p13](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=13) to
[G p16](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=16)). The URI caption is A.4.15,
*Namespace URI* ([p299](https://www.omg.org/spec/SBVR/1.5/PDF#page=299),
[p300](https://www.omg.org/spec/SBVR/1.5/PDF#page=300)).

Included Vocabulary is the verb concept *vocabulary incorporates vocabulary*. When a vocabulary
includes several, the order of inclusion sets which definition wins (19.2.1, *Business
Vocabularies*, [p141](https://www.omg.org/spec/SBVR/1.5/PDF#page=141)). Annex G writes that
order as a Necessity, "CRISG has precedence over MWU", and spells out the look-up order (G.6.3,
[G p14](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=14)).

## A vocabulary entry (A.4, [p291](https://www.omg.org/spec/SBVR/1.5/PDF#page=291))

One entry, one concept. The entry opens with the concept's primary representation: a term, a
name or a verb concept wording.

```
<term, name or verb concept wording>
  Definition:        <genus + what sets it apart; no period at the end>
  Source:            <where the definition came from, if adopted>
  Dictionary Basis:  <a common dictionary's sense, for support only>
  General Concept:   <the more general concept, if no definition says it>
  Concept Type:      <e.g. role, characteristic>
  Necessity:         <a definitional rule about it; or "Definitional Rule:">
  Possibility:       <something possible that might be assumed not to be; or "Possibility Advice:">
  Reference Scheme:  <how instances are told apart>
  Note:  Example:
  Synonym:           <another term for the same concept>
  Synonymous Form:   <another wording of the same verb concept>
  See:               <the preferred designation; used instead of a definition>
  Subject Field:     <when the signifier means something else elsewhere>
  Namespace URI:     <for a vocabulary's own entry: the URI of its namespace>
```

Only the captions you need. A verb concept with one placeholder is a characteristic, and one with
two is binary (A.4.6). The preferred designation heads the entry with the definition
(A.4.11–A.4.12, [p298](https://www.omg.org/spec/SBVR/1.5/PDF#page=298)), and each other
designation gets its own short entry with `See:`
(A.4.13, [p299](https://www.omg.org/spec/SBVR/1.5/PDF#page=299)).

The Necessity and Possibility captions carry the modality, so what follows them drops the modal
words: `Necessity: Each rental has exactly one car group.`, not "It is necessary that each…"
(A.4.7, *Necessity and Possibility*, [p297](https://www.omg.org/spec/SBVR/1.5/PDF#page=297)).

## A rule set and its entries

A rule set opens with its name, in the Name style, then Description (scope and purpose),
Vocabulary (the vocabulary its statements use), Note, and Source (a separate work it is based
on, such as a statute) (A.5, *Specifying a Rule Set*,
[p300](https://www.omg.org/spec/SBVR/1.5/PDF#page=300)). Each guidance entry then gives the
statement first, and any of these captions (A.6, *Guidance Entries*, which starts at the foot of
p300; the captions are on [p301](https://www.omg.org/spec/SBVR/1.5/PDF#page=301)):

```
<Rule Set Name>
  Description:  Vocabulary:  Note:  Source:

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

- **A Name joins the vocabulary.** The name of an element of guidance becomes part of the formal
  vocabulary (A.6.2, [p301](https://www.omg.org/spec/SBVR/1.5/PDF#page=301)). In the XML mapping,
  `Name: Rule 25` becomes an individual concept's name in the vocabulary's namespace (23.7.6,
  *XML Patterns for Guidance Statements*, [p230](https://www.omg.org/spec/SBVR/1.5/PDF#page=230)).
  So a rule's name must not clash with a term. The spec's own styles are "Rule 25" and "Area of
  Usage Rule", which a second rule cites by name (18.1.2, *Behavioral Rules*,
  [p130](https://www.omg.org/spec/SBVR/1.5/PDF#page=130)).
- **Four kinds of statement, six guidance types.** A.6 lists four kinds of statement (behavioural
  rule, definitional rule, advice of permission, advice of possibility), and Guidance Type adds
  optionality and contingency as their special cases. A house guidance type is allowed: 23.7.6
  shows `Guidance Type: exemplary rule`
  ([p229](https://www.omg.org/spec/SBVR/1.5/PDF#page=229)).

## Writing it as Markdown

SBVR prints every entry as a captioned block, never as a table. Annex G's layout is an "output
view" a tool would generate, and G.4 expects a real company to develop or adopt its own style
guide for the options SBVR leaves open (G.4, *SBVR Structured English Style*,
[G p4](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=4)). What follows is that style
guide for Markdown files. It is ours, not SBVR's.

A `vocabulary.md` with definitions is a terminological dictionary, and it plus a `rules.md` make
an SBVR rulebook (see [glossary.md](glossary.md#collections-and-communities)). The vocabulary
comes first, grouped by subject, and the rulebook by headed rule sets with advices last (G.1,
[G p3](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=3); G.7,
[G p65](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=65) to
[G p77](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=77)). A small area can keep both
in one file, the vocabulary's sections first.

### Styles

| SBVR style | Markdown |
|---|---|
| term, at its entry | `**term**` as a row's first cell, or a `###` heading |
| term, in use | plain text, linked to its entry at first use in a file |
| Name | capitalised as the thing is; code font only for a literal the code spells |
| verb | `*verb*` in a verb concept wording; plain in a rule |
| keyword | plain |
| caption | a table column, or `**Caption:**` in a list |
| mention of a term | 'single quotes' |

### House captions

Annex G adds captions of its own under each rule, *Modality qualifies*, *Supporting verb
concepts* and *Referenced vocabulary*, to trace the rulebook back to the dictionary (G.7,
[G p65](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=65),
[G p66](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=66)). That is the precedent for
these:

| Caption | On | Says |
|---|---|---|
| In the code | a term | How the code spells it. The code is a speech community with a computer language (9.1.2, [p52](https://www.omg.org/spec/SBVR/1.5/PDF#page=52)), so its spellings are its own designations (19.2.2, [p142](https://www.omg.org/spec/SBVR/1.5/PDF#page=142)), never Synonyms: a synonym must work in place of the term in a statement (A.4.11, [p298](https://www.omg.org/spec/SBVR/1.5/PDF#page=298)) |
| Drawn | a term | The diagram page and the id of the cell that shows it, never a label alone. A term has no ID, so its cell carries no `spec`. SBVR itself gives one figure per sub-vocabulary (6.1, [p24](https://www.omg.org/spec/SBVR/1.5/PDF#page=24)) |
| Enforced by | a behavioural rule | The code or process that keeps it. Management data, outside SBVR: see [with-bpmn.md](with-bpmn.md#who-owns-what) |
| Implemented by | a definitional rule | The same for a rule that can't be broken |
| *(proposed)* | either | Not built yet. Proposed meanings are in scope (19.1.1, [p137](https://www.omg.org/spec/SBVR/1.5/PDF#page=137)) |

### Rule IDs

SBVR names rules but gives no numbering scheme. Ours: each rule gets `RULE-n` beside its Name,
each advice `ADV-n`, and a number is never reused. An advice is not a rule (16.1.2,
[p111](https://www.omg.org/spec/SBVR/1.5/PDF#page=111)), so it never takes a rule's ID. Cite a
rule by its ID, since the name may change. A name belongs to the meaning, not the wording:
synonymous statements share it (23.7.6,
[p229](https://www.omg.org/spec/SBVR/1.5/PDF#page=229),
[p230](https://www.omg.org/spec/SBVR/1.5/PDF#page=230)). So rewording a rule keeps its ID, and
changing what it means makes a new rule with a new ID.

### The vocabulary file

```markdown
# Rentals vocabulary

| | |
|---|---|
| Description | the words of car rental: what they mean, once each |
| Speech community | everyone who writes or reviews the rental rules and code |
| Included vocabulary | [the shared vocabulary](../vocabulary.md), then [the fleet vocabulary](../fleet/vocabulary.md) |
| Necessity | The shared vocabulary has precedence over the fleet vocabulary. |

## Rentals

| Term | Definition | Synonyms | In the code | Drawn |
|---|---|---|---|---|
| **rental** | contract with a renter for the use of a car of a car group | hire | `Rental` | 1 · Rentals, cell `rental` |
| **drop-off branch** | branch where the renter returns the car of a rental | | `dropoff_branch` | 1 · Rentals, cell `branch` |

### rental status

- **Definition:** `reserved` or `open` or `returned` or `cancelled`
- **Necessity:** Each rental has exactly one rental status.
- **Note:** the `status` column of the rentals table is only a copy of the rental status.

## Verb concepts

| Verb concept | Definition | Synonymous form |
|---|---|---|
| branch *owns* car | the car is in the fleet of the branch | car *belongs to* branch |

## Other designations

| Designation | See | Used by | Status |
|---|---|---|---|
| hire | rental | the UK branches | allowed |
| order | rental | the web shop's code | prohibited for this meaning |
```

- The introduction is A.3's. Two area files that share words both include the shared vocabulary;
  a file that includes more than one states their precedence as a Necessity, as G.6.3 does.
- The short table is for concepts a one-line definition settles. A concept that needs a
  Necessity, a Note or an Example gets a `###` entry with captions instead, under the same group.
- A closed list such as 'rental status' is a segmentation: its categories are complete and
  disjoint (14.2.1, *Categorization*, [p93](https://www.omg.org/spec/SBVR/1.5/PDF#page=93)). Its
  extensional definition joins them with `or` (A.4.2.1,
  [p294](https://www.omg.org/spec/SBVR/1.5/PDF#page=294)).
- "Other designations" gives each non-preferred word its See, and records a word another
  community uses for the same meaning, or a word prohibited for it (12.2.3, *Designation
  Preferences*, [p75](https://www.omg.org/spec/SBVR/1.5/PDF#page=75)).

### The rulebook file

```markdown
# Rentals rules

| | |
|---|---|
| Description | what must, must not and may be the case for a rental |
| Vocabulary | [Rentals vocabulary](vocabulary.md) |
| Source | the policy or decision these refine, linked |
| Enforcement levels | [the shared scheme](../rules.md#enforcement-levels) |

## Rule set: pick-up

**RULE-12.** *Licence Rule.* A rental may be open only if its driver holds a valid licence.\
Behavioural · strict. Enforced by: [`checkout.py`](../../src/checkout.py), `require_licence()`.

**RULE-42.** *Open After Pick-up.* A rental can be open only if its car has been picked up.\
Definitional. Implemented by: [`rental.py`](../../src/rental.py).

## Advices

**ADV-3.** *Photo ID Advice.* It is permitted but not obligatory that the renter shows photo
identification at the pick-up of a rental.\
Advice of optionality.
```

The line under each statement holds the guidance type, the enforcement level and the house
caption. A rule that needs more takes a list: `- **Synonymous statement:**`, `- **Source:**`,
`- **Note:**`, `- **Example:**`.

### Captions worth keeping

- **Vocabulary:** Definition; Synonym and See (the Synonyms column and the "Other designations"
  table); Source, for a term adopted from a platform, protocol or standard instead of redefined,
  written as source, clause and the source's own term, `ISO 1087-1 (English) (3.2.1) ['concept']`
  (20.1, *Adoption of Definitions*, [p149](https://www.omg.org/spec/SBVR/1.5/PDF#page=149),
  [p150](https://www.omg.org/spec/SBVR/1.5/PDF#page=150)); General Concept, for a named thing
  such as a product; Necessity, only when the definition doesn't already say it; Reference
  Scheme, for anything with an ID (a rental by its rental number); Subject Field, only for a real
  homonym; Note. Skip Dictionary Basis, Concept Type, Namespace URI (the file path is the URI)
  and Language.
- **Rulebook:** Name with the ID; Guidance Type; Enforcement Level, from the organisation's own
  scale (see [rules.md](rules.md)); Source, the policy or decision a rule comes from; Note;
  Synonymous Statement, only when a second wording really helps. Description adds little where
  the people who write the rules also write the code.
