# Store, bus, inbox, tasks and Redis

State a server keeps, changes it waits for, messages for a named reader, background
work and MCP tasks, on memory while developing and on Redis in production. Open it
before keeping anything between requests or running anything in the background.

All of it needs `kubed-mcp[store]`; tasks need `kubed-mcp[tasks]`, which holds the store
extra (**spec** PKG-23, PKG-9). Without the extra the modules import and building the
object raises an `ImportError` naming it (**spec** FAC-12).

## Pick the tool

| You need | Use |
|---|---|
| A value by key, an expiry, a claim on a new name | `Store` |
| To wake when something changed | `Bus`, or `notify=True` on a store write |
| Messages kept for one named reader until acknowledged | `Inbox` |
| Background work with retries, schedules, cron | `Docket`, through `Inject[Docket]` |
| A tool that runs as an MCP task | `task=True` and `TasksComponent` |
| A Redis client for your own code | `Inject[Redis]` |

## Engine and Redis

```bash
STORE_ENGINE=redis REDIS_HOST=redis.example.com REDIS_PASSWORD=... STORE_PREFIX=notes
```

- `store.engine` is `memory` (default, burner-redis, in-process, lost on exit) or
  `redis`, a name in `stores.mcp.kubed.io` (**spec** STO-3, STO-15, STO-16).
- One `redis` section (`REDIS_HOST`, `REDIS_PORT`, `REDIS_DB`, `REDIS_USERNAME`,
  `REDIS_PASSWORD`, `REDIS_SSL`) serves the store, the bus, the inbox and the tasks.
  There is no URL setting: `RedisSettings.url` is computed from the parts and escapes
  the password. No Sentinel or cluster (**spec** RDS-2 to RDS-4).
- `store.prefix`, else the server's name, is the one base for every key:
  `<prefix>:` for the store, `<prefix>:bus:` for the bus, `<prefix>:inbox:` for the
  inbox, `<prefix>-tasks` for Docket. Your own component appends its own suffix to
  `mcp.store_prefix` (**spec** STO-21).
- With `redis`, the store is built and pinged at start, so a bad credential fails the
  boot with `StoreUnavailable`, which names the host and port and never the password
  (**spec** STO-18, STO-10).
- `Redis` gives `await client()`, `await subscriber()` and `sync_client()`; nothing
  connects until asked (**spec** RDS-5).

## Store

```python
from kubed.mcp.store import Store


@mcp.tool
async def claim(name: str, store: Inject[Store]) -> bool:
    def take(current):
        return Store.KEEP if current else {"owner": "me"}

    record = await store.update(f"name:{name}", take, create=True, ttl=3600)
    return record == {"owner": "me"}
```

- `get`, `get_many`, `put(key, value, *, ttl=None, notify=False)`, `update`, `delete`,
  `touch(key, ttl)`, `keys(prefix)` (**spec** STO-4). Values are JSON values (**spec**
  STO-5).
- `update` is compare-and-set: it calls `fn` again if another writer got in, up to 10
  times, then raises `StoreConflict`. `fn` returns the new value, `Store.KEEP` or
  `Store.DELETE` (**spec** STO-6, STO-7). Since `fn` may run more than once, it only
  computes: slow work and side effects go before or after it (**code** selenium-flow
  `CONTRIBUTING.md`, "Workspaces and state").
- A `StoreConflict` that outlives the retries reaches the caller as a fixed text ("busy,
  try again"). A `StoreUnavailable` names the Redis host and port, so a tool says
  something fixed instead and logs the type (**code** hotline `AGENTS.md`).
- A key that is empty or holds whitespace or a control character is a `ValueError` that
  quotes the key (**code** `kubed/mcp/store.py`). Check an id a client sent before it
  reaches a key, and answer an unkeyable one as not found (**code** hotline `AGENTS.md`).
- Build keys in one module. Hotline lets only its records modules format a key or read a
  ttl, and no module calls `keys()` (**code** hotline `AGENTS.md`).
- Every write states its own expiry: `ttl=None` never expires, and a write doesn't
  keep an earlier ttl. A sliding expiry is a `touch` on each use (**spec** STO-8).
- `keys()` scans; it is for admin views, not a request's hot path (**spec** STO-9).
- No store key may start with `inbox:` (**spec** STO-21).

## Bus

`publish(topic, message)`, `listen(topic)` and `wait(topic, *, timeout)`, at most once,
no replay (**spec** BUS-2, BUS-3). To wait for a change without missing one, use
`bus.wait_for(f"changed:{key}", check, timeout=30)` with `notify=True` on the writes:
it listens first, then checks (**spec** BUS-4, BUS-5). On `memory` it reaches one
process; each open wait on `redis` holds one connection, 100 per process (**spec** BUS-6,
BUS-9). It is not MCP resource notifications (**spec** BUS-7).

## Inbox

`send(box, message, *, max_len=10_000, ttl=None)`, `take(box, *, reader, count, wait)`,
`ack(box, ids)`, `retake(box, *, reader, idle)`, `peek`, `pending`, `size`, `delete`.
Delivery is at least once: a message is given again by `retake` until acknowledged. A
box keeps at most `max_len` messages, oldest dropped first (**spec** QUE-4, QUE-5).
`peek` takes nothing, for listings (**spec** QUE-13).

## Background work and MCP tasks

```python
from kubed.mcp.tasks import TasksComponent

mcp = QuickMCP("notes", components=[TasksComponent(work=[sweep], concurrency=10)])
```

- `TasksComponent` has no section: `concurrency`, `check_interval`, `execution_ttl` and
  `encryption_key` are its arguments. Its backend is the store's engine, so
  `FASTMCP_DOCKET_*` variables are never read (**spec** TSK-3, TSK-13, TSK-14).
- Docket runs on `memory` and `redis` only; another engine makes `register` raise
  (**spec** TSK-14).
- Work that must run on any replica, or on a schedule (`Perpetual`, `Cron`), is
  registered with `work=[...]`. A function added only with `docket.add` at request time
  is known to that process alone (**spec** TSK-9, QUE-3).
- A `work` function takes `Inject[T]`, resolved as `mcp.resolve` does (**spec** TSK-9).
- `Inject[Docket]` resolves only while serving; a component's `start` can't take it
  (**spec** QUE-3).
- A `task=True` tool holds a worker slot while it runs; one that waits on work queued
  behind it on the same Docket can deadlock every slot (**spec** QUE-10).
- `carry=fn` copies request values into the task's header snapshot, so the worker's
  `request_values()` sees them; `before_drain=[fn]` ends waits before the drain (**spec**
  TSK-5, TSK-6).
- A client that doesn't take tasks just waits for the result; quick-mcp adds no cap
  (**spec** TSK-7).
- Long work runs as Docket work, never inside a request handler, so it survives the
  caller hanging up and any replica can cancel it by key (`docket.cancel(key)`) (**spec**
  QUE-10; **code** hotline `AGENTS.md`).
- Nothing runs a cleanup loop. Records expire by ttl, and a background task waits for
  something owed and ends when nothing is (**code** selenium-flow `CONTRIBUTING.md`).

## Common mistakes

| Mistake | Instead |
|---|---|
| Two replicas on the `memory` engine sharing state | Memory is per process; `STORE_ENGINE=redis` (**spec** STO-3) |
| `REDIS_URL=redis://...` | No such setting; the parts, `REDIS_HOST` and friends (**spec** RDS-3, RDS-4) |
| `STORE_URL` or `TASKS_URL` left in a deployment | Fails the load naming the replacement (**spec** CFG-21) |
| Read, modify, `put` for a counter or a claim | `update`, which is atomic (**spec** STO-6) |
| `put(key, v)` on a record that had a ttl, expecting the ttl kept | Every write states its own expiry (**spec** STO-8) |
| `bus.wait(...)` after reading the state | `bus.wait_for(...)`, which listens before it checks (**spec** BUS-4) |
| A cron job scheduled with `docket.add` in a tool | `TasksComponent(work=[...])` (**spec** TSK-9) |
| `task=True` without `TasksComponent` | Fails at start (**spec** TSK-2) |
| An `update` function that sends a message or calls an API | It may run up to 10 times. Compute in it; act on what it returned (**spec** STO-6) |
| A client's id passed straight into a store key | An unkeyable id is a `ValueError` quoting it. Validate first and miss plainly (**code** `kubed/mcp/store.py`) |
| A race test that passes on the memory engine | The memory engine never yields, so writers never interleave ([testing.md](testing.md)) |
| Two replicas assumed while transport sessions, locks or monitors live in process memory | Run one replica, or move each of them to the store first (**code** selenium-flow `CONTRIBUTING.md`) |

## Where the truth is

`store.md`, `bus.md`, `queue.md`, `tasks.md` and `redis.md` in the spec;
`kubed/mcp/store.py`, `bus.py`, `queue.py`, `tasks.py` and `redis.py` at main. Hotline's
`hub/mail.py` and `hub/work.py` use the inbox and `work`.
