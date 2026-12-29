> **History.** Design for the docs web, 2026-12-23, from a brainstorm with Dr K and three research
> notes beside it: [SBVR](2026-12-23-docs-web-research-sbvr.md),
> [BPMN and UML](2026-12-23-docs-web-research-bpmn-uml.md) and
> [SysML](2026-12-23-docs-web-research-sysml.md). Nothing here is built yet.

# The docs web: one docs plugin, model-shaped specs, and skills that link

## Why

An agent writing a spec today gets superpowers' brainstorming and writing-plans, and nothing on
what a good spec folder looks like. The modelling standards in the `modeling` plugin say how to
draw a process or a state machine, but not how to write one down. `tidy` knows how a README and a
wiki should read, but not the spec they advertise. The skills exist; nothing leads from one to the
next.

The agent flow's spec shows what changes when they meet. Its dated designs and plans were
reshaped into one folder, one file per model: an SBVR vocabulary and rulebook, BPMN process and
turn write-ups, a UML state table, SysML structure and a requirements table. Each file is matched
to a diagram page whose cells name the IDs they draw. Writing in SBVR terms alone found gaps
between the code, the diagram and Dr K's rulings that years of prose hadn't.

Dr K wants that to be what any agent produces, without being steered there: **an interweb of
skills**, where an agent that lands anywhere (a superpowers turn, a modeling skill, a drawio
brief, the docs round) is linked on to the rest.

## The principle: link, never repeat *(Dr K)*

A fact lives in one skill, and every other skill links to it. Our skills are the bindings: they
add what is ours and link to the rest, whether that rest is another of our plugins or a
third-party one mcp-kb serves (superpowers, humanizer, the testing library, a language's own
skills). A link names what is behind it, so an agent opens only what it needs: progressive
disclosure, not repetition. When a skill finds itself explaining something another skill owns,
it cuts the explanation and links.

The same layering runs through languages: a general skill owns the language, and a narrower one
owns only what is particular to it. `kubernetes:yaml` treats Kubernetes manifests as a language of
their own and links to `coding:yaml` for YAML itself. A future krm-py skill would link to
`coding:python` for Python itself.

## Goals

1. **One docs plugin.** `ultrapowers` absorbs `tidy`'s writing and docs work, and becomes the
   layer on top of superpowers for everything written: specs, plans, READMEs, wikis and prose.
2. **Model-shaped specs.** A spec folder is a set of models, each in the language that fits it.
   Each model has a Markdown shape grounded in its OMG specification, cited to the clause and
   page.
3. **A reconciler** that takes an existing superpowers folder (stale, contradictory, full of
   history) to that shape, and calls `drawio:reconcile-diagram` to bring its diagram along.
4. **Links both ways.** Every skill that plays a part links to the next one, in the `plugin:skill`
   form, and a path rule points any agent touching `docs/superpowers/**` at the way in.
5. **A check** that keeps a folder honest: IDs defined once, every link and cited ID resolves,
   diagram cells name real IDs.

## Non-goals

- Growing the `coding` and `kubernetes` plugins beyond their YAML skills and the homes they give
  `tidy`'s leftovers: a `coding:python` skill, a krm-py skill and our Kubernetes house notes each
  get their own brainstorm later, on the same layering.
- Moving the homelab's project skills into talent-show: they carry homelab specifics and need
  making generic first.
- Formal models: no SysML v2 textual model, no BPMN XML, no generated documents. The model lives
  in Markdown and the diagram.
- Fixing the agent flow's own spec. The research found its gaps, and they are with the
  orchestrator.

## Anti-goals

- **Ceremony for a small repository.** A repository with one area and twenty requirements gets
  one spec file whose sections are the models, not seven files. The skill says when to split.
- **Link chains that cost more than they save.** An agent writing one requirement reads one shape,
  not five skills. A link names what is behind it, so an agent follows only the one it needs.
- **Docs nobody can read.** A model-shaped spec is still prose for people: natural-writing's
  rules apply to it.
- **A second store of facts.** A table that repeats what another file owns is a view: it links,
  or it is generated. Requirements tables included.

## Constraints

- talent-show is public: no hostnames, internal addresses or personal names. The maintainer is Dr
  K. A public file never links a private repository's spec.
- Every consumer of `tidy` is ours, so there's no backward compatibility: every address moves in
  one sweep and `tidy` is removed, with no alias.
- Upstream superpowers is served as published, never edited. Everything of ours that touches it
  lives in ultrapowers.
- A third-party skill is linked, never copied or paraphrased at length. Where mcp-kb serves it,
  link it in the `plugin:skill` form; kb-agents resolves it. `dependencies` names only plugins in
  this marketplace.
- Links between plugins use the `plugin:skill` form of the link standard. mcp-kb rewrites it into
  `skill://` addresses and kb-agents resolves it. `dependencies` is declared where it creates no
  cycle: ultrapowers depends on modeling and drawio, and those two link back to ultrapowers
  without declaring it.

## The decisions

### 1. ultrapowers absorbs tidy *(Dr K)*

| From `tidy` | Goes to | Note |
|---|---|---|
| skill `docs-round`, agents `docs-lead`, `doc-tester`, `wiki-writer` | ultrapowers | The docs round, unchanged but for its links |
| skill `natural-writing` | ultrapowers | |
| commands `docs-round`, `one-liner`, `check-links`, `test-doc-commands` | ultrapowers | |
| rules `house`, `readme`, `wiki`, `package-description` | ultrapowers | |
| skill `python-refactor` | new plugin `coding` *(Dr K)* | coding is also the catch-all for anything that fits no other plugin |
| rule `yaml-style` | `coding`, beside a new skill `coding:yaml` *(Dr K)* | The skill owns YAML: block style, quoting, lists aligned with their key, long descriptions as `\|` blocks, linting with yamllint. The rule shrinks to a pointer to it |
| rule `kustomize-patches` | new plugin `kubernetes`, beside a new skill `kubernetes:yaml` *(Dr K)* | The skill owns what is particular to manifests: kustomize, JSON6902 patches only, keys spelled as the schema spells them. It links to `coding:yaml` for the rest. `kubernetes` lists `coding` in `dependencies` |

ultrapowers keeps its turn prompts (`spec-draft`, `plan-approved` and the rest). Its version
takes a major bump. *(my call)*

### 2. One kb library per plugin family *(Dr K, with my calls on the details)*

- **`ultrapowers`** library: plugins `ultrapowers` and `humanizer` (the upstream plugin now in the
  `tidy` library), categories `orchestrator` and `flow`. It replaces both the `tidy` library and
  ultrapowers' place inside the `superpowers` library.
- **`superpowers`** library: upstream only.
- **`coding`** and **`kubernetes`** libraries, one plugin each for now. Public coding plugins
  can join the `coding` library later, after a scan.

So the addresses move. Turn prompts go from `superpowers_<turn>` to `ultrapowers_<turn>`, and
`prompt://superpowers/ultrapowers/…` becomes `prompt://ultrapowers/…`. `agent://tidy/…`,
`rule://tidy/…` and the `kb-agents:tidy_*` agent names become `ultrapowers`. The sweep (§10) lists
every consumer.

### 3. A new skill: `ultrapowers:model-docs` *(my call on the name)*

The way into the web. It owns what no single modelling standard owns, and links out for the rest:

- **Which model fits which fact.** A table that sends an agent to the right file and the right
  modeling skill:

  | The fact is about | Model | File | Shape lives in |
  |---|---|---|---|
  | what a word means | SBVR vocabulary | `vocabulary.md` | `modeling:sbvr`, structured-english |
  | what must, must not or may be | SBVR rulebook | `rules.md` | `modeling:sbvr`, rules and structured-english |
  | ordered work, waits and events | BPMN process | `process.md` | `modeling:bpmn`, a new write-up reference |
  | an exchange between parties | BPMN collaboration (or UML sequence) | one file per exchange | `modeling:bpmn` |
  | the positions a thing moves through | UML state machine | `states.md` | `modeling:uml`, state-machine |
  | the parts, their ports, what flows between them | SysML blocks | `system.md` | `modeling:sysml`, a new model-to-docs reference |
  | what satisfies and verifies each requirement | SysML requirements table | `requirements.md` | `modeling:sysml`, model-to-docs |

- **When to split.** A small area keeps one `spec.md` with one section per model. It splits into
  a folder of files when a model outgrows a screen or gets its own diagram page.
- **The folder contract:** the README a spec folder opens with. It has three parts:
  - a table of each file's language, ID prefix, diagram page and coverage;
  - the "where each fact lives" table;
  - the folder's rules.

  The where-each-fact-lives table is SysML's ownership and `expose` as a reusable pattern (the
  SysML note's *Source of truth*). Each kind of fact has one owner, and every other place links
  to its ID: spec, vocabulary, diagram, README, wiki, plan, build ledger, code comment.
- **The conventions,** each grounded where OMG has one:
  - Stable IDs, written `**PREFIX-n.**` once and never reused. That matches KerML's short-name
    uniqueness, made stable by the folder's rules.
  - *(proposed)* vs built. That's SysML v2's StatusKind: open vs done.
  - Mismatches and unsettled questions, as SysML v2's Issue.
  - Rationale as a link to the plan's decision.
  - A one-line viewpoint at the top of each file, "for whom, answering what". That makes each
    file a SysML view.
  - Typed trace words: *derives from*, *refines*, *satisfies*, *verifies*, and *traces to* as
    the weak fallback.
  - *Enforced by* as a house caption, which SBVR's Annex G allows. It names what satisfies a
    rule (code, a gateway's behaviour, a check), never the page that only draws it.
- **Conventions from the agent flow's run** *(the orchestrator's review)*:
  - **Write as intended, note the code.** A writer states a requirement as the rulings and the
    diagram mean it, and adds "Mismatch: the code …" where the code differs. It never silently
    adopts the code's behaviour. The run's real findings (a security gap, a drawn state that
    isn't built, dropped replies) surfaced this way.
  - **Fixed note forms:** "Mismatch: the code …" and "Unsettled: …", so the plan can collect
    them.
  - **Anchors:** GitHub gives a `**X-n.**` paragraph no anchor, so a link to an ID points at its
    section heading.
  - **Advices get their own prefix** (`ADV-n`), since SBVR keeps them apart from rules.
  - **The vocabulary's "In the code" column:** code identifiers go there. They're never synonyms,
    which would make homonyms (the SBVR note).
  - **requirements.md is maintained by hand.** It's checked, never generated: a generator would
    overwrite edits.
  - **A gitignored ledger** (such as `.superpowers/sdd/`) is cited by name, never linked.
  - **A link into a repository under a personal account** would carry a personal name, so it
    names the path instead.
- **Superpowers docs stay apart** *(Dr K)*. They live only under `docs/superpowers/`, apart from
  README and wiki docs, because they're working docs that get pruned and reshaped.
- **The living plan's shape**, the one that worked in the run:
  - a History header;
  - Where we are (5–8 bullets);
  - Next, in order, each item naming the IDs it makes true and why it's there;
  - a table mapping each mismatch to fix to a Next item;
  - questions for the maintainer, grouped by the Next item that needs them;
  - decisions to revisit, each with a recommendation;
  - a Log.

  It overlays `superpowers:writing-plans` for a spec folder's living plan, and doesn't replace
  it.
- **Diagrams point at the spec.** A diagram cell's `spec` data property names the one ID it
  draws; BPMN DI's one-shape-one-element rule backs this. A spec's "Drawn" columns are checked
  against it, never matched by label.
- **Links out**, each with a line on when to follow it: the four modeling skills, `drawio:editor`
  and `drawio:reconcile-diagram`, superpowers' brainstorming and writing-plans, ultrapowers' own
  natural-writing and docs-round.

Its `scripts/check.py` is decision 7.

### 4. A new prompt: `ultrapowers:reconcile-docs` *(Dr K)*

A command (and so a kb prompt), run by Dr K or by any agent, in a session or a flow turn alike.
It takes a superpowers folder, or one area of it, from stale and contradictory to model-shaped. It
is one level above `drawio:reconcile-diagram`, which it calls. Its steps are the agent flow's run, each
naming the skill that helps:

| Step | Skills | What it produces |
|---|---|---|
| 1. Survey, read-only, one subagent per corpus | `superpowers:dispatching-parallel-agents` | per file: status (current, partly, overtaken, history) and what it decided; the live requirements by area; contradictions with file:line; off-track items; a proposed layout |
| 2. Ask the maintainer: where the docs live (the diagram's home included), the ID scheme, the source-of-truth table, each with a recommendation | `superpowers:brainstorming` | three answers. Check visibility first: a public README never cites a private spec |
| 3. Write the folder contract; move the diagram beside the spec; run the check once | `ultrapowers:model-docs` | the README, the diagram in place, a first check run |
| 4. Vocabulary and rules first; start the notes file | `modeling:sbvr` | terms defined once, word clashes in "Other designations", rules typed and named with "Mismatch: the code …" under them, and the notes file `.superpowers/reconcile/notes.md` with their old→new ID maps |
| 5. The other model files, in parallel, each written as intended with the code noted | `modeling:bpmn`, `modeling:uml`, `modeling:sysml`, `superpowers:dispatching-parallel-agents` | each file and its ID map; its mismatches, unsettled questions, spec gaps and diagram changes appended to the notes file; the check green before it reports |
| 6. The requirements table, and a pass for contradictions between files | `modeling:sysml` | every ID, its satisfier and verifier, built or *(proposed)*; each contradiction between files fixed, or listed as unsettled |
| 7. The diagram, fed by the notes file's diagram changes | `drawio:reconcile-diagram` | pages redrawn from the spec, cells carrying `spec` |
| 8. The living plan, from the notes file | `superpowers:writing-plans`, model-docs' plan shape | proposed requirements in the use case's order, mismatches as tasks, gaps, decisions to revisit, a log |
| 9. The sweep | `ultrapowers:natural-writing` | old IDs rewritten through the maps. An old ID with no counterpart loses the ID and keeps its prose. The behaviour it described is reported as "code behaviour no requirement covers", for the plan; no requirement is invented. Overtaken docs deleted, history moved to plans/ with a History header; code comments say why |
| 10. The check | `ultrapowers:model-docs` check script with `--cite` over plans, code and READMEs; `drawio:xml` check.py | green, with labels settled after the diagram |
| 11. Hand back | `superpowers:verification-before-completion` | each mismatch and open question to the maintainer, as a decision or a plan task |
| After: the public face | `ultrapowers:docs-round` | README and wiki link to the spec, and their commands run |

It carries the run's token notes:
- Surveyors and writers are background opus subagents, two or three at a time. The mechanical
  sweep is sonnet.
- The lead reads only their reports. Everything else a writer finds goes into one notes file,
  `.superpowers/reconcile/notes.md` (gitignored, named and never linked): its mismatches,
  unsettled questions, diagram changes, spec gaps and the ID maps.
  Steps 7–9 point their briefs at that file, not at the lead's memory.
- One agent at a time edits any one file, and the vocabulary has one writer at a time.
- The model-docs conventions go into every writer's brief from the start, so the polish pass
  stays small.
- Line budgets are aims, not caps: the run went 10–25% over, and that was fine.
- Each brief names the contract, the truth order (the plan's decisions, then the newest specs,
  then brainstorms, then the code; the code wins on what is built) and the overturned list.
- Nothing is committed until the set is whole.

Its description takes the trigger lines the orchestrator proposed: superpowers docs that are
stale, contradict each other or carry history; specs and diagrams that disagree; a new spec round
on an area with many dated designs.

### 5. Each modeling skill learns to write itself down *(from the research)*

Each technique's document shape lives in its own skill, its owner, and `model-docs` links to it.
The research notes list every change with its clause and page. In short:

- **sbvr:**
  - A.3's vocabulary introduction.
  - The missing advice forms.
  - RuleSpeak's usage rules: a behavioural rule carries *must*, *must not* or *may … only*, and
    *never* is definitional.
  - A rule's Name sits in the vocabulary's namespace.
  - "A code identifier is not a synonym."
  - Shared vocabularies with precedence.
  - Corrected pages.

  Seventeen items in all (the SBVR note, *The skill, judged*).
- **bpmn:**
  - A new `references/write-up.md`: sections per phase or lane, a subsection per task, wait and
    event, each with an ID, a trigger, an output and its governing rules.
  - The conformance levels as depth levels.
  - `documentation` and external relationships for "governed by".
  - Four errata in the spec itself.
- **uml:**
  - In `state-machine.md`, a transition table whose columns are a transition's own properties:
    source, trigger, guard, effect, target, kind and Drawn. It says plainly that UML has no
    tabular notation, so this is our convention.
  - A guard may be a named rule, `[RULE-n]`.
  - Comment, Constraint and the «Trace», «Refine» and «Derive» stereotypes.
- **sysml:**
  - A new `references/model-to-docs.md` holding the requirements table, trace matrix, system
    document and a spec file as a view.
  - Viewpoints, StatusKind, Issue and Rationale.
  - Four corrections to `v1-requirements.md`.

Each `SKILL.md` gains a References row for its document shape, and a link to
`ultrapowers:model-docs` for the folder it belongs in. `modeling` depends on nothing. Every link
into it comes from plugins that list it in `dependencies`.

### 6. drawio carries the `spec` property

- `outline.py` prints a cell's `spec` property beside its label.
- The draw and edit briefs set `spec` on each cell whose ID the task gives: `set-cell-data` for
  an edit, or `<object label="…" spec="…">` around the cell, with its id kept, in a redraw's
  XML.
- `reconcile` reads the spec's IDs to find drift, before it falls back to labels.
- `check.py` gains no ID checking: that is the docs check's job, which reads the `.drawio` file
  itself.

### 7. The docs check *(my call on its scope)*

`ultrapowers:model-docs/scripts/check.py <spec folder> [--diagram <file.drawio>] [--cite <path>...]
[--drawn]`, in the spirit of drawio's `check.py`: one line per problem, exit 1, or `ok`.

- `--cite` names the other places whose citations of the spec's IDs must resolve: plans, code
  and READMEs. That's how a sweep is proven.
- `--drawn` lists each diagram page's cells with their labels and `spec` IDs, for a reconcile to
  read. These are the rules, one per
ownership idea (the SysML note's *Source of truth*):

1. Every ID is defined once, as `**PREFIX-n.**`, and never twice.
2. Every cited ID and every relative link (with its anchor) resolves.
3. Every diagram cell's `spec` names a real ID. A "Drawn" entry that no cell's `spec` names is
   a warning, not a failure: drawing by label alone is normal until a reconcile adds `spec`.
4. A requirement not marked *(proposed)* names a satisfier and a verifier.
5. As warnings:
   - a behavioural rule without *must*, *must not*, *may … only*, *it is obligatory that* or *it
     is prohibited that*, never an advice;
   - a term spelled other than the vocabulary has it (where a vocabulary exists).

A private repository's checker, the orchestrator's (its logic is copied, never linked), already
does most of this, stdlib only: compressed pages, GitHub's anchor slug rules, `--drawn` and
`--labels`. The builder folds it in. Once this one ships, the agent flow switches to
it and the other is deleted.

### 8. The path rule *(my call)*

`ultrapowers/rules/superpowers-docs.md` has `paths: ["docs/superpowers/**"]`. Its lines are:
- A spec folder is model-shaped: see `ultrapowers:model-docs`.
- A folder that is stale or full of history: see `ultrapowers:reconcile-docs`.
- A plan opens with a History header; a spec carries no history.
- Superpowers docs live only under `docs/superpowers/`, apart from README and wiki docs.

kb-agents injects it whenever an agent touches a spec, and Claude Code applies it the same way
where ultrapowers is installed. That's how an agent that never asked finds the web.

### 9. The turn prompts and the docs round link in

- `spec-draft` shapes the draft by `ultrapowers:model-docs`. The flow's spec agent then writes
  model-shaped specs, quick-mcp#235 first.
- `spec-approved` and `plan-approved` name the docs check as part of done when the change touches
  `docs/superpowers/`.
- `review` judges a change to a spec folder against the folder's contract.
- `docs-round`'s claims ledger cites spec IDs, and its skill links to `model-docs` for anything
  under `docs/superpowers/`. `model-docs` links back to it for the README and wiki.

## 10. The sweep

Each repository changes in its own pull request, except the homelab's, which pushes to main. The
rename is cut in this order, with no alias:

| Where | What changes |
|---|---|
| talent-show | the merge (§1), new plugins `coding` and `kubernetes` with their YAML skills, `plugins/tidy` removed, `marketplace.json`, README sections, `model-docs`, `reconcile-docs`, the rule, the modeling and drawio changes, links throughout |
| kb-agents (in talent-show) | tests and fixtures naming `tidy` or `superpowers/ultrapowers`; the resource-uris skill's examples |
| the homelab's mcp-kb config | libraries `ultrapowers`, `coding` and `kubernetes`; `tidy` removed; `superpowers` back to upstream only; categories carried over |
| kubed-io/actions | the old agent workflows' prompt names, `superpowers_<turn>` → `ultrapowers_<turn>` |
| the agent flow's private repository | any prompt name or `kb-agents:tidy_*` the n8n flow, the runner or the example `agent.yml` uses |
| kubed-runner (in talent-show) | its `.mcp.json` scope, if the server name or category changes |
| AGENTS.md files across kubed-io | references to tidy's docs round and house rules |

The builder greps each repository for `tidy`, `superpowers/ultrapowers`, `superpowers_` and
`kb-agents:tidy_` before and after: the word "tidy" also names drawio's layout brief, which stays.

## Answers for the builder

These are a builder check's questions. Each is answered by what exists, or settled as my call.

- **The mcp-kb config.** It's the homelab's mcp-kb config, which follows kubed-io/mcp-kb's
  `config.schema.json`. It changes by a direct push to main, not a pull request: that
  repository's app changes go straight to main. It's then deployed with `kubectl plan` and
  `kubectl up` on its folder.
  - The existing `superpowers` and `tidy` entries show the shape: a library lists `plugins:` and
    `categories:`. The new `ultrapowers` library takes `categories: [orchestrator, flow]`, as
    both had.
  - Other sessions may keep live, uncommitted work in that file. Commit only your lines, and
    deploy from a working tree whose plan shows only your change.
- **The link standard.** It's written in the kubed-harness skill's
  `providers/claude/references/plugins.md` ("Links between skills") and the repository rule
  `.claude/rules/plugin-links.md`:
  - relative links inside a plugin;
  - `[name](plugin:skill)` across plugins and in rules;
  - "the [uml](modeling:uml) skill's `references/x.md`" for another skill's file;
  - `@${CLAUDE_PLUGIN_ROOT}/…` only in fork launchers.

  `dependencies` is a list of plugin names in `plugin.json`, as drawio's `["modeling"]` is. A
  citation into an OMG PDF is a separate thing, a plain `https://www.omg.org/…#page=N` link.
- **Command or prompt.** A plugin's `commands/*.md` are served as kb prompts by default (the
  config's `prompts:` glob, omitted, follows Claude Code's conventions). The prompt's name comes
  from the file name, and its address from the library: `prompt://ultrapowers/<file>.md`.
  - drawio keeps briefs in `prompts/` only because they're also used without a command.
  - `reconcile-docs` is one file, `commands/reconcile-docs.md`.
- **The version.** ultrapowers goes from 0.10.0 to 1.0.0. *(my call)* docs-round moves with its
  scripts and data unchanged.
- **humanizer** is an upstream plugin declared only in the mcp-kb config (pinned
  `blader/humanizer`). Moving it means editing the `ultrapowers` library's `plugins:` list there;
  nothing changes in talent-show.
- **The check's starting point.** Generalise docs-round's `scripts/linkcheck.py` now. Fold in a
  private repository's checker, the orchestrator's, if it's committed by then. Don't wait for it.
  *(my call)* The check's tests use a small public fixture folder the builder writes; never the
  agent flow's private spec.
- **`outline.py`** is `plugins/drawio/skills/xml/scripts/outline.py` on main (merged in #30),
  beside `check.py`.
- **kb-agents and kubed-runner.** kubed-runner's `.mcp.json` keeps its server name
  (`superpowers`) and its `?category=flow` scope, so it doesn't change. What changes is the prompt
  names the server lists: `superpowers_<turn>` becomes `ultrapowers_<turn>` because the library
  changes. So the old workflows in kubed-io/actions change. kb-agents changes only its
  resource-uris skill's example address. Its tests use `tidy` and `superpowers` as sample
  library names, so they don't need to move.
- **The new plugins' metadata:** version 0.1.0, a description and keywords, at the builder's
  discretion. `kustomize-patches` moves unchanged: it's already generic, and the homelab's
  CLAUDE.md keeps its own copy for that repository.

## What's left to the builder

- The text of `model-docs`, `reconcile-docs` and the rule, written by natural-writing's rules.
  Every claim drawn from the research keeps its clause and page link.
- Which of the research's skill changes are worth their lines. The notes list them all; take
  what helps a writer, and leave the trivia.
- The check script's code and its tests: at the seams, through its command line.
- The order of the pull requests, inside the constraint that the rename lands everywhere before
  `tidy` is removed from mcp-kb.

## Calls I made (for Dr K to check)

1. The skill is named `model-docs`, and the prompt `reconcile-docs`.
2. `coding:yaml` and `kubernetes:yaml` are the skill names. The house YAML rules in the homelab
   repository's CLAUDE.md, `.yamllint.yaml` and `.yamlstyle.yaml` are their source. They're made
   generic before they're copied: no homelab names.
3. humanizer moves into the `ultrapowers` library.
4. ultrapowers takes a major version bump.
5. Each document shape lives in its modeling skill, and `model-docs` owns only the folder-level
   rules and the choosing.
6. A small area stays one file.
7. The check covers satisfier and verifier, and warns on rule keywords and spelling.
8. A path rule on `docs/superpowers/**`.
