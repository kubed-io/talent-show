# Resource libraries

A server's own resources under a scheme it owns, such as `notes://`: collections that
list, items that read, specials with their own meaning, all answered per request.
kubed-mcp lists them, renders their folders, writes the gateway prefix and documents
them. Open it before serving more than a couple of `mcp.resource` templates.

## A library

```python
from kubed.mcp.resources import Caller, Entry, Library, NotFound, collection, item, special


class Notes(Library):
    """Notes, by shelf."""

    scheme = "notes"

    def __init__(self, shelf: Shelf) -> None:
        self.shelf = shelf

    @collection("shelves", description="Every shelf")
    def shelves(self, caller: Caller) -> list[Entry]:
        return [Entry(f"shelves/{s}", description=f"The {s} shelf") for s in self.shelf.names()]

    @item("entries/{entry_id}", mime_type="text/markdown")
    def entry(self, caller: Caller, entry_id: str) -> str | None:
        return self.shelf.get(entry_id)  # None is a miss

    @special("queue/_next", listed=False)
    def next(self, caller: Caller) -> str:
        note = self.shelf.take()
        if note is None:
            raise NotFound("the queue is empty")
        return note


mcp.add_library(Notes(shelf))
```

(Shape from **code** `tests/library_server.py` and `kubed/mcp/resources.py` at main.)

- `collection(path)` is a folder whose hook lists `Entry` rows; `item(template)` reads
  one; `special(path)` is a `_`-named entry, and `listed=False` keeps one with an effect
  out of every listing (**spec** RES-2, RES-10).
- A hook is `(self, caller, <each path variable by name>)`, sync or async. `Caller`
  holds the resolved delivery, the raw query and headers, the `clientInfo` and the
  gateway prefix, so a library filters by its own rules (**spec** RES-2, RES-3).
- `{name}` is one segment, `{+name}` the rest of the path. The template with more
  literal characters wins; a node with no variable beats any template (**spec** RES-2).
- `None` or `NotFound()` is a miss; `NotFound("reason")` carries the reason to the
  caller. Any other exception answers `Internal server error`, never its text (**spec**
  RES-3, RES-24), but in 0.12 it is logged with its traceback and nothing masked: an HTTP
  error with `user:pass@` in its URL reached an ERROR line in selenium-flow. Catch what can
  carry a credential in the hook and raise a clean error (**docs**
  <https://github.com/kubed-io/quick-mcp/issues/202>).
- A row the caller may not see, and an address it may not read, is a plain `NotFound()`,
  the same miss as an absent one, so knowing a name confirms nothing (**code** hotline and
  mcp-kb `AGENTS.md`).
- A hook may return a `ResourceContent` or `ResourceResult` to set its own media type
  and `_meta` (**spec** RES-23). `Entry(meta={...})` keys use a reverse-domain prefix of
  your own, never `io.kubed/` (**spec** RES-22).

## Adding one

- `mcp.add_library(instance)` adds it in code and returns it; a class is a `TypeError`
  (**spec** RES-4). The instance resolves as `await mcp.resolve(Notes)` (**code**
  `QuickMCP.add_library` docstring).
- Installed libraries come from the entry-point group `resources.<project>.kubed.io`,
  `<project>` the server's name lowercased (`resources.notes.kubed.io` for `Notes`), the
  entry's name its scheme. The container builds the class on its first read (**spec**
  RES-4).
- A scheme is lowercase RFC 3986 without `+`. `skill`, `prompt`, `agent`, `rule` and
  `ui` are never a library's (**spec** RES-2, RES-5). Once added, `mcp.resource` refuses
  the scheme (**spec** RES-5).
- A library brings the two resource tools, `list_resources` and `read_resource`, as a
  plugin does (**spec** RES-7, DLV-6).

## What clients see

- `resources/list` has each collection (as `inode/directory`), each listed special and
  each fixed item; templates go to `resources/templates/list`. No hook runs for a
  listing, and `X-MCP-Listed`, `X-MCP-Via` and `X-MCP-Max` don't apply to a library
  (**spec** RES-9).
- Every collection has `_index.md` and `_index.json` beside it, rendered from the hook
  for the request (**spec** RES-8).
- A library address takes no query, except `?wait=` on a waiting item (**spec** RES-25).
- Completion of template values comes from the nearest collection's rows (**spec**
  RES-12).
- Folder rows (`_index.md`, `_index.json`, `resources/directory/read`) and completions are
  answered from the collection hooks and never pass through `on_read_resource` middleware.
  A server that scopes or scrubs reads in a middleware must do the same inside its hooks,
  or those paths skip it (**docs** <https://github.com/kubed-io/quick-mcp/issues/202>;
  **code** hotline `AGENTS.md`).
- A collection's bare address (`notes://shelves`) is a miss that names its `_index.md`, so
  text that sends a model to a folder names `notes://shelves/_index.md` (**spec** RES-9).

## Waiting reads

`item(path, waits="method")` lets a read wait for a change: the method returns None
when the value isn't about to change, or an awaitable that ends when it does. A client
reads `notes://entries/abc?wait=30s`; the wait is cut to the class's `wait_cap`, 30 s
by default, and the read answers with the value as it then is (**spec** RES-16 to
RES-19). A stopping server answers every wait at once (**spec** RES-21).

## Links in tool results

`resource_link(uri, name=..., description=...)` returns a `ResourceLink` and a text line,
both with the request's gateway prefix applied (**spec** RES-11). kubed-mcp also
prefixes library addresses in a tool's text and description (**spec** RES-14).

## Common mistakes

| Mistake | Instead |
|---|---|
| `mcp.add_library(Notes)` | Pass an instance; a class is the entry point's (**spec** RES-4) |
| A special named `queue/next` | A special's last segment starts with `_` (**spec** RES-2) |
| A listed special that consumes a message | `listed=False`; a listing reads without taking (**spec** RES-10, QUE-13) |
| Raising `ValueError("no such note")` from a hook | `NotFound("no such note")`; anything else answers `Internal server error` (**spec** RES-24) |
| Declaring `_index.md` as a node | Reserved in every folder (**spec** RES-2) |
| Adding a library under `skill` or `ui` | Refused (**spec** RES-5) |
| Writing the gateway prefix into hook text yourself | kubed-mcp writes it; a pre-prefixed address isn't prefixed again (**spec** RES-13, GW-13) |
| Scoping reads in an `on_read_resource` middleware only | Folder rows and completions skip it; scope in the hooks too (**docs** quick-mcp#202) |
| Letting a client library's exception out of a hook | It is logged unmasked with its traceback; catch it, log its type, raise a clean error (**docs** quick-mcp#202) |
| Instructions that say "read `notes://shelves`" | A folder's own address is a miss; name `notes://shelves/_index.md` (**spec** RES-9) |
| `NotFound("you may not read this note")` | That confirms the note exists. Out of scope is the same plain miss as absent (**code** mcp-kb `AGENTS.md`) |

## Where the truth is

`resources.md` in the spec; `kubed/mcp/resources.py` at main. selenium-flow's
`mcp/libraries.py` (`flow://`, `secret://`, `workspace://`, `session://`) and Hotline's
`mcp/library.py` are working libraries.
