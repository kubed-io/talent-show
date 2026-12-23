# Business rules in SBVR

Clause 16 ([p109](https://www.omg.org/spec/SBVR/1.5/PDF#page=109)) covers guidance
in general. Clause 17 ([p121](https://www.omg.org/spec/SBVR/1.5/PDF#page=121)) covers
definitional guidance, and Clause 18 ([p129](https://www.omg.org/spec/SBVR/1.5/PDF#page=129))
behavioural guidance. Page numbers below are PDF pages.

## Rule, advice or policy (§16.1)

| Kind | Does | Test | p |
|---|---|---|---|
| Rule | Removes a degree of freedom | Could someone be told "you can't" or "that isn't a…" because of it? | 109 |
| Advice | Confirms a degree of freedom exists. An "un-rule" | Does it only say something is allowed or possible, with no *only*? | 111 |
| Business policy | Guides, but isn't directly enforceable | Could an observer decide on the spot whether it was kept? If not, it's a policy | 112 |

A **business rule** is also practicable and under business jurisdiction: the business
can change or drop it. Laws and regulations aren't business rules. The business
adopts rules to comply with them (p110). *Practicable* means someone who knows the
rule can apply it consistently, and it has no "you", "me", "here" or "now" (p111).

A rule *is derived from* a business policy (16.1.2, *Business Rules and Advices*,
[p111](https://www.omg.org/spec/SBVR/1.5/PDF#page=111)). That is what a rule's Source caption
points to: the policy, plan or decision the rule refines.

Two notes on advices (18.1.4, *Behavioral Advices*,
[p131](https://www.omg.org/spec/SBVR/1.5/PDF#page=131),
[p132](https://www.omg.org/spec/SBVR/1.5/PDF#page=132)):

- Every behavioural rule implies an advice of permission. Don't write that advice down.
- Write an advice of optionality when people wrongly assume a rule exists, to stop them acting on
  it: "It is permitted but not obligatory that…".

## Definitional or behavioural

| | Definitional (structural) | Behavioural (operative) |
|---|---|---|
| Modality | Necessity: what must be so by definition | Obligation: what people or systems ought to do |
| Can it be violated? | No. A case that breaks it is miscategorised | Yes. A violation is a state of affairs a business can respond to |
| Typical use | Cardinalities, what counts as an X, computations | What people and systems must or must not do |
| Advice counterpart | Advice of possibility; of contingency ("possible but not necessary") | Advice of permission; of optionality ("permitted but not obligatory") |
| Statement forms | necessity, impossibility, restricted possibility | obligation, prohibition, restricted permission |
| § | 17, [p121](https://www.omg.org/spec/SBVR/1.5/PDF#page=121) | 18, [p129](https://www.omg.org/spec/SBVR/1.5/PDF#page=129) |

How to decide:

1. Is it something the business could decide differently tomorrow, that someone
   could fail to do? Then it's **behavioural**: "must", "must not", "may … only if".
2. Is it what a word *means*, a count that can't be otherwise, or how something is
   computed? Then it's **definitional**: "always", "never", "can … only if". Often it
   belongs in the concept's definition or a Necessity caption instead of the rulebook.
3. Does it name a goal or direction nobody could check directly? Then it's a
   **policy**. Break it into rules.

Rules about a business's records and other knowledge artefacts (a booking, an order, a
registration) are definitional: break one and there simply is no booking. Rules about conduct in
the world are behavioural (Annex H, H.3.2,
[H p9](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=9),
[H p10](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=10)). In software this settles
many cases: a row in a table or a record of a process is such an artefact.

### A rule or part of a definition?

Where there is a definition, the concept is just what the definition says. To test one, put the
definition in place of the term in a rule: if the rule's meaning changes, the definition is wrong
(17.3, *Connections between Definitional Rules and Concepts*,
[p127](https://www.omg.org/spec/SBVR/1.5/PDF#page=127)). Rigorous definitions make many
definitional rules redundant (p127). RuleSpeak puts it as essence and boundaries: what a thing
*is* goes in its definition, and the limits the business may change go in rules (Annex H, H.3,
[H p7](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=7)). A rule that only restates a
definition belongs in the entry, as the definition or a Necessity.

## Statement forms (§17.2, §18.2)

The same rule can be worded several ways. "Statement" names in SBVR are about the
wording, not the logic (§16.2, [p112](https://www.omg.org/spec/SBVR/1.5/PDF#page=112)).

| Kind | Form | Long keyword | Short form | Example |
|---|---|---|---|---|
| Behavioural rule | Obligation | it is obligatory that | must | A rental must incur a location penalty if it is dropped off away from its return branch. |
| | Prohibition | it is prohibited that | must not | The duration of a rental must not be more than 90 rental days. |
| | Restricted permission | it is permitted that … only if | may … only if | A rental may be open only if an estimated charge is held on the renter's card. |
| Definitional rule | Necessity | it is necessary that | always | Each rental always has exactly one car group. |
| | Impossibility | it is impossible that | never | The same rental car is never owned by more than one branch. |
| | Restricted possibility | it is possible that … only if | can … only if | A rental can be open only if its car has been picked up. |
| Behavioural advice ([p135](https://www.omg.org/spec/SBVR/1.5/PDF#page=135), [p136](https://www.omg.org/spec/SBVR/1.5/PDF#page=136)) | Permission | it is permitted that | may | It is permitted that the drop-off branch of a rental is not its return branch. |
| | Non-obligation | it is not obligatory that | need not | The drop-off branch of a rental need not be its return branch. |
| | Optionality | it is permitted but not obligatory that | — | It is permitted but not obligatory that the renter shows photo identification at pick-up. |
| Definitional advice ([p125](https://www.omg.org/spec/SBVR/1.5/PDF#page=125), [p126](https://www.omg.org/spec/SBVR/1.5/PDF#page=126)) | Possibility | it is possible that | can | A bad experience can be reported after the car is returned. |
| | Non-necessity | it is not necessary that | not always | The report of a bad experience is not always made before the car is returned. |
| | Contingency | it is possible but not necessary that | — | It is possible but not necessary that a renter is younger than 21. |

Each advice can be worded either way round: a permission as a non-obligation, a possibility as a
non-necessity. Optionality and contingency are the special cases that say both: permitted but not
obligatory, possible but not necessary (18.2.2,
[p136](https://www.omg.org/spec/SBVR/1.5/PDF#page=136); 17.2.2,
[p126](https://www.omg.org/spec/SBVR/1.5/PDF#page=126)).

*Only* is what makes "may" and "can" rules. Without it, they are advices
([p134](https://www.omg.org/spec/SBVR/1.5/PDF#page=134),
[p124](https://www.omg.org/spec/SBVR/1.5/PDF#page=124)). "p may … only if q" means
the same as "p must not … if not q" (Annex A.2.1.3,
[p286](https://www.omg.org/spec/SBVR/1.5/PDF#page=286)).

## RuleSpeak's keywords and usage rules (Annex H, H.2)

RuleSpeak marks each kind with keywords: behavioural rules use *must* (or *should*), *must not*
and *may … only*; behavioural advices *may* and *need not*; definitional rules *always*, *never*
and *can … only*; definitional advices *sometimes*, *not always* and *can* (H.2.1, H.2.2,
[H p5](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=5),
[H p6](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=6)). So a behavioural rule with
none of *must*, *must not* or *may … only* reads as a fact or a process step, and *never* in a
behavioural rule makes it read as definitional. Its usage rules
([H p6](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=6),
[H p7](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=7)):

- *May* means permitted, never "might".
- An advice carries no rule keyword.
- Don't begin a statement with a condition.
- Avoid double negatives: "must not … if not active" becomes "may … only if active".
- *Only* can be followed by *if* or by a preposition: "A discount may be given only by a branch
  manager" ([H p5](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=5)).

## Principles (§16.3, [p114](https://www.omg.org/spec/SBVR/1.5/PDF#page=114))

| Principle | Says | So |
|---|---|---|
| Severability | Each piece of guidance can be stated on its own, but a body of guidance is read as if all of it holds at once | Order and grouping in the rulebook don't change meaning |
| Accommodation | Guidance that conflicts is taken to conflict. If no conflict is meant, word it so there isn't one | Exceptions must be explicit |
| Wholeness | Guidance means exactly what it says, so it must say everything it means | No "as above", no rule that needs another rule to be understood |

## Exceptions and authorizations (§16.4, [p115](https://www.omg.org/spec/SBVR/1.5/PDF#page=115))

SBVR assumes a **light world**: anything not prohibited is permitted, and anything not
declared impossible is possible. For a "dark area", where only what is explicitly
allowed is allowed (access to something sensitive, say), the spec gives three
approaches:

1. A rule that prohibits everything not authorized, plus advices of permission that
   are the authorizations ("A vehicle may use an ice road only if the use is
   authorized by a Vehicle Usage Advice").
2. The same, with a business concept that classifies the authorizations ("Payment
   Authorization").
3. Rules with conditions that exclude each other, so no exception is needed ("only an
   authorized payer may make a payment" + who is an authorized payer).

## Enforcement levels (§18.1.3, [p131](https://www.omg.org/spec/SBVR/1.5/PDF#page=131))

Only behavioural rules have one. The scale is the organisation's own vocabulary: a segmentation
it defines or adopts (Annex G, G.8.6,
[G p86](https://www.omg.org/cgi-bin/doc?formal/19-10-06.pdf#page=86)). SBVR's example scale,
from BMM:

| Level | Means |
|---|---|
| strict | No escape from the penalty |
| deferred | Strict, but enforcement may wait |
| pre-authorized | Exceptions allowed with prior approval |
| post-justified | Exceptions allowed, justified afterwards or sanctioned |
| override | Allowed with an explanation at the time |
| guideline | Suggested, not enforced |

RuleSpeak allows *should* in place of *must* only when the rule has no enforcement level, or one
that fits "should" ([H p6](https://www.omg.org/cgi-bin/doc?formal/19-10-07.pdf#page=6)).

A rule says what is required, not what to do about a violation. A response to a
violation (cancel the rental, notify someone) is another rule, or a step in a
process (§18.1.2, [p130](https://www.omg.org/spec/SBVR/1.5/PDF#page=130)).

## Known issues in the spec

- §18.2.2 ([p135](https://www.omg.org/spec/SBVR/1.5/PDF#page=135)) gives "need not be"
  as an example of a *permission statement*. The non-obligation entry on the next page
  uses the same sentence, which is the better fit: "need not" is the non-obligation
  form.
