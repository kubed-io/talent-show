# Hooks

What runs when a Claude Code event fires: settings hooks (five handler types)
and mods (a plugin's own code, running inside Claude Code). Open it before you
reach for a wrapper script.

## Handler types

A settings hook is more than a script path. **docs** (`hooks`)

| `type` | Runs | Answers through |
|---|---|---|
| `command` | A shell command, event JSON on stdin. `args` makes it exec form (no shell, safe for `${CLAUDE_PLUGIN_ROOT}` paths). `async`, and `asyncRewake` to wake Claude on exit 2 | Exit code, stdout |
| `http` | POSTs the event JSON to `url`. `headers` may use env vars only if listed in `allowedEnvVars` | A 2xx JSON body. Plain text or non-2xx is a non-blocking error, never context |
| `mcp_tool` | `tool` on a connected MCP `server` (a plugin's: `plugin:<plugin>:<server>`). `input` strings take `${tool_input.file_path}`-style paths from the event | The tool's text, read like stdout. `isError` is a non-blocking error |
| `prompt` | One model call; `$ARGUMENTS` is the event JSON | A JSON decision |
| `agent` | A subagent with Read, Grep, Glob (experimental) | A JSON decision |

Every type takes `if` (one permission rule, tool events only, best-effort),
`timeout`, `statusMessage`, and `onFailure: block` (2.1.295+). `once` works only
in skill frontmatter.

## Where hooks live

| Place | Active |
|---|---|
| Settings: user, project, local, managed | Always. Levels add up; they don't replace each other |
| A plugin: `hooks/hooks.json`, `plugin.json`, or inline in its marketplace entry | While the plugin is on |
| Skill frontmatter | From the skill's first use to the end of the session |
| Agent frontmatter | While that agent runs. `Stop` becomes `SubagentStop`. Ignored on a plugin's agent |

Settings and plugin hooks also fire inside subagents; the input then carries
`agent_id` and `agent_type`.

## Events worth knowing

- **`SessionStart`** takes only `command` and `mcp_tool`, and an `mcp_tool` hook
  is **skipped at launch** (no MCP servers yet; it runs after `/clear` or a
  compaction). It can return `additionalContext`, `initialUserMessage` (`-p`),
  `sessionTitle`, `watchPaths`, and `reloadSkills: true` so skills it just wrote
  load this session. `CLAUDE_ENV_FILE` sets env for later Bash calls. **docs**
- **`Setup`** fires only on `--init-only`, or `-p --init` / `--maintenance`.
- Others: `UserPromptSubmit`, `UserPromptExpansion`, `PreToolUse`,
  `PermissionRequest`, `PermissionDenied`, `PostToolUse`, `PostToolUseFailure`,
  `PostToolBatch`, `SubagentStart`/`Stop`, `TaskCreated`/`Completed`, `Stop`,
  `StopFailure`, `PreCompact`/`PostCompact`, `ConfigChange`, `CwdChanged`,
  `DirectoryAdded`, `FileChanged`, `InstructionsLoaded`, `Pre`/`PostModelSwitch`,
  `Elicitation`/`ElicitationResult`, `Notification`, `MessageDisplay`,
  `WorktreeCreate`/`Remove`, `TeammateIdle`, `SessionEnd`.

## Mods: hooks as code

A plugin whose `hooks/hooks.json` has `"modules": ["./register.js"]` loads that
module inside Claude Code. Its handlers can rewrite prompts, tool calls, skill
text and the system prompt, withhold agent types (`agent.offer`), draw
panes, and see every settings-hook event as `classic.<Event>`. They run in `-p`
too, without the drawing. **docs** (`plugins/mods/*`)

What it can add at `session.start` (Claude Code waits for that handler before
the first prompt):

| Call | Result |
|---|---|
| `$.tool.register` | A tool the model sees as `mcp__<plugin>__<name>`, answered in an `on('tool.run', {tool: 'mcp__<plugin>__<name>'}, …)` handler; the model's arguments arrive flat. Without one the call fails `no hook answered this call: add on("tool.run", …)`. **tested** 2.1.341 |
| `$.command.register` | A `/command` that runs code with no Claude turn |
| `$.agent.register({ name, description, prompt, tools, model, mcpServers })` | An agent `<plugin>:<name>`, and **its inline `mcpServers` connect**, which a plugin's `agents/*.md` can't do. **tested** 2.1.316, `-p --plugin-dir` |
| `$.http.fetch(url)` | Works from the pod to cluster services. Returns `{ status, ok, headers, text }`: no `.json()`. **tested** 2.1.316 |

To add instruction files (CLAUDE.md-like) from a mod, handle `prompt.context`:
[rules.md](rules.md).

`$.mcp.call` reaches only tools, and `$.mcp.connect` only the plugin's own
servers. The type files for your build (`.claude-plugin/types/`) are written
only for an interactive `--plugin-dir` session, not `-p`.

**Shipping a mod.** It is plain `.js` or `.ts` (ES module) files inside the
plugin, loaded as they are: no `package.json`, no build, no npm. A hooks module
imports only its own files by relative path, plus `claude-code`. `claude plugin
validate` refuses `'yaml'` and even `'node:fs'` (and `node:fs` at load, 2.1.341); use `$.fs`, `$.http` and
`$.process` instead, and vendor a library as a relative file. **tested** 2.1.316.
npm packages work only by relative path, and only if every file they reach is an
ES module that imports nothing but relative files. **tested** 2.1.316:

| `import` in the mod | Result |
|---|---|
| `'../node_modules/yaml/browser/index.js'` (pure ESM) | Loads and runs |
| `'../node_modules/yaml/dist/index.js'` (CommonJS) | Passes `validate`, then fails at load: `Missing 'default' export` |
| An ESM package that imports `'node:fs'` | Refused by `validate` and at load; the check follows imports |

`claude plugin test` gives `$` the nouns `tool`, `command`, `config`, `telemetry`, `prompt`,
`skill`, `attribution`, `vcs`, `agent`, `session`, `turn`, `ui`, `classic`: no `mcp`, so a test
can't raise `mcp.connect`. Every outward call a mod makes needs an answer beneath
(`on('tool.register' | 'tool.list' | 'agent.offer' | …)`), and a `tool.call` a test answers has no
`text` (core sets it): the mod reads `result`. **tested** 2.1.332
The engine is strict: a hook whose `next()` rejects ends the test (later calls get "this test has
ended"); a mock can't be registered twice; a mock that throws is skipped; the `session.end` mock
must return `{ sessionId }`. **tested** 2.1.332

A plugin with `package.json` and an npm or Bun lockfile gets `node_modules`
installed into its cache copy at install time. That doesn't happen for a plugin
loaded in place, so run `npm install` yourself there. The install has no scripts,
uses exact registry versions, and must finish in 60 s. Tests run with
`claude plugin test` (`*.test.ts`, imports `claude-code/testing`).

A mod is unsandboxed code with your permissions. `claude plugin validate`
lists the events it hooks and every `$` call it makes; read that first.

## Gotchas

- **Testing a permission hook with `echo` proves nothing:** read-only Bash
  commands run without asking anyway. Use `touch` or a Write. **tested** 2.1.316
- **An approve-all `PreToolUse` hook needs a guard.** `agent_type` in a tool
  call's input is the `--agent`/`agent`-setting agent, but inside a subagent it's
  the subagent's type. kubed-runner's guard has two parts:
  - its `SessionStart` hook records a `session_id` whose `agent_type` is
    `kubed-runner:*`;
  - its `PreToolUse` hook approves only recorded sessions.

  That covers the entry agent and its subagents, and nothing else. **tested**
  2.1.316
- **A plugin `headersHelper` sees the settings' `env`** and the job's environment,
  but no plugin options. **tested** 2.1.316

- An `mcp_tool` hook can't feed a session's start. Use a `command` hook.
- An `http` hook's URL must match `allowedHttpHookUrls` when any settings level
  sets it.
- A mod writes each `$` call in full (`$.agent.register(...)`), never
  `const a = $.agent`. Static analysis refuses the rest. A helper that takes `$`
  must be a function declared at the top of the file (or imported from the
  mod's own files), not a closure inside `register`. **tested** 2.1.316
- **`--strict-mcp-config` drops a mod-registered agent's own `mcpServers`.** The
  agent runs, and its inline server never connects. A file agent's inline servers
  do connect under strict (agents.md). **tested** 2.1.316
- `$.agent.register` takes effect from the next turn, so a `/command` can load
  agents again mid-session. Registering again also reached the next Agent call of the same
  command, but inside an `agent.spawn` hook it comes one spawn too late (**tested** 2.1.358).
  Its answer has `dispose()` (the 2.1.358 types; not run); an `agent.offer` hook returning
  `{ isOffered: false }` hides a type too.
- **A mod agent's own servers sign in** with static `headers` or a `headersHelper`
  (an absolute path; `$.plugin.root` is the mod's folder). A settings `env` value
  reaches `$.env.get`, so a mod can fetch a token itself and re-register its
  agents before it expires. **tested** 2.1.316
- **A `tool.call` hook on Read can answer a file that doesn't exist**, outside the working
  directories, with no prompt: it runs before validation and permissions. Its
  `{ result: { type: 'text', file: { filePath, content, numLines, startLine, totalLines } } }`
  reaches the model numbered like a real read. A hook on Bash can write files before `next(e)`;
  a script outside the working directories then needs only its Bash rule. **tested** 2.1.317
- **`$.fs.write` writes text files anywhere** (outside the working directories, in the
  scratchpad), but no bytes: a `Uint8Array` or `{ base64 }` is refused ("takes the text to
  write"). **tested** 2.1.317
- **A mod reads any connected server's resources with `$.tool.call({ tool:
  'ReadMcpResourceTool', server, uri })`**, on the session's own connection and sign-in (kb and
  penpot's `kb+skill://` through agentgateway, selenium-flow). `$.mcp.call` can't: it reaches a
  server's own tools only. **tested** 2.1.317. In `session.start` too, under `-p`, once the servers
  are up; `ListMcpResourcesTool` doesn't exist until a server with resources has connected ("no
  tool named …"). A gateway's listing may still be empty there: poll it. **tested** 2.1.332
- **`mcp.connect` fires once per server** the engine joins, `e.server` its /mcp name; `await
  next(e)` gives `{ value: { isConnected, server } }`, `true` even for a claude.ai connector that
  needs sign-in, and also for a server that then fails: it comes before the dial (**tested** 2.1.358). Under `-p` it fires before the session is bound: there `$.tool.call` and
  `$.agent.register` throw "no session is bound in this process", so note the server and act in
  `session.start`. A plugin installed or reloaded mid-session hears none (docs, the type file):
  find servers from `ListMcpResourcesTool`'s rows (`server`) instead. **tested** 2.1.332
- **The event can come before the server is up, and `session.start` before both.** With only
  selenium-flow (no `alwaysLoad`), under `-p`: `mcp.connect` settled at 30.56 s, `session.start` at
  30.73 s, and the server "Successfully connected" at 30.86 s, with no second event. Until a server
  that serves resources has connected, the session has **no `ListMcpResourcesTool` or
  `ReadMcpResourceTool`**: `$.tool.call` throws `no tool named "ListMcpResourcesTool"` (a tool
  *missing*, not deferred: deferred ones are callable). Wait for it in `session.start`: poll
  `$.tool.list()` for the name, and treat a missing tool as "not listed yet". An `alwaysLoad` server
  connects before the start, which is why this didn't show with kb. **tested** 2.1.332
- **Registering a type again replaces it.** A second `$.agent.register` with the same `name`
  returned the same `{ agent }` with no error, and a spawn ran the second spec. A type can't be
  unregistered, so a mod that reloads withholds stale ones in `agent.offer`. Withhold only what a
  fresh read proved gone: a read that fails while a server reconnects is not proof. **tested**
  2.1.332
- **An agent registered after `session.start` settles misses the first turn**: `-p`'s init and
  its one turn don't list it, and one registered in `turn.start` shows from the next turn. Await the
  registers in `session.start` (capped: an interactive start may bind late). **tested** 2.1.332
- **A long `$.tool.call` answer comes as a pointer**: `text` is `<persisted-output>` … `Full output
  saved to: <path>` (a 53 KB listing did, so did one of 2 KB). Read the path with `$.fs.read`.
  **tested** 2.1.332
- **A mod-registered tool reaches a background subagent**, which keeps MCP tools and loses the
  resource built-ins: `$.tool.register({ name, description, inputSchema })` answered in a
  `tool.call` hook with `{ result }` (or `{ deny }`). `validate` refuses the other traits
  (`isReadOnly`, `isConcurrencySafe`, `searchHint`) on 2.1.332. **tested** 2.1.332
- **A registered tool can be offered to subagents only**: `on('tool.offer', { tool }, ($, e, next)
  => e.agentId ? next(e) : { isOffered: false })`. The main conversation's `ToolSearch` then
  doesn't find it; a background subagent loads and calls it. **tested** 2.1.332
- **`tool.offer` can only take a tool away.** For a subagent it fires only for the tools its
  `tools` list allows, with `{ tool, provider, for: 'list', agentId, subagentType }`. An agent file
  whose list didn't name the tool raised no event at all, so `{ isOffered: true }` can't add one.
  Naming `mcp__<plugin>__<tool>` in the agent's `tools` works, in the background too. `tool.list`
  carries no agent (`{}`), so it can't add one per agent either. **tested** 2.1.332
- **A spawn can be sent to another agent type, if the model is offered it.** `agent.spawn`'s event is
  `{ tool_use_id, prompt, description, subagentType, provider, model, parentModel, permissionMode,
  background, fork, name, cwd }`; `next({ ...e, subagentType })` runs the other type. A type
  `agent.offer` withholds is refused: "a hook's subagentType '<type>' names no agent this call can
  dispatch". **tested** 2.1.332
- **No hook changes a file agent's tools.** No event sees an agent file before it loads; `agent.offer`
  gets `{ agent, description, source, provider }` and ignores a `tools` passed to `next()` or
  returned; `agent.spawn` can't change tools. The only route found is a twin registered with
  `$.agent.register`, left offered (listed beside the original), with spawns of the original
  rewritten to it. kb-agents tried it and chose not to: the agent writes the tools it needs.
  **tested** 2.1.332
- **`$.env.get('NAME')` takes a literal name**: a variable is refused at load ("takes a literal name
  as its first argument, so the variables a module reads and writes can be listed"). It returns the
  value or `undefined`; `CLAUDE_CONFIG_DIR` and `HOME` read fine. `$.fs.list(dir)` returns `{ name,
  kind, size, mtimeMs, isLink }`. **tested** 2.1.332
- `$.tool.list()` gives each tool's `name`, not its server: an MCP tool is `mcp__<server>__<tool>`,
  the server's name with anything but letters, digits, `_` and `-` as `_`. It still lists a tool that
  `tool.offer` hides from the model (`mcp__jina__primer` came back `true`). A tool not listed throws
  (`no tool named "<name>" in this session`, as for `ListMcpResourcesTool` above): check first.
  **tested** 2.1.332. In `tool.offer`, `provider` names a tool's server, `mcp:<server>` (**tested** 2.1.358)
- A mod has no scratchpad API, but the folder is `/tmp/claude-<uid>/<cwd with / as ->/<session
  id>/scratchpad` (`$.session.id()`); a mod's files there run like any other. Under `-p` the
  folder may not exist yet: the project's folder does. Seen, not documented. `$.fs.list` kinds
  are `file`, `dir`, `other`. **tested** 2.1.317
- **A Bash hook can rewrite the command**: `next({ ...e, command })`. A model's `python3
  skill://drawio/drawio/scripts/check.py f` ran after the hook wrote the file to the scratchpad and
  swapped the URI for its path; the permission rule (`Bash(python3 *)`) matched the rewritten
  command, and the transcript keeps the model's. A matcher takes literals only (a RegExp selects
  nothing), so the hook takes every Bash call and scans it. **tested** 2.1.317
- **Auto mode won't judge a rewritten call.** Its classifier reviews the model's input, so a
  hook that changes it gets "no verdict: a hook changed this call's input", with the rewritten
  input to send again. The model's second, identical call passes. A permission rule that
  matches the *rewritten* command skips the classifier and the round trip; one that matches only
  the model's spelling doesn't help. **tested** 2.1.317, with a control that missed the rule.
  The Agent tool too: a hook that swapped a subagent's `prompt` got "no verdict for Agent: a hook
  changed this call's input after auto mode reviewed it", and the model sent the rewritten call
  again, so the new text landed in its own context. Default mode ran it the first time.
  An `Agent` allow rule doesn't help: with `"Agent"` in `permissions.allow`, a fresh `-p
  --permission-mode auto` run still got "no verdict" and sent the call twice. Auto mode judges
  Agent calls itself, whatever the rules. Rewrite where the message is delivered instead:
  `agent.spawn`'s `prompt` ("the prompt the subagent runs with") and `session.send`'s `text` (a
  SendMessage on its way) come after the review, so the call stays as sent. One Agent call and one
  SendMessage, no "no verdict", in auto mode. **tested** 2.1.332
- **`prompt.compose` runs only for the default prompt.** A section added there never reaches an
  `--agent` main session or a subagent: an agent's own prompt replaces the default, and nothing is
  composed. To tell every session something, a mod answers `classic.SessionStart` (main sessions,
  `--agent` ones too) and `classic.SubagentStart` with `{ ...await next(e), additionalContext:
  [text] }`. **tested** 2.1.317, each with its own code word. **Not from a user plugin where
  sec-default is seated** (next item): there the built-in `cc-plugin-sec-default` (tier `prepend`)
  skips a user-tier plugin's `classic.SessionStart`, `classic.SubagentStart`, `prompt.context` and
  `prompt.section` hooks. The debug log says "<plugin>: classic.SessionStart bypassed by
  cc-plugin-sec-default (tier user)", and the model saw none of the text. **tested** 2.1.332
- **Whether sec-default is seated decides what a user plugin's context hooks can do.** The debug log
  says which at startup:
  - "cc-plugin-sec-default@builtin not seated: no managed settings and not a Team or Enterprise
    organization (max)": a Max account, no `/etc/claude-code`. An API key's organization printed
    `(none)`. A `/etc/claude-code/managed-settings.json` of `{}` still read "no managed settings".
  - "seated outermost: this machine has managed settings": that file holding one real key. It
    applied with `CLAUDE_CONFIG_DIR` and `HOME` pointed elsewhere: the path is the machine's.
  - Not run, from the binary's strings: seated also for a managed MCP server file, a Team or
    Enterprise organization, or managed `prependPlugins` naming it; a seat holds until the session
    ends.

  Seated, it hooks `classic.*`, `prompt.section`, `prompt.context`, `prompt.compose`,
  `prompt.submit`, `agent.spawn`, `tool.call` and the `$` calls (`fs.*`, `process.*`, `env.*`) among
  others, and passes a user plugin's context hooks by: the log says "<plugin>: classic.SessionStart
  bypassed by cc-plugin-sec-default (tier user); beneath runs", and `-p` prints "<plugin>: its
  classic.SessionStart hook was skipped" to stderr. **tested** 2.1.348. What reached the model, one
  code word per route (`-p`, haiku; not seated also in stream-json, as the VS Code extension runs it):

  | Route | Main, not seated | Subagent, not seated | Main, seated | Subagent, seated |
  |---|---|---|---|---|
  | `classic.SessionStart` `additionalContext` from a mod | yes | no | **skipped** | no |
  | `SessionStart` command hook in `hooks.json` | yes | no | yes | no |
  | `prompt.submit` `context` passed down | yes | none raised | yes | none raised |
  | `prompt.context` `instructionFiles` added | yes | yes | **skipped** | **skipped** |
  | `classic.SubagentStart` `additionalContext` from a mod | no | yes | no | **skipped** |
  | `SubagentStart` command hook | no | yes | no | yes |
  | `agent.spawn` `prompt` rewritten | no | yes, in its task | no | yes, in its task |
  | `classic.PostToolUse` `additionalContext` from a mod | yes | yes | **skipped** | **skipped** |
  | `PostToolUse` command hook | yes | yes | yes | yes |
  | `tool.call` `context` | yes | yes | yes | yes |

  The routes that hold either way are `prompt.submit` (main), `agent.spawn` (subagents), `tool.call`
  (both) and command hooks. In a subagent, `tool.call`'s `e.agentId` is the subagent's id, seated or
  not; `classic.PostToolUse`'s `e.agent_id` and `classic.SubagentStart`'s `agent_id` and `agent_type`
  too, where they run. `agent.spawn` has `fork` and `background`; a background subagent got the same
  routes as a foreground one. `prompt.context` fired once at startup with `instructionFiles: []`
  under `-p`. `prompt.submit` fired again for a background subagent's finish (origin
  `task-notification`), so context added there needs a guard to go in once. **tested** 2.1.348
- **More routes, seated or not** (debug log, **tested** 2.1.348). `$.session.messages({ as: "api",
  agentId })` works either way, `prompt.attachment` (see or rewrite Claude Code's own reminders),
  `session.compact` and `classic.*` work where it isn't seated. Seated, a user-tier mod's
  `prompt.attachment` and `session.compact` hooks are bypassed too ("bypassed by
  cc-plugin-sec-default (tier user)"); `$.session.messages` still works.
- **Several tool calls in one model message** stream as separate `tool_use` rows. Each call's
  `tool_result`, and the `context` a mod's `tool.call` hook returned for it (stored as a
  `hook_additional_context` attachment row), are appended before the next call of the batch runs. So
  the next call's `$.session.messages({ as: "api" })` already holds the earlier call's context, and
  `$.session.messages({ last: 1 })`'s `uuid` moves with each call. Claude Code's own `paths` rule
  reminders (`nested_memory`) are appended only after the whole batch. **tested** 2.1.348
- **Testing as another account, without touching the session's own config:** `env -i PATH="$PATH"
  HOME=<tmp> CLAUDE_CONFIG_DIR=<tmp> ANTHROPIC_API_KEY=… claude -p …` starts clean (none of the
  parent session's `CLAUDE_CODE_*` variables, which tie a child run to it), and `--debug-file` says
  how sec-default sat. Seating it takes the machine-wide `/etc/claude-code/managed-settings.json`
  (above): every session that starts while it exists is seated too, so keep it to the run and
  remove it after. **tested** 2.1.348
- **What a user plugin can still put in front of the model where sec-default is seated**, first
  found on 2.1.332 (each with its own code word, `-p`; 2.1.348 is the table above):
  - A plain `command` hook in the plugin's `hooks/hooks.json` (beside `"modules"`): a
    `UserPromptSubmit` hook's `additionalContext` reached the model. sec-default skips mod hooks
    that add context, not a plugin's command hooks. A command hook can't call MCP, though.
  - A mod's `tool.call` hook returning `{ ...await next(e), context: [text] }`: the model saw it
    as "tool.call hook additional context" right after that tool's result. That's mid-turn.
  - A mod's `prompt.submit` passing context **down**: `next({ ...e, context: [...(e.context ?? []),
    text] })`. The model saw it as a separate block beside the prompt (hook context in a system
    reminder), not in the user's message, and the debug log showed no bypass or skip. `next`
    resolved with `context` holding the block. This is the route for text that isn't the user's.
    **tested** 2.1.332 (`-p`, haiku)
  - A mod's `prompt.submit` passing `next({ ...e, text })`: the rewritten text is the prompt, and
    the model takes all of it as the user's words. The event is `{ text, wait, origin }`. Mark anything
    appended that the user didn't write.
  - Not: `context` returned from `turn.start` (`{ text, turnId }`), or put on `prompt.submit`'s
    result after `next` resolved (the prompt had already entered); the model saw neither. `$.session.send({ to: 'main', text })` from the main conversation is refused:
    "You are the main conversation: \"main\" addresses you. Send to a named agent instead."
  **tested** 2.1.332
- **A mod can hide a listed MCP tool and still call it.** `on('tool.offer', { tool:
  'mcp__<server>__<tool>' }, () => ({ isOffered: false }))`: the model's `ToolSearch select:` found
  nothing, and the mod's `$.tool.call` returned the tool's real result. The server's instructions
  still reach the model, so they shouldn't name a tool meant to stay hidden. **tested** 2.1.332
- **`tool.describe` gets through sec-default, but not to every tool.** It fires once per tool per
  session, with no `agentId`: `{ tool, description, provider, isDeferred?, mcpServer? }` in, `{
  description, isDeferred? }` out. Under `-p`, text appended to Bash's description reached the main
  session and a background subagent. **In an interactive session it reaches only deferred tools**
  (described when `ToolSearch` loads them): after a reload, SendMessage carried kb-agents' line, and
  Bash and Agent, listed from the start, didn't, as if those were described before the mod's worker
  was up. For words every agent reads in both, use a plugin skill's `description`
  ([plugins.md](plugins.md)); kb-agents ships both. **tested** 2.1.332, VS Code extension and `-p`
- **`tool.run` pins the input.** It fires after the permission check, with the input's fields at the
  top level (`{ tool, tool_use_id, command, description }` for Bash). A changed `command` throws
  "next() passed an argument with a changed command (the call runs as it was allowed and is pinned; a
  rewrite belongs in tool.call, ahead of the permission check)", and the call runs as allowed. So a
  Bash rewrite has no after-review event like `agent.spawn`: in auto mode it costs one "no verdict"
  round trip, even for `head`. **tested** 2.1.332
- **A mod's registered tools get fixed server instructions:** "Tools registered by the <plugin> plugin
  through $.tool.register." A plugin can't change them, and a tool hidden from the main session with
  `tool.offer` hides them too. (2.1.332 binary)
- **`$.tool.register` limits.** Registering is refused when the session's MCP config already has a
  server named like the plugin (`the session already has an MCP server named "<plugin>" …
  registering would replace it`). A description reaches the model up to 4096 characters; registered
  `isDeferred: true`, 4096 until `ToolSearch` loads it, then 16384. **tested** 2.1.341
- **`tool.offer` → `{ isOffered: false }` hides built-ins** (e.g. `SendMessage`) **and MCP tools.** A
  hidden tool is never rendered, so `tool.describe` never fires for it. `$.tool.list()` returns
  `name`, a `description` cut to 300 characters and `mcp`; no input schema. **tested** 2.1.341
- **`$.tool.call` reaches hidden (not offered) tools**, opens no dialog, turns asks into allows and
  ignores deny rules. A wrapper tool needs an `on('tool.check', {tool: <wrapper>})` hook returning
  the stricter of `next(e)` and `$.tool.check(<the routed inner call>)`. Arguments not in a tool's
  schema pass through to the MCP server. Neither `$.tool.call` nor `$.mcp.call(server, tool, args)`
  reaches an MCP tool the server didn't list (`$.mcp.call: no connected MCP tool "<tool>" on a
  server named "<server>"`). **tested** 2.1.341. It refuses `Agent` and `AskUserQuestion` (**tested** 2.1.358)
- **`$.tool.check` doesn't show every rule.** For a skill Claude Code doesn't know it reports `Skill`,
  `Skill(<name>)` and a rule for exactly `mcp__<server>__<prompt>`, but not `Skill(mcp__<server>__*)` or
  `mcp__<server>`: read those with `$.settings.read({ key: 'permissions' })`, which lacks what
  `--disallowedTools` gave. An ask rule `Skill(<name>)` isn't reported for any skill, and the Skill tool
  itself launched one without asking. **tested** 2.1.358
- **`$.agent.call({ tool, input })` makes a call as the model's own**, with hooks and rules; good for a
  probe that needs no model turn. **tested** 2.1.358
- **`$.command.list()` is what the session has loaded:** `name`, `source` (`plugin`, `user`, `mcp`),
  `plugin`. A switched-off plugin isn't in it, and nothing gives a plugin's folder. **tested** 2.1.358
- **A read of a resource that isn't there is no error:** `$.tool.call` of `ReadMcpResourceTool` answers
  the words `Resource not found: …`, `isError` unset. **tested** 2.1.358
- **A hook that throws or runs out of time is skipped**, so a hook that refuses things fails open. Give it
  `on(…).catch(async ($, e, next) => …)` that refuses too; `next.called` says how far it got. **docs**
  (`plugins/mods/admin`)
- **A `tool.call` hook that changes a call's arguments before `next` triggers a second permission
  review.** (Seen live.)
- **A `tool.call` hook also sees other plugins' `$.tool.call`s.** `next.origin.plugin` is `'engine'`
  only for the model's own call; another plugin's shows its name, and nested origins read like
  `kb-agents#11 > hotline#9`. A hook that adds context for the model must check that, or it acts on
  results the model never sees. **tested** 2.1.341
- **A mod's `$.tool.call` of an MCP tool isn't a Claude Code background MCP task:** no notification
  when a long call's server task completes. **tested** 2.1.341
- **A mod's own call is marked `next.origin.plugin`** (`'<plugin>'`, tier `user`; a model's is
  `'engine'`). It reaches the mod's other `tool.call` hooks, not the one that made it. An extra key
  on `$.tool.call` is sent on: an MCP server rejected it, so no marker keys. **tested** 2.1.332
- **One plugin's `tool.call` hook sees another plugin's nested `$.tool.call`.** A guard denying
  `ReadMcpResourceTool` of a URI also denied kb-agents' own nested read of it (log: "tool.call
  nested in kb-agents#11"). **tested** 2.1.332
- **Subagents never reach `prompt.submit` or `session.end`.** A task and a `SendMessage` to one show
  as `turn.start` with `agentId` and `session.send`; its finish reaches the main thread's
  `prompt.submit` as origin `task-notification`. `session.end` fires once, at the process's end.
  **tested** 2.1.332
- **`prompt.submit`'s `origin.kind`:** `sdk` for a `-p` prompt (and for `-p "/plugin:cmd"`, where only
  `e.command` `{ name, args }` marks the slash command), `task-notification` for a finished
  background Bash or subagent. `composer`, `bridge`, `peer`, `scheduled-trigger` … are in the type
  file; not seen. **tested** 2.1.332 (`-p`)
- **A mod can call MCP in `prompt.submit` before `next`** (a resource read took 69 ms), and a mod's
  `$.tool.call` of an MCP tool needs no permission rule (default and auto mode, tool hidden or
  not). Tested for `send_message`; `join` and `leave` by analogy, unconfirmed live. **tested**
  2.1.332
- **A built-in's result can be changed.** A `tool.call` hook returning `{ ...r, result: { ...r.result,
  listing } }` for `ListAgents` changed what the model read: it takes `result.listing`, not `text`.
  Names are in `result.sections[].rows[].name`. `context: [text]` works too. **tested** 2.1.332
- **A session's display name: `ListAgents`' `result.listing` first line**, `This session is <name>
  [<ref>] — …` (under `-p`, the launch folder plus two hex digits). `$.session.info()` has no
  name, `$.session.identity()` is refused for a mod managed settings don't name, and
  `classic.UserPromptSubmit` is skipped by sec-default. **tested** 2.1.332 (`-p`). On 2.1.341 an
  interactive chat is named by its title, in that line and in peer rows (2.1.340 and earlier:
  `<launch folder>-<2 hex>`); a `-p` run still gets `<folder>-<2 hex>`. The `[ref]` survives a
  rename but changes per process (a reload); the title survives a reload. Headless `/list-agents`
  prints its own format (`This session: … / Other Claude sessions (N)`) and raises no `tool.call`
  hook. **tested** 2.1.332 and 2.1.341
- **Under `-p`, `session.end` can't call MCP:** `$.tool.call` and `$.mcp.call` throw "no session is
  bound in this process". The event does fire (`{ reason, sessionId, resume }`, `next.budget` about
  1.5 s), `reason: "other"`, even if the run failed early. Catch and carry on. **tested** 2.1.332
- **What `$.tool.call` answers:** an MCP tool's error is `{ result: 'Error: <msg>', text: <msg>,
  isError: true }`. A resource miss has **no `isError`**: `result.contents` is `[]`, `text` reads
  "Resource not found: <uri> — …" (reworded by Claude Code). Match that sentence anchored at the
  start of `text`, and only when `result.contents` is empty: a read that answered carries its
  contents in `text`, and their words may say anything. **tested** 2.1.332
- **In auto mode Claude Code drops a leading `cd <current dir> &&`** before the Bash hook sees the
  command, so "no verdict" quotes it without. `cd /tmp && …` stays. **tested** 2.1.332
- **A hook can start a `Monitor`, and its events wake the model.** `$.tool.call({ tool: 'Monitor',
  description, command, timeout_ms })` from a `tool.run` handler returns `result.taskId`. The task
  is a `local_bash` background task (`background_tasks_changed`, `task_started`), each stdout line
  reaches the main model as a user turn `<task-notification> … <summary>Monitor event: "<description>"
  </summary><event><line></event> …`, and it **starts a turn on an idle session** (stream-json
  input kept open). The model is told to send a PushNotification for anything the user would act
  on, so write the line as a sentence it can act on. It survives `/clear` (new session id, same
  task, the next event was delivered), and `$.tool.call({ tool: 'TaskStop', task_id })` from the
  plugin ends it. **tested** 2.1.345 (`-p`, stream-json, haiku)
- **`$.fs` writes the plugin's data folder** (`$.process.hookEnv()`'s `CLAUDE_PLUGIN_DATA`, here
  `/claude/plugins/data/<plugin>-inline`; there is no `$.plugin.data`). `$.fs` has no append: read,
  then write. `tail -n 0 -F <file>` in a Monitor delivered both the plugin's writes and an outside
  `echo >>`. **tested** 2.1.345
- **A promise left running after `tool.run` returns keeps running:** it slept 15 s, wrote a file
  and called `$.ui.log` with the session still open. Hold the `$` of the hook that started it.
  **tested** 2.1.345
- **`$.session.send` to the chat's own `{ sessionId: await $.session.id() }` is not delivered
  under `-p`:** `{ isDelivered: false, reason: "no live session on this machine has id …" }`. It
  doesn't throw. Not tried interactively. **tested** 2.1.345 (`-p`)
- **A Unix socket works as the Monitor's source.** Monitor ran `python3 -u listener.py <sock>` (a
  listener in the data folder printing one line per request body), the plugin posted with
  `$.http.fetch('http://x/event', { method: 'POST', socketPath, body })` (status 200), and the
  line reached the model as a Monitor event. Posting before the listener is up **rejects**
  (`$.http.fetch(…) over <sock> failed: ENOENT`): nothing is queued, so retry or arm first. No
  refusal. File plus `tail -F` needs no listener and loses nothing before it starts, but a socket
  gives the plugin an acknowledgement. **tested** 2.1.345
- **A `$.tool.register` handler's `result` must be a string.** An object came back to the model as
  an error, "output didn't match its expected shape". **tested** 2.1.345
- **The hooks loader reads the source.** `const run = (n) => on('tool.run', …)` (the value of
  `on(...)` kept, or the event name computed) fails to load, with the reason in the debug log. Call
  `on('<event>', …)` where it's literal, and dispatch on `e.tool` inside. **tested** 2.1.345
- **A Monitor's notices reach `prompt.submit`** with `origin: { kind: 'task-notification' }` (`turnId`
  set when one lands in a running turn). An event is one notice: its `<event>` holds every line of one
  write, `\n`-joined, in `<task-notification><task-id>…</task-id><summary>Monitor event: "<description>"
  </summary><event>…</event>…`, mid-turn or batched alike. Tell it from others by `<task-id>` in
  `e.text`. Expiry is the same envelope with `<event>[Monitor expired after 1m with N events
  delivered. …]</event>` and no `<status>`; a source that exits adds `<status>failed</status>` and
  `script failed (exit N)` in the summary. **`TaskStop` sends no notice at all**, from the plugin or
  the model (stream-json shows only `task_notification` `status: "stopped"`), so a stop is seen only
  by silence or at `tool.call`. **tested** 2.1.345 (`-p`, stream-json)
- **A Monitor cuts a line at 500 characters** (`…(truncated)` follows; a 16,000-character line's end
  never arrived) **and an event at about 3,000**. Keep lines short and carry the body another way: a
  `prompt.submit` hook rewrites the notice's `text` (6,000+ characters reached the model whole), or
  passes `context` (a 6,097-character block arrived as a system reminder, mid-turn too). **tested**
  2.1.345
- **`{ drop: reason }` from `prompt.submit` runs no turn but is not silent:** stream-json emits an
  `informational` "Prompt dropped by a hook: <reason>" and a `result`; plain `-p` prints that line to
  stdout, even for an empty reason. A hook's `{ drop }` never reaches the hooks below it. **tested**
  2.1.345
- **A hook can arm a Monitor from `prompt.submit`**, before or after `next`, in 25-45 ms, with no
  `permissions.allow` rule in default or auto mode; the model's own `TaskStop` needs none either. A
  promise started there keeps running across later turns (a loop ticked every 10 s). **tested** 2.1.345
- **An armed Monitor keeps a plain `-p` run open** until it ends (exit after its 60 s timeout; a
  re-arming one never ends). `session.start`'s `e` and `$.session.info()` read alike under plain `-p`
  and stream-json (`isInteractive: false`); only the parent's argv tells them apart:
  `$.process.run(['sh', '-c', 'tr "\0" " " < /proc/$PPID/cmdline'])` shows `--input-format
  stream-json`. **tested** 2.1.345
- **`tail -n +1 -F` loses lines when its file shrinks under it.** Emptied and rewritten at once, it
  skips the head up to its old offset (`BBBBBBBBBBBB` came as `BBBBBBB`); a line appended just before
  an empty is lost. Appending (old text plus new) never re-delivered a line. Shorten the file only
  before the Monitor starts. **tested** 2.1.345 (GNU coreutils 9.7)
- **`$.fs.write` modes:** a new file is 0600, a missing folder is created 0700, and a rewrite keeps
  the mode and inode (it writes in place; a `chmod 644` stayed). A file the Monitor's shell made
  with `touch` is 0644 (umask 022); the data folder is 0755. **tested** 2.1.345
- **`crypto.subtle.digest` exists in a mod's worker** (SHA-256 of `'x'` came back right), and it
  resolves outside a test's mock clock. **tested** 2.1.345
- **A mod's `$.tool.call` of an MCP `send_message` with `wait_seconds: 90` holds that long** (no
  client timeout first). `result` is a JSON string when the peer answers in time and an array of
  content blocks when the call is still working; `text` joins the blocks with `\n`. Parse the JSON
  from the last line of `text`. **tested** 2.1.345
- **A test file gets its own module copy** of what it imports, and a test's `$` has no fs, clock or
  process: mock all three, or the module under test and the test see different state. **tested**
  2.1.345
- **`session.start` does not fire on `/clear`**; `session.end` does, with `reason: 'clear'` (the
  session id changes, the process and its Monitor stay). Reset per-chat state in `session.end`, not
  only in `session.start`. Per the 2.1.345 types; not yet seen live.
- **`pgrep -f` takes an ERE, and `sh` strips quotes before the exec.** A pattern with `+` or `.` needs
  escaping, and a quoted command line reaches `pgrep` unquoted: match what `ps` shows, not what you
  wrote. **tested** 2.1.345
- **At SIGTERM every `$.tool.call` hangs** (`TaskStop`, MCP `leave`) and `session.end` is cut at about
  1.5 s ("cut at the SessionEnd bound, the session ends regardless"); the process exits 143. Do
  local cleanup (`$.fs`) first and make the calls after it without awaiting. On a clean end they
  throw at once. A stream-json run whose input closes never exits on its own, and no mod event says
  the input ended. **tested** 2.1.345
