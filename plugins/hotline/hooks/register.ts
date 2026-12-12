import type { Register } from 'claude-code'
import {
  SERVER,
  hotlineTool,
  joinArgs,
  joinedMember,
  memberId,
  namespaceFor,
  scrubMember,
  persistedPath,
  readOptions,
  resourceText,
  type Member,
  type Options,
} from './hotline.ts'
import { AGENTS_INDEX, agentRows, agentsSection, hotlineTitle, nativeNames, ownName } from './agents.ts'
import {
  INLINE_WAIT_MS,
  INPUT_SCHEMA,
  LATER,
  MAX_WAIT_S,
  NATIVE,
  SUBAGENT_LOCAL,
  WRAPPER,
  WRAPPER_NAME,
  bundledMatches,
  fallbackTarget,
  hotlineArgs,
  isHotlineAddress,
  isUnreachable,
  misfit,
  nativeArgs,
  failedBlock,
  noReplyBlock,
  outcomeText,
  replyBlock,
  replyKey,
  sendOutcome,
  stillWorking,
  stricter,
  wrapperDescription,
} from './send.ts'
import { NATIVE_DESCRIPTION } from './native-description.ts'
import { EVENTS_DENY, INBOX_DENY, INBOX_NEXT, MAX_MAIL, type Mail, isGone, isInboxNext, isMiss, mailOrigin, moreEventLine, moreLine, nextAnswer, wrapMail } from './mail.ts'
import { EVENT_MAX, EVENT_SCHEME, POLL_MIN_MS, RECENT_MAX, RECENT_MS, Recent, eventKey, isEventId, nextPoll, previewLine } from './events.ts'
import {
  REARMED,
  armChannel,
  channelArmed,
  channelArmedAt,
  channelOff,
  channelWanted,
  checkChannel,
  confirmKeys,
  onMonitorNotice,
  onTaskStop,
  readEvent,
  rearmChannel,
  refreshFiles,
  repeatOf,
  resetChannel,
  settled,
  stopChannel,
  sweepEvents,
  writeEvents,
  type LineEvent,
} from './channel.ts'

// This plugin's name, as `next.origin.plugin` carries it on the calls the mod makes (S5); an
// installed plugin may carry its marketplace too (`hotline@<marketplace>`).
const PLUGIN = 'hotline'
// The first prompt of the process waits this long for the server, polling at POLL_MS.
const SERVER_WAIT_MS = 5_000
const POLL_MS = 250
// Mid-turn, mail comes with a tool's result at most this often.
export const MID_TURN_MS = 30_000
// `ListAgents` waits this long for Hotline's index, then answers as it would without the plugin.
export const AGENTS_WAIT_MS = 2_000
// The name ListAgents gives a `-p` run, and gave every chat before 2.1.341: the launch folder's
// name and 2 hex (S1: `cluster-30` for /projects/cluster).
function isRunName(name: string, cwd: string): boolean {
  const folder = cwd.split('/').filter(Boolean).pop() ?? ''
  return new RegExp(`^${folder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-[0-9a-f]{2}$`).test(name)
}

// The chat's Hotline membership: set only while this prompt's join succeeded.
let member: Member | undefined
// The one-use address of the next inbox read (#102), from the join or the last read's answer.
// Set and cleared with `member`; a read spends it.
let grant: string | undefined
// The folder the session started in: the namespace when the option leaves it empty.
let launchCwd: string | undefined
// Whether a prompt of this process has already waited for the server.
let waited = false
// Whether a failure has been shown; later ones go to debug.
let failed = false
// When the last inbox read ended.
let lastRead = 0
// The inbox read in flight: `_next` acknowledges what the read before it gave, so two at once
// would lose a message. One at a time, and one in flight is never abandoned.
let reading: Promise<unknown> | undefined
// A framed message waiting for the next delivery: `key` for the delivery rule; `line` while it
// can still go through the channel (mail read from the inbox and never written to it); `alias`,
// the key of a reply the same text repeats (hotline#120's notice), delivered as one with it.
export type Held = { framed: string; key?: string; line?: string; alias?: string }
// Mail that never reached the model (a `next` that threw, a prompt or notice dropped beneath, the
// channel's hand-back): `_next` has acknowledged it or will, so it goes first in the next
// delivery, at a prompt or mid-turn. Kept by key: one held message per key, and a key confirmed
// by any other path (a notice, a fallback read) is dropped when its turn comes.
let pending: Held[] = []
// The delivery rule's set: each event key whose delivery was confirmed. A new session's is empty.
export let delivered = new Recent(RECENT_MS, RECENT_MAX)
// How the session started and the Claude Code process's argv, read once (S3): whether to arm.
let started: any
let argv = ''
// The session's number, so a poller of an older one ends; whether this one's poller runs.
let generation = 0
let polling = false
// The poller's wait: doubled while idle, back to the least on mail, a prompt, a model tool call
// or a send (`touchPoller`, which ends the current wait early); `armSeen`, the arm whose first
// poll has written `pending` into the channel; `refreshed`, when the poller last kept the files
// fresh against another chat's sweep.
let pollMs = POLL_MIN_MS
// A touch since the poller's read began: the read's own backoff then doesn't overwrite it.
let touched = false
let wakeUp: AbortController | undefined
let armSeen = 0
let refreshed = 0
// The files' mtime is refreshed this often while the chat lives, well inside EVENTS_TTL_MS.
export const REFRESH_MS = 3_600_000
// The ids of the last SEEN_MAX messages delivered: a rejoin may give again the message the read
// before it gave, and it is read past (so acknowledged) but not delivered twice.
const SEEN_MAX = 100
const seen = new Set<string>()
// Whether this session's SendMessage wrapper is registered: only then are the built-in and
// Hotline's send_message hidden.
let wrapped = false
// Whether a mismatch of the bundled SendMessage description has been logged.
let staleLogged = false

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
  const plugin = next?.origin?.plugin
  return typeof plugin === 'string' && (plugin === PLUGIN || plugin.startsWith(`${PLUGIN}@`))
}

// The model's own call: the engine raised it (S5). Another plugin's `$.tool.call` (kb-agents'
// resource polls) carries that plugin's name, and its result never reaches the model.
export function isModelCall(next: any): boolean {
  return next?.origin?.plugin === 'engine'
}

// A subagent's call carries its `agentId`. Subagents never raise `prompt.submit` or
// `session.end` (S5): this is for `tool.call`.
export function isSubagent(e: any): boolean {
  return e?.agentId !== undefined
}

// The chat's title: the first line of `ListAgents`' listing names this session (S1). A `-p` run's
// `<folder>-<2 hex>`, new every run, is no title.
async function chatTitle($: any): Promise<string | undefined> {
  try {
    const r = await ownCall($, { tool: 'ListAgents' })
    const listing = typeof r?.result?.listing === 'string' ? r.result.listing : await toolText($, r)
    const own = ownName(listing)
    // Hotline refuses a title over MAX_TITLE characters: send what it would keep.
    return own && !isRunName(own, launchCwd ?? '') ? hotlineTitle(own) : undefined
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
async function serverTools($: any): Promise<Set<string> | undefined> {
  const prefix = hotlineTool('')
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

// A new session (session start, or `/clear`'s session end): nothing of the old one's carries over,
// and its channel starts unarmed and on. Process-wide state (the launch folder, the argv, the
// wrapper, the first prompt's wait) stays.
function resetSession(): void {
  member = undefined
  grant = undefined
  pending = []
  delivered = new Recent(RECENT_MS, RECENT_MAX)
  seen.clear()
  lastRead = 0
  resetChannel()
  generation++
  polling = false
  wakeUp?.abort()
  wakeUp = undefined
  armSeen = 0
  sends = 0
  inFlight.clear()
}

// Framed messages that didn't reach the model through the channel: they go with the next
// delivery, at a prompt or mid-turn, in order. A key already held is not held twice.
export function keepPending(items: Held[], { front = false }: { front?: boolean } = {}): void {
  const held = new Set(pending.map(h => h.key).filter(k => k !== undefined))
  const fresh: Held[] = []
  for (const h of items) {
    if (h.key !== undefined) {
      if (held.has(h.key)) continue
      held.add(h.key)
    }
    fresh.push(h)
  }
  if (front) pending.unshift(...fresh)
  else pending.push(...fresh)
}

// Up to `max` held messages for a delivery, less any whose key was confirmed meanwhile, and less
// mail repeating a reply confirmed or held before it, or a reply such mail repeats.
// Taken keys are in flight until their delivery confirms them or hands them back: a notice in
// that gap counts them as delivered.
async function takePending($: any, max: number): Promise<Held[]> {
  if (!pending.length) return []
  const done = await settled($, pending.flatMap(h => (h.key === undefined ? [] : [h.key, repeatOf(h.key), ...(h.alias ? [h.alias] : [])])))
  const replies = new Set<string>()
  const repeats = new Set<string>()
  pending = pending.filter(h => {
    if (h.key === undefined) return true
    if (done.has(h.key)) return false
    if (h.alias !== undefined) {
      if (done.has(h.alias) || replies.has(h.alias)) return false
      repeats.add(h.alias)
    } else if (h.key.startsWith('r:')) {
      if (done.has(repeatOf(h.key)) || repeats.has(h.key)) return false
      replies.add(h.key)
    }
    return true
  })
  const taken = pending.splice(0, max)
  for (const h of taken) if (h.key !== undefined) inFlight.add(h.key)
  return taken
}

// Keys a delivery has taken from `pending` and not yet confirmed or handed back.
export const inFlight = new Set<string>()

// A message read from the inbox, held for delivery: its key, framed text and channel line.
function held(message: Mail, uri: string | null, cap?: number, alias?: string): Held {
  const key = `m:${message.id}`
  return {
    key,
    framed: wrapMail(message, uri, cap),
    ...(isEventId(message.id) ? { line: previewLine(key, 'mail', message.from, message.text) } : {}),
    ...(alias ? { alias } : {}),
  }
}

// The reply key a message of a task repeats, if it has the same text: hotline#120 mails a member
// its finished task (MAIL-22), which may be the reply the wrapper already delivered.
function replyAlias(message: Mail): string | undefined {
  const task = message.task_id
  return typeof task === 'string' && isEventId(task) ? replyKey(task, message.text) : undefined
}

// The parent's argv (S3), or '' when it can't be read.
async function readArgv($: any): Promise<string> {
  try {
    const r = await $.process.run(['sh', '-c', 'tr "\\0" " " < /proc/$PPID/cmdline'])
    return r?.exitCode === 0 ? String(r.stdout ?? '') : ''
  } catch {
    return ''
  }
}

export async function fail($: any, text: string): Promise<undefined> {
  if (failed) await $.ui.log(`hotline: ${text}`, { to: 'debug' })
  else await $.ui.log(`hotline: ${text}`)
  failed = true
  return undefined
}

// A join's answer; a call that throws answers as an error, so it is retried like one.
async function joinCall($: any, join: string, args: Record<string, unknown>): Promise<any> {
  try {
    return await ownCall($, { tool: join, ...args })
  } catch (err) {
    return { isError: true, text: (err as Error).message }
  }
}

// Joins the chat to Hotline. A Hotline without `join` (before #102) is expected, not a failure.
async function joinOnce($: any, o: Options): Promise<ReturnType<typeof joinedMember>> {
  const tools = await serverTools($)
  if (!tools) return await fail($, "Hotline's MCP server isn't connected")
  const join = hotlineTool('join')
  if (!tools.has(join)) {
    await $.ui.log("hotline: Hotline's MCP server has no join tool yet", { to: 'debug' })
    return undefined
  }
  const namespace = namespaceFor(o, launchCwd ?? '')
  if (!namespace) return await fail($, 'no namespace to join: set the namespace option')
  const sessionId = String(await $.session.id())
  const title = tools.has('ListAgents') ? await chatTitle($) : undefined
  let r = await joinCall($, join, joinArgs(sessionId, namespace, title))
  // Any error with a title given (one Hotline or the engine refuses): once more without it.
  if (title && !joinedMember(r, sessionId)) r = await joinCall($, join, joinArgs(sessionId, namespace))
  const joined = joinedMember(r, sessionId)
  if (!joined) return await fail($, `join failed: ${scrubMember(r?.deny ?? r?.text ?? r?.result ?? 'no answer', sessionId)}`)
  await $.ui.log(`hotline: joined ${joined.member.address}`, { to: 'debug' })
  return joined
}

// Joins at every prompt (idempotent by `member_id`), which gives a fresh read address; a prompt
// that doesn't join drops the membership and its address, and mail with them. Never throws: the prompt goes on whatever happens here.
async function ensureJoined($: any, o: Options): Promise<Member | undefined> {
  const was = member
  let joined: Awaited<ReturnType<typeof joinOnce>>
  try {
    joined = await joinOnce($, o)
  } catch (err) {
    const sessionId = await Promise.resolve($.session.id()).then(String, () => undefined)
    joined = await fail($, `join failed: ${scrubMember((err as Error).message, sessionId)}`)
  }
  member = joined?.member
  grant = joined?.next
  if (was && !member) await $.ui.log(`hotline: no longer joined as ${was.address}`, { to: 'debug' })
  return member
}

// One read of a one-use address: its answer, 'miss' when the address or the member is gone
// (join again), or undefined when it answered anything else (logged to debug, the address never
// named: mail is never worth breaking the prompt for).
async function readNext($: any, o: Options, at: string): Promise<ReturnType<typeof nextAnswer> | 'miss' | undefined> {
  try {
    const r = await ownCall($, { tool: 'ReadMcpResourceTool', server: SERVER, uri: at })
    if (isMiss(r) || isGone(r)) return 'miss'
    if (r?.deny !== undefined || r?.isError) throw new Error(String(r.deny ?? r.text ?? r.result))
    return nextAnswer(resourceText(await toolText($, r), INBOX_NEXT))
  } catch (err) {
    await $.ui.log(`hotline: inbox read failed: ${(err as Error).message.split(at).join(INBOX_NEXT)}`, { to: 'debug' })
    return undefined
  }
}

// A message delivered now: false if it was delivered already.
function firstSight(id: string): boolean {
  if (seen.has(id)) return false
  seen.add(id)
  if (seen.size > SEEN_MAX) seen.delete(seen.values().next().value as string)
  return true
}

// Reads the inbox until it is empty or `room` messages came, each read at the address the one
// before it gave. A miss, or no address left, joins again and reads once more at the join's
// address; a second miss ends it. A message given again is read past; the reads stop at twice
// MAX_MAIL whatever comes. `more`: how many still wait when it stopped full.
// A message repeating a reply already delivered (its alias confirmed) is read past too.
async function readInbox($: any, o: Options, room: number): Promise<{ mail: { message: Mail; uri: string | null; alias?: string }[]; more: number }> {
  const mail: { message: Mail; uri: string | null; alias?: string }[] = []
  let more = 0
  let rejoined = false
  try {
    for (let reads = 0; mail.length < room && reads < 2 * MAX_MAIL; reads++) {
      const at = grant
      grant = undefined
      const n = at ? await readNext($, o, at) : 'miss'
      if (n === 'miss') {
        if (rejoined) break
        rejoined = true
        if (!(await ensureJoined($, o))) break
        continue
      }
      if (!n) break
      grant = n.next ?? undefined
      if (!n.message) break
      if (!firstSight(n.message.id)) continue
      const alias = replyAlias(n.message)
      if (alias && (delivered.has(alias, await $.clock.now()) || inFlight.has(alias))) continue
      mail.push({ message: n.message, uri: n.uri, alias })
      if (mail.length === room) more = n.remaining
    }
    return { mail, more }
  } finally {
    lastRead = await $.clock.now()
  }
}

// A delivery: the held messages, and lines that go with them but are never held (the "N more").
type Batch = { items: Held[]; extra: string[] }

// The mail waiting for this chat: `pending` first, then the inbox, MAX_MAIL in all and a line
// saying how many more wait.
async function drainNow($: any, o: Options): Promise<Batch> {
  const items = await takePending($, MAX_MAIL)
  const room = MAX_MAIL - items.length
  if (room <= 0) {
    lastRead = await $.clock.now()
    return { items, extra: [] }
  }
  const { mail, more } = await readInbox($, o, room)
  const keys = new Set(items.map(h => h.key))
  items.push(...mail.filter(m => !m.alias || !keys.has(m.alias)).map(m => held(m.message, m.uri, undefined, m.alias)))
  return { items, extra: more > 0 ? [moreLine(more)] : [] }
}

// One read at a time: waits for any read in flight, then reads. Only for a joined chat.
// `joined: false` runs it unjoined too (a prompt's join: no poll reads while it joins).
async function exclusive<T>(read: () => Promise<T>, none: T, { joined = true }: { joined?: boolean } = {}): Promise<T> {
  // A loop, not a helper: with nothing in flight it must not yield before `reading` is set.
  while (reading) await reading.catch(() => undefined)
  if (joined && !member) return none
  const mine = read()
  reading = mine
  try {
    return await mine
  } finally {
    if (reading === mine) reading = undefined
  }
}

// The mail waiting for this chat. While the channel is armed the inbox is the poller's: only
// `pending` (mail handed back) comes this way, and no read is made.
async function drain($: any, o: Options): Promise<Batch> {
  if (channelArmed()) return { items: await takePending($, MAX_MAIL), extra: [] }
  return await exclusive(() => drainNow($, o), { items: [], extra: [] } as Batch)
}

// The inbox's mail as channel events, MAX_MAIL at most, and a more-line event (key `n:<time>`,
// never stored or confirmed) when more wait. Mail no event URI can name has no line.
async function drainEvents($: any, o: Options): Promise<{ events: Held[]; more: LineEvent | undefined }> {
  const { mail, more } = await readInbox($, o, MAX_MAIL)
  const events = mail.map(({ message, uri, alias }) => held(message, uri, EVENT_MAX, alias))
  const line = more > 0 ? moreEventLine(more) : undefined
  return { events, more: line ? { key: `n:${await $.clock.now()}`, line, framed: line } : undefined }
}

// Writes held mail to the channel; what it can't take goes back to `pending`.
async function writeHeld($: any, items: Held[], more?: LineEvent): Promise<void> {
  const lined = items.filter((h): h is LineEvent => h.line !== undefined && h.key !== undefined)
  if (lined.length && !(await writeEvents($, more ? [...lined, more] : lined))) keepPending(lined)
  keepPending(items.filter(h => h.line === undefined || h.key === undefined))
}

// A prompt, a model tool call or a send: the poller's next read is at most POLL_MIN_MS away.
export function touchPoller(): void {
  pollMs = POLL_MIN_MS
  touched = true
  wakeUp?.abort()
}

// The poller's wait: `pollMs`, cut to POLL_MIN_MS from now when `touchPoller` wakes it.
async function pollWait($: any): Promise<void> {
  let until = (await $.clock.now()) + pollMs
  for (;;) {
    const now = await $.clock.now()
    if (now >= until) return
    const stop = new AbortController()
    wakeUp = stop
    try {
      await $.clock.sleep(until - now, { signal: stop.signal })
      return
    } catch (err) {
      if (!stop.signal.aborted) throw err
      until = Math.min(until, (await $.clock.now()) + POLL_MIN_MS)
    } finally {
      if (wakeUp === stop) wakeUp = undefined
    }
  }
}

// The poller: one loop per session, on the `$` of the prompt that armed the channel (S2). It
// waits, checks the Monitor still runs, then reads the inbox into the channel, backing off while
// idle. The first poll after each arm writes `pending`'s unwritten mail into the channel first.
// Mail the channel can't take goes to `pending`. About hourly it refreshes the files' mtime, so
// another chat's sweep never takes a live chat's. It ends when the channel is off or the session
// changed.
function startPoller($: any, o: Options): void {
  if (polling) return
  polling = true
  const mine = generation
  pollMs = POLL_MIN_MS
  void (async () => {
    try {
      refreshed = await $.clock.now()
      for (;;) {
        await pollWait($)
        if (mine !== generation || channelOff()) return
        if (!channelArmed() || !(await checkChannel($))) continue
        if (channelArmedAt() !== armSeen) {
          armSeen = channelArmedAt()
          const unwritten = pending.filter(h => h.line !== undefined)
          pending = pending.filter(h => h.line === undefined)
          if (unwritten.length) await writeHeld($, unwritten)
        }
        if ((await $.clock.now()) - refreshed >= REFRESH_MS) {
          refreshed = await $.clock.now()
          await refreshFiles($)
        }
        touched = false
        const { events, more } = await exclusive(() => drainEvents($, o), { events: [] as Held[], more: undefined as LineEvent | undefined })
        // Read for a session that has ended: its mail is dropped, as 0.3.2 drops `pending`.
        if (mine !== generation) return
        await writeHeld($, events, more)
        if (!touched) pollMs = nextPoll(pollMs, events.length > 0)
      }
    } catch (err) {
      await $.ui.log(`hotline: the events poller stopped: ${(err as Error).message}`, { to: 'debug' })
    } finally {
      if (mine === generation) polling = false
    }
  })()
}

// Hands a delivery on; once it entered, its keys are confirmed (the delivery rule). If what lies
// beneath throws or drops the prompt, its mail is kept for the next delivery (the "N more" line
// is not: the next read counts again).
async function deliver<T>($: any, { items, extra }: Batch, send: (blocks: string[]) => Promise<T>): Promise<T> {
  const keys = items.flatMap(h => (h.key === undefined ? [] : [h.key]))
  const aliases = items.flatMap(h => (h.alias === undefined ? [] : [repeatOf(h.alias)]))
  const release = () => keys.forEach(k => inFlight.delete(k))
  const keep = () => {
    release()
    keepPending(items, { front: true })
  }
  let r: T
  try {
    r = await send([...items.map(h => h.framed), ...extra])
  } catch (err) {
    keep()
    throw err
  }
  if ((r as any)?.drop !== undefined) keep()
  else {
    await confirmKeys($, [...keys, ...aliases])
    release()
  }
  return r
}

// A callee's answer as the wrapper gives it: its text, an error or a deny as given, each with
// `member_id` scrubbed (scrubMember). A result too long for the transcript is read from its file
// first, so the pointer never hands the model an unscrubbed copy.
async function answer($: any, r: any, sessionId: string | undefined): Promise<any> {
  if (r?.deny !== undefined) return { deny: scrubMember(String(r.deny), sessionId) }
  const error = r?.isError ? (r.result ?? r.text) : undefined
  const text = await toolText($, r?.isError ? { text: typeof error === 'string' ? error : JSON.stringify(error ?? '') } : r)
  return r?.isError ? { result: scrubMember(text, sessionId), isError: true } : { result: scrubMember(text, sessionId) }
}

// One call the wrapper makes; a call that throws answers as an error.
async function relay($: any, input: Record<string, unknown>): Promise<any> {
  try {
    return await ownCall($, input)
  } catch (err) {
    return { result: (err as Error).message, isError: true }
  }
}

// A send to Hotline, as the chat's member when it is joined (a subagent's too), else as the
// connection's Hotline-Agent header.
function hotlineCall(args: Record<string, unknown>): Record<string, unknown> {
  const id = member ? memberId(member.sessionId) : undefined
  return { tool: hotlineTool('send_message'), ...hotlineArgs(args), ...(id ? { member_id: id } : {}) }
}

async function hotlineSend($: any, args: Record<string, unknown>): Promise<any> {
  return await relay($, hotlineCall(args))
}

// The session's Hotline sends so far: a send that fails before it has a task is `send-<n>`.
let sends = 0

// A Hotline send while the channel is armed: Hotline waits up to MAX_WAIT_S, the call up to the
// model's `wait_seconds` (INLINE_WAIT_MS when it gives none). The answer in time, or `late` once
// the inline wait ran out: the call goes on, on this `$`, and its answer arrives as an event.
// Armed means joined, so the session is the member's. The inline wait starts before anything
// else is awaited, so it counts from the call.
async function racedSend($: any, call: Record<string, unknown>, waitSeconds: unknown, sessionId: string): Promise<{ r: any } | { late: true }> {
  const ms = Math.min(typeof waitSeconds === 'number' && waitSeconds >= 0 ? waitSeconds * 1000 : INLINE_WAIT_MS, MAX_WAIT_S * 1000)
  const late = Symbol('late')
  const stop = new AbortController()
  const timer = ms <= 0 ? Promise.resolve(late) : $.clock.sleep(ms, { signal: stop.signal }).then(() => late, () => new Promise<never>(() => {}))
  const n = ++sends
  const running = relay($, { ...call, wait_seconds: MAX_WAIT_S })
  let r: any
  try {
    r = await Promise.race([running, timer])
  } finally {
    stop.abort()
  }
  if (r !== late) return { r }
  void lateReply($, running, String(call.to), n, sessionId)
  return { late: true }
}

// A late answer, as an event: the reply, a send still unanswered at Hotline's wait, or a failure.
async function lateEvent($: any, r: any, to: string, n: number, sessionId: string): Promise<LineEvent> {
  const a = await answer($, r, sessionId)
  const outcome = a.deny === undefined && !a.isError ? sendOutcome({ result: a.result }) : undefined
  const task = outcome && isEventId(outcome.task_id) ? outcome.task_id : `send-${n}`
  // A no-reply or failure of a known task is this send's own: another send in the task is another.
  const nth = task === `send-${n}` ? '' : `-${n % 1_000_000}`
  if (a.deny !== undefined || a.isError) {
    const error = String(a.deny ?? a.result)
    const key = `r:${task}:failed${nth}`
    return { key, line: previewLine(key, 'failed', to, error), framed: failedBlock(to, error) }
  }
  if (outcome && stillWorking(outcome)) {
    const key = `r:${task}:none${nth}`
    return { key, line: previewLine(key, 'none', to, `task ${task}`), framed: noReplyBlock(to, task) }
  }
  const o = outcome ?? { task_id: '', context_id: null, agent: to, state: 'completed', message: String(a.result), status_message: null }
  const text = outcomeText(o)
  const key = replyKey(task, text)
  return { key, line: previewLine(key, 'reply', o.agent || to, text), framed: scrubMember(replyBlock(o, to), sessionId) }
}

// The call left running past its inline wait. Its answer goes to this session's channel; with the
// channel off by then, to `pending`. A session that ended meanwhile (`/clear`, the end) gets
// nothing: one debug line.
async function lateReply($: any, running: Promise<any>, to: string, n: number, sessionId: string): Promise<void> {
  try {
    const ev = await lateEvent($, await running, to, n, sessionId)
    if (String(await $.session.id()) !== sessionId) {
      await $.ui.log('hotline: a late Hotline reply came after its session ended; dropped', { to: 'debug' })
      return
    }
    if (!(await writeEvents($, [ev]))) keepPending([ev])
  } catch (err) {
    await $.ui.log(`hotline: a late Hotline reply was lost: ${scrubMember((err as Error).message, sessionId)}`, { to: 'debug' })
  }
}

// The session's verdict on a call the wrapper would make; a check that throws is a deny.
async function checkCall($: any, call: Record<string, unknown>): Promise<any> {
  const { tool, ...input } = call
  try {
    return await $.tool.check({ tool, input })
  } catch (err) {
    return { decision: 'deny', reason: `${tool}: ${(err as Error).message}` }
  }
}

// Where the wrapper sends a call first: Hotline's send_message or the built-in; undefined when
// it refuses the call itself (a misfit, or a subagent's local target).
function routed(args: Record<string, unknown>, agentId: unknown): Record<string, unknown> | undefined {
  if (misfit(args)) return undefined
  if (isHotlineAddress(args.to)) return hotlineCall(args)
  if (agentId !== undefined) return undefined
  return { tool: NATIVE, ...nativeArgs(args) }
}

// The wrapper's description: the bundled built-in text while the session's SendMessage starts
// the same, else the summary (logged once to debug).
async function nativeText($: any): Promise<string | undefined> {
  let listed: unknown
  try {
    listed = (await $.tool.list()).find((t: any) => t.name === NATIVE)?.description
  } catch {}
  if (bundledMatches(NATIVE_DESCRIPTION, listed)) return NATIVE_DESCRIPTION
  if (!staleLogged) await $.ui.log('hotline: the bundled SendMessage description no longer matches the built-in; using a summary', { to: 'debug' })
  staleLogged = true
  return undefined
}

// Hotline is the plugin's own MCP server (`.mcp.json`); its URL is the `base_url` option.
export const register: Register = (on, options) => {
  const o = readOptions(options)

  // Joining and leaving are the mod's: the model never sees either tool, and a subagent can't
  // call them. No agentId check, so the hide holds wherever the offer is raised.
  on('tool.offer', { tool: hotlineTool('join') }, async () => ({ isOffered: false }))
  on('tool.offer', { tool: hotlineTool('leave') }, async () => ({ isOffered: false }))
  // Hotline's send_message is the wrapper's alone. Once the wrapper is registered it is the main
  // loop's one SendMessage; a subagent keeps the built-in, which sends as that subagent (a
  // plugin's call carries no agentId).
  on('tool.offer', { tool: hotlineTool('send_message') }, async () => ({ isOffered: false }))
  on('tool.offer', { tool: NATIVE }, async ($, e, next) => (wrapped && e.agentId === undefined ? { isOffered: false } : next(e)))

  // The wrapper may do no more than the call it makes: its verdict is the stricter of its own
  // and the routed call's (a plugin's `$.tool.call` runs past rules and asks). A bare name's
  // Hotline fallback is checked when it is tried.
  on('tool.check', { tool: WRAPPER }, async ($, e, next) => {
    const own: any = await next(e)
    const call = routed((e.input ?? {}) as Record<string, unknown>, e.agentId)
    if (!call) return own
    const verdict: any = stricter(own, await checkCall($, call))
    return verdict.reason === undefined ? verdict : { ...verdict, reason: scrubMember(verdict.reason, member?.sessionId) }
  })

  // The model's SendMessage: `<namespace>/<name>` goes to Hotline, anything else to the
  // built-in, and a bare name no local agent answers to is tried once as Hotline's
  // `default/<name>`. Each callee gets its own fields only.
  on('tool.run', { tool: WRAPPER }, async ($, e) => {
    const args = e as unknown as Record<string, unknown>
    const id = member?.sessionId
    const wrong = misfit(args)
    if (wrong) return { result: wrong, isError: true }
    if (isHotlineAddress(args.to)) {
      touchPoller()
      // A subagent waits inline, as in 0.3.2: its late reply would land in the main chat's channel.
      if (!channelArmed() || !id || (e as any).agentId !== undefined) return answer($, await hotlineSend($, args), id)
      const sent = await racedSend($, hotlineCall(args), args.wait_seconds, id)
      return 'late' in sent ? { result: LATER(String(args.to)) } : answer($, sent.r, id)
    }
    if ((e as any).agentId !== undefined) return { result: SUBAGENT_LOCAL, isError: true }
    const native = await relay($, { tool: NATIVE, ...nativeArgs(args) })
    const fallback = fallbackTarget(args.to)
    if (fallback && isUnreachable(native)) {
      const call = hotlineCall({ ...args, to: fallback })
      if ((await checkCall($, call)).decision === 'allow') {
        touchPoller()
        const sent = channelArmed() && id ? await racedSend($, call, args.wait_seconds, id) : { r: await relay($, call) }
        if ('late' in sent) return { result: LATER(fallback) }
        const r = sent.r
        if (r?.deny === undefined && !r?.isError) return answer($, r, id)
      }
    }
    return answer($, native, id)
  })

  // The model never reads the inbox itself, at `_next` or at a one-use `nxt_<32 hex>`: a read
  // acknowledges what the read before it gave, and spends the plugin's address, so a read here
  // would take mail the plugin never delivers. Main thread and subagents alike; the mod's own
  // reads (S5) pass. kb-agents' read_resource and Bash URIs arrive here as kb-agents' calls.
  // A `hotline-event://` URI the notice expansion never swapped (any `server`) is answered here
  // from the plugin's store, never by a server: the main thread's read gets the framed message,
  // which then counts as delivered, or a plain miss; a subagent's is refused.
  on('tool.call', { tool: 'ReadMcpResourceTool' }, async ($, e, next) => {
    const uri = String((e as any).uri ?? '')
    if (new RegExp(`^\\s*${EVENT_SCHEME}:`, 'i').test(uri)) {
      // Only the model's own read: kb-agents forwards a subagent's read_resource with no agentId.
      if (!isModelCall(next) || isSubagent(e)) return { deny: EVENTS_DENY }
      const framed = await readEvent($, uri)
      const key = eventKey(uri)
      if (framed === undefined || key === undefined) {
        const error = `Resource not found: ${uri}`
        return { result: { contents: [], error }, text: error } as any
      }
      await confirmKeys($, [key])
      return { result: { contents: [{ uri, mimeType: 'text/plain', text: framed }] }, text: framed } as any
    }
    if (isInboxNext((e as any).uri) && !isOwn(e, next)) return { deny: INBOX_DENY }
    return next(e)
  })

  // `ListAgents` ends with Hotline's agents, less what its own answer already shows and this
  // chat's own member. The model reads `result.listing` (S3). No join is needed. Not for the
  // mod's own call (`chatTitle`, S5), a subagent's, or a denied or errored one; a failed read
  // leaves the answer as it was.
  on('tool.call', { tool: 'ListAgents' }, async ($, e, next) => {
    const r: any = await next(e)
    if (isOwn(e, next) || isSubagent(e) || r?.deny !== undefined || r?.isError) return r
    try {
      const stop = new AbortController()
      const timeout = Symbol('timeout')
      let read: any
      try {
        read = await Promise.race([
          ownCall($, { tool: 'ReadMcpResourceTool', server: SERVER, uri: AGENTS_INDEX }),
          $.clock.sleep(AGENTS_WAIT_MS, { signal: stop.signal }).then(() => timeout, () => new Promise<never>(() => {})),
        ])
      } finally {
        stop.abort()
      }
      if (read === timeout) throw new Error(`no answer in ${AGENTS_WAIT_MS} ms`)
      if (read?.deny !== undefined || read?.isError) throw new Error(String(read.deny ?? read.text ?? read.result))
      const rows = agentRows(resourceText(await toolText($, read), AGENTS_INDEX))
      const section = agentsSection(rows, nativeNames(r?.result), member?.address)
      if (!section || typeof r?.result?.listing !== 'string') return r
      return { ...r, result: { ...r.result, listing: `${r.result.listing}\n\n${section}` } }
    } catch (err) {
      await $.ui.log(`hotline: the agents index failed: ${(err as Error).message}`, { to: 'debug' })
      return r
    }
  })

  // A `/clear` starts a new session: it joins afresh at its first prompt, and mail kept for the
  // old one never reaches it.
  // The previous session's channel is stopped and its files removed (its Monitor survives
  // `/clear`; its mail is dropped, as `pending` is), then stale files of other sessions go.
  on('session.start', async ($, e, next) => {
    ;(await stopChannel($, { remove: true }))()
    resetSession()
    launchCwd = e.cwd
    started = e
    argv = await readArgv($)
    await sweepEvents($, String(await $.session.id()))
    try {
      await $.tool.register({
        name: WRAPPER_NAME,
        title: WRAPPER_NAME,
        description: wrapperDescription(await nativeText($)),
        inputSchema: INPUT_SCHEMA,
        isDeferred: true,
      })
      wrapped = true
    } catch (err) {
      // After /clear the wrapper may still be there: one already registered stays the one.
      if (/already (registered|exists)/i.test((err as Error).message)) return next(e)
      wrapped = false
      await fail($, `SendMessage not registered: ${(err as Error).message}`)
    }
    return next(e)
  })

  // Mail mid-turn: after the main thread's tool call, as hook context on its result, at most every
  // MID_TURN_MS. Only on the model's calls: never a plugin's, the mod's own included (its joins and
  // inbox reads come through here too, S5), nor a subagent's, nor a denied or errored call's (the
  // guard's refusals included). Their results never reach the model (context on an error isn't
  // shown), and `_next` would already have acknowledged the mail. A read in flight is skipped, not waited for: its mail goes out where it was asked.
  // While the channel is armed the inbox is the poller's: a tool result carries only mail handed
  // back (`pending`), with no read and so no interval; the model's call wakes the poller.
  on('tool.call', async ($, e, next) => {
    const r: any = await next(e)
    if (isModelCall(next) && !isSubagent(e)) touchPoller()
    if (!isModelCall(next) || isSubagent(e) || !member || r?.deny !== undefined || r?.isError) return r
    if (!channelArmed() && ((await $.clock.now()) - lastRead < MID_TURN_MS || reading)) return r
    const batch = await drain($, o)
    if (!batch.items.length && !batch.extra.length) return r
    return deliver($, batch, async blocks => ({ ...r, context: [...(r?.context ?? []), ...blocks] }))
  })

  // Subagents never raise prompt.submit (S5), so every prompt here is the main thread's. Mail
  // comes with a prompt the user typed or sent (S4), never a slash command's or one the user
  // doesn't see as typed (`isMeta`); anything else goes on unchanged, joined or not. It is passed
  // down as the prompt's context, each block on its own, so the user's words stay theirs.
  // A join ends every older read address, so it waits for the read in flight.
  // The channel's own Monitor notices come first: an event goes on as its framed messages; an
  // end re-arms (after its backoff, if it came quickly) and is dropped. Then, once joined, the
  // channel is armed before the prompt goes on (S2); while it is, the prompt carries only mail
  // handed back, never an inbox read.
  on('prompt.submit', async ($, e, next) => {
    const notice = await onMonitorNotice($, e)
    if (notice?.kind === 'event') {
      // Confirmed once handed on; if what lies beneath throws or drops it, its messages go to
      // `pending` by key, unconfirmed: whichever path delivers one first confirms it, and every
      // other path then drops it.
      const items = notice.keys.map((key, i) => ({ key, framed: notice.blocks[i] }))
      let r: any
      try {
        r = await next(notice.e)
      } catch (err) {
        keepPending(items, { front: true })
        throw err
      }
      if (r?.drop !== undefined) keepPending(items, { front: true })
      else await confirmKeys($, notice.keys)
      return r
    }
    if (notice?.kind === 'drop') {
      // Every line already delivered (a reload's leftovers): the delivered count moves past them.
      await confirmKeys($, [])
      return { drop: 'hotline: events already delivered' }
    }
    if (notice?.kind === 'ended') {
      // A new arm's first poll comes soon: it writes the mail `pending` holds into the channel.
      await rearmChannel($, String(await $.session.id()), notice.expired, touchPoller)
      return { drop: REARMED }
    }
    await exclusive(() => ensureJoined($, o), undefined, { joined: false })
    const wasArmed = channelArmed()
    if (member && channelWanted(started, argv) && (await armChannel($, member.sessionId))) startPoller($, o)
    touchPoller()
    if (!member || !mailOrigin(e.origin) || e.command || e.isMeta) return next(e)
    // The prompt that arms takes the mail already waiting, as before the channel: the first poll is
    // POLL_MIN_MS away.
    const batch = !wasArmed && channelArmed() ? await exclusive(() => drainNow($, o), { items: [], extra: [] } as Batch) : await drain($, o)
    if (!batch.items.length && !batch.extra.length) return next(e)
    return deliver($, batch, blocks => next({ ...e, context: [...(e.context ?? []), ...blocks] }))
  })
  // The person's or the model's TaskStop of the channel's Monitor is a stop for the session: its
  // undelivered mail comes with the next prompt or tool result. The mod's own stops pass.
  on('tool.call', { tool: 'TaskStop' }, async ($, e, next) => {
    const r: any = await next(e)
    if (isOwn(e, next) || r?.deny !== undefined || r?.isError) return r
    const id = (e as any).task_id ?? (e as any).shell_id
    if (typeof id === 'string') await onTaskStop($, id)
    return r
  })
  // Leaves Hotline when the chat ends (S5: subagents never raise session.end). Under `-p` the
  // event can't call MCP (S2), so the leave is tried and its failure kept to debug; the member
  // lapses offline on Hotline's side. The membership is cleared either way.
  // The channel's Monitor is stopped and its files removed, a TaskStop failure caught.
  // A `/clear` raises only this (reason `clear`, no session.start): the reset here is what lets the
  // new session join, arm and read afresh, with nothing of the old one's.
  // Order matters under the end's short bound (L7): the files go first, then the leave, then the
  // Monitor's TaskStop, fired and not awaited (at a signal it never settles), and nothing after it.
  on('session.end', async ($, e, next) => {
    const stopMonitor = await stopChannel($, { remove: true })
    const was = member
    resetSession()
    if (was) {
      try {
        const r = await ownCall($, { tool: hotlineTool('leave'), member_id: memberId(was.sessionId) })
        if (r?.isError || r?.deny) await $.ui.log(`hotline: leave failed: ${String(r.deny ?? r.text ?? r.result)}`, { to: 'debug' })
        else await $.ui.log(`hotline: left ${was.address}`, { to: 'debug' })
      } catch (err) {
        await $.ui.log(`hotline: leave failed: ${(err as Error).message}`, { to: 'debug' })
      }
    }
    stopMonitor()
    return next(e)
  })
}
