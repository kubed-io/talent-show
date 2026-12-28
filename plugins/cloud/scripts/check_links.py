#!/usr/bin/env python3
"""List the relative Markdown links and #anchors under a folder that resolve to nothing.

usage: check_links.py [--strict] [folder]    (default: the plugin this script is in)

Also warns about pages that are hard to leave or to find. An eval's files are not pages.
  dead end   a page that links to fewer than two other pages
  orphan     a page no other page links to, or one that no other page of its own skill links to
  one way    a provider's router and a job's page for that provider, where only one links to the other
Exit 0 when every link resolves, 1 when one does not, 2 on a bad folder. With --strict a warning
counts as a failure too.
"""

import re
import sys
from pathlib import Path
from urllib.parse import unquote

FENCE = re.compile(r"^[ \t>]*(`{3,}|~{3,})(.*)$")
CODE_SPAN = re.compile(r"(?<!`)(`+)(?!`)((?:(?!\n[ \t]*\n).)+?)(?<!`)\1(?!`)", re.S)
TARGET = r"(<[^<>\n]*>|(?:[^()\s]|\([^()\s]*\))+)"
INLINE = re.compile(r"\]\(\s*" + TARGET + r"""(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)""")
REFERENCE = re.compile(r"^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]+(<[^<>\n]*>|\S+)", re.M)
SCHEME = re.compile(r"^(?:[a-z][a-z0-9+.-]+:|//)", re.I)
PROVIDERS = ("aws", "azure", "gcp")
HEADING = re.compile(r"^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$", re.M)
HTML_ANCHOR = re.compile(r"""<[a-z][^>]*?\s(?:id|name)=["']([^"']+)["']""", re.I)


def blank(text):
    return re.sub(r"[^\n]", " ", text)


def prose(path):
    """The file without frontmatter and fenced blocks, its line numbers unchanged."""
    lines = path.read_text(encoding="utf-8").split("\n")
    if lines[0] == "---" and "---" in lines[1:]:
        end = lines.index("---", 1) + 1
        lines[:end] = [""] * end
    fence = None
    for number, line in enumerate(lines):
        match = FENCE.match(line)
        if fence:
            if match and match[1].startswith(fence) and not match[2].strip():
                fence = None
            lines[number] = ""
        elif match and not (match[1][0] == "`" and "`" in match[2]):
            fence = match[1]
            lines[number] = ""
    return "\n".join(lines)


def slug(heading):
    """The anchor GitHub gives a heading."""
    parts = re.split(r"(`[^`]*`)", heading)
    for i, part in enumerate(parts):
        if part.startswith("`"):
            parts[i] = part[1:-1]
            continue
        part = re.sub(r"!?\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])", r"\1", part)
        part = re.sub(r"<[^>]+>", "", part)
        parts[i] = re.sub(r"(?<!\w)(_+)(?=\S)(.+?)(?<=\S)\1(?!\w)", r"\2", part)
    return re.sub(r"[^\w\- ]", "", "".join(parts).strip().lower()).replace(" ", "-")


def anchors(path):
    text = prose(path)
    found = set(HTML_ANCHOR.findall(text))
    seen = {}
    for heading in HEADING.findall(text):
        base = name = slug(heading)
        while name in seen:
            seen[base] += 1
            name = f"{base}-{seen[base]}"
        seen[name] = 0
        found.add(name)
    return found


def links(path):
    text = CODE_SPAN.sub(lambda m: blank(m[0]), prose(path))
    for pattern in (INLINE, REFERENCE):
        for match in pattern.finditer(text):
            yield text.count("\n", 0, match.start(1)) + 1, match[1].strip("<>")


def problem(source, link):
    if SCHEME.match(link):
        return None
    target, _, anchor = link.partition("#")
    path = source.parent / unquote(target.partition("?")[0]) if target else source
    if target.startswith("/") or not path.exists():
        return "no such file"
    if not anchor:
        return None
    if path.is_dir():
        path = path / "README.md"
    if path.suffix.lower() != ".md":
        return None
    if not path.exists() or unquote(anchor) not in anchors(path):
        return "no such heading"
    return None


def pages_linked(source, pages):
    """The other pages a page links to."""
    found = set()
    for _, link in links(source):
        target = unquote(link.partition("#")[0].partition("?")[0])
        if target and not SCHEME.match(link) and not target.startswith("/"):
            path = (source.parent / target).resolve()
            if path in pages and path != source:
                found.add(path)
    return found


def skill_of(root, page):
    parts = page.relative_to(root).parts
    return parts[1] if parts[0] == "skills" and len(parts) > 2 else None


def crossings(root, pages):
    """Each job's page for a provider, with that provider's router: <job>/<provider>/SKILL.md or
    <job>/references/<provider>.md or <provider>-<platform>.md."""
    for page in sorted(pages):
        job, parts = skill_of(root, page), page.relative_to(root).parts[2:]
        if job is None or job in PROVIDERS or len(parts) != 2:
            continue
        folder, name = parts
        provider = folder if name == "SKILL.md" else re.split(r"[-.]", name)[0] if folder == "references" else None
        router = root / "skills" / str(provider) / "SKILL.md"
        if provider in PROVIDERS and router in pages:
            yield page, router


def warnings(root):
    pages = {p.resolve() for p in root.rglob("*.md") if "evals" not in p.relative_to(root).parts}
    out = {page: pages_linked(page, pages) for page in pages}
    for page in sorted(pages):
        name, skill = page.relative_to(root), skill_of(root, page)
        if len(out[page]) < 2:
            yield "dead end", f"{name}: links to {len(out[page])} other page(s)"
        sources = {p for p in pages if page in out[p]}
        if not sources:
            yield "orphan", f"{name}: no page links to it"
        elif skill and page != root / "skills" / skill / "SKILL.md" and skill not in {skill_of(root, p) for p in sources}:
            yield "orphan", f"{name}: no page of the skill {skill} links to it"
    for page, router in crossings(root, pages):
        for source, target in ((page, router), (router, page)):
            if target not in out[source]:
                yield "one way", f"{source.relative_to(root)}: does not link to {target.relative_to(root)}"


def main(argv):
    strict = "--strict" in argv
    folders = [a for a in argv[1:] if a != "--strict"]
    root = Path(folders[0] if folders else Path(__file__).resolve().parent.parent).resolve()
    if not root.is_dir():
        print(f"not a folder: {root}", file=sys.stderr)
        return 2
    files = sorted(root.rglob("*.md"))
    total = broken = 0
    for path in files:
        for line, link in links(path):
            total += 1
            why = problem(path, link)
            if why:
                broken += 1
                print(f"{path.relative_to(root)}:{line}: {why}: {link}")
    counts = {"dead end": 0, "orphan": 0, "one way": 0}
    for kind, message in warnings(root):
        counts[kind] += 1
        print(f"{kind}: {message}")
    print(f"{len(files)} files, {total} links, {broken} broken; "
          + ", ".join(f"{count} {kind}" for kind, count in counts.items()))
    return 1 if broken or strict and any(counts.values()) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
