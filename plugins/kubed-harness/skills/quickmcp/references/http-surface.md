# HTTP surface: routes, OpenAPI, probes and generated docs

HTTP routes beside MCP, the OpenAPI document built from them, the health probes, and
the files and wiki pages written from the server. Open it to add a route, wire a
Kubernetes probe, or keep `generated/` and the wiki current.

## Routes

```python
from pydantic import BaseModel

mcp = QuickMCP("flows", distribution="flows-server")


class Flow(BaseModel):
    name: str


@mcp.route("GET", "/flows/{name}", response=Flow)
async def get_flow(request):
    """One flow."""
```

(**docs** [HTTP Surface Guide](https://github.com/kubed-io/quick-mcp/wiki/HTTP-Surface-Guide).)

- `mcp.route(method, path, *, body, response, responses, errors, parameters, tags,
  public, ...)` serves a route and describes it (**spec** OAS-2). `mcp.schema(model)`
  registers a model no route names (**spec** OAS-3).
- `kubed.mcp.openapi.tool(name)` as a `body` or `response` is that tool's input or
  output schema, so an HTTP twin of a tool shares its schema (**spec** OAS-4).
- `mcp.custom_route` is FastMCP's: served, not described, and the start warns of each
  one (**spec** OAS-1, OAS-5).
- `mcp.websocket_route(path, endpoint)` serves a WebSocket; nothing is served on stdio
  (**spec** APP-13).
- A handler reads headers with `request_values(request)` and resolves objects with
  `await mcp.resolve(T)` (**spec** FAC-10, DI-18).
- Auth on a route is the server's to enforce; `components.securitySchemes` is derived
  from `mcp.auth` (**spec** OAS-1, OAS-9).

## The OpenAPI document

With `server.openapi` on (the default; `OPENAPI=false` turns it off), the server serves
`/openapi.yaml`, `/openapi.json` and `/config.schema.json` without auth (**spec** OAS-11,
OAS-16). `info.title` is the server's name, and `distribution=` gives its version,
description, license and repository (**spec** OAS-15, OAS-17). A server mounted under a
path calls `mcp.openapi_servers([...])` (**spec** OAS-18).

## Probes

| Path | Answers | Probe |
|---|---|---|
| `/started` | 503 until every component's `start` returned, then 200 | startupProbe |
| `/health` | 200 while the server serves; never calls `ready()` | livenessProbe |
| `/ready` | 503 while a component's `ready()` is failed; each gets `ready_timeout`, 5 s | readinessProbe |

(**spec** HLT-3 to HLT-5.) They need no auth and leave no access line (**spec** HLT-6). A
component reports with `health(section)` (cheap, no I/O) and `async ready(section)`
(**spec** HLT-2). Change the timings with your own `HealthComponent(ready_timeout=...,
ready_ttl=...)` in `components=` (**spec** HLT-9). Set the readiness probe's
`timeoutSeconds` above `ready_timeout` (**docs** HTTP Surface Guide). A route of your
own on one of the three paths fails (**spec** HLT-6).

The probes share the event loop with MCP. Work that lands on the first request after a
start (a first import, a first build of a listing or a view, a rewriter over every skill)
held the loop for one to four seconds on mcp-kb while clients reconnected, and 1 s probes
failed. Do that work in a component's `start`, which `/started` waits for, so the startup
probe covers it (**docs** <https://github.com/kubed-io/quick-mcp/issues/86>,
<https://github.com/kubed-io/quick-mcp/issues/99>).

## Generated files

```sh
python -m kubed.mcp.generate app:mcp --write   # generated/openapi.yaml, generated/config.schema.json
python -m kubed.mcp.generate app:mcp --check   # in CI: exit 1 with a diff when stale
```

`app:mcp` is a `QuickMCP` or a function returning one. Commit `generated/`; nothing in
it is written by hand (**spec** OAS-12; **docs** HTTP Surface Guide). A config file
names the schema with a top-level `$schema` (**spec** OAS-13).

## Wiki pages

```sh
python -m kubed.mcp.docs app:mcp --write --wiki wiki   # Tools.md, Configuration.md, Endpoints.md
python -m kubed.mcp.docs app:mcp --check --wiki wiki
```

Tools are read with `get_tool`, never `list_tools` (**spec** DOC-1, DOC-2). Hand-written
text goes in `wiki/notes/<Page>.notes.md` and follows the generated part (**spec**
DOC-3). Keep the `.notes.md` suffix: a GitHub wiki addresses a page by its basename in any
folder, so `notes/Tools.md` would answer at the same URL as `Tools.md` and shadow it
(**code** mcp-kb and hotline `AGENTS.md`). A change to a tool, a route or the config
regenerates `generated/` and the wiki pages in the same pull request, and CI runs both
`--check`s (**code** hotline `AGENTS.md`). A server with a resource library also gets `Resources.md` (**spec** DOC-6).
`--pages module:attr` adds pages of your own (**spec** DOC-5).

## Common mistakes

| Mistake | Instead |
|---|---|
| `@mcp.custom_route` for an API route others call | `@mcp.route`, so it is described (**spec** OAS-5) |
| A liveness probe on `/ready` | `/health`: a backend outage should take the pod out of rotation, not restart it (**docs** HTTP Surface Guide) |
| Editing `generated/openapi.yaml` by hand | Regenerate with `--write` (**docs** HTTP Surface Guide) |
| Building `Tools.md` from `tools/list` | `python -m kubed.mcp.docs` (**spec** DOC-2) |
| A server serving its own OpenAPI document with `server.openapi` left on | Restate `openapi` with the default `False` in a `server` subclass (**spec** CMP-11) |
| `wiki/notes/Tools.md` for hand-written notes | `wiki/notes/Tools.notes.md`; the other shadows the generated page (**code** mcp-kb `AGENTS.md`) |
| Two route handlers with the same function name, in different modules | The function's name is the `operationId`, and one used twice is a `ValueError`. Name each handler for its route (**spec** OAS-2) |
| A slow first-use build left to the first request | Warm it in a component's `start`; the startup probe covers it (**docs** quick-mcp#99) |
| Raising the liveness `failureThreshold` to hide event-loop stalls | Find the stall in a profile and move the work off the request (**docs** quick-mcp#99) |

## Where the truth is

`openapi.md`, `health.md` and `docgen.md` in the spec; the wiki's
[HTTP Surface Guide](https://github.com/kubed-io/quick-mcp/wiki/HTTP-Surface-Guide);
`kubed/mcp/openapi.py`, `health.py`, `generate.py` and `docs.py` at main.
