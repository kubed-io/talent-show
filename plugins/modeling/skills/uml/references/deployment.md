# Deployment diagram

Shows the execution architecture: nodes (devices and execution environments), the
communication paths between them, and the artifacts deployed on them. Reach for it to say
what runs where, at type level (kinds of server) or instance level (particular servers).
Annex A gives the frame kind `deployment`, short form `dep`
([PDF page 726](https://www.omg.org/spec/UML/2.5.1/PDF#page=726)).

## In the spec

| § | Title | Page |
|---|---|---|
| 19.1 | Summary | [695](https://www.omg.org/spec/UML/2.5.1/PDF#page=695) |
| 19.2 | Deployments (Deployment, DeploymentSpecification) | [695](https://www.omg.org/spec/UML/2.5.1/PDF#page=695) |
| 19.2.4 | Notation | [696](https://www.omg.org/spec/UML/2.5.1/PDF#page=696) |
| 19.3 | Artifacts (Artifact, Manifestation) | [698](https://www.omg.org/spec/UML/2.5.1/PDF#page=698) |
| 19.4 | Nodes (Node, Device, ExecutionEnvironment, CommunicationPath) | [699](https://www.omg.org/spec/UML/2.5.1/PDF#page=699) |
| 19.5 | Classifier Descriptions | [702](https://www.omg.org/spec/UML/2.5.1/PDF#page=702) |
| 22.3 | Standard Stereotypes (`«File»`, `«Executable»`, `«Library»`, `«Script»`, `«Source»`, `«Document»`) | [721](https://www.omg.org/spec/UML/2.5.1/PDF#page=721) |
| Annex A | Diagrams | [725](https://www.omg.org/spec/UML/2.5.1/PDF#page=725) |

## Elements

| Element | Drawn as | Means | § |
|---|---|---|---|
| Node | Perspective cube (3D box) with the name | A computational resource artifacts can be deployed to | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696), [19.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=700) |
| Node instance | Cube with `name : Node` underlined (or `: Node`) | A particular machine or environment | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696), [19.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=701) |
| Device | Cube with `«device»` | Physical hardware with processing capability | [19.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=700) |
| ExecutionEnvironment | Cube with `«executionEnvironment»`, usually nested in a device | Software that hosts components: an OS, a container, a database system | [19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700), [19.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=700) |
| Artifact | Class rectangle with `«artifact»`, or a document icon | A physical piece of information: file, script, executable, table, message | [19.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=698), [19.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=699) |
| Artifact instance | Same, name underlined (the underline may be dropped) | A particular copy deployed somewhere | [19.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=699) |
| DeploymentSpecification | Rectangle with `«deployment spec»`, attributes such as `deploymentLocation`, `executionLocation` | Execution parameters for a component artifact on a node | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696), [19.5.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=704) |
| Deployed list | Artifact names listed inside the cube | Same as drawing the deployments | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696) |

## Relationships

| Relationship | Drawn as | Means | § |
|---|---|---|---|
| Deployment | Artifact drawn inside the node; or a dashed arrow `«deploy»` from artifact to node | The artifact is allocated to that target | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696), [19.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=701) |
| Manifestation | Dashed arrow, open head, `«manifest»`, from artifact to the element | The artifact is the physical rendering of that element (often a component) | [19.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=699) |
| CommunicationPath | Solid line like an association, multiplicities allowed | The nodes can exchange signals and messages | [19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700), [19.4.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=701) |
| Node nesting | Cube inside a cube, or a composition | A node made of nodes; an environment hosted on a device | [19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700) |
| Deployment spec attachment | Dependency arrow from the spec to the deployed artifact, or the spec inside the deployment | The spec configures that deployment | [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696) |
| Dependency | Dashed arrow between artifacts | One artifact needs another | [19.2.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=696) |

## Rules that trip people up

- A Deployment allocates an artifact (or artifact instance) to a target. A component reaches a node through an artifact that manifests it ([19.3.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=699), [19.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=703)).
- Manifestation and deployment are different arrows: `«manifest»` goes from artifact to model element, `«deploy»` from artifact to node ([19.3.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=699), [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)).
- A node's internal structure may hold only nodes. Artifacts go in by deployment, not as parts ([19.5.10](https://www.omg.org/spec/UML/2.5.1/PDF#page=707)).
- A DeploymentSpecification applies only when the target is an ExecutionEnvironment, and what it configures must be components ([19.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=695), [19.5.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=704)).
- Both ends of a CommunicationPath are deployment targets (nodes, parts or instances), never artifacts ([19.5.2](https://www.omg.org/spec/UML/2.5.1/PDF#page=703)).
- Device means physical hardware. Software that hosts components is an ExecutionEnvironment ([19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700)).
- Type level and instance level are different diagrams in meaning. Underline names at instance level ([19.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=696), [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)).
- A part (a composite property) or an instance specification can also be a deployment target ([19.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)).
- A node's deployed elements are derived: whatever its deployed artifacts manifest ([19.5.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=705)).
- No `«deploy»` label is needed when the artifact is drawn inside the node ([19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)).

## Words people misuse

| Word people use | Say | Why |
|---|---|---|
| Server, host (as a shape name) | Node, Device or ExecutionEnvironment | Pick by what it is: hardware is a Device, hosting software an ExecutionEnvironment ([19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700)) |
| Deploy a component | Deploy an artifact that manifests the component | Only artifacts are deployed ([19.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=703)) |
| Package (for a jar, image or archive) | Artifact, optionally `«File»`, `«Executable»` or `«Library»` | A Package is a namespace, not a file ([Table 22.1](https://www.omg.org/spec/UML/2.5.1/PDF#page=722)) |
| Network link, connection | CommunicationPath | An association between deployment targets ([19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700)) |
| Config file | Artifact, or a DeploymentSpecification when it parameterizes a component's execution | A deployment descriptor is the artifact that reifies a deployment spec ([19.5.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=704)) |

## Known issues in the spec

- Direction of Deployment. The metamodel makes the node the client (`location` subsets `Dependency::client`) and the artifact the supplier ([19.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=704)). A dependency arrow runs from client to supplier ([7.7.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=81)), yet the notation says deployment arrows usually run from artifact to node ([19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)). Draw artifact to node, as the examples do ([19.4.5](https://www.omg.org/spec/UML/2.5.1/PDF#page=701)).
- What is deployed. The metamodel deploys only DeployedArtifacts: artifacts or instance specifications ([19.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=703), [19.5.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=704)). The Nodes text speaks of components being deployed to execution environments ([19.4.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=700)). Model it as an artifact that manifests the component.
- Names. The text says "DeployedTarget" and "DeploymentArtifact" ([19.2.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=695), [19.2.4](https://www.omg.org/spec/UML/2.5.1/PDF#page=696)); the metaclasses are DeploymentTarget and DeployedArtifact ([19.5.3](https://www.omg.org/spec/UML/2.5.1/PDF#page=703), [19.5.6](https://www.omg.org/spec/UML/2.5.1/PDF#page=705)).

## Tools

| Tool | Page |
|---|---|
| draw.io | [drawio › diagram-types › uml-deployment](skill://drawio/diagram-types/references/uml-deployment.md): shapes, styles and layout in draw.io |

## Neighbours

- [component.md](component.md): the components that artifacts manifest.
- [composite-structure.md](composite-structure.md): nested node structure and parts.
- [object.md](object.md): instance-level notation, shared with node and artifact instances.
