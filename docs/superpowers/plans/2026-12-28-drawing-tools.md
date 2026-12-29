# Drawing tools: plan

> **History.** Drafted 2026-12-28 with [the design](2026-12-28-drawing-tools-design.md). What must be true is in
> [the spec](../specs/drawing-tools/spec.md): its words, rules (RULE-n), parts (SYS-n) and requirements (DRW-n). This plan says in what
> order they become true.

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers' subagent-driven-development to run this plan task by task.

**Goal:** one skill, `modeling:drawing-tools`, and one drawing agent that draw the same model the same way in draw.io, Lucid, Mermaid and PlantUML.

**Three releases.** Each is useful alone, and each is one pull request.

| Release | Holds | Needs |
|---|---|---|
| 1. Light | The router, which reads the workspace's tool from its `AGENTS.md`. A short page for each tool: Lucid's points to its own server and guides, draw.io's to the draw.io plugin. The shared pages on look, layout and infrastructure. The notations' links to it | Nothing more: no test document, no change to a server, no new name for an old thing |
| 2. The same in every tool | The research and what it adds to the tool pages, the drawing agent and its briefs, IDs in every tool, the drawing list, the check for false stops, the drift report (tasks 1 to 3, 5 to 7b, 9) | One blank Lucid document. kb-agents' fix ([#76](https://github.com/kubed-io/talent-show/issues/76)) |
| 3. draw.io moves in | Task 8 and task 10 | Release 2 |

**Release 1 in full:** task 4, with each tool page written from what its vendor's own guide says and what we know already: no more than a screen each, every statement about a tool checked in its docs. One
trial per tool on a plain request, by someone who sees only the skill. RULE-13 holds from release 2 on: until then a page says that its research is still to come.

## Where we are

- The shape was tried with a rough copy on mcp-kb 0.5.0: sub-skills, relative links and the agent are served, and a library that names `drawio` alone brings `modeling` with it.
- Lucid's documentation says that a shape can hold a named field that a script writes and reads. Nobody has tried it on a document.
- draw.io is the only tool with skills today: about 4,500 words in four skills, sixteen pages of kinds, three scripts.
- 11 files of `modeling` link to draw.io by name, and so do files of `ultrapowers`, `kb-agents` and `kubed-harness`.

## Global Constraints

- **Public repository.** `example.com` names and made-up companies only. Nothing from a real person's or customer's diagram, in a page, a case or a picture. Commits are signed, with the GitHub noreply address.
- **One test document in Lucid.** Runs touch only a blank document made for this work, a page per run. No other document is opened, searched for or listed. Dr K says yes to it first, and it is deleted at the end by them or on their word.
- **Research before text.** No tool skill is written before its research page and its baseline are recorded (RULE-13).
- **Checked claims.** Each symbol, call and setting on a page was rendered or run, or is cited. What could not be checked is left out.
- **Links** by name between skills, relative inside one, never an address.
- **Sizes.** The `drawing-tools` router and each tool's `SKILL.md` stay under 700 words. A shared page has one topic.
- **No new names for old things** in the first pull request.

## Checks

- `claude plugin validate .`, and the same for `plugins/modeling` and `plugins/drawio`.
- The link check from `plugins/cloud/scripts/check_links.py`, moved to `scripts/` so that every plugin can use it (`--strict`).
- A search that finds a tool's own words on a shared page (RULE-2), and the seven headings in each tool skill (RULE-3).
- The spec's check over `docs/superpowers/specs/drawing-tools`, with `--cite` for the plans.

## The two tests

**What does it know already?** (per tool, before any text) A model with no skill and no web access, on sonnet and on haiku, three times each:

1. draws each kind that matters for the tool, from the same written model;
2. answers a short list of closed questions about the tool: how a symbol is written, what a call returns, what fails without a word.

Each drawing is rendered and each answer is held against the vendor's docs and the renderer. The research page has one row per fact: what the model
said, how often it was right, what is true, how we know, and whether it goes into the skill. Facts that both models get right every time stay out.

**Does it say the same?** (across tools) Three written models: a process with two participants and an exception path, a state machine with a
nested state, and an infrastructure with two accounts. Each is drawn in each tool. A reader that sees the picture alone, and not the model or
the tool's name, lists the elements and relations. A script compares the list with the model. Direction, grouping and what colour means are compared between the four.

## Task 1: can each tool carry an ID?

**Makes true:** the ground for DRW-3. **Needs:** Dr K's yes to one blank Lucid document.

- [x] Lucid: add the field `spec` to a shape by script. Read it back in a new script, after a copy of the shape and after an edit of its text. See whether `fetch` shows it. Find out whether all IDs of a page can be read in one call.
- [ ] Mermaid and PlantUML: try a comment line per element, `spec: <name> = PROC-3`, in each kind. It must not change the picture. Then see what is left of it after an import into Lucid and into draw.io.
- [x] Write the answers into the design's table. If Lucid can't keep the field, the replacement is a table of shape and ID in the docs, and DRW-3 says so.

## Task 2: research, per tool

**Makes true:** RULE-13's ground. **Files:** `docs/superpowers/plans/2026-12-28-drawing-tools-research-<tool>.md`, four of them.

One subagent per tool, one after the other. **First: does the vendor publish skills of its own?** Lucid does, and jgraph has one for draw.io. Where there are, read them
whole, and the question becomes what a model still gets wrong *with* them. Then the first test above, then the vendor's docs for the gaps only.

- [ ] Lucid first, since it is wanted first, and briefly: which of its guides answers what, and what none of them says. Then only for that: the script calls for shapes, lines, containers, data fields, BPMN and UML; what its own guides (`lucid://skills`) say already; what needs a paid feature or a library; what an edit does while a person has the document open. SysML has no shapes of its own: which ones stand in?
- [ ] Mermaid: which kinds it has, which symbols of BPMN, UML and SysML are missing, which kinds are marked experimental, what differs between the renderers people use (GitHub, VS Code, Lucid, draw.io), what breaks a label.
- [ ] PlantUML: the same, and what needs Graphviz, how to steer its layout, the C4 and cloud icon libraries and whether they load without the internet.
- [ ] draw.io: only what its skills state today and models know anyway, so that the move can drop it.
- [ ] A table over the four: kind against tool, with "own symbols", "with a replacement" or "don't". It becomes `kinds.md`.

## Task 3: the baseline of the second test

**Makes true:** nothing yet; it shows what is wrong. **Files:** `plugins/modeling/skills/drawing-tools/evals/`.

- [ ] Write the three models, the reader's prompt and the comparing script.
- [ ] Draw each in each tool with no skill, on sonnet, three times. Record what differs: missing relations, wrong symbols, direction, colour.

## Task 4: the router and the shared pages

**Makes true:** RULE-1, RULE-2, RULE-5, SYS-2, SYS-3.

- [ ] Move what holds for every tool out of `drawio:style` into `look.md`, `palettes.md` and `layout.md`. `drawio:style` keeps the style strings and links up. No sentence lives twice.
- [ ] `kinds.md` from Task 2's table, `spec-ids.md`, `review.md`, and `infrastructure.md`: accounts, networks and services, with the vendors' shapes and nested groups; how much belongs on one page, and what to leave out. It starts from the design's "What one real drawing taught".
- [ ] The router: pick the tool, the steps of any drawing, one row per tool. For draw.io it leads to `drawio:editor` for now, "if the drawio plugin is there".
- [ ] The notations' pages link to `drawing-tools` in place of draw.io.

## Task 5: Lucid

**Makes true:** SYS-5, DRW-10, and DRW-7 and DRW-8 for Lucid.

- [x] One short page under the seven headings, mostly links: the server's own guides and documentation, and only what they leave out (the spec ID, our look, SysML, care with other people's documents).
- [ ] **Decide the list's form first.** The design names what it holds, and no file can be written or read from that alone. Missing: the names of the keys, how pages are
  told apart, whether a line is an entry of its own (it can carry an ID and hang loose at one end), and in which coordinates the places are when a tool gives them within a box.
- [ ] How to save the page as a drawing list, from a script: `fetch` shows no IDs, and drops loose lines. The spec's check takes that list as `--diagram`, beside a `.drawio` file (DRW-3 for Lucid), and names false stops, shapes without a name and shapes in two containers (DRW-10).
- [ ] A case that edits an existing page: add one thing, and everything else must be as it was.
- [ ] Runs with the server alone, and with the server and our page. A line that changes nothing goes.

## Task 6: Mermaid and PlantUML

**Makes true:** SYS-6, SYS-7, and DRW-7 for them.

- [ ] A page each, as long as the research calls for. A tool where the skill brings no gain gets its gaps and nothing more (ADV-2).
- [ ] When to choose text over a canvas, by who reads it and where it is shown.

## Task 7: the agent and its briefs, then the first release

**Makes true:** SYS-8, SYS-9, DRW-1, DRW-2, DRW-4, DRW-6, DRW-9.

- [x] The briefs without a tool's name: "open, change, look, save", and the tool skill says how. Each is named for its object: `new-drawing`, `edit-drawing`, `tidy-drawing`, `style-drawing`, `review-drawing`. The last, `reconcile-diagram`, moves here from the drawio plugin with its name.
- [x] `modeling:diagrammer` preloads `drawing-tools`. The draw.io plugin's own agent goes back to draw.io alone.
- [x] `reconcile-diagram` in two halves for any tool: report what is out of date (DRW-9), and stop there unless the person says to go on. Only the user's own drawing, tied to its docs, gets the second half; for somebody else's, offer one of our own beside it.
- [x] The router finds the workspace's tool under `## Diagrams` in its `AGENTS.md` (RULE-14).
- [x] A draw and an edit in a `.drawio` file and in Mermaid.
- [ ] The same in Lucid, in the test document, and in a live draw.io editor.
- [ ] The second test again, with the skills. Dr K sees the four drawings of each model side by side.
- [ ] Served by a local mcp-kb in both libraries, and installed. Then the pull request.

## Task 7b: one library brings it all

**Makes true:** DRW-11, DRW-12. **Files:** `plugins/kb-agents/hooks/`, `plugins/ultrapowers`, `plugins/modeling/rules/`.

- [x] kb-agents loads the agents of a library's included plugins, as it walks down for rules. The same agent from two libraries is loaded once. A test first for each.
- [x] The same rule from two libraries is applied once. The test uses what happened: one plugin on its own and inside another. The rows of a rule don't name its plugin, as an agent's do: if kb-agents can't tell without it, that is an issue for mcp-kb.
- [ ] A test of rules end to end, on a local mcp-kb and a real session: an always-on rule, one for a file type, and one from an included plugin. Each comes once, its links open, and it comes again after a compaction.
- [x] A `drawing` rule in `modeling`, for drawing files: three lines, each a link to a skill or a prompt.
- [x] `ultrapowers`: `reconcile-docs` and `model-docs` hand their drawing to `modeling`'s agent and briefs, by name.
- [ ] What the main session sees at its start, counted in words before and after. It must not grow by more than the new agent's line and the prompts' lines.

## Task 8: draw.io moves in

**Makes true:** SYS-4, SYS-10, DRW-5.

- [ ] Before anything moves: run the draw.io cases, and record passes and tokens.
- [ ] `editor`, `diagram-types`, `xml` and what is left of `style` become `drawing-tools/drawio/` with its pages and scripts. What the research showed to be known anyway goes.
- [ ] `plugins/drawio` keeps its prompts and its rule, which load the skill from `modeling`. `ultrapowers` no longer depends on it.
- [ ] Every link and script path in the repository, `ultrapowers`, `kb-agents` and `kubed-harness` included. A table of old and new names in the changelog.
- [ ] Two prompts called `ultrapowers_review` clash when `ultrapowers` pulls in its dependencies, which is why the server has that switched off. See whether the smaller plugin ends it.
- [ ] The draw.io cases again.

## Task 9: the spec check reads every tool

**Makes true:** DRW-3.

- [x] `check.py --diagram` takes a Mermaid and a PlantUML file, or Markdown with blocks of them, beside `.drawio`.
- [ ] It takes a drawing list, once task 5 has settled its form.
- [x] `reconcile-diagram` works from the IDs in any of them.

## Task 10: what the servers must change

Not in this repository, and each needs Dr K's word:

- [ ] The `drawio` library names `drawio` alone, and its note points to the new address of the skill. Its pinned commit moves.
- [ ] The `modeling` library's description says that it draws, too.
- [ ] The `ultrapowers` library names `modeling` no more, and has its dependencies switched on.

## Questions for Dr K

| Before | Question | Recommendation |
|---|---|---|
| Task 4 | How do you want infrastructure drawn: what is a box, what groups what, which way does it flow? | We draft it from one drawing of yours that you like, with the names changed |
| Task 6 | Where do your Mermaid and PlantUML diagrams get shown? | It decides which renderer is the reference |
| Task 8 | May the old draw.io skill names go, with no stubs? | Yes: a stub costs every session something |

Answered: the runs may use one blank Lucid document. It is there, named as a test that is safe to delete, and its pages wait for Dr K to look at them.

## Log

- 2026-12-29: the diagrammer in Lucid, on the test document, started by `new-drawing` and then `edit-drawing`. From a page of text it drew a BPMN process with its IDs, named what the
  text left open, and called nothing that it must not. The edit: a comparison made apart from the agent found 33 of 38 elements unchanged, and its report named the other five and
  the two new ones. Started as the first thing under `-p`, it had no Lucid tools, since the connector came up later: it made nothing and said why.
- 2026-12-28: the diagrammer, its six briefs, the drawing rule and task 9 are built, in 20 runs of `claude -p`. **Overtaken in this plan:** task 7b's first two points were built in
  kb-agents meanwhile; a brief needs no file in `prompts/`, since a command has every form of its name; `reconcile-docs` and `model-docs` led to draw.io's `reconcile-diagram`, which is now
  `modeling`'s; "whose is it" and "where a new one goes" were in the router, and have a page of their own, `ownership.md`, since the router had grown past 700 words.
  **Decided on the way:** a brief is a command with `context: fork`, so a typed one runs outside the conversation. On an agent's first line that key is ignored, and the text says who does the work.
- 2026-12-28: a Lucid trial on the test document, 58 calls. The page, `layout.md` and `review.md` have its facts. A script reaches further than its document, so the diagrammer's own text forbids it.
- 2026-12-28: first real use, on somebody's Lucid drawing, reading only. A fresh agent named both false stops, kept "could not tell" apart, and nothing it said that was checked was wrong. From it: a way for reading alone, today or planned, the date of the last change, and care with the exported picture (0.3.1).
- 2026-12-28: after the trial's pictures, arrows say who calls in every tool unless the question is about data, and the draw.io page encourages the provider's icons, which its first text had scared the runs away from. Drawn again in draw.io and Mermaid: the same page in both.
- 2026-12-28: release 1 is built: the router, the tool pages, look, layout and infrastructure, and the notations' links. Task 4's moves out of `drawio:style`,
  `palettes.md`, `kinds.md`, `spec-ids.md` and `review.md` wait for release 2, and until then the four hues of `look.md` stand in `drawio:style` too.
- 2026-12-28: Dr K approved release 1. Releases 2 and 3, and the test document, are still to be decided.
- 2026-12-28: a light first release, on the suggestion of the workspace that draws in Lucid: the router, the tool pages and the infrastructure advice. What needs a test document waits for the second.
- 2026-12-28: Dr K: `ultrapowers` brings `modeling` along, prompts lead to agents that use briefs and skills, rules stay small and link, and kb-agents' rules get tested. The design's "Who has to know what" and Task 7b.
- 2026-12-28: Dr K saw that Lucid embeds skills. Its server serves 11 guides, and its public repository has a Claude plugin with 18 skills. Dr K: point there, keep `modeling` light, and serve none of it ourselves.
- 2026-12-28: the same workspace read one real drawing as a picture and as data. Its lessons are in the design, and gave RULE-15, RULE-16 and DRW-10.
- 2026-12-28: a workspace that documents a customer's infrastructure in Lucid said what it needs, in this order: a thin Lucid skill, a check from a
  neutral list, a cloud architecture kind, a drift report, SysML in Lucid. It has no use for BPMN or state machines now. Dr K's idea that a
  workspace's `AGENTS.md` names its tool came the same way.
- 2026-12-28: drafted. Dr K added the research step: what is known already against what is not.
