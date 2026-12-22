# BPMN 2.0 XML

A `.bpmn` file has two parts in one `definitions` element. The semantic model says
what the process is. BPMN DI says where each shape and edge is drawn. Tools such as
bpmn.io, Camunda and Signavio read and write this format. Interchange is §15
([PDF page 505](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=505)), and DI is §12
([PDF page 397](https://www.omg.org/spec/BPMN/2.0.2/PDF#page=397)).

## Namespaces

| Prefix (usual) | URI | Holds |
|---|---|---|
| none, or `bpmn` | `http://www.omg.org/spec/BPMN/20100524/MODEL` | The semantic model: processes, tasks, flows |
| `bpmndi` | `http://www.omg.org/spec/BPMN/20100524/DI` | `BPMNDiagram`, `BPMNPlane`, `BPMNShape`, `BPMNEdge`, `BPMNLabel` |
| `dc` | `http://www.omg.org/spec/DD/20100524/DC` | `Bounds`, `Font` |
| `di` | `http://www.omg.org/spec/DD/20100524/DI` | `waypoint` |

The namespaces carry the date `20100524`, while the XSD files are published under
`20100501` (https://www.omg.org/spec/BPMN/20100501/BPMN20.xsd). Both are correct: one
is the namespace, the other the folder the files live in.

## The shape of a file

[example.bpmn](example.bpmn) is a complete file that validates against the XSD: a
start event, a User Task, an Exclusive Gateway with a condition and a default, two
Tasks and an end, with layout. Its skeleton:

```xml
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL"
             xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
             xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
             xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
             xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
             id="defs" targetNamespace="https://example.com/bpmn">
  <process id="approve" isExecutable="false">
    <startEvent id="start"/>
    <exclusiveGateway id="ok" default="toReject"/>
    <sequenceFlow id="toShip" sourceRef="ok" targetRef="ship">
      <conditionExpression xsi:type="tFormalExpression">approved</conditionExpression>
    </sequenceFlow>
    ...
  </process>
  <bpmndi:BPMNDiagram id="diagram">
    <bpmndi:BPMNPlane bpmnElement="approve">
      <bpmndi:BPMNShape bpmnElement="start"><dc:Bounds x="100" y="142" width="36" height="36"/></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge bpmnElement="toShip"><di:waypoint x="370" y="135"/><di:waypoint x="450" y="100"/></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</definitions>
```

What to know when writing one:

- **Every element has an `id`**, and references use ids: `sourceRef`, `targetRef`,
  `attachedToRef`, `default`, `processRef`, `bpmnElement`. Ids must be XML NCNames, so
  they can't start with a digit.
- **Flows are siblings of the nodes they connect**, inside the same `process` or
  `subProcess`. A flow from a `subProcess`'s inner task to an outer one is the
  boundary-crossing mistake in XML form.
- **A Collaboration** holds `participant` elements (with `processRef`) and the
  `messageFlow`s. The plane of a diagram that has Pools points at the
  `collaboration`, not at a process.
- **`incoming` and `outgoing` child elements** on flow nodes are optional, but
  redundant with the flows' `sourceRef` and `targetRef`. If you write them, keep the
  two in agreement.
- **Event definitions are child elements**: `<boundaryEvent attachedToRef="a"
  cancelActivity="false"><timerEventDefinition><timeDuration
  xsi:type="tFormalExpression">PT4H</timeDuration></timerEventDefinition></boundaryEvent>`.
- **Expressions** are `xsi:type="tFormalExpression"` elements. Their language defaults
  to XPath. Engines often accept their own (JUEL, FEEL) via `language`.
- **Element order matters** to the XSD inside some elements, for example
  `documentation` and `extensionElements` come first. If validation complains about
  "not expected", check the order.
- **DI attributes that change the drawing**: `isExpanded` (Sub-Processes, on the
  shape), `isHorizontal` (Pools and Lanes), `isMarkerVisible` (Exclusive Gateway `X`),
  `isMessageVisible` (envelope on a Message Flow), `participantBandKind`
  (choreography bands).
- **Vendor data** goes in `extensionElements` under the vendor's namespace (§8.3.3).
  Camunda, Zeebe and Signavio attributes are extensions, not BPMN.

## Check a file

The XML Schema checks syntax only: it accepts a `targetRef` that names nothing, and a
Sequence Flow from one Pool into another. `scripts/check.py` checks those as well.
Run it from this skill's folder, with your own file in place of the example. The
second command needs lxml:

```
python3 scripts/check.py references/example.bpmn
python3 scripts/check.py --strict --xsd references/example.bpmn
```

| Option | Adds |
|---|---|
| (none) | Standard library only. Dangling references, flows crossing a Pool or process level, Message Flows inside one Pool or into a Gateway, Start Events with incoming flows, End Events with outgoing ones, non-interrupting Error/Cancel/Compensation, Cancel outside a Transaction, Event-Based Gateway rules, a `default` that isn't outgoing, unmatched Links, missing or dangling DI |
| `--xsd` | Validation against OMG's XSD. Needs `pip install lxml`. The XSDs are downloaded once to `$BPMN_SPEC_DIR/xsd` (default `~/.cache/bpmn-spec/xsd`) |
| `--strict` | Notes on what an engine would need settled: Activities merging several flows with no Gateway, and Exclusive/Inclusive Gateways whose outgoing flows have no condition and are not the default. These are always on for processes with `isExecutable="true"` |

It reports no errors on any of the 22 reference models in the OMG Model Interchange
Working Group's test suite
([bpmn-miwg-test-suite/Reference](https://github.com/bpmn-miwg/bpmn-miwg-test-suite/tree/master/Reference)).
Those models are also good examples of correct XML for every element.
