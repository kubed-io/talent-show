// An MCP resource in a Bash command: `python3 skill://drawio/drawio/scripts/check.py` and
// `jq . n8n://instance/context` run on a local copy. Pure: the hooks in register.ts fetch and write.

// Added to Bash's description, which every agent with Bash reads.
export const BASH_HINT =
  'kb-agents: where a file path goes, a command may name an MCP resource by its URI: ' +
  '`python3 skill://<library>/<skill>/scripts/<file>`, `jq . <scheme>://<path>`. Any scheme a ' +
  "connected server serves works (skill://, prompt://, a gateway's kb+skill:// too); http(s) " +
  "and file never. The command runs on a copy in the session's scratchpad, read with " +
  'ReadMcpResourceTool; quoted text keeps its URIs. In auto mode the first call answers ' +
  '"no verdict" with the rewritten command: send that.'

// Added to the Agent and SendMessage descriptions.
export const PROMPT_HINT =
  'kb-agents: a prompt or message whose first line names a prompt, a command or a skill reaches the ' +
  'agent as its text, with your lines below it: /<plugin>:<name> and arguments, a prompt:// URI ' +
  "(kb+prompt:// behind a gateway), or a server prompt's menu name, /<server>:<prompt> (MCP). Don't read " +
  'it yourself first. /<name> without a plugin stays text.'

// Schemes that are never a server's resource: a command passes them to the network or the disk.
export const NEVER = new Set(['http', 'https', 'file', 'ftp', 'ftps', 'sftp', 'ws', 'wss', 'ssh', 'git', 'data'])
// Kinds kubed-mcp servers read by URI without listing them.
export const UNLISTED = ['skill', 'agent', 'prompt', 'rule']

// A URI, or one a gateway prefixed (`kb+skill://`), up to the next shell delimiter. Braces, `$`,
// `*` and `?` end it: a template or a glob is not a file.
const URI = /(?<![A-Za-z0-9+.-])(?:[a-z][a-z0-9.-]*\+)?[a-z][a-z0-9.-]*:\/\/[^\s'"`;|&()<>{}$*?]+/g
const PARTS = /^(?:([a-z][a-z0-9.-]*)\+)?([a-z][a-z0-9.-]*):\/\/(.*)$/

// The scheme a server reads it under: `kb+skill://x` is `skill`, `git+https://x` is `https`.
export function schemeOf(uri: string): string | undefined {
  return PARTS.exec(uri)?.[2]
}

// The schemes worth fetching: the ones these URIs use (listings, reads), and kubed's unlisted kinds.
export function servedSchemes(uris: Iterable<string>): Set<string> {
  const schemes = new Set(UNLISTED)
  for (const uri of uris) {
    const scheme = schemeOf(uri)
    if (scheme) schemes.add(scheme)
  }
  for (const scheme of NEVER) schemes.delete(scheme)
  return schemes
}

export function isResourceUri(text: string, schemes: ReadonlySet<string>): boolean {
  const m = (text.match(URI) ?? [])[0]
  return m === text && schemes.has(schemeOf(text) ?? '')
}

// The command with its quoted strings and heredoc bodies blanked, same length: what a shell
// runs, as opposed to text it only passes along (`echo "…"`, `gh … --body "…"`, `cat <<EOF`).
export function shellCode(command: string): string {
  let out = ''
  let i = 0
  const pending: string[] = []
  const blank = (end: number) => {
    out += command.slice(i, end).replace(/[^\n]/g, ' ')
    i = end
  }
  while (i < command.length) {
    const c = command[i]
    if (c === "'") {
      const j = command.indexOf("'", i + 1)
      blank(j < 0 ? command.length : j + 1)
    } else if (c === '"') {
      let j = i + 1
      while (j < command.length && command[j] !== '"') j += command[j] === '\\' ? 2 : 1
      blank(Math.min(command.length, j + 1))
    } else if (c === '\\') {
      blank(Math.min(command.length, i + 2))
    } else if (c === '<' && command.startsWith('<<', i) && command[i + 2] !== '<') {
      const m = /^<<-?[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(command.slice(i))
      if (m) {
        pending.push(m[2])
        blank(i + m[0].length)
      } else {
        out += c
        i++
      }
    } else if (c === '\n' && pending.length) {
      out += c
      i++
      for (const tag of pending) {
        while (i < command.length) {
          const nl = command.indexOf('\n', i)
          const end = nl < 0 ? command.length : nl
          const line = command.slice(i, end)
          blank(end)
          if (i < command.length) {
            out += '\n'
            i++
          }
          if (line.replace(/^\t+/, '') === tag) break
        }
      }
      pending.length = 0
    } else {
      out += c
      i++
    }
  }
  return out
}

// The URIs a command runs with whose scheme is served, and where each stands in it.
export function uriSpans(command: string, schemes?: ReadonlySet<string>): { uri: string; start: number; end: number }[] {
  const code = shellCode(command)
  return [...code.matchAll(URI)]
    .map(m => ({ uri: m[0], start: m.index ?? 0, end: (m.index ?? 0) + m[0].length }))
    .filter(s => !/[{}$*?]/.test(code[s.end] ?? ''))
    .filter(s => !schemes || schemes.has(schemeOf(s.uri) ?? ''))
}

export function resourceUris(command: string, schemes: ReadonlySet<string>): string[] {
  return [...new Set(uriSpans(command, schemes).map(s => s.uri))]
}

// The command with each span whose URI has a path swapped for it; quoted text keeps its URIs.
export function rewriteCommand(command: string, paths: ReadonlyMap<string, string>): string {
  let out = command
  for (const s of uriSpans(command).reverse()) {
    const path = paths.get(s.uri)
    if (path) out = out.slice(0, s.start) + path + out.slice(s.end)
  }
  return out
}

// The path below the scheme, refused when a segment could leave the root.
function segments(uri: string): string[] {
  const parts = (PARTS.exec(uri)?.[3] ?? '').split('/')
  if (parts.some(p => p === '' || p === '.' || p === '..')) throw new Error(`${uri} doesn't name a file`)
  return parts
}

// Where its copy goes: `kb+skill://drawio/x/y.py` at `<root>/skill/drawio/x/y.py`, so a skill's
// files keep their places beside each other.
export function localPath(root: string, uri: string): string {
  return `${root}/${schemeOf(uri)}/${segments(uri).join('/')}`
}

// What a read teaches: the folder the file is in, the top folder, and the scheme, each keyed with
// the URI's own prefix, since a prefix names one connection's spelling.
export function learnedKeys(uri: string): string[] {
  const parts = segments(uri)
  const scheme = uri.slice(0, uri.indexOf('://') + 3)
  const keys = parts.length > 1 ? [`${scheme}${parts.slice(0, -1).join('/')}`, `${scheme}${parts[0]}`] : []
  return [...new Set([...keys, scheme])]
}

// The top folder a URI is in, or its scheme when it has none.
export function topKey(uri: string): string {
  const keys = learnedKeys(uri)
  return keys.at(-2) ?? keys[0]
}

// Whether the URI sits under a key: a folder, or a scheme (`n8n://`).
export function under(key: string, uri: string): boolean {
  return uri.startsWith(key.endsWith('://') ? key : `${key}/`)
}

// The server learned for the longest key the URI sits under.
export function lookup(servers: ReadonlyMap<string, string>, uri: string): string | undefined {
  let best: string | undefined
  for (const key of servers.keys()) {
    if (under(key, uri) && (!best || key.length > best.length)) best = key
  }
  return best === undefined ? undefined : servers.get(best)
}

// The text a ReadMcpResourceTool call answered with, or why there is none.
export function resourceText(text: string | undefined, uri: string): string {
  let contents: any[] = []
  try {
    contents = JSON.parse(text ?? '').contents ?? []
  } catch {
    // Claude Code says in words, and not as an error, that a server has no such resource (2.1.358).
    throw new Error(`${uri}: the read answered no resource, but: ${String(text).trim().slice(0, 200) || 'nothing'}`)
  }
  const c = contents[0]
  if (typeof c?.text === 'string') return c.text
  if (c?.blob !== undefined) throw new Error(`${uri} is binary, which a mod can't write`)
  throw new Error(`${uri}: the read returned no content`)
}
