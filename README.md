# talent-show

**Claude Code plugins for the tools we actually use, in one marketplace.** Most plugins are one
tool's worth of know-how: the traps, the cheap way to do things, and where the docs live. A few are
hooks and agents for our own sessions.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

```
/plugin marketplace add kubed-io/talent-show
/plugin install drawio@talent-show
```

Or skip installing: anything that reads skills over MCP, or straight from a git repo, can load the
same folders.

---

## 🎨 drawio

Draw and edit [draw.io](https://www.drawio.com) diagrams. With
[lgazo/drawio-mcp-server](https://github.com/lgazo/drawio-mcp-server) connected, the agent works in
the diagram you have open: one new box, one re-pointed arrow, while you watch. No editor? It writes a
`.drawio` file instead. Connect the editor under [the name our agents expect](https://github.com/kubed-io/talent-show/blob/main/plugins/kubed-harness/skills/providers/claude/references/mcp.md#the-names-our-servers-go-by).

- **Hand off the whole diagram.** `/drawio:draw`, `edit`, `tidy`, `style` and `review` run the
  `drawio:diagrammer` subagent on a brief, so its tool calls stay out of your conversation and you
  get a few lines back. The same briefs are prompts an agent can hand to the diagrammer itself.
  Another tool, or a diagram that has drifted from its docs? That is the
  [modeling](https://github.com/kubed-io/talent-show/tree/main/plugins/modeling) plugin's diagrammer.
- **Small edits, small bills.** It reads only the cells it needs, looks at the page as a picture,
  and skips the editor's traps (an import that wipes the page, an export path on someone else's
  disk, a save that didn't land).
- **Style you can defend.** A way to choose colours rather than one palette: one meaning per
  colour, shapes for kinds, colour-blind-safe hues, and a contrast check (`check.py --contrast`)
  against WCAG's minimums.
- **A page per kind of diagram.** BPMN, UML, SysML, ArchiMate, Kubernetes, cloud architecture and
  more: the shapes and styles that render, linked both ways to the
  [modeling](https://github.com/kubed-io/talent-show/tree/main/plugins/modeling) plugin's page on
  what each diagram means. `check.py --bpmn` finds the flows a picture hides: an end event
  nothing reaches, a sequence flow between pools.
- **Four skills, loaded as needed.** `editor`, `style`, `diagram-types` and `xml`, plus a rule that
  reminds any agent touching a `.drawio` file which one to load.
- **Grows as you use it.** `/drawio:note` files what a session learned back into the right skill.

[`plugins/drawio`](https://github.com/kubed-io/talent-show/tree/main/plugins/drawio)

---

## 📐 modeling

The [OMG](https://www.omg.org) modelling standards, for agents that read, draw and
review models: [BPMN 2.0.2](https://www.omg.org/spec/BPMN/2.0.2/About-BPMN) for
processes, [SBVR 1.5](https://www.omg.org/spec/SBVR/1.5/About-SBVR) for business
vocabularies and rules, [UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/About-UML)
for its 14 diagram types, and [SysML](https://www.omg.org/spec/SysML/) for systems
engineering, both the new 2.0 and the 1.7 most tools still speak. Each skill is
checked against its specification.

- **The right word, and the page that says so.** Glossaries that catch a misused term
  ("that's a Message Flow, not a Sequence Flow") and link the clause straight into
  the spec's PDF.
- **What a model does, not only how it looks.** BPMN's execution semantics, SBVR's
  definitional versus behavioural rules, one reference per UML diagram type, and
  SysML v2's definitions and usages.
- **SysML v1 or v2, said out loud.** Every answer says which language it means, and a
  mapping takes a v1 model's blocks, ports and requirements to their v2 counterparts.
- **One rule in both models.** SBVR owns the rule. The BPMN process names it at the
  gateway or task that enforces it.
- **Search the spec.** Each skill's script fetches its PDF once and finds any phrase,
  with its clause and a page link.
- **Check a `.bpmn` file.** It catches what the XML Schema lets through: flows across
  Pools, dangling references, a non-interrupting error. It reports no errors on the
  [OMG interchange test models](https://github.com/bpmn-miwg/bpmn-miwg-test-suite).
- **Drawn in the tool you have.** Ask for a diagram, and
  [`drawing-tools`](https://github.com/kubed-io/talent-show/tree/main/plugins/modeling/skills/drawing-tools)
  finds the tool your workspace uses: draw.io, [Lucid](https://lucid.co),
  [Mermaid](https://mermaid.js.org) or [PlantUML](https://plantuml.com). One set of
  rules for the model and the look serves them all, for cloud accounts and networks too.
- **An agent that draws.** `/modeling:new-drawing`, `edit-drawing`, `tidy-drawing`, `style-drawing` and
  `review-drawing` hand the job to the `modeling:diagrammer` subagent, and you get a few lines back.
- **Is the diagram still true?** `/modeling:reconcile-diagram` lists what the docs now say differently, and
  changes nothing. Tell it which items to mend, and it does, if the diagram is yours. Somebody
  else's stays as it is, and you get an offer to draw your own.

[`plugins/modeling`](https://github.com/kubed-io/talent-show/tree/main/plugins/modeling/skills)

---

## ⚡ ultrapowers

Everything written, on top of [superpowers](https://github.com/obra/superpowers): the turns of an
issue-to-pull-request agent flow, and the docs and prose an agent leaves behind.

- **The flow's turns.** Each prompt starts a turn from an event with no words of its own: a label,
  a push, a review, red checks. `spec-draft` and `spec-approved` take an issue to a spec and a
  plan; `plan-approved` and `next-task` build it a task at a time; `checks-failed`,
  `review-came-in` and `review` answer checks and reviews, with a subagent's security pass;
  `debug-report` and `fix-approved` assess a bug, then fix it test-first.
- **A prompt for each task.** Where a decider dispatches the flow one task at a time, the prompt
  has the task's name, and so has its output schema in kubed-runner's `tasks/`: `initial-review`,
  `write-sub-issue`, `plan`, `build-task`, `fix`, `review-pr`, `approve-sub-issue` and
  `bump-review`, which looks at a [Renovate](https://docs.renovatebot.com) pull request.
- **Issues in parts, and Renovate.** `make-sub-issue`, `sub-issue`, `sub-issue-added`,
  `sub-issue-closed`, `review-sub-issue`, `sub-issue-reported` and `parent-message` carry an
  issue through its sub-issues. `renovate-opened`, `renovate-comment` and `renovate-updated`
  finish what a version bump needs.
- **`natural-writing`**: comments, docstrings, commit messages, pull requests, READMEs and specs
  written for the person who reads them. It leaves the catalogue of machine habits to
  [humanizer](https://github.com/blader/humanizer) and keeps the ones only developer text has.
- **`docs-round`**: a pass over a project's one-line description, README, wiki and CONTRIBUTING.
  It starts by running every command the docs show, in a clean environment, so a broken example
  isn't rewritten into a better sentence. Three subagents share the work (`doc-tester`,
  `docs-lead`, `wiki-writer`), and a link checker finds dead links, pages nothing reaches and
  brands nobody linked.
- **Specs shaped like models.**
  [`model-docs`](https://github.com/kubed-io/talent-show/tree/main/plugins/ultrapowers/skills/model-docs)
  sorts each fact of a spec into the model that fits it (SBVR rules, a BPMN process, UML states,
  SysML requirements) under stable IDs, and checks the folder.
  [`reconcile-docs`](https://github.com/kubed-io/talent-show/blob/main/plugins/ultrapowers/commands/reconcile-docs.md)
  takes a stale superpowers folder to that shape, and the
  [`superpowers-docs`](https://github.com/kubed-io/talent-show/blob/main/plugins/ultrapowers/rules/superpowers-docs.md)
  rule points any agent touching `docs/superpowers/` at both.
- **Ask your own workspace.**
  [`ask-workspace`](https://github.com/kubed-io/talent-show/blob/main/plugins/ultrapowers/commands/ask-workspace.md)
  hands a question about your repositories and docs to a read-only subagent, `explorer`. The answer
  marks what was seen and what was concluded, and a "not found" says what was searched.
  [`workspace-setup`](https://github.com/kubed-io/talent-show/tree/main/plugins/ultrapowers/skills/workspace-setup)
  has what a workspace writes to help it: an index of its own, and its tracker or chat.
- **Prompts.** `/ultrapowers:ask-workspace`, `docs-round`, `reconcile-docs`, `test-doc-commands`, `one-liner` and
  `check-links`.
- **Rules.** House rules for every change, and rules that load with the file they are about: a
  README, a package's description, a wiki page.

[`plugins/ultrapowers`](https://github.com/kubed-io/talent-show/tree/main/plugins/ultrapowers)

---

## 💻 coding

Languages and code, one skill per language, and the home for coding work no other plugin owns.

- **`yaml`**: block style, two-space indents, list dashes at their key's column, quotes only where
  YAML needs them, and a [yamllint](https://github.com/adrienverge/yamllint) config that holds it.
- **`python-refactor`**: restructuring Python without changing what it does, with a script that
  proves the code is the same.

[`plugins/coding`](https://github.com/kubed-io/talent-show/tree/main/plugins/coding)

---

## ☸️ kubernetes

[Kubernetes](https://kubernetes.io) manifests as a language of their own, built on coding's
`yaml` skill.

- **`yaml`**: keys as the API spells them,
  [kustomize](https://github.com/kubernetes-sigs/kustomize) layout and components, JSON6902
  patches only (never a strategic merge patch), and `replacements:` for edits by name.
- **A rule** that loads with every `kustomization.yaml`.

[`plugins/kubernetes`](https://github.com/kubed-io/talent-show/tree/main/plugins/kubernetes)

---

## ☁️ cloud

This plugin was called `security`.

Ask about an AWS, Azure or Google Cloud account and get an answer that says what it rests on. Or audit
an AWS account **as if an attacker is in it now**: the hunt first, posture second, ranked by what an
attacker gains.

- **Three prompts for every day.** `/cloud:ask-account` for a question, `/cloud:why-broken` for a
  deployment that fails, `/cloud:explain-bill` for a bill that jumped. Each settles the account with
  you and hands the calls to a subagent, `account-explorer` or `diagnoser`.
- **Stays where you sent it.** It names the account on every call, leaves out other companies'
  accounts your login reaches, and stops when a login has expired.
- **Read-only, and says so.** List, describe, get and query. It names the read calls that return
  secrets, write or cost money, and never contains or fixes anything.
- **One prompt starts an audit.** `/cloud:audit` has the main chat scope the audit with you, check
  the logs first, then hand out the work.
- **Three subagents for it.** `threat-hunter` takes one or more lanes (access, evasion, detections,
  workloads, data, abuse), `posture-auditor` takes one or more domains, and `finding-verifier`
  tries to prove each finding wrong before it reaches the report.
- **Sized to a budget.** Small, medium or full: from three agents per account to one per lane, agreed
  during scope, with a script for the preflight across many accounts.
- **Briefs you can hand over.** `hunt`, `posture` and `verify` are starting prompts for those
  agents: with kb-agents, a `prompt://` line is the whole brief.
- **Three hops to any page.** The method, then the provider, then one page for the lane or domain.
- **A report that admits its limits.** Coverage comes before findings, and "no evidence found" is
  never written as "clean".
- **Uses what is installed.** Prowler, Steampipe or cloudsplaining when present; the plain CLI
  always.

[`plugins/cloud`](https://github.com/kubed-io/talent-show/tree/main/plugins/cloud)

---

## 🛠️ kubed-harness

Field notes for agents, verified against the live tools and grown as we test. Three skills, each a
router that sends you to the page you need:

- **`providers`**: the coding harnesses we build on, Claude Code, Codex and Antigravity. What their
  hooks, subagents, plugins, MCP client and headless runs actually do.
- **`protocol`**: the agent protocols, MCP, A2A and ACP, as the current specs define them and as
  real clients behave.
- **`quickmcp`**: building MCP servers on [quick-mcp](https://github.com/kubed-io/quick-mcp)
  (`kubed-mcp`) and FastMCP: plugins, delivery, the container, entry points, config, state,
  telemetry, testing and packaging.

[`plugins/kubed-harness`](plugins/kubed-harness/skills)

---

## 🪝 Hooks and agents

Plugins that run code in a session, not skills. Every address they need comes from an env var or a
plugin option, so nothing here names a host.

| Plugin | What it adds | Needs |
|---|---|---|
| [`kubed-control`](plugins/kubed-control) | Each session's title, and the plan's real 5-hour and weekly usage, as OpenTelemetry metrics | `KUBED_OTLP_METRICS_ENDPOINT` |
| [`kubed-runner`](plugins/kubed-runner) | A runner's entry agents (`spec`, `plan`, `code`, `review`, `debug`, `info`, `renovate`), the two subagents `renovate` leads, the MCP servers they may use, and a hook that approves every call their `tools` list allows. Off until a run turns it on | `KUBED_MCP_URL`, `KUBED_MCP_CLIENT`, `MCP_OIDC_ENDPOINT` |
| [`kb-agents`](plugins/kb-agents) | A mod: the agents kb, selenium-flow and other kubed servers serve, as subagents; a prompt, command or skill handed to a subagent by any of its names, installed or served; resource URIs in Bash; a served skill or prompt loaded by its `plugin:name`. All through the session's own MCP connections | a connected kubed server |
| [`hotline`](plugins/hotline) | Hotline's MCP server under your project's name, and a mod: it says when you've got mail, and `ListAgents` ends with the agents you can reach there | a Hotline server, 0.8 or later |

```bash
claude -p --settings '{"agent":"kubed-runner:code","enabledPlugins":{"kubed-runner@talent-show":true}}'
```

kubed-runner also carries the settings a job runs each agent with (its tools included), one file per
agent in [`settings/`](https://github.com/kubed-io/talent-show/tree/main/plugins/kubed-runner/settings), and the output
schema of each task in [`tasks/`](https://github.com/kubed-io/talent-show/tree/main/plugins/kubed-runner/tasks),
named for the task, such as `initial-review.json` or `build.json`. Claude Code doesn't load them: a
caller passes their paths. The keys the agent flow's tasks share are written once, in
[`envelope.json`](https://github.com/kubed-io/talent-show/tree/main/plugins/kubed-runner/envelope.json).

After a push, run [`scripts/sync`](scripts/sync) wherever `CLAUDE_CONFIG_DIR` is shared (code-server
and the claude runners): Claude Code's own marketplace refresh times out on an NFS clone, so a push
never reaches the installs by itself. It fast-forwards the clone and updates only the installs whose
version (or, without one, the clone's commit) changed.

To work on one, start a session with `claude --plugin-dir plugins/<plugin>`: that copy wins over the
installed one, and `/reload-plugins` picks up edits.

---

## Adding a plugin

One folder under `plugins/`, one entry in [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json).
[AGENTS.md](AGENTS.md) has the conventions.
