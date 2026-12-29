// Which form a message's first line has: the address of a served prompt, or a name for a brief.
// Only the letters are looked at. Whether something has the name is for the caller to find out.

type Line = {
  // The line as written, for a reader that gets it back.
  first: string
  // What follows the name on its line, as typed. For an address, the value of its own `?arguments=`,
  // which stays in the URI for the server; undefined when it has none.
  args?: string
  // The lines after it: the caller's task, never arguments.
  rest: string
  // The letters alone don't say that a name was meant: it is one only if something has it, or its
  // plugin or server.
  maybe: boolean
}

export type Address = Line & { form: 'address'; uri: string; target?: string; namespace: string; path: string }
// `<plugin>:<name>`. A menu name without its ` (MCP)`, `/<server>:<library>_<prompt>`, is spelled the
// same, so `name` may be one of those too.
export type PluginName = Line & { form: 'plugin'; name: string; plugin: string; path: string[] }
// `<server>:<prompt>` or `mcp__<server>__<prompt>`, not split: a server's name may hold `:` or `__`,
// so only the servers' own names tell where it ends.
export type PromptName = Line & { form: 'menu' | 'tool'; name: string }
export type FirstLine = Address | PluginName | PromptName

const ADDRESS = /^(?:([a-z][a-z0-9.-]*)\+)?prompt:\/\/([^\s/]+)\/(\S+)$/
// One part of a name. It ends in a letter, a digit or `_`, so the `,` or `.` of a sentence is no part.
const PART = '[\\p{L}\\p{N}_](?:[\\p{L}\\p{N}_.@-]*[\\p{L}\\p{N}_])?'
const COLONS = `${PART}(?::${PART})+`
const TOOL = `mcp__[A-Za-z0-9_-]+?__${PART}`
const AFTER = '(?:[ \\t]+(.*))?$'
const MENU_LINE = new RegExp(`^/(${COLONS}) \\(MCP\\)${AFTER}`, 'u')
const SLASH_LINE = new RegExp(`^/(${TOOL}|${COLONS})${AFTER}`, 'u')
const BARE_LINE = new RegExp(`^(${TOOL}|${COLONS})$`, 'u')

function argumentsOf(uri: string): string | undefined {
  const value = /[?&]arguments=([^&#]*)/.exec(uri)?.[1]
  if (value === undefined) return undefined
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function named(name: string, line: Line): FirstLine {
  if (!name.includes(':')) return { form: 'tool', name, ...line }
  const [plugin = '', ...path] = name.split(':')
  return { form: 'plugin', name, plugin, path, ...line }
}

// The first line that isn't blank, if it is an address or a name; undefined for plain text.
export function firstLine(text: unknown): FirstLine | undefined {
  if (typeof text !== 'string') return undefined
  const [, head = '', tail = ''] = /^\s*([^\n]*)\n?([\s\S]*)$/.exec(text) ?? []
  const first = head.trimEnd()
  const rest = tail.replace(/^(?:[ \t]*\r?\n)+/, '').trimEnd()

  const address = ADDRESS.exec(first)
  if (address) {
    const [uri, target, namespace = '', path = ''] = address
    if (namespace === '.' || namespace === '..') return undefined
    const line = { first, args: argumentsOf(uri), rest, maybe: false }
    return { form: 'address', uri, target, namespace, path: path.replace(/[?#].*$/, ''), ...line }
  }
  const menu = MENU_LINE.exec(first)
  if (menu) return { form: 'menu', name: menu[1] ?? '', first, args: menu[2] ?? '', rest, maybe: false }
  const slash = SLASH_LINE.exec(first)
  if (slash) return named(slash[1] ?? '', { first, args: slash[2] ?? '', rest, maybe: false })
  const bare = BARE_LINE.exec(first)
  // `localhost:8080` and `12:30`: a number after the colon is a port or a time.
  if (!bare || /:\d+$/.test(first)) return undefined
  return named(first, { first, args: '', rest, maybe: true })
}
