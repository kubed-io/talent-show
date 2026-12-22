# drawio: skills split by need, subagent-first, linked both ways — design

> **History.** Decided with Dr K on 2026-12-22, built on the branch `drawio-skills` from `main`
> fe2f5b3. Inputs: the diagrammer's first two jobs on the agent-flow pages (the review and its
> account of a styling job), and a sourced BPMN style research (cluster
> `docs/superpowers/plans/2026-12-22-bpmn-style-research.md`).

## Why

The drawio plugin is one skill. Every job loads all of it, so the diagrammer's first BPMN page
cost about 156k tokens, most of it reading. Styling is a reference agents skip. The prompts are
written to the main chat, so typed as commands they fill it with tool calls. A styling job had no
brief and took 75 calls.

## What changes

| Area | Change |
|---|---|
| Skills | Four skills, split by when an agent needs them: `editor` (was `drawio`), `style`, `diagram-types`, `xml` |
| `editor` | Driving the live editor through the MCP: pick the mode, read the least, change, editor features, check by PNG, save and confirm. Also when to hand a job to the diagrammer and which brief. Keeps `docs-map.md` and the live-editor evals |
| `style` | `style.md` as the skill: colour (rules from the research, with sources), fonts, sizing, spacing, layout and flow direction, edges and their routing, labels (`labelWidth`), self-review by PNG. A recommended palette, not yet a default. A **By diagram type** view: one `###` section per type with what is specific to it, linking to the type's page |
| `diagram-types` | `references/diagrams/` as its own skill: a "kind → page" table and one page per kind. Each page covers only how to draw that kind in draw.io (shapes, styles, layout, gotchas), with a short **Style** section that defers to `style`, and links to the modeling plugin's page for what the diagram means |
| New pages | UML in draw.io: class, use case, sequence, activity, state machine, component, deployment. SysML. From draw.io's `Sidebar.js` UML palette, `Sidebar-UML25.js` and `Sidebar-Sysml.js` |
| `xml` | `xml.md`, `check.py`, `stencil.py`, decoding; file mode; the XML an `import-diagram` takes. Keeps the file-mode eval |
| `prompts/` | Briefs written to the diagrammer: `draw`, `edit`, `tidy`, `style`, `review`. Each takes the task in the lines after it (no `$ARGUMENTS`: kb-agents leaves placeholders as written), requires a target (document, page id, file path), reports a doubt instead of asking the user, checks by PNG, confirms the save, and ends with a short report: what changed, where, what it couldn't do, whether the save landed. kb serves them as `prompt://drawio/<brief>.md` |
| `commands/` | What a person types. `draw`, `edit`, `tidy`, `style`, `review` run the diagrammer with `context: fork` and `agent:`, pull in the brief with `` !`cat ${CLAUDE_PLUGIN_ROOT}/prompts/<brief>.md` `` and pass `$ARGUMENTS`. `note` stays in the main chat: it needs what the session learned |
| `diagrammer` | Preloads `editor` and `style` (`skills:`; kb-agents reads served skills into its prompt). Reads one `diagram-types` page per job, and `xml` only when it writes XML |
| `rules/` | One rule, `paths:` on draw.io files: three lines that point to the skills and the brief. Nothing else, so a repeat costs little |
| modeling plugin | Each diagram reference gets a **Tools** section linking to the drawio page for that diagram. Only tools with a skill are listed; PlantUML, Mermaid or Lucid join when their skills exist |
| kb-agents | Its README and `resource-uris` skill use `skill://drawio/drawio/scripts/check.py` as the example: becomes `skill://drawio/xml/scripts/check.py` |
| kb (cluster, after merge) | The drawio library's notes point at `skill://drawio/editor/SKILL.md`; the drawio `ref` moves to the merge commit |

## Decisions

- **Split by moment of need, not by topic.** A skill per diagram kind was rejected: eight more
  triggers, each still needing `editor` and `style`. Using the MCP and handing off to the
  subagent stay one skill: the hand-off decision comes before the first tool call, when `editor`
  loads anyway.
- **Each direction shows something the other doesn't.** A diagram-type page says how to draw
  that kind; `style` says how to make any diagram read well, and its per-type view is a summary
  that links down. A drawio page never explains what a use case *is*; the uml page never gives a
  draw.io style string. Each links to the other.
- **The palette is a recommendation.** The sourced rules (§7.5 leaves colour free; colour never
  alone, WCAG 1.4.1; text 4.5:1 and strokes 3:1; colour marks the system, shape the kind) go in as
  rules. The palette waits for Dr K. draw.io's own BPMN shapes carry no colour (only `#C0C0C0` on
  the shaded envelope and choreography bands), checked in `Sidebar-BPMN.js`.
- **Briefs live in `prompts/`, launchers in `commands/`.** kb serves both folders by default;
  Claude Code reads only `commands/`. kb should serve only the briefs and `note` (see After
  merge): through kb a typed prompt can't fork, and the kb-agents hand-off guide is the follow-up
  that covers that route.
- **A whole-page restyle by export, rewrite and re-import is not recommended yet.**
  `import-diagram`'s `replace` "clears current diagram"; whether that is the page or the document
  is untested. The style brief restyles in place until a test on a throwaway page settles it.

- **The prompt set** (agreed with the agent-flow session, approved by Dr K): each prompt is one
  job a person asks for in those words, one verb, and a brief shares its command's name. `review`
  replaces `explain`: it says what a page shows, then what reads badly, and gives the first part
  alone when that is all the task asks. `tidy` is layout only and never touches colour, so "fix
  the layout but keep my colours" stays a request of its own. A separate `convert` is left out
  until someone asks for it.
- **`draw` stays monochrome unless colour is given a meaning.** The style questions belong to
  `style`; answering six questions on every quick drawing costs more than it gives.
- **`review` is recommended, not automatic,** after a draw of more than a few shapes or of a
  page that will be published: a second agent is a second bill.
- **The launchers' hints say to name the document and page.** A forked agent can't see the chat
  that typed the command.
- **The diagrammer preloads `skills: [editor, style]` by plain name,** which kb resolves among its
  own plugin's skills. Its body falls back to reading both when they aren't in its prompt.

From the first real run (seven diagrammer jobs on a four-page BPMN document: four draws, two
restyles, one fresh review):

- **`check.py --bpmn`.** An author exported a page as PNG four times and missed an end event
  nothing flowed into; only the reviewer's own XML script found it. The check covers missing
  incoming and outgoing flows, flows across the wrong pool border, and splitting gateways. It is
  `--bpmn`, not `--model`: the rules are BPMN's, and a reviewer of a UML page told to run
  `--model` would get a false all-clear. The spec doesn't require a default flow, so the gateway
  rule is that each outgoing flow has a condition label or is the one default. On that document
  it found the reviewer's two errors and one more, and nothing else.
- **The review reads the modeling skill for the page's kind.** Told to, a reviewer read BPMN's
  for a state-machine page and asked for "a working state".
- **One emphasis colour is allowed,** with a heavier stroke and its own key entry. A restyle kept
  red on the terminating end and a reviewer called it a second meaning; the rule settles it.
- **A later page copies the first page's key layout,** and the key's container is `key`, which the
  BPMN check skips.
- **The generator-script pattern is named in `xml`.** Every draw run wrote one unasked.

Links, after a pass over how each form survives (kubed-harness, providers skill,
`claude/references/plugins.md`, "Links between skills", has the tests):

- **Inside a plugin, relative links.** They resolve from the skill's folder when installed and
  against the `skill://` URI when served.
- **Across plugins, `[uml](modeling:uml)`.** Installed, it is the Skill tool's name. Served, kb
  rewrites it to the skill's address in the caller's library. The hard `skill://` addresses this
  PR first used were dead outside the drawio library, and an older one was dead live:
  `skill://kb/modeling/sbvr/SKILL.md` read "Resource not found" through the drawio route.
- **The rule links its skills by name too,** instead of naming them in bold.
- **The launchers pass their brief with `@${CLAUDE_PLUGIN_ROOT}/prompts/<brief>.md`,** not
  `awk`, so they need no Bash permission. A forked command's subagent received the included
  brief (tested 2.1.341).
- **What kb doesn't do yet** went to the agent-flow session to file: render `plugin:skill` in a
  skill's reference files and in rules (today only a root `SKILL.md`, agent and command bodies),
  and inline `@${CLAUDE_PLUGIN_ROOT}/…` the way Claude Code does, in quick-mcp so every server on
  it gets it. Until then a `modeling:uml` in a reference reaches a kb reader as a plain name.
- **The link standard** is written down in kubed-harness ("Links between skills"): no spec covers
  links between skills, so it sets six rules. A repo rule, `.claude/rules/plugin-links.md`,
  points anyone editing a plugin's markdown at it.
- **kb-agents 0.9 loads a skill by name when only a server has it.** Claude Code answers an unknown
  name "Unknown skill"; the mod then answers with the served `SKILL.md`. So a `modeling:uml` in a
  rule or reference works for a kb-only session before mcp-kb#172.
- **drawio declares `dependencies: ["modeling"]` in its `plugin.json`.** kb's drawio library
  already serves both together; this makes a manual install match. Installing drawio from the
  marketplace installs modeling too ("+ 1 dependency: modeling", tested in a scratch config).
  The cost: drawio doesn't load without modeling, so a `--plugin-dir plugins/drawio` run needs
  `--plugin-dir plugins/modeling` beside it.

## After merge (cluster)

- The drawio entry in `ai/mcp/mcp-kb/config.yaml`: `prompts: ["prompts/**/*.md", "commands/note.md"]`,
  so kb serves the briefs and `note` but not the launchers, whose `` !`awk …` `` body only works in
  Claude Code. The library's notes point at `skill://drawio/editor/SKILL.md`; the `ref` moves to the
  merge commit.

## Not in this change

- The kb-agents hand-off guide (how to pick a brief and the agent that runs it): next.
- PlantUML, Mermaid, Lucid tool pages.
- Choosing a default palette.
