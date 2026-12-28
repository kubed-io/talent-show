#!/usr/bin/env python3
"""List the relative Markdown links and #anchors under a folder that resolve to nothing.

usage: check_links.py [folder]    (default: the plugin this script is in)
Exit 0 when every link resolves, 1 when one does not, 2 on a bad folder.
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


def main(argv):
    root = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parent.parent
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
    print(f"{len(files)} files, {total} links, {broken} broken")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
