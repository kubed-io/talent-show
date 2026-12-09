# The container and `Inject`

How a tool gets a long-lived client, a config section or a per-call value without a
closure: recipes keyed by type, three lifetimes, and `Inject[T]`. Open it when a tool,
a factory, a route or a test needs an object the server builds.

## The pattern

```python
import httpx

from kubed.mcp import Inject, QuickMCP

mcp = QuickMCP("notes")
mcp.singleton(httpx.AsyncClient, lambda: httpx.AsyncClient(base_url="https://api.example.com"))


@mcp.tool
async def fetch(path: str, client: Inject[httpx.AsyncClient]) -> str:
    """Reads one page."""
    return (await client.get(path)).text
```

- A key is a type. `mcp.singleton(T, factory=None)`, `mcp.session(T, factory, *, by,
  ttl)` and `mcp.transient(T, factory=None)` register a recipe; with no factory `T`
  itself is built (**spec** DI-2).
- A factory's parameters annotated with a registered key are resolved and passed by
  name; any other parameter needs a default (**spec** DI-3). Only the parameter
  annotations are read, in the module that defines the factory (**spec** DI-19).
- A factory may be async. When it returns an async context manager, the container
  enters it and exits it at the end of its lifetime, so an `httpx.AsyncClient` closes
  with the server (**spec** DI-4, DI-10).
- `Inject[T]` is `Annotated[T, Depends(lookup(T))]`: a type checker reads it as `T`,
  and it works in tools, resource templates and prompts (**spec** DI-13). The parameter
  is not in the schema, and a client that sends it is refused (**spec** DI-14).
- Nothing is injected by its type alone: an unmarked parameter of a registered type is
  an ordinary argument (**spec** DI-16).
- Calling the tool function directly with explicit arguments uses them and touches no
  container, which is how a unit test calls it (**spec** DI-14).

## Lifetimes

| Lifetime | Built | Ends |
|---|---|---|
| singleton | once per `QuickMCP`, on first use (**spec** DI-5) | at shutdown, in reverse creation order (**spec** DI-10) |
| session | once per value of its `by` key, in process memory (**spec** DI-6) | `await mcp.end_session(value)`, or `ttl` seconds unused (**spec** DI-7) |
| transient | once per call, shared by every parameter and factory in it (**spec** DI-8) | when the call ends |

A session's `by` is itself a registered key, resolved for the call: register the caller as
a transient (`mcp.transient(Caller, caller_of)`) and key sessions on it, never on
`ctx.session_id`, which is new on every request of the default protocol era (**spec** DI-6;
[composition.md](composition.md)).

A longer lifetime never depends on a shorter one: a singleton taking a transient is a
`TypeError` naming both keys, as is a cycle (**spec** DI-9). mcp-kb's catalogue, which
a refresh swaps, is a transient over a singleton, so each call reads one generation
(**code** `mcp_kb/app.py` at main).

## Built before serving

An object built at boot, so a refused credential stops the process before it serves,
is handed over as an instance:

```python
mcp.singleton(KnowledgeBase, instance=knowledge_base)
```

The container never builds, enters or tears it down: whoever built it owns it (**spec**
DI-17). mcp-kb and selenium-flow both do this (**code** `mcp_kb/app.py`,
`selenium_flow/server.py` at main).

## Config sections

Every loaded section resolves as its class, and the whole config as `Config`:
`settings: Inject[Settings]` (**spec** DI-12, CFG-16).

## Outside a call

`await mcp.resolve(T)` is for code a framework hands control to outside an MCP call: a
custom route, a component's `start`, a worker's entry point (**spec** DI-18). Outside a
call it resolves a singleton, an instance, an override or a section; a transient or a
session is a `LookupError` naming its lifetime. Inside a `TasksComponent` worker,
`Inject[T]` resolves as `mcp.resolve` does (**spec** DI-15, TSK-9).

## Tests

- `mcp.override(T, fake)` makes `T` resolve to `fake` from then on, recipe or not; an
  override is never built or torn down (**spec** DI-11).
- Then call the tool through a real FastMCP `Client` (**spec** container.md, use
  cases). The fixtures, the two store engines and the HTTP client are in
  [testing.md](testing.md).

## Common mistakes

| Mistake | Instead |
|---|---|
| `async def tool(client: httpx.AsyncClient)` expecting injection | `client: Inject[httpx.AsyncClient]` (**spec** DI-16) |
| A singleton factory that takes a transient | Refused with a `TypeError`; make the depender a transient too, or pass a value (**spec** DI-9) |
| `await mcp.resolve(SomeTransient)` in a custom route | `LookupError`: nothing would end it. Make it a singleton, or build it in the handler (**spec** DI-18) |
| A factory defined in a function whose parameter annotations name a type imported only in that function | Annotations are evaluated in the module's globals: use a `lambda` with no annotations, as Hotline does (**spec** DI-19; **code** `hotline/components.py`) |
| Closing an `instance=` singleton yourself and expecting the container to rebuild it | The container never rebuilds an instance; register a factory instead (**spec** DI-17) |
| A singleton or provider that stores a value a refresh replaces (a catalogue, a snapshot) | It serves the old one forever. Take it as a transient, or read through a getter on each use (**code** mcp-kb `AGENTS.md`, "A provider that stores a `Catalogue`") |
| A singleton whose `__init__` takes `Docket` | `Docket` resolves only while serving. Take `lambda: mcp.resolve(Docket)` and call it on use (**spec** QUE-3; **code** hotline `components.py`) |
| A component's `register` that builds the object and hands it to the container | Register a recipe; the container builds on first use, and `override` still wins in a test (**code** hotline `components.py`) |

## Where the truth is

`container.md` in the spec; `kubed/mcp/container.py` and `kubed/mcp/inject.py` at main.
