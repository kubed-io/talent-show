# Composing a server

The shape Hotline, selenium-flow and mcp-kb share: one composition root, components as the only
wiring, a container that builds everything, thin front doors, and a caller read once per call.
Open it when you start a server's layout, add a part to one, or wonder where new code goes.

## The layout

| File | Holds |
|---|---|
| `names.py` | `SERVER_NAME`, `DISTRIBUTION`, `HEADER_PREFIX`, `package_version()`: constants every other module imports |
| `config.py` | The `@config` sections, with every `env` and `arg` written out ([config.md](config.md)) |
| `components.py` | Every `Component`: its section, what it registers, its health |
| `main.py` | `components()`, `build(loaded)`, `create_app(config)` for tests and generators, and the `Cli` |
| `mcp/tools.py`, `mcp/instructions.py`, `mcp/library.py` | The MCP front door, each module with a `register(mcp)` |
| `domain/`, `core/`, `hub/` | The behaviour: plain classes that import no FastMCP |
| `plugin/` | The skills, commands and agents the server ships ([plugins.md](plugins.md), [packaging.md](packaging.md)) |

(**code** hotline `AGENTS.md` "Layout"; selenium-flow `CONTRIBUTING.md` "Where things live"; mcp-kb
`AGENTS.md` "Where code goes".) FastMCP has no router, so each front-door module exposes
`register(mcp)` and the composition root calls it. Mounting sub-servers would prefix every tool
name, and the names are the agent's API (**code** mcp-kb `AGENTS.md`).

## Components are the only wiring

```python
class NotesComponent(Component):
    section = NotesSettings

    def register(self, mcp: QuickMCP, section: BaseModel | None) -> None:
        import httpx  # imported here, so `notes schema` loads no FastMCP or client

        from .notes import Index, Shelf
        from .mcp import tools

        mcp.singleton(httpx.AsyncClient, lambda: httpx.AsyncClient(follow_redirects=False))
        mcp.singleton(Index)  # built on first use, its __init__ annotations resolved
        mcp.singleton(Shelf, lambda: Shelf(lambda: mcp.resolve(Docket)))  # resolved on use
        tools.register(mcp)
```

(Shape from **code** hotline `components.py`.)

- A component's `__init__` does nothing: `components()` runs at import, before any config is read.
  Return new instances from it on each call, because one load builds one server (**code** hotline
  `main.py`, `components.py`).
- `register` builds nothing. It gives the container recipes by type, and the container builds on
  first use, hands each factory what its annotations name, and closes what it opened (**spec** DI-2
  to DI-4).
- What `register` registers is imported inside `register`. Then `<command> schema` and `--help`
  load no FastMCP, which keeps them fast and lets a hook script import the package cheaply (**code**
  hotline `AGENTS.md`, with a test that holds it).
- A dependency that resolves only while serving, such as `Docket`, is handed over as a closure:
  `lambda: mcp.resolve(Docket)`, called on use (**spec** QUE-3; **code** hotline `components.py`).
- Component order is middleware order: a component that adds middleware registers after the ones
  whose middleware must run outside it. Hotline lists its tasks component last so its visibility
  middleware runs before the tasks extension's header carry (**code** hotline `main.py`).

## Nothing is passed down by hand

A class takes what it needs as annotated `__init__` parameters and the container builds it; a tool
takes `Inject[T]`; a test replaces any part with `mcp.override(T, fake)` (**code** hotline
`AGENTS.md`). A constructor argument threaded through three layers is a part the container should
build. See [container.md](container.md) and [testing.md](testing.md).

## Front doors hold no rules

Tools, HTTP routes and any other protocol translate their wire format to a call on one service and
translate the answer back. A rule two doors need lives below them, in a module that imports no
FastMCP (**code** hotline `AGENTS.md`, "Front doors hold no rules"). selenium-flow declares each
browser action once and serves it as a tool and a route from the same function, with a test that
fails when one surface lacks it (**code** selenium-flow `CONTRIBUTING.md`, "One action, two
surfaces"). Hold the layering with a boundaries test ([testing.md](testing.md)).

## The caller, once per call

A server that keeps anything per caller reads the caller from the request once, into a transient,
so every tool, resource and middleware in a call sees the same one:

```python
mcp.transient(Caller, caller_of)  # caller_of reads request_values() and validates
```

(**code** hotline `components.py`.)

- The caller is named by something the client controls and sends again on every request: a header
  or a query parameter (`Sf-Workspace`, `Hotline-Agent`). Never `Context.session_id`: on the
  default 2026-07-28 era every request is its own connection and gets a new id, and off a session
  FastMCP generates a fresh `uuid4()` (**code** fastmcp 4.2.7 `server/context.py`; selenium-flow
  `CONTRIBUTING.md`, "Workspaces and state"; **docs** <https://gofastmcp.com/servers/sessions>).
- State per caller is keyed by that name in the `Store`, or a container session with `by=` a
  registered key such as `Caller` ([state.md](state.md); **spec** DI-6).
- A worker running a task has no live request. Carry what it needs with `TasksComponent(carry=...)`
  and read it from the snapshot, never from a header the worker can't have (**spec** TSK-5;
  **code** hotline `AGENTS.md`).
- Treat a caller-asserted name as a hint: grant nothing on it that auth didn't prove (**spec**
  CLT-14).

## The server's own metadata

```python
QuickMCP(SERVER_NAME, loaded=loaded, version=package_version(), distribution=DISTRIBUTION,
         header_prefix=HEADER_PREFIX)
```

- `version=` is what MCP clients see as `serverInfo.version`. Without it FastMCP reports its own
  version there (**code** fastmcp 4.2.7 `server/server.py`; **docs**
  <https://github.com/kubed-io/mcp-kb/issues/47>).
- `distribution=` feeds `--version`, `/health` and the OpenAPI document's version, summary, license
  and repository. `/health` and the document take `version=` first when it is given (**spec**
  OAS-15, CLI-2; **code** `kubed/mcp/health.py`).
- `header_prefix=` adds the server's own spelling of the delivery headers (`Kb-Via`, `Sf-Listed`)
  ([delivery.md](delivery.md)).

## Refusing to start

Fail the boot rather than serve something misread. selenium-flow turns a `PluginError` from
`add_plugin` into `Refused`, and a `StoreUnavailable` from the store's ping into `Refused` too,
searching exception groups for it: on stdio the ping's error arrives inside one, on HTTP bare
(**code** selenium-flow `main.py`). mcp-kb exits before building the server when its first catalogue
can't be built (**code** mcp-kb `main.py`).

## Where a feature goes

- A feature belongs in kubed-mcp only when at least two of its callers use it. A caller's concepts
  (tenants, workspaces, A2A) never appear in kubed-mcp (**code** quick-mcp `AGENTS.md`).
- A kubed-mcp feature a server needs before its release is asked for upstream, never stood in for
  inside the server; Hotline deleted its `upstream/` stand-ins (**code** hotline `AGENTS.md`).
- A FastMCP name the facade lacks is added to the facade in quick-mcp, not imported around it.
  `mcp.server` is there for what `QuickMCP` doesn't pass through (**code** mcp-kb `AGENTS.md`;
  **spec** FAC-2, APP-2).
- A public name of kubed-mcp is a contract: renaming, retyping or removing one breaks every server.
  Adding an optional argument is safe (**code** quick-mcp `AGENTS.md`).

## Common mistakes

| Mistake | Instead |
|---|---|
| `QuickMCP(name, distribution=...)` with no `version=` | Pass both: `serverInfo.version` is FastMCP's own without `version=` (**code** fastmcp `server/server.py`) |
| A component whose `__init__` builds a client or reads the environment | `__init__` does nothing; `register` gives recipes; the container builds (**code** hotline `components.py`) |
| `from fastmcp import ...` at the top of `components.py` | Import inside `register`, so `schema` and `--help` stay light (**code** hotline `AGENTS.md`) |
| `Inject[Docket]` in a service built at the first request | `Docket` resolves only while serving; take `lambda: mcp.resolve(Docket)` and call it on use (**spec** QUE-3) |
| Keying per-caller state on `ctx.session_id` | A name the client sends on every request, read once into a transient `Caller` (**code** selenium-flow `CONTRIBUTING.md`) |
| A tool body that holds a business rule | Move it below the doors; the tool translates and calls (**code** hotline `AGENTS.md`) |
| Copying a missing kubed-mcp feature into the server "for now" | Open the issue upstream; the stand-in never goes away on its own (**code** hotline `AGENTS.md`) |
| Mounting a sub-server per area to organise tools | Its tool names get a prefix. One server, a `register(mcp)` per module (**code** mcp-kb `AGENTS.md`) |

## Where the truth is

Each caller's `AGENTS.md` (Hotline's "Learned invariants", mcp-kb's "Where code goes" and "Things
that already cost someone an afternoon") and selenium-flow's `CONTRIBUTING.md`, "Writing code here";
`app.md`, `components.md` and `container.md` in quick-mcp's spec.
