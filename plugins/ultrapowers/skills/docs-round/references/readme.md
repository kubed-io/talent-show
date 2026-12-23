# The README

A README is read by a stranger deciding whether to try the project. It advertises. The wiki
explains. `natural-writing` and `humanizer` cover the sentences; this page covers the shape.

## Where it is rendered

The same file is shown on the repository, on the package index and on the container registry.
Write for the weakest renderer.

| | GitHub | PyPI | Docker Hub |
|---|---|---|---|
| Absolute links and images, tables, badges | yes | yes | yes |
| Relative links and images | yes | no: there is no repository to resolve them against | no |
| Reference-style links (`[n8n][]`) | yes | yes | standard Markdown; look at the page after the first push |
| Alerts (`> [!NOTE]`) | yes | yes | no: the marker shows as text |
| Mermaid | yes | no | assume no |
| HTML comments | hidden | stripped | assume hidden |

So: absolute `https://` URLs for every link and image, the licence and CONTRIBUTING included; no
alerts, no Mermaid, no `<picture>`, and no link to a heading of the README itself. Docker Hub cuts the text at 25,000 bytes. A marker a registry
reads in the README, such as `<!-- mcp-name: … -->`, stays where it is.

## Shape

1. **The name, then the opening.** A bold tagline of two to six words, and one or two sentences:
   what it is, who it is for, what sets it apart. A reader who stops here knows whether to go on.
2. **Badges**, if the project has them. Version, CI, licence, the registries.
3. **Three to seven features**, most distinctive first. Each is one section:
   - what you get, in the reader's terms, in a short paragraph or two;
   - one example, taken from the command ledger; if it needs a server running, the sentence
     before it says which one ("with the quick start below running");
   - a line of links to the wiki pages that explain it.
4. **Install.** One-liners per channel, then the sentence that says what they need, then the
   smallest block that gives a working result. A one-liner that starts and does nothing useful
   until a setting is given says so in the next sentence, not two sections later.
5. **Quick start.** The shortest path to seeing it work, with a way to check that it did.
6. **Where next.** The wiki's main pages, the sibling projects, how to contribute, where to ask.
7. **References.** The outside projects and protocols the page names, one line each.
8. **Licence**, then the link definitions.

A library's README differs in two places: the example is code, and the quick start is one file a
reader can copy and run. Name the extras each feature needs, and quote the brackets
(`pip install "pkg[extra]"`): zsh reads them as a pattern.

A section that needs a third paragraph holds material for the wiki. A table that only lists things
(every tool, every setting, every header) is reference: the wiki has the full one, and the README
may show a taste of it.

## The fault to fix: robotic

A sentence that states a mechanism tells the reader how the thing works. Say what they get.

| Before | After |
|---|---|
| A step is a tool call, checked against the live schemas when it is saved. | Saving checks every step against the live tool schemas, so a typo fails when you save the flow, before it can stop a run halfway through a form. |
| A header beats the URL. It is a plumbed constant, never a tool argument. | Send the same setting as a header and the header wins over the URL, so a scope pinned in a credential or a gateway route can't be edited away. |
| The image bakes nothing. A source is a dependency: a URL and a credential reference. | Your skills don't have to move. The server fetches what your config names when it starts. |

Give the writer a README the maintainer likes as a voice sample, and say which of its habits not
to copy.

## What comes out

- roadmaps and "not built yet" lists (issues hold them)
- version banners ("as of 0.11"): the badge carries the version
- migration notes and old names: one line in the wiki
- design reasoning: the wiki's explanation pages, or the spec
- anything experimental, unless it is labelled so in the wiki and left out of the pitch

## Links

- Every brand, protocol and tool is a link where the page first names it, and again in a section a
  reader may land on. The glossary gives each word one URL.
- Reference style keeps the prose readable: `[n8n][]` in the sentence, `[n8n]: https://n8n.io/` in
  one sorted block at the bottom. Give each wiki page a reference too (`[wiki-flows]: …/wiki/Flows`).
- Link text says where it goes. One text, one target.
- The projects of a family link each other: what each is built on, and its siblings.

## Claims

The writer keeps a claims ledger: each factual claim in the README beside the spec ID, the symbol
or the test that proves it. Cite the spec by its ID, such as `PROC-3`, where the spec has IDs
([model-docs](../../model-docs/SKILL.md)), and by file and section where it has none. A claim
without a row comes out. The reviewer reads the ledger first:
it is the fastest way to find a sentence that sells something the code doesn't do.

Words that need a row of their own: any, every, never, always, "in seconds", a count ("twenty
actions"), and a time ("about 15 seconds").

## Before it is handed back

- the link checker reports nothing for the README
- the tests that read the README pass: a suite may pin a sentence, a size or a name in it. When a
  sentence a test looks for moves to the wiki, point the test at the wiki page
- every command is `PASS` in the ledger, or its verified fix
- read once as a stranger with two minutes: what is it, why this one, how do I try it
