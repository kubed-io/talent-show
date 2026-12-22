#!/usr/bin/env python3
"""Search an OMG specification PDF by page and clause.

    spec.py fetch                 download the PDF once and extract its text
    spec.py search REGEX [-n N]   matches, each with its clause and a link to its page
    spec.py page N                the text of PDF page N
    spec.py toc [REGEX]           the table of contents, with PDF pages

The spec is the one this skill is about (the folder above scripts/), or pass
--spec NAME (spec.py -h lists them). Its cache lives in $<NAME>_SPEC_DIR
(BPMN_SPEC_DIR, SYSML1_SPEC_DIR, SYSML_V1_TO_V2_SPEC_DIR, ...),
else ~/.cache/<spec>-spec. Extracting needs PyMuPDF (pip install pymupdf).
"""

import argparse
import os
import re
import sys
import urllib.request
from pathlib import Path

# The same file ships in every skill of the modeling plugin; keep the copies identical.
SPECS = {
    "bpmn": "https://www.omg.org/spec/BPMN/2.0.2/PDF",
    "sbvr": "https://www.omg.org/spec/SBVR/1.5/PDF",
    "uml": "https://www.omg.org/spec/UML/2.5.1/PDF",
    "sysml": "https://www.omg.org/spec/SysML/2.0/Language/PDF",
    "sysml1": "https://www.omg.org/spec/SysML/1.7/PDF",
    "sysml-v1-to-v2": "https://www.omg.org/spec/SysML/2.0/Transformation/PDF",
    "kerml": "https://www.omg.org/spec/KerML/1.0/PDF",
}
# omg.org sits behind Cloudflare, which turns away clients that don't look
# like a browser.
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64)"


class Spec:
    def __init__(self, name):
        self.name, self.url = name, SPECS[name]
        default = Path.home() / ".cache" / f"{name}-spec"
        self.cache = Path(os.environ.get(f"{name.upper().replace('-', '_')}_SPEC_DIR", default))
        self.pdf = self.cache / f"{name}.pdf"
        self.pages = self.cache / "pages"
        self.toc = self.cache / "toc.tsv"

    def link(self, page):
        return f"{self.url}#page={page}"


def fetch(spec):
    spec.cache.mkdir(parents=True, exist_ok=True)
    if not spec.pdf.exists():
        req = urllib.request.Request(spec.url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req) as resp:
            body = resp.read()
        if not body.startswith(b"%PDF"):
            sys.exit(f"{spec.url} did not return a PDF (blocked?). Download it in a browser to {spec.pdf}")
        spec.pdf.write_bytes(body)
    try:
        import pymupdf
    except ImportError:
        sys.exit("pip install pymupdf, then run fetch again")
    doc = pymupdf.open(spec.pdf)
    spec.pages.mkdir(exist_ok=True)
    toc = [(level, page, title.strip()) for level, title, page in doc.get_toc()]
    for i, page in enumerate(doc, start=1):
        text = page.get_text()
        (spec.pages / f"{i:03}.txt").write_text(text)
        # Bookmarks sometimes leave out an annex; its heading opens a page.
        lines = [line.strip() for line in text.splitlines() if line.strip()][:5]
        for n, line in enumerate(lines[:-1]):
            if re.fullmatch(r"Annex [A-Z]:?", line) and not any(t.startswith(line.rstrip(":")) for _, _, t in toc):
                toc.append((1, i, f"{line.rstrip(':')} {lines[n + 1]}"))
    with spec.toc.open("w") as out:
        for level, page, title in sorted(toc, key=lambda e: e[1]):
            out.write(f"{level}\t{page}\t{title}\n")
    print(f"{doc.page_count} pages in {spec.cache}")


def need_cache(spec):
    if not spec.toc.exists():
        sys.exit(f"run `spec.py --spec {spec.name} fetch` first")


def toc_entries(spec):
    entries = []
    for line in spec.toc.read_text().splitlines():
        level, page, title = line.split("\t", 2)
        entries.append((int(level), int(page), title))
    return entries


def clause_for(page, entries, text="", pos=None):
    """The last numbered heading before this point of the page.

    Several clauses can start on one page; a heading on the match's page counts
    only if its number appears in the text before the match.
    """
    best = ""
    for _, start, title in entries:
        number = re.match(r"^(Annex [A-Z]|[0-9A-E]+(?:\.[0-9]+)*)[\s:]", title)
        if start > page or not number:
            continue
        if start == page and pos is not None and number.group(1) not in text[:pos]:
            continue
        best = title
    return best


def printed_number(raw):
    """The page number printed in the header or footer, or '-' if there is none.

    The offset from the PDF page drifts within a spec (SBVR's front matter), so
    read it off the page instead of computing it.
    """
    lines = [line.strip() for line in raw.splitlines() if line.strip()]
    for line in lines[:3] + lines[-3:]:
        found = re.fullmatch(r"(?:.*v\d[\d.]*\s+)?(\d{1,4})", line) or re.fullmatch(r"(\d{1,4})\s+.*", line)
        if found:
            return found.group(1)
    return "-"


def search(spec, pattern, limit):
    need_cache(spec)
    rx = re.compile(pattern, re.IGNORECASE)
    entries = toc_entries(spec)
    shown = 0
    for path in sorted(spec.pages.glob("*.txt")):
        page, raw = int(path.stem), path.read_text()
        text = re.sub(r"\s+", " ", raw)
        for m in rx.finditer(text):
            a, b = max(0, m.start() - 160), min(len(text), m.end() + 160)
            where = clause_for(page, entries, text, m.start()) or "front matter"
            print(f"p{page} (printed {printed_number(raw)}) {where}")
            print(f"  {spec.link(page)}")
            print(f"  …{text[a:b]}…\n")
            shown += 1
            if shown >= limit:
                print(f"stopped at {limit}; pass -n for more")
                return


def page(spec, n):
    need_cache(spec)
    path = spec.pages / f"{n:03}.txt"
    if not path.exists():
        sys.exit(f"no page {n}")
    raw = path.read_text()
    where = clause_for(n, toc_entries(spec), "", 0) or "the front matter"
    print(f"PDF page {n}, printed {printed_number(raw)}, from {where}")
    print(spec.link(n))
    print(raw)


def toc(spec, pattern):
    need_cache(spec)
    rx = re.compile(pattern or ".", re.IGNORECASE)
    for level, start, title in toc_entries(spec):
        if rx.search(title):
            print(f"{'  ' * (level - 1)}{title}  p{start}")


def main():
    here = Path(__file__).resolve().parent.parent.name
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--spec", choices=sorted(SPECS), default=here if here in SPECS else None, required=here not in SPECS)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("fetch")
    s = sub.add_parser("search")
    s.add_argument("regex")
    s.add_argument("-n", type=int, default=8)
    p = sub.add_parser("page")
    p.add_argument("n", type=int)
    t = sub.add_parser("toc")
    t.add_argument("regex", nargs="?")
    args = ap.parse_args()
    spec = Spec(args.spec)
    if args.cmd == "fetch":
        fetch(spec)
    elif args.cmd == "search":
        search(spec, args.regex, args.n)
    elif args.cmd == "page":
        page(spec, args.n)
    else:
        toc(spec, args.regex)


if __name__ == "__main__":
    main()
