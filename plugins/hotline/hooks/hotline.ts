// The server's names and the read helpers. No `$` here, so it can be tested alone.

// Who this chat is on Hotline: its address, undefined when the connection has no name, and how
// many messages wait for it.
export type Me = { address?: string; waiting: number }

// Hotline's answer at `a2a://agents/_me`. Its address drops the namespace `default`, which the
// index's rows and `send_message` write out.
export function meOf(text: string): Me {
  const body = JSON.parse(text)
  const address = typeof body?.address === 'string' ? body.address : undefined
  return {
    address: address && !address.includes('/') ? `default/${address}` : address,
    waiting: Number.isInteger(body?.waiting) ? body.waiting : 0,
  }
}

// The plugin's own Hotline server, from its `.mcp.json`, as Claude Code names a plugin's server.
export const SERVER = 'plugin:hotline:a2a'

// A text as one line of at most `max` characters: Hotline's text must never pass for lines of the
// native listing, or of the plugin's own.
export function oneLine(text: string, max: number): string {
  const t = text.replace(/[\p{Cc}\s]+/gu, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1)}…` : t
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
