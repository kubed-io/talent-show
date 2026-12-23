#!/usr/bin/env python3
"""Check the links, anchors, references and one-liners of one repo's docs.

    linkcheck.py <repo-dir> [--wiki DIR] [--siblings DIR] [--no-http] [--keywords FILE]

Reads README.md, CONTRIBUTING.md and every Markdown page of the wiki (the submodule whose URL ends
`.wiki.git`, or --wiki). Reports:

- a reference used with no definition, and a definition nothing uses;
- a relative link in README.md, when the repo publishes a package or an image (the README is
  rendered on the index and the registry, where a relative link breaks);
- a wiki link whose page does not exist, or whose #anchor is no heading of that page;
- a github.com/<owner>/<repo>/blob|tree/main/<path> link whose path is not in the checkout;
- a link to a sibling repo's wiki page that does not exist (siblings are the checkouts beside this
  one, or under --siblings);
- an external URL that does not answer 200 (cached in the temp directory);
- a wiki page no chain of links from Home or the sidebar reaches;
- a keyword (from --keywords: one `word<TAB>url` per line) that a file mentions in prose
  and never links;
- README.md over Docker Hub's 25,000 bytes, and one-liners over 100 characters or unequal.

Exit status 1 when anything is reported.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import subprocess
import sys
import tempfile
import tomllib
import urllib.error
import urllib.request
from pathlib import Path

SKIP_HOSTS = ("example.com", "example.org", "localhost", "127.0.0.1", "0.0.0.0")
CACHE = Path(tempfile.gettempdir()) / "linkcheck-cache.json"
WIKI_SUBMODULE = re.compile(r'path\s*=\s*(\S+)\s*\n\s*url\s*=\s*\S+\.wiki(?:\.git)?\s*$', re.M)

FENCE = re.compile(r"^(```|~~~)")
INLINE_CODE = re.compile(r"`[^`\n]*`")
INLINE = re.compile(r"(!?)\[((?:[^\]\[]|\[[^\]]*\])*)\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)")
REF_USE = re.compile(r"(?<!\!)\[((?:[^\]\[]|\[[^\]]*\])+)\]\[([^\]]*)\]")
SHORTCUT = re.compile(r"(?<![\]\\!])\[([^\]\[\n]+)\](?![\[(:])")
REF_DEF = re.compile(r"^ {0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+[\"'(].*)?\s*$")
HEADING = re.compile(r"^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$")


def strip_code(text: str) -> list[str]:
    """The file's lines with fenced blocks blanked and each inline code span reduced to a word.

    A word, so a link whose text is code (``[`run`][ref]``) is still a link."""
    out, fenced = [], False
    for line in text.splitlines():
        if FENCE.match(line.strip()):
            fenced = not fenced
            out.append("")
            continue
        out.append("" if fenced else INLINE_CODE.sub("code", line))
    return out


def slug(heading: str) -> str:
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", heading)
    text = re.sub(r"[`*_]", "", text) if "_" not in heading else re.sub(r"[`*]", "", text)
    text = text.strip().lower()
    text = re.sub(r"[^\w\- ]", "", text)
    return text.replace(" ", "-")


def anchors(path: Path) -> set[str]:
    seen: dict[str, int] = {}
    found = set()
    fenced = False
    for line in path.read_text().splitlines():
        if FENCE.match(line.strip()):
            fenced = not fenced
            continue
        if fenced:
            continue
        m = HEADING.match(line)
        if not m:
            for a in re.findall(r"<a\s+(?:name|id)=\"([^\"]+)\"", line):
                found.add(a.lower())
            continue
        s = slug(m.group(2))
        n = seen.get(s, 0)
        seen[s] = n + 1
        found.add(s if n == 0 else f"{s}-{n}")
    return found


def wiki_pages(wiki: Path) -> dict[str, Path]:
    """Page name (lowercase, as GitHub serves it) -> file. A wiki is flat by basename."""
    pages = {}
    if wiki.is_dir():
        for p in sorted(wiki.rglob("*.md")):
            if ".git" in p.parts or p.name.endswith(".notes.md"):
                continue
            pages.setdefault(p.stem.lower().replace(" ", "-"), p)
    return pages


def wiki_dir_of(repo: Path) -> str | None:
    """The path of the wiki submodule, read from .gitmodules."""
    modules = repo / ".gitmodules"
    m = WIKI_SUBMODULE.search(modules.read_text()) if modules.exists() else None
    return m.group(1) if m else None


class Checker:
    def __init__(self, repo: Path, wiki_dir: str, siblings: Path, http: bool, keywords: dict[str, str]):
        self.repo = repo
        self.owner, self.name = owner_and_name(repo)
        self.wiki = repo / wiki_dir
        self.siblings = siblings
        self.http = http
        self.keywords = keywords
        self.pages = wiki_pages(self.wiki)
        self.sibling_pages: dict[str, dict[str, Path]] = {}
        self.problems: list[str] = []
        # A README is shown outside its repository only when the repo publishes a package or an image.
        self.published = any((repo / f).exists() for f in ("pyproject.toml", "package.json", "Dockerfile"))
        self.ignore: list[str] = []
        self.urls: dict[str, list[str]] = {}
        self.graph: dict[str, set[str]] = {}

    def say(self, where: Path, msg: str) -> None:
        self.problems.append(f"{where.relative_to(self.repo)}: {msg}")

    def pages_of(self, repo: str) -> dict[str, Path] | None:
        if repo == self.name:
            return self.pages
        if repo not in self.sibling_pages:
            checkout = self.siblings / repo
            wiki = wiki_dir_of(checkout) if checkout.is_dir() else None
            self.sibling_pages[repo] = wiki_pages(checkout / wiki) if wiki else {}
        return self.sibling_pages[repo] or None  # no checkout: the link goes to the HTTP check

    def check_page(self, where: Path, pages: dict[str, Path], page: str, anchor: str, shown: str) -> str | None:
        key = page.rstrip("/").rsplit("/", 1)[-1].lower().replace("%20", "-").removesuffix(".md")
        if not key or page.endswith("/"):  # a folder, as the spec tree links its neighbours
            return None
        target = pages.get(key)
        if target is None:
            self.say(where, f"wiki page not found: {shown}")
            return None
        if anchor and anchor.lower() not in anchors(target):
            self.say(where, f"no heading for #{anchor} in {target.name}: {shown}")
        return key

    def check_file(self, path: Path, in_wiki: bool) -> None:
        text = path.read_text()
        lines = strip_code(text)
        body = "\n".join(lines)
        defs: dict[str, str] = {}
        for line in lines:
            m = REF_DEF.match(line)
            if m:
                key = m.group(1).lower()
                if key in defs and defs[key] != m.group(2):
                    self.say(path, f"reference [{m.group(1)}] defined twice")
                defs[key] = m.group(2)
        prose = "\n".join("" if REF_DEF.match(line) else line for line in lines)
        used: set[str] = set()
        targets: list[tuple[str, str]] = []  # (link text, url)
        for m in INLINE.finditer(prose):
            targets.append((m.group(2), m.group(3)))
        rest = INLINE.sub("", prose)
        for m in REF_USE.finditer(rest):
            key = (m.group(2) or m.group(1)).lower()
            used.add(key)
            if key in defs:
                targets.append((m.group(1), defs[key]))
            else:
                self.say(path, f"reference [{m.group(2) or m.group(1)}] has no definition")
        rest = REF_USE.sub("", rest)
        for m in SHORTCUT.finditer(rest):
            key = m.group(1).lower()
            if key in defs:
                used.add(key)
                targets.append((m.group(1), defs[key]))
        for key in sorted(set(defs) - used):
            self.say(path, f"reference [{key}] is defined and never used")

        me = path.stem.lower()
        out = self.graph.setdefault(me, set()) if in_wiki else set()
        for shown_text, url in targets:
            self.check_target(path, in_wiki, url, out)

        linked_text = " ".join(t for t, _ in targets).lower()
        linked_urls = {u.rstrip("/") for _, u in targets}
        handwritten = not text.lstrip().startswith("<!-- Generated by") and "superpowers" not in path.parts
        for word, url in self.keywords.items() if handwritten else ():
            # As the glossary spells it: "Cursor" is the editor, "cursor" is a word.
            if re.search(rf"(?<![\w/-]){re.escape(word)}(?![\w-])", body) and not (
                word.lower() in linked_text or url.rstrip("/") in linked_urls
            ):
                self.say(path, f"mentions {word} and never links it ({url})")

    def check_target(self, where: Path, in_wiki: bool, url: str, out: set[str]) -> None:
        if url.startswith(("mailto:", "skill://", "rule://", "prompt://", "agent://")):
            return
        if url.startswith("#"):
            if url[1:].lower() not in anchors(where):
                self.say(where, f"no heading for {url}")
            return
        own_wiki = f"https://github.com/{self.owner}/"
        if url.startswith(own_wiki):
            parts = url[len(own_wiki):].split("/", 2)
            repo = parts[0].split("#")[0].split("?")[0]
            kind = parts[1].split("#")[0] if len(parts) > 1 else ""
            pages = self.pages_of(repo)
            if kind == "wiki" and pages is not None:
                tail = parts[2] if len(parts) > 2 else "Home"
                page, _, anchor = tail.partition("#")
                key = self.check_page(where, pages, page or "Home", anchor, url)
                if key and repo == self.name:
                    out.add(key)
                return
            if kind in ("blob", "tree") and repo == self.name and len(parts) > 2:
                ref, _, rel = parts[2].partition("/")
                rel = rel.split("#")[0].split("?")[0]
                if ref == "main" and not (self.repo / rel).exists():
                    self.say(where, f"path not in the checkout: {url}")
                return
        if url.startswith(("http://", "https://")):
            host = url.split("/")[2].split(":")[0]
            if not any(host == h or host.endswith("." + h) for h in SKIP_HOSTS):
                self.urls.setdefault(url.split("#")[0], []).append(str(where.relative_to(self.repo)))
            return
        # relative
        target, _, anchor = url.partition("#")
        if in_wiki:
            key = self.check_page(where, self.pages, target, anchor, url)
            if key:
                out.add(key)
            return
        if where.name == "README.md" and self.published:
            self.say(where, f"relative link breaks on PyPI and Docker Hub: {url}")
        if not (where.parent / target).exists():
            self.say(where, f"relative path does not exist: {url}")

    def check_http(self) -> None:
        cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
        todo = [u for u in self.urls if cache.get(u) != 200]

        def fetch(url: str) -> tuple[str, int | str]:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (docs link check)"})
            for attempt in range(2):
                try:
                    with urllib.request.urlopen(req, timeout=20) as r:
                        return url, r.status
                except urllib.error.HTTPError as e:
                    if e.code in (429, 503) and attempt == 0:
                        continue
                    return url, e.code
                except Exception as e:  # noqa: BLE001
                    if attempt == 1:
                        return url, type(e).__name__
            return url, "failed"

        with concurrent.futures.ThreadPoolExecutor(6) as pool:
            for url, status in pool.map(fetch, todo):
                cache[url] = status
        CACHE.write_text(json.dumps(cache, indent=1, sort_keys=True))
        for url, wheres in sorted(self.urls.items()):
            if cache.get(url) != 200:
                self.problems.append(f"{', '.join(sorted(set(wheres)))}: {cache.get(url)} from {url}")

    def check_orphans(self) -> None:
        if not self.pages:
            return
        seen, queue = set(), [k for k in ("home", "_sidebar", "_footer") if k in self.pages]
        while queue:
            k = queue.pop()
            if k in seen:
                continue
            seen.add(k)
            queue.extend(self.graph.get(k, ()))
        for key, path in sorted(self.pages.items()):
            if key not in seen and "plans" not in path.relative_to(self.wiki).parts:
                self.problems.append(f"{path.relative_to(self.repo)}: no link from Home or the sidebar reaches this page")

    def check_oneliners(self) -> None:
        found: dict[str, str] = {}
        py = self.repo / "pyproject.toml"
        if py.exists():
            found["pyproject.toml"] = tomllib.loads(py.read_text())["project"].get("description", "")
        sj = self.repo / "server.json"
        if sj.exists():
            found["server.json"] = json.loads(sj.read_text()).get("description", "")
        for where, text in found.items():
            if len(text) > 100:
                self.problems.append(f"{where}: description is {len(text)} characters, over 100")
        if len(set(found.values())) > 1:
            self.problems.append("pyproject.toml and server.json descriptions differ")
        readme = self.repo / "README.md"
        if readme.exists() and len(readme.read_bytes()) > 25000:
            self.problems.append(f"README.md is {len(readme.read_bytes())} bytes, over Docker Hub's 25,000")

    def run(self) -> int:
        for name in ("README.md", "CONTRIBUTING.md"):
            p = self.repo / name
            if p.exists():
                self.check_file(p, in_wiki=False)
        for p in sorted(set(self.pages.values())):
            if "plans" in p.relative_to(self.wiki).parts:  # history: a link target, never rewritten
                self.graph.setdefault(p.stem.lower(), set())
                continue
            self.check_file(p, in_wiki=True)
        self.check_orphans()
        self.check_oneliners()
        if self.http:
            self.check_http()
        self.problems = [p for p in self.problems if not any(re.search(i, p) for i in self.ignore)]
        for line in self.problems:
            print(line)
        print(f"-- {self.name}: {len(self.problems)} problem(s), {len(self.pages)} wiki pages, {len(self.urls)} external URLs")
        return 1 if self.problems else 0


def owner_and_name(repo: Path) -> tuple[str, str]:
    """The GitHub owner and repository, from the origin remote."""
    url = subprocess.run(
        ["git", "-C", str(repo), "remote", "get-url", "origin"], capture_output=True, text=True
    ).stdout.strip()
    m = re.search(r"github\.com[:/]([\w.-]+)/([\w.-]+?)(?:\.git)?$", url)
    return (m.group(1), m.group(2)) if m else ("", repo.name)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("repo", type=Path)
    ap.add_argument("--wiki", help="the wiki folder, when it is not a .wiki.git submodule")
    ap.add_argument("--siblings", type=Path, help="where the sibling repos are checked out")
    ap.add_argument("--no-http", action="store_true")
    ap.add_argument("--keywords", type=Path)
    ap.add_argument("--ignore", action="append", default=[], metavar="REGEX",
                    help="drop problems that match, for a fault you cannot fix (repeatable)")
    args = ap.parse_args()
    repo = args.repo.resolve()
    wiki = args.wiki or wiki_dir_of(repo) or "wiki"
    keywords = {}
    if args.keywords:
        for line in args.keywords.read_text().splitlines():
            if line.strip() and not line.startswith("#"):
                word, _, url = line.partition("\t")
                keywords[word.strip()] = url.strip()
    siblings = (args.siblings or repo.parent).resolve()
    checker = Checker(repo, wiki, siblings, not args.no_http, keywords)
    checker.ignore = args.ignore
    return checker.run()


if __name__ == "__main__":
    sys.exit(main())
