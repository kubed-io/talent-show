// The events channel: one Monitor tailing a file in the plugin's data folder, the file's lines
// written through one queue, and its notices expanded back into the framed messages. Holds the
// channel's state; every change to the file and its store goes through `mutate`.

import { scrubMember } from './hotline.ts'
import {
  MONITOR_DESCRIPTION,
  MONITOR_TIMEOUT_MS,
  eventKey,
  eventUri,
  eventsName,
  expandNotice,
  monitorCommand,
  noticeParts,
  undelivered,
} from './events.ts'
import { delivered as confirmed, fail, keepPending, ownCall } from './register.ts'

// An end this soon after arming is a failure; failures wait these long before re-arming, and the
// one after the last turns the channel off for the session.
export const QUICK_END_MS = 60_000
export const REARM_BACKOFF_MS = [1_000, 5_000, 30_000]
// A `tail` gone this close to the Monitor's timeout waits for the expiry notice (Task 6).
export const EXPIRY_GRACE_MS = 5_000
// What a dropped end notice prints under stream-json and `-p` (S1).
export const REARMED = 'hotline: events channel re-armed'

// The full framed message of each key, beside the events file.
export type Store = Record<string, { framed: string; at: number }>

// The Monitor's task id while armed.
let taskId: string | undefined
// The events file; its store is `<path>.msgs`. Kept from the first arm until stopped.
let path: string | undefined
let sessionOf: string | undefined
// How many of the file's first lines a notice has confirmed. Only `armChannel` drops them.
let delivered = 0
// The writes not yet confirmed, in file order: their keys and how many lines each appended.
let writes: { at: number; keys: string[]; lines: number }[] = []
// Off for the session: given up, denied, or stopped.
let stopped = false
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

// The queue over the events file and its store: each change reads both, then writes what it
// gives back. A step that rejects never breaks the chain.
// `after` runs once both writes landed, still inside the step.
export function mutate<T>(
  $: any,
  change: (f: { text: string; store: Store }) => { text?: string; store?: Store; value: T; after?: () => void },
): Promise<T> {
  const step = async (): Promise<T> => {
    const at = path
    if (!at) throw new Error('the events channel has no file')
    const text = await readOr($, at)
    const store = parseStore(await readOr($, `${at}.msgs`))
    const r = change({ text, store })
    if (r.text !== undefined) await $.fs.write(at, r.text)
    if (r.store !== undefined) await $.fs.write(`${at}.msgs`, JSON.stringify(r.store))
    r.after?.()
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
  stopping = false
  armedAt = 0
  everArmed = false
  failures = 0
  waiting = false
  arming = undefined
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
    // S4: the delivered prefix goes only here, before a new Monitor tails the file. The write
    // creates the file 0600 in a 0700 `events/` (S10).
    await mutate($, ({ text }) => ({ text: undelivered(text, delivered), value: undefined, after: () => (delivered = 0) }))
    const r = await ownCall($, { tool: 'Monitor', description: MONITOR_DESCRIPTION, command: monitorCommand(path), timeout_ms: MONITOR_TIMEOUT_MS })
    const id = r?.result?.taskId
    if (r?.deny !== undefined || r?.isError || typeof id !== 'string') throw new Error(String(r?.deny ?? r?.text ?? r?.result ?? 'no task id'))
    taskId = id
    everArmed = true
    armedAt = await $.clock.now()
    return true
  } catch (err) {
    const why = `events channel off: ${scrubMember((err as Error).message, sessionId)}`
    // A re-arm that fails hands back what the file still holds; a first arm has nothing to give.
    if (everArmed) await disarm($, why)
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
// already written are left out. False (never a throw) when not armed or the write failed: the
// caller then hands the framed messages to `pending`.
export async function writeEvents($: any, events: { key: string; line: string; framed: string }[]): Promise<boolean> {
  if (!taskId || !path) return false
  try {
    const now = await $.clock.now()
    await mutate($, ({ text, store }) => {
      const fresh = events.filter(ev => !confirmed.has(ev.key, now) && !(ev.key in store))
      const keys = [...new Set(fresh.map(ev => ev.key))]
      const lines: string[] = []
      const next: Store = { ...store }
      for (const key of keys) {
        const ev = fresh.find(x => x.key === key)!
        lines.push(scrubMember(ev.line, sessionOf).replace(/[\r\n]+/g, ' '))
        next[key] = { framed: scrubMember(ev.framed, sessionOf), at: now }
      }
      if (!lines.length) return { value: undefined }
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
function isMonitorNotice(e: any, id: string | undefined): boolean {
  return id !== undefined && e?.origin?.kind === 'task-notification' && typeof e?.text === 'string' && e.text.includes(`<task-id>${id}</task-id>`)
}

// The lines of an `<event>` whose URI names a key already confirmed are cut.
function cutConfirmed(text: string, now: number): string {
  const open = text.indexOf('<event>')
  const close = text.lastIndexOf('</event>')
  if (open < 0 || close < open) return text
  const start = open + '<event>'.length
  const kept = text
    .slice(start, close)
    .split('\n')
    .filter(line => {
      const key = eventKey(/^(\S+) /.exec(line)?.[1] ?? '')
      return key === undefined || !confirmed.has(key, now)
    })
  return text.slice(0, start) + kept.join('\n') + text.slice(close)
}

// A notice of the channel's Monitor: an event comes back expanded (or `drop` when nothing is left
// of it), an end as 'ended' (`expired` for the Monitor's timeout). Undefined for anything else.
export async function onMonitorNotice(
  $: any,
  e: any,
): Promise<{ kind: 'event'; e: any; keys: string[]; blocks: string[] } | { kind: 'drop' } | { kind: 'ended'; expired: boolean } | undefined> {
  if (!isMonitorNotice(e, taskId)) return undefined
  const parts = noticeParts(e.text)
  if (!parts) return undefined
  const now = await $.clock.now()
  if (parts.status !== undefined || parts.expired) {
    taskId = undefined
    return { kind: 'ended', expired: parts.expired || now >= armedAt + MONITOR_TIMEOUT_MS }
  }
  const out = await mutate($, ({ store }) => {
    const first = eventKey(/^(\S+) /.exec(parts.body.split('\n')[0] ?? '')?.[1] ?? '')
    const write = first === undefined ? undefined : writes.find(w => w.keys.includes(first))
    const extra = (write?.keys ?? []).filter(k => !confirmed.has(k, now))
    const x = expandNotice(cutConfirmed(e.text, now), k => store[k]?.framed, extra)
    return { value: { ...x, blocks: x.keys.map(k => store[k].framed) } }
  })
  if (!out.keys.length && !out.missing.length) return { kind: 'drop' }
  const notes = out.missing.map(k => `A Hotline event's text was not kept: ${eventUri(k)}`)
  const expanded = { ...e, text: out.text, ...(notes.length ? { context: [...(e.context ?? []), ...notes] } : {}) }
  return { kind: 'event', e: expanded, keys: out.keys, blocks: out.blocks }
}

// The keys of a notice that was handed on (or whose messages went to `pending`): confirmed, and
// each leading write whose every key is confirmed counts as delivered. In the queue, so an arm's
// drop of the delivered prefix never misses it.
export async function confirmKeys($: any, keys: string[]): Promise<void> {
  const now = await $.clock.now()
  for (const k of keys) confirmed.add(k, now)
  if (!path) return
  await mutate($, () => ({
    value: undefined,
    after: () => {
      while (writes.length && writes[0].keys.every(k => confirmed.has(k, now))) delivered += writes.shift()!.lines
    },
  })).catch(() => undefined)
}

// After an end notice: an expiry or a late end re-arms at once (an expiry resets the count); an
// end within QUICK_END_MS of arming is a failure and waits its backoff; past the last, the channel
// is given up.
export async function rearmChannel($: any, sessionId: string, expired: boolean): Promise<boolean> {
  const now = await $.clock.now()
  if (expired) failures = 0
  else if (now - armedAt < QUICK_END_MS) {
    failures++
    if (failures > REARM_BACKOFF_MS.length) {
      await disarm($, 'the events channel kept failing; Hotline mail comes with your prompts')
      return false
    }
    waiting = true
    try {
      await $.clock.sleep(REARM_BACKOFF_MS[failures - 1])
    } finally {
      waiting = false
    }
  }
  return await armChannel($, sessionId)
}

// The channel off for the session: the file's undelivered lines go to `pending` as their framed
// messages, less any already confirmed. The file is left as it is: no `tail` reads it any more.
export async function disarm($: any, why: string): Promise<void> {
  stopped = true
  taskId = undefined
  if (path) {
    try {
      const now = await $.clock.now()
      const blocks = await mutate($, ({ text, store }) =>
        ({
          value: undelivered(text, delivered)
            .split('\n')
            .map(line => eventKey(/^(\S+) /.exec(line)?.[1] ?? ''))
            .filter((k): k is string => k !== undefined && !confirmed.has(k, now) && store[k] !== undefined)
            .map(k => store[k].framed),
        }),
      )
      keepPending(blocks)
    } catch (err) {
      await $.ui.log(`hotline: events hand-back failed: ${(err as Error).message}`, { to: 'debug' })
    }
  }
  delivered = 0
  writes = []
  await fail($, why)
}

// The mod stops its Monitor (errors caught) and clears the channel; `remove` deletes the file and
// what lies beside it.
export async function stopChannel($: any, { remove }: { remove: boolean }): Promise<void> {
  const id = taskId
  const at = path
  stopping = true
  try {
    if (id) await ownCall($, { tool: 'TaskStop', task_id: id })
  } catch (err) {
    await $.ui.log(`hotline: TaskStop failed: ${(err as Error).message}`, { to: 'debug' })
  } finally {
    stopping = false
  }
  taskId = undefined
  delivered = 0
  writes = []
  if (remove && at) {
    path = undefined
    for (const p of [at, `${at}.msgs`, `${at}.json`]) {
      try {
        await $.fs.remove(p)
      } catch {}
    }
  }
}
