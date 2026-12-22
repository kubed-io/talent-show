# SysML v1 to SysML v2

What each SysML 1.7 element becomes in SysML 2.0, according to the OMG *SysML v1 to SysML v2
Transformation* specification. Use it to migrate a model, or to read a v2 model with v1
habits. "v1" means SysML 1.7 ([§1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=33)).
All links without a prefix are to the Transformation PDF; `v2` links go to the SysML 2.0
Language PDF.

## In the spec

| § | Title | Page |
|---|---|---|
| 1–2 | Scope, Conformance | [33](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=33) |
| 6.1 | Mapping Approach | [43](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=43) |
| 7.3.2 | SysML v1 Library (metadata for what v2 lacks) | [54](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=54) |
| 7.7 | Mappings from UML4SysML metaclasses | [114](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=114) |
| 7.8 | Mappings from SysML v1.7 stereotypes | [524](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=524) |

## How to read it

- Each mapping is a UML class from a v1 metaclass or stereotype to a v2 metaclass, with
  OCL rules for the target's properties. It applies to subclasses unless a more specific
  mapping exists; a `filter` narrows it, often to "has stereotype X"
  ([6.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=43)).
- It is declarative, with no execution order. A MainMapping runs for every matching
  element; a plain Mapping only when another calls it
  ([6.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=43),
  [7.2.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=45)).
- Each subclause has a table of all mappings, then a table of what is **not** mapped and
  why. Read both before claiming a v1 element survives.
- Where v2 has no concept, the information goes into `SysMLv1Library` metadata, as in
  `@SysMLv1Library::BlockData {isEncapsulated = true;}`
  ([7.3.2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=54)).
- Textual examples show what a result "may look like"; some do not parse. A tool may
  conform to a named subset, and a v2 tool need not implement this at all
  ([§2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=35)).

## Structure

| SysML v1 | SysML v2 | Notes | § |
|---|---|---|---|
| Block | PartDefinition (`part def`) | Not for constraint or interface blocks, which map elsewhere | [7.8.4.3.3](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=555) |
| Block, `isEncapsulated` | PartDefinition + `BlockData` metadata | v2 has no encapsulation flag | [7.8.4.3.4](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=556) |
| UML Class without `«block»` | OccurrenceDefinition | Not a part def | [7.7.12.2.10](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=470) |
| Part property | PartUsage (`part`) | `isComposite` carried over | [7.8.4.3.13](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=562) |
| Reference property | PartUsage, not composite (`ref part`) | Still a part usage | [7.8.4.3.13](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=562) |
| Value property | AttributeUsage (`attribute`) | | [7.7.10.2.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=429) |
| Value type, DataType | AttributeDefinition (`attribute def`) | Enumeration: EnumerationDefinition. UML Interface: PortDefinition | [7.8.4.3.15](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=564), [Table 14](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=429) |
| Boolean, Complex, Integer, Real, String | `ScalarValues::` of the same name | `Number` is abstract and not mapped | [7.8.4.3.14](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=563) |
| Unit, QuantityKind | Not specified yet | Plan units and quantity kinds by hand | [7.8.4.3.14.2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=564) |
| Association, association block | ConnectionDefinition | Participant properties not yet mapped | [Table 16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=464), [7.8.4.3.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=554) |
| Connector | ConnectionUsage (`connection … connect a to b`) | | [7.7.12.2.14](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=474) |
| Binding connector | BindingConnectorAsUsage (`bind a = b`) | | [7.8.4.3.2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=554) |
| Port typed by an interface block (proxy or plain) | PortUsage (`port`) | `«proxy»` has no target of its own | [7.7.12.2.36](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=489), [Table 30](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=611) |
| Full port | PartUsage + `PortData {isFullPort = true;}` | A part, not a port | [7.8.7.3.7](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=617) |
| Interface block | PortDefinition (`port def`) + its ConjugatedPortDefinition | Not an interface def | [7.8.7.3.16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623), [7.8.7.3.3](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=613) |
| `~InterfaceBlock` | A separate PortDefinition named `c` + original name | `~` is dropped | [7.8.7.3.17](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623) |
| Flow property | Attribute, occurrence or reference usage keeping the `in`/`out`/`inout` direction | Typed by a block: PartUsage. All but the attribute form are made non-composite | [7.8.7.3.4–6](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=614), [7.8.4.3.12](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=561) |
| Operation (directed feature) | PerformActionUsage (with direction) | | [7.7.4.2.23](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=313), [7.8.7.3.19](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=625) |
| Item flow (InformationFlow) | One FlowDefinition per realizing connector or association | `«itemFlow»` has no mapping of its own | [7.7.7.2.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=385), [Table 30](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=611) |
| Signal, InformationItem | ItemDefinition | | [7.7.10.2.22](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=444), [Table 9](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=385) |
| Constraint block | ConstraintDefinition; parameters become attribute usages | The example keeps the expression as text with its language | [7.8.5.2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=565) |
| UML Constraint | ConstraintDefinition + assert constraint usages | | [7.7.6.2.5](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=375) |
| Allocate | AllocationDefinition; between usages it also holds an `allocate a to b` usage | | [7.8.3.3.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=538), [7.8.3.3.9](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=544) |
| AdjunctProperty, ConnectorProperty, ClassifierBehaviorProperty | Not mapped: not needed in v2 | BoundReference, DistributedProperty, EndPathMultiplicity, ParticipantProperty, PropertySpecificType: not specified yet | [Table 26](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=553) |

## Requirements

| SysML v1 | SysML v2 | Notes | § |
|---|---|---|---|
| Requirement | RequirementUsage (`requirement <'id'> Name`), text as `doc` | A usage, not a definition. An empty subject is added | [7.8.8.3.17](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=637), [7.8.8.3.20](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=640) |
| Containment | Nested requirement usages | | [7.8.8.3.17](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=638) |
| DeriveReqt | ConnectionUsage typed by `DerivationConnections::Derivation` | | [7.8.8.3.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=627) |
| Satisfy | SatisfyRequirementUsage (`satisfy R by x`) | | [7.8.8.3.22](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=641) |
| TestCase on an activity | VerificationCaseDefinition (`verification def`) returning `VerificationCases::VerdictKind` | Only the activity form has a mapping | [7.8.8.3.35](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=650) |
| Verify | RequirementVerificationMembership: `verify R` in the case's objective | | [7.8.8.3.49](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=660) |
| Refine, Trace | Dependency + `RefineData` / `TraceData` metadata | | [7.8.8.3.9](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=632), [7.8.8.3.41](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=654) |
| Copy | Not covered by SysML v2 | | [Table 33](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=627) |

## Behaviour

| SysML v1 | SysML v2 | Notes | § |
|---|---|---|---|
| Activity | ActionDefinition (`action def`), parameters kept | | [7.7.3.3.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=245) |
| Call behavior action | ActionUsage typed by the called activity | | [7.7.2.3.3.2](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=141) |
| Control flow | SuccessionAsUsage; with a guard, TransitionUsage | | [7.7.3.3.23](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=260), [7.7.3.3.20](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=258) |
| Object flow | SuccessionFlowUsage (`succession flow`) when unguarded | Table 3 also lists TransitionUsage | [7.7.3.3.47](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=280), [Table 3](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=244) |
| Activity parameter node, partition, interruptible region, exception handler | Not mapped | Parameter node: token semantics are not in v2 | [Table 4](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=244) |
| `«probability»`, `«rate»`, `«continuous»`, `«discrete»` | MetadataUsage | `«controlOperator»` unsupported; `«noBuffer»`, `«overwrite»` not specified | [Tables 21–22](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=525) |
| State machine | StateDefinition | | [7.7.11.2.16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=455) |
| State, region, transition | StateUsage, StateUsage, TransitionUsage | A composite state is `parallel`; each region is a state in it | [7.7.11.2.12](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=452), [7.7.11.2.11](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=451), [7.7.11.2.18](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=457) |
| Interaction, lifeline, message | Interaction, PartUsage, Flow | Gates, general orderings, occurrence specifications and more not specified | [Tables 10–11](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=391) |
| Use case, actor, include | UseCaseDefinition, PartDefinition, IncludeUseCaseUsage | Extend and extension points: not supported by v2 | [Tables 17–18](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=492) |

## Model organisation and views

| SysML v1 | SysML v2 | Notes | § |
|---|---|---|---|
| Package, model, profile | Package | Package merge and profile application not mapped | [Tables 12–13](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=405) |
| Stereotype | MetadataDefinition | | [7.7.9.3.24](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=422) |
| Problem, rationale | `ModelingMetadata::Issue`, `ModelingMetadata::Rationale` | | [7.8.6.3.22](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=582) |
| Stakeholder | ItemDefinition + `StakeholderData` metadata; concerns become ConcernUsages | | [7.8.6.3.25](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=584) |
| Viewpoint | ViewDefinition owning a ViewpointUsage | | [7.8.6.3.33](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=590) |
| View, conform, expose | Not specified yet | | [Table 29](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=567) |
| Diagrams | No mapping: only model elements are mapped | v2 has views and renderings, not fixed diagram kinds ([v2 7.26.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181)) | [6.1](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=43) |

## Things that change meaning

- **A requirement becomes a usage.** v1 requirements map to RequirementUsage with a new,
  empty subject. In v2 a requirement definition is a kind of constraint definition
  ([7.8.8.3.17](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=638),
  [7.8.8.3.20](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=640),
  [v2 7.21.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161)).
- **An interface block is a port definition.** A v2 interface definition is a connection
  definition whose ends are ports, closer to a v1 association block between ports
  ([7.8.7.3.16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623),
  [v2 7.14.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106)).
- **A full port is a part.** Only metadata remembers it was a port
  ([7.8.7.3.7](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=617)).
- **Conjugation moves to the usage.** Every v2 port definition has its own conjugate, used
  as `~P`. The transformation still turns a v1 `~P` into a separate port def `cP`
  ([7.8.7.3.17](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623),
  [v2 7.12.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=93),
  [v2 8.2.2.12](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=207)).
- **A viewpoint becomes a view definition.** In v2 a viewpoint is a kind of requirement
  and a view is a kind of part, so the v1 viewpoint is split
  ([7.8.6.3.33](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=590),
  [v2 7.26.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181)).
- **Regions become states.** A composite state turns parallel, with one sub-state per
  region ([7.7.11.2.12](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=452)).
- **Lost on the way:** copy, extend, activity partitions, control operators, units and
  quantity kinds, views. Each is in a "not mapped" row above; remodel them by hand.

## Words people carry over from v1

| v1 word | Say in v2 | Why |
|---|---|---|
| Block | Part definition (`part def`); its use is a part | v2 splits every concept into definition and usage ([7.8.4.3.3](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=555)) |
| Interface block, proxy port | Port definition, port | [7.8.7.3.16](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=623) |
| Interface (meaning the port's type) | Port definition | "Interface" in v2 is a connection between ports ([v2 7.14.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=106)) |
| Item flow | Flow | The v2 metaclass is FlowUsage; there is no ItemFlow ([v2 8.3.16.3](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=337)) |
| Stereotype, applied stereotype | Metadata definition, metadata usage (`@`) | [7.7.9.3.24](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=422), [v2 8.2.2.27](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=224) |
| bdd, ibd, diagram | View | No fixed diagram kinds ([v2 7.26.1](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181)) |

## Neighbours

- v1 side: [v1-structure.md](v1-structure.md), [v1-requirements.md](v1-requirements.md), [v1-diagrams.md](v1-diagrams.md).
- v2 side: [v2-language.md](v2-language.md) and the other v2 files in this folder.

## Known issues in the spec

- Examples write `part definition` and `attribute definition`; the v2 grammar keyword is
  `def`. The constraint block example begins `onstraint def`
  ([PDF page 555](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=555),
  [PDF page 564](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=564),
  [PDF page 565](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=565),
  [v2 PDF page 207](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=207)).
- Table 9 says InformationFlow is "not mapped; see next section". The next section maps
  it to FlowDefinition ([PDF page 385](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=385)).
- Table 3 maps ActivityFinalNode to TerminateActionUsage; Table 4 on the same page says
  its mapping is not specified ([PDF page 244](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=244)).
- Table 23 maps Allocate to AllocationUsage. §7.8.3.3.1 says AllocationDefinition only
  "between definition elements", but its filter checks only the stereotype and its
  examples wrap usage allocations in an allocation def
  ([PDF page 538](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=538)).
- Table 28 maps Problem and Rationale to Comment; §7.8.6.3.22 maps them to metadata
  ([PDF page 567](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=567),
  [PDF page 582](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=582)).
- Message_Mapping says "ItemFlow", a pre-2.0 name; its target is Flow
  ([PDF page 402](https://www.omg.org/spec/SysML/2.0/Transformation/PDF#page=402)).
