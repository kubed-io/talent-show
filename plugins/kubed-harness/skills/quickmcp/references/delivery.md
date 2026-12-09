# Delivery, the gateway prefix and the client

What a client is listed, which tools stand in for resources, what the instructions say,
and how addresses carry a gateway's prefix. Open it when a client can't find a skill,
asks for tools instead of resources, sits behind agentgateway, or when you write the
server's instructions.

## The rule underneath

Material is always served: every skill, prompt, agent and rule reads by its exact
address in every mode. The inputs below choose only what is listed, which tools stand
in, and where the instructions point. Hiding is unlisting, never unserving (**spec**
delivery.md intro, DLV-10).

## The inputs

| Header | Query | Values | Default |
|---|---|---|---|
| `X-MCP-Resources` | `resources` | `on`, `off` | `on` |
| `X-MCP-Listed` | `listed` | comma set of `skills`, `prompts`, `agents`, `rules`; `none` | the `X-MCP-Via` preset |
| `X-MCP-Via` | `via` | `mcp`, `extension`, `local` | `mcp` |
| `X-MCP-Max` | `max` | a whole number, or `all` | `100`, counting skills only |

(**spec** DLV-2, DLV-17, DLV-18.) Each input resolves once per request from the first
source that has a value it takes: the server's own header, the shared `X-MCP-*` header,
the query, the server's per-client default, the config's `delivery` section, kubed-mcp's
table of known clients, then the default above (**spec** DLV-3). An invalid value is
logged once and the next source answers (**spec** DLV-5).

`QuickMCP(..., header_prefix="Kb")` adds the server's own spelling (`Kb-Via`,
`Kb-Listed`, ...), which wins over `X-MCP-*`; every server still answers to `X-MCP-*`
(**spec** DLV-16). mcp-kb uses `Kb`, selenium-flow `Sf` (**code** their `app.py` /
`server.py`).

## Modes

| Via | skill rows in `resources/list` | `prompts/list` | `skills/list` | `agents/list` |
|---|---|---|---|---|
| `mcp` | yes | plugins' and own | none | plugins' |
| `extension` | no, unless `X-MCP-Listed` names `skills` | plugins' and own | plugins' and own | plugins' |
| `local` | no, unless `X-MCP-Listed` names `skills` | own only | own only | none of the plugins' |

`rules/list` lists the plugins' rules in every mode (**spec** DLV-9, DLV-19).

- `mcp`, the default, reaches the most clients today, `claude -p`, the SDK and
  subagents included (**spec** DLV-15 "Known limits").
- `extension` suits interactive Claude Code, which calls `skills/list`. `claude -p` and
  the SDK never call it, so under `extension` they list no skills (**spec** DLV-15).
- `local` is for a client that has the plugins installed, so nothing arrives twice
  (**spec** DLV-9).
- No client declaration picks the mode: Claude Code sends the same `clientInfo`
  everywhere, so a client that wants another mode sends `X-MCP-Via` (**spec** DLV-9,
  DLV-15).

## Resources off: the two tools

A server with a plugin or a library serves `list_resources()` and `read_resource(uri)`
over every resource it has. With `X-MCP-Resources: off` they are in `tools/list`; with
`on` they are left out and still callable (**spec** DLV-6). They are for clients that
read no resources: a background subagent, VS Code, n8n. VS Code gets `off` with no
header, from the known-clients table (**spec** DLV-15). A binary file is answered with
its size and a pointer set by `mcp.binary_pointer(fn)` (**spec** DLV-6).

## The cap

`X-MCP-Max` caps how many skills the mode's listing shows. The server's own skills are
never cut; the plugins' fill the rest in the order the plugins were added, so add the
plugin whose skills must survive first. Past the cap every skill still reads (**spec**
DLV-17).

## Instructions

```python
@mcp.instructions
def instructions(delivery) -> str:
    if delivery.via == "extension":
        return "Skills are in skills/list. Start with notes:guide."
    return "Read skill://notes/_index.md first, then the skill it names."
```

`fn(delivery)` runs once per `initialize` and `server/discover`, with what the request
resolved: `resources`, `listed`, `via`, `prefix`, `extensions`, `client`, `max` and
`skills` (how many listed, how many cut) (**spec** DLV-11). Key on `via`, not on the
declared extensions (**spec** DLV-11). The string is prefixed for a gateway after `fn`
returns (**spec** DLV-11, GW-5). Claude Code cuts instructions at 4,096 characters
(the providers skill's `claude/references/mcp.md`), so point at an index instead of listing. What the request resolved is
echoed as `_meta["io.kubed/delivery"]` (**spec** DLV-12).

## Per-client defaults

`mcp.delivery_default(fn)` answers a partial `Delivery` from the client's `clientInfo`,
level 4 of the walk, above the config (**spec** DLV-14). `mcp.add_client(name,
client_info=(...), user_agent=(...))` names a client the table doesn't know (**spec**
CLT-9). `kubed.mcp.client.current()` is the request's `Client`; it is the client's own
word, so it is a hint and never an identity (**spec** CLT-12, CLT-14).

## Behind a gateway

agentgateway, multiplexing several servers on one route, writes a target into every
structured address it passes: `skill://x` becomes `skill://kb/x`, any other scheme
takes `<target>+`, so `prompt://x` becomes `kb+prompt://x`. It never rewrites text
(**spec** gateway.md intro). So the route injects `X-MCP-Resource-Prefix: kb+` (or the
server's `<Prefix>-Resource-Prefix`, or `?prefix=`) (**spec** GW-2, GW-3), and the
server:

- takes the prefix off every incoming address of a plugin or library scheme (**spec**
  GW-4);
- writes it into every such address in served text: skill files, commands, agents,
  rules, indexes, the instructions, tool results (**spec** GW-5, GW-7, RES-14);
- never prefixes a structured address, which the gateway writes itself (**spec** GW-8).

The server's own `mcp.resource` and `mcp.prompt` text is not rewritten: prefix it with
`kubed.mcp.gateway.prefixed(text, prefix())` (**spec** GW-10, GW-11).

What kubed-mcp 0.12 writes the prefix into, and what it leaves for you:

| Written for you | Yours to write, or to keep free of absolute addresses |
|---|---|
| The instructions, a tool's description and result text, `ResourceLink`s, every served plugin file and index, a library's text (**spec** GW-5, RES-14) | A `ToolError` message, a `NotFound` reason, a task worker's result, an input-schema field's description, a library node's description in `resources/list` (**code** hotline `AGENTS.md`) |

Hotline sends each refusal and hint through its own `prefixed` call, and keeps addresses
out of the descriptions kubed-mcp serves unwritten. Writing the prefix twice is harmless: an
address that already carries it isn't prefixed again (**spec** GW-13).

## Common mistakes

| Mistake | Instead |
|---|---|
| `X-MCP-Via: extension` in a config shared by interactive Claude Code and `claude -p` | `-p` lists no skills there. Keep `mcp` for `-p`, the SDK and runners (**spec** DLV-15) |
| A tools-only client told to "read skill://..." | Send `X-MCP-Resources: off` and use `read_resource` (**spec** DLV-6) |
| Concluding a skill isn't served because it isn't listed | Read it by URI: listing never decides serving (**spec** DLV-10) |
| Instructions that hard-code `skill://notes/...` behind a gateway | Return them from `mcp.instructions`; they are prefixed for you (**spec** DLV-11) |
| A gateway route that always injects `X-MCP-Via` | Inject a header only when the request carries neither spelling, so a client's own value wins (**spec** DLV-3) |
| Choosing the mode from `delivery.extensions` | Choose from `delivery.via` (**spec** DLV-9, DLV-11) |
| Trusting `Client.name` for access | A hint only; verify identity in auth (**spec** CLT-14) |
| `raise ToolError("read skill://notes/guide/SKILL.md")` behind a gateway | The text goes out plain. Write it with `gateway.prefixed` (**code** hotline `AGENTS.md`) |
| An address in a `Field(description=...)` of a tool argument | Input schemas aren't rewritten; name the address in the tool's description or the instructions (**code** hotline `AGENTS.md`) |

## Where the truth is

`delivery.md`, `gateway.md` and `client.md` in the spec; `kubed/mcp/delivery.py`,
`gateway.py` and `client.py` at main. For what Claude Code does with resources and
subagents, the providers skill in this plugin (`claude/references/mcp.md`).
