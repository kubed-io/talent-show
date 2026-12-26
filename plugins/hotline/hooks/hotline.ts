// The option, the server's names and the read helpers. No `$` here, so it can be tested alone.

// This workspace's address on Hotline, from the `agent` option the header carries: a bare name is in
// `default`, as Hotline reads it. Undefined when the option is empty.
export function selfAddress(options: Readonly<Record<string, unknown>>): string | undefined {
  const name = String(options.agent ?? '').trim()
  if (!name) return undefined
  return name.includes('/') ? name : `default/${name}`
}

// The plugin's own Hotline server, from its `.mcp.json`, as Claude Code names a plugin's server.
export const SERVER = 'plugin:hotline:a2a'

// One of that server's tools as Claude Code names it: `mcp__<server>__<tool>`, the server's name
// with anything but letters, digits, `_` and `-` written `_`.
export function hotlineTool(tool: string): string {
  return `mcp__${SERVER.replace(/[^A-Za-z0-9_-]/g, '_')}__${tool}`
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
