# Testing a quick-mcp server

How Hotline, selenium-flow and mcp-kb test themselves: a server built from a config in code,
FastMCP's in-process client, fakes swapped in through the container, both store engines, and the
tests that hold a contract still. Open it before writing a test for a tool, a resource, a route or
a component, or when a test passes alone and fails in the suite.

Contents: build the server · the client · fakes · the store · logging · contract tests · common
mistakes.

## Build the server from a config in code

```python
# kubed/notes/main.py
def components() -> tuple[Component, ...]:
    return (BackendComponent(), TasksComponent())  # new instances each call


def build(loaded: LoadedConfig) -> QuickMCP:
    mcp = QuickMCP("notes", loaded=loaded, version=package_version(), distribution="kubed-notes")
    register(mcp)
    return mcp


def create_app(config: Mapping[str, Any] | None = None) -> QuickMCP:
    """For tests and generators: no file, env var or flag is read."""
    return build(load_config(components=components(), config=config or {}))


cli = Cli("notes", build=build, components=components(), distribution="kubed-notes")
```

(Shape from **code** `hotline/main.py` at main.)

- `config=` reads no file, env var or flag, so a `PORT` or `STORE_ENGINE` on the CI runner never
  reaches the test. Passing `argv=` or `environ=` with it is a `TypeError` (**code**
  `QuickMCP` docstring, `kubed/mcp/app.py`).
- One `LoadedConfig` builds one server; a second `QuickMCP` given it is a `TypeError`. Load again
  per test, and return new component instances from `components()` each call (**code**
  `app.py`; `hotline/main.py`).
- A test that builds with neither `config=` nor `environ=` reads the process environment.
  quick-mcp's own suite clears every item's env var with an autouse fixture that walks the
  composed config's items, so a runner's leftovers can't leak in (**code** `tests/conftest.py`,
  `no_config_from_the_runner`).
- Never call the console script to get a server: `cli([...])` with a config that loads serves and
  never returns, unless the command is `check` or `schema` (**code** hotline `AGENTS.md`).
- `python -m kubed.mcp.generate` and `python -m kubed.mcp.docs` take the same factory
  (`kubed.notes.main:create_app`), so the generated files and wiki pages come from the server a
  test builds ([http-surface.md](http-surface.md)).

## The client

Tests import FastMCP's client directly: `from fastmcp import Client`. kubed-mcp ships no client,
and this is the one place a server imports `fastmcp` (**code** hotline `AGENTS.md`).
`kubed.mcp.client.Client` is something else: the record of which client is calling (**spec**
FAC-2, CLT-16).

| You need | Use |
|---|---|
| Tools, resources and prompts, no headers | `async with Client(mcp.server) as client:` |
| Headers or a query (`X-MCP-*`, your own `X-Owner`, a gateway prefix) | `fastmcp.utilities.tests.asgi_server(mcp.server)` and a client over its transport |
| A plain HTTP route or a probe | `httpx.AsyncClient(transport=httpx.ASGITransport(app=mcp.server.http_app()))` |
| Both protocol eras | `Client(..., mode="legacy")` beside the default |

- `Client(mcp.server)` uses FastMCP's in-memory transport, which enters the server's lifespan, so
  components start and stop with the client (**code** fastmcp 4.2.7
  `client/transports/memory.py`). There is no HTTP request: `request_values()` returns None (**spec**
  FAC-8), so a view, a delivery input or a scope read from headers takes its default.
- `asgi_server` builds `http_app()`, starts its lifespan and dispatches requests in process with no
  socket; `running.transport(headers={...})` sends headers (**code** fastmcp
  `utilities/tests.py`; quick-mcp `tests/gateway_server.py`). A query has to be on the URL the
  session starts with: changing `transport.url` after the session opens doesn't reach it (**code**
  hotline plan `2026-12-09-kubed-mcp-0-12.md`, finding 5).
- A bare `httpx.ASGITransport` does not run the lifespan: `/started` answers 503 and nothing a
  component starts exists. Hotline's end-to-end harness enters
  `asgi.router.lifespan_context(asgi)` itself, inside the test and never in a fixture, because its
  streaming transport opens a task group in the task that enters it (**code** hotline
  `tests/served.py`).
- The default era (2026-07-28) makes every request its own connection; `mode="legacy"` keeps a
  handshake session. Test what depends on a session in both (**docs**
  <https://gofastmcp.com/servers/sessions>; **code** mcp-kb `tests/test_agents_extension.py`).
- A tool function called directly, with explicit arguments, touches no container: a pure unit test
  of a tool body needs no client at all (**spec** DI-14).

```python
async def test_find_names_the_note(tmp_path):
    mcp = create_app({"notes": {"root": str(tmp_path)}})
    mcp.override(Index, FakeIndex(["alpha"]))
    async with Client(mcp.server) as client:
        result = await client.call_tool("find", {"query": "al"})
    assert result.data == ["alpha"]
```

## Fakes go through the container

- `mcp.override(T, fake)` replaces any registered type, before or after the first resolve. Hotline
  overrides its backend class and `Docket` in a fixture, then resolves the service under test with
  `await app.resolve(Hub)` (**spec** DI-11; **code** hotline `tests/conftest.py`).
- That only works when nothing is passed down by hand: a class takes what it needs as annotated
  `__init__` parameters, a tool takes `Inject[T]`, and a component's `register` gives recipes and
  builds nothing ([composition.md](composition.md)).
- An implementation in an entry-point group is added for one test with
  `with GROUP.add("fake", FakeExporter):`. `discover()` isn't cached, so the addition is seen only
  inside the block (**spec** ENT-7; **code** hotline `AGENTS.md`).
- HTTP to a real dependency: override the server's HTTP client singleton with one whose transport is
  an ASGI mock, so the real code path runs (**code** hotline `tests/served.py`, `client_for`).
- `Docket` is a fake of your own when the test is about what was scheduled: Hotline's `FakeDocket`
  records `add`, `replace` and `cancel` by key and fires a timer on demand (**code** hotline
  `tests/fakes.py`).
- Keep the doubles in one shared module (`tests/fakes.py`) and import them as `tests.fakes`, with
  `pythonpath = ["."]` in the pytest config. selenium-flow's rule: never write another copy of a
  double that exists (**code** selenium-flow `CONTRIBUTING.md`, "Tests").

## The store: both engines

```python
@pytest.fixture(params=["memory", pytest.param("redis", marks=needs_redis)])
def engine(request):
    prefix = f"notes-test-{uuid4().hex}"
    fragment = {"store": {"engine": request.param, "prefix": prefix}}
    if request.param == "redis":
        fragment["redis"] = {"host": REDIS_HOST, "port": REDIS_PORT}
    yield fragment
    if request.param == "redis":
        sweep(prefix)  # SCAN and UNLINK f"{prefix}:*" and f"{prefix}-tasks:*"; never FLUSHDB
```

(Shape from **code** hotline `tests/conftest.py`; quick-mcp's own is `engine_name` and
`store_environ` in `tests/conftest.py`.)

- Every record test runs on `memory` and, when the test Redis is named, on `redis`. The Redis leg
  skips when the variable is unset, so CI must set it: Hotline has a test that fails when the
  workflow drops the Redis leg (**code** hotline `tests/test_packaging.py`).
- Each test takes a prefix of its own and deletes only its keys afterwards, the store's
  `<prefix>:*` and Docket's `<prefix>-tasks:*` (**spec** STO-21).
- The memory engine never yields to the event loop, so racing writers never interleave on it and a
  missing compare-and-set passes. A race test wraps the store's connection so every round trip
  awaits `asyncio.sleep(0)` first (Hotline's `racy` fixture) (**code** hotline `AGENTS.md`,
  `tests/conftest.py`).
- Two apps on `memory` in one event loop share everything under one `store.prefix`: Docket keeps
  one burner-redis per `memory://` URL and loop. A replica test runs on Redis only (**code** hotline
  `AGENTS.md`).
- Neither engine needs the lifespan to connect: both connect on first use (**code** hotline
  `tests/conftest.py`).

## Logging and warnings

- `caplog`'s handler is on root. A test that also attaches it to the `fastmcp` logger counts each
  record twice once anything has set that logger to propagate, as quick-mcp's logging setup does.
  The failure depends on test order (**docs**
  <https://github.com/kubed-io/selenium-flow/issues/202>).
- quick-mcp's own suite restores every logger's handlers, level, filters and `propagate` after a
  test that runs the logging setup (`logs_kept`), and reads records only from the loggers a test
  names (`records_of`) (**code** quick-mcp `tests/conftest.py`).
- A server built in a test with telemetry on starts a Pyroscope probe that looks up real hostnames;
  quick-mcp patches `kubed.mcp.telemetry._start_probe` in an autouse fixture (**code** quick-mcp
  `tests/conftest.py`).

## Tests that hold a contract

Each of these is cheap and has caught a real regression in one of the callers.

| Test | Holds |
|---|---|
| `python -m kubed.mcp.generate app:create_app --check` and `python -m kubed.mcp.docs ... --check` | `generated/` and the wiki pages match the server (**spec** OAS-12, DOC-2) |
| Goldens of `tools/list` in each mode, the OpenAPI document and the error table | A schema change is a commit you meant; regenerate with an env flag and review the diff (**code** selenium-flow `tests/golden/`) |
| Boundaries: the domain packages import no FastMCP and no `kubed.mcp` protocol module | Logic stays testable without a client (**code** mcp-kb and selenium-flow `tests/test_boundaries.py`) |
| `<command> schema` and `<command> --help` load no FastMCP | Components import what they register inside `register` (**code** hotline `AGENTS.md`) |
| Packaging: no `kubed/__init__.py`, every subpackage listed, every plugin file matched by package data, the wheel built and inspected | [packaging.md](packaging.md) (**code** hotline and selenium-flow `tests/test_packaging.py`) |
| Upstream pins: one test per kubed-mcp or FastMCP behaviour the server relies on | When one fails, upstream moved: read the finding before changing code (**code** hotline `tests/test_upstream_pins.py`) |
| A scrub test that sends every spelling of a secret through every tool, resource and route | A new way out is covered or exempted with a reason (**code** selenium-flow `tests/test_scrub_coverage.py`) |

A measured figure goes into CI's JUnit XML with `record_testsuite_property`: CI writes xunit2, which
drops `record_property` (**code** hotline `AGENTS.md`).

## Common mistakes

| Mistake | Instead |
|---|---|
| `from kubed.mcp.client import Client` to call tools | That is the calling-client record. `from fastmcp import Client` (**spec** CLT-16) |
| A header-driven behaviour tested over `Client(mcp.server)` | No request, so no headers: serve with `asgi_server` and send them (**spec** FAC-8) |
| A probe test through `httpx.ASGITransport` expecting `/started` to be 200 | That transport runs no lifespan; use `asgi_server`, or enter the lifespan yourself (**spec** HLT-3) |
| One module-level `mcp` shared by every test | Build per test from `create_app(...)`: a `LoadedConfig` builds one server, and overrides leak between tests (**spec** DI-11) |
| `QuickMCP("notes", argv=sys.argv[1:])` in a module pytest imports | pytest's arguments become the server's flags. Build in `main()` or `Cli`'s `build` (**spec** APP-3) |
| A race test that passes on `memory` | Make the memory engine yield (`racy`), and run the Redis leg (**code** hotline `AGENTS.md`) |
| `FLUSHDB` on the shared test Redis after a test | Delete your own prefix only; other suites use the same database (**code** hotline `sweep`) |
| Fixing a failing golden or boundary test by changing its assertion | Fix the code; regenerate a golden only for a change you meant, in its own commit (**code** selenium-flow `AGENTS.md`) |
| An end-to-end harness entered in a fixture | Enter it with `async with` inside the test when its transport opens a task group (**code** hotline `tests/served.py`) |

## Where the truth is

`container.md` ("use cases") and `facade.md` in the spec; quick-mcp's `tests/conftest.py` and
`tests/gateway_server.py`; Hotline's `tests/conftest.py`, `tests/served.py` and `tests/fakes.py`;
selenium-flow's `CONTRIBUTING.md`, "Tests"; FastMCP's
<https://gofastmcp.com/patterns/testing>.
