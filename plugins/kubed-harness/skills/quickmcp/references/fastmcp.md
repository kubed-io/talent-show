# FastMCP through quick-mcp

Tools, resources, prompts, `Context`, errors and middleware as a kubed server writes
them, and what quick-mcp adds, refuses or replaces. Open it before writing a tool or
a middleware, or when a FastMCP example doesn't behave in a `QuickMCP`.

## Imports

A server imports FastMCP's names from `kubed.mcp`, and nothing from `fastmcp` (**spec**
FAC-2). Each re-export is the same object, so `isinstance` and pydantic keep working
(**spec** FAC-3).

| Module | What you reach for |
|---|---|
| `kubed.mcp` | `QuickMCP`, `Inject`, `Depends`, `Context`, `ToolResult`, `Image`, `TextContent`, `Middleware`, `ToolError`, `NotFoundError`, `ResourceError`, `PromptError`, `ValidationError`, `Resource`, `ResourceResult`, `ResourceContent`, `Prompt`, `PromptArgument` |
| `kubed.mcp.protocol` | `ToolAnnotations`, `TaskConfig`, `TasksExtension`, `ServerExtension`, `Provider`, `MCPError` and the JSON-RPC codes, and `types`, the MCP SDK's types module whole (**spec** FAC-4) |
| `kubed.mcp.auth` | `TokenVerifier`, `JWTVerifier`, `MultiAuth`, `AccessToken`, `get_access_token` |
| `kubed.mcp.request` | `request_values()`, `get_context`, `get_http_request` |

No name FastMCP deprecates is re-exported (**spec** FAC-5). FastMCP's
`CurrentContext()` is not in the facade; our servers take `ctx: Context` as a
parameter (**code** `hotline/mcp/tools.py` at main), which FastMCP still injects and
leaves out of the schema (**docs** <https://gofastmcp.com/servers/context>).

## Tools

```python
from kubed.mcp import Context, Inject, QuickMCP, ToolError
from kubed.mcp.protocol import ToolAnnotations


@mcp.tool(annotations=ToolAnnotations(readOnlyHint=True))
async def find(query: str, ctx: Context, index: Inject[Index]) -> list[str]:
    """Finds notes whose title holds the query."""
    if not query.strip():
        raise ToolError("query is empty: pass a word from the title")
    await ctx.info(f"searching {query}")
    return await index.search(query)
```

- `mcp.tool` has FastMCP's signature and passes through, except that it refuses the
  names `list_resources` and `read_resource` once the server has a plugin or a
  library (**spec** APP-4, DLV-7).
- `Inject[T]` and `ctx: Context` are left out of the input schema (**spec** DI-14;
  **docs** <https://gofastmcp.com/servers/context>). See [container.md](container.md).
- `ToolError` (and FastMCP's `ValidationError`) reaching `tools/call` becomes a result
  with `isError: true`. With `mask_error_details=True` (a FastMCP option `QuickMCP`
  passes through) every other exception is masked, while a `ToolError`'s message is
  sent as written, so write it for the caller and keep secrets out of it (**docs**
  <https://gofastmcp.com/servers/tools>).
- A tool that runs long reports progress with `kubed.mcp.tasks.heartbeat(ctx,
  message=...)`, every 15 s by default, which resets a client's idle timeout when the
  call carries a progress token (**spec** TSK-10, TSK-11).
- `task=True` needs `TasksComponent`; without it the server fails at start
  (**spec** TSK-2, [state.md](state.md)).
- `await mcp.get_tool(name)` is the tool as registered. `list_tools` is shaped per
  caller, so never build docs or specs from it (**spec** APP-14).

## Declaring a tool as our servers do

- The signature is the tool's JSON schema. Annotate every parameter
  (`str | None = None`, never `str = None`), use `Literal[...]` for a closed set, and never
  a bare `dict` or `**kwargs`. Write each declaration out: a decorator that forwards
  arguments erases the signature (**code** selenium-flow `CONTRIBUTING.md`, "Tool
  declarations").
- The docstring is the description a model reads when it picks a tool, and the generated
  wiki page's text. Write it for that reader. `@mcp.tool` returns the plain function, so a
  description computed at import goes in `description=` (**code** selenium-flow
  `CONTRIBUTING.md`).
- Declare honest `ToolAnnotations`. A tool with none reads as destructive to a client;
  `destructiveHint` is true wherever the effect can't be taken back (**code** selenium-flow
  `CONTRIBUTING.md`; **docs** <https://gofastmcp.com/servers/tools>).
- A typed parameter is validated by the schema. A value that skips it (a key inside a
  `dict` or `Any` argument, a route's form field, a query string) arrives as whatever the
  sender wrote, often a string: coerce it at the boundary, since `bool("false")` is `True`
  and `int("")` raises (**code** selenium-flow `core/coerce.py`).
- Never change an argument's shape in one release. Clients cache tool schemas and ignore
  `notifications/tools/list_changed`, so a session open across a rollout keeps sending the
  old shape. Accept both for a release, or give the new shape a new name; adding an optional
  argument is safe (**code** selenium-flow `CONTRIBUTING.md`, "Changing an argument").
- Never swallow an exception to return an empty result: the caller is usually a model, and
  an empty answer reads as a real one (**code** selenium-flow `CONTRIBUTING.md`, "Failures").
- A refusal's text is fixed and names no value it was given, no host and no secret. Log the
  failure by `type(exc).__name__`; a `StoreUnavailable` names a host and port, so Hotline
  answers a fixed "try again" instead (**code** hotline `AGENTS.md`).

## Resources and prompts

- `mcp.resource` is FastMCP's, except that it refuses `prompt://`, `agent://` and
  `rule://` once the server has a plugin, and any scheme a library serves (**spec**
  APP-4, PLUG-72, RES-5). A server with a resource of its own under those schemes
  can't add its first plugin (**spec** PLUG-72).
- A scheme of your own with folders, listings or per-caller answers is a resource
  library, not a pile of `mcp.resource` templates ([resource-libraries.md](resource-libraries.md)).
- `mcp.prompt` is FastMCP's own (**spec** APP-4). A prompt you add under a plugin
  prompt's name is the one served, since local components come first (**spec**
  PLUG-41).
- Skills come from a plugin folder with `mcp.add_plugin`, never from FastMCP's skill
  providers, which stay behind kubed-mcp's (**spec** FAC-7, SKL-1; [plugins.md](plugins.md)).
- The server's own resources and prompts are not rewritten behind a gateway prefix:
  text that names its own addresses prefixes them with `kubed.mcp.gateway.prefixed`
  (**spec** GW-10, GW-11).

## Context and logging

- `ctx.info()`, `ctx.log()` and friends send to the client, filtered by its
  `logging/setLevel`. A `logging.getLogger(__name__)` record never reaches a client
  (**spec** LOG-1, LOG-7).
- quick-mcp holds `fastmcp.server.context.to_client`, which copies every `ctx.log`
  message into the server's log, at INFO or above, and the logger that logs a tool's
  arguments too (**spec** LOG-5).
- Request headers and query: `request_values()` returns `(query, headers)`, two dicts
  of lists, header names lowercased, None off HTTP. A task's worker gets the headers
  FastMCP snapshotted (**spec** FAC-8, FAC-9).
- Which client is calling: `kubed.mcp.client.current()`. It is a hint, never an
  identity: never grant access on it (**spec** CLT-12, CLT-14).
- `ctx.session_id` names a connection, and on the default 2026-07-28 era each request is
  its own connection with a new id; `ctx.get_state` lives as long. Key per-caller state on
  a name the client sends with every request ([composition.md](composition.md); **docs**
  <https://gofastmcp.com/servers/sessions>).

## Middleware

- `mcp.add_middleware` is FastMCP's own (**spec** APP-4). FastMCP runs middleware in
  the order added: the first runs first on the way in and last on the way out (**docs**
  <https://gofastmcp.com/servers/middleware>).
- quick-mcp puts its own call-slot middleware ahead of yours, so every middleware and
  handler shares one call's transients (**spec** APP-6). With `otel` on, the call
  metrics sit ahead of that (**spec** TEL-16).
- A middleware reaches the container with `await lookup(T)()` (**spec** DI-15).
- Library completions are answered in kubed-mcp's middleware with the first library:
  middleware added after the first library doesn't see them (**spec** RES-12, RES-15).

## HTTP beside MCP

`mcp.custom_route` is FastMCP's and is served but not described in the OpenAPI
document; the start warns of each such route. `mcp.route` serves a described route
([http-surface.md](http-surface.md); **spec** OAS-1, OAS-5).

## What quick-mcp replaces

| FastMCP does | In a `QuickMCP` |
|---|---|
| `run(transport=, host=, port=, log_level=)` | The config: `TRANSPORT`, `HOST`, `PORT`, `LOG_LEVEL` (**spec** APP-8) |
| Its own Rich log handler | One stderr handler and format from the `logging` section (**spec** LOG-3) |
| Skills providers | `add_plugin` and the delivery modes (**spec** PLUG-20, DLV-9) |
| A banner and a PyPI version check at start | Never (**spec** APP-10) |
| Subclassing `FastMCP` | `QuickMCP` wraps it; `mcp.server` is the FastMCP instance (**spec** APP-2) |

## Common mistakes

| Mistake | Instead |
|---|---|
| `raise ValueError("bad id")` for a caller's mistake | `raise ToolError("...")`: it reaches the caller under `mask_error_details` (**docs** tools page) |
| `ctx` or a client object as a plain parameter of a registered type | `ctx: Context`; `client: Inject[Client]` (**spec** DI-16) |
| Logging a tool's input at INFO to "show the client" | `ctx.info(...)`; server logs never reach a client (**spec** LOG-7) |
| `@mcp.resource("prompt://...")` in a server with a plugin | Refused: those schemes are the plugins' (**spec** PLUG-72) |
| A tool named `read_resource` added through `mcp.server.tool` or a provider to dodge the refusal | Nothing checks it, and the plugin layer serves its own of that name (**spec** DLV-6, DLV-7). Name yours something else |
| Reading headers from `ctx.request_context` by hand | `request_values()` (**spec** FAC-8) |
| `ctx.session_id` as the key of a caller's state | A new id per request on the default era. Use a header or query the client controls (**code** fastmcp `server/context.py`) |
| Renaming or retyping a tool argument in one release | Clients keep the cached schema; accept both shapes for a release (**code** selenium-flow `CONTRIBUTING.md`) |
| `except Exception: return []` in a tool | Raise `ToolError` with what went wrong; an empty list reads as an answer (**code** selenium-flow `CONTRIBUTING.md`) |
| `raise ToolError(f"cannot reach {url}")` | A fixed text, the URL and its credentials left out; log the type (**code** hotline `AGENTS.md`) |

## Where the truth is

`facade.md` and `app.md` in the spec; `kubed/mcp/__init__.py` and
`kubed/mcp/protocol.py` at main; FastMCP's docs at
<https://gofastmcp.com/servers/tools>, `/servers/context` and `/servers/middleware`.
