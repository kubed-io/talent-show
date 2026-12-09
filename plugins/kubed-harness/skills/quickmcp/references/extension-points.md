# Extension points: entry-point groups

An interface that another installed distribution implements. The distribution names
its class in an entry-point group of its `pyproject.toml`; the server picks one by name,
by URL scheme or by a config entry's `kind`, and the container builds it. Open it when
you add a pluggable interface, or an implementation of one of kubed-mcp's.

## Declaring a group

```python
# kubed/reports/exporters.py
from typing import ClassVar

from kubed.mcp.entrypoints import Group


class Exporter:
    kind: ClassVar[str]

    async def export(self, report: dict) -> bytes: ...


EXPORTERS = Group(
    "exporters.reports.kubed.io",
    base=Exporter,
    name_attr="kind",
    required=True,
    distribution="kubed-reports",
)
```

- `Group(name, *, base=None, name_attr=None, scheme_attr=None, lifetime="singleton",
  required=False, distribution=None)`. The name is `<what>.<project>.kubed.io`, as in
  `backends.hotline.kubed.io` or `stores.mcp.kubed.io` (**spec** ENT-2).
- `base` is the class each implementation subclasses; `name_attr` names a class
  attribute that must equal the entry's name; `scheme_attr` lists URL schemes a name
  can't spell, such as `git+https` (**spec** ENT-2).
- `required=True` makes an empty group an error that says what to install (**spec**
  ENT-2).
- Constructing a `Group` reads and imports nothing (**spec** ENT-2).
- A group is an interface whose implementations live in other packages. Never change its
  contract without versioning it (**code** quick-mcp `AGENTS.md`).

## Implementing it

```toml
# the implementing distribution's pyproject.toml
[project.entry-points."exporters.reports.kubed.io"]
pdf = "kubed.reports_pdf:PdfExporter"
```

```python
class PdfExporter(Exporter):
    kind = "pdf"

    def __init__(self, client: httpx.AsyncClient) -> None:  # built by the container
        self.client = client
```

- An implementation's `__init__` takes what it needs by annotation, and the container
  builds it with the group's lifetime (**spec** ENT-1).
- Entry points exist only once the distribution is installed: in a checkout that is
  `pip install -e .`, and again after you add or rename an entry (**spec** ENT-2).
- Errors name the group, the name and the distribution, and list what is installed:
  an unknown name is a `LookupError`, a failed import an `ImportError`, a wrong base or
  `kind` a `TypeError`, two distributions on one name a `TypeError` naming both. Nothing
  is skipped with a warning (**spec** ENT-5).

## Using it in a server

```python
from kubed.mcp import Inject
from kubed.mcp.entrypoints import Implementations

mcp.add_group(EXPORTERS)


@mcp.tool
async def export(kind: str, exporters: Inject[Implementations[Exporter]]) -> str:
    exporter = await exporters.load(kind)
    ...
```

- `mcp.add_group(group)` registers `Implementations[Base]` with the group's lifetime. It
  needs a `base` (`TypeError` without), must come before serving starts (`RuntimeError`
  after), and one base takes one group (`ValueError`) (**spec** ENT-9).
- `await implementations.load(name)` returns the implementation built by the container;
  `load_url(url)` picks by scheme; `.names` lists them (**spec** ENT-10).
- Outside a call, as in a component, `await mcp.resolve(Implementations[Backend])`
  (**code** `hotline/components.py`).
- Without the container: `group.names`, `group.get(name)`, `group.discover()`,
  `group.for_url(url)` (**spec** ENT-3, ENT-4).
- For a config whose entries each pick their kind, `group.union("config",
  discriminator="kind")` is a pydantic union of each implementation's model; each model
  narrows `kind` to `Literal["<its name>"]` (**spec** ENT-6). It imports every
  implementation, and is fixed when taken.

## Tests

- `with GROUP.add("fake", FakeExporter):` adds an implementation for the test and removes
  it on exit; `replace=True` shadows an installed one (**spec** ENT-7). An addition
  after `union` was taken doesn't change what the config validates.
- To replace one installed implementation, override its class:
  `mcp.override(PdfExporter, fake)` (**spec** ENT-8).

## kubed-mcp's own groups

| Group | Picks | Built in | Notes |
|---|---|---|---|
| `stores.mcp.kubed.io` | the store engine, by `store.engine` | `memory`, `redis` | The `Store`, `Bus` and `Inbox` take their engine from it (**spec** ENT-13, STO-16). Docket runs on `memory` and `redis` only (**spec** TSK-14) |
| `loaders.mcp.kubed.io` | a plugin loader, by address scheme | `file` | No base (`PluginLoader` is a protocol); built with no event loop, so it takes values and singletons already built, never `Store` (**spec** ENT-11, PLUG-9) |
| `resources.<project>.kubed.io` | a resource library, by scheme | none | One group per server, `base=Library` (**spec** RES-4) |

Installing a distribution never adds a component, a tool or a route to a server (an
installed library adds its resources); telemetry exporters are OpenTelemetry's own
groups (**spec** ENT-12).

## Common mistakes

| Mistake | Instead |
|---|---|
| Adding the entry to `pyproject.toml` and testing from the checkout without reinstalling | `pip install -e .`: entry points are installed metadata, and a bare `PYTHONPATH` has none (**spec** ENT-2; **code** hotline `AGENTS.md`) |
| A test that edits installed entry points to add a fake | `with GROUP.add("fake", Fake):`. `discover()` isn't cached, so the fake is seen only inside the block (**spec** ENT-7; **code** hotline `AGENTS.md`) |
| Changing a base class's method signature in place | Implementations in other distributions break on install. Version the group (**code** quick-mcp `AGENTS.md`) |
| `exporters: Implementations[Exporter]` without `Inject` | `Inject[Implementations[Exporter]]`: nothing injects by type alone (**spec** DI-16) |
| `mcp.add_group(...)` inside a component's `start` | Too late; in `register` or before `run()` (**spec** ENT-9) |
| A group with no `base` passed to `add_group` | `TypeError`; give it a base (**spec** ENT-9) |
| `kind = "PDF"` on a class registered as `pdf` | `name_attr` must equal the entry's name (**spec** ENT-5) |
| A loader that takes `Inject[Store]` | Refused: loaders build with no event loop (**spec** ENT-11) |
| A group named `reports.exporters` | `<what>.<project>.kubed.io` (**spec** ENT-2) |

## Where the truth is

`entrypoints.md` in the spec; `kubed/mcp/entrypoints.py` at main. Hotline's
`backends/discovery.py` declares `backends.hotline.kubed.io` and its `components.py`
adds it.
