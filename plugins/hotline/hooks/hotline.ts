// Options, tool names and the read helpers the hooks share. No `$` here, so it can be tested alone.

export type Options = {
  // The Hotline namespace this chat joins. Empty: the launch folder's name.
  namespace: string
}

export function readOptions(options: Readonly<Record<string, unknown>>): Options {
  return { namespace: String(options.namespace ?? '').trim() }
}

// The plugin's own Hotline server, from its `.mcp.json`, as Claude Code names a plugin's server.
export const SERVER = 'plugin:hotline:hotline'

// A server's tool as Claude Code names it: `mcp__<server>__<tool>`, the server's name with
// anything but letters, digits, `_` and `-` written `_`.
export function toolName(server: string, tool: string): string {
  return `mcp__${server.replace(/[^A-Za-z0-9_-]/g, '_')}__${tool}`
}

// One of the bundled server's tools.
export function hotlineTool(tool: string): string {
  return toolName(SERVER, tool)
}

// A tool result too long for the transcript comes back as a pointer to the file holding it.
export function persistedPath(text: string): string | undefined {
  if (!text.startsWith('<persisted-output>')) return undefined
  return /saved to: (\S+)/.exec(text)?.[1]
}

// The text a ReadMcpResourceTool call answered with, or why there is none. Hotline's resources
// are JSON text: a binary answer (a `blob`, or the `blobSavedTo` pointer Claude Code writes in
// its place) is refused rather than handed on as the pointer's text.
export function resourceText(text: string | undefined, uri: string): string {
  let contents: any[] = []
  try {
    contents = JSON.parse(text ?? '').contents ?? []
  } catch {
    throw new Error(`${uri}: the read answered something that isn't a resource`)
  }
  const c = contents[0]
  if (c?.blobSavedTo !== undefined || c?.blob !== undefined) throw new Error(`${uri} is binary`)
  if (typeof c?.text === 'string') return c.text
  throw new Error(`${uri}: the read returned no content`)
}

// The namespace this chat joins: the option, else the launch folder's name.
export function namespaceFor(o: Options, cwd: string): string {
  return o.namespace || (cwd.split('/').filter(Boolean).pop() ?? '')
}

// The member is proven on every call by `member_id` (#102: MCP 2026-07-28 has no session to
// bind). No labels: they are public, and `member_id` is a credential.
export function memberId(sessionId: string): string {
  return `claude:${sessionId}`
}

// The chat's title is sent as `title`, never `name`: Hotline names the member `slug_of(title)`, and
// a changed title renames it (#116).
export function joinArgs(sessionId: string, namespace: string, title?: string): Record<string, unknown> {
  return { namespace, member_id: memberId(sessionId), ...(title ? { title } : {}) }
}

// `member_id` is a credential: any text the model or the user's log gets passes through here. A
// value that isn't text is read as its JSON. Every form of the id goes, the whole id first: as is,
// URL-encoded, JSON-escaped, and the bare session id after `claude:`.
export function scrubMember(v: unknown, sessionId: string | undefined): string {
  const text = typeof v === 'string' ? v : v === undefined ? '' : JSON.stringify(v) ?? String(v)
  if (!sessionId) return text
  const id = memberId(sessionId)
  const forms = [id, encodeURIComponent(id), JSON.stringify(id).slice(1, -1), sessionId, encodeURIComponent(sessionId)]
  let out = text
  for (const f of [...new Set(forms)].sort((a, b) => b.length - a.length)) out = out.split(f).join('this chat')
  return out
}

export type Member = { sessionId: string; address: string }

// What a `join` answered, if it joined: no deny, no error, and JSON carrying `member_key`,
// `address` and `next`, the first one-use read address. The JSON may come as an object, as its
// text, or as an MCP `content[0].text`.
export function joinedMember(r: any, sessionId: string): { member: Member; next: string } | undefined {
  if (!r || r.deny !== undefined || r.isError) return undefined
  const body = parsed(r.result) ?? parsed(r.text)
  if (typeof body?.member_key !== 'string' || typeof body?.address !== 'string' || typeof body?.next !== 'string') return undefined
  return { member: { sessionId, address: body.address }, next: body.next }
}

function parsed(v: unknown): any {
  if (typeof v === 'string') {
    try {
      return parsed(JSON.parse(v))
    } catch {
      return undefined
    }
  }
  if (v && typeof v === 'object') {
    const text = (v as any).content?.[0]?.text
    return typeof text === 'string' ? parsed(text) : v
  }
  return undefined
}
