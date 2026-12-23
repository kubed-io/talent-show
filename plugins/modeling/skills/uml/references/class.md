# Class diagram

Shows classifiers (classes, interfaces, data types, enumerations), their attributes and
operations, and the associations, generalizations and dependencies between them. Reach
for it to fix the vocabulary and structure of a domain or a design. Annex A gives the frame
kind `class`, with no short form ([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).
Annex A files it under clause 11, but most of its notation is defined in clauses 7, 9 and 10.

## In the spec

| § | Title | Page |
|---|---|---|
| 7.2.3.2 | Comments, and their notation (7.2.4) | [64](https://www.omg.org/spec/UML/2.5.1/PDF#page=64) |
| 7.3 | Templates | [64](https://www.omg.org/spec/UML/2.5.1/PDF#page=64) |
| 7.5 | Types and Multiplicity | [74](https://www.omg.org/spec/UML/2.5.1/PDF#page=74) |
| 7.6 | Constraints | [77](https://www.omg.org/spec/UML/2.5.1/PDF#page=77) |
| 7.7 | Dependencies | [79](https://www.omg.org/spec/UML/2.5.1/PDF#page=79) |
| 9.2 | Classifiers (Generalization, Substitution) | [141](https://www.omg.org/spec/UML/2.5.1/PDF#page=141) |
| 9.4 | Features | [149](https://www.omg.org/spec/UML/2.5.1/PDF#page=149) |
| 9.5 | Properties | [153](https://www.omg.org/spec/UML/2.5.1/PDF#page=153) |
| 9.6 | Operations | [158](https://www.omg.org/spec/UML/2.5.1/PDF#page=158) |
| 9.7 | Generalization Sets | [161](https://www.omg.org/spec/UML/2.5.1/PDF#page=161) |
| 10.2 | DataTypes (PrimitiveType, Enumeration) | [209](https://www.omg.org/spec/UML/2.5.1/PDF#page=209) |
| 10.4 | Interfaces | [212](https://www.omg.org/spec/UML/2.5.1/PDF#page=212) |
| 11.4 | Classes | [236](https://www.omg.org/spec/UML/2.5.1/PDF#page=236) |
| 11.5 | Associations | [241](https://www.omg.org/spec/UML/2.5.1/PDF#page=241) |
| Annex A | Diagrams | [725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Class | Rectangle, name bold and centred; compartments for attributes, operations, receptions. No keyword | A classifier whose instances are objects | [9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=143), [11.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=237) |
| Abstract class | Name in italics, or `{abstract}` after or below it | Has no direct instances | [9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=143) |
| Active class | Class box with an extra vertical bar on each side | Each instance runs its own behavior from creation | [11.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=237) |
| Interface | Rectangle with `«interface»`; or a ball (provided) or socket (required) on a line | A contract of public features. Never instantiated | [10.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=214) |
| DataType, PrimitiveType | Rectangle with `«dataType»` or `«primitive»` | Instances are told apart only by their value | [10.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=209), [10.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=210) |
| Enumeration | Rectangle with `«enumeration»`, literals one per line in a `literals` compartment | A data type with a fixed set of named values | [10.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=210) |
| Attribute | `[vis] [/]name[: Type][[mult]][= default][{mods}]` | A Property owned by the classifier. `/` = derived | [9.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=155) |
| Operation | `[vis] name(params)[: Return[[mult]]][{props}]` | A BehavioralFeature invoked on instances | [9.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=159) |
| Visibility | `+` public, `-` private, `#` protected, `~` package | Who may access the member | [9.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=155) |
| Static feature | Underlined | Belongs to the classifier, not each instance | [9.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=152) |
| Inherited member | `^` before the member | Shown on the subclass, defined in a superclass | [9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=144) |
| Template | Dashed rectangle on the upper-right corner listing the parameters | A parameterized classifier | [7.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=68) |
| Comment | Note: a rectangle with a folded corner, joined by dashed lines to the elements it annotates | Text for the reader. Adds no semantics ([7.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=64), [7.8.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=83)) | [7.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=64) |
| Constraint | `{[name:] boolean-expression}` beside the element, in a note, or on a dashed line between two elements (an arrowhead orders them) | An assertion every valid realisation must satisfy. Written in OCL, a programming language or natural language; a name lets others cite it ([7.6.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=77), [7.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=78)) | [7.6.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=78), [79](https://www.omg.org/spec/UML/2.5.1/PDF#page=79) |
| AssociationClass | Class box joined to the association line by a dashed line | One element that is both an Association and a Class | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244) |
| Qualifier | Small rectangle at an association end, holding attributes | Partitions the linked instances by key | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=245) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Association (binary) | Solid line. Optional name; a filled triangle by the name gives the reading direction | Links can exist between instances of the end types | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=243) |
| Association (n-ary) | Large hollow diamond with a line to each end type | A link has one value per end | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=243) |
| Navigable / non-navigable end | Open arrowhead / small `x` at the end | Instances at that end can / need not be reached efficiently | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244) |
| End owned by a class | Small filled dot where the line meets the opposite class | That class owns the end as an attribute | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244) |
| Shared aggregation | Hollow diamond at the whole's end | Whole/part with no fixed meaning | [11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244) |
| Composition | Filled diamond at the whole's end | The whole is responsible for the part's existence | [9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=154) |
| Generalization | Solid line, hollow triangle at the general classifier. Lines may share one arrowhead | The specific classifier inherits the general one's features | [9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=144) |
| GeneralizationSet | Shared name on the lines, or a dashed line across them; `{complete, disjoint}` etc. | Groups specializations along one dimension | [9.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=162) |
| Dependency | Dashed line, open arrowhead at the supplier | The client is incomplete without the supplier | [7.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=81) |
| Usage | Dependency with `«use»` | The client needs the supplier to work | [7.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=81) |
| Realization / InterfaceRealization | Dashed line, hollow triangle at the specification; or a ball on the class | The client implements the supplier | [7.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=81), [10.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=214) |
| Abstraction | Dependency, often with `«Trace»`, `«Refine»` or `«Derive»` | The same concept at different levels or viewpoints. Its mapping may be formal or informal. [profile.md](profile.md#traceability-stereotypes) says what each stereotype means | [7.7.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=80), [7.8.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=82) |
| Substitution | Dependency with `«substitute»` | Substitutable at run time without inheritance | [9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=144) |
| Template binding | Dashed arrow to the template with `«bind»` and the substitutions | The bound element is the template with actuals filled in | [7.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=68) |

## Rules that trip people up

- An attribute with no multiplicity has multiplicity 1 ([9.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=155)). An association end with no multiplicity shown says nothing about the model ([11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244)).
- The defaults are `isOrdered=false`, `isUnique=true`: a set. Write `{ordered}`, `{nonunique}` or `{seq}` for the others ([7.5.3.2, Table 7.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=76)).
- Composition: a part is in at most one composite at a time, and deleting the composite deletes its parts. A part may be removed first and so survive ([9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=154)).
- Shared aggregation (hollow diamond) has no fixed meaning: it "varies by application area and modeler" ([9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=154)). Do not rely on it to say anything.
- Only a binary association may carry a diamond, and only on one end ([11.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=242)).
- Navigability, end ownership and aggregation are three separate things. The old habit of reading an arrow as "owned by the class" is deprecated. Class-owned ends are always navigable ([11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=244)).
- Navigable means efficient access, not the only access. A non-navigable end may still be reachable ([11.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=242)).
- If a diagram hides all arrows, nothing can be read about navigation. If it shows only one-way arrows, a plain line probably means two-way ([11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=245)).
- The reading-direction triangle is documentation only. It is not navigability ([11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=243)).
- A hidden compartment is not an empty one ([9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=143)).
- A provided interface is an InterfaceRealization; a required one is a Usage dependency ([10.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=213)).
- An attribute on an interface does not oblige the realizing class to hold that attribute, only to appear to ([10.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=213)).
- An AssociationClass has one name. It cannot be the general end of a Generalization to an Association or Class ([11.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=243)).
- A GeneralizationSet without a constraint is `{incomplete, overlapping}` ([9.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=163)).
- A Dependency has no run-time meaning; it relates model elements, not their instances ([7.7.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=80)).
- An attribute and an association end are the same thing, a Property. Either notation may show it ([9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=153), [9.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=156)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Inheritance arrow | Generalization | The spec's relationship; inheritance is its effect ([9.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=144)) |
| Implements (arrow) | InterfaceRealization, or Realization | Dashed line with a hollow triangle, not a Generalization ([10.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=214)) |
| Aggregation (for the filled diamond) | Composition (composite aggregation) | Hollow is shared aggregation, filled is composite. They differ in meaning ([9.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=154)) |
| Cardinality | Multiplicity | Cardinality is how many values a collection has; multiplicity is the allowed range ([7.5.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=75)) |
| Role name | Association end name | The end is a Property; its name is the property name ([11.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=243)) |
| Method (in a class box) | Operation | An Operation is declared; a method is the Behavior that implements it ([13.2.3.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=331)) |
| Enum | Enumeration | Keyword `«enumeration»` ([10.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=210)) |
| Uses (any dashed arrow) | Dependency, or Usage when it is `«use»` | Usage is one kind of Dependency, among Abstraction, Realization and others ([7.7.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=80)) |

## Tools

| Tool | Page |
|---|---|
| draw.io | the [diagram-types](drawio:diagram-types) skill's `references/uml-class.md`: shapes, styles and layout in draw.io |

## Neighbours

- [object.md](object.md): instances and links of these classes at one moment.
- [composite-structure.md](composite-structure.md): parts, ports and connectors inside one class.
- [package.md](package.md): grouping classes and importing between packages.
- [component.md](component.md): interfaces wired between replaceable units.
- [profile.md](profile.md): stereotypes and keywords shown in class boxes.
