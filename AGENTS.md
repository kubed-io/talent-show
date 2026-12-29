# AGENTS.md

A public plugin marketplace, `talent-show`. kubed's mcp-kb serves the skill plugins over MCP, one
library per plugin (`github://kubed-io/talent-show//plugins/<plugin>?ref=<sha>`). The plugins with
hooks (`kubed-control`, `kubed-runner`, `kb-agents`, `hotline`) are installed into Claude Code instead, and only
those: the skill plugins come through kb.

## Layout

```
.claude-plugin/marketplace.json     every plugin, with its category
plugins/<plugin>/
  .claude-plugin/plugin.json        name, version, description
  commands/<prompt>.md              prompts: a slash command in Claude Code, an MCP prompt in kb
  agents/<agent>.md                 subagents: <plugin>:<agent> in Claude Code (mcpServers, hooks, permissionMode ignored)
  hooks/hooks.json                  hooks: shell commands, or a mod's `modules`
  .mcp.json                         MCP servers, their URLs from env vars
  rules/<rule>.md                   rules: always on, or by file with frontmatter `paths:` globs; kb serves them at rule://
  skills/<skill>/
    SKILL.md                        short: when, how, common mistakes, where to look next
    references/                     loaded on demand; one topic per file
    evals/<case>/                   test cases in the `claude plugin eval` layout
```

An agent's `tools` names MCP tools by server: [the names our servers go by](plugins/kubed-harness/skills/providers/claude/references/mcp.md#the-names-our-servers-go-by).

## Writing a skill

- Start from a failing run, not from what seems useful: run the task without the skill, see what
  the agent gets wrong or wastes, and write the skill against that. Re-run with it.
- `description` says when to use the skill, never how it works. Agents follow a summary instead
  of reading the body.
- SKILL.md stays short and tabular. Heavy material goes in `references/`, linked from a table that
  says when to open each file.
- Claims about a tool or format are checked against the live tool or its source, not memory.
  A guessed style key or icon name fails silently.

## Growing a skill

Skills here are meant to be added to as they are used. When a run hits something new:

- a tool surprise → a row in the skill's Common mistakes;
- a kind of diagram, service or format → a file in the matching `references/` folder, copied from
  its `_template.md`;
- a doc that answered the question → a line in the skill's docs map.

One or two lines each. Bump `version` in the plugin's `plugin.json` when a change should reach
installed copies.

## Public repo rules

- No hostnames, realm names or other details from the homelab. Examples use `example.com`. A plugin
  that needs an address reads it from an env var (`${VAR}` in `.mcp.json`) or a plugin option.
- No personal names, emails or handles. The maintainer is Dr K; the owner is `kubed-io`.
- Paraphrase other projects' docs; don't paste them. jgraph's draw.io repos are Apache-2.0.

## Testing

Each skill's `evals/` cases run with `claude plugin eval .` from the skill folder. Live-editor cases
need a draw.io editor connected through the MCP, with the page the case names.

The `cloud` cases with a `files/bin/` are the exception: they ask a run to look into an account, and
`claude plugin eval` would let it find your real `aws`, `az`, `gcloud` or `kubectl`. Run them only where the
case's `bin/` is first on `PATH` and no real credentials can be read. `place-files.sh` refuses until the runner
says so. What the stand-ins share is in `scripts/standins/`. `python3 -m pytest scripts/standins` tests it, and
the audit's scripts on an account that refuses, breaks off or answers nonsense.

The cases of ultrapowers' `workspace-setup` ask about a made-up workspace, which `scripts/standins/ticket_office.sh`
builds. A fact changed there changes what the cases expect.

The keys that kubed-runner's task schemas share, and which of them an output must have, are written
in `plugins/kubed-runner/envelope.json` alone: edit it, then run
`plugins/kubed-runner/scripts/envelope.py`, which copies them into each `tasks/<task>.json`. The
`acceptance` box goes only to the tasks the envelope's `acceptance` names, and the `idea` box, in
place of `sub-issue`, only to those its `ideas` names. The tests fail on a
copy that differs. They need `pytest` and `jsonschema`:

```bash
python3 -m pytest plugins/kubed-runner/scripts
```
