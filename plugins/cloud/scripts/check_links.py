#!/usr/bin/env python3
"""Check the links between the Markdown files of a plugin.

usage: check_links.py [--strict] [folder]    (default: the plugin this script is in)

An error, always:
  no such file, no such heading   the link resolves to nothing
  leaves the skill                a relative link to a file outside the skill it is in
  address                         a skill://, prompt://, agent:// or rule:// address, right in one library only
A link to another skill, a prompt, an agent or a rule of the plugin goes by name: <plugin>:<skill>,
<plugin>:<skill>/<path>, <plugin>:<prompt, agent or rule>. Names of other plugins are not checked.

A warning, and an error with --strict:
  dead end   a page that links to fewer than two other pages
  orphan     a page no other page links to, or one that no other page of its own skill links to
  one way    a provider's router and a job's page for that provider, where only one links to the other
An eval's files are not pages, nor is the plugin's README, which is for people: only their links are resolved.
Exit 0 when all is well, 1 when it is not, 2 on a bad folder.
"""

import json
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
ADDRESS = re.compile(r"\b(?:skill|prompt|agent|rule)://\S*")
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


def plugin_name(root):
    manifest = root / ".claude-plugin/plugin.json"
    return json.loads(manifest.read_text())["name"] if manifest.exists() else root.name


def skill_of(root, page):
    parts = page.relative_to(root).parts
    return parts[1] if parts[0] == "skills" and len(parts) > 2 else None


def is_page(root, path):
    return "evals" not in path.relative_to(root).parts and path != root / "README.md"


def resolve(root, source, link):
    """The files a link names, and its anchor. None for a link that is not to this plugin."""
    target, _, anchor = link.partition("#")
    target = unquote(target.partition("?")[0])
    name = f"{plugin_name(root)}:"
    if target.startswith(name) and not target.startswith(name + "/"):
        skill, _, path = target[len(name):].partition("/")
        if path:
            return [root / "skills" / skill / path], anchor
        # A prompt and a skill may share a name, and then the name is a link to both.
        places = [root / "skills" / skill / "SKILL.md", *(root / kind / f"{skill}.md" for kind in ("commands", "agents", "rules"))]
        return [p for p in places if p.exists()] or places[:1], anchor
    if SCHEME.match(link):
        return None
    return [(source.parent / target).resolve() if target else source], anchor


def problem(root, source, link):
    found = resolve(root, source, link)
    if found is None:
        return None
    paths, anchor = found
    path = paths[0]
    if link.startswith("/") or not path.exists():
        return "no such file"
    if not SCHEME.match(link) and path != source and is_page(root, source):
        skill = skill_of(root, source)
        if skill is None or (root / "skills" / skill) not in path.parents:
            return "leaves the skill, use its name"
    if not anchor:
        return None
    if path.is_dir():
        path = path / "README.md"
    if path.suffix.lower() != ".md":
        return None
    if not path.exists() or unquote(anchor) not in anchors(path):
        return "no such heading"
    return None


def addresses(path):
    """Library addresses anywhere in the text, code and frontmatter included."""
    for number, line in enumerate(path.read_text(encoding="utf-8").split("\n"), 1):
        for match in ADDRESS.finditer(line):
            yield number, match[0].rstrip("`.,;:)\"'")


def pages_linked(root, source, pages):
    """The other pages a page links to."""
    found = set()
    for _, link in links(source):
        for path in (resolve(root, source, link) or ([],))[0]:
            if path in pages and path != source:
                found.add(path)
    return found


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
    pages = {p for p in root.rglob("*.md") if is_page(root, p)}
    out = {page: pages_linked(root, page, pages) for page in pages}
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
            why = problem(root, path, link)
            if why:
                broken += 1
                print(f"{path.relative_to(root)}:{line}: {why}: {link}")
        for line, address in addresses(path) if is_page(root, path) else ():
            broken += 1
            print(f"{path.relative_to(root)}:{line}: address, use its name: {address}")
    counts = {"dead end": 0, "orphan": 0, "one way": 0}
    for kind, message in warnings(root):
        counts[kind] += 1
        print(f"{kind}: {message}")
    print(f"{len(files)} files, {total} links, {broken} broken; "
          + ", ".join(f"{count} {kind}" for kind, count in counts.items()))
    return 1 if broken or strict and any(counts.values()) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
