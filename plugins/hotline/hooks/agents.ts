// What `ListAgents` shows of Hotline: the agents index, less what the native answer already
// lists. No `$` here, so it can be tested alone.

export const AGENTS_INDEX = 'a2a://agents/_index.json'

export type AgentRow = { name: string; uri: string; description?: string; _meta?: Record<string, any> }

const ROW_URI = /^a2a:\/\/agents\/([^/\s]+)\/([^/\s]+)$/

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

// A description as one line of at most 200 characters: Hotline's text must never pass for the
// native listing's lines.
function oneLine(text: string): string {
  const t = text.replace(/[\p{Cc}\s]+/gu, ' ').trim()
  return t.length > 200 ? `${t.slice(0, 199)}…` : t
}

// The address a row stands for: `<namespace>/<name>`, from its uri.
function address(row: AgentRow): string {
  const m = ROW_URI.exec(row.uri)
  return m ? `${m[1]}/${m[2]}` : row.name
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
  const own = /^This session is (\S+) \[/.exec(listing)?.[1]
  if (own) names.add(own)
  if (!sections.length) for (const m of listing.matchAll(/^\s+(\S+) \[[0-9a-f]+\]/gm)) names.add(m[1])
  return names
}

// The "Hotline agents" section, or '' when no row is left. A row is left out when its name or
// address is in `shown`, or when its address is `self` (this chat's own member).
export function agentsSection(rows: AgentRow[], shown: Set<string>, self?: string): string {
  const lines = rows
    // A bare name shown natively hides a Hotline agent of the same name, even an unrelated one:
    // ListAgents already lists that name, and listing it twice would name two agents alike.
    .filter(r => !shown.has(r.name) && !shown.has(address(r)) && address(r) !== self)
    .map(r => `- ${address(r)}: ${oneLine(r.description ?? '')}`.trimEnd())
  if (!lines.length) return ''
  return [`Hotline agents (message them with Hotline's send_message, to: <namespace>/<name>):`, ...lines].join('\n')
}
