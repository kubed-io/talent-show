// The events channel's pure parts: event keys and their URIs, the short line a Monitor carries,
// the notice it comes back as, and the timings. No `$` here, so it can be tested alone.

// A Monitor cuts a line at 500 characters and a notice at about 3,000 (S8): 20 lines and a
// more-line stay under it.
export const LINE_MAX = 130
// The most message text one framed event carries; the framing is never cut.
export const EVENT_MAX = 4000
export const EVENT_SCHEME = 'hotline-event'

export const MONITOR_DESCRIPTION = 'Hotline mail and replies for this chat'
export const MONITOR_TIMEOUT_MS = 1_800_000
// Other sessions' events files untouched this long are removed at session start.
export const EVENTS_TTL_MS = 86_400_000

// The delivery rule's set: a confirmed key is kept this long, and at most this many.
export const RECENT_MS = 600_000
export const RECENT_MAX = 1000

export const POLL_MIN_MS = 15_000
export const POLL_MAX_MS = 240_000

// A key's parts: a message id, a task id, a reply hash. No `:` or `/`, so a URI maps back whole;
// at most 40 characters (a task id is `tsk_<32 hex>`), so a URI always fits a line.
const ID = '[A-Za-z0-9_-]{1,40}'
// A no-reply or a failure carries its send's number (`none-2`): two in one task are two events.
const END = '(?:[0-9a-f]{8}|(?:none|failed)(?:-[0-9]{1,6})?)'
const KEY = new RegExp(`^(?:m:${ID}|r:${ID}:${END})$`)
const URI = new RegExp(`^${EVENT_SCHEME}://(m/${ID}|r/${ID}/${END})$`)

// A message or task id an event URI may carry.
export function isEventId(id: string): boolean {
  return new RegExp(`^${ID}$`).test(id)
}

// `m:1-0` is `hotline-event://m/1-0`; `r:t1:ab12cd34` is `hotline-event://r/t1/ab12cd34`.
export function eventUri(key: string): string {
  return `${EVENT_SCHEME}://${key.replace(/:/g, '/')}`
}

// The key an event URI names, or undefined for anything else.
export function eventKey(uri: string): string | undefined {
  const m = URI.exec(uri)
  if (!m) return undefined
  const key = m[1].replace(/\//g, ':')
  return KEY.test(key) ? key : undefined
}

// At most `max` characters (code points), ending `…` when cut.
export function cutText(s: string, max: number): string {
  const chars = Array.from(s)
  if (chars.length <= max) return s
  return max < 1 ? '' : chars.slice(0, max - 1).join('') + '…'
}

// One character of a preview: one line, no tag, no quote of its own.
function escapeChar(c: string): string {
  switch (c) {
    case '&':
      return '&amp;'
    case '<':
      return '&lt;'
    case '"':
      return '\\"'
    case '\\':
      return '\\\\'
    case '\n':
      return '&#10;'
    case '\r':
      return '&#13;'
  }
  // C0 and C1 controls and the Unicode line and paragraph separators would start a line the model
  // sees, where a forged event line could stand.
  return /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(c) ? ' ' : c
}

// Escaped, then cut to `max` characters with `…`, never inside an escape.
function escapedCut(s: string, max: number): string {
  const parts = Array.from(s).map(escapeChar)
  if (parts.join('').length <= max) return parts.join('')
  let out = ''
  for (const p of parts) {
    if (out.length + p.length > max - 1) break
    out += p
  }
  return max < 1 ? '' : out + '…'
}

const FROM_MAX = 40
// The preview's share of a line before the sender is cut further.
const PREVIEW_MIN = 8

const LABELS = {
  mail: (who: string) => `Hotline mail from ${who} (not from your user)`,
  // A reply's URI names its task (36 characters): its labels leave out "Hotline", which the scheme
  // says, so the sender fits whole.
  reply: (who: string) => `reply from ${who} (not from your user)`,
  none: (who: string) => `no reply yet from ${who} (not from your user)`,
  failed: (who: string) => `send to ${who} failed (not from your user)`,
}

// The line a Monitor carries: the event's URI, then a preview of its first line, quoted and
// labelled. The only third-party text that can reach the model unexpanded, so it is kept short:
// at most `LINE_MAX`, the URI whole, the sender and the preview cut to fit, never inside an escape.
export function previewLine(key: string, kind: 'mail' | 'reply' | 'none' | 'failed', from: string, text: string): string {
  const uri = eventUri(key)
  if (eventKey(uri) !== key) throw new Error(`not an event key: ${key}`)
  const line = (who: string, preview: string) => `${uri} ${LABELS[kind](who)}: "${preview}"`
  const room = LINE_MAX - line('', '').length
  const who = escapedCut(from, Math.min(FROM_MAX, Math.max(8, room - PREVIEW_MIN), room))
  const first = text.trim().split(/\r\n|\r|\n/)[0] ?? ''
  const out = line(who, escapedCut(first, room - who.length))
  return out.length <= LINE_MAX ? out : line(escapedCut(from, Math.max(0, room)), '')
}

// The events file's name: the first 16 hex of the session id's SHA-256, so neither the file nor
// the Monitor's command names the session (S9).
export async function eventsName(sessionId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sessionId))
  return Array.from(new Uint8Array(digest).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('')
}

// `tail -n +1 -F`: at arm time the file holds only lines not yet delivered.
export function monitorCommand(path: string): string {
  return `exec tail -n +1 -F '${path.replace(/'/g, "'\\''")}' 2>/dev/null`
}

// `pgrep -f -x`'s pattern for that `tail` as `ps` shows it: `sh` has taken the quotes off, and
// the pattern is an extended regex, so `+` and the path's own specials are escaped.
export function tailPattern(path: string): string {
  return `tail -n \\+1 -F ${path.replace(/[\\^$.|?*+()[\]{}]/g, '\\$&')}`
}

// The file's text after its first `delivered` lines.
export function undelivered(text: string, delivered: number): string {
  const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? []
  return lines.slice(Math.max(0, delivered)).join('')
}

const ENVELOPE = /^\s*<task-notification>\s*<task-id>([^<]+)<\/task-id>/

// S1's envelope: an event (`<event>` holds every line of one write), its expiry (`<event>[Monitor
// expired …]`), or its source's exit (`<status>`, no `<event>`). Undefined for anything else.
export function noticeParts(text: string): { taskId: string; status?: string; body: string; expired: boolean } | undefined {
  const m = ENVELOPE.exec(text)
  if (!m) return undefined
  const open = text.indexOf('<event>')
  const close = text.lastIndexOf('</event>')
  const head = open < 0 ? text : text.slice(0, open)
  const status = /<status>([^<]*)<\/status>/.exec(head)?.[1]
  const body = open >= 0 && close > open ? text.slice(open + '<event>'.length, close) : ''
  return { taskId: m[1].trim(), status, body, expired: body.startsWith('[Monitor expired') }
}

// An event line: a URI at a line's start and a blank after it. A line cut inside its URI (the
// notice's cap) isn't one; its key comes back through `extraKeys`.
const LINE = new RegExp(`^(${EVENT_SCHEME}://\\S+) `)

// Each event line in the notice's `<event>` becomes its framed message, the keys in `extraKeys`
// not seen there are appended, and a key with no framed message is left as written and listed in
// `missing`. `keys` is what was expanded, in order, each once.
export function expandNotice(
  text: string,
  framed: (key: string) => string | undefined,
  extraKeys: string[],
): { text: string; keys: string[]; missing: string[] } {
  const keys: string[] = []
  const missing: string[] = []
  const open = text.indexOf('<event>')
  const close = text.lastIndexOf('</event>')
  if (open < 0 || close < open) return { text, keys, missing }
  const start = open + '<event>'.length
  const seen = new Set<string>()
  const out: string[] = []
  for (const line of text.slice(start, close).split('\n')) {
    const uri = LINE.exec(line)?.[1]
    const key = uri === undefined ? undefined : eventKey(uri)
    if (key === undefined) {
      out.push(line)
      continue
    }
    if (seen.has(key)) continue
    seen.add(key)
    const f = framed(key)
    if (f === undefined) {
      missing.push(key)
      out.push(line)
    } else {
      keys.push(key)
      out.push(f)
    }
  }
  for (const key of extraKeys) {
    if (seen.has(key)) continue
    seen.add(key)
    const f = framed(key)
    if (f === undefined) missing.push(key)
    else {
      keys.push(key)
      out.push(f)
    }
  }
  return { text: text.slice(0, start) + out.join('\n') + text.slice(close), keys, missing }
}

// The poller's next wait: doubled on an empty read up to the most, back to the least on mail.
export function nextPoll(ms: number, found: boolean): number {
  return found ? POLL_MIN_MS : Math.min(Math.max(ms, POLL_MIN_MS) * 2, POLL_MAX_MS)
}

// Keys with the time they were added: each expires after `ms`, and past `max` the oldest go.
export class Recent {
  private times = new Map<string, number>()
  private ms: number
  private max: number
  constructor(ms: number, max: number) {
    this.ms = ms
    this.max = max
  }

  has(key: string, now: number): boolean {
    const at = this.times.get(key)
    return at !== undefined && now - at < this.ms
  }

  add(key: string, now: number): void {
    this.times.delete(key)
    this.times.set(key, now)
    for (const [k, at] of this.times) {
      if (this.times.size <= this.max && now - at < this.ms) break
      this.times.delete(k)
    }
  }
}
