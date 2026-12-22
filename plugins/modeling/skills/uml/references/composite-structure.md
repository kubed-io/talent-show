# Composite structure diagram

Shows the inside of one structured classifier: the parts and roles it contains, the ports on
its boundary and the connectors between them, plus collaborations and their uses. Reach for
it when links hold only inside one context (the wheels of this car), which an association
cannot say. Annex A gives no frame kind of its own; the heading names the classifier whose
structure is shown, for example `class` or `component`
([PDF page 725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725),
[726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)). In diagram interchange it has
exactly one model element: that classifier or an instance of it
([B.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=735)).

## In the spec

| § | Title | Page |
|---|---|---|
| 11.2 | Structured Classifiers | [225](https://www.omg.org/spec/UML/2.5.1/PDF#page=225) |
| 11.2.3 | Semantics (parts, roles, connectors, multiplicities) | [226](https://www.omg.org/spec/UML/2.5.1/PDF#page=226) |
| 11.2.4 | Notation | [227](https://www.omg.org/spec/UML/2.5.1/PDF#page=227) |
| 11.3 | Encapsulated Classifiers (ports) | [231](https://www.omg.org/spec/UML/2.5.1/PDF#page=231) |
| 11.3.4 | Notation | [233](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| 11.4.5 | Classes, Examples (Car and Wheel) | [238](https://www.omg.org/spec/UML/2.5.1/PDF#page=238) |
| 11.7 | Collaborations | [257](https://www.omg.org/spec/UML/2.5.1/PDF#page=257) |
| 11.7.4 | Notation | [259](https://www.omg.org/spec/UML/2.5.1/PDF#page=259) |
| Annex A | Diagrams | [725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Internal structure compartment | Compartment below attributes and operations, or the whole frame | Holds the roles and connectors | [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227) |
| Part | Solid-outline box, `name : Type`, multiplicity in the top-right corner or as `[n]` | A composite property: owned and destroyed with the whole | [11.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=226), [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227) |
| Role (non-composite) | Dashed-outline box | A property the whole references but does not own | [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227) |
| Port | Small square on the boundary (or inside it), `name : Type`, `[mult]` after the name | An interaction point of an encapsulated classifier | [11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Conjugated port | Type written `~Type` | Provided and required interfaces of the type are swapped | [11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Behavior port | Port joined by a line to a small state symbol inside the classifier | Requests go to the classifier's own behavior, not to a part | [11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Port interfaces | Ball (provided) or socket (required) on the port; several names may share one ball | What may be called through the port, either way | [11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233), [234](https://www.omg.org/spec/UML/2.5.1/PDF#page=234) |
| Collaboration | Dashed ellipse with the name; roles and connectors inside it. Or a rectangle with `«collaboration»` | A pattern of cooperating roles. Not instantiated directly | [11.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=259) |
| CollaborationUse | Dashed ellipse `use : Collaboration` in the internal structure, dashed lines to the parts that play each role, labelled with the role | Applies the pattern in this context | [11.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=259) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Connector | Solid line between roles or ports, `[name] : Association` optional; end adornments as for associations | Links between the instances playing those roles in one whole | [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228) |
| Assembly connector | Connector between parts; ball-in-socket allowed only for simple ports | Requests travel between parts | [11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=227), [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228) |
| Delegation connector | Connector from a boundary port to an inner part or port | Requests arriving at the port are forwarded inside | [11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Role binding | Dashed line from a CollaborationUse to a part, labelled with the role | That part plays that role | [11.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=259) |
| Occurrence | Dashed arrow `«occurrence»` from the classifier to the collaboration | Alternative to the ellipse for a CollaborationUse | [11.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=259) |

## Rules that trip people up

- A connector is not an association. An association allows links between any instances of its types; a connector only between instances playing these roles in the same whole ([11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226), [11.2.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=229)).
- Only composite properties are parts. A dashed box is a role the whole does not own, even though both are called part boxes ([11.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=226), [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227)).
- A connector end without multiplicity takes the role's multiplicity; on a port of a part, the port's multiplicity times the part's ([11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228)).
- Multiplicities do not always fix the topology. Star and array patterns are the cases the spec shows ([11.2.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227), [230](https://www.omg.org/spec/UML/2.5.1/PDF#page=230)).
- A port is a property, and its type gives its interfaces. Typed by an interface, it provides that interface ([11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=232)).
- Connector ends must match: each required feature needs a compatible provided feature at the other end ([11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226)).
- Ball-and-socket may not join complex ports or parts without ports ([11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228)).
- Each unnamed port on a diagram is a different port ([11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=234)).
- A behavior port with no behavior defined loses every request it receives ([11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=233)).
- Links from connectors die with the whole, and when an instance leaves a role ([11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226), [11.2.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227)).
- A Collaboration has no notation when its roles are not properties ([11.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=259)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Part (for any inner box) | Part if composite, role otherwise | Spec reserves "part" for compositions ([11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227)) |
| Link or association (inside the box) | Connector | It may be typed by an association, but it is a separate element ([11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226)) |
| Interface (for the square) | Port | The square is the port; its interfaces hang off it as ball or socket ([11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233)) |
| Design pattern box | Collaboration, and CollaborationUse where it is applied | A dashed ellipse, not a class ([11.7.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=258)) |

## Neighbours

- [class.md](class.md): the classifier and its associations, seen from outside.
- [component.md](component.md): components wired through ports and interfaces.
- [object.md](object.md): an instance with nested instances playing its roles.
- [deployment.md](deployment.md): nodes may also nest parts, which must be nodes.
