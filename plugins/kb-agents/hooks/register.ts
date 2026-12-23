import type { Register } from 'claude-code'
import {
  agentName,
  expandedPrompt,
  indexRows,
  indexUris,
  inScope,
  listedRows,
  type Listed,
  type Options,
  LIST_RESOURCES,
  persistedPath,
  promptRef,
  type PromptRef,
  READ_RESOURCE,
  readOptions,
  type Row,
  servedSkills,
  servesNamespace,
  toSpec,
} from './agents.ts'
import {
  BASH_HINT,
  isResourceUri,
  learnedKeys,
  localPath,
  lookup,
  PROMPT_HINT,
  resourceText,
  resourceUris,
  rewriteCommand,
  servedSchemes,
  topKey,
  under,
} from './resourcefiles.ts'
import {
  alwaysBlocks,
  block,
  FILE_TOOLS,
  folderUris,
  inMessages,
  matching,
  type Rule,
  ruleKey,
  ruleOf,
  ruleRows,
  rulesReport,
  settledAfter,
  touchedPaths,
} from './rules.ts'
import { qualified, servedSkill, skillAnswer, unknownSkill } from './skills.ts'

// Agents come only through the session's own MCP connections, with the resource built-ins: each
// server's sign-in is Claude Code's, and no URL is ever configured here.
//
// When: under `-p` the servers connect before any session is bound, where `$.tool.call` and
// `$.agent.register` throw, so `mcp.connect` only notes them and `session.start` loads them. A
// gateway's listing fills in a moment after it connects, so the start waits for it, briefly.
// Interactively a server may connect after the start: `mcp.connect` loads it then. A server
// still unlisted gets one more look at the next turn, and `/kb-agents` loads everything again.

// The servers that connected, by the name /mcp lists.
const connected = new Set<string>()
// Each server's listed URIs at its last load: where a skill file may be read.
const listings = new Map<string, Listed[]>()
// The agent types registered, and the server each came from. First server wins a name.
const roster = new Map<string, string>()
// The index each registered type was listed in, as `<server> <index URI>`.
const sources = new Map<string, string>()
// Servers whose listing was still empty when the start stopped waiting.
const unlisted = new Set<string>()
let started = false
let retried = false
// The registrations under way, one load's after the last's.
let registering: Promise<unknown> = Promise.resolve()
// Each server's rules, as its last load that read one of its rule indexes found them, and the
// rules it skipped then.
const rulesByServer = new Map<string, Rule[]>()
const skippedRules = new Map<string, string[]>()
// Settles, never failing, when every load's rule walk begun so far has ended.
let rulesLoaded: Promise<void> = Promise.resolve()
// A sent block's mark: the uuid of its context's newest message when it went out, or UNREAD when
// that read was refused or failed. It settles once the call that sent the block has read it.
const UNREAD = Symbol('unread')
type Mark = string | undefined | typeof UNREAD
// The rule blocks sent in each context, the main session or a subagent by its id, with their
// marks: the messages are read on a context's first call, then only when a rule sent before
// matches again.
const sent = new Map<string, Promise<Map<string, Promise<Mark>>>>()
// Which connected server answered for a resource's folder, top folder or scheme, learned from the
// model's reads and the mod's own. Kept for the session only: server names are this session's config.
const learned = new Map<string, string>()
// Where this session's copies of resources go: its scratchpad, found once.
let scratch: string | undefined
let launchCwd = ''

const POLL_MS = 250
// The start stops waiting once no listing that points at agents has come in for this long. A
// gateway's listing came in 1.2 s after the direct servers' in a run under -p (2.1.332).
const QUIET_MS = 2000
// How long the start waits on Claude Code's answers to its registers.
const REGISTER_WAIT_MS = 3000
// How many folders down from a namespace's rule index the walk goes.
const RULE_DEPTH = 4

// A tool's answer as text, read from its file when it was too long to come back whole. Core
// sets `text`; a hook that answers gives only its `result`.
async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

async function readResource($: any, server: string, uri: string): Promise<string> {
  const r = await $.tool.call({ tool: 'ReadMcpResourceTool', server, uri })
  if (r.deny || r.isError) throw new Error(`${server}: ${r.deny ?? r.text}`)
  return resourceText(await toolText($, r), uri)
}

async function listServer($: any, server: string): Promise<Listed[]> {
  const r = await $.tool.call({ tool: 'ListMcpResourcesTool', server })
  // An error is the server's answer, not a listing still on its way: no use waiting for it.
  if (r.deny || r.isError) throw new Error(`listing refused: ${String(r.deny ?? r.text).slice(0, 200)}`)
  return listedRows(await toolText($, r))
}

// The session has no ListMcpResourcesTool until a server that serves resources has connected:
// under `-p` the start can come first. Not an answer from any server, so it is waited out.
function toolMissing(err: unknown): boolean {
  return /no tool named/.test((err as Error)?.message ?? '')
}

// Waits, up to `ms`, for the resource tools to arrive with the first server that serves resources.
async function resourceToolsBy($: any, ms: number): Promise<boolean> {
  const until = (await $.clock.now()) + ms
  for (;;) {
    try {
      if ((await $.tool.list()).some((t: any) => t.name === 'ListMcpResourcesTool')) return true
    } catch {
      return false // no tool list to look at: go on as before
    }
    if ((await $.clock.now()) >= until) return false
    await $.clock.sleep(POLL_MS)
  }
}

// The servers to look at: those that connected, and those the session's whole listing names.
// A plugin installed mid-session hears no `mcp.connect`, so the listing is how it finds them.
async function knownServers($: any, o: Options): Promise<string[]> {
  const servers = new Set([...connected, ...o.servers])
  // Named servers are waited for in pollServer; otherwise the listing is all there is to go by.
  if (!o.servers.length) await resourceToolsBy($, QUIET_MS)
  try {
    const r = await $.tool.call({ tool: 'ListMcpResourcesTool' })
    const rows = JSON.parse(await toolText($, r))
    if (Array.isArray(rows)) for (const row of rows) if (typeof row?.server === 'string') servers.add(row.server)
  } catch {
    // no resource tools yet, or nothing listed
  }
  return [...servers]
}

// A built-in's answer, handed back from one of the mod's copies.
async function passOn($: any, r: any) {
  if (r.deny || r.isError) return { deny: String(r.deny ?? r.text) }
  return { result: await toolText($, r) }
}

type Found = { row: Row; markdown: string; server: string; index: string; skills: Record<string, string | undefined> }
// `indexed`: the indexes read this time, as `<server> <index URI>`. Only these can say an agent is gone.
type Loaded = { found: Found[]; problems: string[]; listed: string[]; indexed: string[]; rules: Map<string, ServerRules> }
type ServerRules = { rules: Rule[]; skipped: string[] }

// The served skills an agent preloads, each read from the server that serves the agent.
async function readSkills($: any, server: string, row: Row): Promise<Record<string, string | undefined>> {
  const out: Record<string, string | undefined> = {}
  await Promise.all(
    Object.entries(servedSkills(row)).map(async ([name, uri]) => {
      out[name] = await readResource($, server, uri).catch(() => undefined)
    }),
  )
  return out
}

// One server's rules: each rule index its listing points at, down its folders, then each rule
// file. Undefined when no rule index read, or a folder below one didn't, so a server
// reconnecting keeps the rules it had.
async function loadRules($: any, o: Options, server: string, uris: string[], problems: string[]) {
  let read = false
  let complete = true
  const walk = async (index: string, depth: number): Promise<(Rule | { skipped: string })[]> => {
    let text: string
    try {
      text = await readResource($, server, index)
      indexRows(text) // an error body read as text is no index
    } catch (err) {
      // Only a namespace's top index may be missing: a folder an index listed must be there.
      if (depth > 0) {
        complete = false
        problems.push(`${index.replace(/\/_index\.json$/, '')} (${server}): ${(err as Error).message}`)
      }
      return []
    }
    if (depth === 0) read = true
    const [here, below] = await Promise.all([
      Promise.all(
        ruleRows(text).map(async row => {
          try {
            return [ruleOf(row, server, await readResource($, server, row.uri))]
          } catch (err) {
            problems.push(`${ruleKey(row)} (${server}): ${(err as Error).message}`)
            return []
          }
        }),
      ),
      depth < RULE_DEPTH ? Promise.all(folderUris(text).map(f => walk(f, depth + 1))) : [],
    ])
    return [...here.flat(), ...below.flat()]
  }
  const walked = await Promise.all(indexUris(uris, 'rule').filter(i => inScope(o, i)).map(i => walk(i, 0)))
  if (!read || !complete) return undefined
  const out: ServerRules = { rules: [], skipped: [] }
  const seen = new Set<string>()
  for (const r of walked.flat()) {
    if ('skipped' in r) out.skipped.push(r.skipped)
    else if (!seen.has(r.key)) {
      seen.add(r.key)
      out.rules.push(r)
    }
  }
  return out
}

// One listed server's agents and rules: each index its listing points at, then each file.
async function loadServer($: any, o: Options, server: string, uris: string[]) {
  const found: Found[] = []
  const problems: string[] = []
  const indexed: string[] = []
  const indexes = indexUris(uris).filter(i => inScope(o, i))
  const rules = o.rules ? loadRules($, o, server, uris, problems) : undefined
  await Promise.all(
    indexes.map(async index => {
      let rows: Row[]
      try {
        rows = indexRows(await readResource($, server, index))
      } catch {
        return // not every namespace serves agents, and a read can fail while a server reconnects
      }
      indexed.push(`${server} ${index}`)
      for (const row of rows) {
        if (o.agents.length && !o.agents.includes(row.name)) continue
        try {
          const markdown = await readResource($, server, row.uri)
          found.push({ row, markdown, server, index, skills: await readSkills($, server, row) })
        } catch (err) {
          problems.push(`${row.name} (${server}): ${(err as Error).message}`)
        }
      }
    }),
  )
  return { found, problems, indexed, rules: await rules }
}

// Lists each server until it answers with resources, then loads it; each server on its own, so
// none waits on another's reads. Named servers (the `servers` option) are waited for until the
// deadline. Otherwise a server that never lists (a tool-only one) can't be told from a gateway
// whose listing is still on its way, so the waiting ends once no listing that points at agents
// has come in for QUIET_MS. Returns what it found and the servers still unlisted.
async function loadServers($: any, o: Options, servers: string[], waitMs: number) {
  const wanted = [...new Set(servers)].filter(s => !o.servers.length || o.servers.includes(s))
  const loaded: Loaded = { found: [], problems: [], listed: [], indexed: [], rules: new Map() }
  const left: string[] = []
  const begun = await $.clock.now()
  const clock = { deadline: begun + waitMs, lastNew: begun }
  await Promise.all(wanted.map(server => pollServer($, o, server, clock, loaded, left)))
  // Kept per server: currentRules decides which one wins a key, by the order they connected.
  for (const server of wanted) {
    const r = loaded.rules.get(server)
    if (!r) continue
    rulesByServer.set(server, r.rules)
    skippedRules.set(server, r.skipped)
  }
  return { ...loaded, unlisted: left }
}

// Every server's rules by key, a key going to the server that connected first.
function currentRules(): Rule[] {
  const byKey = new Map<string, Rule>()
  for (const server of new Set([...connected, ...rulesByServer.keys()])) {
    for (const rule of rulesByServer.get(server) ?? []) if (!byKey.has(rule.key)) byKey.set(rule.key, rule)
  }
  return [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

async function pollServer(
  $: any,
  o: Options,
  server: string,
  clock: { deadline: number; lastNew: number },
  loaded: Loaded,
  left: string[],
) {
  for (;;) {
    let rows: Listed[]
    try {
      rows = await listServer($, server)
    } catch (err) {
      if (!toolMissing(err)) {
        loaded.problems.push(`${server}: ${(err as Error).message}`)
        return
      }
      rows = [] // no server serving resources has connected yet: not listed, so far
    }
    const uris = rows.map(r => r.uri)
    if (uris.length) {
      listings.set(server, rows)
      loaded.listed.push(server)
      if (indexUris(uris).length) clock.lastNew = await $.clock.now()
      const { found, problems, indexed, rules } = await loadServer($, o, server, uris)
      loaded.found.push(...found)
      loaded.problems.push(...problems)
      loaded.indexed.push(...indexed)
      if (rules) loaded.rules.set(server, rules)
      return
    }
    const now = await $.clock.now()
    if (now >= clock.deadline || (!o.servers.length && now - clock.lastNew >= QUIET_MS)) {
      left.push(server)
      return
    }
    await $.clock.sleep(POLL_MS)
  }
}

// One register per agent, a name another server already gave skipped. A server listed again
// drops the agents it no longer serves, which agent.offer then withholds. Claude Code answers a
// register only once the session binds, so nothing here is timed.
async function registerAll($: any, o: Options, loaded: Loaded): Promise<string> {
  const now: string[] = []
  const problems = [...loaded.problems]
  // Withheld only when its own index was read again without it. A read that failed, or a listing
  // that came back without the namespace (a server reconnecting), proves nothing: it stays.
  const indexed = new Set(loaded.indexed)
  const served = new Set(loaded.found.map(f => `kb-agents:${agentName(f.row.name)}`))
  for (const [type, source] of sources) {
    if (indexed.has(source) && !served.has(type)) {
      roster.delete(type)
      sources.delete(type)
    }
  }
  let toolNames = new Set<string>()
  try {
    toolNames = new Set((await $.tool.list()).map((t: any) => t.name))
  } catch {
    // no tool list: bare tool names stay as written
  }
  for (const { row, markdown, server, index, skills } of loaded.found) {
    const type = `kb-agents:${agentName(row.name)}`
    const owner = roster.get(type)
    if (owner && owner !== server) continue
    try {
      const { agent } = await $.agent.register(toSpec(row, markdown, server, o, { toolNames, skills }))
      roster.set(agent, server)
      sources.set(agent, `${server} ${index}`)
      now.push(`${agent} (${server})`)
    } catch (err) {
      problems.push(`${row.name} (${server}): ${(err as Error).message}`)
    }
  }
  const rules = o.rules ? rulesReport(currentRules(), [...skippedRules.values()].flat()) : 'rules: off'
  return [`${now.length} agents: ${now.join(', ') || 'none'}`, rules, ...problems].join('\n')
}

// Ends with `p`, or REGISTER_WAIT_MS after it began if that is sooner: a walk that hangs holds
// the prompts after it no longer than its own start's cap, not a fresh cap each.
function timeBoxed($: any, p: Promise<unknown>): Promise<unknown> {
  const stop = new AbortController()
  const ended = p.finally(() => stop.abort())
  return Promise.race([ended, $.clock.sleep(REGISTER_WAIT_MS, { signal: stop.signal }).catch(() => {})])
}

// Loads these servers, then queues their registering behind any under way. Resolves once the
// loading is done, with `registered`, what the registering comes to: the start never waits on
// Claude Code's own binding. (Wrapped: an async function returning a promise would wait on it.)
async function load($: any, o: Options, servers: string[], waitMs: number) {
  const walking = loadServers($, o, servers, waitMs)
  rulesLoaded = settledAfter(rulesLoaded, timeBoxed($, walking))
  const loaded = await walking
  const registered = registering.then(() => registerAll($, o, loaded))
  registering = registered.catch(() => {})
  return { unlisted: loaded.unlisted, registered }
}

// The blocks not in this context, each recorded as sent with its mark. A block sent before that
// the messages lack is in flight while its context's newest message is still its mark: calls in
// one batch all run before any of their results lands. Under a newer message, a compaction
// dropped it, and it goes again; so it does in a context empty again, which no batch is in. A
// read refused or failed counts it as there, since a rule repeated costs more than one a
// compaction dropped. `known`: every block this context could hold, looked for on its first call.
export async function fresh($: any, blocks: string[], agentId?: string, known: string[] = blocks): Promise<string[]> {
  if (!blocks.length) return []
  const key = agentId ?? 'main'
  const scope = agentId ? { agentId } : {}
  if (!sent.has(key)) sent.set(key, held($, scope, [...new Set([...known, ...blocks])]))
  const marks = await sent.get(key)!
  let settle!: (mark: Mark) => void
  const mark = new Promise<Mark>(resolve => (settle = resolve))
  const before = new Map(blocks.filter(b => marks.has(b)).map(b => [b, marks.get(b)!]))
  const out = new Set(blocks.filter(b => !before.has(b)))
  // Recorded before any await, so a call alongside this one finds them sent.
  for (const b of out) marks.set(b, mark)
  let newest: Mark = UNREAD
  let read = false
  try {
    const has = before.size ? await apiMessages($, scope) : undefined
    const absent = has ? [...before].filter(([b]) => !has(b)) : []
    if (absent.length) {
      newest = await newestRow($, scope)
      read = true
      const at = await Promise.all(absent.map(([, m]) => m))
      absent.forEach(([b, m], i) => {
        // A call alongside this one may have sent it again since this one looked.
        const inFlight = at[i] !== undefined && at[i] === newest
        if (newest === UNREAD || at[i] === UNREAD || inFlight || marks.get(b) !== m) return
        marks.set(b, mark)
        out.add(b)
      })
    }
    if (out.size && !read) newest = await newestRow($, scope)
  } finally {
    settle(newest)
  }
  return blocks.filter(b => out.has(b))
}

// A context's first look: the blocks it holds already, as a resumed conversation or a fork's copy
// of its parent's does, each marked with the newest message then. A read refused or failed finds
// none, so a new context still gets its blocks.
async function held($: any, scope: object, known: string[]): Promise<Map<string, Promise<Mark>>> {
  const marks = new Map<string, Promise<Mark>>()
  const has = await apiMessages($, scope)
  const found = has ? known.filter(has) : []
  if (found.length) {
    const newest = Promise.resolve(await newestRow($, scope))
    for (const b of found) marks.set(b, newest)
  }
  return marks
}

// Whether a block is in the messages the context's next request is built from; undefined when
// the read is refused or fails, before it is made or after.
async function apiMessages($: any, scope: object): Promise<((block: string) => boolean) | undefined> {
  try {
    const m = await $.session.messages({ as: 'api', ...scope })
    return m?.deny !== undefined ? undefined : inMessages(m)
  } catch {
    return undefined
  }
}

async function newestRow($: any, scope: object): Promise<Mark> {
  try {
    const m = await $.session.messages({ last: 1, ...scope })
    return Array.isArray(m) ? m.at(-1)?.uuid : UNREAD
  } catch {
    return UNREAD
  }
}

// Waits for `p`, but no longer than REGISTER_WAIT_MS.
async function capped($: any, p: Promise<unknown>) {
  const stop = new AbortController()
  await Promise.race([p.catch(() => {}), $.clock.sleep(REGISTER_WAIT_MS, { signal: stop.signal }).catch(() => {})])
  stop.abort()
}

// The always-on blocks once the rule walks under way have ended: a prompt or a subagent that
// comes while a server is still loading gets its rules, but waits no longer than the start does.
async function alwaysOn($: any): Promise<string[]> {
  await capped($, rulesLoaded)
  return alwaysBlocks(currentRules())
}

// Every block a context could hold: what a resumed conversation or a fork may have already.
function ruleBlocks(rules: Rule[]): string[] {
  return [...alwaysBlocks(rules), ...rules.filter(r => r.kind === 'paths').map(block)]
}

// The model's own call that touched a file brings the paths rules that match it. Only the
// model's: another plugin's `$.tool.call`, the mod's own reads among them, never reaches it.
async function addPathRules($: any, o: Options, e: any, next: any, r: any) {
  if (!o.rules || r?.deny || r?.isError || next?.origin?.plugin !== 'engine') return r
  try {
    const rules = currentRules()
    if (!rules.some(rule => rule.kind === 'paths')) return r
    const [root, cwd] = await Promise.all([$.session.root(), $.session.cwd()])
    const hits = matching(rules, root, touchedPaths(e.tool, e, cwd))
    const blocks = hits.length ? await fresh($, hits.map(block), e.agentId, ruleBlocks(rules)) : []
    return blocks.length ? { ...r, context: [...(r.context ?? []), ...blocks] } : r
  } catch (err) {
    $.ui.log(`kb-agents: no rules for ${e.tool}: ${(err as Error).message}`, { to: 'debug' })
    return r
  }
}

function report($: any, registered: Promise<string>) {
  registered.then(
    text => $.ui.log(`kb-agents: ${text}`, { to: 'debug' }),
    err => $.ui.log(`kb-agents: no agents registered: ${(err as Error).message}`),
  )
}

// A session's scratchpad is /tmp/claude-<uid>/<project>/<session id>/scratchpad, which no API
// names, and which may not exist yet: find this session's folder, else its project's (the launch
// folder with / as -). Else a folder of the mod's own.
async function scratchRoot($: any): Promise<string> {
  if (scratch) return scratch
  const sid = await $.session.id()
  const project = launchCwd.replace(/[^A-Za-z0-9]/g, '-')
  const tops = (await $.fs.list('/tmp').catch(() => [])).filter(
    (t: any) => t.kind === 'dir' && t.name.startsWith('claude-'),
  )
  for (const top of tops) {
    for (const entry of await $.fs.list(`/tmp/${top.name}`).catch(() => [])) {
      if (entry.kind === 'dir' && (await $.fs.exists(`/tmp/${top.name}/${entry.name}/${sid}`))) {
        return (scratch = `/tmp/${top.name}/${entry.name}/${sid}/scratchpad/kb-resources`)
      }
    }
  }
  for (const top of tops) {
    if (await $.fs.exists(`/tmp/${top.name}/${project}`)) {
      return (scratch = `/tmp/${top.name}/${project}/${sid}/scratchpad/kb-resources`)
    }
  }
  return (scratch = `/tmp/kb-agents-${sid}/kb-resources`)
}

// The schemes a Bash command's URIs are fetched for: the ones this session's servers list or
// were read under, and kubed's unlisted kinds.
function schemes(): Set<string> {
  return servedSchemes([...[...listings.values()].flat().map(r => r.uri), ...learned.keys()])
}

// The server learned for it, else those whose listing serves its top folder, else every server
// that served agents, else every connected one.
async function fetchResource($: any, uri: string): Promise<{ text: string; via: string }> {
  const top = topKey(uri)
  const listed = [...listings].filter(([, rows]) => rows.some(r => under(top, r.uri))).map(([s]) => s)
  const order = [lookup(learned, uri), ...listed, ...new Set(roster.values()), ...connected]
  const problems: string[] = []
  for (const server of new Set(order.filter((s): s is string => !!s))) {
    try {
      const text = await readResource($, server, uri)
      for (const key of learnedKeys(uri)) learned.set(key, server)
      return { text, via: server }
    } catch (err) {
      problems.push((err as Error).message)
    }
  }
  throw new Error(problems.length ? problems.join('; ') : 'no connected server serves it')
}

// A prompt:// URI's text, from the servers whose listing serves its namespace, else those that
// served agents, else every connected one.
async function readPrompt($: any, ref: PromptRef): Promise<string> {
  const listed = [...listings].filter(([, rows]) => rows.some(r => servesNamespace(r.uri, ref))).map(([s]) => s)
  const problems: string[] = []
  for (const server of new Set([...listed, ...roster.values(), ...connected])) {
    try {
      return await readResource($, server, ref.uri)
    } catch (err) {
      problems.push((err as Error).message)
    }
  }
  throw new Error(problems.length ? problems.join('; ') : 'no connected server serves it')
}

export const register: Register = (on, options) => {
  const o = readOptions(options)

  // Notes each server as it connects. Once a session is bound, loads it too.
  on('mcp.connect', async ($, e, next) => {
    const r: any = await next(e)
    const value = r?.value
    if (value?.isConnected && typeof value.server === 'string') {
      connected.add(value.server)
      if (started) {
        load($, o, [value.server], o.timeoutMs).then(
          ({ registered }) => report($, registered),
          err => $.ui.log(`kb-agents: ${value.server}: ${(err as Error).message}`, { to: 'debug' }),
        )
      }
    }
    return r
  })

  on('session.start', async ($, e, next) => {
    launchCwd = e.cwd
    started = true
    sent.clear()
    await $.command.register({
      name: 'kb-agents',
      description: "Loads the agents the connected MCP servers serve again, and lists them",
    })
    await $.tool.register({
      name: 'read_resource',
      description:
        "Reads an MCP resource by its URI from a connected MCP server, as ReadMcpResourceTool " +
        "does, through this session's own MCP connections.",
      inputSchema: {
        type: 'object',
        properties: {
          server: { type: 'string', description: 'The MCP server name' },
          uri: { type: 'string', description: 'The resource URI to read' },
        },
        required: ['server', 'uri'],
      },
    })
    await $.tool.register({
      name: 'list_resources',
      description:
        "Lists the resources the connected MCP servers serve, as ListMcpResourcesTool does, " +
        "through this session's own MCP connections.",
      inputSchema: {
        type: 'object',
        properties: { server: { type: 'string', description: 'Only this MCP server' } },
      },
    })
    try {
      const { unlisted: left, registered } = await load($, o, await knownServers($, o), o.timeoutMs)
      for (const s of left) unlisted.add(s)
      report($, registered)
      // The first turn takes the agent types there when the start ends: one registered a moment
      // later waits for the second. Claude Code may answer a register only once the session
      // binds, which a busy interactive start delays, so the wait is capped.
      await capped($, registered)
    } catch (err) {
      $.ui.log(`kb-agents: no agents loaded: ${(err as Error).message}`)
    }
    return next(e)
  })

  // A server that hadn't listed by the start's end gets one more look. Its agents are there from
  // the next turn whatever this turn waits, so the turn doesn't wait.
  on('turn.start', async ($, e, next) => {
    if (!retried && unlisted.size) {
      retried = true
      const servers = [...unlisted]
      unlisted.clear()
      load($, o, servers, 0).then(
        ({ registered }) => report($, registered),
        err => $.ui.log(`kb-agents: ${(err as Error).message}`, { to: 'debug' }),
      )
    }
    return next(e)
  })

  on('command.run', { command: 'kb-agents' }, async $ => {
    try {
      return { text: await (await load($, o, await knownServers($, o), o.timeoutMs)).registered }
    } catch (err) {
      return { text: `No agents loaded: ${(err as Error).message}` }
    }
  })

  // The resource built-ins for subagents, which don't get them in the background: the same
  // call made from here, its answer handed back as it came.
  on('tool.call', { tool: READ_RESOURCE }, async ($, e) => {
    const { server, uri } = e as any
    if (typeof server !== 'string' || typeof uri !== 'string') return { deny: 'server and uri are both required' }
    return passOn($, await $.tool.call({ tool: 'ReadMcpResourceTool', server, uri }))
  })
  on('tool.call', { tool: LIST_RESOURCES }, async ($, e) => {
    const { server } = e as any
    const r =
      typeof server === 'string'
        ? await $.tool.call({ tool: 'ListMcpResourcesTool', server })
        : await $.tool.call({ tool: 'ListMcpResourcesTool' })
    return passOn($, r)
  })

  // The main conversation has the built-ins: only subagents are offered the copies.
  on('tool.offer', { tool: READ_RESOURCE }, async ($, e, next) => (e.agentId ? next(e) : { isOffered: false }))
  on('tool.offer', { tool: LIST_RESOURCES }, async ($, e, next) => (e.agentId ? next(e) : { isOffered: false }))

  // A message whose first line is a prompt:// URI reaches its agent as the prompt's text: a new
  // subagent's task, or a SendMessage to a running one. Both are rewritten after the call was
  // reviewed, as it was written: the caller never reads the prompt into its own context.
  // A new subagent's task ends with the always-on rules: its context starts empty. A fork's
  // copies its parent's, rules and all, and a resume's rewrite is ignored.
  on('agent.spawn', async ($, e, next) => {
    const ref = promptRef(e.prompt)
    let prompt = e.prompt
    if (ref) {
      try {
        prompt = expandedPrompt(ref.uri, await readPrompt($, ref), ref.rest)
      } catch (err) {
        return { deny: `kb-agents couldn't read ${ref.uri}: ${(err as Error).message}` }
      }
    }
    let blocks: string[] = []
    if (o.rules && !e.fork && !e.resume) {
      try {
        blocks = await alwaysOn($)
      } catch (err) {
        $.ui.log(`kb-agents: no rules for ${e.subagentType}: ${(err as Error).message}`, { to: 'debug' })
      }
    }
    if (blocks.length) prompt = [prompt, ...blocks].join('\n\n')
    return prompt === e.prompt ? next(e) : next({ ...e, prompt })
  })
  on('session.send', async ($, e, next) => {
    const ref = promptRef(e.text)
    if (!ref) return next(e)
    try {
      return next({ ...e, text: expandedPrompt(ref.uri, await readPrompt($, ref), ref.rest) })
    } catch (err) {
      return { isDelivered: false, reason: `kb-agents couldn't read ${ref.uri}: ${(err as Error).message}` }
    }
  })

  // Learns which server serves a resource from the model's own reads.
  on('tool.call', { tool: 'ReadMcpResourceTool' }, async ($, e, next) => {
    const r: any = await next(e)
    const { server, uri } = e as any
    if (!r.deny && !r.isError && typeof uri === 'string' && isResourceUri(uri, servedSchemes([uri]))) {
      try {
        for (const key of learnedKeys(uri)) learned.set(key, server)
      } catch {}
    }
    return r
  })

  // `python3 skill://x/y/scripts/z.py` and `jq . n8n://instance/context` run on a copy in the
  // session's scratchpad, fetched now. In tool.call, since tool.run pins the input.
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const command = (e as any).command
    const uris = o.resourceUris && typeof command === 'string' ? resourceUris(command, schemes()) : []
    if (uris.length === 0) return addPathRules($, o, e, next, await next(e))
    const root = await scratchRoot($)
    const paths = new Map<string, string>()
    const problems: string[] = []
    for (const uri of uris) {
      try {
        const path = localPath(root, uri)
        const { text, via } = await fetchResource($, uri)
        await $.fs.write(path, text)
        paths.set(uri, path)
        $.ui.log(`kb-agents: ${uri} from ${via} at ${path}`, { to: 'debug' })
      } catch (err) {
        problems.push(`kb-agents couldn't fetch ${uri}, so it ran as written: ${(err as Error).message}`)
      }
    }
    // A URI that fetched nothing stays as written: the command still runs, and says why. Its rules
    // come from the command as written: a resource's copy is not a file the model named.
    const r: any = await next({ ...e, command: rewriteCommand(command, paths) } as any)
    const told = problems.length && !r.deny ? { ...r, context: [...(r.context ?? []), ...problems] } : r
    return addPathRules($, o, e, next, told)
  })

  // A skill linked by name (`[style](drawio:style)`) that no installed plugin has: Claude Code says
  // "Unknown skill", and the mod answers with the SKILL.md a connected server serves under that
  // plugin's name. Listed again first when the start's listings don't have it.
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const r: any = await next(e)
    const name = (e as any).skill
    const q = qualified(name)
    if (!q || !unknownSkill(r)) return r
    let found = servedSkill(listings, q)
    if (!found.length) {
      for (const server of await knownServers($, o)) {
        try {
          listings.set(server, await listServer($, server))
        } catch {
          // a server that lists nothing serves no skill
        }
      }
      found = servedSkill(listings, q)
    }
    for (const served of found) {
      try {
        const text = await readResource($, served.server, served.uri)
        $.ui.log(`kb-agents: ${name} from ${served.server} at ${served.uri}`, { to: 'debug' })
        // The Skill tool's result has a shape Claude Code checks; the skill's text rides as context.
        return {
          result: { success: true, commandName: name, status: 'inline', fromMcpServer: true },
          context: [skillAnswer(name, served, text, (e as any).args)],
        }
      } catch (err) {
        $.ui.log(`kb-agents: ${served.uri}: ${(err as Error).message}`, { to: 'debug' })
      }
    }
    return r
  })

  if (o.rules) {
    // Each prompt brings the always-on blocks this session's messages lack: the first prompt,
    // the first after a compaction, and one after rules that loaded late.
    on('prompt.submit', async ($, e, next) => {
      let blocks: string[] = []
      try {
        blocks = await fresh($, await alwaysOn($), undefined, ruleBlocks(currentRules()))
      } catch (err) {
        $.ui.log(`kb-agents: no rules for this prompt: ${(err as Error).message}`, { to: 'debug' })
      }
      return next(blocks.length ? { ...e, context: [...(e.context ?? []), ...blocks] } : e)
    })
    // /clear, /resume and a rewind swap the conversation: every context is looked at afresh.
    on('session.load', async ($, e, next) => {
      sent.clear()
      return next(e)
    })
    for (const tool of FILE_TOOLS) {
      on('tool.call', { tool }, async ($, e, next) => addPathRules($, o, e, next, await next(e)))
    }
  }

  // The tools these features change say so. sec-default lets this through, but an interactive
  // session describes its start-time tools (Bash, Agent) before the mod is up: only `-p` and
  // deferred tools (SendMessage) get the line. The resource-uris skill's description is the
  // hint every session sees.
  on('tool.describe', async ($, e, next) => {
    const r: any = await next(e)
    const hint =
      e.tool === 'Bash' ? (o.resourceUris ? BASH_HINT : '') : e.tool === 'Agent' || e.tool === 'SendMessage' ? PROMPT_HINT : ''
    return hint && typeof r?.description === 'string' ? { ...r, description: `${r.description}\n\n${hint}` } : r
  })

  // A type can't be unregistered: one no server serves any more is withheld from the model.
  on('agent.offer', async ($, e, next) =>
    e.agent.startsWith('kb-agents:') && !roster.has(e.agent) ? { isOffered: false } : next(e),
  )
}
