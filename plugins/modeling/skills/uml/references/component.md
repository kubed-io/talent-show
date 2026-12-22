# Component diagram

Shows components, the interfaces they provide and require, and how they are wired together
or realized inside. Reach for it to describe replaceable parts of a system and their
contracts, from the outside (black box) or the inside (white box). Annex A gives the frame
kind `component`, short form `cmp` ([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 10.4 | Interfaces (ball and socket) | [212](https://www.omg.org/spec/UML/2.5.1/PDF#page=212) |
| 11.2 | Structured Classifiers (parts, connectors) | [225](https://www.omg.org/spec/UML/2.5.1/PDF#page=225) |
| 11.3 | Encapsulated Classifiers (ports) | [231](https://www.omg.org/spec/UML/2.5.1/PDF#page=231) |
| 11.6 | Components | [250](https://www.omg.org/spec/UML/2.5.1/PDF#page=250) |
| 11.6.3 | Semantics | [251](https://www.omg.org/spec/UML/2.5.1/PDF#page=251) |
| 11.6.4 | Notation | [252](https://www.omg.org/spec/UML/2.5.1/PDF#page=252) |
| 11.8.6 | Component [Class] | [266](https://www.omg.org/spec/UML/2.5.1/PDF#page=266) |
| 22.3 | Standard Stereotypes (`«Subsystem»`, `«Specification»`, `«Realization»`, `«Service»`) | [721](https://www.omg.org/spec/UML/2.5.1/PDF#page=721) |
| Annex A | Diagrams | [725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Component | Rectangle with `«component»`, or with the component icon (a box with two small rectangles on its left side) in the upper right. With the icon, the keyword may be hidden | A modular, replaceable unit that encapsulates its contents behind interfaces | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252) |
| Provided interface | Ball (lollipop) on a line from the component | The component realizes that interface | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252), [10.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=214) |
| Required interface | Socket (half circle) on a line from the component | The component uses that interface | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252), [10.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=214) |
| Interface in full | `«interface»` rectangle tied by a realization or `«use»` arrow | Same as ball or socket, with the operations visible | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252) |
| Port | Small square on the component's border, optional `name : Type` | A named interaction point grouping provided and required interfaces | [11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Compartments | `provided interfaces`, `required interfaces`, `realizations`, `artifacts`, `packaged elements` (all optional) | Lists instead of drawings | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252), [253](https://www.omg.org/spec/UML/2.5.1/PDF#page=253) |
| Part | Box inside the internal structure compartment, often typed by another component | A component used inside a larger one | [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=227) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| ComponentRealization | Dashed line, hollow triangle at the component, from each realizing classifier | Those classifiers implement the component | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=253) |
| Assembly connector | Solid line between parts or ports; or ball fitted into socket for simple ports | Requests travel between the connected parts at run time | [11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228), [11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252) |
| Delegation connector | Solid line from a port on the boundary to an inner part or its port | Requests arriving at the port are passed to that part | [11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=233) |
| Wiring dependency | Dashed arrow from a socket to a matching ball, or between simple ports | The required interface is met by that provided interface, with policies left to a profile | [11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252) |
| Dependency | Dashed arrow, open head | Some unspecified dependency between components; no arrow means none | [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=253) |
| Manifestation | Dashed arrow, `«manifest»`, from an artifact to the component | The artifact is the physical form of the component | [19.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=699) |

## Rules that trip people up

- A Component is a Class (Component specializes Class), so it can have attributes, operations, ports and internal structure ([11.8.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=266), [11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=252)).
- `isIndirectlyInstantiated` defaults to true: no run-time object for the component itself, only for its realizing classifiers or parts ([11.8.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=266)).
- Ball-and-socket may join only simple ports (one interface each). Complex ports, and parts without ports, need ordinary connector lines ([11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228)).
- A port is not an interface. A port is a property whose type determines its provided and required interfaces ([11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=232)).
- A delegating port faces both ways: inside, what it provides acts as required, and the reverse ([11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=233)).
- Every feature a connector end requires must be matched by a compatible feature provided at the other end ([11.2.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=226)).
- With several connectors on one side of a port, the spec does not say whether a request goes down all of them or one ([11.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=233)).
- Dependencies between components give an overview of the internal view; they do not prescribe it ([11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252)).
- The component realizes an interface directly, through its realizing classifiers, or by inheritance. A ball does not say which ([11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=251)).
- An inherited interface on a ball is marked with `^`. The older `/` is allowed but discouraged ([10.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=214)).
- A component acts like a package for the elements that define it; those should be owned or explicitly imported ([11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Component (for a JAR, DLL or container image) | Artifact that manifests a Component | The file is an Artifact; the Component is the logical unit ([19.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=699)) |
| Service, microservice | Component, optionally `«Service»` | `«Service»` is the standard stereotype for a stateless functional component ([Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724)) |
| Subsystem | Component with `«Subsystem»` | UML 2.5 has no Subsystem metaclass; it is a standard stereotype of Component ([Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724)) |
| Lollipop on a port = the port | Port with a provided interface | The ball is the interface; the square is the port ([11.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=233)) |
| Plug / socket connection | Assembly connector | Ball-in-socket is only a notation for it ([11.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=228)) |
| Implements (component to class) | ComponentRealization, arrow from the class to the component | The realizing classifier is the client ([11.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=253)) |

## Known issues in the spec

- The attribute is `isIndirectlyInstantiated`, default true ([11.6.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=251), [11.8.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=266)). The semantics text calls it `isDirectlyInstantiated` but keeps the meaning of `isIndirectlyInstantiated` ([11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252)). Use the abstract syntax name.
- Figure 11.46 marks an inherited interface `/OrderableItem` ([255](https://www.omg.org/spec/UML/2.5.1/PDF#page=255)), the notation 10.4.4 calls discouraged in favour of `^` ([214](https://www.omg.org/spec/UML/2.5.1/PDF#page=214)).

## Tools

| Tool | Page |
|---|---|
| draw.io | [drawio › diagram-types › uml-component](skill://drawio/diagram-types/references/uml-component.md): shapes, styles and layout in draw.io |

## Neighbours

- [composite-structure.md](composite-structure.md): parts, ports and connectors in detail.
- [class.md](class.md): interfaces, realization and usage.
- [deployment.md](deployment.md): artifacts that manifest components, and where they run.
- [package.md](package.md): grouping components.
