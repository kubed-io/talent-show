#!/usr/bin/env python3
"""Check a BPMN 2.0 XML file for the mistakes the XML Schema lets through.

    check.py FILE.bpmn [FILE.bpmn ...]   structural checks, standard library only
    check.py --xsd FILE.bpmn             also validate against OMG's XSD (needs lxml)
    check.py --strict FILE.bpmn          also notes what an engine would need settled

Errors break a rule of the spec. Warnings are legal but usually unintended. Notes
(--strict) are fine in a descriptive diagram and worth a look in one that runs.
Exits 1 if any file has an error.
"""

import argparse
import os
import sys
import urllib.request
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

MODEL = "http://www.omg.org/spec/BPMN/20100524/MODEL"
BPMNDI = "http://www.omg.org/spec/BPMN/20100524/DI"
XSD_BASE = "https://www.omg.org/spec/BPMN/20100501/"
XSD_FILES = ["BPMN20.xsd", "Semantic.xsd", "BPMNDI.xsd", "DC.xsd", "DI.xsd"]
CACHE = Path(os.environ.get("BPMN_SPEC_DIR", Path.home() / ".cache" / "bpmn-spec"))

SCOPES = {"process", "subProcess", "adHocSubProcess", "transaction", "choreography", "subChoreography"}
GATEWAYS = {"exclusiveGateway", "inclusiveGateway", "parallelGateway", "complexGateway", "eventBasedGateway"}
ACTIVITIES = {
    "task", "serviceTask", "sendTask", "receiveTask", "userTask", "manualTask", "businessRuleTask",
    "scriptTask", "subProcess", "adHocSubProcess", "transaction", "callActivity",
}
EVENTS = {"startEvent", "endEvent", "intermediateCatchEvent", "intermediateThrowEvent", "boundaryEvent"}
FLOW_NODES = GATEWAYS | ACTIVITIES | EVENTS
ALWAYS_INTERRUPTING = {"errorEventDefinition", "cancelEventDefinition", "compensateEventDefinition"}


def local(tag):
    return tag.rsplit("}", 1)[-1]


def definitions(el):
    return {local(c.tag) for c in el if local(c.tag).endswith("EventDefinition")}


class Checker:
    def __init__(self, path, strict=False):
        self.path, self.strict = path, strict
        self.errors, self.warnings, self.notes = [], [], []
        self.root = ET.parse(path).getroot()
        self.by_id, self.parent = {}, {}
        for p in self.root.iter():
            for c in p:
                self.parent[c] = p
            if p.get("id"):
                self.by_id[p.get("id")] = p
        self.incoming, self.outgoing = defaultdict(list), defaultdict(list)
        for f in self.all("sequenceFlow"):
            self.outgoing[f.get("sourceRef")].append(f)
            self.incoming[f.get("targetRef")].append(f)

    def all(self, name):
        return [e for e in self.root.iter() if local(e.tag) == name and e.tag.startswith("{" + MODEL)]

    def error(self, el, msg):
        self.errors.append(f"{el.get('id') or local(el.tag)}: {msg}")

    def warn(self, el, msg):
        self.warnings.append(f"{el.get('id') or local(el.tag)}: {msg}")

    def note(self, el, msg):
        self.notes.append(f"{el.get('id') or local(el.tag)}: {msg}")

    def scope(self, el):
        p = self.parent.get(el)
        while p is not None and local(p.tag) not in SCOPES:
            p = self.parent.get(p)
        return p

    def ref(self, el, attr):
        target = el.get(attr)
        if target is None:
            return None
        found = self.by_id.get(target.split(":")[-1])
        if found is None:
            self.error(el, f"{attr}={target!r} names no element in this file")
        return found

    def participant_of(self, el):
        """The participant (Pool) an element belongs to, or None."""
        if local(el.tag) == "participant":
            return el
        top = el
        while self.scope(top) is not None:
            top = self.scope(top)
        if local(top.tag) != "process":
            return None
        for p in self.all("participant"):
            if (p.get("processRef") or "").split(":")[-1] == top.get("id"):
                return p
        return None

    def run(self):
        self.sequence_flows()
        self.message_flows()
        self.events()
        self.gateways()
        self.links()
        self.diagram()
        return self

    def sequence_flows(self):
        for f in self.all("sequenceFlow"):
            src, tgt = self.ref(f, "sourceRef"), self.ref(f, "targetRef")
            for end in (src, tgt):
                if end is not None and self.scope(end) is not self.scope(f):
                    self.error(f, f"Sequence Flow leaves its process level to reach {end.get('id')} "
                                  "(it can't cross a Pool or Sub-Process boundary, §7.6.1)")

    def message_flows(self):
        for f in self.all("messageFlow"):
            ends = [self.ref(f, "sourceRef"), self.ref(f, "targetRef")]
            if None in ends:
                continue
            for end in ends:
                if local(end.tag) in GATEWAYS or local(end.tag) == "lane":
                    self.error(f, f"Message Flow touches {local(end.tag)} {end.get('id')} (§7.6.2)")
            pools = [self.participant_of(e) for e in ends]
            if None in pools:
                self.warn(f, "can't tell which Pool each end of this Message Flow is in")
            elif pools[0] is pools[1]:
                self.error(f, f"Message Flow stays inside Pool {pools[0].get('id')}: use a Sequence Flow (§9.4)")

    def events(self):
        for e in self.all("startEvent"):
            if self.incoming[e.get("id")]:
                self.error(e, "Start Event has an incoming Sequence Flow (§10.5.2)")
        for e in self.all("endEvent"):
            if self.outgoing[e.get("id")]:
                self.error(e, "End Event has an outgoing Sequence Flow (§10.5.3)")
            if "cancelEventDefinition" in definitions(e) and local(self.scope(e).tag) != "transaction":
                self.error(e, "Cancel End Event outside a Transaction (§10.3.5)")
        for e in self.all("boundaryEvent"):
            host = self.ref(e, "attachedToRef")
            defs = definitions(e)
            if e.get("cancelActivity") == "false" and defs & ALWAYS_INTERRUPTING:
                self.error(e, f"{', '.join(sorted(defs & ALWAYS_INTERRUPTING))} can't be non-interrupting (§10.5.4)")
            if "cancelEventDefinition" in defs and host is not None and local(host.tag) != "transaction":
                self.error(e, "Cancel boundary event on something other than a Transaction (§10.3.5)")
            if "compensateEventDefinition" in defs and self.outgoing[e.get("id")]:
                self.error(e, "compensation boundary event has an outgoing Sequence Flow: "
                              "link the handler with an Association (§10.7)")

    def gateways(self):
        for g in (e for name in GATEWAYS for e in self.all(name)):
            gid, outs = g.get("id"), self.outgoing[g.get("id")]
            if len(self.incoming[gid]) < 2 and len(outs) < 2:
                self.warn(g, "Gateway neither splits nor merges (§10.6.1)")
            default = g.get("default")
            if default and default not in {f.get("id") for f in outs}:
                self.error(g, f"default={default!r} is not one of its outgoing flows")
            kind = local(g.tag)
            if kind == "eventBasedGateway":
                targets = [self.by_id.get(f.get("targetRef")) for f in outs]
                for f in outs:
                    if f.find(f"{{{MODEL}}}conditionExpression") is not None:
                        self.error(f, "flow out of an Event-Based Gateway has a condition (§10.6.6)")
                kinds = {local(t.tag) for t in targets if t is not None}
                wrong = kinds - {"intermediateCatchEvent", "receiveTask"}
                if wrong:
                    self.error(g, f"Event-Based Gateway leads to {', '.join(sorted(wrong))}: only catch events "
                                  "or Receive Tasks (§10.6.6)")
                messages = any("messageEventDefinition" in definitions(t) for t in targets if t is not None)
                if messages and "receiveTask" in kinds:
                    self.error(g, "Event-Based Gateway mixes Message events and Receive Tasks (§10.6.6)")
            elif kind in {"exclusiveGateway", "inclusiveGateway"} and len(outs) > 1:
                bare = [f for f in outs if f.find(f"{{{MODEL}}}conditionExpression") is None
                        and f.get("id") != default]
                executable = self.scope(g) is not None and self.scope(g).get("isExecutable") == "true"
                if len(bare) > 1 and (executable or self.strict):
                    self.warn(g, f"{len(bare)} outgoing flows with neither a condition nor default status: "
                                 "fine in a sketch, ambiguous to run")
        for a in (e for name in ACTIVITIES for e in self.all(name)):
            if len(self.incoming[a.get("id")]) > 1:
                self.note(a, f"{len(self.incoming[a.get('id')])} incoming flows and no Gateway: it runs "
                             "once per token. Fine for alternative paths; parallel ones need a join (§10.3)")

    def links(self):
        catches, throws = defaultdict(list), defaultdict(list)
        for kind, bucket in (("intermediateCatchEvent", catches), ("intermediateThrowEvent", throws)):
            for e in self.all(kind):
                for d in e:
                    if local(d.tag) == "linkEventDefinition":
                        bucket[(self.scope(e), d.get("name") or e.get("name"))].append(e)
        for key, events in catches.items():
            if len(events) > 1:
                self.error(events[1], f"two catching Link events named {key[1]!r} in one process level")
        for key, events in throws.items():
            if key not in catches:
                self.error(events[0], f"no catching Link named {key[1]!r} at this process level (§10.5.4)")

    def diagram(self):
        shown = set()
        for el in self.root.iter():
            if el.tag in (f"{{{BPMNDI}}}BPMNShape", f"{{{BPMNDI}}}BPMNEdge", f"{{{BPMNDI}}}BPMNPlane"):
                target = (el.get("bpmnElement") or "").split(":")[-1]
                if target and target not in self.by_id:
                    self.error(el, f"bpmnElement={target!r} names no element in this file")
                shown.add(target)
        if not shown:
            self.warnings.append("no BPMN DI: tools will open this with no layout, or lay it out themselves")
            return
        drawable = [e for e in self.root.iter() if local(e.tag) in FLOW_NODES | {"sequenceFlow", "messageFlow"}
                    and e.tag.startswith("{" + MODEL)]
        missing = [e.get("id") for e in drawable if e.get("id") not in shown]
        if missing:
            self.warnings.append(f"{len(missing)} elements have no shape or edge in any diagram: "
                                 f"{', '.join(missing[:8])}{' …' if len(missing) > 8 else ''}")


def xsd_errors(path):
    try:
        from lxml import etree
    except ImportError:
        return ["--xsd needs lxml: pip install lxml"]
    folder = CACHE / "xsd"
    folder.mkdir(parents=True, exist_ok=True)
    for name in XSD_FILES:
        if not (folder / name).exists():
            req = urllib.request.Request(XSD_BASE + name, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64)"})
            with urllib.request.urlopen(req) as resp:
                (folder / name).write_bytes(resp.read())
    schema = etree.XMLSchema(etree.parse(str(folder / "BPMN20.xsd")))
    if schema.validate(etree.parse(str(path))):
        return []
    return [f"line {e.line}: {e.message}" for e in schema.error_log]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--xsd", action="store_true", help="also validate against OMG's XML Schema")
    ap.add_argument("--strict", action="store_true", help="also print notes")
    args = ap.parse_args()
    failed = False
    for path in args.files:
        c = Checker(path, args.strict).run()
        schema = xsd_errors(path) if args.xsd else []
        failed |= bool(c.errors or schema)
        print(f"{path}: {len(schema) + len(c.errors)} errors, {len(c.warnings)} warnings")
        for line in schema:
            print(f"  XSD  {line}")
        for line in c.errors:
            print(f"  ERR  {line}")
        for line in c.warnings:
            print(f"  warn {line}")
        for line in c.notes if args.strict else []:
            print(f"  note {line}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
