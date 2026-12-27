// What `ListAgents` shows of Hotline: the agents index, less what the native answer already
// lists. No `$` here, so it can be tested alone.
import type { Me } from './hotline.ts'

export const AGENTS_INDEX = 'a2a://agents/_index.json'

export const AGENTS_ME = 'a2a://agents/_me'

export type AgentRow = { name: string; uri: string; description?: string; _meta?: Record<string, unknown> }

const ROW_URI = /^a2a:\/\/agents\/([^/\s]+)\/([^/\s]+)$/
const META = 'io.kubed.hotline/'
// Hotline keeps an inbox's title to this many characters.
const MAX_TITLE = 200
// A line's description is cut to this many characters.
const MAX_DESCRIPTION = 120

// The index's rows that name an agent as `a2a://agents/<namespace>/<name>`; anything else is
// dropped, and text that isn't JSON gives none.
export function agentRows(text: string): AgentRow[] {
  let body: any
  try {
    body = JSON.parse(text)
  } catch {
    return []
  }
  const rows: any[] = Array.isArray(body) ? body : Array.isArray(body?.resources) ? body.resources : []
  return rows.filter(r => typeof r?.name === 'string' && typeof r?.uri === 'string' && ROW_URI.test(r.uri))
}

// A text as one line of at most `max` characters: Hotline's text must never pass for the native
// listing's lines.
function oneLine(text: string, max: number): string {
  const t = text.replace(/[\p{Cc}\s]+/gu, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
}

// The address a row stands for: `<namespace>/<name>`, from its uri.
function address(row: AgentRow): string {
  const m = ROW_URI.exec(row.uri)
  return m ? `${m[1]}/${m[2]}` : row.name
}

// The row's name without its namespace: rows outside `default` are named `<namespace>/<name>`.
function bareName(row: AgentRow): string {
  return ROW_URI.exec(row.uri)?.[2] ?? row.name
}

// A title as Hotline keeps it: its first MAX_TITLE characters (code points, as Python counts).
function hotlineTitle(title: string): string {
  return [...title].slice(0, MAX_TITLE).join('')
}

// A string from the row's `_meta`, under Hotline's prefix.
function meta(row: AgentRow, key: string): string | undefined {
  const v = row._meta?.[`${META}${key}`]
  return typeof v === 'string' ? v : undefined
}

// What a row's description adds. An inbox's is never shown: its title is its owner's own text, and
// the rest is boilerplate. Another agent's (an operator's) loses its exact
// `<title or name> (<status>). ` echo, built from `_meta`; otherwise it stays.
function described(row: AgentRow, status: string | undefined): string {
  if (meta(row, 'kind') === 'inbox') return ''
  const d = row.description ?? ''
  const echo = status ? `${meta(row, 'title') || bareName(row)} (${status}). ` : undefined
  return oneLine(echo && d.startsWith(echo) ? d.slice(echo.length) : d, MAX_DESCRIPTION)
}

// The listing's first line names this session: `This session is <name> [<ref>] — …` (S1). The
// name is a chat's title from 2.1.341 on, and may hold spaces, brackets and dashes: the ref is
// the last bracket before ` —` or the line's end.
function ownName(listing: string): string | undefined {
  return /^This session is (.+) \[[0-9a-f]+\](?= —|\n|$)/.exec(listing)?.[1]
}

// The session and agent names the native result shows (S3): every `rows[].name` of its sections,
// and this chat's own name from the listing's first line (S1), which no row holds. The listing's
// text is the fallback when the result has no sections.
export function nativeNames(result: unknown): Set<string> {
  const names = new Set<string>()
  const r: any = result
  const sections: any[] = Array.isArray(r?.sections) ? r.sections : []
  for (const s of sections) for (const row of Array.isArray(s?.rows) ? s.rows : []) if (typeof row?.name === 'string') names.add(row.name)
  const listing = typeof r === 'string' ? r : typeof r?.listing === 'string' ? r.listing : ''
  const own = ownName(listing)
  if (own) names.add(own)
  if (!sections.length) for (const m of listing.matchAll(/^ +(.+) \[[0-9a-f]+\](?= {2}· {2}|$)/gm)) names.add(m[1])
  return names
}

// The "Hotline agents" block, in the look of the native peer lines, or '' when no row is left and
// no mail waits. A row is left out when its name, address or title is in `shown`, or when it is
// this chat's own. `me` is undefined when Hotline couldn't say who this chat is.
export function agentsSection(rows: AgentRow[], shown: Set<string>, me: Me | undefined): string {
  const lines = rows
    // A bare name shown natively hides a Hotline agent of the same name, even an unrelated one:
    // ListAgents already lists that name, and listing it twice would name two agents alike.
    .filter(r => !shown.has(bareName(r)) && !shown.has(address(r)) && address(r) !== me?.address)
    // Hotline keeps a title's first MAX_TITLE characters, so a longer native name is compared so.
    .filter(r => {
      const title = meta(r, 'title')
      return !title || ![...shown].some(n => hotlineTitle(n) === title)
    })
    .map(r => {
      const status = meta(r, 'status')
      return `  ${[address(r), status && oneLine(status, 20), described(r, status)].filter(Boolean).join('  ·  ')}`
    })
  const waiting = me?.waiting ? `, ${me.waiting} ${me.waiting === 1 ? 'message' : 'messages'} waiting at a2a://inbox/next` : ''
  if (!lines.length && !waiting) return ''
  const who = !me ? '' : me.address ? `, you are ${oneLine(me.address, MAX_DESCRIPTION)}${waiting}` : ', you have no name and can\'t send: set HOTLINE_AGENT'
  return [`Hotline agents (${lines.length})${who}; send_message to <namespace>/<name>:`, ...lines].join('\n')
}
