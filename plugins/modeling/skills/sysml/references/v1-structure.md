# SysML 1.x structure

Blocks, value types, properties, ports, flows, constraint blocks and allocations in SysML
1.7. These are drawn on bdd, ibd and par diagrams. A block is a UML Class with the
`«block»` stereotype; a value type is a UML DataType with `«valueType»`
([8.3.1.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=69)).

## In the spec

| § | Title | Page |
|---|---|---|
| 8.1 | Blocks: Overview | [63](https://www.omg.org/spec/SysML/1.7/PDF#page=63) |
| 8.3.1 | Blocks: Diagram Extensions (bdd, ibd notation) | [69](https://www.omg.org/spec/SysML/1.7/PDF#page=69) |
| 8.3.2.2 | Binding Connector | [80](https://www.omg.org/spec/SysML/1.7/PDF#page=80) |
| 8.3.2.3 | Block | [81](https://www.omg.org/spec/SysML/1.7/PDF#page=81) |
| 8.3.2.13 | ValueType | [92](https://www.omg.org/spec/SysML/1.7/PDF#page=92) |
| 8.3.3 | Model Libraries (primitive value types, units, quantity kinds) | [94](https://www.omg.org/spec/SysML/1.7/PDF#page=94) |
| 9.1 | Ports and Flows: Overview | [107](https://www.omg.org/spec/SysML/1.7/PDF#page=107) |
| 9.3.2 | Ports and Flows: Stereotypes | [114](https://www.omg.org/spec/SysML/1.7/PDF#page=114) |
| 10 | Constraint Blocks | [143](https://www.omg.org/spec/SysML/1.7/PDF#page=143) |
| 15 | Allocations | [189](https://www.omg.org/spec/SysML/1.7/PDF#page=189) |
| Annex C | Deprecated Elements and Migration | [241](https://www.omg.org/spec/SysML/1.7/PDF#page=241) |

## Definitions

| Element | Drawn as / keyword | Means | § |
|---|---|---|---|
| Block | Box with `«block»`, or no keyword on a bdd. Compartments `parts`, `references`, `values`, `constraints`, `operations`, `ports`, … | A modular unit of structure. May own properties, operations, connectors and behaviour | [8.3.1.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=70), [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81) |
| Encapsulated block | `isEncapsulated = true` | A black box: a part typed by it connects only through its ports or its boundary | [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=82) |
| Value type | Box with `«valueType»` ([Table 8.1](https://www.omg.org/spec/SysML/1.7/PDF#page=64)) | Values with no identity, told apart only by value. May carry a `unit` and a `quantityKind` | [8.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=92) |
| Primitive value types | `Boolean`, `Complex`, `Integer`, `Number`, `Real`, `String` | The model library of basic value types | [8.3.3.1](https://www.omg.org/spec/SysML/1.7/PDF#page=94) |
| Unit, QuantityKind | Instance specifications classified by the library blocks `Unit` and `QuantityKind` | A quantity kind (length) may be stated in many units (m, ft). Same `definitionURI` = same unit or kind | [8.3.3.2](https://www.omg.org/spec/SysML/1.7/PDF#page=96) |
| Interface block | `«interfaceBlock»` ([Table 9.1](https://www.omg.org/spec/SysML/1.7/PDF#page=110)) | A block with no parts and no behaviours. Required as the type of a proxy port | [9.3.2.10](https://www.omg.org/spec/SysML/1.7/PDF#page=123) |
| Conjugated interface block | `~Name` | The same features with flow and provided/required directions reversed. Tools are expected to create it | [9.3.2.15](https://www.omg.org/spec/SysML/1.7/PDF#page=129) |
| Constraint block | Box with `«constraint»`, compartments `constraints` and `parameters` | A reusable equation or condition. Its properties are its parameters | [10.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=145), [10.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=146) |

## Properties

SysML sorts the properties of a block or value type by their type and aggregation
([8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81)).

| Kind | Typed by | Aggregation | On an ibd | § |
|---|---|---|---|---|
| Part property | Block | Composite (filled diamond on a bdd) | Solid box | [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81), [8.3.1.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=72) |
| Reference property | Block | Not composite (plain or hollow-diamond association) | Dashed box | Same |
| Value property | Value type | Always composite | Solid box. `name : Type (unit)`; a value as `10 m` | [8.3.1.1.12](https://www.omg.org/spec/SysML/1.7/PDF#page=72), [8.3.1.1.13](https://www.omg.org/spec/SysML/1.7/PDF#page=72) |
| Constraint property | Constraint block | Composite | Round-cornered box, or `«constraint»` | [10.3.1.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=145), [10.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=146) |
| Port | Block or interface block | n/a | Small square on the boundary | [9.3.1.6](https://www.omg.org/spec/SysML/1.7/PDF#page=113) |
| Flow property | Value type, block or signal | n/a | `in`, `out` or `inout` before the name, in a `flow properties` compartment | [9.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=113), [9.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=121) |

## Relationships and connectors

| Element | Drawn as | Means | § |
|---|---|---|---|
| Part association | Filled diamond at the whole. Default multiplicity `0..1` at the diamond | The part belongs to at most one whole at a time | [8.3.1.1.10](https://www.omg.org/spec/SysML/1.7/PDF#page=71), [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81) |
| Shared association | Hollow diamond. Default `0..1` at the diamond | No semantics defined, as in UML | [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=82) |
| Reference association | Plain line, or one arrowhead. Default `1` at the target of a one-way association | A reference property | [8.3.1.1.10](https://www.omg.org/spec/SysML/1.7/PDF#page=71) |
| Generalization | Hollow triangle | Specializing a block gives a block | [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=83) |
| Connector | Line between parts or ports on an ibd. Default multiplicity `1` at each end | A link between properties, and the path for item flow | [8.3.1.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=74), [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81) |
| Binding connector | Connector labelled `=` or `«equal»` | Both ends hold equal values (value types) or the same instance (blocks) | [8.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=80) |
| Association block | Association that is also a block, typing a connector | Gives a connection its own parts and properties | [8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81) |
| Item flow | Black arrowhead on a connector or association, pointing at the target; labelled with the conveyed type or `name : Type` | What does flow in this context | [9.3.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=113), [9.3.2.12](https://www.omg.org/spec/SysML/1.7/PDF#page=125) |
| Allocate | Dashed arrow `«allocate»` from the allocated element to the target; or `allocatedFrom` / `allocatedTo` compartments and callouts | An abstract mapping, often function to form or logical to physical | [15.3.1.2](https://www.omg.org/spec/SysML/1.7/PDF#page=190), [15.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=192) |
| Allocate activity partition | Partition labelled `«allocate»` | Actions in it are allocated to what the partition represents | [15.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=191) |

## Ports and flows

| Element | Drawn as / keyword | Means | § |
|---|---|---|---|
| Port | Square on the boundary; arrow inside if all flow properties go one way, `<>` if mixed | An interaction point whose type says what is available there | [9.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=107), [9.3.1.6](https://www.omg.org/spec/SysML/1.7/PDF#page=113) |
| Proxy port | `«proxy»`, or a `proxy ports` compartment | Exposes features of the owner or its internal parts. Not a separate element of the system. Typed by an interface block; nested ports are proxy too | [9.3.1.7](https://www.omg.org/spec/SysML/1.7/PDF#page=114), [9.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=127) |
| Full port | `«full»`, or a `full ports` compartment | A separate element on the boundary with its own features, parts and behaviour. Never behavioural | [9.3.1.3](https://www.omg.org/spec/SysML/1.7/PDF#page=113), [9.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=122) |
| Directed feature | `prov`, `reqd` or `provreqd` before an operation, reception or non-flow property | Provided by the block, required from others, or both | [9.3.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=112) |
| Flow property | `in` / `out` / `inout` name : Type | What can flow in or out of the owner | [9.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=121) |

Flow properties say what **can** flow; item flows say what **does** flow in one usage. A
tank can accept fluid; on one connector gasoline flows, on another water
([9.1.4](https://www.omg.org/spec/SysML/1.7/PDF#page=108)).

## Constraint blocks and parametrics

- A constraint block names an expression and its parameters. SysML does not fix the
  expression language; the reference to it can go in braces, such as `{{L1} x > y}`
  ([10.1](https://www.omg.org/spec/SysML/1.7/PDF#page=143),
  [10.3.1.1.1](https://www.omg.org/spec/SysML/1.7/PDF#page=145)).
- The equations are non-causal: no input or output variable is fixed. The solver decides
  ([10.1](https://www.omg.org/spec/SysML/1.7/PDF#page=143)).
- A constraint property is a usage of a constraint block inside a block. Binding
  connectors tie its parameters to value properties in that context
  ([10.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=146)).

## Rules that trip people up

- A part or reference is typed by a block; a value property by a value type. A value
  property is always composite ([8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81),
  constraint `6_valueproperties_composite` on [PDF page 83](https://www.omg.org/spec/SysML/1.7/PDF#page=83)).
- An association between blocks has exactly two ends. A connector has exactly two ends
  ([8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=82)).
- Composition cannot loop back to the block that contains it
  (`7_composition_acyclic`, [PDF page 83](https://www.omg.org/spec/SysML/1.7/PDF#page=83)).
- Defaults: `0..1` at a diamond end, `1` at the target of a one-way association, `1` at
  each connector end. Show any other value
  ([8.3.1.1.10](https://www.omg.org/spec/SysML/1.7/PDF#page=71),
  [8.3.1.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=74)).
- Flow happens only between matching flow properties: compatible direction, a target
  type equal to or more general than the source, and, if several match, the same name
  ([9.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=121)).
- A proxy port shares direction with what it stands for: its flow properties point the
  same way as the owner's or the internal part's
  ([9.3.2.8](https://www.omg.org/spec/SysML/1.7/PDF#page=121)).
- A proxy port connected to one internal part uses a binding connector, or something
  with the same meaning. A full port cannot be bound to its owner's other composite
  properties, except non-full ports ([9.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=127),
  [9.3.2.9](https://www.omg.org/spec/SysML/1.7/PDF#page=122)).
- Do not set `isConjugated` on a port typed by an interface block. Type it by the
  `~InterfaceBlock` instead ([9.3.2.10](https://www.omg.org/spec/SysML/1.7/PDF#page=123),
  [C.7](https://www.omg.org/spec/SysML/1.7/PDF#page=249)).
- Flow ports, flow specifications, `isConjugated` ports and ConnectorProperty are
  deprecated. Flow properties are not. A non-atomic flow port becomes a proxy port typed
  by an interface block that owns the flow properties
  ([9.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=108),
  [C.1](https://www.omg.org/spec/SysML/1.7/PDF#page=241),
  [C.4](https://www.omg.org/spec/SysML/1.7/PDF#page=247)). Conformance excludes them
  ([5.1](https://www.omg.org/spec/SysML/1.7/PDF#page=43)).
- An item flow's conveyed type must be the same as, more specific or more general than
  a flow property type at each end ([9.3.2.12](https://www.omg.org/spec/SysML/1.7/PDF#page=125)).
- An allocation is a precursor to a more concrete relationship, not a design decision
  in itself. One `«allocate»` has exactly one client and one supplier
  ([15.3.2.2](https://www.omg.org/spec/SysML/1.7/PDF#page=192),
  [PDF page 193](https://www.omg.org/spec/SysML/1.7/PDF#page=193)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Class, component | Block | SysML's unit of structure, for hardware, software, people or concepts ([8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81)) |
| Attribute | Value property, part property or reference property | The kind follows from the type and aggregation ([8.3.2.3](https://www.omg.org/spec/SysML/1.7/PDF#page=81)) |
| Data type | Value type | Value types may carry units and quantity kinds ([8.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=92)) |
| Unit (for `Length`) | Quantity kind | Length is a kind; metre is a unit ([8.3.3.2](https://www.omg.org/spec/SysML/1.7/PDF#page=96)) |
| Flow port | Proxy port typed by an interface block with flow properties | Flow ports are deprecated ([9.1.5](https://www.omg.org/spec/SysML/1.7/PDF#page=108)) |
| Interface (on a port) | Interface block | Proxy ports must be typed by one ([9.3.2.13](https://www.omg.org/spec/SysML/1.7/PDF#page=127)) |
| Flow (on a connector) | Item flow | A flow property is the "can flow"; the item flow is the "does flow" ([9.1.4](https://www.omg.org/spec/SysML/1.7/PDF#page=108)) |
| Equation, formula | Constraint block (definition) and constraint property (usage) | The block is reusable; the property places it in a context ([10.3.2.1](https://www.omg.org/spec/SysML/1.7/PDF#page=146)) |

## Neighbours

- [v1-diagrams.md](v1-diagrams.md): the bdd, ibd and par frames.
- [v1-requirements.md](v1-requirements.md): satisfy links from blocks to requirements.
- [v1-to-v2.md](v1-to-v2.md): what each of these becomes in SysML v2.
- [class.md](../../uml/references/class.md) and
  [composite-structure.md](../../uml/references/composite-structure.md) in the `uml`
  skill: the UML notation under bdd and ibd.

## Known issues in the spec

- Block constraint `9_valueproperties_composite` describes removing a UML connector-end
  rule about `partWithPort`, but its name and OCL repeat constraint 6
  ([PDF page 83](https://www.omg.org/spec/SysML/1.7/PDF#page=83)).
- ValueType's `quantityKind` text points to "8.3.2.4, Block"; Block is §8.3.2.3
  ([PDF page 93](https://www.omg.org/spec/SysML/1.7/PDF#page=93)).
- §8.3.3.2.2 Unit opens with the QuantityKind text copied in full before its own
  ([PDF page 97](https://www.omg.org/spec/SysML/1.7/PDF#page=97)).
- FlowProperty points to "9.3.2.11, ItemFlow"; ItemFlow is §9.3.2.12
  ([PDF page 121](https://www.omg.org/spec/SysML/1.7/PDF#page=121),
  [PDF page 125](https://www.omg.org/spec/SysML/1.7/PDF#page=125)).
- ConstraintBlock `3_composite` says properties typed by a constraint block must be
  composite, but its OCL checks the constraint block's own attributes
  ([PDF page 146](https://www.omg.org/spec/SysML/1.7/PDF#page=146)).
