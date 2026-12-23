# Profile diagram

Defines a profile: stereotypes that extend UML metaclasses, their properties (tagged
values), and the profile's imports. Also shows which profiles a package applies. Reach for
it to adapt UML to a platform or domain without changing the metamodel. Annex A files it
under clause 12 Packages and gives it no frame kind; a Profile is a kind of Package
([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726),
[727](https://www.omg.org/spec/UML/2.5.1/PDF#page=727),
[12.4.7](https://www.omg.org/spec/UML/2.5.1/PDF#page=320)).

## In the spec

| § | Title | Page |
|---|---|---|
| 12.3 | Profiles | [294](https://www.omg.org/spec/UML/2.5.1/PDF#page=294) |
| 12.3.3.1 | Profiles (filtering, profile contents) | [295](https://www.omg.org/spec/UML/2.5.1/PDF#page=295) |
| 12.3.3.3 | ProfileApplication | [301](https://www.omg.org/spec/UML/2.5.1/PDF#page=301) |
| 12.3.3.4 | Stereotypes | [301](https://www.omg.org/spec/UML/2.5.1/PDF#page=301) |
| 12.3.3.6 | Extensions | [302](https://www.omg.org/spec/UML/2.5.1/PDF#page=302) |
| 12.3.3.7 | ExtensionEnd | [304](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| 12.3.4 | Notation | [304](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| 12.3.5 | Examples | [306](https://www.omg.org/spec/UML/2.5.1/PDF#page=306) |
| 12.4.9 | Stereotype [Class] (constraints) | [322](https://www.omg.org/spec/UML/2.5.1/PDF#page=322) |
| 22 | Standard Profile | [721](https://www.omg.org/spec/UML/2.5.1/PDF#page=721) |
| Annex C | Keywords | [787](https://www.omg.org/spec/UML/2.5.1/PDF#page=787) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Profile | Package folder with `«profile»` | A restricted metamodel extension, grouped as a package | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Stereotype | Class rectangle with `«stereotype»`; attributes are its properties | A limited metaclass, used only together with the metaclass it extends | [12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302), [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Metaclass | Class rectangle with the metaclass name (e.g. `Component`); `«Metaclass»` optional | The UML metaclass being extended | [12.3.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=306), [11.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=237) |
| Stereotype property | Attribute of the stereotype | Traditionally a tag definition; its value on an element is a tagged value | [12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302) |
| Profile-defined type | Class, DataType, Enumeration etc. inside the profile | Usable only to type stereotype properties | [12.3.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=296) |
| Icon | Image owned by the stereotype | May replace or decorate the element's shape where the stereotype is applied | [12.3.4.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=305) |
| Applied stereotype | `«Name»` above or before the element's name; several as `«A, B»`; next to a keyword: `«interface» «Clock»` | This element carries an instance of the stereotype | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Tagged values | `{name = value; other = v1, v2}` above or before the name; or a compartment headed `«Name»`; or a comment | Values of the applied stereotype's properties | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=305) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Extension | Solid line from stereotype to metaclass, filled triangle at the metaclass. No navigability arrows | Elements of that metaclass may carry the stereotype | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Required extension | Extension with `{required}` (or multiplicity `1` on the stereotype end) | Every such element must carry the stereotype once the profile is applied | [12.3.3.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=302), [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Generalization | Hollow triangle, between stereotypes only | A stereotype specializing another | [12.4.9.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=322) |
| Association | Solid line, binary only, from a stereotype | A stereotype property typed by another class | [12.3.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=297) |
| ProfileApplication | Dashed arrow, open head, package to profile, `«apply»`; `«strict»` if `isStrict` | The package may use the profile's stereotypes | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Metaclass / metamodel reference | Import arrow with `«reference»` | Which metaclasses the profile makes available | [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304) |
| Import | `«import»` / `«access»` from the profile | Reuses types or stereotypes from other packages | [12.3.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=307) |

## Rules that trip people up

- Extension is not Generalization. A stereotype extends a metaclass by a kind of association, drawn with a filled triangle; the hollow triangle is wrong here ([12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302), [12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304)).
- Defining a stereotype (`«stereotype»` box plus Extension) is not applying it (`«Name»` on a model element). Applying needs the profile applied to the element's package ([12.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=301)).
- A profile cannot remove UML's constraints; it can only add its own ([12.3.1.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=294)).
- Applying a profile does not change the model. Unapplying it deletes the stereotype instances and leaves the UML elements intact ([12.3.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=295), [12.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=301)).
- The same stereotype is never applied twice to one element ([12.3.3.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=303)).
- A stereotype extending several metaclasses applies to one element of one of them at a time ([12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=301)).
- Stereotypes may generalize only stereotypes, and take part only in binary associations ([12.4.9.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=322)).
- Profile-defined classes and data types cannot type elements in the user model. Put shared types in a separate package and import it in both ([12.3.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=296), [12.3.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=307)).
- A composite stereotype property cannot be typed by a stereotype or a metaclass ([12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302)).
- Model elements cannot refer to stereotype instances or their values; the profile must stay removable ([12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302)).
- Metaclass filtering only takes effect when the profile is applied with `«strict»` ([12.3.3.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=296)).
- Stereotype names match case-insensitively. Lower-case applications of upper-case stereotypes are valid but "stylistically obsolete" ([12.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=304), [305](https://www.omg.org/spec/UML/2.5.1/PDF#page=305)).
- A stereotype name should not clash with a keyword of the element it extends ([12.4.9.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=322)).
- Not everything in guillemets is a stereotype: keywords such as `«interface»` use them too ([Annex C](https://www.omg.org/spec/UML/2.5.1/PDF#page=787)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Stereotype (for `«interface»`, `«import»`) | Keyword | Keywords are reserved words of UML; stereotypes come from profiles ([Annex C](https://www.omg.org/spec/UML/2.5.1/PDF#page=787)) |
| Tag definition / tagged value | Stereotype property / its value | The older names survive as "traditionally" in 12.3.3.4 ([302](https://www.omg.org/spec/UML/2.5.1/PDF#page=302)) |
| Inherits from the metaclass | Extends the metaclass | Extension, not Generalization ([12.3.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=302)) |
| Uses the profile | Applies the profile | ProfileApplication, `«apply»` ([12.3.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=301)) |
| `<<name>>` | `«name»` | Double angle brackets are a fallback only when guillemets are not available ([Annex C](https://www.omg.org/spec/UML/2.5.1/PDF#page=787)) |

## Traceability stereotypes

Three stereotypes of the Standard Profile link elements across levels or models. Each applies to
an Abstraction, drawn as a dependency from client to supplier ([class.md](class.md)), and every
conforming tool must support them ([§22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=721)).

| Stereotype | Client → supplier means | § |
|---|---|---|
| «Trace» | The same concept in two models. For tracking requirements and changes. Its direction "can often be ignored" and its mapping is rarely computable | [Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=724) |
| «Refine» | The client is the supplier at another semantic level, such as design refining analysis | [Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=723) |
| «Derive» | The client can be computed from the supplier | [Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=722) |

Two models of one system may be linked by «Refine» and «Trace». Neither link changes either
model; they record refinements and cross-references
([§12.2.3.11](https://www.omg.org/spec/UML/2.5.1/PDF#page=289), [290](https://www.omg.org/spec/UML/2.5.1/PDF#page=290)).

«satisfy» and «verify» are not UML. They come from SysML: the [sysml](modeling:sysml) skill's
`references/v1-requirements.md`. In a plain UML model, use «Trace».

## Known issues in the spec

- Profile imports. 12.3.3.1 says that when profile P1 imports P2 the references are combined "at the P1 level" ([296](https://www.omg.org/spec/UML/2.5.1/PDF#page=296)); 12.3.3.2 repeats the sentence with "at the P2 level" ([301](https://www.omg.org/spec/UML/2.5.1/PDF#page=301)). P1, the importer, is the one that makes sense.
- Keyword case. 12.3.4 gives the keyword as `«stereotype»` ([304](https://www.omg.org/spec/UML/2.5.1/PDF#page=304)); Table C.1 lists it as `Stereotype` ([790](https://www.omg.org/spec/UML/2.5.1/PDF#page=790)).

## Neighbours

- [package.md](package.md): package notation, imports and `«reference»`'s base.
- [class.md](class.md): stereotypes are classes; their properties follow attribute notation.
- [component.md](component.md), [deployment.md](deployment.md): where the Standard Profile's stereotypes are most often applied.
