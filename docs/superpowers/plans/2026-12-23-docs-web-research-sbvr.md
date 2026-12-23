> **History.** Research for the docs-web design, 2026-12-23.

# SBVR 1.5 as a document standard: research

What OMG's SBVR 1.5 says about writing a vocabulary and a rulebook down, read from the spec
(formal/19-10-02) and its separate Annex G (EU-Rent), Annex H (RuleSpeak) and Annex K
(relationships). Every page link below opens the page cited. Main-spec links are
`https://www.omg.org/spec/SBVR/1.5/PDF#page=N`; annex links are
`https://www.omg.org/cgi-bin/doc?formal/19-10-0X.pdf#page=N`, the annex PDF's own page. The
link definitions are at the end of the file.

The example judged here is `docs/superpowers/specs/agent-flow/` in the kubed-io `github`
repository: `README.md`, `vocabulary.md`, `rules.md` and `turn.md`.

## Findings

### 1. Entry templates

**Introducing a vocabulary.** A.3, *Describing a Vocabulary* ([p290][p290], [p291][p291]): a
vocabulary is described in a document sub-clause of glossary-like entries, opened by the
vocabulary's name in the Name font and any of these captions:

| Caption | Says |
|---|---|
| Description | Scope and purpose (A.3.2) |
| Source | The glossary or document the vocabulary is based on, if any (A.3.3) |
| Speech Community | Who controls the vocabulary and is responsible for it (A.3.4) |
| Language | ISO 639-2 language name; English is the default (A.3.5) |
| Included Vocabulary | Another vocabulary fully incorporated: all its designations and wordings become part of this one (A.3.6) |
| Note | Anything else (A.3.7) |

Only the name is needed; the rest "can further include". In practice SBVR introduces its own
vocabularies as an entry with `General Concept: vocabulary`, `Language:` and `Namespace URI:`,
set between horizontal rules: 7.1, *Vocabulary Registration Vocabulary* ([p31][p31],
[p32][p32]); Annex G, G.6.2 and G.6.3 ([G p13][g13] to [G p16][g16]). A.4.15, *Namespace URI*
([p299][p299], [p300][p300]) gives the URI caption for a vocabulary entry.

**A vocabulary entry.** A.4, *Vocabulary Entries* ([p291][p291], [p292][p292]): each entry is
for one concept, the entry concept, and opens with its primary representation (a term, a name
or a verb concept wording). Captions, all optional: Definition, Source, Dictionary Basis,
General Concept, Concept Type, Necessity, Possibility, Reference Scheme, Note, Example,
Synonym, Synonymous Form, See, Subject Field, Namespace URI. What each one asks for:

- **Definition** (A.4.2, [p293][p293]): an expression that can replace the primary
  representation, not a sentence, so no period. For a general concept, the more general
  concept, `that`, then what sets it apart; it reads as "A *term* is a *definition*"
  ([p294][p294]). An extensional definition joins concepts with `or` ("role or facet",
  [p294][p294]). An individual concept takes a definite description, or just a General
  Concept when it is widely understood (A.4.2.2, [p294][p294]). A verb concept's definition
  refers to each placeholder with `the` (A.4.2.3, [p294][p294], [p295][p295]).
- **Source** (A.4.3, [p295][p295], [p296][p296]): source name, clause, then the source's
  own designation in square brackets, `ISO 1087-1 (English) (3.1.1) ['object']`; "based on"
  when the definition was changed.
- **Dictionary Basis** (A.4.4, [p296][p296]): a common dictionary's sense, for support. It is
  not an adopted definition.
- **General Concept** (A.4.5, [p296][p296]): only when no definition already names it.
- **Concept Type** (A.4.6, [p296][p296], [p297][p297]): only when the type isn't obvious; a
  term is a general concept, a name an individual one, a one-placeholder wording a
  characteristic.
- **Necessity** or **Definitional Rule**, **Possibility** or **Possibility Advice** (A.4.7,
  [p297][p297]): a definitional rule or advice of possibility stated *without* its modal
  words, since the caption carries them. For necessities beyond what the definition needs.
- **Reference Scheme** (A.4.8, [p297][p297], [p298][p298]): how instances are told apart,
  by one or more roles of binary verb concepts.
- **Synonym** for designations, **Synonymous Form** for verb concept wordings (A.4.11,
  A.4.12, [p298][p298], [p299][p299]). A passive form gets no entry of its own.
- **See** (A.4.13, [p299][p299]): on an entry whose designation isn't preferred; it names the
  preferred one, and the entry has no definition.
- **Subject Field** (A.4.14, [p299][p299]): only when a signifier isn't unique in the
  vocabulary.

**Introducing a rule set.** A.5, *Specifying a Rule Set* ([p300][p300]): the rule set's name in
the name font, then Description (scope and purpose), Vocabulary (which vocabulary its
statements use), Note, Source (a separate work it is based on, "such as a legal statute"). Annex
G opens its rulebook as an entry with `General Concept: rule set` and `Language: English`
(G.7, [G p66][g66]).

**A guidance entry.** A.6, *Guidance Entries* ([p300][p300] to [p302][p302]): the guidance
statement first, then any of Name, Guidance Type, Description (the business user's own informal
wording), Source, Synonymous Statement, Note, Example, Enforcement Level. Enforcement Level is
for behavioural business rules only (A.6.9). Entries can also be made for definitional rules
outside business jurisdiction ([p301][p301]).

**House captions are expected.** Annex G adds captions of its own under each rule, *Modality
qualifies*, *Supporting verb concepts* and *Referenced vocabulary*, to give "traceability from
the Terminological Dictionary to the Rulebook" (G.7, [G p65][g65], [G p66][g66]). G.4, *SBVR
Structured English Style* ([G p4][g4]), says a real company would develop or adopt its own style
guide for the options SBVR leaves open.

### 2. Names for guidance

- A.6.2, *Name* ([p301][p301]): the Name caption names the element of guidance, and the name
  "is then part of the formal vocabulary". 23.7.6, *XML Patterns for Guidance Statements*
  ([p230][p230]), shows it: `Name: Rule 25` becomes an individual concept's name in the
  vocabulary namespace. A rule's name and the vocabulary's terms share one namespace, where a
  signifier picks out one designation (19.5.1, *Namespace*, [p147][p147]).
- Name styles in the spec: "Rule 1" to "Rule 4" (17.3, *Connections between Definitional Rules
  and Concepts*, [p127][p127]); "Area of Usage Rule", which a second rule cites by name, "if the
  Area of Usage Rule is violated" (18.1.2, *Behavioral Rules*, [p130][p130]); "Insurer Rule" as
  an entry's heading (Annex G, G.7.1, [G p66][g66]). Most Annex G rules have no name at all.
- Stable identifiers: SBVR gives a URI as the reference scheme of a terminological dictionary,
  a rulebook and a namespace (19.3.1, [p143][p143]; 19.3.2, [p144][p144]; 19.5.1,
  [p146][p146]). It says nothing about numbering rules or never reusing a number. That is
  ours.
- A name belongs to the element of guidance, the meaning, not to a wording: synonymous
  statements share the one name (23.7.6, [p229][p229], [p230][p230]). *Inference:* rewording a
  rule keeps its ID; changing what it means makes a new element of guidance and a new ID.

### 3. Organising a vocabulary and a rulebook

- **What each file is.** A *vocabulary* holds only designations and wordings; a
  *terminological dictionary* adds definitions, notes and definitional rules; a *rulebook*
  adds behavioural guidance (19.2.1, *Business Vocabularies*, [p140][p140]; 19.3.1,
  *Terminological Dictionaries*, [p143][p143]; 19.3.2, *Rulebooks*, [p144][p144]). An *SBVR
  rulebook* (synonym *complete rulebook*) has an entry for every designation its statements
  use that isn't implicitly understood ([p145][p145]). So a `vocabulary.md` with definitions
  is a terminological dictionary, and it plus `rules.md` make an SBVR rulebook.
- **What comes first.** Annex G runs: introduction (the company, its communities, the
  vocabularies it adopts), terminological dictionary, rulebook, local extensions (G.1,
  [G p3][g3]). It builds by the "business rules mantra": verb concepts on noun concepts,
  rules on verb concepts (G.4.2, [G p4][g4]). The dictionary is grouped by business subject
  (G.6.4 *EU-Rent Organization*, G.6.5 *Rental Cars* …), the rulebook by headed rule sets
  ("Rule Set -- Driver Rules") with advices last (G.7, [G p65][g65] to [G p77][g77]). The spec
  itself orders clauses so later ones build on earlier ones, gives one figure per
  sub-vocabulary, and finds "no continuous narrative" appropriate (6.1, *How to Read this
  Specification*, [p24][p24]).
- **Sharing a vocabulary across files.** `Included Vocabulary` (A.3.6, [p291][p291]) is the
  verb concept *vocabulary1 incorporates vocabulary2*; with several, "a hierarchy of inclusion
  can provide priority for selection of definitions" (19.2.1, [p141][p141]). A dictionary
  includes another by including its vocabulary (19.3.1, [p144][p144]). Annex G states the
  priority as a Necessity, "CRISG has precedence over MWU", and spells out the look-up order
  (G.6.3, [G p14][g14]); its English vocabulary lists five Included Vocabulary captions
  ([G p15][g15], [G p16][g16]). A rule set names the vocabulary it is written in (A.5.3,
  [p300][p300]).
- **Adopting terms from elsewhere.** An adopted definition is cited by reference,
  `ISO 1087-1 (English) (3.2.1) ['concept']`; the adopter may use a different preferred term;
  adopting a definition adopts the concepts it uses (20.1, *Adoption of Definitions*,
  [p149][p149], [p150][p150]). Adopted rules need their concepts in the adopter's body of
  concepts (20.2, *Adoption of Business Rules*, [p150][p150]).
- **Speech communities.** A speech community is a subcommunity that shares a vocabulary and a
  language, and "a language can be … a computer language" (9.1.2, *Kinds of Community*,
  [p52][p52]). A community *owns* a vocabulary (can change it), *uses* one owned by another,
  or has one *designed for* it (19.2.1, [p141][p141]). Each community determines its own
  representation set for the shared meanings (19.2.2, *Speech Community Representation
  Sets*, [p142][p142]).
- **Subject fields and namespaces.** A subject field qualifies a signifier only when it isn't
  unique (A.4.14, [p299][p299]), written in parentheses, `customer (car rental
  responsibility)` (A.2.4, [p288][p288]). A separate vocabulary namespace can be derived for
  designations that differ only by subject field (19.5.2, *Vocabulary Namespaces*,
  [p147][p147]).
- **Concept systems.** A categorization scheme sorts a general concept into categories; a
  *segmentation* is one whose categories are complete and disjoint (14.2.1, *Categorization*,
  [p93][p93]). It fits a closed list such as an issue's positions or the kinds of event.
- **Scope.** A body of shared meanings holds no ground facts and no information-system
  artefacts, though its vocabulary may name them; it may hold meanings about possible worlds
  the owners are considering (19.1.1, *Bodies of Shared Meaning*, [p137][p137],
  [p138][p138]). Proposed concepts belong; implementation detail does not.

### 4. Rule, advice, policy and enforcement level

- **The three kinds.** A *business rule* is practicable and under business jurisdiction
  (16.1.2, *Business Rules and Advices*, [p110][p110]). An *advice* permits a state of
  affairs or says it is possible, and is never a rule ([p111][p111]). A *business policy* is
  an element of governance that isn't directly enforceable ("could an observer decide on the
  spot?") (16.1.3, *Elements of Governance*, [p112][p112]). Rules and advices are *derived
  from* policies ([p111][p111]).
- **Six guidance types** (A.6.3, [p301][p301]): behavioral business rule, definitional
  business rule, advice of permission, advice of possibility, advice of optionality, advice
  of contingency. A house guidance type outside SBVR is allowed: 23.7.6 shows `Guidance Type:
  exemplary rule` ([p229][p229]).
- **Statement forms**, named by how a sentence reads, not its logic (16.2, *Element of
  Guidance Statements*, [p112][p112], [p113][p113]):

  | Kind | Forms | Clause, page |
  |---|---|---|
  | Definitional rule | necessity, impossibility, restricted possibility | 17.2.1, [p123][p123], [p124][p124] |
  | Definitional advice | possibility, non-necessity, contingency | 17.2.2, [p125][p125], [p126][p126] |
  | Behavioural rule | obligation, prohibition, restricted permission | 18.2.1, [p133][p133], [p134][p134] |
  | Behavioural advice | permission, non-obligation, optionality | 18.2.2, [p135][p135], [p136][p136] |

- **Keywords that mark them** (Annex H, H.2.1, [H p5][h5]; H.2.2, [H p6][h6]): behavioural
  rules use *must* (or *should*), *must not*, *may … only*; behavioural advices *may*, *need
  not*; definitional rules *always*, *never*, *can … only*; definitional advices *sometimes*,
  *not always*, *can*. "Only" may be followed by *if* or by a preposition: "may be given only
  by a branch manager" ([H p5][h5]).
- **How a document marks each one:** the keyword in the statement, and the Guidance Type
  caption. Under a Necessity or Possibility caption the keyword is left out (A.4.7,
  [p297][p297]).
- **Enforcement level** is a position on a scale of how severely a behavioural rule is kept
  in force (18.1.3, *Business Rule Enforcement*, [p131][p131]). The six levels (strict,
  deferred, pre-authorized, post-justified, override, guideline) are an *example* scale
  from BMM. Annex G treats the scale as the organisation's own vocabulary, a segmentation
  "defined (or adopted) by the organization that owns the rules" (G.8.6, [G p86][g86]).
  RuleSpeak allows *should* for *must* only when the rule has no enforcement level or one
  that fits "should" ([H p6][h6]).
- **Advice worth writing.** Every behavioural rule implies an advice of permission; don't write
  it down (18.1.4, *Behavioral Advices*, [p131][p131], [p132][p132]). An advice of
  optionality is for pre-empting a rule people wrongly assume exists ([p132][p132]).
- **RuleSpeak's usage rules** ([H p6][h6], [H p7][h7]): *may* means permitted, never
  "might"; an advice carries no rule keyword; a statement should not begin with a condition;
  avoid double negatives ("must not … if not active" becomes "may … only if active").
- **Definitional or behavioural, for records.** Rules about a business's knowledge artefacts
  (a booking, an order, a registration) are structural: break one and there is simply no
  booking. Rules about conduct in the world are operative (H.3.2, [H p9][h9], [H p10][h10]).
  A process record or a task registry row is such an artefact.

### 5. Traceability and sources

- **Source** exists at three levels: for a concept (A.4.3, [p295][p295]), for a rule set,
  "such as a legal statute" (A.5.4, [p300][p300]), and for one element of guidance (A.6.5,
  [p301][p301]). A Dictionary Basis supports a word but isn't adopted (A.4.4,
  [p296][p296]).
- **Adoption** cites a reference in a fixed shape: source, clause, quoted designation (20.1,
  [p150][p150]). An adopting authority adopts guidance "citing reference" (20.2,
  [p151][p151]). *Reference points to information source* (19.4, [p146][p146]).
- **Upward trace:** *business rule is derived from business policy* (16.1.2, [p111][p111]).
  A rule's Source can name the policy or decision it refines.
- **"Enforced by" is not SBVR.** The spec has no caption or verb concept for what enforces a
  rule, and no hit for "enforced by". Enforcement Level is severity, not mechanism
  ([p131][p131]). A rule "takes no action": responding to a violation is another rule or
  outside SBVR (18.1.2, [p130][p130]). Annex K puts such information elsewhere on purpose:
  SBVR is "about the meaning and representation … and only that", and a Business Rules
  Management standard handles "all other information … needed to effectively manage and
  use them" (K.1.4.1, [K p10][k10]). Processes give rules their context; rules support and
  constrain processes ([K p11][k11]). So "Enforced by" is a house caption, of the kind G.4
  and G.7 allow.

### 6. One definition per concept, synonyms, and inconsistent use

- **One concept, one entry, one definition.** Each entry is for a single concept (A.4,
  [p291][p291]). The preferred designation heads it and carries the definition (A.4.11,
  [p298][p298]); every other designation's entry says See and has no definition (A.4.13,
  [p299][p299]). The XMI mapping marks any entry without See as the preferred designation
  (23.7.2, [p224][p224]).
- **Synonym** is a designation that can be substituted for the primary one; **Synonymous
  Form** is another wording of a verb concept, placeholders in any order (A.4.11, A.4.12,
  [p298][p298], [p299][p299]).
- **Preferred and prohibited designations** (12.2.3, *Designation Preferences*, [p75][p75]):
  the owning speech community picks the preferred one and may prohibit others. A
  prohibition is of an expression *for a meaning*: the same expression may be preferred for
  another meaning. No preferred designation is prohibited.
- **A definition is the concept.** "Where there is a definition, a concept is just what the
  definition says, no more and no less." Test it by substituting the definition for the term
  in a rule; if the meaning changes, the definition is wrong (17.3, [p127][p127]). Rigorous
  definitions make definitional rules redundant ([p127][p127]). RuleSpeak keeps the
  "essence" in definitions and changeable "boundaries" in rules (H.3, [H p7][h7]).
- **An adopted concept** keeps one meaning: later definitions, in any language, must mean
  the same as the first one adopted (20.1, [p150][p150]).
- **Inconsistent use.** SBVR has no "Mismatches" construct. What it offers: a subject field
  for a homonym (A.4.14), a prohibited designation for a word not to use for this meaning
  (12.2.3), and a speech community representation set for another community's words for the
  same meanings (19.2.2, [p142][p142]). Annex K says synonyms and homonyms across
  communities "need to be recognized" ([K p11][k11]). A term the code spells one way and the
  diagram another is two speech communities, the code's language being a computer language
  ([p52][p52]).

### 7. Publishing as a document

- **Statements, not diagrams, are primary.** Diagrams help see how concepts relate but are
  "impractical as a primary means" of defining vocabularies (A.1, *General*,
  [p283][p283]).
- **Four styles** (A.2, *Expressions in SBVR Structured English*, [p283][p283],
  [p284][p284]): *term*, lower case unless it contains a proper noun, defined singular,
  plurals implicit; *Name*, capitalised as the thing is, numbers in formal statements too;
  *verb*, singular active in entries, passives implicit, a unary verb concept giving a noun
  form ("late shipment"); *keyword*, quantifiers, modal words and quotation marks. Single
  quotes mention a designation or concept; double quotes quote a statement ([p284][p284]).
  The PDF's span colours, read with PyMuPDF on [p288][p288] and [p294][p294], confirm term
  teal, Name bold teal, verb blue italic, keyword orange.
- **Characters.** Any UTF-8 character, smart quotes included (A.1, [p283][p283]; 1.4,
  *Terminological Dictionaries and Rulebooks*, [p16][p16]).
- **Entry blocks, not tables.** The spec and Annex G print every entry as a captioned block;
  neither uses a table for entries. Annex G's layout is an "output view" a tool would
  generate (G.4.2, [G p4][g4]), and it deliberately varies its style, which a real company
  would not (G.2, [G p3][g3]). Annex G shades its commentary boxes (G.4.1, [G p4][g4]).
- **Markdown equivalents** (ours, not SBVR's):

  | SBVR style | Markdown |
  |---|---|
  | term, at its entry | `**term**` as a row's first cell or a `###` heading |
  | term, in use | plain text, linked at first use in a file |
  | Name | Capitalised as the thing is; code font only for a literal the code spells |
  | verb | `*verb*` in a verb concept wording; plain in a rule |
  | keyword | plain |
  | caption | a table column, or `**Caption:**` in a captioned list |
  | mention of a term | 'single quotes' |

## A Markdown shape

### The vocabulary file

```markdown
# <Area> vocabulary

| | |
|---|---|
| Description | the words of <area>: what they mean, once each |
| Speech community | everyone who writes or reviews <area> |
| Included vocabulary | [the shared vocabulary](../vocabulary.md), then [GitHub's](link), in that order |
| Language | English |

## <Subject group, one per diagram page>

| Term | Definition | Synonyms | In code | Drawn |
|---|---|---|---|---|
| **issue** | GitHub issue in a repository | | `issue` | 1 · Spec, "Issue" |

### position

- **Definition:** `working` or `awaiting response` or `stopped` or …
- **Necessity:** Each issue has at most one position.
- **Reference Scheme:** the issue that has the position
- **Note:** the label of an issue is only a copy of its position.

## Verb concepts

| Verb concept | Definition | Synonymous form |
|---|---|---|
| issue *is at* position | the process of the issue has the position now | position *is of* issue |

## Other designations

| Designation | See | Used by | Status |
|---|---|---|---|
| PR | pull request | everyone | allowed |
| state | position | the diagram's UML pages | prohibited for this meaning |
```

The short table is for concepts a one-line definition settles; a concept that needs a
Necessity, a Note or an Example gets a `###` entry with captions instead, under the same group.

### The rulebook file

```markdown
# <Area> rules

| | |
|---|---|
| Description | what must, must not and may be the case in <area> |
| Vocabulary | [<area> vocabulary](vocabulary.md) |
| Source | the policy or decision these refine, linked |
| Enforcement levels | [the shared scheme](../rules.md#enforcement-levels) |

## Rule set: <topic>

**RULE-12.** *Inbox Rule.* The decider must take the events of its inbox one at a time.\
Behavioural · strict. Enforced by: [`process.js`](link), `parallelMessages: 1`.

**RULE-42.** *One Task per Dispatch.* Each dispatch always starts exactly one turn.\
Definitional. Implemented by: [`process-decide.js`](link).

## Advices

**RULE-80.** *Schema Optional.* A task need not have an output schema.\
Advice of contingency.
```

A rule that needs more than the line below its statement takes a captioned list:
`- **Synonymous statement:**`, `- **Source:**`, `- **Note:**`, `- **Example:**`.

### Captions worth keeping in a software project

- **Vocabulary:** Definition, Synonym and See (as a column and an "Other designations"
  table), Source (for GitHub, protocol and standard terms), General Concept (for named things
  such as a product), Necessity (only when the definition doesn't already say it), Reference
  Scheme (for anything with an ID: an issue by repository and number), Subject Field (only for
  a real homonym), Note. Skip Dictionary Basis, Concept Type, Namespace URI (the file path is
  the URI) and Language.
- **Rulebook:** Name with the ID, Guidance Type, Enforcement Level from a house scheme, Source
  (the plan or decision a rule comes from), Note, and Synonymous Statement only when a
  second wording really helps. Description adds little where the people writing the rules also
  write the code.
- **House captions** (Annex G precedent): Enforced by, Drawn, In code, *(proposed)*.

## The example, judged

### What it does well, by SBVR

- One concept per row, with genus-first definitions and no final period (A.4.2,
  [p293][p293]).
- Verb concepts get their own table, and their definitions refer to the placeholders with
  `the` (A.4.2.3, [p295][p295]).
- Every rule has a name (A.6.2, [p301][p301]) and a guidance type, and rules sit in headed
  rule sets as in Annex G (G.7, [G p65][g65]).
- The rulebook's opening paragraph does A.5's job: it names the vocabulary its statements use
  (A.5.3, [p300][p300]).
- Every noun in a rule links to its vocabulary group, which is the traceability Annex G's
  *Referenced vocabulary* caption is for ([G p66][g66]).
- Restricted permissions are worded the RuleSpeak way, including "only by" ([H p5][h5]):
  RULE-1, RULE-2, RULE-5 and RULE-65, for example.
- Vocabulary before rules, grouped by subject, no narrative (6.1, [p24][p24]; G.1,
  [G p3][g3]).
- Proposed concepts are in scope: a body of shared meanings includes possible worlds the
  owners are considering (19.1.1, [p137][p137]).

### What it misses

- **No vocabulary introduction.** No speech community, no included vocabulary. GitHub's
  concepts (issue, pull request, label, workflow) are redefined locally instead of adopted with
  a Source (20.1, [p149][p149]).
- **Rule statements without their keyword.** Of 63 behavioural rules, 31 have no *must*,
  *must not* or *may … only* (RULE-3, 7, 11 to 14, 17, 24, 26 to 28, 33, 34, 37 to 39, 44, 47,
  48, 53 to 56, 58 to 60, 67, 68, 70 to 72). Indicative sentences read as facts or process
  steps. Six behavioural rules use *never*, which RuleSpeak reserves for definitional rules
  (RULE-3, 14, 26, 48, 68, 72; [H p6][h6]).
- **Definitions repeated as rules.** RULE-43 restates the definition of 'turn id'. RULE-64
  restates 'epic' ("delivered in one epic PR"). RULE-42 overlaps 'turn' and 'task'. RULE-35
  restates the verb concept *settings file selects agent*. RULE-23 is about what 'position'
  means. Each belongs in its entry, as the definition or a Necessity (A.4.7,
  [p297][p297]; 17.3, [p127][p127]).
- **No advices.** "There is no role" is an advice against a rule people assume (18.1.4,
  [p132][p132]). "A task need not have an output schema" would be an advice of contingency, worth
  writing only if agents assume every task has one; otherwise "at most one" already implies it
  (17.1.3, [p122][p122]). Neither is written as an advice.
- **No enforcement level,** and no scheme to take one from (G.8.6, [G p86][g86]).
- **Notes inside "Enforced by".** RULE-1, 15, 23, 55, 57 and 67 put a known violation or a
  plan there. That is a Note (A.6.7, [p302][p302]), or the requirements table's job.
- **Homonyms in one namespace.** 'lane' is a term (an n8n workflow) and a synonym of 'agent
  name'; `turn` is a synonym of 'turn id' and the term 'turn'; `output` is a synonym of
  'output schema' and the term 'output'; `agent` is a synonym of 'agent label' and the term
  'agent'. A namespace tells designations apart by signifier (19.5.1, [p147][p147]).
- **Two verb concepts in one row:** "sender *adds* agent label, sender *removes* agent label"
  has one definition for two concepts (A.4, [p291][p291]).
- **Events and positions are untyped lists.** Each event is a category of 'event', and
  positions are a closed set; both are segmentations (14.2.1, [p93][p93]), and 'position'
  could take an extensional definition (A.4.2.1, [p294][p294]).
- **Process steps written as rules.** RULE-13, RULE-27 and RULE-47 describe an order of work,
  which is BPMN's.
- **The folder index promises files that aren't there yet:** `process.md`, `states.md`,
  `system.md` and `requirements.md`.

### What it invents

| Invention | Verdict | Reason |
|---|---|---|
| `RULE-n` IDs beside a name | Keep | SBVR's own names are "Rule 25" style ([p230][p230]); the ID is the stable one. Cite by ID; the italic name may change |
| "Enforced by" | Keep, as a named house caption | Out of SBVR's scope by design ([K p10][k10]); Annex G sets the precedent ([G p66][g66]). For a definitional rule, which can't be broken, say "Implemented by" |
| "Enforced by" beside the requirements table's "satisfied by" | Keep one | One place per fact. Let `requirements.md` link to each rule's caption |
| "Drawn" column | Keep | Traces a concept to its diagram page, as SBVR gives one figure per sub-vocabulary ([p24][p24]) |
| *(proposed)* mark | Keep | Status is management data ([K p10][k10]), and proposed meanings are in scope ([p137][p137]) |
| Code identifiers as Synonyms (`rev`, `Process instances`, `AGENT_FLOW_LANE`) | Drop; move to an "In code" column | A synonym must work in place of the term in a statement (A.4.11, [p298][p298]); these are the code's speech community ([p52][p52], [p142][p142]) and they cause the homonyms above |
| Code font for positions, events and tasks | Keep | They are literals the code spells. Declare each group's general concept and scheme |
| "A2A state" column | Keep, with a Source | A mapping to an outside vocabulary; cite A2A the way A.4.3 cites ISO ([p295][p295]) |
| "Mismatches" section | Keep for words only | Word clashes become other-community designations or prohibited designations ([p75][p75]). Behaviour clashes (who may remove `agent`, spec approval, changes requested) go to the rule's Note or the requirements table |
| "There is no role" paragraph | Keep, as an entry | A prohibited designation 'role' with See, or an advice of optionality |
| Document rules RULE-70 to RULE-72 | Drop from this area | They govern every spec folder. Put them once in a shared docs rulebook that each area's rulebook includes; the README repeats them now |

## The skill, judged

Additions and corrections for `plugins/modeling/skills/sbvr/`:

1. `references/structured-english.md`: add the A.3 vocabulary introduction (name,
   Description, Source, Speech Community, Language, Included Vocabulary, Note;
   [p290][p290], [p291][p291]), and the form SBVR uses in practice, `General Concept:
   vocabulary` with `Namespace URI:` ([p31][p31]). It is missing entirely.
2. `references/structured-english.md`: add Namespace URI to the entry template (A.4.15,
   [p299][p299]); add the alternative captions "Definitional Rule:" and "Possibility Advice:",
   and say these captions drop the modal words (A.4.7, [p297][p297]); add "one entry, one
   concept" (A.4, [p291][p291]).
3. `references/structured-english.md`: fix pages. The guidance entry captions are on p301,
   not p300 (A.6 starts at the foot of [p300][p300]); See is on [p299][p299], not p298. The
   rule set captions run Description, Vocabulary, Note, Source ([p300][p300]).
4. `references/structured-english.md`: say a rule's Name joins the formal vocabulary and
   must be unique beside the terms (A.6.2, [p301][p301]; [p230][p230]), with the spec's name
   styles: "Rule 25", "Area of Usage Rule" ([p130][p130]).
5. `references/structured-english.md`: note that A.6 lists four kinds of statement but Guidance
   Type has six, and that a house guidance type is allowed ([p229][p229]).
6. `references/structured-english.md`: add the precedent for house captions, Annex G's
   *Modality qualifies*, *Supporting verb concepts* and *Referenced vocabulary* (G.7,
   [G p65][g65]), and G.4's style guide ([G p4][g4]). Add the Markdown style mapping and the
   table-or-entry choice from this file.
7. `references/structured-english.md`: give the starter file a vocabulary introduction, and
   show a shared vocabulary included by two area files, with precedence written as a
   Necessity (G.6.3, [G p14][g14]).
8. `references/rules.md`: add the four missing advice statement forms, non-necessity and
   contingency (17.2.2, [p126][p126]), non-obligation and optionality (18.2.2, [p136][p136]),
   to the statement forms table.
9. `references/rules.md`: say the enforcement scale is the organisation's own vocabulary, a
   segmentation it defines or adopts (G.8.6, [G p86][g86]), and add RuleSpeak's *should* rule
   ([H p6][h6]).
10. `references/rules.md`: add RuleSpeak's usage rules: no leading condition, no double
    negative, *may* means permitted, no rule keyword in an advice, and the "only [preposition]"
    form ([H p5][h5] to [H p7][h7]).
11. `references/rules.md`: add H.3.2's test for records and other knowledge artefacts: rules
    about them are definitional ([H p9][h9], [H p10][h10]). It settles many software cases.
12. `references/rules.md`: add *business rule is derived from business policy* ([p111][p111])
    as what a rule's Source points to, and the two advice notes: don't write the advice every
    rule implies; write an advice of optionality to stop a rule people assume ([p132][p132]).
13. `references/rules.md`: add 17.3's substitution test for a definition and RuleSpeak's
    "essence in definitions, boundaries in rules" ([p127][p127]; [H p7][h7]).
14. `references/with-bpmn.md`: fix "A.6.2, p300" to p301. Add Annex K's line that SBVR covers
    meaning only and that management data such as who enforces a rule lies outside it
    ([K p10][k10]), so a "governed by" link is house metadata.
15. `references/spec-map.md`: Annex I is superseded by Annex C (6.1.1, [p24][p24]). Add page
    anchors into the annex documents: G.6.2 to G.6.3 (vocabularies, inclusion, precedence),
    G.7 (rulebook), G.8.6 (enforcement scheme), H.2 (keywords and usage rules), K.1.4.1. Say
    that `scripts/spec.py` fetches only the main PDF; the annexes download with the same
    browser User-Agent.
16. `references/glossary.md`: add *vocabulary incorporates vocabulary* ([p141][p141]),
    *speech community representation set* ([p142][p142]), *owned* and *adopted definition*
    ([p149][p149]), *SBVR rulebook* ([p145][p145]) and *vocabulary namespace*
    ([p147][p147]). The "rule set" row should cite its normative entry, 19.1.3 ([p139][p139],
    synonym *ruleset*), not only Annex A. The "Glossary" misuse row can cite 19.2.1: a
    vocabulary has no definitions at all ([p140][p140]).
17. `SKILL.md`, *Common mistakes*: add "a code identifier listed as a synonym" (another speech
    community's designation, [p142][p142]) and "a behavioural rule with no *must*, *must not*
    or *may … only*" ([H p6][h6]).

The skill's existing claims checked out: the four styles and their colours, the six enforcement
levels, the light-world assumption, and the known issue on §18.2.2.

## Not verified

- Underlining in the term font: PyMuPDF's span flags don't record it, so only the colours were
  checked.
- Annexes C, E and F, BMM, and RuleSpeak's own sources ([Ross2003], [Ross2005]) were not read.
- Whether every PDF viewer honours `#page=` on the `cgi-bin/doc?…pdf` annex links.

[p16]: https://www.omg.org/spec/SBVR/1.5/PDF#page=16
[p24]: https://www.omg.org/spec/SBVR/1.5/PDF#page=24
[p31]: https://www.omg.org/spec/SBVR/1.5/PDF#page=31
[p32]: https://www.omg.org/spec/SBVR/1.5/PDF#page=32
[p52]: https://www.omg.org/spec/SBVR/1.5/PDF#page=52
[p75]: https://www.omg.org/spec/SBVR/1.5/PDF#page=75
[p93]: https://www.omg.org/spec/SBVR/1.5/PDF#page=93
[p110]: https://www.omg.org/spec/SBVR/1.5/PDF#page=110
[p111]: https://www.omg.org/spec/SBVR/1.5/PDF#page=111
[p112]: https://www.omg.org/spec/SBVR/1.5/PDF#page=112
[p113]: https://www.omg.org/spec/SBVR/1.5/PDF#page=113
[p122]: https://www.omg.org/spec/SBVR/1.5/PDF#page=122
[p123]: https://www.omg.org/spec/SBVR/1.5/PDF#page=123
[p124]: https://www.omg.org/spec/SBVR/1.5/PDF#page=124
[p125]: https://www.omg.org/spec/SBVR/1.5/PDF#page=125
[p126]: https://www.omg.org/spec/SBVR/1.5/PDF#page=126
[p127]: https://www.omg.org/spec/SBVR/1.5/PDF#page=127
[p130]: https://www.omg.org/spec/SBVR/1.5/PDF#page=130
[p131]: https://www.omg.org/spec/SBVR/1.5/PDF#page=131
[p132]: https://www.omg.org/spec/SBVR/1.5/PDF#page=132
[p133]: https://www.omg.org/spec/SBVR/1.5/PDF#page=133
[p134]: https://www.omg.org/spec/SBVR/1.5/PDF#page=134
[p135]: https://www.omg.org/spec/SBVR/1.5/PDF#page=135
[p136]: https://www.omg.org/spec/SBVR/1.5/PDF#page=136
[p137]: https://www.omg.org/spec/SBVR/1.5/PDF#page=137
[p138]: https://www.omg.org/spec/SBVR/1.5/PDF#page=138
[p139]: https://www.omg.org/spec/SBVR/1.5/PDF#page=139
[p140]: https://www.omg.org/spec/SBVR/1.5/PDF#page=140
[p141]: https://www.omg.org/spec/SBVR/1.5/PDF#page=141
[p142]: https://www.omg.org/spec/SBVR/1.5/PDF#page=142
[p143]: https://www.omg.org/spec/SBVR/1.5/PDF#page=143
[p144]: https://www.omg.org/spec/SBVR/1.5/PDF#page=144
[p145]: https://www.omg.org/spec/SBVR/1.5/PDF#page=145
[p146]: https://www.omg.org/spec/SBVR/1.5/PDF#page=146
[p147]: https://www.omg.org/spec/SBVR/1.5/PDF#page=147
[p149]: https://www.omg.org/spec/SBVR/1.5/PDF#page=149
[p150]: https://www.omg.org/spec/SBVR/1.5/PDF#page=150
[p151]: https://www.omg.org/spec/SBVR/1.5/PDF#page=151
[p224]: https://www.omg.org/spec/SBVR/1.5/PDF#page=224
[p229]: https://www.omg.org/spec/SBVR/1.5/PDF#page=229
[p230]: https://www.omg.org/spec/SBVR/1.5/PDF#page=230
[p283]: https://www.omg.org/spec/SBVR/1.5/PDF#page=283
[p284]: https://www.omg.org/spec/SBVR/1.5/PDF#page=284
[p288]: https://www.omg.org/spec/SBVR/1.5/PDF#page=288
[p290]: https://www.omg.org/spec/SBVR/1.5/PDF#page=290
[p291]: https://www.omg.org/spec/SBVR/1.5/PDF#page=291
[p292]: https://www.omg.org/spec/SBVR/1.5/PDF#page=292
[p293]: https://www.omg.org/spec/SBVR/1.5/PDF#page=293
[p294]: https://www.omg.org/spec/SBVR/1.5/PDF#page=294
[p295]: https://www.omg.org/spec/SBVR/1.5/PDF#page=295
[p296]: https://www.omg.org/spec/SBVR/1.5/PDF#page=296
[p297]: https://www.omg.org/spec/SBVR/1.5/PDF#page=297
[p298]: https://www.omg.org/spec/SBVR/1.5/PDF#page=298
[p299]: https://www.omg.org/spec/SBVR/1.5/PDF#page=299
[p300]: https://www.omg.org/spec/SBVR/1.5/PDF#page=300
[p301]: https://www.omg.org/spec/SBVR/1.5/PDF#page=301
[p302]: https://www.omg.org/spec/SBVR/1.5/PDF#page=302
[g3]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=3
[g4]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=4
[g13]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=13
[g14]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=14
[g15]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=15
[g16]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=16
[g65]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=65
[g66]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=66
[g77]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=77
[g86]: https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=86
[h5]: https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=5
[h6]: https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=6
[h7]: https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=7
[h9]: https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=9
[h10]: https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=10
[k10]: https://www.omg.org/cgi-bin/doc?formal/19-10-10.pdf#page=10
[k11]: https://www.omg.org/cgi-bin/doc?formal/19-10-10.pdf#page=11
