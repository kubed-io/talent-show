# Config, components and logging

The one config every server has: sections as pydantic classes, loaded from defaults, a
YAML file, env vars and flags with explicit names; components that bring a section and
start and stop with the server; and the logging setup. Open it to add a setting, a
component, a command, or to change what logs.

## A section

```python
from pydantic import SecretStr

from kubed.mcp import Config, Field, config


@config()  # the root: fields at the top level
class Settings(Config):
    grid_url: str = Field("https://grid.example.com", doc="The grid's address.", env="GRID_URL")
    token: SecretStr | None = Field(None, doc="The grid's token.", env="GRID_TOKEN", arg="--token")


@config("recording")  # fields under recording:
class Recording(Config):
    hosts: list[str] = Field([], env="RECORDING_HOSTS", arg="--recording-hosts")
```

(**spec** config.md, "Writing a server's config".)

- `@config("key")` registers a section; `@config()` the root. Use the parentheses:
  `@config` bare is a `TypeError` (**spec** CFG-2).
- `Field(default, *, doc, env, arg, sensitive)` is pydantic's `Field` with four more
  keywords. The `env` and `arg` names are used exactly as written: nothing is derived
  and no prefix added. A field with no `env` has no env var (**spec** CFG-7).
- Every model a section reaches forbids unknown keys, as `Config` does; a typo in the
  file stops the load naming its path (**spec** CFG-6).
- A secret is a `SecretStr`, `SecretBytes` or `Secret[T]`: shown as `***` in the boot
  line and never in an error (**spec** CFG-7, CFG-13). Read it with
  `.get_secret_value()`.
- Lists, dicts and models from an env var or a flag are JSON. Annotate a field with
  `NoDecode` to split `a,b` yourself in a `mode="before"` validator (**spec** CFG-8).
- A tool takes a section as `Inject[Recording]`; the whole config as `Inject[Config]`
  (**spec** CFG-16).
- A check on one field is a validator on the model that owns it, raising `ValueError` with
  a message that names the item and quotes no value. A check across two sections goes on
  the root section and stays idempotent: kubed-mcp may validate the config twice (**spec**
  CFG-13; **code** hotline `AGENTS.md`).
- Defaults are the library's, never one deployment's: `REDIS_DB` stays 0 and a store prefix
  keeps a shared database safe (**code** selenium-flow `CONTRIBUTING.md`, "Config").

## Reading the environment

The loader reads every item's env var, so the rest of the server reads the loaded config,
never `os.environ`. selenium-flow allows one other reader, `secrets.py`, and a test holds
it (`test_the_environment_is_read_in_one_module_only`) (**code** selenium-flow
`CONTRIBUTING.md`). mcp-kb and Hotline let a config entry name a credential as
`{env: NAME}`, resolved where it is declared so the secret never travels as a plain `str`;
a test sets it with `monkeypatch.setenv` (**code** mcp-kb and hotline `AGENTS.md`).

## Sources

Lowest to highest: the default, the config file, env vars, flags (**spec** CFG-8).
Mappings merge key by key at every depth; a list or scalar replaces what's below. A
blank value is unset, so `PORT=` doesn't clear a port (**spec** CFG-10). The file is
one YAML file named by `--config-file` or `CONFIG_FILE` (**spec** CFG-9); a top-level
`$schema` key is the only key it ignores (**spec** CFG-6, OAS-13).

At start the server logs one boot line naming every item set by something other than
its default, and where from: `config: token=*** (env GRID_TOKEN), server.port=9000 (arg
--port)` (**spec** CFG-12). URL credentials in any string are masked (**spec** CFG-19).
`mcp.config_sources` maps each item to its `Source` (**spec** CFG-12).

The config loads once and doesn't change while the server runs; there is no reload
(**spec** CFG-11).

## The built-in sections

| Key | Class | Env vars |
|---|---|---|
| `transport` (an item, not a section) | | `TRANSPORT` |
| `server` | `ServerSettings` | `HOST`, `PORT`, `GRACEFUL_TIMEOUT`, `OPENAPI` |
| `telemetry` | `TelemetrySettings` | `TELEMETRY_*` ([telemetry.md](telemetry.md)) |
| `delivery` | `DeliverySettings` | `DELIVERY_*` ([delivery.md](delivery.md)) |
| `logging` | `LoggingSettings` | `LOG_LEVEL`, `LOG_FORMAT`, `LOG_LEVELS`, `LOG_CLIENT_LEVEL` |
| `redis` | `RedisSettings` | `REDIS_*` ([state.md](state.md)) |
| `store` | `StoreSettings` | `STORE_ENGINE`, `STORE_PREFIX` |

(**spec** CMP-9 to CMP-11, LOG-2.) Their keys and env names are taken: your own `PORT`
clashes with `server.port` (**spec** CMP-4). To change a default, subclass the section
under its key and restate each changed field's `env` and `arg`, or the compose step
refuses it (**spec** CFG-3, CMP-11):

```python
@config("server")
class Server(ServerSettings):
    host: str = Field("0.0.0.0", env="HOST", arg="--host")
```

A server that already holds its run settings hands a built-in its section in code
with `hooks={"server": fn}`; the hooked section's env vars and file keys are then not
read (**spec** CMP-6).

There is no `openapi`, `health` or `tasks` section: those are `server.openapi` and the
arguments of `HealthComponent` and `TasksComponent` (**spec** CMP-9). Old env vars such
as `STORE_URL` and `TASKS_*` fail the load, naming what replaced them (**spec** CFG-21).

## Components

```python
from kubed.mcp import Component


class BackendComponent(Component):
    section = Backend  # a class with its own @config("backend")

    def register(self, mcp, section):
        mcp.singleton(httpx.AsyncClient, lambda: httpx.AsyncClient(base_url=section.url))

    async def start(self, section): ...
    async def stop(self): ...
```

(**spec** components.md, "Writing a component".)

- Every member is optional: `section`, `register(mcp, section)`, `start`, `stop`,
  `health`, `ready`, `commands` (**spec** CMP-2, CMP-8, HLT-2).
- `register` runs once, at the end of `QuickMCP(...)`; `start` at each lifespan entry,
  built-ins first, then yours in order; stops run in reverse, and one that raises is
  logged and doesn't stop the others (**spec** CMP-3).
- `start` may run again before an earlier entry's `stop`, so keep no single-slot state
  (**spec** CMP-3).
- Pass them as `components=[BackendComponent()]` to `QuickMCP`, `load_config` or `Cli`
  (**spec** CMP-2). An instance, never the class.

## Commands

A component's `commands` maps a name to `Command(fn, stage, help)`, the stage being
`compose`, `load` or `build`; `Cli(commands=...)` adds the server's own, and a later one
replaces an earlier one of the same name (**spec** CLI-5).

## Logging

- One stderr handler and one format, set once per process before the server is built.
  `fastmcp`, `mcp` and uvicorn's loggers propagate to root. Logs never go to stdout,
  which stdio uses (**spec** LOG-3).
- `LOG_LEVEL=DEBUG` opens the server's detail and its traffic loggers
  (`uvicorn.access`, `httpx`); otherwise those stay at WARNING or above (**spec** LOG-4).
- `LOG_LEVELS='{"kubed.notes.db": "DEBUG"}'` sets loggers by name (**spec** LOG-2).
- A logger that would write secrets at DEBUG is held: `mcp.logs.hold("httpx2",
  "WARNING")`. Holds cover children and beat `levels` (**spec** LOG-5, LOG-6; **code**
  `hotline/components.py`).

## Common mistakes

| Mistake | Instead |
|---|---|
| `env="PORT"` on a field of your own | A `ValueError` naming both items: read `server.port`, or hook the built-in (**spec** CMP-4) |
| Subclassing `ServerSettings` with `host: str = "0.0.0.0"` | Refused at compose: restate `Field("0.0.0.0", env="HOST", arg="--host")` (**spec** CFG-3) |
| Expecting `NOTES_TOKEN` to be read because the field is `token` | Nothing is derived: declare `env="NOTES_TOKEN"` (**spec** CFG-7) |
| A dataclass or a model without `extra="forbid"` inside a section | Refused at registration; subclass `Config` (**spec** CFG-6) |
| `RECORDING_HOSTS=a,b` for a `list[str]` | JSON: `'["a","b"]'`, or `NoDecode` and a validator (**spec** CFG-8) |
| A validator whose error message quotes the value | quick-mcp keeps your message as written, so it would leak; name the item, not the value (**spec** CFG-13) |
| A `logging.basicConfig()` in the server | quick-mcp sets logging up; configure through `logging` and `mcp.logs` (**spec** LOG-3, LOG-6) |
| Passing `components=[BackendComponent]` | An instance: `BackendComponent()` (**spec** CMP-2) |
| `os.getenv("NOTES_TOKEN")` in a tool or a factory | A field with `env="NOTES_TOKEN"`, so `--help`, the schema, the boot line and tests all see it (**code** selenium-flow `CONTRIBUTING.md`) |
| A root validator that appends to a list or counts calls | It may run twice; make it idempotent (**code** hotline `AGENTS.md`) |
| A default copied from your own cluster (a host, a db number) | The library's default; a deployment sets its own (**code** selenium-flow `CONTRIBUTING.md`) |
| A `DEBUG` default on `httpx` while an agent's URL carries a token in its query | `mcp.logs.hold("httpx", "WARNING")`: its request line quotes the whole URL (**code** hotline `components.py`) |

## Where the truth is

`config.md`, `components.md`, `cli.md` and `logging.md` in the spec; a server's own
`<command> schema` and `<command> --help` list every item with its env var and flag
(**spec** CLI-4, CLI-6).
