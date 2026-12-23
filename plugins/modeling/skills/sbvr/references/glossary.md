# SBVR glossary

SBVR defines its own vocabulary in Clauses 7–21, in the same entry format it asks you
to use. Clause 22 indexes it ([PDF page 195](https://www.omg.org/spec/SBVR/1.5/PDF#page=195)).
Each definition here paraphrases the spec's. Page numbers are PDF pages, so
`https://www.omg.org/spec/SBVR/1.5/PDF#page=<p>` opens the entry.

## Meaning and words

| Term | Means | Not to be confused with | p |
|---|---|---|---|
| meaning | What a word, sign or statement means. SBVR keeps meanings, expressions and things apart (the semiotic triangle) | expression | 34 |
| expression | Something that communicates, taken apart from how it is read | meaning | 34 |
| concept | A unit of knowledge made by a unique combination of characteristics | its designation (the word for it) | 38 |
| noun concept | The meaning of a noun or noun phrase | — | 59 |
| general concept | A noun concept that classifies things by their common properties: "rental", "issue" | individual noun concept | 59 |
| individual noun concept | A concept that corresponds to only one thing: "EU-Rent", "Switzerland". Synonym: individual concept | general concept | 61 |
| verb concept | A concept that is the meaning of a verb phrase involving one or more roles: "dispatch performs task". It specializes *state of affairs* | a process step. A verb concept states what can be the case, not what to do | 62 |
| characteristic | A verb concept with exactly one role: "issue is awaiting response", "rental is open" | an attribute in a data model | 55 |
| verb concept role | The part a thing plays in a verb concept: *task* in "dispatch performs task" | a person's job role. SBVR's "role" is technical | 63 |
| situational role | A general concept for things in some situation: "renter", "approver" | verb concept role | 99 |
| concept type | A concept whose instances are concepts, used to classify concepts ("role", "characteristic") | category | 64 |
| category | The more specific concept in a generalization: "sub-issue" is a category of "issue" | concept type | 57 |
| categorization scheme | A way of sorting a general concept's instances into categories: "Kind of Wait" | — | 93 |
| segmentation | A categorization scheme whose categories are complete and disjoint: every instance is in exactly one | a scheme that leaves gaps or overlaps | 93 |
| partitive verb concept | Part-of: a part is in the composition of a whole | — | 91 |
| reference scheme | The chosen way to tell instances apart ("issue is identified by its number") | a database key, though it plays that part | 65 |

## Designations

| Term | Means | Not to be confused with | p |
|---|---|---|---|
| designation | The representation of a concept by a sign that denotes it | the concept | 72 |
| term | A verbal designation of a general concept, in a subject field. Lower case, singular | name | 73 |
| name | A verbal designation of an individual noun concept, capitalised as the thing is | term | 74 |
| signifier | The word or pattern itself, apart from what it designates. One signifier can serve several designations | designation | 73 |
| verb concept wording | How a verb concept is written: placeholders and verb, e.g. "dispatch performs task" | the verb alone | 78 |
| placeholder | A slot in a verb concept wording, marking where a role filler goes | — | 77 |
| synonym | Another designation for the same concept. The preferred one heads the entry, and the others get "See:" (Annex A.4.11) | a related but different concept | 298 |
| synonymous form | Another wording of the same verb concept, e.g. the passive "task is performed by dispatch" (Annex A.4.12) | — | 298 |
| preferred designation | The designation a speech community chooses for a concept among its alternatives | the only allowed one. Others stay synonyms | 75 |
| prohibited designation | A designation a speech community forbids for a meaning. The same signifier may be preferred for another meaning | — | 75 |
| subject field | A field of specific knowledge. It qualifies an ambiguous signifier: `token (authentication)` | namespace | 72 |
| namespace | A set of designations and wordings told apart by their signifiers | subject field | 146 |
| vocabulary namespace | A namespace derived from a vocabulary. A separate one can hold designations that differ only by subject field | — | 147 |
| definition | A statement of a concept's characteristics that tells it apart from related concepts | a description or note | 85 |

## Propositions and states

| Term | Means | Not to be confused with | p |
|---|---|---|---|
| state of affairs | An event, activity, situation or circumstance. Can be actual or not | actuality | 36 |
| actuality | A state of affairs that is actual | — | 37 |
| proposition | The meaning of a declarative sentence, the same in every paraphrase or translation | statement | 38 |
| fact | A proposition taken as true | data | 40 |
| statement | A representation of a proposition by a declarative sentence (or several) | proposition | 82 |
| objectification | Treating a state of affairs as a thing, so a rule can say when it happens ("a car must be assigned … before the pick-up date") | — | 176 |
| fact type | In Clause 24's logic, the set of all possible facts of one kind. Elsewhere SBVR 1.5 says *verb concept*, and much older writing says *fact type* for it | — | 260 |

## Guidance

| Term | Means | Not to be confused with | p |
|---|---|---|---|
| element of guidance | Anything that guides, defines or constrains part of an enterprise: a rule, an advice or a policy | — | 40 |
| rule | A proposition that obligates or necessitates a state of affairs | a process step, a system's logic | 41 |
| business rule | A rule that is practicable and under business jurisdiction: the business can change it | laws and regulations, which the business can't change, though it adopts rules to comply | 110 |
| practicable | Detailed and precise enough that someone who knows it can apply it consistently, with no "you", "here" or "now" in it | — | 111 |
| definitional rule | A rule that necessitates a state of affairs: true by definition. Synonym: *structural rule* | behavioural rule | 121 |
| behavioral business rule | A business rule that obligates a state of affairs and can be violated. Synonym: *operative business rule* | definitional rule | 129 |
| advice | Guidance that permits a state of affairs or acknowledges it as possible: an "un-rule" | rule | 111 |
| advice of permission / of optionality | Behavioural advice: allowed / allowed but not required | — | 131–132 |
| advice of possibility / of contingency | Definitional advice: can be so / can be but needn't be | — | 122 |
| business policy | Guidance that steers but isn't directly enforceable. It is refined into rules | business rule | 112 |
| element of governance | Guidance that directly controls or regulates the enterprise and its people | — | 112 |
| enforcement level | How severely a behavioural rule is enforced: strict, deferred, pre-authorized, post-justified, override, guideline (an example scale from BMM) | — | 131 |
| authority | An organization with standing to create or adopt guidance | — | 53 |

## Collections and communities

| Term | Means | Not to be confused with | p |
|---|---|---|---|
| semantic community | People who share an understanding of the things they deal with | speech community | 52 |
| speech community | A subcommunity that shares a vocabulary and language. Several can name one body of concepts differently (English and French, say) | semantic community | 52 |
| body of shared meanings | The concepts and guidance a semantic community shares | a document | 137 |
| body of shared concepts / of shared guidance | Its concepts / its guidance | — | 138–139 |
| terminological dictionary | A collection with at least one designation or definition for each of a set of concepts | rulebook | 143 |
| rulebook | A collection with at least one statement per element of guidance, plus the terminology they need | terminological dictionary | 144 |
| SBVR rulebook | A rulebook whose terminological dictionary has an entry for every designation its statements use that isn't implicitly understood. Synonym: *complete rulebook* | a rulebook that leaves terms to descriptive text | 145 |
| rule set | A set of one or more elements of guidance within a body of shared guidance. Synonym: *ruleset*. Annex A introduces one by a name, a description and the vocabulary used (p300) | rulebook (the published collection) | 139 |
| vocabulary | A set of designations and verb concept wordings, mostly from one language, for the concepts of a body of shared meanings. It has no definitions | terminological dictionary | 140 |
| vocabulary incorporates vocabulary | The first vocabulary includes every designation and wording of the second. Annex A's Included Vocabulary caption; with several, the order of inclusion decides which definition wins | — | 141 |
| speech community representation set | The representations a speech community chooses to express, in its language, all the meanings it shares. Another community's words for the same meanings make up that community's own set | synonyms | 142 |
| owned definition / adopted definition | A definition a speech community creates and maintains / one it takes from an outside source by citing it | — | 149 |

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| "Rule" for a goal or principle | business policy | Can't be checked directly (§16.1.3) |
| "Business rule" for a law | regulation the business complies with | Not under the business's jurisdiction (§16.1.2) |
| "Constraint", "validation" | definitional or behavioural rule, depending on whether it can be broken | The distinction drives how it is enforced |
| "Role", meaning a job | situational role, or just the term ("approver") | "Role" alone is SBVR's verb concept role |
| "Glossary" | terminological dictionary | A glossary rarely has necessities, synonyms or subject fields, and an SBVR *vocabulary* has no definitions at all (§19.2.1, p140) |
| "Alias" | synonym, with the preferred designation as the entry | — |
