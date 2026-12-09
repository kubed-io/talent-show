# A first server

Installing kubed-mcp, building a `QuickMCP`, and running it on stdio or HTTP.
Open it when you start a server or change how one starts.

## Install

```bash
pip install kubed-mcp              # the base: plugins, delivery, config, CLI, OpenAPI, health
pip install 'kubed-mcp[store]'     # Store, Bus, Inbox, Redis
pip install 'kubed-mcp[tasks]'     # MCP tasks and Docket; holds [store] too
pip install 'kubed-mcp[telemetry]' # Pyroscope and OpenTelemetry, for images that want them
```

- Python 3.11 to 3.14 (**spec** PKG-7, PKG-8). The base install depends on
  `fastmcp>=4.2.8,<5`, `pyyaml` and `pydantic>=2.12` (**code** pyproject.toml).
- Don't add `fastmcp` to your own dependencies: kubed-mcp owns the pin (**spec**
  PKG-9).
- A name that needs an extra still imports without it; building the object raises an
  `ImportError` naming the extra (**spec** FAC-6, FAC-12, STO-12).
- `kubed` is a PEP 420 namespace package shared by `kubed.mcp`, `kubed.selenium_flow`,
  `kubed.mcp_kb` and `kubed.hotline` (**spec** PKG-4). Your server lives at
  `kubed/<yours>/` and never ships a `kubed/__init__.py` ([packaging.md](packaging.md)).

## The smallest server

```python
import sys

from kubed.mcp import QuickMCP

mcp = QuickMCP("notes", argv=sys.argv[1:])


@mcp.tool
async def hello(name: str) -> str:
    """Greets someone."""
    return f"hello {name}"


if __name__ == "__main__":
    mcp.run()
```

- `QuickMCP(name, ...)` takes FastMCP's options as keywords and passes them through
  (`instructions=`, `version=`, `lifespan=`, ...) (**spec** APP-2).
- `argv=None` reads no flag at all: quick-mcp never reads `sys.argv` itself (**spec**
  APP-3, CFG-8). Pass `argv=` only in a script; a module that pytest, `fastmcp run` or
  `fastmcp inspect` imports builds its server without it, or inside `main()`, because
  that program's arguments aren't the server's (**spec** config.md, "Writing a
  server's config").
- Tests pass `environ={...}` or `config={...}` so a `PORT` on the CI runner never
  reaches them (**spec** CFG-17, config.md).

## The way our servers start: `Cli`

Hotline and selenium-flow start through `kubed.mcp.Cli` (**code** `hotline/main.py`,
`selenium_flow/main.py` at main). It owns the command word, `--help` built from the
config, loading the config, logging's setup, building the server, `run()` and the exit
codes (**spec** CLI-1, CLI-2). mcp-kb keeps a console script of its own, because it
cold-starts its catalogue before the server exists; it still loads with kubed-mcp's
`load_config` and ends in `create_app(kb, loaded=loaded).run()` (**code**
`mcp_kb/main.py`).

```python
# kubed/notes/main.py
from kubed.mcp import Cli, LoadedConfig, QuickMCP

from .config import Settings
from .tools import register


def build(loaded: LoadedConfig) -> QuickMCP:
    mcp = QuickMCP("notes", loaded=loaded, version=package_version(), distribution="kubed-notes")
    register(mcp)
    return mcp


cli = Cli("notes", build=build, sections=[Settings], distribution="kubed-notes")
```

```toml
[project.scripts]
notes = "kubed.notes.main:cli"
```

and `kubed/notes/__main__.py` is `raise SystemExit(cli())`, so the exit code survives
`python -m` (**spec** CLI-2).

- Sections and components go to `Cli`; `build` gets the loaded config and must build
  the server from it with `loaded=`. `QuickMCP(loaded=..., sections=...)` is a
  `TypeError` (**spec** CFG-18, APP-3), and so is a `build` that returns any other
  server: "build(loaded) must return the QuickMCP built from loaded" (**code**
  `kubed/mcp/cli.py`).
- `version=` is the `serverInfo.version` clients see; without it FastMCP reports its
  own ([composition.md](composition.md)). `package_version()` reads your
  distribution's installed version with `importlib.metadata`.
- Commands: `serve` (the default, so `notes --port 9000` serves), `check` (prints the
  boot line) and `schema` (prints the config's JSON Schema). Components add commands
  and a server may replace a built-in one (**spec** CLI-3 to CLI-5).
- Exit codes: 0 clean stop, SIGTERM included; 1 `Refused` or anything unexpected; 2
  a usage or config error, printed as one line with no traceback; 130 Ctrl-C (**spec**
  CLI-7). Raise `kubed.mcp.Refused(message, code=3..255)` to refuse to start.
- A command takes no options of its own: config flags are the only flags (**spec**
  CLI-3, "Not now"). Hotline dispatches `member` and `hook` itself for that reason
  (**code** `hotline/main.py`).

## Transports and `run()`

| Item | Default | Set by |
|---|---|---|
| `transport` | `stdio` | `TRANSPORT`, `--transport`, `transport:` in the file (**spec** CMP-10) |
| `server.host` | `127.0.0.1` | `HOST`, `--host` (**spec** CMP-11) |
| `server.port` | `8000` | `PORT`, `--port` |
| `server.graceful_timeout` | `15` | `GRACEFUL_TIMEOUT`, `--graceful-timeout` |

- Values: `stdio`, `http`, `sse`, `streamable-http`. On stdio the `server` section is
  unused (**spec** CMP-10, APP-17).
- An image that serves HTTP sets `ENV TRANSPORT=http`, so `docker run image check` or a
  Kubernetes `args:` overrides the command and never the transport (**spec** CLI-9).
- `run()` takes no `transport`, `host`, `port`, `log_level` or `show_banner`: each is a
  `TypeError` that names the setting to use instead (**spec** APP-8). Other HTTP
  options, such as `path`, pass through (**spec** APP-10).
- No banner is ever printed, so FastMCP never asks PyPI for a newer release at start
  (**spec** APP-10).
- SIGTERM stops cleanly on both transports: every component's `stop` runs and `run()`
  returns (**spec** APP-7).
- Run `mcp.run()`, never `mcp.server.run()`. FastMCP's own run skips the `logging`
  section's setup, the clean stop on SIGTERM, `server.graceful_timeout` and the ending
  of open `subscriptions/listen` streams (**code** hotline plan
  `2026-12-04-kubed-mcp-0-10.md`, "Why"; **spec** APP-7).

## What happens at start

In this order: serving is marked started, the config's boot line is logged, each
component starts (built-ins first), the server is marked started, then your own
`lifespan` runs. On the way out, components stop in reverse and the container tears
down last (**spec** APP-5). `mcp.auth` can be set until serving starts and is fixed
after (**spec** APP-2).

## Common mistakes

| Mistake | Instead |
|---|---|
| `mcp.run(host="0.0.0.0", port=8080)` | `HOST=0.0.0.0 PORT=8080`, or the `server:` section of the config file (**spec** APP-8) |
| An HTTP container that only sets `PORT` | Also `TRANSPORT=http` (default is stdio) and `HOST=0.0.0.0` (default is loopback) (**spec** CMP-10, CMP-11) |
| `QuickMCP("x", argv=sys.argv[1:])` at module level in a module tests import | Build it in `main()` or in `Cli`'s `build` (**spec** config.md) |
| Setting `mcp.auth` in a lifespan | Too late: set it before `run()` or `http_app()` (**spec** APP-2) |
| Passing `log_level=` to `run()` | `LOG_LEVEL` / `logging.level` ([config.md](config.md)) (**spec** APP-8, LOG-2) |
| A `fastmcp` pin in your pyproject beside `kubed-mcp` | Leave FastMCP to kubed-mcp (**spec** PKG-9) |
| `mcp.server.run(...)` | `mcp.run()`: FastMCP's skips logging, SIGTERM handling and the graceful timeout (**spec** APP-7) |
| A `Cli` `build` that loads the config again, or wraps the server in another `QuickMCP` | Build from the `loaded` it is handed: `QuickMCP(name, loaded=loaded)` (**code** `kubed/mcp/cli.py`) |
| `cli(["--port", "0"])` in a test to get a server | It serves and never returns. Use `create_app(config)` ([testing.md](testing.md)) |
| No `version=` | Clients read FastMCP's version as yours (**code** fastmcp `server/server.py`) |

## Where the truth is

`app.md`, `cli.md` and `package.md` in the spec;
[README](https://github.com/kubed-io/quick-mcp#readme); `kubed/mcp/app.py` and
`kubed/mcp/cli.py` at main.
