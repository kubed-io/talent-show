// Which form a message's first line has: the address of a served prompt, or a name for a brief.
// `firstLine` looks at the letters alone; the functions below it find a name among the rows of the
// servers' prompt indexes.

import { type Listed, mcpPrefix, type Row } from './agents.ts'
import { addressParts, isTrue } from './gate.ts'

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

// A served prompt as its index row has it: `name` is its MCP name.
export type PromptRow = { server: string; uri: string; name: string; closed: boolean }

export function promptRow(server: string, { uri, name, _meta }: Row): PromptRow {
  return { server, uri, name, closed: isTrue(_meta?.['io.kubed/prompt']?.['disable-model-invocation']) }
}

const targetOf = (uri: string) => /^([a-z][a-z0-9.-]*)\+/.exec(uri)?.[1]

// The names its server may show it by: a gateway may put its target before the MCP name.
export function mcpNames({ uri, name }: PromptRow): string[] {
  const target = targetOf(uri)
  return target ? [name, `${target}_${name}`] : [name]
}

const pathOf = (uri: string) => addressParts(uri).join('/').replace(/\.md$/, '')

// The rows that are a plugin's prompt, best first: in its own library, in a folder of another, then
// by an MCP name alone, `<library>_<name>`, or `<library>_<name>@<plugin>` where that was taken. A
// server may keep the plugin's own `prompts` or `commands` folder in the address: it is no part of
// the name, and the same address without it comes first.
export function promptsNamed(rows: readonly PromptRow[], { plugin, path }: { plugin: string; path: string[] }): PromptRow[] {
  const places = [[], ['prompts'], ['commands']].map(folder => [plugin, ...folder, ...path].join('/'))
  const name = path.join('_')
  const rank = (row: PromptRow) => {
    const own = pathOf(row.uri)
    const main = places.indexOf(own)
    if (main >= 0) return main
    const within = places.findIndex(at => own.endsWith(`/${at}`))
    if (within >= 0) return places.length + within
    return row.name === `${plugin}_${name}` || row.name.endsWith(`_${name}@${plugin}`) ? 6 : 7
  }
  return [0, 1, 2, 3, 4, 5, 6].flatMap(n => rows.filter(row => rank(row) === n))
}

// The rows at an address, in whatever spelling.
export function promptsAt(rows: readonly PromptRow[], uri: string): PromptRow[] {
  const same = (x: string) => `${targetOf(x) ?? ''} ${pathOf(x).toLowerCase()}`
  return rows.filter(row => same(row.uri) === same(uri))
}

// What a menu name or a tool-style name asks of which server, by the servers' own names. A menu name
// without ` (MCP)` is spelled as a plugin name is, so `line` may be one of those.
export function atServers(line: PluginName | PromptName, servers: readonly string[]): { server: string; prompt: string }[] {
  return servers.flatMap(server => {
    const before = line.form === 'tool' ? mcpPrefix(server) : `${server}:`
    const prompt = line.name.slice(before.length)
    return prompt && line.name.startsWith(before) ? [{ server, prompt }] : []
  })
}

// Whether a server lists anything of a plugin or library: a folder of an address has its name, or a
// skill's row says that it is the plugin's.
export function listsPlugin(rows: readonly Listed[], plugin: string): boolean {
  return rows.some(row => {
    if (row.plugin === plugin) return true
    const m = /^(?:[a-z][a-z0-9.-]*\+)?(?:skill|agent|rule|prompt):\/\/([^?#]+)/.exec(row.uri)
    const parts = (m?.[1] ?? '').split('/')
    return parts.slice(0, parts.at(-1) === 'SKILL.md' ? -2 : -1).includes(plugin)
  })
}
