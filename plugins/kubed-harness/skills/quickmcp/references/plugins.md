# Plugins

Serving a folder laid out as a Claude plugin: its skills as `skill://` resources, its
commands as MCP prompts, its agents through the agents extension, its rules as
`rule://` resources. Open it when you add a plugin, put a file in one, or wonder why
something in one isn't served.

Contents: the call · layout and names · skills · commands · agents · rules ·
namespaces · loaders · manifests · sets, views and rewriters · common mistakes.

## The call

```python
from pathlib import Path

PLUGIN = Path(__file__).parent / "plugin"
plugin = mcp.add_plugin(PLUGIN)
```

- `mcp.add_plugin(address, *, namespace=None, manifest=None)` reads the folder, serves
  every kind it ships and returns the `Plugin` (**spec** PLUG-2).
- Everything is read and checked first. A plugin that doesn't load raises
  `PluginError` (a `ValueError`), `plugin <address> is not served: <reason>`, and serves
  nothing (**spec** PLUG-3). selenium-flow turns that into `Refused`, so the pod
  restarts instead of serving something misread (**code** `selenium_flow/main.py`).
- `Plugin.skills`, `.prompts`, `.agents`, `.rules` say what was served, and `.skipped`
  holds `(path, reason)` for each file it ships and doesn't serve (**spec** PLUG-5,
  PLUG-44). Log or assert on `skipped`: a skipped file only warns.
- A bare path or `file://` is read in place; any other scheme needs a loader (**spec**
  PLUG-7, PLUG-8).
- Use a path built from `__file__`, never a path relative to the working directory, and
  ship the folder as package data ([packaging.md](packaging.md)).

## Layout and names

The folder is laid out and named as Claude Code reads it with `--plugin-dir`. An MCP
name is Claude Code's local name with `:` written `_` (**spec** PLUG-37):

| Kind | In the plugin | MCP name | Served at |
|---|---|---|---|
| skill | `skills/<name>/SKILL.md`, one level only | the skill's `name` | `skill://<namespace>/<name>/SKILL.md` |
| command | `commands/<a>/…/<stem>.md`, any depth | `<a>_…_<stem>` | a prompt, and `prompt://<namespace>/<path>` |
| agent | `agents/<a>/…/<file>.md`, any depth | `<a>_…_<name>`, `<name>` the frontmatter's or the stem | `agents/list`, `agents/get`, and `agent://<namespace>/<path>` |
| rule | `rules/<a>/…/<file>.md`, any depth | `<a>_…_<stem>` | `rule://<namespace>/<path>`, `rules/list`, `rules/get` |

So `commands/db/migrate.md` is the prompt `db_migrate`, and `agents/review/security.md`
named `security` is the agent `review_security` (**spec** PLUG-37). Hooks,
`.mcp.json`, output styles and any other file are not served (**spec** PLUG-35).

## Skills

- Found as Claude Code finds them: each folder directly in `skills/` that holds a
  `SKILL.md`, in name order, one level only. Anything deeper, and a folder without a
  `SKILL.md`, is silently not a skill: no note, no warning, no log line (**spec**
  PLUG-19).
- Skills can't nest. `skills/x/inner/SKILL.md` is a file of the skill `x`, never a
  skill of its own (**spec** PLUG-19), and FastMCP refuses a catalogue path that nests
  one skill in another (**spec** SKL-2). So a big skill is one `SKILL.md` that routes
  to files in `references/`.
- Each skill is loaded strictly: FastMCP refuses a folder for its frontmatter, a `name`
  that isn't the folder's, any symlink or special file outside a hidden path, or more
  than 512 files or 16 MiB. A refused skill is not served at all and an error names the
  folder; the rest of the plugin serves (**spec** PLUG-20, SKL-5).
- Paths starting with `.` (`.git/`, `.venv/`, `.env`) are never served and never
  counted against the limits (**spec** SKL-24).
- `_index.md`, `_index.json` in any folder, and `_manifest` at a skill's root, are
  reserved: such files are dropped with a warning (**spec** SKL-6).
- `resources/list` shows one row per skill, its `SKILL.md`; every other file reads by
  its exact URI, and each folder is a directory resource with `_index.md` and
  `_index.json` beside it (**spec** SKL-8, SKL-9, SKL-11). Whether the row is listed
  depends on the client's mode ([delivery.md](delivery.md)).
- A file is text when its extension or media type is text-like and its bytes are UTF-8;
  anything else is served as a blob (**spec** PLUG-75).

## Commands

- YAML frontmatter with `description` and `arguments` (each `name`, optional
  `description`, `required`, `default`), then a body with `{{ name }}` placeholders.
  `${x}` and single braces stay text (**spec** PLUG-23, PLUG-24).
- A command is skipped with a warning when its frontmatter is missing or unterminated,
  an argument is both `required` and has a `default`, or the body has a placeholder no
  argument declares (**spec** PLUG-25).
- `x.prompt.md`, Copilot's form, is the prompt `x` (**spec** PLUG-62).
- A prompt's address takes `?arguments=<JSON>` and reads rendered (**spec** PLUG-82).

## Agents

- Frontmatter must be a non-empty mapping with a non-empty `description`, or the agent
  is skipped (**spec** PLUG-29). There is no folder form: `agents/explorer/AGENT.md` is
  the agent `explorer_AGENT`, or `explorer_explorer` if its `name` is `explorer`
  (**spec** PLUG-28).
- Once a server has a plugin it declares `io.modelcontextprotocol/agents` and answers
  `agents/list` and `agents/get`; `tools` is always `[]`, and `model` maps to a routing
  hint (`opus` large, `sonnet` medium, `haiku` small) (**spec** PLUG-27, PLUG-31,
  PLUG-32).
- An agent name another plugin already serves doesn't refuse the plugin: the newcomer's
  is served as `<name>@<plugin>` with a warning (**spec** PLUG-64).

## Rules

`rules/**/*.md` with optional frontmatter. The trigger is the first of: `trigger`;
`alwaysApply: true` (always on); a non-empty `globs`/`paths`/`glob`/`applyTo` (glob);
`alwaysApply: false` (model decision with a description, else manual); else always on
(**spec** RUL-4, RUL-5). An unquoted `globs: **/*.ts` is not valid YAML and skips the
rule (**spec** RUL-3). Claude Code loads no rules from a plugin, so a client gets them
from `rules/list` or a hook (**spec** PLUG-37, DLV-19).

## Namespaces

- `namespace=None` is the server's own name: a skill is
  `skill://<server>/<name>/SKILL.md`, and prompt and agent names get no prefix
  (**spec** PLUG-15 to PLUG-17).
- Under another namespace, prompt, agent and rule names are prefixed with the
  namespace's first segment and `_`: `greet` under `kit/tools` is `kit_greet` (**spec**
  PLUG-63).
- A namespace segment is a usable name: no whitespace, `/`, `@` or `:`. The server's
  own name is checked too when it is the default (**spec** PLUG-15).
- Plugins under one namespace merge. A skill URI or prompt name an earlier plugin
  serves refuses the newcomer (**spec** PLUG-18). A namespace inside another plugin's
  skill, or a skill holding another plugin's namespace, is refused (**spec** PLUG-76).

## Loaders

A loader turns an address into a local folder and does nothing else (**spec** PLUG-6):

```python
class GitLoader:
    schemes = ("git+https",)

    def materialise(self, address: str) -> Path:
        ...  # fetch, return the folder


mcp.add_loader(GitLoader())
```

Or install it: list the class in the entry-point group `loaders.mcp.kubed.io`
([extension-points.md](extension-points.md); **spec** PLUG-9, ENT-11). A loader added in
code wins over an installed one, and one for `file` replaces `LocalLoader` (**spec**
PLUG-9, PLUG-61). Raise `PluginError`, `OSError` or `ValueError` to refuse an address
with a reason (**spec** PLUG-6). mcp-kb adds one loader for every source scheme it
serves (**code** `mcp_kb/app.py`).

## Manifests

`.claude-plugin/plugin.json`, else `plugin.json`, gives `name`, `description` and
`version`; with neither, the plugin is named after its folder (**spec** PLUG-10,
PLUG-11). A manifest's `skills` adds to `skills/`; its `commands` or `agents` replaces
the conventional folder, with Claude Code's note (**spec** PLUG-13, PLUG-38). A path
outside the root is dropped with a note and the rest serves (**spec** PLUG-12).
`manifest=` passes a marketplace entry, merged as Claude Code merges it (**spec**
PLUG-42).

## Sets, views and rewriters

For a server whose plugins change while it runs (mcp-kb):

- `staging = mcp.plugin_set()`, `staging.add(...)` / `staging.keep(plugin)`, then
  `mcp.serve(staging)` swaps the whole set in one assignment; removing a plugin is
  serving a set without it (**spec** PLUG-50 to PLUG-52).
- `mcp.plugin_view(fn)` runs once per request and returns a `View(key, admits)`, so one
  server shows different plugins to different callers. A build is kept per
  (generation, view key, prefix), at most 64 (**spec** PLUG-53 to PLUG-55, GW-6).
- `fn()` runs once per MCP request, on the event loop, and may be async. Anything blocking
  in it holds every request, `/health` included: no network and no file walk there. mcp-kb
  moved its remote revalidation to a background thread that the view only kicks (**spec**
  PLUG-53; **code** mcp-kb `AGENTS.md`, "No network on the request path").
- `admits` runs only when a build is made, and the build is reused for its key, so the key
  must carry everything `admits` decides on (**spec** PLUG-53, PLUG-55).
- `mcp.add_rewriter(fn(site, text) -> str)` rewrites every text file a build serves;
  `kubed.mcp.plugins.to_mcp_form` turns `${CLAUDE_PLUGIN_ROOT}/…`, `<plugin>:<skill>` and,
  from 0.16, `<plugin>:<skill>/<path>` into served addresses (**spec** PLUG-56, PLUG-60), in
  every text file of a skill. mcp-kb doesn't use it yet: its own rewriter covers only a root `SKILL.md`, agent and
  command bodies (**code** mcp-kb `skills.py` at ba48d97). Which link forms survive both: the
  providers skill's `claude/references/plugins.md`, "Links between skills". Rewriters run when
  a build is made, never on a read, so a skill's digests, its `_manifest` and its reads
  agree; a middleware that rewrote a `skill://` file on read would break every client that
  verifies a skill (**spec** PLUG-56; **code** mcp-kb `AGENTS.md`).
- Rewritten builds are made one at a time, one per (generation, view key, prefix). A
  rewriter that costs a few milliseconds a file, times many new view keys after a restart,
  is seconds of event-loop CPU while clients reconnect: keep view keys few and rewriters
  cheap (**spec** PLUG-55; **docs** <https://github.com/kubed-io/mcp-kb/issues/125>).
- `mcp.command_reader(fn)` reads commands in another dialect, and `mcp.agent_meta(fn)`
  adds the server's own `_meta` keys to each agent (**spec** PLUG-62, PLUG-73).
- From 0.16 a line of a `SKILL.md` or command body holding only `@${CLAUDE_PLUGIN_ROOT}/<path>`
  (or `@${CLAUDE_SKILL_DIR}/<path>` in a `SKILL.md`) is served with that file's text in its
  place, one level deep, when the plugin is read: before any rewriter, and never in a fence, an
  agent's body, a skill's other files or a rule. Nothing to turn on (**spec** PLUG-87).
- From 0.16 a plugin's skill names its plugin, `_meta["io.kubed/skill"] = {"plugin": "<name>"}`,
  on its `SKILL.md` row in `resources/list` and its `skills/list` and `skills/get` entries: the
  plugin's name, never its namespace or folder. kb-agents finds a `<plugin>:<skill>` by it
  (**spec** PLUG-86).
- From 0.16 an agent's `skills:` may name another plugin's skill, `<plugin>:<skill>`, resolved
  among the plugins the view admits; a deep name, `<plugin>:<skill>/<path>`, resolves to nothing
  (**spec** PLUG-33).

## Common mistakes

| Mistake | Instead |
|---|---|
| A skill `description` over 1,024 characters | FastMCP refuses the skill (`description must contain 1-1024 characters`), so the server doesn't serve it, while Claude Code may still load it from the plugin. Keep descriptions under 1,024 (**code** fastmcp `skills/models.py`, 4.2.7) |
| `skills/group/my-skill/SKILL.md` to group skills | Not found, silently. Skills sit one level under `skills/`; group them by namespace or by plugin (**spec** PLUG-19) |
| A skill whose frontmatter `name` differs from its folder | Refused by FastMCP; the rest serves (**spec** SKL-5) |
| `mcp.add_plugin("plugin")` | Relative to the working directory. Build the path from `__file__` |
| Expecting the plugin's `name` to come from `plugin.json` in a wheel built with `**/*` alone | The glob skips `.claude-plugin/`, so the plugin is named after its folder. Add `.claude-plugin/*` to the package data ([packaging.md](packaging.md)) |
| Two plugins under the server's name that both have `commands/greet.md` | The second is refused (**spec** PLUG-18). Give one a namespace |
| `agents/explorer/AGENT.md` expecting the agent `explorer` | It is `explorer_AGENT` or `explorer_explorer`; put the file at `agents/explorer.md` (**spec** PLUG-28) |
| An agent file with no `description` | Skipped with a warning (**spec** PLUG-29) |
| `@mcp.resource("agent://...")` beside a plugin | Refused (**spec** PLUG-72) |
| Deciding which skills a request sees inside a tool | A view (`plugin_view`); every read, listing and `get` follows it (**spec** PLUG-54) |
| A view whose `key` leaves out something `admits` checks | Two requests share one build and one sees the other's plugins. Put every input of `admits` in the key (**spec** PLUG-53) |
| A network call or a disk walk inside a view | It runs on the event loop for every request. Do it in the background and serve what is there (**code** mcp-kb `AGENTS.md`) |
| A symlink inside a skill folder, outside a hidden path | The whole skill is refused. Copy the file in; a hidden path is only left out (**spec** SKL-5, SKL-24) |
| A glob of your own ending in `**` (`refs/**`) | Write `refs/**/*`: before Python 3.13 a trailing `**` matches folders only, so it finds nothing on 3.11 with no error (**code** quick-mcp and mcp-kb `AGENTS.md`) |

## Where the truth is

`plugins.md`, `skills.md` and `rules.md` in the spec; `kubed/mcp/plugins.py`,
`prompts.py`, `agents.py`, `rules.py` and `skills.py` at main. selenium-flow's
`plugin/` and `mcp/skill.py` are a small working example; mcp-kb's `mcp/skills.py` a
large one.
