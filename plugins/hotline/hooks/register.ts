import type { Register } from 'claude-code'
import {
  joinArgs,
  joinedMember,
  namespaceFor,
  persistedPath,
  readOptions,
  toolName,
  type Member,
  type Options,
} from './hotline.ts'

// This plugin's name, as `next.origin.plugin` carries it on the calls the mod makes (S5).
const PLUGIN = 'hotline'
// The first prompt of the process waits this long for the server, polling at POLL_MS.
const SERVER_WAIT_MS = 5_000
const POLL_MS = 250

// The chat's Hotline membership, set by a join that succeeded in this session.
let member: Member | undefined
// The folder the session started in: the namespace when the option leaves it empty.
let launchCwd: string | undefined
// Whether a prompt of this process has already waited for the server.
let waited = false
// Whether a failure has been shown; later ones go to debug.
let failed = false

// A tool's answer as text, read from its file when it was too long to come back whole. Core
// sets `text`; a hook that answers gives only its `result`.
export async function toolText($: any, r: any): Promise<string> {
  const result = r?.result
  const text = String(r?.text ?? (typeof result === 'string' ? result : JSON.stringify(result ?? '')))
  const path = persistedPath(text)
  return path ? await $.fs.read(path) : text
}

// Every `$.tool.call` the mod makes goes through here, so its own calls are found in one place.
export async function ownCall($: any, input: Record<string, unknown>): Promise<any> {
  return await $.tool.call(input)
}

// A call the mod made itself: the engine names the plugin that made each call (S5).
export function isOwn(_e: any, next: any): boolean {
  return next?.origin?.plugin === PLUGIN
}

// A subagent's call carries its `agentId`. Subagents never raise `prompt.submit` or
// `session.end` (S5): this is for `tool.call`.
export function isSubagent(e: any): boolean {
  return e?.agentId !== undefined
}

// The chat's display name: the first line of `ListAgents`' listing names this session (S1).
async function displayName($: any): Promise<string | undefined> {
  try {
    const r = await ownCall($, { tool: 'ListAgents' })
    const listing = typeof r?.result?.listing === 'string' ? r.result.listing : await toolText($, r)
    return /^This session is (\S+) \[/.exec(listing)?.[1]
  } catch {
    return undefined
  }
}

async function listedTools($: any): Promise<Set<string>> {
  try {
    return new Set((await $.tool.list()).map((t: any) => t.name))
  } catch {
    return new Set()
  }
}

// The session's tools once the server is listed: the first prompt of the process waits for it,
// up to SERVER_WAIT_MS; later prompts look once.
async function serverTools($: any, o: Options): Promise<Set<string> | undefined> {
  const prefix = toolName(o.server, '')
  const listed = (names: Set<string>) => [...names].some(n => n.startsWith(prefix))
  const until = waited ? 0 : (await $.clock.now()) + SERVER_WAIT_MS
  waited = true
  for (;;) {
    const names = await listedTools($)
    if (listed(names)) return names
    if ((await $.clock.now()) >= until) return undefined
    await $.clock.sleep(POLL_MS)
  }
}

async function fail($: any, text: string): Promise<undefined> {
  if (failed) await $.ui.log(`hotline: ${text}`, { to: 'debug' })
  else await $.ui.log(`hotline: ${text}`)
  failed = true
  return undefined
}

// Joins the chat to Hotline, or again: a join is idempotent, and a lost binding comes back.
async function ensureJoined($: any, o: Options): Promise<Member | undefined> {
  const tools = await serverTools($, o)
  if (!tools) return await fail($, `the ${o.server} MCP server isn't connected`)
  const join = toolName(o.server, 'join')
  if (!tools.has(join)) return await fail($, `the ${o.server} MCP server has no join tool`)
  const namespace = namespaceFor(o, launchCwd ?? '')
  if (!namespace) return await fail($, 'no namespace to join: set the namespace option')
  const sessionId = String(await $.session.id())
  const name = tools.has('ListAgents') ? await displayName($) : undefined
  let r: any
  try {
    r = await ownCall($, { tool: join, ...joinArgs(sessionId, namespace, name) })
    // Any error with a name given (a 409 among them): once more, and take Hotline's name.
    if (name && !joinedMember(r, sessionId)) r = await ownCall($, { tool: join, ...joinArgs(sessionId, namespace) })
  } catch (err) {
    return await fail($, `join failed: ${(err as Error).message}`)
  }
  const joined = joinedMember(r, sessionId)
  if (!joined) return await fail($, `join failed: ${String(r?.deny ?? r?.text ?? r?.result ?? 'no answer')}`)
  member = joined
  await $.ui.log(`hotline: joined ${joined.address}`, { to: 'debug' })
  return joined
}

// Hotline is reached only through the session's own MCP connection: no URL is configured here.
export const register: Register = (on, options) => {
  const o = readOptions(options)

  // Joining and leaving are the mod's: the model never sees either tool, and a subagent can't
  // call them. No agentId check, so the hide holds wherever the offer is raised.
  on('tool.offer', { tool: toolName(o.server, 'join') }, async () => ({ isOffered: false }))
  on('tool.offer', { tool: toolName(o.server, 'leave') }, async () => ({ isOffered: false }))

  // A `/clear` starts a new session: it joins afresh at its first prompt.
  on('session.start', async ($, e, next) => {
    launchCwd = e.cwd
    member = undefined
    return next(e)
  })

  // Subagents never raise prompt.submit (S5), so every prompt here is the main thread's. The
  // prompt goes on unchanged, joined or not.
  on('prompt.submit', async ($, e, next) => {
    await ensureJoined($, o)
      .catch(err => fail($, `join failed: ${(err as Error).message}`))
      .catch(() => undefined)
    return next(e)
  })
}
