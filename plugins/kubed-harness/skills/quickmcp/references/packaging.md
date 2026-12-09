# Packaging a server

A server's `pyproject.toml`: the namespace package, the dependency on kubed-mcp, the
console script, and the `plugin/` folder shipped as package data so the wheel serves
what the checkout serves. Open it when you create a server, or when a plugin works from
the checkout and not from the installed package.

## The namespace

`kubed` is a PEP 420 namespace package: `kubed.mcp`, `kubed.selenium_flow`,
`kubed.mcp_kb` and `kubed.hotline` install side by side (**spec** PKG-4). Your server is
`kubed/<yours>/` and the repository has no `kubed/__init__.py`. A regular `kubed`
package with an `__init__.py` would stop Python's namespace search, and `kubed.mcp`
would no longer import beside it (Python's import system, PEP 420).

## Dependencies

```toml
[project]
name = "kubed-notes"
dependencies = ["kubed-mcp[tasks]>=0.12.0,<0.13"]

[project.optional-dependencies]
telemetry = ["kubed-mcp[telemetry]>=0.12.0,<0.13"]

[project.scripts]
notes = "kubed.notes.main:cli"
```

- Depend on `kubed-mcp` with the extras you use, and never on `fastmcp` (**spec**
  PKG-9). selenium-flow and mcp-kb pin `>=0.12.0,<0.13` (**code** their pyproject.toml
  at main).
- The console script points at a `Cli` object (**spec** CLI-2; [first-server.md](first-server.md)).
- Pass `distribution="kubed-notes"` to `QuickMCP` and `Cli`, so `--version`, `/health`
  and the OpenAPI document read your version and metadata (**spec** CLI-2, OAS-15), and
  `version=` too, for `serverInfo` ([composition.md](composition.md)).
- Declare what you import yourself (`httpx`, `pydantic`, `anyio`) even when kubed-mcp
  brings it: Hotline's packaging test holds its direct imports declared (**code**
  `hotline/tests/test_packaging.py`). FastMCP is the exception, pinned by kubed-mcp.
- Keep the `telemetry` extra's kubed-mcp range equal to the main dependency's, or a
  telemetry install resolves another kubed-mcp (**code** hotline and selenium-flow
  `tests/test_packaging.py`).

## Listing packages

setuptools takes `[tool.setuptools] packages` literally: a subpackage that isn't listed
does not ship (**spec** PKG-5 states it for kubed-mcp's own list; selenium-flow lists
every one). List `kubed.notes` and each subpackage, never `kubed`.

## Shipping `plugin/` in the wheel

selenium-flow keeps `plugin/` at the repository root, where it reads as documentation,
and maps it into the package (**code** `selenium-flow/pyproject.toml` at main):

```toml
[tool.setuptools]
packages = [
  "kubed.notes",
  "kubed.notes.plugin",
]

[tool.setuptools.package-dir]
# plugin/ at the repo root installs as kubed/notes/plugin/
"kubed.notes.plugin" = "plugin"

[tool.setuptools.package-data]
# setuptools expands these with the stdlib glob, whose * and ** skip dot names,
# so .claude-plugin/plugin.json needs its own pattern.
"kubed.notes.plugin" = ["*", "**/*", ".claude-plugin/*"]
```

The code finds the folder next to the module, and falls back to the repository root in
a source checkout (**code** `selenium_flow/mcp/skill.py`):

```python
from pathlib import Path


def plugin_path() -> Path:
    here = Path(__file__).parent
    packaged = here / "plugin"
    if packaged.is_dir():
        return packaged
    return here.parents[1] / "plugin"  # kubed/notes/ -> repo root; count your own depth


mcp.add_plugin(plugin_path())
```

Hotline keeps the plugin inside the package instead, `kubed/hotline/plugin/`, and lists
each folder that holds files as a package with `["*"]` as its data (**code**
`hotline/pyproject.toml` at main). That works, but every new folder (a skill's
`references/`) must be added to the list, or its files don't ship.

## What a missing file looks like

| Left out of the wheel | What happens |
|---|---|
| The whole plugin folder | `add_plugin` raises `PluginError`: `plugin <path> is not served: <path> is not a folder` (**spec** PLUG-3, PLUG-8). selenium-flow turns it into `Refused`, exit 1 (**code** `selenium_flow/main.py`) |
| `.claude-plugin/plugin.json` | No error: the plugin is named after its folder, and `description` and `version` are gone (**spec** PLUG-10) |
| A skill's `references/` | No error: the skill serves without those files, and its links miss |
| A `SKILL.md` | No error: the folder is silently not a skill (**spec** PLUG-19) |

Check the built wheel, not the checkout: build it, install it into a clean virtualenv,
and assert on `plugin.skills`, `plugin.prompts` and `plugin.skipped`, or list the wheel
with `unzip -l`.

## Upgrading kubed-mcp

- Each 0.x minor may break: pin `>=0.12.0,<0.13` and move the pin on purpose. Read the
  release's **BREAKING** lines in quick-mcp's `CHANGELOG.md` first (**code** every caller's
  pyproject; quick-mcp `CHANGELOG.md`).
- A setting kubed-mcp removed fails the boot naming its replacement, so an operator's
  leftover `STORE_URL` or `TASKS_*` stops the pod with exit 2 instead of being ignored
  (**spec** CFG-21, CLI-7). Search deployments for the removed names before rolling out.
- While a release is in candidates, pin one exactly (`==0.13.0rc1`): a range picks up each
  new rc unannounced (**code** hotline plan `2026-12-04-kubed-mcp-0-10.md`). A git build
  such as `0.12.1.dev3+g…` sorts below `0.13` and is outside `>=0.13.0`, so only a direct
  reference (`kubed-mcp @ git+https://…@<sha>`) selects it, and PyPI refuses a
  distribution whose metadata names one: never release on it (**code** hotline
  `tests/test_packaging.py`, `test_kubed_mcp_comes_from_the_index`).
- `.pyroscope.yaml` goes stale with a kubed-mcp, FastMCP or Python bump; regenerate it
  ([telemetry.md](telemetry.md); **code** mcp-kb `AGENTS.md`).
- Hold what you rely on with one test per upstream fact (Hotline's
  `tests/test_upstream_pins.py`): when one fails, read why before changing your code
  ([testing.md](testing.md)).

## The image

```dockerfile
FROM python:3.14 AS builder
RUN python -m venv /opt/venv
ENV PATH=/opt/venv/bin:$PATH
COPY pyproject.toml scripts/requirements.py ./
RUN python scripts/requirements.py runtime --extra telemetry > /tmp/req.txt \
 && pip install --no-cache-dir -r /tmp/req.txt
COPY . .
RUN pip install --no-cache-dir . && pip uninstall --yes pip

FROM python:3.14-slim
COPY --from=builder /opt/venv /opt/venv
ENV PATH=/opt/venv/bin:$PATH TRANSPORT=http HOST=0.0.0.0
USER 65534
```

(Shape from **code** mcp-kb and hotline `Dockerfile`.)

- `TRANSPORT=http` in the environment keeps HTTP on when the command is overridden; the
  default host is loopback (**spec** CLI-9, CMP-11).
- The venv is copied to the same absolute path it was made at: `pyvenv.cfg` and every
  console script's shebang record it (**code** mcp-kb `AGENTS.md`).
- Dependencies install before `COPY . .`. With `.git` in the context for setuptools_scm,
  copying the source first invalidates the dependency layer on every commit (**code**
  mcp-kb `AGENTS.md`).
- The requirements come out of `pyproject.toml` (each caller's `scripts/requirements.py`),
  never a second list to keep in step.
- `USER` is numeric. Kubernetes refuses a non-numeric user under `runAsNonRoot: true`
  ("cannot verify user is non-root") and the pod sits in `CreateContainerConfigError`
  (**code** mcp-kb `AGENTS.md`).
- Only the image installs the `telemetry` extra, so turning a signal on is a config change
  there and a plain install carries no profiler (**code** selenium-flow and mcp-kb
  `pyproject.toml`). Source links need `SERVICE_REPOSITORY` and `SERVICE_GIT_REF` set after
  the last `RUN` of the final stage ([telemetry.md](telemetry.md)).

## Common mistakes

| Mistake | Instead |
|---|---|
| A `kubed/__init__.py` in the server | None: `kubed` is a namespace (**spec** PKG-4) |
| Leaving the plugin folder to package discovery | List it in `packages` and give it package data, as both callers do; it has no `__init__.py` (**code** both callers) |
| `"**/*"` alone as the package data | Add `".claude-plugin/*"` (**code** selenium-flow comment) |
| `mcp.add_plugin("plugin")` | A path from `__file__` |
| Testing the plugin only from the checkout | Test the installed wheel |
| `fastmcp` in your dependencies | kubed-mcp owns the pin (**spec** PKG-9) |
| `kubed-mcp>=0.12` with no upper bound | `>=0.12.0,<0.13`: a minor may break (**code** every caller's pyproject) |
| A release whose dependency is `kubed-mcp @ git+…` | PyPI refuses it. Wait for the release, or pin an rc exactly (**code** hotline `tests/test_packaging.py`) |
| A wheel test in a `uv venv` | `uv venv` installs no pip, and `python -m pip wheel` fails; add pip (**code** hotline plan `2026-12-09-kubed-mcp-0-12.md`) |
| `USER nobody` in the image | `USER 65534`: a pod with `runAsNonRoot` refuses a name (**code** mcp-kb `AGENTS.md`) |
| Copying `/opt/venv` to `/venv` in the runner | Same path, or every script points at an interpreter that isn't there (**code** mcp-kb `AGENTS.md`) |

## Where the truth is

`package.md` in the spec for kubed-mcp's own packaging; selenium-flow's
`pyproject.toml` and `mcp/skill.py`, and Hotline's `pyproject.toml`, at main.
