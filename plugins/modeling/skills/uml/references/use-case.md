# Use case diagram

Shows what a subject (a system, component or class) offers to the Actors around it,
without saying how it works inside. Reach for it to scope requirements. Annex A
names the frame `use case`, short form `uc`
([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 18.1.3 | Use Cases: Semantics | [681](https://www.omg.org/spec/UML/2.5.1/PDF#page=681) |
| 18.1.3.2 | Extends | [682](https://www.omg.org/spec/UML/2.5.1/PDF#page=682) |
| 18.1.3.3 | Includes | [683](https://www.omg.org/spec/UML/2.5.1/PDF#page=683) |
| 18.1.4 | Notation | [683](https://www.omg.org/spec/UML/2.5.1/PDF#page=683) |
| 18.1.5 | Examples | [685](https://www.omg.org/spec/UML/2.5.1/PDF#page=685) |
| 18.2 | Classifier Descriptions (Actor, Extend, ExtensionPoint, Include, UseCase) | [689](https://www.omg.org/spec/UML/2.5.1/PDF#page=689) |
| 9.2.4.2 | Generalization notation (UseCase and Actor are Classifiers) | [144](https://www.omg.org/spec/UML/2.5.1/PDF#page=144) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| UseCase | Ellipse, name inside or below. Or a Classifier rectangle with a small ellipse icon top right | A unit of behaviour the subject performs that gives an observable result of value to an Actor or stakeholder | [18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=683), [18.2.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=691) |
| Actor | Stick figure with the name nearby. Or a rectangle with `«actor»`, or any icon for the kind of Actor | A role played by a person, hardware or another system that interacts with the subject | [18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684), [18.2.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=689) |
| Subject | Rectangle with its name top left, use cases drawn inside. No compartments. A keyword such as `«Subsystem»` above the name | The classifier the use cases apply to (often called the system boundary) | [18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=683) |
| ExtensionPoint | A line `name [: explanation]` in an `extension points` compartment of the use case | A named place in the use case's behaviour where an Extend can insert behaviour | [18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684), [18.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=690) |
| Extend condition | A note attached to the «extend» arrow: `condition: {…}` and `extension point: …` | When the extension happens and where | [18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Association | Solid line between Actor and UseCase, optional multiplicities | The Actor takes part in the use case. Must be binary | [18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682), [18.2.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=689) |
| Include | Dashed open arrow labelled `«include»`, **from the base use case to the included one** | The base always runs all of the included behaviour at one point, then resumes | [18.1.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=683) |
| Extend | Dashed open arrow labelled `«extend»`, **from the extending use case to the extended one** | The extension may add behaviour to the extended case at its extension points | [18.1.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=682) |
| Generalization | Solid line, hollow triangle at the general end | Applies to UseCase and Actor because both are Classifiers | [9.2.4.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=144) |

## How it behaves

**Include vs extend.** The arrows point opposite ways for a reason: the arrow goes
from the element that depends on the other.

| | Include | Extend |
|---|---|---|
| Arrow from | The base (including) use case | The extension |
| Arrow to | The reused (included) use case | The base (extended) use case |
| Who knows about whom | The base needs the addition to be complete | The base is complete and meaningful without the extension |
| Runs | Always, at one location | Only if the condition is true (or absent) when the **first** extension point is reached |
| Typical use | Common steps shared by several use cases | Optional or exceptional additions |
| § | [18.1.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=683) | [18.1.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=682) |

- An Extend with several extension points inserts its fragments in order: the first
  fragment at the first listed point, and so on. It is still one behaviour
  execution ([18.2.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=689)).
- A use case is complete when the subject expects no more input and the use case can
  start again, or when the subject is in an error state
  ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682)).
- The diagram does not hold the steps. They live in an Interaction, Activity,
  StateMachine, pre- and postconditions or plain text owned by the use case
  ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682)).
- A multiplicity above 1 at the Actor end means several Actor instances take part.
  How they take part (together or one after the other) is left open
  ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682)).

## Rules that trip people up

- No association between two use cases of the same subject: each one is a complete
  usage on its own ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682), constraint `no_association_to_use_case` on [PDF page 692](https://www.omg.org/spec/UML/2.5.1/PDF#page=692)).
- An Actor associates only with UseCases, Components and Classes, and only through
  binary associations ([18.2.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=689)).
- Actors, UseCases and ExtensionPoints must have names
  ([18.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=689)).
- A use case cannot include itself, directly or through others
  ([18.2.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=692)).
- The extension points an Extend names must belong to the extended use case
  ([18.2.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=690)).
- The subject rectangle does not mean the subject owns the use cases. Use cases are
  often owned by a package; ownership by a classifier is drawn as an `owned use
  cases` compartment ([18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684), Figures 18.9–18.11 on [PDF pages 687–688](https://www.omg.org/spec/UML/2.5.1/PDF#page=687)).
- An Actor is a role, not a person or a device. One person can play several Actors
  and one Actor can be played by many ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682)).
- There is no sequencing between use cases on this diagram. Arrows between ellipses
  are only include, extend or generalization.

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| System boundary | Subject | The boundary rectangle is the subject classifier ([18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=683)) |
| User | Actor | An Actor is a role, and may be a system or hardware ([18.1.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=682)) |
| «uses» | «include» | The spec defines only «include» and «extend» keywords for these arrows ([18.1.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=684)) |
| Sub-use case | Included use case, or extension | Say which relationship. They differ in direction and in whether they always run |
| Use case (for a feature or a screen) | Use case only for a complete, valued interaction | The result must be observable and of value to an Actor ([18.2.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=691)) |

## Tools

| Tool | Page |
|---|---|
| draw.io | [drawio › diagram-types › uml-use-case](skill://drawio/diagram-types/references/uml-use-case.md): shapes, styles and layout in draw.io |

## Neighbours

- Steps of one use case: [activity.md](activity.md) for flow, [sequence.md](sequence.md)
  for messages between the Actor and the subject, [state-machine.md](state-machine.md)
  for a use case with states (Figure 18.12).
- A business process across organisations, with hand-offs between parties: the
  sibling `bpmn` skill fits better than a use case diagram.

## Known issues in the spec

- §18.1.3.3 says the included use case runs "at a single location in the included
  UseCase". It means the **including** use case, as the next clause and §18.2.4
  say ([PDF page 683](https://www.omg.org/spec/UML/2.5.1/PDF#page=683), [PDF page 690](https://www.omg.org/spec/UML/2.5.1/PDF#page=690)).
- Figure 18.2 is captioned "Class diagram" though it shows Actors and UseCases in a
  subject. Annex A allows mixing; the caption is not a rule
  ([PDF page 685](https://www.omg.org/spec/UML/2.5.1/PDF#page=685), [PDF page 727](https://www.omg.org/spec/UML/2.5.1/PDF#page=727)).
