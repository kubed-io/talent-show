# SysML v2: structure

Attributes and enumerations for values; items and parts for things; ports, connections
and interfaces for how parts meet; flows and messages for what passes between them;
allocations for mapping one model onto another. All follow the definition and usage
pattern ([v2-language.md](v2-language.md)). A system is a composite part; there is no
separate system, subsystem or component construct
([§7.1, page 48](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=48),
[§7.11.1, page 90](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90)).

## In the spec

| § | Title | Page |
|---|---|---|
| 7.7 | Attributes | [77](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77) |
| 7.8 | Enumerations | [79](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=79) |
| 7.10 | Items | [88](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=88) |
| 7.11 | Parts | [90](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90) |
| 7.12 | Ports (conjugated ports §7.12.3) | [93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93) |
| 7.13 | Connections (bindings, feature values, successions) | [95](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=95) |
| 7.14 | Interfaces | [106](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106) |
| 7.15 | Allocations | [110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110) |
| 7.16 | Flows and Messages | [112](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=112) |
| 8.2.3.7–8.2.3.16 | Graphical notation for the above | [233](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=233) |
| A.3–A.5 | Example Model: Definitions, Parts, Parts Interconnection | [668](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=668) |

## Elements

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Attribute | `attribute def` / `attribute x : T;` | `«attribute def»` / `«attribute»` box, or an `attributes` compartment line | Data values: numbers, quantities with units, strings, structures. Always referential | [7.7, page 77](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77), [Table 5, page 78](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=78) |
| Enumeration | `enum def E { a; b; }` / `enum e : E;` | `«enumeration def»` box with an `enums` compartment | An attribute def limited to listed values | [7.8, page 79](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=79), [Table 6, page 80](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=80) |
| Item | `item def` / `item` | `«item def»` / `«item»` box | Identifiable things acted on over time: fuel, water, signals, data | [7.10.1, page 88](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=88) |
| Part | `part def` / `part` | `«part def»` / `«part»` box | A modular unit of structure; an item that can perform actions | [7.11.1, page 90](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90) |
| Port | `port def` / `port p : P;` | Small square on the owner's border; arrows inside show direction | A connection point; its features say what can be exchanged | [7.12.1, page 93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93), [8.2.3.12, page 243](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=243) |
| Directed feature | `in`, `out`, `inout` before a feature | `directed features` compartment | Direction relative to the owner | [7.6.3, page 73](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=73), [Table 10, page 94](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=94) |
| Conjugated port | `port p : ~P;` | `p : ~P` | Typed by `P::'~P'`: same features, `in` and `out` swapped | [7.12.3, page 95](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=95) |
| Connection | `connection def` with `end`s; `connect a to b;` or `connect (a, b, c);` | Line between the parts, name on it; n-ary: a dot joining the lines | A part that links things; its ends do not change over time | [7.13.1, page 96](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=96), [Table 11, page 98](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=98) |
| Binding | `bind a = b;` | Line marked `=` | The two features have the same values, always | [7.13.3, page 104](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=104), [Table 11, page 99](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=99) |
| Feature value | `= expr` (bound), `:= expr` (initial), `default = expr` | `attribute8 : T = expression1` in a compartment | Binding or initial value; `default` can be overridden by a redefinition | [7.13.4, page 104](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=104) |
| Succession | `first a then b;` | Dashed line with an open arrowhead | `a` ends before `b` starts | [7.13.5, page 105](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=105), [Table 15, page 124](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=124) |
| Interface | `interface def` with port `end`s; `interface a.p to b.q;` | Line between ports, name on it | A connection whose ends are all ports | [7.14, page 106](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106), [Table 12, page 107](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=107) |
| Allocation | `allocation def`; `allocate a to b;` | Arrow labelled `«allocate»`, or an `allocated` compartment | The target is responsible for realizing the source's intent | [7.15, page 110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110), [Table 13, page 111](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=111) |
| Streaming flow | `flow [of T] [from] a.out to b.in;` | Solid line, filled arrowhead, between parameter or port squares | Transfers a payload from an output feature to an input feature, possibly while both run | [7.16.1, page 113](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113), [Table 14, page 113](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113) |
| Succession flow | `succession flow a.out to b.in;` | `«succession flow»` | A flow where the source ends before, and the target starts after, the transfer | [7.16.1, page 113](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=113) |
| Message | `message of T from a.ev to b.ev;` | `«message»` line; an arrow between lifelines in a sequence view | A transfer happens; how it is sourced and delivered is left open. Always abstract | [7.16.2, page 115](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=115), [Table 14, page 114](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=114) |

```sysml
item def Fuel;
port def FuelingPort {
    out item fuel : Fuel;
}
interface def FuelingInterface {
    end fuelOutPort : FuelingPort;
    end fuelInPort : ~FuelingPort;
}
part def Vehicle {
    part fuelTank { port fuelingPort : FuelingPort; }
    part engine { port fuelingPort : ~FuelingPort; }
    interface fuelLine : FuelingInterface
        connect fuelTank.fuelingPort to engine.fuelingPort;
}
```

Adapted from [§7.14.2, page 109](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=109).

```sysml
item def Fuel;
part def Vehicle {
    part fuelTank { out fuelOut : Fuel; }
    part engine { in fuelIn : Fuel; }
    // Streaming flow: payload moves from fuelOut to fuelIn.
    flow of Fuel from fuelTank.fuelOut to engine.fuelIn;
}
```

Adapted from [§7.16.2, page 116](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=116).

```sysml
enum def ConditionColor { red; green; yellow; }
attribute def ConditionLevel {
    attribute color : ConditionColor;
}
enum def RiskLevel :> ConditionLevel {
    enum low { :>> color = ConditionColor::green; }
    enum medium { :>> color = ConditionColor::yellow; }
    enum high { :>> color = ConditionColor::red; }
}
```

From [§7.8.2, page 81](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=81).

## Rules that trip people up

- Attribute values do not change; an occurrence's attribute can take different values over its lifetime ([7.7.1, page 77](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77)). Units go on values, not on the attribute definition: `MassValue`, not "mass in kg" ([7.7.1, page 77](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77)).
- An enumeration may not specialize another enumeration, and its body holds only its values ([7.8.1, page 79](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=79)). It counts as a variation; do not write `variation` or `abstract` on it ([7.8.2, page 80](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=80)).
- All parts are items, not all items are parts. A part usage may also be typed by item definitions ([7.10.1, page 88](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=88), [7.11.1, page 90](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90)).
- Every feature of a port, other than nested ports, is referential ([7.12.2, page 95](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=95)).
- Two port features match when their types conform and their directions are conjugate (`in`/`out`) or both absent; `inout` is its own conjugate ([7.12.1, page 93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93)).
- `~` is not part of a name: `port p : ~'P-1';`, not `'~P-1'` ([7.12.3, page 95](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=95)).
- Connection ends are referential and each end has multiplicity 1..1. A multiplicity written on an end is the cross multiplicity, how many connections an instance takes part in ([7.13.2, page 100](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=100), [page 102](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=102)).
- A connection usage is a part: it is created and destroyed. Bindings and successions are not parts or occurrences; they must hold at all times ([7.13.1, page 96](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=96)).
- A connection usage names its related features with `references` (`::>`), not `:>` ([7.13.2, page 100](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=100)).
- A specialization of a binary connection definition stays binary ([7.13.2, page 103](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=103)). Allocations are always binary ([7.15.2, page 112](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=112)).
- A fixed `=` cannot be overridden by a redefinition; `default` can ([7.13.1, page 96](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=96)). `:=` needs an occurrence owner ([7.13.4, page 105](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=105)).
- A send via a port reaches the port at the other end of an interface. Transfers are not routed across plain connections ([7.14.2, page 109](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=109), [page 110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110)).
- A binding says the values are equal now and always; a flow is a transfer that can take time ([7.17.1, page 118](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=118)).
- A streaming `flow` names the output and input features (`a.out to b.in`); a `message` names only source and target events ([7.16.2, page 115](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=115), [page 116](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=116)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Block | Part definition | No block construct; parts are the units of structure ([7.11.1, page 90](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=90)) |
| Value property, value type | Attribute usage, attribute definition | Attributes hold data values; quantity kinds come from the ISQ library ([7.7.1, page 77](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=77)) |
| Flow port, flow property | Port with directed features | A port's `in`/`out` features say what flows ([7.12.1, page 93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93)) |
| Proxy port, full port | Port usage | v2 has one port kind; a port can nest ports ([7.12.1, page 93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93)) |
| Item flow | Flow usage (`flow`), or message | The three kinds of flow ([7.16.1, page 112](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=112)) |
| Connector, association | Connection usage, connection definition | A connection definition is both a relationship and a part definition ([7.13.1, page 96](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=96)) |
| Delegation connector | Binding (`bind`) | Annex A.5 delegates an outer port to an inner one with a binding ([page 674](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=674)) |
| Interface (as a provided/required contract) | Interface: a connection between ports | "An interface is simply a connection all of whose ends are ports" ([7.14.1, page 106](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106)) |

## Neighbours

- [v2-language.md](v2-language.md): definition and usage, specialization, multiplicity.
- [v2-behavior.md](v2-behavior.md): actions that use these flows, sends and accepts through ports.
- [v2-views.md](v2-views.md): the interconnection view that draws parts, ports and connections.

## Known issues in the spec

- §7.13.2 types `networkHubs` by `Axle` where `Hub` is meant
  ([page 102](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=102)); its comment says
  `Ownership::owner` for `AssetOwnership::owner` ([page 103](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=103)).
- Table 11 declares `part part2:part2` and `part part3:part3`, each part typed by itself
  ([page 100](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=100)).
- §7.14.2 names the library `Interfacess` and the base usage `interfacess`
  ([page 110](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=110)).
- §7.12.1 calls a port usage "a kind of occurrence usage definition"
  ([page 93](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93)).
- Annex A.4 leaves `port fuelCmdPort ... {` unclosed and writes
  `port wheelToRoadPort1;WheelToRoadPort;` and `WheelOtRoadPort`
  ([page 672](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=672), [page 673](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=673)).
