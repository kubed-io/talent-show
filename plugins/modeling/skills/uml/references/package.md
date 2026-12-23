# Package diagram

Shows packages and models, what they contain, and the imports, merges and dependencies
between them. Reach for it to lay out how a model or code base is split into namespaces.
Annex A gives the frame kind `package`, short form `pkg`
([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 7.4 | Namespaces (names, ElementImport, PackageImport) | [69](https://www.omg.org/spec/UML/2.5.1/PDF#page=69) |
| 7.4.4 | Notation (imports) | [71](https://www.omg.org/spec/UML/2.5.1/PDF#page=71) |
| 7.7 | Dependencies | [79](https://www.omg.org/spec/UML/2.5.1/PDF#page=79) |
| 12.2 | Packages (Package, PackageMerge, Model) | [283](https://www.omg.org/spec/UML/2.5.1/PDF#page=283) |
| 12.2.3.2 | PackageMerge | [284](https://www.omg.org/spec/UML/2.5.1/PDF#page=284) |
| 12.2.3.11 | Model | [289](https://www.omg.org/spec/UML/2.5.1/PDF#page=289) |
| 12.2.4 | Notation | [290](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| 22.3 | Standard Stereotypes (`«Framework»`, `«ModelLibrary»`, `«SystemModel»`) | [721](https://www.omg.org/spec/UML/2.5.1/PDF#page=721) |
| Annex A | Diagrams | [725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Package | Folder: large rectangle with a small tab on the top left. Name in the body if members are hidden, in the tab if they are shown | A namespace that owns its packaged elements | [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Member shown inside | Element symbols inside the large rectangle | The package owns them | [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Member shown outside | Lines from the package to its members, with a circled plus at the package end | Same ownership, drawn outside the folder | [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Member visibility | `+` public or `-` private before the name | Packaged elements have no protected or package visibility | [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Package URI | `{uri = <uri>}` after the name | A unique identifier; need not resolve | [12.2.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=284), [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Model | Folder with a small triangle in the upper right (or by the name in the tab), or `«model»` | A complete description of a system from one viewpoint | [12.2.3.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=289), [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=291) |
| System model | Model with `«SystemModel»` | Holds several models of one system, and the relationships and constraints between their elements | [Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724) |
| Model library | Package with `«ModelLibrary»` | Elements meant for reuse by other packages, like a class library | [Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=723) |
| Qualified name | `Outer::Inner::Element` | Names an element through its namespaces | [7.4.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=70) |
| Package template | Folder with a dashed parameter rectangle | A package bound with `«bind»` | [7.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=68), [7.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=72) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| PackageImport, public | Dashed arrow, open head, from importer to package, `«import»` | Adds the package's public members' names; they become public members of the importer | [7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71) |
| PackageImport, private | Same arrow with `«access»` | Adds the names for use inside the importer only | [7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71) |
| ElementImport | Same arrow to one element, `«import»` or `«access»`, optional alias; `«element import»` when the target is a package | Adds one element's name, optionally under an alias | [7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71) |
| Import, textual | `{import Q::P}`, `{access Q::P}`, `{element import Q::E as A}` under the importer's name | Same as the arrows | [7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71) |
| PackageMerge | Dashed arrow, open head, from receiving to merged package, `«merge»` | The receiving package's contents are combined with the merged package's | [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |
| Dependency | Dashed arrow, open head, client to supplier, optional keyword | Something in the client needs the supplier | [7.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=81) |
| Abstraction between models | Dependency with `«Refine»` or `«Trace»` | One model refines or traces to another | [12.2.3.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=290) |

## Rules that trip people up

- `«import»` is public and re-exports: a package that imports the importer gets those names too. `«access»` is private and does not ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=71), [7.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=71)).
- Every element has exactly one owner, except a model's top-level packages. Define an element
  once and refer to it by name everywhere else ([7.2.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=64)).
- Two members of one namespace must be distinguishable: different names, or the same name on
  unrelated metaclasses. Operations are told apart by signature instead
  ([7.4.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=70)).
- Import adds names; it does not copy or own elements. Ownership is only by nesting ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=70), [12.2.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=283)).
- If an imported name clashes with an owned one, or two imports clash, the name is not imported and must be qualified ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=71)).
- An ElementImport wins over a PackageImport of the same element. An import hides an outer name of the same spelling ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=70)).
- A namespace cannot import itself or its own members, so an alias cannot be made at home ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=71)).
- Merge is not import. After a merge, a reference to `P2::A` means the merged result. A package that imports `P1` still sees the unmerged `P1::A` ([12.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=284)).
- The merge arrow points from the receiving package to the merged one. A package may not merge itself, directly or indirectly ([12.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=284), [12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)).
- Merge does not change the stored model. A model with merges and the same model with them expanded mean the same ([12.2.3.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=284), [285](https://www.omg.org/spec/UML/2.5.1/PDF#page=285)).
- A package diagram need not show every member ([12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)).
- Packaged elements are `+` or `-` only. `#` and `~` are not allowed there ([12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Folder, module | Package | The folder is only the package's shape ([12.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)) |
| Subsystem (drawn as a package) | Component with `«Subsystem»` | In UML 2.5 `«Subsystem»` applies to Component ([Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724), [11.6.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=252)) |
| Include (a package) | Import or merge | Import adds names; merge combines contents. `«include»` is a use case relationship ([Annex C](https://www.omg.org/spec/UML/2.5.1/PDF#page=789)) |
| Depends on (for import) | PackageImport or ElementImport | Both are directed relationships with their own keywords, not plain Dependencies ([7.4.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=70)) |
| Model (any package) | Package, unless it describes the whole system from one viewpoint | A Model claims completeness for its viewpoint ([12.2.3.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)) |

## Neighbours

- [class.md](class.md): the classifiers that usually fill packages.
- [profile.md](profile.md): a Profile is a Package; applying one uses `«apply»`.
- [component.md](component.md): a Component also acts as a namespace for what realizes it.
