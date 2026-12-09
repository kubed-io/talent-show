---
name: quickmcp
description: "Use when building on quick-mcp (PyPI kubed-mcp, imported as kubed.mcp) or working in a server built on it, such as Hotline, selenium-flow or mcp-kb: starting a QuickMCP server; FastMCP tools, resources, prompts, middleware, Context and ToolError through it; Inject and the container; a plugin folder of skills, commands, agents and rules; delivery modes, X-MCP-* headers and a gateway prefix; resource libraries; entry-point groups and add_group; config, env vars, the CLI and logging; the store, bus, inbox and tasks; routes, OpenAPI, health probes and generated docs; telemetry and profiling CPU; a server's components and composition root; testing one (create_app, the in-process Client, fakes, both store engines); upgrading the pin, the image, or shipping plugin/ in the wheel. Use it even when the task only says FastMCP but the code imports kubed.mcp, and before telling anyone how quick-mcp behaves."
---

# quick-mcp

quick-mcp is the repository kubed-io/quick-mcp. It ships one distribution,
`kubed-mcp` on PyPI, imported as `kubed.mcp` (**spec** PKG-2, PKG-3). It sits on
FastMCP: a server says *what* it serves, in names and config, and the library does
*how*. Our servers each serve plugins (skills, commands, agents, rules), and each
used to settle the same protocol details by hand; kubed-mcp settles them once,
with the plumbing around them: config, a CLI, logging, a store, tasks, probes,
OpenAPI and telemetry (**code** README.md at main).

Each fact here says how we know it: **spec** with the requirement id, **code**
(the file, at quick-mcp `main`), **tested** (with the version), or **docs** (a
FastMCP docs URL). The spec is the wiki's `superpowers/specs/`, indexed by
[Specification](https://github.com/kubed-io/quick-mcp/wiki/Specification): an id
such as PLUG-19 lives in the area file of its prefix. These pages were written
against kubed-mcp 0.12.0 and FastMCP 4.2.x. When a page and the spec disagree, the
spec wins; when the spec and the code disagree, read the code and say so.

## FastMCP or quick-mcp

| You are building | Use |
|---|---|
| A server that serves skills, commands, agents or rules to several kinds of client, or behind a gateway | quick-mcp: the plugin layer, delivery and the gateway form are its reason to exist |
| A server that should start, configure, log, probe and release like Hotline, selenium-flow and mcp-kb | quick-mcp: the config, `Cli`, logging, `/health`, OpenAPI and docs generation come with it |
| A few tools in a script, with none of the above | FastMCP directly is fine |
| Code inside a server that imports `kubed.mcp` | quick-mcp's facade, always: import `Context`, `ToolError`, `Inject` and the rest from `kubed.mcp`, never from `fastmcp` (**spec** FAC-1, FAC-2) |

`QuickMCP` wraps a FastMCP server and never subclasses it; `mcp.server` is that
FastMCP instance for anything quick-mcp doesn't cover (**spec** APP-2). kubed-mcp
owns the FastMCP pin, so a server depends on `kubed-mcp` and not on `fastmcp`
(**spec** PKG-9).

## Where are you?

Load only the page you need.

| You are here because | Read |
|---|---|
| You are starting a server: install, extras, `QuickMCP`, `argv`, `Cli`, `run()`, transports | [first-server.md](references/first-server.md) |
| You are laying out a server or adding a part: components, `create_app`, where code goes, the caller, `version=` | [composition.md](references/composition.md) |
| You are writing or fixing a test: `create_app(config)`, `fastmcp.Client`, headers over HTTP, `override`, both store engines, goldens | [testing.md](references/testing.md) |
| You are writing tools, resources, prompts or middleware, using `Context` or `ToolError`, or wondering what quick-mcp changes about FastMCP | [fastmcp.md](references/fastmcp.md) |
| A tool needs a client, a cache or a section: `Inject[T]`, singletons, sessions, transients, overrides in tests | [container.md](references/container.md) |
| You are adding a plugin folder, or a skill, command, agent or rule in one, a namespace, a loader for another scheme, or rewriting what a plugin serves | [plugins.md](references/plugins.md) |
| A client can't see a skill, wants tools instead of resources, sends `X-MCP-*` headers, or sits behind a gateway prefix; or you are writing the instructions | [delivery.md](references/delivery.md) |
| The server serves its own resources under its own scheme (`notes://`), with folders, waits or links in tool results | [resource-libraries.md](references/resource-libraries.md) |
| Another package should provide an implementation: entry-point groups, `Group`, `add_group`, `Implementations[Base]`, a store engine or a plugin loader | [extension-points.md](references/extension-points.md) |
| You are adding a setting, an env var, a flag, a component, a CLI command, or changing log levels | [config.md](references/config.md) |
| You need state, a wait for a change, a message box, background work or MCP tasks, or Redis | [state.md](references/state.md) |
| You are adding an HTTP route, the OpenAPI document, probes, or the generated wiki pages | [http-surface.md](references/http-surface.md) |
| Profiles, traces or metrics, or the server costs more CPU than it should | [telemetry.md](references/telemetry.md) |
| The server's `plugin/` folder must ship in its wheel, you are writing its `pyproject.toml` or `Dockerfile`, or moving the kubed-mcp pin | [packaging.md](references/packaging.md) |

Working inside Hotline, selenium-flow or mcp-kb, read that repo's `AGENTS.md` (and
selenium-flow's `CONTRIBUTING.md`) before changing code: each keeps the invariants it
learned the hard way there, and their tests hold them.

## Common mistakes

| Mistake | Instead |
|---|---|
| `from fastmcp import Context` in a kubed server | `from kubed.mcp import Context`: the same object, and the server keeps one pin (**spec** FAC-2, FAC-3) |
| `mcp.run(port=9000)` or `mcp.run(transport="http")` | A `TypeError`: set `PORT`/`--port` and `TRANSPORT`/`--transport` (**spec** APP-8, APP-18) |
| An HTTP image that leaves `HOST` at its default | `server.host` defaults to `127.0.0.1`; a container sets `HOST=0.0.0.0` and `TRANSPORT=http` (**spec** CMP-10, CMP-11) |
| A tool parameter of a registered type, expecting it injected | Only `Inject[T]` injects; a bare annotation is an ordinary argument the client must send (**spec** DI-16) |
| A plugin folder that works from the checkout and is missing from the wheel | Map it as package data, dot files included ([packaging.md](references/packaging.md)) |
| A `SKILL.md` two folders below `skills/` | Not a skill: found one level only, silently (**spec** PLUG-19) |
| An entry point that "doesn't register" in a checkout | Entry points exist only once the distribution is installed: `pip install -e .` (**spec** ENT-2) |
| A tool of your own named `list_resources` or `read_resource` | quick-mcp serves both once there is a plugin or a library, and refuses yours (**spec** DLV-7) |
| Generating docs from `list_tools()` | It is shaped per caller. Use `await mcp.get_tool(name)` (**spec** APP-14) |
| A secret in a plain `str` setting | `SecretStr`: masked in the boot line, dumps and errors (**spec** CFG-7, CFG-13) |
| Turning on profiles and expecting no CPU cost | CPU sampling is most of it; `TELEMETRY_PROFILE_CPU=false` keeps allocation profiles ([telemetry.md](references/telemetry.md)) |
| `QuickMCP(name, distribution=...)` alone | Add `version=`: without it `serverInfo.version` is FastMCP's ([composition.md](references/composition.md)) |
| Per-caller state keyed on `ctx.session_id` | A new id per request on the default protocol era; key on a header the client sends ([composition.md](references/composition.md)) |
| A test importing `Client` from `kubed.mcp.client` | That is the calling-client record; tests use `from fastmcp import Client` ([testing.md](references/testing.md)) |

## Add what you learn

When quick-mcp surprises you, write it down where the next agent will look: a row
in a page's Common mistakes, or a line in its page. Say how you know it: the spec
id, the code at main, or **tested** with the kubed-mcp version. If you can't edit
this skill, tell the user what to add. A behaviour the spec doesn't state is an
issue for kubed-io/quick-mcp, not a fact for this skill.
