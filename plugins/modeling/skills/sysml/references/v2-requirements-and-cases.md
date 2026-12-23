# SysML v2: requirements, cases and metadata

A requirement is a constraint on a subject: assumptions, then required constraints that
must hold when they do. A case is a calculation with a subject, actors and an
objective; analysis, verification and use cases are its three kinds. Metadata annotates
and extends the language itself
([§7.21.1, page 161](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161),
[§7.22.1, page 169](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=169),
[§7.27.1, page 189](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189)).

## In the spec

| § | Title | Page |
|---|---|---|
| 7.21 | Requirements (concerns §7.21.3, satisfy §7.21.4) | [161](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161) |
| 7.22 | Cases | [169](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=169) |
| 7.23 | Analysis Cases (trade-off analyses §7.23.3) | [170](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=170) |
| 7.24 | Verification Cases | [173](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173) |
| 7.25 | Use Cases (include §7.25.3) | [177](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=177) |
| 7.27 | Metadata (semantic metadata, user-defined keywords) | [189](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189) |
| 9.2.17.2.6 | VerificationMethod (Verification Cases library) | [537](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=537) |
| 9.3 | Metadata Domain Library (modeling metadata §9.3.2, risk §9.3.3) | [552](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=552) |
| 9.6 | Requirement Derivation Domain Library | [578](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578) |
| A.8–A.10 | Example Model: Requirements, Analysis, Verification | [682](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=682) |

## Elements

| Element | Textual | Graphical | Means | § |
|---|---|---|---|---|
| Requirement | `requirement def <'1.1'> R { ... }` / `requirement r : R;` | `«requirement def»` / `«requirement»` box; `doc`, `require constraints`, `assume constraints` compartments | A constraint a valid design must satisfy. The short name is the requirement ID; `doc` is the text | [7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165), [Table 20, page 163](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=163) |
| Subject | `subject v : Vehicle;` | `subject` compartment | The thing the requirement or case is about; first parameter, always `in` | [7.21.2, page 166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166) |
| Assume, require | `assume constraint { ... }`, `require constraint { ... }`, `assume c;`, `require c;` | `«assume»` / `«require»` arrows | If all assumptions hold, all required constraints must hold | [7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165) |
| Actor, stakeholder | `actor e : Env;`, `stakeholder d : Person;` | Stick figure (use cases); `stakeholders` compartment | Part-usage parameters: external roles; people with concerns | [7.21.2, page 166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166), [7.22.2, page 169](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=169) |
| Concern, frame | `concern def C { ... }`; `frame concern c : C;` or `frame c;` | `«concern»`; `«frame»` arrow | A stakeholder concern modelled as a requirement; framing makes it a subrequirement | [7.21.3, page 167](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=167) |
| Satisfy | `satisfy r by x;`, `satisfy requirement s : R by x { ... }`, `not satisfy r by x;` | `«satisfy»` arrow; `satisfy requirements` compartment | Asserts `x`, bound to the subject, meets `r` | [7.21.4, page 168](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168), [Table 20, page 164](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=164) |
| Case | `case def` / `case`; `objective { ... }` | An `objective` compartment; 8.2.3.22 adds no node for a plain case | A calculation whose result serves an objective about a subject | [7.22, page 169](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=169), [8.2.3.22, page 278](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=278) |
| Analysis case | `analysis def` / `analysis`; `return r : T;` | `«analysis def»` with `subject`, `objective` compartments | Returns a result about the subject; the objective is about that result | [7.23, page 170](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=170), [Table 21, page 171](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=171) |
| Verification case | `verification def`; `objective { verify r; }` | `«verification def»`; `«verify»` arrow; `verifies` compartment | Returns a verdict: pass, fail, inconclusive or error | [7.24, page 173](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173), [Table 22, page 175](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=175) |
| Use case | `use case def`; `use case` | `«use case»` box, actors as stick figures | Required behavior of the subject that gives actors a result of value | [7.25, page 177](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=177), [Table 23, page 179](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=179) |
| Include | `include use case u : U { ... }`, `include u;` | `«include»` arrow | The including use case performs the included one, same subject | [7.25.3, page 180](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=180) |
| Derivation | `#derivation connection { end #original ::> a; end #derive ::> b; }` | Connection | Anything satisfying `a` should satisfy each derived `b` | [9.6.2.2.1, page 578](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578), [A.8, page 684](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=684) |
| Metadata | `metadata def M { attribute a : T; }`; `@M { a = 1; }`; `metadata M about x { ... }` | Box with `«metadata»`; `metadata` compartment | Structured, typed annotation of elements | [7.27.2, page 191](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=191), [Table 26, page 189](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189) |
| User-defined keyword | `#M part def X;` | `«#M»` | Applies metadata `M` as a keyword | [7.27.4, page 193](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=193), [A.11, page 688](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=688) |
| Semantic metadata | `metadata def m :> SemanticMetadata { :>> baseType = x meta SysML::Usage; }` | As metadata | Elements marked `#m` implicitly specialize `x`: a new language construct | [7.27.3, page 192](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=192) |

```sysml
private import ISQ::*;
private import SI::*;
requirement def MaximumMass {
    attribute massActual : MassValue;
    attribute massRequired : MassValue;
    assume constraint { massRequired > 0[kg] }
    require constraint { massActual <= massRequired }
}
part def Vehicle { attribute totalMass : MassValue; }
requirement <'v1.1'> vehicleMaximumMass : MaximumMass {
    subject vehicle : Vehicle;
    attribute :>> massActual = vehicle.totalMass;
    attribute :>> massRequired = 2000[kg];
}
part vehicle1 : Vehicle;
satisfy vehicleMaximumMass by vehicle1;
```

Adapted from [§7.21.2, pages 165–166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165)
and [§7.21.4, page 168](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168).

```sysml
private import ISQ::*;
private import VerificationCases::*;
part def Vehicle { attribute mass : MassValue; }
requirement def MassRequirement {
    subject vehicle : Vehicle;
    attribute massRequired : MassValue;
    require constraint { vehicle.mass <= massRequired }
}
requirement vehicleMassRequirement : MassRequirement;
verification def VehicleMassTest {
    subject testVehicle : Vehicle;
    objective { verify vehicleMassRequirement; }
    metadata VerificationMethod { kind = VerificationMethodKind::test; }
    return verdict : VerdictKind = PassIf(vehicleMassRequirement(testVehicle));
}
```

Condensed from [§7.24.2, page 176](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176)
and [A.10, page 686](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=686).

```sysml
part def Vehicle;
part def Person;
use case def 'Enter Vehicle' {
    subject vehicle : Vehicle;
    actor driver : Person;
}
use case def 'Provide Transportation' {
    subject vehicle : Vehicle;
    actor driver : Person;
    objective { doc /* Transport the driver to the destination. */ }
    include use case enter : 'Enter Vehicle' {
        subject :>> vehicle;
        actor :>> driver = 'Provide Transportation'::driver;
    }
}
```

Adapted from [§7.25.3, page 180](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=180).

## Status, issues and rationale: the Metadata Domain Library

The library's Modeling Metadata package holds metadata for the bookkeeping a requirement
carries: its status, its issues and the rationale for it
([§9.3.2, page 553](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553)).

| Metadata | Features | Means | § |
|---|---|---|---|
| `Issue` | `text` | An issue concerning the annotated element | [9.3.2.2.1, page 553](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553) |
| `Rationale` | `text` (required), `explanation` (optional, a reference to, for example, a trade study) | Why a choice about the element was made | [9.3.2.2.2, page 553](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553) |
| `Refinement` | annotates a dependency | The dependency is a refinement: its source is the more precise representation | [9.3.2.2.3, page 554](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554) |
| `StatusInfo` | `originator`, `owner`, `risk` (all optional), `status` (required) | The status of work on the element | [9.3.2.2.4, page 554](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554), [page 555](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555) |
| `StatusKind` | `open`, `tbd` (to be determined), `tbr` (to be resolved), `tbc` (to be confirmed), `done`, `closed` | The values of `status` | [9.3.2.2.5, page 555](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555) |
| Risk metadata | `Level`, a number from 0.0 to 1.0; `LevelEnum`, low, medium and high at 25%, 50% and 75% | Probability levels for assessing risk | [9.3.3, page 555](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=555), [page 556](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=556) |

How these become a requirement's status, notes and rationale link in a Markdown spec: the
[model-to-docs.md](model-to-docs.md) reference.

## Rules that trip people up

- A requirement's text is its `doc`; its ID is its short name, `<'1.1'>` ([7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165)).
- The effective constraint is an implication: if every assumption is true, every required constraint must be true ([7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165)).
- A requirement can only be satisfied by something that conforms to its subject's
  definition: a requirement on a `Vehicle` is satisfied by a usage defined by `Vehicle`
  ([7.21.1, page 161](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161)).
- The subject comes before every other parameter. An undeclared subject is `subj : Anything` ([7.21.2, page 166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166), [7.21.1, page 162](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=162)).
- A nested composite requirement is a required constraint of its container, and shares its subject unless it declares one ([7.21.2, page 167](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=167)).
- A requirement usage is a template use: redefine its attributes to bind values, as `massRequired = 2000[kg]` ([7.21.1, page 161](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161)).
- A plain requirement usage asserts nothing about any design. `satisfy` is an assert: it states the bound subject meets the requirement ([7.21.4, page 168](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168)).
- `satisfy` with no `by` inside a definition or usage means the container is the satisfier ([7.21.4, page 168](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168)).
- Actors and stakeholders are part usages, so they need part definitions ([7.21.2, page 166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166)).
- An analysis objective is about the result; a verification objective is about the subject ([7.23.2, page 172](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=172), [7.24.2, page 176](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176)).
- `verify` goes inside the objective, not in the case body ([7.24.2, page 176](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176)). The verification method is metadata: `VerificationMethod` with `inspect`, `analyze`, `demo` or `test` ([7.24.2, page 176](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176)). It is an attribute definition in the `VerificationCases` library, and its `kind` is `[1..*]`, so one case can name several methods ([9.2.17.2.6, page 537](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=537)).
- An included use case gets the container's subject by default, but its actors should be bound explicitly ([7.25.3, page 180](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=180)).
- A metadata usage must give a value to every feature of its definition ([7.27.1, page 189](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189)). With no `about`, it annotates its owning namespace ([7.27.2, page 192](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=192)).
- A metadata definition can limit what it annotates by subsetting `annotatedElement` with a metaclass type ([7.27.2, page 192](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=192)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Requirement (a text box) | Requirement definition or usage: a constraint, with `doc` as its text | [7.21.1, page 161](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=161) |
| Requirement id property | Short name `<'1.1'>` | [7.21.2, page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165) |
| Requirement status | `StatusInfo` metadata, its `status` a `StatusKind` | The library's metadata for the status of work on an element ([9.3.2.2.4, page 554](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554)) |
| Problem, open question | `Issue` metadata | The library's metadata for an issue concerning an element ([9.3.2.2.1, page 553](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=553)) |
| Satisfy dependency | Satisfy requirement usage | An assertion about a bound subject, not a trace line ([7.21.4, page 168](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=168)) |
| Verify dependency, test case | Verification case with `verify` in its objective | Returns a verdict ([7.24.1, page 173](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173)) |
| deriveReqt | Derivation connection from the domain library | [9.6.2.2.1, page 578](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=578) |
| refine | A dependency, specialized by a user-defined keyword. The library's `Refinement` metadata marks one | [7.3.1, page 51](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=51), [9.3.2.2.3, page 554](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=554) |
| Stereotype, tagged value | Metadata definition and its attributes; `#keyword` | [7.27, page 189](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=189) |
| Use case extend | No `extend` keyword; `include` only | [8.2.2.1.2, page 197](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=197) |
| Viewpoint (as a diagram type) | A kind of requirement whose subject is a view | [7.26.1, page 181](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=181) |

## Neighbours

- [v2-behavior.md](v2-behavior.md): constraints and calculations, which requirements and cases specialize.
- [v2-views.md](v2-views.md): viewpoints, concerns and metadata filters in views.
- [v2-language.md](v2-language.md): short names, `doc`, dependencies.

## Known issues in the spec

- §7.21.2 declares `constraint massLimit` with features `mass` and `massLimit`, then
  writes `massActual <= massRequired` ([page 165](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=165)).
- §7.21.2 says the subject must come before any other parameter, but the concern in
  §7.26.3, the concern in A.11 and the include in §7.25.3 declare stakeholders or actors
  with no subject; the pilot parser rejects them with "Subject must be first parameter"
  ([page 166](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=166), [page 185](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=185), [page 687](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=687), [page 180](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=180)).
- §7.25.2 sends `message of Drive from vehicle.drives`, but the subject declares no
  `drives` ([page 180](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=180)).
- §7.24.2 writes `VerificationMthodKind::test`; Table 22 omits a comma in the `kind`
  list ([page 176](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=176), [page 175](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=175)).
- §7.24.1 gives "Semantics, 8.3.24" (an abstract syntax clause) and §7.23.2 names the
  `AnalsysisCases` library ([page 173](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=173), [page 172](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=172)).
- A.8 shows `assume {assumedCargoMass<=500 [kg]}` in the figure and `>=` in the text;
  `enegineMassRequirement` is declared, `engineMassRequirement` used
  ([page 683](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=683), [page 684](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=684)).
- §7.25.1 points to 7.13 for messages, which are in 7.16
  ([page 177](https://www.omg.org/spec/SysML/2.0/Language/PDF#page=177)).
