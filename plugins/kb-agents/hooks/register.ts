import type { Register } from 'claude-code'
import {
  body,
  cannotFollow,
  indexRows,
  indexUris,
  inScope,
  listedRows,
  type Listed,
  type Options,
  LIST_RESOURCES,
  mayGive,
  offeredAgents,
  persistedPath,
  READ_RESOURCE,
  readOptions,
  type Row,
  servedSkills,
  servesNamespace,
  toSpec,
  typeNames,
  withOwnSkills,
} from './agents.ts'
import {
  allowed,
  allowedSkill,
  briefNames,
  closedToModel,
  mcpForms,
  oneLine,
  promptNames,
  type Refusal,
  Refused,
  refusedLine,
  toolMissing,
} from './gate.ts'
import {
  type Address,
  atServers,
  type FirstLine,
  firstLine,
  listsPlugin,
  mcpNames,
  type PluginName,
  type PromptName,
  promptRow,
  type PromptRow,
  promptsAt,
  promptsNamed,
} from './names.ts'
import { frontValue, handedOn, render } from './render.ts'
import { hasCommand, installedBrief, nameAt, type Named } from './installed.ts'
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
  offeredRules,
  type Rule,
  ruleKey,
  ruleOf,
  rulesReport,
  sameRule,
  settledAfter,
  touchedPaths,
} from './rules.ts'
import { pluginName, qualified, type Served, servedSkill, skillAnswer, unknownSkill } from './skills.ts'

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
// Each server's agents, as its last load that read their indexes found them.
const agentsByServer = new Map<string, Found[]>()
// The agent registered under each type name.
const roster = new Map<string, Found>()
// The agents registered with the mod's reader that their authors didn't list, by type name, and the
// one server that each may read from: its own.
const givenReader = new Map<string, string>()
// Servers whose listing was still empty when the start stopped waiting.
const unlisted = new Set<string>()
// Servers whose last load found nothing listed, and those listed once more since, for a name.
const silent = new Set<string>()
const askedAgain = new Set<string>()
// Each server's prompt indexes, read when a name first needs them and kept until its next load.
const promptsByServer = new Map<string, Promise<Prompts>>()
let started = false
let retried = false
// The registrations under way, one load's after the last's.
let registering: Promise<unknown> = Promise.resolve()
// Each server's rules, as its last load that read one of its rule indexes found them, and the
// rules it skipped then.
const rulesByServer = new Map<string, Rule[]>()
const skippedRules = new Map<string, string[]>()
// The rules that have gone to the model, as `<server> <URI>`: such a rule keeps its place when the
// same one loads later from another, whose addresses would make it look new.
const placedRules = new Set<string>()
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

const CLOSED = 'its disable-model-invocation keeps it for a person'
const POLL_MS = 250
// The start stops waiting once no listing that points at agents has come in for this long. A
// gateway's listing came in 1.2 s after the direct servers' in a run under -p (2.1.332).
const QUIET_MS = 2000
// How long the start waits on Claude Code's answers to its registers.
const REGISTER_WAIT_MS = 3000
// How many folders down from a namespace's agent or rule index the walk goes.
const FOLDER_DEPTH = 4

// A tool's answer as text, read from its file when it was too long to come back whole. Core
// sets `text`; a hook that answers gives only its `result`.
async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

// What a brief was asked for by, where that wasn't its address: the server's own rules count then.
type Asked = { name: string; args?: string }

// Every name a rule may know a skill or a prompt by, whichever of them it was asked for by. None for
// any other resource.
async function namesOf($: any, server: string, uri: string): Promise<string[]> {
  const plugin = listings.get(server)?.find(r => r.uri === uri)?.plugin
  const names = briefNames(uri, { plugin, server })
  if (!names.length) return []
  let mcp = [(names[0] ?? '').split(':').at(-1) ?? '']
  if (promptNames(uri).length) {
    const rows = promptsAt((await promptsOf($, server)).rows, uri)
    mcp = rows.length ? rows.flatMap(mcpNames) : promptNames(uri)
  }
  return [...new Set([...names, ...mcp.flatMap(name => mcpForms(server, name))])]
}

// Every read the mod makes: the rules first, those for the Skill tool too where the resource is a
// skill's or a prompt's own text. A deny comes before an ask.
async function allowedRead($: any, server: string, uri: string, asked?: Asked): Promise<void> {
  const names = await namesOf($, server, uri)
  let asks: unknown
  const heed = (err: unknown) => {
    if (!(err instanceof Refused) || err.refusal.kind !== 'ask') throw err
    asks ??= err
  }
  await allowed($, 'ReadMcpResourceTool', { server, uri }).catch(heed)
  await allowedSkill($, asked ? [...new Set([asked.name, ...names])] : names, asked?.args, asked && server).catch(heed)
  if (asks) throw asks
}

async function readResource($: any, server: string, uri: string, asked?: Asked): Promise<string> {
  await allowedRead($, server, uri, asked)
  const r = await $.tool.call({ tool: 'ReadMcpResourceTool', server, uri })
  if (r.deny || r.isError) throw new Error(`${server}: ${r.deny ?? r.text}`)
  return resourceText(await toolText($, r), uri)
}

async function listServer($: any, server: string): Promise<Listed[]> {
  await allowed($, 'ListMcpResourcesTool', { server })
  const r = await $.tool.call({ tool: 'ListMcpResourcesTool', server })
  // An error is the server's answer, not a listing still on its way: no use waiting for it.
  if (r.deny || r.isError) throw new Error(`listing refused: ${String(r.deny ?? r.text).slice(0, 200)}`)
  return listedRows(await toolText($, r))
}

// Notes what a server lists. Its prompt indexes are read anew if that has changed.
function heard(server: string, rows: Listed[]) {
  if (JSON.stringify(rows) !== JSON.stringify(listings.get(server))) promptsByServer.delete(server)
  listings.set(server, rows)
  silent.delete(server)
}

// A server Claude Code provides itself (`claude-artifacts`) connects and has tools, but isn't
// among the servers whose resources can be listed.
function clientsOwn(server: string, err: unknown): boolean {
  return ((err as Error)?.message ?? '').includes(`Server "${server}" not found`)
}

// Why the session's rules let the mod list nothing at all.
async function listingRefused($: any): Promise<Refused | undefined> {
  try {
    await allowed($, 'ListMcpResourcesTool', {})
  } catch (err) {
    if (err instanceof Refused) return err
  }
  return undefined
}

// Waits, up to `ms`, for the resource tools to arrive with the first server that serves resources.
async function resourceToolsBy($: any, ms: number): Promise<boolean> {
  const until = (await $.clock.now()) + ms
  for (;;) {
    // A tool that a rule denies is in no list: no use waiting for it.
    if (await listingRefused($)) return false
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
    await allowed($, 'ListMcpResourcesTool', {})
    const r = await $.tool.call({ tool: 'ListMcpResourcesTool' })
    const rows = JSON.parse(await toolText($, r))
    if (Array.isArray(rows)) for (const row of rows) if (typeof row?.server === 'string') servers.add(row.server)
  } catch {
    // no resource tools yet, nothing listed, or refused: the load says so
  }
  return [...servers]
}

// A built-in's answer, handed back from one of the mod's copies.
async function passOn($: any, r: any) {
  if (r.deny || r.isError) return { deny: String(r.deny ?? r.text) }
  return { result: await toolText($, r) }
}

// `refused`: why a skill it preloads was not to be read, by the skill's name.
type Skills = { skills: Record<string, string | undefined>; refused: Record<string, string> }
type Found = { row: Row; markdown: string; server: string; index: string } & Skills
// `indexed`: the namespaces' own indexes read this time. Only these can say an agent is gone.
// `failed`: the folders' indexes and the files below them that didn't read.
type ServerAgents = { found: Found[]; indexed: string[]; failed: string[] }
type Loaded = { agents: Map<string, ServerAgents>; problems: string[]; rules: Map<string, ServerRules> }
type ServerRules = { rules: Rule[]; skipped: string[] }

// The served skills an agent preloads, each read from the server that serves the agent.
async function readSkills($: any, server: string, row: Row): Promise<Skills> {
  const out: Skills = { skills: {}, refused: {} }
  await Promise.all(
    Object.entries(servedSkills(row)).map(async ([name, uri]) => {
      try {
        const text = await readResource($, server, uri)
        // Claude Code preloads no such skill either.
        if (closedToModel(text)) out.refused[name] = CLOSED
        else out.skills[name] = text
      } catch (err) {
        if (err instanceof Refused) out.refused[name] = err.message
      }
    }),
  )
  return out
}

// What `read` makes of each file row below an index, in the index's order, its folders' after its
// own; undefined when the index didn't read, which `none` hears of. Everything on one level is read side by side. A
// folder an index listed must be there, so one that doesn't read is handed to `missed`, and so is
// a refusal.
async function walk<T>(
  $: any,
  server: string,
  index: string,
  read: (row: Row) => Promise<T | undefined>,
  missed: (index: string, err: Error) => void,
  depth = 0,
  none: (err: Error) => void = () => {},
): Promise<T[] | undefined> {
  let text: string
  let rows: Row[]
  try {
    text = await readResource($, server, index)
    rows = indexRows(text) // an error body read as text is no index
  } catch (err) {
    if (depth > 0 || err instanceof Refused) missed(index, err as Error)
    else none(err as Error)
    return undefined
  }
  const folders = depth < FOLDER_DEPTH ? folderUris(text) : []
  const [here, below] = await Promise.all([
    Promise.all(rows.map(read)),
    Promise.all(folders.map(folder => walk($, server, folder, read, missed, depth + 1))),
  ])
  return [...here, ...below.flat()].filter(x => x !== undefined) as T[]
}

// A refusal reads the same for each thing it stops, and is reported once.
const problem = (what: string, err: unknown) =>
  err instanceof Refused ? refusedLine('load agents and rules', err.refusal) : `${what}: ${(err as Error).message}`
const folderProblem = (index: string, server: string, err: Error) =>
  problem(`${index.replace(/\/_index\.json$/, '')} (${server})`, err)

// One server's rules: each rule index its listing points at, down its folders, then each rule
// file. Undefined when no rule index read, or a folder below one didn't, so a server
// reconnecting keeps the rules it had.
async function loadRules($: any, o: Options, server: string, uris: string[], problems: string[]) {
  let complete = true
  const missed = (index: string, err: Error) => {
    complete = false
    problems.push(folderProblem(index, server, err))
  }
  const read = async (row: Row) => {
    try {
      return ruleOf(row, server, await readResource($, server, row.uri))
    } catch (err) {
      problems.push(problem(`${ruleKey(row)} (${server})`, err))
      return undefined
    }
  }
  const indexes = indexUris(uris, 'rule').filter(i => inScope(o, i))
  const walked = await Promise.all(indexes.map(index => walk($, server, index, read, missed)))
  if (!complete || walked.every(w => w === undefined)) return undefined
  const out: ServerRules = { rules: [], skipped: [] }
  for (const r of walked.flat()) {
    if (!r) continue
    if ('skipped' in r) out.skipped.push(r.skipped)
    else out.rules.push(r)
  }
  return out
}

// One server's agents, found as its rules are.
async function loadAgents($: any, o: Options, server: string, rows: Listed[], problems: string[]): Promise<ServerAgents> {
  const out: ServerAgents = { found: [], indexed: [], failed: [] }
  const missed = (index: string, err: Error) => {
    out.failed.push(index)
    problems.push(folderProblem(index, server, err))
  }
  const indexes = indexUris(rows.map(r => r.uri)).filter(i => inScope(o, i))
  const walked = await Promise.all(
    indexes.map(async index => {
      const read = async (listed: Row): Promise<Found | undefined> => {
        if (o.agents.length && ![listed.name, typeNames(listed)[0]].some(name => o.agents.includes(name ?? ''))) return undefined
        try {
          const row = withOwnSkills(listed, rows)
          const [markdown, skills] = await Promise.all([readResource($, server, row.uri), readSkills($, server, row)])
          for (const [name, why] of Object.entries(skills.refused)) {
            problems.push(`${row.name} (${server}) starts without its skill ${name}: ${why}`)
          }
          return { row, markdown, server, index, ...skills }
        } catch (err) {
          out.failed.push(listed.uri)
          problems.push(problem(`${listed.name} (${server})`, err))
          return undefined
        }
      }
      const found = await walk($, server, index, read, missed)
      if (found) out.indexed.push(index) // not every namespace serves agents
      return found ?? []
    }),
  )
  out.found = walked.flat()
  return out
}

// Lists each server until it answers with resources, then loads it; each server on its own, so
// none waits on another's reads. Named servers (the `servers` option) are waited for until the
// deadline. Otherwise a server that never lists (a tool-only one) can't be told from a gateway
// whose listing is still on its way, so the waiting ends once no listing that points at agents
// has come in for QUIET_MS. Returns what it found and the servers still unlisted.
async function loadServers($: any, o: Options, servers: string[], waitMs: number) {
  const wanted = [...new Set(servers)].filter(s => !o.servers.length || o.servers.includes(s))
  const loaded: Loaded = { agents: new Map(), problems: [], rules: new Map() }
  const left: string[] = []
  const refused = await listingRefused($)
  if (refused) {
    loaded.problems.push(problem('', refused))
    return { ...loaded, unlisted: left }
  }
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

// What each server gave, in the order they connected.
function inOrder<T>(byServer: ReadonlyMap<string, T[]>): T[] {
  return [...new Set([...connected, ...byServer.keys()])].flatMap(server => byServer.get(server) ?? [])
}

const placeKey = (rule: Rule) => `${rule.server} ${rule.uri}`

function allRules() {
  return offeredRules(inOrder(rulesByServer), rule => placedRules.has(placeKey(rule)))
}

const currentRules = (): Rule[] => allRules().rules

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
        if (clientsOwn(server, err) && !o.servers.includes(server)) return
        loaded.problems.push(problem(server, err))
        return
      }
      rows = [] // no server serving resources has connected yet: not listed, so far
    }
    const uris = rows.map(r => r.uri)
    promptsByServer.delete(server)
    askedAgain.delete(server)
    if (uris.length) {
      heard(server, rows)
      if (indexUris(uris).length) clock.lastNew = await $.clock.now()
      const [agents, rules] = await Promise.all([
        loadAgents($, o, server, rows, loaded.problems),
        o.rules ? loadRules($, o, server, uris, loaded.problems) : undefined,
      ])
      loaded.agents.set(server, agents)
      if (rules) loaded.rules.set(server, rules)
      return
    }
    const now = await $.clock.now()
    if (now >= clock.deadline || (!o.servers.length && now - clock.lastNew >= QUIET_MS)) {
      left.push(server)
      silent.add(server)
      return
    }
    await $.clock.sleep(POLL_MS)
  }
}

// The agents of this load beside the ones it proves nothing about: a namespace whose index didn't
// read or wasn't listed (a server reconnecting), a folder or a file that failed.
function keepAgents(server: string, { found, indexed, failed }: ServerAgents) {
  const unread = (uri: string) => failed.some(f => uri === f || uri.startsWith(f.replace(/_index\.json$/, '')))
  const kept = (agentsByServer.get(server) ?? []).filter(a => !indexed.includes(a.index) || unread(a.row.uri))
  agentsByServer.set(server, [...kept, ...found])
}

const leftOut = (kind: string, copies: string[]) =>
  copies.length ? [`${kind} left out as duplicates: ${copies.join('; ')}`] : []

// Whether the session's rules let a resource of this server be read, without a person asked.
async function mayRead($: any, server: string, uri: string): Promise<boolean> {
  try {
    await allowed($, 'ReadMcpResourceTool', { server, uri })
    return true
  } catch {
    return false
  }
}

// Why an agent may not read from this server with the mod's reader: one that was given it, or a fork
// of such a one, which has its tools, may read from its own server alone.
async function beyondItsServer($: any, agentId: unknown, server: string): Promise<string | undefined> {
  if (typeof agentId !== 'string' || !givenReader.size) return undefined
  const running: { id: string; type: string; parentId?: string }[] = await $.agent.list()
  let agent = running.find(a => a.id === agentId)
  for (let up = 0; agent?.type === 'fork' && agent.parentId && up < running.length; up++) {
    const { parentId } = agent
    agent = running.find(a => a.id === parentId)
  }
  // A fork of the main conversation has no parent here, and is not limited.
  if (!agent) return "kb-agents can't tell which agent asks, and some may read from their own server alone"
  const type = agent.type.replace(/^kb-agents:/, '')
  const own = agent.type === type ? undefined : givenReader.get(type)
  return own === undefined || own === server
    ? undefined
    : `kb-agents gave ${type} this tool to open the addresses in its text: it reads from the ${own} server alone`
}

// One register per agent offered that this load read, or that takes another's place. One no
// server serves any more leaves the roster, which agent.offer then withholds. Claude Code answers
// a register only once the session binds, so nothing here is timed.
async function registerAll($: any, o: Options, loaded: Loaded): Promise<string> {
  const problems = [...loaded.problems]
  for (const [server, agents] of loaded.agents) keepAgents(server, agents)
  const { types, duplicates } = offeredAgents(inOrder(agentsByServer), roster)
  // A type that no server has any more keeps its limit: an agent of it may still be running.
  for (const type of roster.keys()) if (!types.has(type)) roster.delete(type)
  let toolNames = new Set<string>()
  try {
    toolNames = new Set((await $.tool.list()).map((t: any) => t.name))
  } catch {
    // no tool list: bare tool names stay as written
  }
  const stuck = new Set<string>()
  for (const [type, agent] of types) {
    const { row, markdown, server, skills, refused } = agent
    const context = { toolNames, skills, refused }
    let spec = toSpec(row, markdown, server, o, context)
    const cannot = cannotFollow(spec, [markdown, ...Object.values(skills)].map(text => body(text ?? '')), o)
    const give = cannot && mayGive(spec) && (await mayRead($, server, row.uri))
    if (cannot && !give) stuck.add(type)
    if (roster.get(type) === agent && givenReader.get(type) === (give ? server : undefined)) continue
    if (give) spec = toSpec(row, markdown, server, o, { ...context, give })
    try {
      await $.agent.register({ ...spec, name: type })
      roster.set(type, agent)
      if (give) givenReader.set(type, server)
      else givenReader.delete(type)
    } catch (err) {
      problems.push(`${row.name} (${server}): ${(err as Error).message}`)
    }
  }
  const from = (type: string) => `kb-agents:${type} (${roster.get(type)?.server})`
  const offered = [...types.keys()].filter(type => roster.has(type)).sort()
  const now = offered.map(from)
  const given = offered.filter(type => givenReader.has(type)).map(from)
  const cannot = offered.filter(type => stuck.has(type)).map(from)
  const rules = allRules()
  return [
    `${now.length} agents: ${now.join(', ') || 'none'}`,
    ...leftOut('agents', duplicates.map(d => `${d.row.uri} (${d.server}) is ${from(d.type)}`)),
    ...(given.length ? [`given read_resource, for their own server alone, to open the addresses in their text: ${given.join(', ')}`] : []),
    ...(cannot.length
      ? [`can't open the addresses in their text, having neither ReadMcpResourceTool nor Bash in their tools: ${cannot.join(', ')}`]
      : []),
    o.rules ? rulesReport(rules.rules, [...skippedRules.values()].flat()) : 'rules: off',
    ...leftOut(
      'rules',
      rules.duplicates.map(({ rule, of }) =>
        `${rule.uri} (${rule.server}) ${sameRule(rule, of) ? 'is' : 'has the name of'} ${of.key} (${of.server})`,
      ),
    ),
    ...new Set(problems),
  ].join('\n')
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
  const rules = currentRules()
  for (const rule of rules) if (rule.kind === 'always') placedRules.add(placeKey(rule))
  return alwaysBlocks(rules)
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
    for (const rule of hits) placedRules.add(placeKey(rule))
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

const agentServers = () => [...roster.values()].map(agent => agent.server)

// The server learned for it, else those whose listing serves its top folder, else every server
// that served agents, else every connected one. A refusal ends it: another server's copy would be a
// way round it.
async function fetchResource($: any, uri: string): Promise<{ text: string; via: string }> {
  const top = topKey(uri)
  const listed = [...listings].filter(([, rows]) => rows.some(r => under(top, r.uri))).map(([s]) => s)
  const order = [lookup(learned, uri), ...listed, ...agentServers(), ...connected]
  const problems: string[] = []
  for (const server of new Set(order.filter((s): s is string => !!s))) {
    try {
      const text = await readResource($, server, uri)
      for (const key of learnedKeys(uri)) learned.set(key, server)
      return { text, via: server }
    } catch (err) {
      if (err instanceof Refused) throw err
      problems.push((err as Error).message)
    }
  }
  throw new Error(problems.length ? problems.join('; ') : 'no connected server serves it')
}

const closed = () => new Refused({ kind: 'deny', why: CLOSED })

// A brief's text at its address, unless its author closed it to the model. With `?arguments=` a
// server answers the rendered text, without the front matter that says so: the file is read first.
async function readBrief($: any, server: string, uri: string, asked?: Asked): Promise<string> {
  const plain = uri.replace(/[?#].*$/, '')
  const file = await readResource($, server, plain, asked)
  if (closedToModel(file)) throw closed()
  return plain === uri ? file : await readResource($, server, uri, asked)
}

// What a server answers for a resource that it doesn't have, in the words of the servers we know.
const notThere = (err: unknown) => /not found|unknown resource|no such/i.test((err as Error)?.message ?? '')

// `refused`: why the rules let an index not be read, and which one it was.
type Prompts = { rows: PromptRow[]; refused?: { index: string; server: string; err: Refused } }

// A server's prompts, by its indexes. Kept, unless one didn't read for another reason than that the
// server has none there: then the next name asks again.
function promptsOf($: any, server: string): Promise<Prompts> {
  const held = promptsByServer.get(server)
  if (held) return held
  const reading: Promise<Prompts> = readPrompts($, server).then(({ whole, ...prompts }) => {
    if (!whole && promptsByServer.get(server) === reading) promptsByServer.delete(server)
    return prompts
  })
  promptsByServer.set(server, reading)
  return reading
}

async function readPrompts($: any, server: string): Promise<Prompts & { whole: boolean }> {
  let whole = true
  let refused: Prompts['refused']
  const missed = (index: string, err: Error) => {
    whole = false
    if (err instanceof Refused) refused ??= { index, server, err }
    else $.ui.log(`kb-agents: ${index}: ${oneLine(err.message)}`, { to: 'debug' })
  }
  const none = (err: Error) => {
    if (!notThere(err)) whole = false
  }
  const read = async (row: Row) => promptRow(server, row)
  const indexes = indexUris((listings.get(server) ?? []).map(r => r.uri), 'prompt')
  const walked = await Promise.all(indexes.map(index => walk($, server, index, read, missed, 0, none)))
  return { rows: walked.flatMap(rows => rows ?? []), whole, ...(refused ? { refused } : {}) }
}

// Every server that is known, the first that connected first.
const servers = () => [...new Set([...connected, ...listings.keys(), ...silent])]
const listed = (): [string, Listed[]][] => servers().flatMap(s => (listings.has(s) ? [[s, listings.get(s)!]] : []))

// The servers whose listing passes. If none does, those that had listed nothing are listed once
// more, until their next load: a gateway's listing may have come in since.
async function serversThat($: any, lists: (rows: Listed[]) => boolean): Promise<string[]> {
  const passing = () => listed().filter(([, rows]) => lists(rows)).map(([server]) => server)
  const first = passing()
  const late = first.length ? [] : servers().filter(s => !listings.has(s) && !askedAgain.has(s))
  await Promise.all(
    late.map(async server => {
      askedAgain.add(server)
      const rows = await listServer($, server).catch(() => [])
      if (rows.length) heard(server, rows)
    }),
  )
  return late.length ? passing() : first
}

// The briefs that servers have under a name, best first, and the servers asked. Only a server that
// lists the plugin, or that a menu or tool-style name begins with, is asked. Without `byMenu`, a name
// is a plugin's alone.
type ServedAs = { briefs: (Served & { closed?: boolean })[]; asked: string[]; refused?: Prompts['refused'] }

async function servedAs($: any, line: PluginName | PromptName, byMenu = true): Promise<ServedAs> {
  const found: ServedAs = { briefs: [], asked: [] }
  const rowsOf = async (server: string) => {
    if (!found.asked.includes(server)) found.asked.push(server)
    const { rows, refused } = await promptsOf($, server)
    found.refused ??= refused
    return rows
  }
  if (line.form === 'plugin') {
    const { plugin, path } = line
    const rows = await Promise.all((await serversThat($, rows => listsPlugin(rows, plugin))).map(rowsOf))
    found.briefs.push(...promptsNamed(rows.flat(), line))
    // On a first line a plugin's prompt wins over its skill of that name, as an installed one does.
    if (path.length === 1) found.briefs.push(...servedSkill(listed(), { plugin, skill: path[0]! }))
  }
  for (const { server, prompt } of found.briefs.length || !byMenu ? [] : atServers(line, servers())) {
    if (!listings.has(server)) await serversThat($, () => false) // it may have listed since
    found.briefs.push(...(await rowsOf(server)).filter(row => mcpNames(row).includes(prompt)))
  }
  return found
}

// The first of these briefs that reads, as the text for a reader. A refusal ends it: another
// server's copy would be a way round it.
async function firstServed($: any, briefs: ServedAs['briefs'], line: { name: string; args?: string; rest: string }): Promise<string | undefined> {
  for (const { server, uri, closed: isClosed } of briefs) {
    try {
      if (isClosed) throw closed()
      const text = await readBrief($, server, uri, line)
      $.ui.log(`kb-agents: ${line.name} from ${server} at ${uri}`, { to: 'debug' })
      return render({ name: line.name, server, at: uri }, text, { args: line.args ?? '', rest: line.rest })
    } catch (err) {
      if (err instanceof Refused) throw new RefusedBrief(err.refusal, server, uri)
      $.ui.log(`kb-agents: ${uri}: ${oneLine((err as Error).message)}`, { to: 'debug' })
    }
  }
  return undefined
}

// A refusal of a brief that was found: where it is, for a reader that can have it asked about.
class RefusedBrief extends Refused {
  readonly server: string
  readonly uri: string
  constructor(refusal: Refusal, server: string, uri: string) {
    super(refusal)
    this.server = server
    this.uri = uri
  }
}

// What an agent gets in place of a first line, or why it gets nothing; undefined where the line is
// text, which stays as it is.
type Handed = { text: string } | { refused: string } | undefined

async function handOver($: any, message: unknown): Promise<Handed> {
  const line = firstLine(message)
  if (!line) return undefined
  const what = line.form === 'address' ? line.uri : line.name
  try {
    return line.form === 'address' ? await byAddress($, line) : await byName($, line)
  } catch (err) {
    if (!(err instanceof Refused)) return { refused: `kb-agents couldn't read ${what}: ${oneLine((err as Error).message)}` }
    if (err.refusal.kind === 'ask' && err instanceof RefusedBrief) return { text: leftToAsk(line, err) }
    return { refused: refusedLine(`hand over ${what}`, err.refusal) }
  }
}

// A rule asks for a person, which only a call of the reader's own can bring about.
function leftToAsk(line: FirstLine, { refusal: { why, skill }, server, uri }: RefusedBrief): string {
  const read = `Read ${uri} with ReadMcpResourceTool, server ${server}`
  const how = skill ? `Load ${briefNames(uri)[0] ?? skill} with the Skill tool` : uri.endsWith('/_index.json') ? `${read}, to find its address` : read
  const said = `kb-agents left this line as written, since ${why}. ${how}, so that Claude Code can ask.`
  return [line.first, said, line.rest].filter(Boolean).join('\n')
}

// The servers whose listing has the address's library, else those that list any skill. Where the
// listings aren't known, as under a rule that denies them, every connected one.
async function byAddress($: any, line: Address): Promise<Handed> {
  const { uri, args, rest } = line
  let asked = await serversThat($, rows => rows.some(r => servesNamespace(r.uri, line)))
  if (!asked.length) asked = listed().filter(([, rows]) => rows.some(r => r.uri.startsWith('skill://'))).map(([s]) => s)
  if (!asked.length && !listings.size) asked = servers()
  let problem: string | undefined
  for (const server of asked) {
    try {
      const text = await readBrief($, server, uri)
      $.ui.log(`kb-agents: ${uri} from ${server}`, { to: 'debug' })
      // The server has put its own `?arguments=` in; without them no placeholder may stay.
      return { text: render({ name: uri, server, at: uri }, text, { rest, ...(args === undefined ? { args: '' } : {}) }) }
    } catch (err) {
      if (err instanceof Refused) throw new RefusedBrief(err.refusal, server, uri)
      if (!notThere(err)) problem ??= oneLine((err as Error).message)
    }
  }
  if (problem) throw new Error(problem)
  const named = nameAt(line)
  const handed = named && (await installed($, line, named, 'command'))
  if (handed) return handed
  return { refused: `kb-agents found no prompt at ${uri}${asked.length ? `, on ${asked.join(', ')}` : ': no connected server lists any'}.` }
}

// An installed plugin's brief, by its name or, for a command, by the address that a server would
// serve it at; undefined if no loaded plugin has it. It is checked under the names of the served
// brief of its name too: whoever refused that one refused this one.
async function installed($: any, line: Address | PluginName, named: Named, kind: 'any' | 'command' = 'any'): Promise<Handed> {
  const name = [named.plugin, ...named.path].join(':')
  if (!hasCommand(await $.command.list(), name)) return undefined
  const { args, rest } = line
  const { briefs, asked } = await servedAs($, { ...line, ...named, form: 'plugin', name, args: args ?? '' })
  const guessed = asked.flatMap(server => mcpForms(server, [named.plugin, ...named.path].join('_')))
  const theirs = await Promise.all(briefs.map(brief => namesOf($, brief.server, brief.uri)))
  try {
    await allowedSkill($, [...new Set([name, ...guessed, ...theirs.flat()])], args)
  } catch (err) {
    // Only for this name would Claude Code ask.
    if (!(err instanceof Refused) || err.refusal.kind !== 'ask' || err.refusal.skill !== name) throw err
    return { text: handedOn(line, name, err.refusal.why) }
  }

  const found = await installedBrief($, named, kind)
  if (found.found === 'nothing') return undefined
  const { markdown } = found
  if (markdown !== undefined) {
    if (closedToModel(markdown)) throw closed()
    const own = [frontValue(markdown, 'name'), found.found === 'brief' && found.vars.CLAUDE_SKILL_DIR?.split('/').at(-1)]
    const names = own.filter(n => typeof n === 'string').map(n => (n.startsWith(`${named.plugin}:`) ? n : `${named.plugin}:${n}`))
    await allowedSkill($, names.filter(n => n !== name), args)
  }
  if (found.found === 'handOn') return { text: handedOn(line, name, found.why) }
  $.ui.log(`kb-agents: ${name} from ${found.folder}`, { to: 'debug' })
  const source = { name: line.form === 'address' ? line.uri : name, at: found.folder, also: briefs[0]?.server }
  return { text: render(source, found.markdown, { args: args ?? '', rest, vars: found.vars, includes: found.includes }) }
}

async function byName($: any, line: PluginName | PromptName): Promise<Handed> {
  const { name } = line
  const commands: { name: string; source: string; plugin?: string }[] = await $.command.list()
  if (line.form === 'plugin') {
    const handed = await installed($, line, line)
    if (handed) return handed
    if (commands.some(c => c.name === name && c.source !== 'mcp')) {
      await allowedSkill($, [name], line.args)
      return { text: handedOn(line, name, 'no plugin has it, only Claude Code itself') }
    }
  }
  const { briefs, asked, refused } = await servedAs($, line)
  const text = await firstServed($, briefs, line)
  if (text !== undefined) return { text }
  // Without a slash it was a name only if its plugin or its server is there.
  const here = line.form === 'plugin' && commands.some(c => c.source === 'plugin' && c.name.startsWith(`${line.plugin}:`))
  if (line.maybe && !asked.length && !here) return undefined
  if (briefs.length) return { refused: `kb-agents couldn't read ${name} from ${asked.join(', ')}.` }
  if (refused) throw new RefusedBrief(refused.err.refusal, refused.server, refused.index)
  const unlistable = await listingRefused($)
  if (unlistable) throw unlistable
  const unaddressed = commands.filter(c => c.source === 'mcp').map(c => c.name.replace(/ \(MCP\)$/, ''))
  const owner = atServers(line, servers()).find(({ server, prompt }) => unaddressed.includes(`${server}:${prompt}`))
  if (owner) {
    return { refused: `kb-agents couldn't read ${name}: the ${owner.server} server gives it no address, and a mod can't ask for a prompt by its name.` }
  }
  const why = asked.length
    ? `no installed plugin has it, and neither does ${asked.join(', ')}`
    : line.form === 'plugin'
      ? 'no installed plugin has it, and no connected server lists its plugin'
      : 'no connected server has that name'
  return { refused: `kb-agents found nothing named ${name}: ${why}.` }
}

// Why a message goes nowhere when a hook of the mod failed on it, by throwing or by taking too long:
// Claude Code would go on without the hook, so on a line that nobody checked. Undefined for text.
export function unchecked(message: unknown): string | undefined {
  const line = firstLine(message)
  return line && `kb-agents failed before it had checked ${line.form === 'address' ? line.uri : line.name}, so it handed nothing over.`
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
    const beyond = await beyondItsServer($, (e as any).agentId, server)
    if (beyond) return { deny: beyond }
    try {
      await allowedRead($, server, uri)
    } catch (err) {
      if (err instanceof Refused) return { deny: refusedLine(`read ${uri}`, err.refusal) }
      throw err
    }
    return passOn($, await $.tool.call({ tool: 'ReadMcpResourceTool', server, uri }))
  })
  on('tool.call', { tool: LIST_RESOURCES }, async ($, e) => {
    const { server } = e as any
    const input = typeof server === 'string' ? { server } : {}
    try {
      await allowed($, 'ListMcpResourcesTool', input)
    } catch (err) {
      if (err instanceof Refused) return { deny: refusedLine('list resources', err.refusal) }
      throw err
    }
    return passOn($, await $.tool.call({ tool: 'ListMcpResourcesTool', ...input }))
  })

  // The main conversation has the built-ins: only subagents are offered the copies.
  on('tool.offer', { tool: READ_RESOURCE }, async ($, e, next) => (e.agentId ? next(e) : { isOffered: false }))
  on('tool.offer', { tool: LIST_RESOURCES }, async ($, e, next) => (e.agentId ? next(e) : { isOffered: false }))

  // A message whose first line names a prompt, a command or a skill, or is a prompt:// URI, reaches
  // its agent as that text: a new subagent's task, or a SendMessage to a running one. Both are rewritten after the call was
  // reviewed, as it was written: the caller never reads the prompt into its own context.
  // A new subagent's task ends with the always-on rules: its context starts empty. A fork's
  // copies its parent's, rules and all, and a resume's rewrite is ignored:
  // its message came through session.send.
  on('agent.spawn', async ($, e, next) => {
    const handed = e.resume ? undefined : await handOver($, e.prompt)
    if (handed && 'refused' in handed) return { deny: handed.refused }
    let prompt = handed?.text ?? e.prompt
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
  }).catch(async ($, e, next) => {
    const why = next.called || e.resume ? undefined : unchecked(e.prompt)
    return why ? { deny: why } : next(e)
  })
  on('session.send', async ($, e, next) => {
    const handed = await handOver($, e.text)
    if (!handed) return next(e)
    return 'refused' in handed ? { isDelivered: false, reason: handed.refused } : next({ ...e, text: handed.text })
  }).catch(async ($, e, next) => {
    const why = next.called ? undefined : unchecked(e.text)
    return why ? { isDelivered: false, reason: why } : next(e)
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
        problems.push(
          err instanceof Refused
            ? refusedLine(`fetch ${uri}, so it ran as written`, err.refusal)
            : `kb-agents couldn't fetch ${uri}, so it ran as written: ${(err as Error).message}`,
        )
      }
    }
    // A URI that fetched nothing stays as written: the command still runs, and says why. Its rules
    // come from the command as written: a resource's copy is not a file the model named.
    const r: any = await next({ ...e, command: rewriteCommand(command, paths) } as any)
    const told = problems.length && !r.deny ? { ...r, context: [...(r.context ?? []), ...problems] } : r
    return addPathRules($, o, e, next, told)
  })

  // A skill or a prompt linked by name (`[style](drawio:style)`) that no installed plugin has: Claude
  // Code says "Unknown skill", and the mod answers with the SKILL.md a connected server serves under
  // that plugin's name, else with its prompt, unless a rule stands against it: "Unknown skill" comes
  // before Claude Code looks at the rules. Listed again first when the start's listings don't have it.
  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    const r: any = await next(e)
    const name = (e as any).skill
    const line = pluginName(name)
    if (!line || !unknownSkill(r, name)) return r
    const q = qualified(name)
    const args = (e as any).args
    const refuse = (refusal: Refusal) => ({ deny: refusedLine(`load ${name}`, refusal) })
    // The Skill tool's result has a shape Claude Code checks; the brief's text rides as context.
    const answer = (text: string) => ({
      result: { success: true, commandName: name, status: 'inline', fromMcpServer: true },
      context: [text],
    })
    try {
      await allowedSkill($, [name.trim()], args)
      let found = q ? servedSkill(listed(), q) : []
      if (q && !found.length) {
        for (const server of await knownServers($, o)) {
          try {
            heard(server, await listServer($, server))
          } catch (err) {
            if (err instanceof Refused) return refuse(err.refusal)
            // a server that lists nothing serves no skill
          }
        }
        found = servedSkill(listed(), q)
      }
      for (const served of found) {
        try {
          const text = await readBrief($, served.server, served.uri, { name: name.trim(), args })
          $.ui.log(`kb-agents: ${name} from ${served.server} at ${served.uri}`, { to: 'debug' })
          return answer(skillAnswer(name, served, text, args))
        } catch (err) {
          if (err instanceof Refused) return refuse(err.refusal)
          $.ui.log(`kb-agents: ${served.uri}: ${(err as Error).message}`, { to: 'debug' })
        }
      }
      const { briefs, refused } = await servedAs($, line, false)
      const text = await firstServed($, briefs, { name: line.name, args: typeof args === 'string' ? args : '', rest: '' })
      if (text !== undefined) return answer(text)
      const stop = refused?.err ?? (await listingRefused($))
      if (stop) return refuse(stop.refusal)
    } catch (err) {
      if (err instanceof Refused) return refuse(err.refusal)
      throw err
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
    e.agent.startsWith('kb-agents:') && !roster.has(e.agent.slice('kb-agents:'.length)) ? { isOffered: false } : next(e),
  )
}
