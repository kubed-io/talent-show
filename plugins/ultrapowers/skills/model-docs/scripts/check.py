#!/usr/bin/env python3
"""Check a spec folder: its IDs, links, requirements table, vocabulary and diagram.

usage: python3 check.py <spec folder> [--diagram <file>]... [--cite <path>...] [--drawn] [--labels]

Reads every Markdown file under the folder. Fails on:
- an ID (`**PREFIX-n.**` opening a paragraph, or a table's ID column) defined twice;
- a cited ID that is defined nowhere, among the prefixes the folder uses (a prefix is used when an
  ID of it is defined, or the README writes `PREFIX-n`), so `HTTP-2` is never a citation;
- a relative link to a missing file, or to a heading the file doesn't have (GitHub's slugs);
- a full or collapsed reference link whose label its file never defines;
- with --diagram, a cell whose `spec` names an unknown ID, or a `spec` comment whose element is gone;
- a requirements table row (a table with "satisfied by" and "verified by" columns) not marked
  (proposed) whose satisfier or verifier is empty;
- with --cite, an ID cited in those files or folders that the spec doesn't define.
Warns on a behavioural rule without must, must not, may ... only, it is obligatory that or it is
prohibited that (never on an advice: an ADV-n, or a block that says "advice"); on a term spelt
otherwise than the vocabulary has it; and, with --diagram, on a "Drawn" entry whose ID no cell's
`spec` names, since drawing by label alone is normal until a reconcile adds `spec`; and on a
reference definition no link uses.
Code fences and inline code are skipped.

A diagram is a .drawio file, Mermaid (.mmd, .mermaid), PlantUML (.puml, .plantuml), or Markdown with
fenced blocks of those two. In text the carrier is a comment on a line of its own, `%% spec: web = INF-1`
or `' spec: web = INF-1`, and a Mermaid requirement's own `id`. Give --diagram once per file.

--drawn prints each diagram page's cells with their labels and spec IDs; --labels prints every
label, page by page. Both check nothing. Of a text drawing they show the elements that carry an ID,
each with the line that names it.

Prints one line per problem, as path:line: message, and exits 1, or prints "ok" and exits 0.
"""
from __future__ import annotations

import argparse
import base64
import functools
import html
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
import zlib
from pathlib import Path

ID = r"[A-Z]+-\d+"
ID_RE = re.compile(rf"(?<![\w-])({ID})(?![\w-])")
DECLARED = re.compile(r"(?<![\w-])([A-Z]+)-n(?![\w-])")
DEF = re.compile(rf"^\*\*({ID})\.\*\*")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})(.*)")
INLINE_CODE = re.compile(r"`[^`\n]*`")
HEADING = re.compile(r"^ {0,3}#{1,6}\s+(.*?)(?:\s+#+)?\s*$")
INLINE_LINK = re.compile(r"!?\[(?:[^\]\[]|\[[^\]]*\])*\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)")
REF_DEF = re.compile(r"^ {0,3}\[(?!\^)[^\]]+\]:\s*<?(\S+?)>?(?:\s+[\"'(].*)?\s*$")
LABEL = r"(?:\\.|[^\[\]\\])"
# A definition's destination may be on the next line; words after it make the line prose.
LABEL_DEF = re.compile(rf"^\s*(?:>\s*)*(?:(?:[-*+]|\d+[.)])\s+)?\[((?!\^){LABEL}+)\]:"
                       r"\s*(?:(?:<[^>]*>|\S+)(?:\s+[\"'(].*)?)?\s*$")
SECOND_BRACKETS = re.compile(rf"\[({LABEL}*)\]")
BLOCK_START = re.compile(r"^\s*(?:$|#{1,6}\s|\||(?:[-*+]|\d+[.)])\s)")
# Matched in one pass, so a backtick inside a comment and "<!--" inside code each stay put.
NOT_PROSE = re.compile(r"\\.|(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)|<!--.*?-->", re.DOTALL)
SCHEME = re.compile(r"^[a-z][a-z0-9+.-]*:|^//", re.IGNORECASE)
MODAL = re.compile(r"\bmust\b|\bmay\b.*\bonly\b|\bit is (?:obligatory|prohibited) that\b", re.IGNORECASE)
EMPTY = {"", "-", "—", "–"}
MERMAID, PLANTUML, MARKDOWN = {".mmd", ".mermaid"}, {".puml", ".plantuml"}, {".md", ".markdown"}
TEXT_FENCES = {"mermaid", "plantuml", "puml"}
CARRIER = re.compile(r"^\s*(?:%%|')\s*spec:\s*(.*?)\s*$")
TITLE = re.compile(r"^\s*title:?\s+(.+?)\s*$")
REQUIREMENT = re.compile(r"^\s*\w*requirement\s+(.+?)\s*\{", re.IGNORECASE)
REQUIREMENT_ID = re.compile(rf"^\s*id:\s*\"?({ID})\"?\s*$", re.IGNORECASE)
SKIP_DIRS = {".git", "node_modules", "__pycache__"}

problems: list[str] = []
warnings: list[str] = []


def read_lines(path: Path, keep_code: bool = False) -> list[str]:
    """The file's lines, fenced blocks blanked; inline code emptied to `` unless keep_code."""
    out, fence = [], ""
    for line in path.read_text(encoding="utf-8").splitlines():
        m = FENCE.match(line)
        if m and not fence:
            fence = m.group(1)
            out.append("")
        elif m and m.group(1).startswith(fence) and not m.group(2).strip():
            fence = ""
            out.append("")
        elif fence:
            out.append("")
        else:
            out.append(line if keep_code else INLINE_CODE.sub("``", line))
    return out


def slug(heading: str) -> str:
    """GitHub's anchor: link text kept, lowercase, punctuation but - and _ dropped, spaces to -."""
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", heading).strip().lower()
    return re.sub(r"[^\w\- ]", "", text).replace(" ", "-")


@functools.cache
def anchors(path: Path) -> frozenset[str]:
    seen: dict[str, int] = {}
    found = set()
    for line in read_lines(path, keep_code=True):
        found.update(a.lower() for a in re.findall(r"<a\s+(?:name|id)=\"([^\"]+)\"", line))
        m = HEADING.match(line)
        if m:
            s = slug(m.group(1))
            n = seen.get(s, 0)
            seen[s] = n + 1
            found.add(s if n == 0 else f"{s}-{n}")
    return frozenset(found)


def label_key(label: str) -> str:
    """A link label as CommonMark matches it."""
    return " ".join(label.split()).casefold()


def blocks(lines: list[str]):
    """(first line number, text) of each run of lines a link or code span may wrap across."""
    start, text = 1, []
    for n, line in enumerate(lines + [""], 1):
        if BLOCK_START.match(line) and text:
            yield start, "\n".join(text)
            text = []
        if line.strip():
            start = start if text else n
            text.append(line)


def brackets(text: str):
    """(offset, inner text, label it refers to or None) for each balanced [...] in the text."""
    opened, i = [], 0
    while i < len(text):
        if text[i] == "\\":
            i += 1
        elif text[i] == "[":
            opened.append(i + 1)
        elif text[i] == "]" and opened:
            inner = text[opened.pop():i]
            second = SECOND_BRACKETS.match(text, i + 1)
            label = None
            if second and not inner.startswith("^"):
                label = second.group(1) or inner
                if not label.strip() or label.startswith("^"):
                    label = None
            yield i, inner, label
            if label is not None:
                i = second.end() - 1
        i += 1


def cells(line: str) -> list[str]:
    return [c.strip() for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]


def tables(lines: list[str]):
    """(header cells, [(line number, cells)]) for each table, the separator row left out."""
    header, rows = None, []
    for n, line in enumerate(lines + [""], 1):
        if line.lstrip().startswith("|"):
            row = cells(line)
            if header is None:
                header = [c.strip("* ").lower() for c in row]
            elif not all(set(c) <= set("-: ") for c in row):
                rows.append((n, row))
            continue
        if header is not None:
            yield header, rows
        header, rows = None, []


def is_requirements(header: list[str]) -> bool:
    return "satisfied by" in header and "verified by" in header


class Spec:
    def __init__(self, folder: Path):
        self.folder = folder
        self.files = sorted(
            p for p in folder.rglob("*.md") if not SKIP_DIRS & set(p.relative_to(folder).parts)
        )
        self.lines = {p: read_lines(p) for p in self.files}
        self.raw = {p: read_lines(p, keep_code=True) for p in self.files}
        self.defined: dict[str, str] = {}
        self.prefixes: set[str] = set()
        self.drawn: list[tuple[str, str, str]] = []  # (place, ID, entry)

    def define(self, rid: str, place: str) -> None:
        if rid in self.defined:
            problems.append(f"{place}: {rid} is defined twice, first at {self.defined[rid]}")
        else:
            self.defined[rid] = place
        self.prefixes.add(rid.split("-")[0])

    def read_definitions(self) -> None:
        for path in self.files:
            for n, line in enumerate(self.lines[path], 1):
                m = DEF.match(line)
                if m:
                    self.define(m.group(1), f"{path}:{n}")
            for header, rows in tables(self.lines[path]):
                if is_requirements(header):
                    continue
                col = header.index("id") if "id" in header else None
                for n, row in rows:
                    for i, cell in enumerate(row):
                        bold = cell.startswith("**") and i == 0
                        # An ID leads its cell; a mark such as *(proposed)* may follow it.
                        m = re.match(rf"\**({ID})\.?\**(?:\s|$)", cell)
                        if m and (i == col or bold):
                            self.define(m.group(1), f"{path}:{n}")
            for line in self.raw[path]:
                self.prefixes.update(DECLARED.findall(line))

    def known(self, rid: str) -> bool:
        return rid.split("-")[0] in self.prefixes

    def check_citations(self, path: Path, lines: list[str]) -> None:
        for n, line in enumerate(lines, 1):
            for rid in dict.fromkeys(ID_RE.findall(line)):
                if self.known(rid) and rid not in self.defined:
                    problems.append(f"{path}:{n}: {rid} is cited but defined nowhere")

    def check_links(self, path: Path) -> None:
        lines = self.lines[path]
        for n, line in enumerate(lines, 1):
            m = REF_DEF.match(line)
            targets = [m.group(1)] if m else INLINE_LINK.findall(line)
            for target in targets:
                if SCHEME.match(target):
                    continue
                file, _, anchor = target.partition("#")
                dest = path.parent / urllib.parse.unquote(file) if file else path
                if not dest.exists():
                    problems.append(f"{path}:{n}: link to {target}: no such file")
                elif anchor and dest.suffix == ".md" and anchor.lower() not in anchors(dest.resolve()):
                    hint = "; an ID's paragraph has no anchor, so link its section heading" if re.fullmatch(
                        r"[a-z]+-\d+", anchor.lower()) else ""
                    problems.append(f"{path}:{n}: link to {target}: no heading has that anchor{hint}")

    def check_references(self, path: Path) -> None:
        lines = list(self.raw[path])
        defined: dict[str, tuple[int, str]] = {}
        for n, line in enumerate(lines, 1):
            m = LABEL_DEF.match(line)
            if m:
                defined.setdefault(label_key(m.group(1)), (n, m.group(1)))
                lines[n - 1] = ""
        used = set()
        for start, text in blocks(lines):
            # Code and comments become spaces, their line breaks kept; escapes stay.
            text = NOT_PROSE.sub(
                lambda m: m[0] if m[0].startswith("\\") else re.sub(r"[^\n]", " ", m[0]), text)
            for at, inner, label in brackets(text):
                used.add(label_key(inner if label is None else label))
                if label is not None and label_key(label) not in defined:
                    n = start + text.count("\n", 0, at)
                    problems.append(f'{path}:{n}: reference link "{" ".join(label.split())}" has no definition')
        for key, (n, label) in defined.items():
            if key not in used:
                warnings.append(f'{path}:{n}: no link uses the definition of "{label}"')

    def read_blocks(self, path: Path) -> None:
        """Each ID's paragraph block, for the behavioural warning and its "Drawn" entries."""
        lines, raw = self.lines[path], self.raw[path]
        current, start, text = None, 0, []

        def close():
            said = " ".join(text)
            behavioural = re.search(r"\bbehaviou?ral\b", said, re.IGNORECASE)
            advice = current and current.startswith("ADV-") or re.search(r"\badvice\b", said, re.IGNORECASE)
            if current and behavioural and not advice and not MODAL.search(said):
                warnings.append(f"{path}:{start}: {current} is behavioural and says neither must, "
                                "must not, may ... only, it is obligatory that nor it is prohibited that")

        for n, line in enumerate(lines, 1):
            m = DEF.match(line)
            if m or HEADING.match(line):
                close()
                current, start, text = (m.group(1), n, []) if m else (None, 0, [])
            if line.lstrip().startswith("|"):
                continue
            if current:
                text.append(line)
                d = re.search(r"\bDrawn\**:\**\s*(.*)", raw[n - 1])
                if re.search(r"\bDrawn\**:", line) and d and d.group(1).strip(" .*") not in EMPTY:
                    self.drawn.append((f"{path}:{n}", current, d.group(1).strip()))
        close()
        for header, rows in tables(lines):
            if "drawn" not in header:
                continue
            col = header.index("drawn")
            for n, row in rows:
                ids = [r for c in row for r in ID_RE.findall(c) if self.known(r)]
                if "id" in header and len(row) > header.index("id"):
                    ids = ID_RE.findall(row[header.index("id")]) or ids
                raw_row = cells(raw[n - 1])
                entry = (raw_row if len(raw_row) == len(row) else row)[col] if len(row) > col else ""
                if ids and entry.strip(" .*") not in EMPTY:
                    self.drawn.append((f"{path}:{n}", ids[0], entry))

    def check_requirements(self, path: Path) -> None:
        for header, rows in tables(self.lines[path]):
            if not is_requirements(header):
                continue
            idcol = header.index("id") if "id" in header else 0
            status = header.index("status") if "status" in header else None
            for n, row in rows:
                row = row + [""] * (len(header) - len(row))
                proposed = "(proposed)" in " ".join(row).lower() or (
                    status is not None and row[status].strip("*_() ").lower() == "proposed"
                )
                if proposed:
                    continue
                for name in ("satisfied by", "verified by"):
                    if row[header.index(name)].strip(" *_") in EMPTY:
                        problems.append(f'{path}:{n}: {row[idcol] or "a row"} is not (proposed) '
                                        f'and its "{name}" is empty')

    def terms(self) -> list[str]:
        found = []
        for path in self.files:
            if path.name != "vocabulary.md":
                continue
            for header, rows in tables(self.lines[path]):
                if "term" in header:
                    col = header.index("term")
                    found += [row[col].strip("*_ ") for _, row in rows if len(row) > col]
            found += [m.group(1).strip("*_ ") for line in self.lines[path]
                      if (m := re.match(r"^ {0,3}###\s+(.*?)\s*$", line))]
        return [t for t in dict.fromkeys(found) if t and t != "``"]

    def check_terms(self) -> None:
        patterns = []
        for term in self.terms():
            words = [re.escape(w) for w in re.split(r"[\s-]+", term)]
            patterns.append((term, re.compile(r"(?<![\w-])" + r"[ -]".join(words) + r"(?![\w-])", re.IGNORECASE)))
        for path in self.files:
            for n, line in enumerate(self.lines[path], 1):
                if HEADING.match(line) or REF_DEF.match(line):
                    continue
                prose = re.sub(r"\]\([^)]*\)", "]", line)
                # A rule's Name (SBVR A.6.2) is italic Title Case, after its ID or quoted alone, and
                # keeps its capitals.
                prose = re.sub(r"(?<!\*)\*[A-Z][\w'-]*(?:\s+[A-Z0-9][\w'-]*)+\.?\*(?!\*)", "", prose)
                for term, pattern in patterns:
                    for m in pattern.finditer(prose):
                        seen = m.group(0)
                        # All capitals is a heading cell or an ID prefix, not a misspelling.
                        if seen[1:] != term[1:] and not seen.isupper():
                            warnings.append(f'{path}:{n}: "{seen}" is spelt "{term}" in the vocabulary')

    def run(self) -> None:
        self.read_definitions()
        for path in self.files:
            self.check_citations(path, self.lines[path])
            self.check_links(path)
            self.check_references(path)
            self.read_blocks(path)
            self.check_requirements(path)
        self.check_terms()

    def check_cited(self, given: list[Path]) -> None:
        mine = {p.resolve() for p in self.files}
        for root in given:
            if not root.exists():
                problems.append(f"{root}: no such file or folder")
                continue
            files = [root] if root.is_file() else sorted(
                p for p in root.rglob("*") if p.is_file() and not SKIP_DIRS & set(p.relative_to(root).parts)
            )
            for path in files:
                if path.resolve() in mine or path.stat().st_size > 1 << 20:
                    continue
                try:
                    lines = read_lines(path) if path.suffix == ".md" else path.read_text("utf-8").splitlines()
                except UnicodeDecodeError:
                    continue
                self.check_citations(path, lines)


def label_of(raw: str | None) -> str:
    """A cell's value as text: a line break is ' / ', markup and entities gone."""
    text = re.sub(r"<br\s*/?>|</div>|</p>|</li>|\n", " / ", raw or "", flags=re.IGNORECASE)
    text = html.unescape(re.sub(r"<[^>]+>", "", text))
    return re.sub(r"(\s*/\s*)+", " / ", re.sub(r"\s+", " ", text)).strip(" /")


def split_ids(raw: str | None) -> list[str]:
    return [s for s in re.split(r"[,\s]+", raw or "") if s]


def text_blocks(path: Path):
    """(number of its first line, lines) for each drawing in a text file."""
    lines = path.read_text(encoding="utf-8").splitlines()
    if path.suffix.lower() in MERMAID:
        yield 1, lines
        return
    if path.suffix.lower() in PLANTUML:
        starts = [i for i, line in enumerate(lines) if line.lstrip().startswith("@start")] or [0]
        for a, b in zip(starts, starts[1:] + [len(lines)]):
            yield a + 1, lines[a:b]
        return
    fence, first, drawing = "", 0, False
    for i, line in enumerate(lines):
        m = FENCE.match(line)
        if m and not fence:
            fence, first = m.group(1), i + 1
            drawing = (m.group(2).split() or [""])[0].lower() in TEXT_FENCES
        elif m and m.group(1).startswith(fence) and not m.group(2).strip():
            if drawing:
                yield first + 1, lines[first:i]
            fence = ""


def text_page(number: int, first: int, lines: list[str]) -> tuple:
    """A text drawing as pages() gives it. The label is the line that names the element, None if none does."""
    body = list(lines)
    if body and body[0].strip() == "---" and "---" in (rest := [line.strip() for line in body[1:]]):
        end = rest.index("---") + 1
        body[:end + 1] = [""] * (end + 1)
    title = next((m.group(1).strip("\"'") for line in lines if (m := TITLE.match(line))), f"drawing {number}")
    body = ["" if TITLE.match(line) or CARRIER.match(line) else line for line in body]
    found, requirement = [], ("", "")
    for i, line in enumerate(lines):
        if m := CARRIER.match(line):
            name, _, ids = (part.strip() for part in m.group(1).partition("="))
            named = re.compile(rf"(?<!\w){re.escape(name)}(?!\w)")
            label = next((text.strip() for text in body[i:] + body[:i] if name and named.search(text)), None)
            found.append((name, label, split_ids(ids) or ["no ID"], first + i))
        elif m := REQUIREMENT.match(line):
            requirement = m.group(1), line.strip()
        elif requirement[0] and (m := REQUIREMENT_ID.match(line)):
            found.append((*requirement, [m.group(1)], first + i))
    return title, found


def pages(path: Path) -> list[tuple[str, list[tuple[str, str | None, list[str], int]]]]:
    """[(page name, [(cell id, label, spec IDs, line)])] of a drawing in any tool."""
    if path.suffix.lower() in MERMAID | PLANTUML | MARKDOWN:
        out = [text_page(n, first, lines) for n, (first, lines) in enumerate(text_blocks(path), 1)]
        if not out:
            raise ValueError("no Mermaid or PlantUML block in it")
        return out
    try:
        return drawio_pages(path)
    except (ET.ParseError, ValueError, zlib.error) as e:
        raise ValueError(f"not a draw.io file it can read: {e}") from e


def drawio_pages(path: Path) -> list[tuple[str, list[tuple[str, str | None, list[str], int]]]]:
    """pages() of a .drawio file, compressed pages decoded."""
    raw = path.read_text(encoding="utf-8").splitlines()
    starts = [n for n, line in enumerate(raw, 1) for _ in re.finditer(r"<diagram\b", line)]
    out = []
    for i, d in enumerate(ET.parse(path).getroot().iter("diagram")):
        model = d.find("mxGraphModel")
        if model is None and (d.text or "").strip():
            xml = zlib.decompress(base64.b64decode(d.text.strip()), -15).decode()
            model = ET.fromstring(urllib.parse.unquote(xml))
        found = []
        for el in model.iter() if model is not None else ():
            if el.tag not in ("mxCell", "object", "UserObject"):
                continue
            label = label_of(el.get("value") if el.tag == "mxCell" else el.get("label"))
            spec = split_ids(el.get("spec"))
            if label or spec:
                cid = el.get("id") or ""
                found.append((cid, label, spec, cell_line(raw, starts[i] if i < len(starts) else 1, cid)))
        out.append((d.get("name") or "?", found))
    return out


def cell_line(raw: list[str], start: int, cid: str) -> int:
    """The line of a cell's id in an uncompressed page, else its page's line."""
    for n, line in enumerate(raw[start - 1:], start):
        if n > start and "<diagram" in line:
            break
        if f'id="{cid}"' in line:
            return n
    return start


def check_diagrams(spec: Spec, drawings: list) -> None:
    named = set()
    for path, page, cid, label, ids, line in (
        (path, page, *cell) for path, drawn in drawings for page, found in drawn for cell in found
    ):
        named.update(ids)
        for rid in ids:
            if not re.fullmatch(ID, rid) or rid not in spec.defined:
                problems.append(f'{path}:{line}: page "{page}", cell {cid} "{label or ""}": '
                                f"spec names {rid}, defined nowhere")
        if label is None:
            problems.append(f'{path}:{line}: page "{page}": spec gives {cid} {", ".join(ids)}, '
                            "and the drawing has no such element")
    for place, rid, entry in spec.drawn:
        # "not yet", "none" or a dash says it isn't drawn, so no cell should name it.
        if re.match(r"(not yet|none|—|-)(\W|$)", entry.strip(" *_`").lower()):
            continue
        if rid not in named:
            warnings.append(f"{place}: {rid} is drawn ({entry}) but no cell's spec names it; "
                            "a matching label is not enough")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("folder", type=Path, help="the spec folder")
    ap.add_argument("--diagram", type=Path, action="append", default=[], metavar="FILE",
                    help="a drawing: .drawio, Mermaid, PlantUML, or Markdown with blocks of those; may be repeated")
    ap.add_argument("--cite", type=Path, nargs="+", default=[], metavar="PATH",
                    help="files or folders whose citations of the spec's IDs must resolve")
    ap.add_argument("--drawn", action="store_true", help="print each page's cells, labels and spec IDs")
    ap.add_argument("--labels", action="store_true", help="print every label, page by page")
    args = ap.parse_args()
    if not args.folder.is_dir():
        ap.error(f"not a folder: {args.folder}")
    if (args.drawn or args.labels) and not args.diagram:
        ap.error("--drawn and --labels need --diagram")
    for path in args.diagram:
        if not path.is_file():
            ap.error(f"no such diagram: {path}")
    drawings = []
    for path in args.diagram:
        try:
            drawings.append((path, pages(path)))
        except ValueError as e:
            print(f"{path}:1: {e}")
            return 1
    if args.drawn or args.labels:
        for page, found in (page for _, drawn in drawings for page in drawn):
            if args.drawn:
                print(f"== {page}")
            for cid, label, ids, _ in found:
                if args.drawn:
                    print(f"{cid}\t{label or ''}\t{','.join(ids)}")
                elif label:
                    print(f"{page}\t{label}")
        return 0
    spec = Spec(args.folder)
    spec.run()
    spec.check_cited(args.cite)
    if args.diagram:
        check_diagrams(spec, drawings)
    for line in warnings:
        print(f"warning: {line}")
    for line in problems:
        print(line)
    if not problems:
        print("ok")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
