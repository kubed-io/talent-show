"""Print what a draw.io file says, page by page, as text: the cheap way to read a diagram.

usage: python3 outline.py <file.drawio | page.xml> [page name]

For each page: its name and id, the kind of diagram its shapes suggest (a page in the
diagram-types skill), then every shape's label, nested inside its pool, lane or container, in
reading order, with its spec IDs, link and tooltip if it has them, as in "Review  <spec PROC-3,
RULE-2>". Then the edges, as "source -> target: label". An unlabelled node is named by its kind and
a labelled neighbour, such as "event-based gateway after Output?". A key or legend is marked as
one. A shape with no label that nothing connects to, such as a sample line in a key, is left out.
Compressed pages are decoded. No geometry and no colours: to find what a diagram says that its docs
no longer do, the words are enough, at a fraction of the XML's size.
"""
import base64
import html
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
import zlib

KINDS = [
    ("mxgraph.bpmn", "bpmn"),
    ("umlState", "uml-state-machine"),
    ("shape=endState", "uml-state-machine"),
    ("shape=startState", "uml-state-machine"),
    ("umlLifeline", "uml-sequence"),
    ("mxgraph.kubernetes", "kubernetes"),
    ("mxgraph.archimate3", "archimate"),
    ("mxgraph.floorplan", "floorplan"),
    ("shape=module", "uml-component"),
    ("shape=cube", "uml-deployment"),
    ("umlActor", "uml-use-case"),
    ("rhombus", "flowchart"),
]


def pages(root):
    if root.tag == "mxGraphModel":
        yield "page", "", root
        return
    for d in root.iter("diagram"):
        model = d.find("mxGraphModel")
        if model is None and (d.text or "").strip():
            raw = zlib.decompress(base64.b64decode(d.text.strip()), -15).decode()
            model = ET.fromstring(urllib.parse.unquote(raw))
        if model is not None:
            yield d.get("name", "?"), d.get("id", ""), model


def text(value):
    value = re.sub(r"<br\s*/?>|</div>|</p>|</li>", " / ", value or "")
    value = html.unescape(re.sub(r"<[^>]+>", "", value))
    value = re.sub(r"\s+", " ", value).strip(" /")
    return re.sub(r"(\s*/\s*)+", " / ", value)


def style_of(cell):
    out = {}
    for part in (cell.get("style") or "").split(";"):
        key, _, val = part.partition("=")
        out[key] = val if _ else "1"
    return out


def read(model):
    root = model.find("root")
    cells = {}
    for el in [] if root is None else root:
        inner = el if el.tag == "mxCell" else el.find("mxCell")
        if inner is None:
            continue
        cid = el.get("id") or inner.get("id")
        label = el.get("label") if el.tag != "mxCell" else el.get("value")
        geo = inner.find("mxGeometry")
        cells[cid] = {
            "parent": inner.get("parent"),
            "edge": inner.get("edge") == "1",
            "source": inner.get("source"),
            "target": inner.get("target"),
            "style": inner.get("style") or "",
            "label": text(label),
            "spec": el.get("spec") if el.tag != "mxCell" else None,
            "link": el.get("link") if el.tag != "mxCell" else None,
            "tooltip": el.get("tooltip") if el.tag != "mxCell" else None,
            "y": float(geo.get("y", 0)) if geo is not None else 0.0,
            "x": float(geo.get("x", 0)) if geo is not None else 0.0,
        }
    return cells


def kind(cells):
    styles = " ".join(c["style"] for c in cells.values())
    for needle, name in KINDS:
        if needle in styles:
            return name
    return "unknown: look at it as PNG"


def tag(c):
    st = style_of(c)
    shape = st.get("shape", "")
    if c["style"].startswith("swimlane") or st.get("container") == "1":
        return "box"
    bits = []
    if shape and shape not in ("rect", "label", "partialRectangle"):
        bits.append(shape.split(".")[-1])
    for key in ("outline", "symbol", "gwType"):
        if st.get(key) and st[key] not in ("general",):
            bits.append(st[key])
    if "rhombus" in st:
        bits.append("rhombus")
    if c["style"].startswith("text"):
        bits.append("text")
    return " ".join(bits)


def kind_of(c):
    st = style_of(c)
    shape = st.get("shape", "").split(".")[-1]
    if "gateway" in shape:
        if st.get("outline") == "catching" or st.get("symbol") == "multiple":
            return "event-based gateway"
        return f"{st['gwType']} gateway" if st.get("gwType") else "gateway"
    if "event" in shape:
        return "event"
    if c["style"].startswith("ellipse"):
        return "circle"
    return tag(c) or "shape"


def is_key(cid, c):
    return bool(re.search(r"key|legend", f"{cid} {c['label']}", re.IGNORECASE))


def line(cid, c, called):
    t = tag(c)
    out = (f"[{t}] " if t else "") + (c["label"] or f"({called}, id {cid})")
    extra = []
    if c["spec"]:
        extra.append("spec " + ", ".join(re.split(r"[\s,]+", c["spec"].strip(" ,"))))
    if c["link"]:
        extra.append(f"link {c['link']}")
    if c["tooltip"]:
        extra.append(f"tooltip {text(c['tooltip'])}")
    return out + (f"  <{'; '.join(extra)}>" if extra else "")


def outline(name, pid, model, out):
    cells = read(model)
    layers = [cid for cid, c in cells.items() if c["parent"] == "0"]
    kids = {}
    for cid, c in cells.items():
        if not c["edge"] and c["parent"] not in (None, "0") and cid not in layers:
            kids.setdefault(c["parent"], []).append(cid)
    def unnamed(cid):
        return cid not in cells or not cells[cid]["label"]

    edges = [
        c for c in cells.values()
        if c["edge"] and (c["label"] or not (unnamed(c["source"]) and unnamed(c["target"])))
    ]
    joined = {c[end] for c in edges for end in ("source", "target")}

    # An unlabelled node is named by its kind and a labelled neighbour, so a path through it reads.
    called = {}
    for cid, c in cells.items():
        if c["edge"] or c["label"]:
            continue
        # A solid flow says more about where a node sits than a dashed association.
        ways = sorted(edges, key=lambda e: style_of(e).get("dashed") == "1")
        before = [e["source"] for e in ways if e["target"] == cid and not unnamed(e["source"])]
        after = [e["target"] for e in ways if e["source"] == cid and not unnamed(e["target"])]
        if before:
            called[cid] = f"{kind_of(c)} after {cells[before[0]]['label'].split(' / ')[0]}"
        elif after:
            called[cid] = f"{kind_of(c)} before {cells[after[0]]['label'].split(' / ')[0]}"
        else:
            called[cid] = kind_of(c)

    def noise(cid):
        return not cells[cid]["label"] and cid not in kids and cid not in joined

    for k in kids.values():
        k.sort(key=lambda cid: (cells[cid]["y"], cells[cid]["x"]))

    out.append(f"## {name}" + (f"  (id {pid})" if pid else "") + f"  kind: {kind(cells)}")

    def walk(cid, depth, in_key):
        c = cells[cid]
        key_here = in_key or is_key(cid, c)
        mark = " (key)" if key_here and not in_key else ""
        out.append("  " * depth + "- " + line(cid, c, called.get(cid)) + mark)
        for child in kids.get(cid, []):
            if not noise(child):
                walk(child, depth + 1, key_here)

    for layer in layers:
        if len(layers) > 1:
            out.append(f"layer: {cells[layer]['label'] or layer}")
        for cid in kids.get(layer, []):
            if not noise(cid):
                walk(cid, 0, False)

    def name_of(cid):
        c = cells.get(cid)
        return (c["label"] or f"({called[cid]})") if c else "(nothing)"

    if edges:
        out.append("edges:")
        for c in sorted(edges, key=lambda c: (name_of(c["source"]), name_of(c["target"]))):
            dashed = " (dashed)" if style_of(c).get("dashed") == "1" else ""
            label = f": {c['label']}" if c["label"] else ""
            out.append(f"- {name_of(c['source'])} -> {name_of(c['target'])}{label}{dashed}")
    out.append("")


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    root = ET.parse(args[0]).getroot()
    only = args[1] if len(args) > 1 else None
    out = []
    for name, pid, model in pages(root):
        if only is None or name == only:
            outline(name, pid, model, out)
    if only is not None and not out:
        sys.exit(f"no page named {only!r}")
    print("\n".join(out).rstrip())


if __name__ == "__main__":
    main()
