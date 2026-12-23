# SysML v2: the core language

The ideas every other v2 construct is built from. SysML v2 is a metamodel that extends
KerML, not a profile of UML ([§6.1, page 43](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=43));
most SysML elements specialize KerML elements ([§7.1, page 47](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=47)).

## In the spec

| § | Title | Page |
|---|---|---|
| 7.1 | Language Overview | [47](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=47) |
| 7.2 | Elements and Relationships | [48](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=48) |
| 7.3 | Dependencies | [50](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=50) |
| 7.4 | Annotations (comment, doc, rep) | [51](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=51) |
| 7.5 | Namespaces and Packages (aliases, imports, filters) | [55](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=55) |
| 7.6 | Definition and Usage | [63](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63) |
| 7.9 | Occurrences (time slices, snapshots, individuals, events) | [81](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=81) |
| 8.2.2.1.2 | Lexical Structure: the reserved words | [197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197) |
| A.12, A.13 | Example Model: Variability, Individuals | [688](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=688), [689](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=689) |

## Definition and usage

A definition classifies a kind of thing; a usage is that kind of thing used in a context,
and usages nested in either are its features. Nearly every construct, from attributes to
views, follows this pattern ([§7.6.1, page 63](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63)).

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Definition | `part def Name;` (`<kind> def`) | Square-cornered box, `«part def»` over the name | Classifies a kind of thing | [7.6.2, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72), [Table 4, page 66](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=66) |
| Usage | `part name : Def;` | Rounded box, `«part»` over `name : Def` | A use of a definition in a context | [7.6.3, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72), [page 67](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=67) |
| Subclassification | `:>` or `specializes` between definitions | Line with a hollow triangle at the general definition | The specific definition inherits the general one's features | [7.6.2, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72), [8.2.3.6, page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Feature typing | `:` or `defined by` | Hollow triangle with two dots, at the definition | Gives a usage its definition(s) | [7.6.3, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72), [page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Subsetting | `:>` or `subsets` between usages | Hollow triangle between usages | Values of this usage are a subset of the other's | [7.6.3, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72), [page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Redefinition | `:>>` or `redefines` | Hollow triangle with a bar | A subsetting that replaces the inherited usage in this context | [7.6.1, page 64](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=64), [page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Reference subsetting | `::>` or `references` | Hollow triangle with four dots | Points at the usage that an event, perform or end refers to | [7.9.5, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87), [page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Composite feature | plain declaration in a body | Filled diamond at the owner | Destroyed with its owner | [7.6.3, page 74](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=74), [page 232](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=232) |
| Referential feature | `ref` | Hollow diamond at the owner | A reference; outlives the owner | [7.6.3, page 74](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=74), [page 233](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=233) |
| Inherited feature | no textual notation | `^` before the name in a compartment | Shown here, declared in a general type | [Table 4, page 67](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=67) |
| Multiplicity | `[4]`, `[0..*]`, `[1..n]`, plus `ordered`, `nonunique` | Same text in the box | Allowed number of values per owning instance | [7.6.3, page 73](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=73) |
| Feature chain | `a.b.c` | `.part4` on a proxy connection end | A path through usages, kept in the model | [7.6.6, page 75](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=75), [Table 11, page 99](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=99) |

```sysml
part def Cylinder;
part def Engine {
    part cylinders : Cylinder[2..*];
}
part def FourCylinderEngine :> Engine {
    // No name given: the effective name is "cylinders".
    part redefines cylinders[4];
}
```

Adapted from [§7.6.5, page 75](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=75).

## Namespaces, imports and annotations

| Element | Textual | Means | § |
|---|---|---|---|
| Package | `package P { ... }` | A namespace used only to organise | [7.5.1, page 56](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=56) |
| Visibility | `public` (default), `protected`, `private` | Whether a membership is visible outside; `protected` reaches specializations of definitions and usages | [7.5.2, page 59](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=59) |
| Alias | `alias <C> CCC for B;` | A second name in a namespace, not a copy | [7.5.2, page 59](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=59) |
| Import | `import P::A;` / `P::*` / `P::**` | One membership / all visible members / recursively. `P::*::**` leaves out `P` itself | [7.5.3, page 60](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=60) |
| Filtered import | `import P::**[@Approval];` | Imports only members whose filter conditions are true | [7.5.4, page 62](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=62) |
| Short name | `part <'1.2.4'> myName;` | An abbreviated identifier; for a requirement it is the requirement ID. It may serve as a modeller's identifier, and keeping it unique is then the modeller's job. The `elementId` is different: global, set by tools, never changed, and not writable in the notation. Within a namespace, names and short names must be distinguishable | [7.2.2, page 49](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=49), [7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165), [KerML 8.3.2.1.2, page 136](https://www.omg.org/spec/KerML/1.0/PDF#page=136), [KerML 8.3.2.4.3, page 152](https://www.omg.org/spec/KerML/1.0/PDF#page=152), [KerML 8.3.2.4.5, page 157](https://www.omg.org/spec/KerML/1.0/PDF#page=157) |
| Comment, documentation | `comment C about A /* ... */`, `doc /* ... */` | Text about elements. No `about`: about the owning namespace. `doc` is always about its owner | [7.4.2, page 53](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=53), [page 54](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=54) |
| Textual representation | `rep language "ocl" /* ... */` | The element written in another language; opaque unless it is `"sysml"` | [7.4.3, page 54](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=54), [page 55](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=55) |
| Dependency | `dependency from A to B;` | A change to the supplier may change the client. No run-time meaning given | [7.3, page 50](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=50) |

## Occurrences, individuals and variability

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Occurrence | `occurrence def` / `occurrence` | `«occurrence def»` / `«occurrence»` box | Something with a lifetime: identity kept while feature values change | [7.9.1, page 81](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=81) |
| Time slice | `timeslice name;` | `«timeslice»` box | A period of the owner's lifetime | [7.9.3, page 86](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=86) |
| Snapshot | `snapshot name;` | `«snapshot»` box | A time slice of zero duration | [7.9.1, page 82](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=82) |
| Individual | `individual def X :> Y;`, `individual x : X;` | `«individual ...»` | Exactly one real or imagined thing with its own identity | [7.9.4, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87) |
| Event occurrence | `event occurrence e references x;` or `event x;` | `«event occurrence»` | A reference to a happening in another occurrence | [7.9.5, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87) |
| Variation | `variation part def` / `variation part` | `«variation part»` | A point where configurations differ. Always abstract | [7.6.7, page 75](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=75) |
| Variant | `variant part x : X;` or `variant x;` | `«variant part»` | One choice at a variation; allowed only inside a variation | [7.6.7, page 75](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=75) |

```sysml
part def Aircraft;
occurrence def Flight {
    ref part aircraft : Aircraft;
    timeslice preflight;
    then timeslice inflight;
    then timeslice postflight;
}
individual def Flight_248 :> Flight;
individual part def TestPlane_1 :> Aircraft;
individual flightRecord : Flight_248 {
    individual part redefines aircraft : TestPlane_1;
}
```

Adapted from [§7.9.3–7.9.4, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87)
and [§7.13.5, page 105](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=105).

A variation usage can list separately declared usages as `variant smallEngine;`
([§7.6.7, page 76](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=76)). Annex A.12 adds an `assert constraint` that ties the engine choice to the transmission
choice ([page 688](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=688)).

## How SysML sits on KerML

A modeller meets these KerML ideas under SysML names. The KerML clauses define them.

| SysML | KerML idea | KerML § |
|---|---|---|
| Element, relationship; comment, `doc`, `rep` | Element, Relationship; Annotations | [7.2.2, page 41](https://www.omg.org/spec/KerML/1.0/PDF#page=41), [7.2.4, page 44](https://www.omg.org/spec/KerML/1.0/PDF#page=44) |
| Package, alias, import | Namespace, Membership, Import | [7.2.5, page 47](https://www.omg.org/spec/KerML/1.0/PDF#page=47) |
| Definition, usage | Type, Classifier, Feature | [7.3.2, page 52](https://www.omg.org/spec/KerML/1.0/PDF#page=52), [7.3.3, page 57](https://www.omg.org/spec/KerML/1.0/PDF#page=57), [7.3.4, page 58](https://www.omg.org/spec/KerML/1.0/PDF#page=58) |
| `:` `:>` `:>>`, `a.b.c` | Feature typing, subsetting, redefinition; feature chaining | [7.3.4.3–7.3.4.5, page 60](https://www.omg.org/spec/KerML/1.0/PDF#page=60), [7.3.4.6, page 63](https://www.omg.org/spec/KerML/1.0/PDF#page=63) |
| Conjugated port `~P` | Conjugation | [7.3.2.4, page 54](https://www.omg.org/spec/KerML/1.0/PDF#page=54) |
| Attribute def | Data type | [7.4.2, page 66](https://www.omg.org/spec/KerML/1.0/PDF#page=66) |
| Occurrence def; item and part def | Class; Structure | [7.4.3, page 67](https://www.omg.org/spec/KerML/1.0/PDF#page=67), [7.4.4, page 68](https://www.omg.org/spec/KerML/1.0/PDF#page=68) |
| Connection def; connection, `bind`, `succession` | Association structure; connector, binding connector, succession | [7.4.5.3, page 71](https://www.omg.org/spec/KerML/1.0/PDF#page=71), [7.4.6, page 72](https://www.omg.org/spec/KerML/1.0/PDF#page=72) |
| Action def / action | Behavior / step | [7.4.7, page 77](https://www.omg.org/spec/KerML/1.0/PDF#page=77) |
| Calc def; constraint def | Function; predicate | [7.4.8, page 79](https://www.omg.org/spec/KerML/1.0/PDF#page=79), [7.4.8.4, page 82](https://www.omg.org/spec/KerML/1.0/PDF#page=82) |
| Expressions in calcs, constraints, filters | The expression sublanguage. SysML does not repeat it | [7.4.9, page 83](https://www.omg.org/spec/KerML/1.0/PDF#page=83) |
| Flow def / flow | Interaction / flow | [7.4.10, page 90](https://www.omg.org/spec/KerML/1.0/PDF#page=90) |
| `=`, `:=`, `default`; `[0..*]` | Feature values; multiplicities | [7.4.11, page 92](https://www.omg.org/spec/KerML/1.0/PDF#page=92), [7.4.12, page 93](https://www.omg.org/spec/KerML/1.0/PDF#page=93) |
| Metadata def, `@`, `#` | Metaclass, metadata feature | [7.4.13, page 94](https://www.omg.org/spec/KerML/1.0/PDF#page=94) |
| `filter` in packages | Package filter conditions | [7.4.14, page 97](https://www.omg.org/spec/KerML/1.0/PDF#page=97) |
| Implicit `Anything`, `things`; lifetimes, snapshots, `then` | Base library; Occurrences library | [9.2.2, page 308](https://www.omg.org/spec/KerML/1.0/PDF#page=308), [9.2.4, page 316](https://www.omg.org/spec/KerML/1.0/PDF#page=316) |

## Rules that trip people up

- A usage with no explicit definition is still typed: implicitly by the most general definition of its kind ([7.6.1, page 63](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63)). Tools may add the implied specializations themselves ([7.6.8, page 76](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=76)).
- Default multiplicity is `[0..*]`, but an attribute, item, part (not connection) or port usage owned by a definition or usage, with no subsetting or redefinition, gets `[1..1]` ([7.6.3, page 73](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=73)). A package-level `part x;` is not `[1..1]`.
- Usages are unique and unordered unless marked `nonunique` or `ordered`. Prefixes go in a fixed order: direction, `derived`, `abstract`, `constant`, `ref` ([7.6.3, page 73](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=73)).
- Composite is the default for nested usages. Attributes, directed usages, connection ends, perform and exhibit usages are always referential, `ref` or not ([7.6.3, page 74](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=74), [7.7.2, page 78](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=78), [7.13.2, page 100](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=100), [7.17.6, page 137](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=137), [7.18.4, page 154](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=154)).
- Composition applies only to occurrences. A part removed before its owner ends can survive it ([7.6.1, page 64](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=64), [7.9.1, page 82](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=82)).
- `:>` means subclassification between definitions and subsetting between usages. `:>>` always means redefinition ([7.6.2–7.6.3, page 72](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=72)).
- A redefining usage with no name takes the redefined usage's name ([7.6.5, page 74](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=74)).
- A variant inside a variation definition is defined by it; inside a variation usage it subsets it. A variation is always abstract, so `abstract` is not written ([7.6.1, page 65](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=65), [7.6.7, page 75](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=75)).
- `import` without a suffix imports one membership; `::*` the namespace's visible members; `**` recurses ([7.5.3, page 60](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=60)).
- An import in a root namespace must be private ([7.5.5, page 63](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63)). Only packages can have `filter` conditions, but any namespace can have filtered imports ([7.5.4, page 62](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=62)).
- An occurrence usage may have at most one individual definition ([7.9.4, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87)).
- A reserved word cannot be a basic name; quote it: `'loop'` ([7.2.2, page 50](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=50), [8.2.2.1.2, page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Block | Part definition (`part def`) | v2 has no block, system or component construct; anything with structure and behavior is a part ([7.1, page 48](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=48)) |
| Part property, instance | Part usage | A usage is a feature in a context, not an instance ([7.6.1, page 63](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=63)); an instance-like thing is an individual ([7.9.4, page 87](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=87)) |
| Generalization (for usages) | Subsetting or redefinition | Subclassification is between definitions only ([7.6.1, page 64](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=64)) |
| Stereotype, profile | Metadata definition, user-defined keyword `#name` | v2 is not a UML profile ([6.1, page 43](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=43)); extension is by metadata ([7.27.4, page 193](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=193)) |
| State (of a part's values) | Condition | The spec keeps "state" for state usages ([7.9.1, page 82](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=82)) |
| `feature` keyword | A kind keyword (`ref part`, `attribute`, ...) or none | `feature` is not a SysML reserved word ([8.2.2.1.2, page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197)); a usage with no kind keyword is a reference usage ([7.6.4, page 74](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=74)) |

## Neighbours

- [v2-structure.md](v2-structure.md): attributes, items, parts, ports, connections, flows.
- [v2-behavior.md](v2-behavior.md): actions, states, calculations, constraints.
- [v2-requirements-and-cases.md](v2-requirements-and-cases.md): requirements, cases, metadata.
- [v2-views.md](v2-views.md): views, viewpoints and the graphical notation.
- [spec-map.md](spec-map.md): every spec and where its clauses start.

## Known issues in the spec

- §7.13.4 declares `feature engine[1] : Engine default := standardEngine;`, but `feature`
  is not in the SysML reserved words, and the pilot parser rejects it
  ([page 105](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=105), [page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197)).
- The attributes compartment shows `readonly attribute13`; `readonly` is not a reserved
  word ([page 78](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=78), [page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197)).
- Annex A.12 names the transmission variation `transmissionChoices` in the figure and
  `transmission` in the text, and spells `largeDiagmeter`
  ([page 688](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=688), [page 689](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=689)).
- Annex A.13 gives `velocity=0 [m]` for a snapshot whose later velocities are in `m/s`
  ([page 690](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=690)).
