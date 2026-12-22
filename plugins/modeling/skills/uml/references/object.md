# Object diagram

Shows instance specifications, their slot values and the links between them: a snapshot or
an example configuration of the system. Reach for it to check a class diagram against a
concrete case. Annex A files it under clause 9 Classification and gives it no frame kind of
its own ([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726),
[727](https://www.omg.org/spec/UML/2.5.1/PDF#page=727)). The heading names the element
that owns the contents, for example a `package` ([Annex A](https://www.omg.org/spec/UML/2.5.1/PDF#page=725)).

## In the spec

| § | Title | Page |
|---|---|---|
| 9.8 | Instances | [168](https://www.omg.org/spec/UML/2.5.1/PDF#page=168) |
| 9.8.3 | Semantics (InstanceSpecification, Slot, InstanceValue) | [169](https://www.omg.org/spec/UML/2.5.1/PDF#page=169) |
| 9.8.4 | Notation | [170](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| 9.9.9 | InstanceSpecification [Class] | [182](https://www.omg.org/spec/UML/2.5.1/PDF#page=182) |
| 9.9.20 | Slot [Class] | [197](https://www.omg.org/spec/UML/2.5.1/PDF#page=197) |
| 11.4.5 | Classes, Examples (an instance with internal structure) | [239](https://www.omg.org/spec/UML/2.5.1/PDF#page=239) |
| B.3.2 | Structure Diagrams (UMLObjectDiagram) | [735](https://www.omg.org/spec/UML/2.5.1/PDF#page=735) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| InstanceSpecification (object) | Rectangle like its classifier's, with `name : Class` underlined | A full or partial description of an instance | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Several classifiers | `name : A, B` underlined | The instance conforms to every one of them | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Anonymous instance | `: Class` underlined; an underlined `:` alone if the classifier is unnamed too | An instance with no name in the model, or none shown | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Slot | `attribute = value` in a compartment; type may be shown | A value for one structural feature | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Specification value | `name : Type = value`, or the value below the name | How to compute the instance (e.g. a literal) | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Instance with roles | Nested rectangles named `name / role : Class` | Instances playing parts of a structured classifier | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170), [11.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=239) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Link | Solid line between instances, like an association. Underlined name optional; end names may be shown | An InstanceSpecification whose classifier is an Association | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Navigation on a link | Open arrowhead | Must agree with the association's ends | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Slot value shown as a line | Solid line from the owner to the value's instance, attribute name at the target end | Same model as `attr = name` in the slot compartment. Not a link | [9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170) |
| Dependency to a constructor | Usage from a `«Create»` operation to an instance | The instance is the default the constructor returns | [11.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=237) |

## Rules that trip people up

- An InstanceSpecification is a model element, not the instance. Several real instances may match it, or none ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- A missing slot does not mean the instance lacks the value. It means the value is not of interest ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- A slot may only name a feature of the instance's classifiers, inherited ones included, and not a redefined one. Its values must fit the feature's type and multiplicity ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- The classifier may be abstract. The real instance may belong to a subclass that the diagram does not show ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- Changes over time are drawn as several snapshots, one InstanceSpecification per snapshot ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- Classifiers of different kinds on one instance (a Class and an Association, say) leave the meaning undefined ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)).
- A link arrow that contradicts the association's navigability is wrong ([9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170)).
- A slot-value line and a link can look the same when only the target end is adorned. Check the model ([9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170)).
- A link counts against the association's multiplicities. With a non-unique end, the same pair of instances may be linked more than once ([11.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=241)).
- Missing names on the diagram do not prove the model has none ([9.8.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=170)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Object (as a model element) | InstanceSpecification | UML 2.5 has no Object metaclass. An InstanceSpecification describes an object ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)) |
| Link (as its own element) | InstanceSpecification classified by an Association | There is no Link metaclass ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)) |
| Attribute value | Slot | The Slot holds the values for one feature ([9.8.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=169)) |
| Instance diagram | Object diagram | Annex A's name ([727](https://www.omg.org/spec/UML/2.5.1/PDF#page=727)). The spec also says "instance diagram" in profile examples ([12.3.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=308)) |

## Neighbours

- [class.md](class.md): the classifiers and associations these instances conform to.
- [composite-structure.md](composite-structure.md): roles and connectors that nested instances play.
- [deployment.md](deployment.md): node and artifact instances use the same underlined `name : Type`.
