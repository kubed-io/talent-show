"""Check a draw.io file, or XML exported from the editor, for silent mistakes.

usage: python3 check.py [--allow-overlap] [--contrast] [--bpmn] <file.drawio | page.xml> [page name]

--allow-overlap skips the overlap check, for illustrations where shapes overlap on purpose.
--contrast also checks colour contrast (WCAG 2.x): a label's fontColor against the fill behind
it, at least 4.5:1 (3:1 for large text), and a shape's or edge's strokeColor against what it sits
on (its lane, pool or container, else the page), at least 3:1. Unset colours are draw.io's
defaults: black text and strokes, white fills.
--bpmn also checks a BPMN page's model, which a picture hides when two shapes sit side by side
unjoined: every flow node but a start or boundary event has an incoming sequence flow, every one
but an end has an outgoing one (link events, event sub-processes and compensation activities
excepted); sequence flows stay inside one pool and message flows go between pools; each outgoing
flow of a splitting exclusive or inclusive gateway has a condition label or is the one default.
Samples in a key are skipped: shapes inside a container whose id or label says key or legend, and,
on a page with pools, unjoined shapes and message flows outside every pool.

An edge inside a pool, lane or container whose waypoint falls outside it is reported: its waypoints
were written in page coordinates, not its parent's.

Prints one line per problem and exits 1, or prints "ok" and exits 0.
"""
import base64
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
import zlib


def pages(root):
    if root.tag == "mxGraphModel":
        yield "page", root
        return
    for d in root.iter("diagram"):
        model = d.find("mxGraphModel")
        if model is None and (d.text or "").strip():
            raw = zlib.decompress(base64.b64decode(d.text.strip()), -15).decode()
            model = ET.fromstring(urllib.parse.unquote(raw))
        if model is not None:
            yield d.get("name", d.get("id", "?")), model


def cells(model):
    root = model.find("root")
    for el in [] if root is None else root:
        inner = el if el.tag == "mxCell" else el.find("mxCell")
        if inner is not None:
            label = el.get("label") if el.tag != "mxCell" else el.get("value")
            yield el.get("id") or inner.get("id"), inner, label or ""


def encloses(outer, inner):
    return (outer[0] <= inner[0] and outer[1] <= inner[1]
            and inner[0] + inner[2] <= outer[0] + outer[2] and inner[1] + inner[3] <= outer[1] + outer[3])


def boxes_overlap(a, b):
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]


def style_of(cell):
    out = {}
    for part in (cell.get("style") or "").split(";"):
        key, _, value = part.partition("=")
        if key:
            out[key.strip()] = value.strip() if _ else "1"
    return out


def hex_colour(value):
    """'#rgb' or '#rrggbb' as a 6-digit lowercase string; anything else (none, default) is None."""
    m = re.fullmatch(r"#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})", value or "")
    if not m:
        return None
    h = m.group(1)
    return (h if len(h) == 6 else "".join(c * 2 for c in h)).lower()


def ratio(a, b):
    def lum(h):
        rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
        return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def contrast(model, rows):
    page = hex_colour(model.get("background")) or "ffffff"
    by_id = {cid: c for cid, c, _ in rows}

    def behind(cid):
        """The colour a cell's children sit on: a container's body fill, else whatever is behind it."""
        c = by_id.get(cid)
        if c is None or c.get("vertex") != "1":
            return page
        st = style_of(c)
        body = st.get("swimlaneFillColor") if st.get("swimlane") or "swimlane" in (c.get("style") or "") else st.get("fillColor")
        return hex_colour(body) or behind(c.get("parent"))

    found = []
    for cid, c, label in rows:
        if c.get("vertex") != "1" and c.get("edge") != "1":
            continue
        st = style_of(c)
        ground = behind(c.get("parent"))
        stroke = st.get("strokeColor", "#000000")
        if stroke != "none" and hex_colour(stroke) and ratio(hex_colour(stroke), ground) < 3:
            found.append(f"contrast {cid} {label[:30]!r}: stroke {stroke} on #{ground} is {ratio(hex_colour(stroke), ground):.2f}:1, needs 3:1")
        if not label.strip() or c.get("vertex") != "1":
            continue
        font = hex_colour(st.get("fontColor", "#000000"))
        if not font:
            continue
        outside = st.get("labelPosition", "center") != "center" or st.get("verticalLabelPosition", "middle") != "middle"
        own = hex_colour(st.get("labelBackgroundColor")) or (ground if outside else hex_colour(st.get("fillColor", "#ffffff")) or ground)
        size = float(st.get("fontSize", 12))
        large = size >= 24 or (size >= 18.66 and int(st.get("fontStyle", 0)) & 1)
        need = 3 if large else 4.5
        if ratio(font, own) < need:
            found.append(f"contrast {cid} {label[:30]!r}: text #{font} on #{own} is {ratio(font, own):.2f}:1, needs {need}:1")
    return found


def bpmn_kind(st):
    """('start'|'intermediate'|'boundary'|'end'|'gateway'|'activity', detail) for a draw.io BPMN shape."""
    shape, outline = st.get("shape", ""), st.get("outline", "")
    if shape == "mxgraph.bpmn.event":
        kind = {"standard": "start", "eventInt": "start", "eventNonint": "start", "boundInt": "boundary",
                "boundNonint": "boundary", "end": "end"}.get(outline, "intermediate")
        return kind, f"{outline}/{st.get('symbol', '')}"
    if shape == "mxgraph.bpmn.gateway2":
        if outline == "end":
            return "gateway", "inclusive"
        if outline in ("catching", "standard"):
            return "gateway", "event"
        return "gateway", st.get("gwType", "exclusive")
    if shape in ("mxgraph.bpmn.task2", "mxgraph.bpmn.task"):
        return "activity", st.get("bpmnShapeType", "")
    return None, None


def bpmn(model, rows):
    """The model rules a picture hides: flows missing between shapes, and flows across the wrong border."""
    by_id = {cid: c for cid, c, _ in rows}
    names = {cid: label for cid, _, label in rows}
    labels = {}
    for cid, c, label in rows:
        if label.strip() and by_id.get(c.get("parent"), {}).get("edge") == "1":
            labels[c.get("parent")] = label

    def is_lane(c):
        return "swimlane" in style_of(c) or style_of(c).get("shape") == "swimlane"

    def pool(cid):
        """The outermost swimlane around a cell (itself included), or None on a page with no pools."""
        out, seen = None, set()
        while cid in by_id and cid not in seen:
            seen.add(cid)
            if is_lane(by_id[cid]):
                out = cid
            cid = by_id[cid].get("parent")
        return out

    pools = any(is_lane(c) for _, c, _ in rows)

    def in_key(cid):
        """A sample shape in the page's key: inside a container whose id or label says key or legend."""
        cid = by_id[cid].get("parent")
        while cid in by_id:
            if re.search(r"\b(key|legend)\b", f"{cid} {names.get(cid, '')}", re.IGNORECASE):
                return True
            cid = by_id[cid].get("parent")
        return False

    joined = {e for _, c, _ in rows if c.get("edge") == "1" for e in (c.get("source"), c.get("target"))}
    nodes = {}
    for cid, c, _ in rows:
        if c.get("vertex") == "1":
            kind, detail = bpmn_kind(style_of(c))
            unpooled_sample = pools and pool(cid) is None and cid not in joined
            if kind and not in_key(cid) and not unpooled_sample:
                nodes[cid] = (kind, detail, style_of(c))
    if not nodes:
        return []

    ins, outs, found = {n: [] for n in nodes}, {n: [] for n in nodes}, []

    def name(cid):
        return f"{cid} {names.get(cid, '')[:30]!r}"

    for cid, c, label in rows:
        if c.get("edge") != "1":
            continue
        st = style_of(c)
        src, dst = c.get("source"), c.get("target")
        if st.get("dashed") == "1" or st.get("shape") == "link":
            sample = pools and pool(src) is None and pool(dst) is None
            if st.get("startArrow") == "oval" and src in by_id and dst in by_id and pool(src) == pool(dst) and not sample:
                found.append(f"bpmn message flow {name(cid)}: {name(src)} and {name(dst)} are in the same pool; "
                             "message flows go between pools")
            continue
        if src in nodes and dst in nodes:
            outs[src].append((cid, label or labels.get(cid, ""), st))
            ins[dst].append(cid)
            if pool(src) != pool(dst):
                found.append(f"bpmn sequence flow {name(cid)} crosses from one pool to another; "
                             "between pools it is a message flow")

    for n, (kind, detail, st) in nodes.items():
        symbol = st.get("symbol", "")
        what = f"{kind} event" if kind in ("start", "boundary", "intermediate", "end") else kind
        link_catch = kind == "intermediate" and detail.startswith("catching") and symbol == "link"
        link_throw = kind == "intermediate" and detail.startswith("throwing") and symbol == "link"
        loose = kind == "activity" and (detail == "subprocess" or st.get("isLoopComp") == "1")
        if kind in ("start", "boundary") and ins[n]:
            found.append(f"bpmn {what} {name(n)} has an incoming sequence flow")
        if kind not in ("start", "boundary") and not (link_catch or loose) and not ins[n]:
            found.append(f"bpmn {what} {name(n)} has no incoming sequence flow")
        if kind == "end" and outs[n]:
            found.append(f"bpmn {what} {name(n)} has an outgoing sequence flow")
        if kind != "end" and not (link_throw or loose) and not outs[n] and symbol != "compensation":
            found.append(f"bpmn {what} {name(n)} has no outgoing sequence flow")
        if kind == "gateway" and detail in ("exclusive", "inclusive") and len(outs[n]) > 1:
            defaults = [e for e, _, est in outs[n] if est.get("startArrow") == "dash"]
            if len(defaults) > 1:
                found.append(f"bpmn gateway {name(n)} has {len(defaults)} default flows; at most one")
            for e, label, est in outs[n]:
                if not label.strip() and est.get("startArrow") != "dash":
                    found.append(f"bpmn gateway {name(n)} splits, and flow {e} has no condition label "
                                 "and isn't the default")
    return found


def check(name, model, allow_overlap=False, colours=False, model_rules=False):
    found, ids = [], {}
    rows = list(cells(model))
    for cid, c, _ in rows:
        if cid in ids:
            found.append(f"duplicate id {cid!r}")
        ids[cid] = c
    roots = [cid for cid, c, _ in rows if c.get("parent") is None]
    if len(roots) != 1:
        found.append(f"expected one root cell (no parent), found {roots}")
    for cid, c, label in rows:
        parent = c.get("parent")
        if parent is not None and parent not in ids:
            found.append(f"{cid}: parent {parent!r} does not exist")
        if parent == cid:
            found.append(f"{cid}: is its own parent (the whole page will be blank)")
        geo = c.find("mxGeometry")
        if c.get("edge") == "1":
            for end in ("source", "target"):
                ref = c.get(end)
                if ref is not None and ref not in ids:
                    found.append(f"edge {cid}: {end} {ref!r} does not exist")
            if geo is None:
                found.append(f"edge {cid}: no <mxGeometry relative=\"1\" as=\"geometry\"/>, so it is not drawn")
            elif not (c.get("source") and c.get("target")):
                pts = {p.get("as") for p in geo.findall("mxPoint")}
                missing = [e for e in ("source", "target") if not c.get(e) and f"{e}Point" not in pts]
                if missing:
                    found.append(f"edge {cid}: no {' or '.join(missing)} cell or point")
            holder = ids.get(parent)
            box = holder.find("mxGeometry") if holder is not None and holder.get("vertex") == "1" else None
            if geo is not None and box is not None:
                w, h = float(box.get("width", 0)), float(box.get("height", 0))
                for pt in geo.findall("Array/mxPoint"):
                    x, y = float(pt.get("x", 0)), float(pt.get("y", 0))
                    if not (0 <= x <= w and 0 <= y <= h):
                        found.append(
                            f"edge {cid}: waypoint ({x:g}, {y:g}) is outside its parent {parent!r} "
                            f"({w:g} x {h:g}): waypoints are in the parent's coordinates"
                        )
                        break
        if c.get("vertex") == "1":
            if geo is None:
                found.append(f"vertex {cid}: no geometry")
            if re.search(r"<\s*(b|i|u|br|font|div|span)\b", label, re.IGNORECASE) and "html=1" not in (c.get("style") or ""):
                found.append(f"vertex {cid}: HTML in the label but no html=1 in the style")
    if colours:
        found += contrast(model, rows)
    if model_rules:
        found += bpmn(model, rows)
    if allow_overlap:
        return [f"[{name}] {f}" for f in found]
    # sibling vertices that overlap (a container and its own children never count). A shape wholly
    # inside an unfilled one, or inside one drawn behind it, is framed, not hidden: a BPMN group,
    # a phase band, a key's border.
    by_parent = {}
    for cid, c, label in rows:
        g = c.find("mxGeometry")
        if c.get("vertex") == "1" and g is not None and g.get("relative") != "1":
            box = tuple(float(g.get(k, 0)) for k in ("x", "y", "width", "height"))
            by_parent.setdefault(c.get("parent"), []).append((cid, label, box, style_of(c).get("fillColor")))
    for sibs in by_parent.values():
        for i, (a, la, ba, fa) in enumerate(sibs):
            for b, lb, bb, fb in sibs[i + 1:]:
                if not boxes_overlap(ba, bb):
                    continue
                if encloses(ba, bb) or (encloses(bb, ba) and fb == "none"):
                    continue
                found.append(f"shapes overlap: {la or a!r} and {lb or b!r}")
    return [f"[{name}] {f}" for f in found]


def main():
    flags = {"--allow-overlap", "--contrast", "--bpmn"}
    args = [a for a in sys.argv[1:] if a not in flags]
    allow = "--allow-overlap" in sys.argv[1:]
    colours = "--contrast" in sys.argv[1:]
    model_rules = "--bpmn" in sys.argv[1:]
    try:
        root = ET.parse(args[0]).getroot()
    except ET.ParseError as e:
        print(f"not well-formed XML: {e}")
        sys.exit(1)
    want = args[1] if len(args) > 1 else None
    problems = []
    for name, model in pages(root):
        if want is None or name == want:
            problems += check(name, model, allow, colours, model_rules)
    print("\n".join(problems) or "ok")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
