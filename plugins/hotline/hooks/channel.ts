// The events channel: one Monitor tailing a file in the plugin's data folder, the file's lines
// written through one queue, and its notices expanded back into the framed messages. Holds the
// channel's state; every change to the file and its store goes through `mutate`.

import { scrubMember } from './hotline.ts'
import {
  EVENTS_TTL_MS,
  MONITOR_DESCRIPTION,
  MONITOR_TIMEOUT_MS,
  RECENT_MS,
  eventKey,
  eventUri,
  eventsName,
  expandNotice,
  monitorCommand,
  noticeParts,
  tailPattern,
  undelivered,
} from './events.ts'
import { delivered as confirmed, fail, inFlight, keepPending, ownCall } from './register.ts'

// An end this soon after arming is a failure; failures wait these long before re-arming, and the
// one after the last turns the channel off for the session.
export const QUICK_END_MS = 60_000
export const REARM_BACKOFF_MS = [1_000, 5_000, 30_000]
// A `tail` gone this close to the Monitor's timeout waits for the expiry notice (Task 6).
export const EXPIRY_GRACE_MS = 5_000
// What a dropped end notice prints under stream-json and `-p` (S1).
export const REARMED = 'hotline: events channel re-armed'
// What a real stop shows: the person's or the model's TaskStop, or a `tail` gone early.
export const STOPPED = 'the events channel was stopped; Hotline mail comes with your prompts until the next session'
export const TAIL_GONE = "the events channel's watch ended early; Hotline mail comes with your prompts until the next session"

// The full framed message of each key, beside the events file; `done`, when its delivery was
// confirmed (kept across a reload, where the delivery rule's set is not); `alias`, the key of the
// same text by another path (mail repeating a reply, hotline#120), confirmed with it.
export type Store = Record<string, { framed: string; at: number; done?: number; alias?: string }>
// A mail repeating reply `key` was delivered: the delivery rule's set holds this, never `key`
// itself, so mail only ever stands in for a reply, never for other mail.
export function repeatOf(key: string): string {
  return `a:${key}`
}
// An event to write: its key, its line, its framed message, and the key it may repeat.
export type LineEvent = { key: string; line: string; framed: string; alias?: string }
// The channel's state beside the events file (`<path>.json`), so a reload of the plugin picks up
// where it left off: the Monitor to stop, the delivered prefix, a stop that holds.
type Sidecar = { taskId: string | null; delivered: number; stopped: boolean }

// The Monitor's task id while armed.
let taskId: string | undefined
// The events file; its store is `<path>.msgs`. Kept from the first arm until stopped.
let path: string | undefined
let sessionOf: string | undefined
// How many of the file's first lines a notice has confirmed. Only `armChannel` drops them.
let delivered = 0
// The writes not yet confirmed, in file order: their keys and how many lines each appended.
let writes: { at: number; keys: string[]; lines: number }[] = []
// Off for this process: given up, denied, or stopped.
let stopped = false
// A real stop (the person's or the model's TaskStop, a dead `tail`): saved, so it holds across a
// reload. A denied or given-up arm is this process's only; the next one tries again.
let held = false
// A stop of the mod's own in flight (its TaskStop isn't the model's).
let stopping = false
let armedAt = 0
// Whether a Monitor of this session ever ran: then the file may hold lines to hand back.
let everArmed = false
let failures = 0
// A re-arm waiting out its backoff: prompts don't arm meanwhile.
let waiting = false
let arming: Promise<boolean> | undefined
let queue: Promise<unknown> = Promise.resolve()
// The sidecar as last written, so a step that changed nothing writes nothing. Nothing is saved
// before the first arm has read it: a read of an event URI before then must not clobber it.
let saved: string | undefined
let sideRead = false
// The first arm found a sidecar: the file may hold a reload's leftover lines.
let reloaded = false
// Every Monitor this process ended, stopped or gave up, of any session: a notice of one still in
// flight is dropped, as its lines are handed back or tailed again by the next Monitor.
const retired = new Set<string>()

async function readOr($: any, at: string): Promise<string> {
  try {
    return String(await $.fs.read(at))
  } catch {
    return ''
  }
}

function parseStore(raw: string): Store {
  try {
    const s = JSON.parse(raw)
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {}
  } catch {
    return {}
  }
}

function parseSidecar(raw: string): Sidecar | undefined {
  try {
    const s = JSON.parse(raw)
    if (!s || typeof s !== 'object') return undefined
    return {
      taskId: typeof s.taskId === 'string' ? s.taskId : null,
      delivered: Number.isInteger(s.delivered) && s.delivered > 0 ? s.delivered : 0,
      stopped: s.stopped === true,
    }
  } catch {
    return undefined
  }
}

// A key whose delivery was confirmed: in the delivery rule's set, or marked in the store.
function isDone(key: string, now: number, store: Store): boolean {
  return confirmed.has(key, now) || store[key]?.done !== undefined
}

// The queue over the events file, its store and sidecar: each change reads the file and the store
// (and the sidecar, when `side`), then writes what it gives back, the store first: a line is
// never written without its framed message, and a store write undone when the line's write
// fails. A step that rejects never breaks the chain. `after` runs once both writes landed, still
// inside the step; then the sidecar is saved if the state changed (a failed save is debug only).
export function mutate<T>(
  $: any,
  change: (f: { text: string; store: Store; side?: Sidecar }) => { text?: string; store?: Store; value: T; after?: () => void; touch?: boolean },
  { side = false }: { side?: boolean } = {},
): Promise<T> {
  const step = async (): Promise<T> => {
    const at = path
    if (!at) throw new Error('the events channel has no file')
    const text = await readOr($, at)
    const raw = await readOr($, `${at}.msgs`)
    const store = parseStore(raw)
    const r = change({ text, store, side: side ? parseSidecar(await readOr($, `${at}.json`)) : undefined })
    if (r.store !== undefined) await $.fs.write(`${at}.msgs`, JSON.stringify(r.store))
    if (r.text !== undefined) {
      try {
        await $.fs.write(at, r.text)
      } catch (err) {
        if (r.store !== undefined) await $.fs.write(`${at}.msgs`, raw || '{}').catch(() => undefined)
        throw err
      }
    }
    r.after?.()
    const now = JSON.stringify({ taskId: taskId ?? null, delivered, stopped: held } satisfies Sidecar)
    if (sideRead && (now !== saved || r.touch) && path === at) {
      try {
        await $.fs.write(`${at}.json`, now)
        saved = now
      } catch (err) {
        await $.ui.log(`hotline: events sidecar not saved: ${(err as Error).message}`, { to: 'debug' })
      }
    }
    return r.value
  }
  const run = queue.then(step, step)
  queue = run.catch(() => undefined)
  return run
}

// S3: interactive, or a host feeding stream-json (the Agent SDK too). A plain `-p` never arms: an
// armed Monitor would keep it alive until the timeout.
export function channelWanted(start: any, argv: string): boolean {
  return start?.isInteractive === true || /(?:^|\s)--input-format(?:\s+|=)stream-json(?:\s|$)/.test(argv)
}

export function channelArmed(): boolean {
  return taskId !== undefined
}

// When the current Monitor was armed: a new value is a new arm.
export function channelArmedAt(): number {
  return armedAt
}

// Which of these keys were confirmed: in the delivery rule's set, or marked in the store. Never
// throws: without a store, the set alone.
export async function settled($: any, keys: string[]): Promise<Set<string>> {
  const now = await $.clock.now()
  const done = new Set(keys.filter(k => confirmed.has(k, now)))
  if (!path || done.size === keys.length) return done
  try {
    return await mutate($, ({ store }) => ({ value: new Set(keys.filter(k => isDone(k, now, store))) }))
  } catch {
    return done
  }
}

// Rewrites the store and the sidecar as they are, so their mtime is now and another chat's sweep
// (EVENTS_TTL_MS) never takes a live chat's files. The events file is never rewritten (S4).
export async function refreshFiles($: any): Promise<void> {
  if (path) await mutate($, ({ store }) => ({ store, value: undefined, touch: true })).catch(() => undefined)
}

// Off for the rest of the session: given up, denied or stopped.
export function channelOff(): boolean {
  return stopped
}

// The mod's own stop is in flight.
export function channelStopping(): boolean {
  return stopping
}

// Session start: a new session's channel starts unarmed and on.
export function resetChannel(): void {
  taskId = undefined
  path = undefined
  sessionOf = undefined
  delivered = 0
  writes = []
  stopped = false
  held = false
  stopping = false
  armedAt = 0
  everArmed = false
  failures = 0
  waiting = false
  arming = undefined
  saved = undefined
  sideRead = false
  reloaded = false
}

async function eventsPath($: any, sessionId: string): Promise<string | undefined> {
  const env = await $.process.hookEnv()
  const data = String(env?.CLAUDE_PLUGIN_DATA ?? '').replace(/\/+$/, '')
  return data ? `${data}/events/${await eventsName(sessionId)}` : undefined
}

async function armOnce($: any, sessionId: string): Promise<boolean> {
  if (taskId) return true
  if (stopped || waiting) return false
  try {
    path ??= await eventsPath($, sessionId)
    if (!path) return !!(await fail($, 'events channel off: no plugin data folder'))
    sessionOf = sessionId
    // A reload of the plugin in the same session: the sidecar holds what the last load knew. A
    // stop holds; the Monitor it left is stopped before the file is shortened (S4).
    if (!everArmed) {
      const side = await mutate($, ({ side }) => ({ value: side }), { side: true })
      if (side) delivered = Math.max(delivered, side.delivered)
      if (side?.stopped) {
        // The lines the last load left undelivered come with the next prompt.
        sideRead = true
        stopped = true
        held = true
        await handBack($)
        await $.ui.log('hotline: events channel off: stopped earlier in this session', { to: 'debug' })
        return false
      }
      if (side?.taskId) {
        stopping = true
        try {
          await ownCall($, { tool: 'TaskStop', task_id: side.taskId })
        } catch {
        } finally {
          stopping = false
        }
      }
      reloaded = side !== undefined
      sideRead = true
    }
    // S4: the delivered prefix goes only here, before a new Monitor tails the file. The write
    // creates the file 0600 in a 0700 `events/` (S10). Store entries confirmed longer than the
    // delivery window ago go too, unless a line still left names them. Lines no write records
    // (a reload's) count as one write each, so a notice's confirmation moves past them.
    const now = await $.clock.now()
    await mutate($, ({ text, store }) => {
      const rest = undelivered(text, delivered)
      const lines = rest.split('\n').filter(l => l !== '')
      const named = new Set(lines.map(l => eventKey(/^(\S+) /.exec(l)?.[1] ?? '')))
      const kept: Store = {}
      for (const [k, v] of Object.entries(store)) if (v.done === undefined || now - v.done < RECENT_MS || named.has(k)) kept[k] = v
      const tracked = writes.reduce((n, w) => n + w.lines, 0)
      const untracked = lines.slice(0, Math.max(0, lines.length - tracked)).map(l => {
        const k = eventKey(/^(\S+) /.exec(l)?.[1] ?? '')
        return { at: now, keys: k === undefined ? [] : [k], lines: 1 }
      })
      const pruned = Object.keys(kept).length !== Object.keys(store).length
      return {
        text: rest,
        ...(pruned ? { store: kept } : {}),
        value: undefined,
        after: () => {
          delivered = 0
          writes = [...untracked, ...writes]
        },
      }
    })
    const r = await ownCall($, { tool: 'Monitor', description: MONITOR_DESCRIPTION, command: monitorCommand(path), timeout_ms: MONITOR_TIMEOUT_MS })
    const id = r?.result?.taskId
    if (r?.deny !== undefined || r?.isError || typeof id !== 'string') throw new Error(String(r?.deny ?? r?.text ?? r?.result ?? 'no task id'))
    taskId = id
    everArmed = true
    armedAt = await $.clock.now()
    await save($)
    return true
  } catch (err) {
    const why = `events channel off: ${scrubMember((err as Error).message, sessionId)}`
    // A re-arm that fails hands back what the file still holds; so does a first arm after a
    // reload left lines in it. Otherwise there is nothing to give.
    if (everArmed || reloaded) await disarm($, why)
    else {
      stopped = true
      await fail($, why)
    }
    return false
  }
}

// Arms the channel once per session: true when armed (already, or now); false when off.
export async function armChannel($: any, sessionId: string): Promise<boolean> {
  if (taskId) return true
  if (arming) return await arming
  const mine = armOnce($, sessionId)
  arming = mine
  try {
    return await mine
  } finally {
    if (arming === mine) arming = undefined
  }
}

// Appends each event's line and keeps its framed message, in one step. Keys already confirmed or
// already written are left out. A key that is no event's (the more-line's `n:<time>`) is written
// as its line only: never stored, recorded or confirmed. False (never a throw) when not armed or
// the write failed: the caller then hands the framed messages to `pending`. Mail repeating a reply
// confirmed or still in the file, and a reply some mail repeats likewise, is left out too: the
// other is delivered instead.
export async function writeEvents($: any, events: LineEvent[]): Promise<boolean> {
  if (!taskId || !path) return false
  try {
    const now = await $.clock.now()
    await mutate($, ({ text, store }) => {
      const live = (k: string | undefined) => k !== undefined && (confirmed.has(k, now) || (k in store && store[k].done === undefined))
      const repeated = new Set(Object.values(store).flatMap(v => (v.alias !== undefined && v.done === undefined ? [v.alias] : [])))
      const fresh = events.filter(
        ev => !isDone(ev.key, now, store) && !(ev.key in store) && !live(ev.alias) && !repeated.has(ev.key) && !confirmed.has(repeatOf(ev.key), now),
      )
      const all = [...new Set(fresh.map(ev => ev.key))]
      const keys = all.filter(k => eventKey(eventUri(k)) === k)
      const lines: string[] = []
      const next: Store = { ...store }
      for (const key of all) {
        const ev = fresh.find(x => x.key === key)!
        lines.push(scrubMember(ev.line, sessionOf).replace(/[\r\n]+/g, ' '))
        if (keys.includes(key)) next[key] = { framed: scrubMember(ev.framed, sessionOf), at: now, ...(ev.alias ? { alias: ev.alias } : {}) }
      }
      // A more-line alone tells of nothing written.
      if (!keys.length) return { value: undefined }
      const base = text === '' || text.endsWith('\n') ? text : `${text}\n`
      // Recorded only once both writes landed: a failed write leaves no write behind.
      const after = () => void writes.push({ at: now, keys, lines: lines.length })
      return { text: base + lines.map(l => `${l}\n`).join(''), store: next, value: undefined, after }
    })
    return true
  } catch (err) {
    await $.ui.log(`hotline: events write failed: ${(err as Error).message}`, { to: 'debug' })
    return false
  }
}

// The channel's Monitor notice (S1), or undefined for anything else.
// The envelope's own task id, never one a foreign notice quotes in its body.
function noticeTask(e: any): string | undefined {
  return e?.origin?.kind === 'task-notification' && typeof e?.text === 'string' ? noticeParts(e.text)?.taskId : undefined
}

function isMonitorNotice(e: any, id: string | undefined): boolean {
  return id !== undefined && noticeTask(e) === id
}

// A notice of a Monitor this process no longer runs.
function isRetired(e: any): boolean {
  const id = noticeTask(e)
  return id !== undefined && retired.has(id)
}

function retire(id: string | undefined): void {
  if (id !== undefined) retired.add(id)
}

// The lines of an `<event>` whose URI names a key already confirmed, or taken from `pending` by a
// delivery still in flight, are cut.
function cutConfirmed(text: string, now: number, store: Store): string {
  const open = text.indexOf('<event>')
  const close = text.lastIndexOf('</event>')
  if (open < 0 || close < open) return text
  const start = open + '<event>'.length
  const kept = text
    .slice(start, close)
    .split('\n')
    .filter(line => {
      const key = eventKey(/^(\S+) /.exec(line)?.[1] ?? '')
      return key === undefined || !(isDone(key, now, store) || inFlight.has(key))
    })
  return text.slice(0, start) + kept.join('\n') + text.slice(close)
}

// A notice of the channel's Monitor: an event comes back expanded (or `drop` when nothing is left
// of it), an end as 'ended' (`expired` for the Monitor's timeout). Undefined for anything else.
export async function onMonitorNotice(
  $: any,
  e: any,
): Promise<{ kind: 'event'; e: any; keys: string[]; blocks: string[] } | { kind: 'drop' } | { kind: 'ended'; expired: boolean } | undefined> {
  if (!isMonitorNotice(e, taskId)) return isRetired(e) ? { kind: 'drop' } : undefined
  const parts = noticeParts(e.text)
  if (!parts) return undefined
  const now = await $.clock.now()
  if (parts.status !== undefined || parts.expired) {
    retire(taskId)
    taskId = undefined
    await save($)
    return { kind: 'ended', expired: parts.expired || now >= armedAt + MONITOR_TIMEOUT_MS }
  }
  const out = await mutate($, ({ store }) => {
    const first = eventKey(/^(\S+) /.exec(parts.body.split('\n')[0] ?? '')?.[1] ?? '')
    const write = first === undefined ? undefined : writes.find(w => w.keys.includes(first))
    const extra = (write?.keys ?? []).filter(k => !isDone(k, now, store) && !inFlight.has(k))
    const x = expandNotice(cutConfirmed(e.text, now, store), k => store[k]?.framed, extra)
    return { value: { ...x, blocks: x.keys.map(k => store[k].framed) } }
  })
  if (!out.keys.length && !out.missing.length) return { kind: 'drop' }
  const notes = out.missing.map(k => `A Hotline event's text was not kept: ${eventUri(k)}`)
  const expanded = { ...e, text: out.text, ...(notes.length ? { context: [...(e.context ?? []), ...notes] } : {}) }
  return { kind: 'event', e: expanded, keys: out.keys, blocks: out.blocks }
}

// The keys of a notice that was handed on (or whose messages went to `pending`): confirmed (and
// marked so in the store), and each leading write whose every key is confirmed counts as
// delivered. In the queue, so an arm's drop of the delivered prefix never misses it. A mail's
// alias in the store is confirmed with it, as `repeatOf`.
export async function confirmKeys($: any, keys: string[]): Promise<void> {
  const now = await $.clock.now()
  for (const k of keys) confirmed.add(k, now)
  if (!path) return
  await mutate($, ({ store }) => {
    for (const k of keys) if (store[k]?.alias !== undefined) confirmed.add(repeatOf(store[k].alias!), now)
    return {
      value: undefined,
      ...(keys.some(k => store[k] && store[k].done === undefined)
        ? { store: Object.fromEntries(Object.entries(store).map(([k, v]) => [k, keys.includes(k) && v.done === undefined ? { ...v, done: now } : v])) }
        : {}),
      after: () => {
        const marked = { ...store }
        for (const k of keys) if (marked[k] && marked[k].done === undefined) marked[k] = { ...marked[k], done: now }
        while (writes.length && writes[0].keys.every(k => isDone(k, now, marked))) delivered += writes.shift()!.lines
      },
    }
  }).catch(() => undefined)
}

// Saves the sidecar if the state changed; never throws.
async function save($: any): Promise<void> {
  if (path) await mutate($, () => ({ value: undefined })).catch(() => undefined)
}

// The framed message an event URI names, from the store; undefined when it isn't kept (or the URI
// names no event). Reads before the first arm too: a reload's URIs still in the transcript.
export async function readEvent($: any, uri: string): Promise<string | undefined> {
  const key = eventKey(uri)
  if (key === undefined) return undefined
  try {
    path ??= await eventsPath($, String(await $.session.id()))
    if (!path) return undefined
    return await mutate($, ({ store }) => ({ value: store[key]?.framed }))
  } catch {
    return undefined
  }
}

// After an end notice: an expiry or a late end re-arms at once (an expiry resets the count); an
// end within QUICK_END_MS of arming is a failure and waits its backoff, off the caller's path (the
// end notice's prompt returns at once); past the last, the channel is given up. `armed` runs once
// a re-arm succeeded.
export async function rearmChannel($: any, sessionId: string, expired: boolean, armed: () => void): Promise<void> {
  const now = await $.clock.now()
  if (expired) failures = 0
  else if (now - armedAt < QUICK_END_MS) {
    failures++
    if (failures > REARM_BACKOFF_MS.length) {
      await disarm($, 'the events channel kept failing; Hotline mail comes with your prompts')
      return
    }
    waiting = true
    const ms = REARM_BACKOFF_MS[failures - 1]
    void (async () => {
      try {
        await $.clock.sleep(ms)
      } finally {
        // A `/clear` meanwhile started another session, whose own backoff this must not end.
        if (sessionOf === sessionId) waiting = false
      }
      if (sessionOf === sessionId && (await armChannel($, sessionId))) armed()
    })().catch(err => $.ui.log(`hotline: events re-arm failed: ${(err as Error).message}`, { to: 'debug' }))
    return
  }
  if (await armChannel($, sessionId)) armed()
}

// The file's lines past `delivered` go to `pending` as their framed messages, less any already
// confirmed; `delivered` then counts every line, so a later load never hands them back again.
async function handBack($: any): Promise<void> {
  if (!path) return
  try {
    const now = await $.clock.now()
    const blocks = await mutate($, ({ text, store }) => {
      const rest = undelivered(text, delivered).split('\n').filter(l => l !== '')
      return {
        value: rest
          .map(line => eventKey(/^(\S+) /.exec(line)?.[1] ?? ''))
          .filter((k): k is string => k !== undefined && !isDone(k, now, store) && store[k] !== undefined)
          .map(k => ({ key: k, framed: store[k].framed, ...(store[k].alias ? { alias: store[k].alias } : {}) })),
        after: () => {
          delivered += rest.length
          writes = []
        },
      }
    })
    keepPending(blocks)
  } catch (err) {
    await $.ui.log(`hotline: events hand-back failed: ${(err as Error).message}`, { to: 'debug' })
  }
}

// The channel off for this process (`hold`: for the session, across a reload too): the file's
// undelivered lines go to `pending`. The file is left as it is: no `tail` reads it any more.
export async function disarm($: any, why: string, { hold = false }: { hold?: boolean } = {}): Promise<void> {
  stopped = true
  if (hold) held = true
  retire(taskId)
  taskId = undefined
  await handBack($)
  writes = []
  await fail($, why)
}

// The mod retires its Monitor and clears the channel; `remove` deletes the file and what lies
// beside it, behind any write in flight (the queue), so nothing writes them again. The Monitor's
// own TaskStop is the returned call, never awaited here: at a signalled end it may never settle,
// and the session end's bound would cut what follows it (L7). Its failure is debug only.
export async function stopChannel($: any, { remove }: { remove: boolean }): Promise<() => void> {
  const id = taskId
  const at = path
  retire(id)
  stopped = true
  taskId = undefined
  delivered = 0
  writes = []
  if (remove && at) {
    path = undefined
    const gone = async () => {
      for (const p of [at, `${at}.msgs`, `${at}.json`]) {
        try {
          await $.fs.remove(p)
        } catch {}
      }
    }
    const run = queue.then(gone, gone)
    queue = run.catch(() => undefined)
    await run
  }
  return () => {
    if (!id) return
    stopping = true
    void Promise.resolve()
      .then(() => ownCall($, { tool: 'TaskStop', task_id: id }))
      .catch(err => $.ui.log(`hotline: TaskStop failed: ${(err as Error).message}`, { to: 'debug' }))
      .finally(() => {
        stopping = false
      })
  }
}

// A TaskStop that isn't the mod's own (the model's, the person's): of the channel's Monitor, a
// real stop, which holds for the session and hands the undelivered mail back.
export async function onTaskStop($: any, id: string): Promise<void> {
  if (!taskId || id !== taskId) return
  await disarm($, STOPPED, { hold: true })
}

// Whether the Monitor's `tail` still runs (S1): `pgrep` exit 1 is gone; anything else (found, or
// no `pgrep` to ask) counts as alive.
export async function tailAlive($: any): Promise<boolean> {
  if (!path) return false
  try {
    const r = await $.process.run(['pgrep', '-f', '-x', '--', tailPattern(path)])
    return r?.exitCode !== 1
  } catch {
    return true
  }
}

// Before each poll: a `tail` gone well before the Monitor's timeout is a stop (no notice comes
// for one, S1); gone near it waits for the expiry notice. True while the channel is armed.
export async function checkChannel($: any): Promise<boolean> {
  const id = taskId
  if (!id) return false
  if (await tailAlive($)) return taskId !== undefined
  if (taskId !== id) return channelArmed()
  if ((await $.clock.now()) >= armedAt + MONITOR_TIMEOUT_MS - EXPIRY_GRACE_MS) return true
  await disarm($, TAIL_GONE, { hold: true })
  return false
}

// Session start: events files of other sessions untouched for EVENTS_TTL_MS go, with their store
// and sidecar (a file and its siblings go by the newest of them). Never throws.
export async function sweepEvents($: any, sessionId: string): Promise<void> {
  try {
    const own = await eventsPath($, sessionId)
    if (!own) return
    const dir = own.slice(0, own.lastIndexOf('/'))
    const name = own.slice(dir.length + 1)
    const now = await $.clock.now()
    const newest = new Map<string, number>()
    for (const f of await $.fs.list(dir)) {
      if (f?.kind !== 'file') continue
      const base = String(f.name).replace(/\.(?:msgs|json)$/, '')
      newest.set(base, Math.max(newest.get(base) ?? 0, Number(f.mtimeMs) || 0))
    }
    for (const [base, at] of newest) {
      if (base === name || now - at <= EVENTS_TTL_MS) continue
      for (const p of [base, `${base}.msgs`, `${base}.json`]) {
        try {
          await $.fs.remove(`${dir}/${p}`)
        } catch {}
      }
    }
  } catch {
    // No `events/` yet (nothing ever armed), or no data folder: nothing to sweep.
  }
}
