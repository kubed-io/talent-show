// A brief and its arguments as the text that a reader gets. What Claude Code itself makes of a
// brief is the measure (CC-10 to CC-13 in the spec), with one difference: nothing is run here.

import { body } from './agents.ts'
import type { FirstLine } from './names.ts'

const FRONT = /^---\r?\n([\s\S]*?)\r?\n---/
const INCLUDE = /^\s*@\$\{CLAUDE_PLUGIN_ROOT\}\/(\S+)\s*$/

const unquoted = (value: string) => value.trim().replace(/^(['"])(.*)\1$/, '$2')

// One top-level key of the front matter: its value, or the values of a list. A key that opens
// anything else, as `hooks:` does, gives an empty list; one that isn't there, undefined.
export function frontValue(markdown: string, key: string): string | string[] | undefined {
  const lines = (FRONT.exec(markdown)?.[1] ?? '').split(/\r?\n/)
  const at = lines.findIndex(line => line.startsWith(`${key}:`))
  if (at < 0) return undefined
  const value = lines[at]!.slice(key.length + 1).replace(/\s#.*$/, '').trim()
  if (/^\[.*\]$/.test(value)) return value.slice(1, -1).split(',').map(unquoted).filter(Boolean)
  if (value) return unquoted(value)
  const items: string[] = []
  for (const line of lines.slice(at + 1)) {
    const item = /^\s*-\s+(.*)$/.exec(line)
    if (!item) break
    items.push(unquoted(item[1] ?? ''))
  }
  return items
}

// The names a brief declares for its arguments, in the order of their places.
export function frontNames(markdown: string): string[] {
  const value = frontValue(markdown, 'arguments') ?? []
  return (typeof value === 'string' ? value.split(/\s+/) : value).filter(name => /^[^\d\s]/.test(name))
}

// Quotes group words and `\ ` is a space in one; any other backslash stays, and so does a quote
// that nothing closes.
export function splitWords(args: string): string[] {
  const words = args.match(/(?:\\\s|"(?:\\[\s\S]|[^"\\])*"|'[^']*'|\S)+/g) ?? []
  return words.map(word =>
    word.replace(/\\(\s)|"((?:\\[\s\S]|[^"\\])*)"|'([^']*)'/g, (_, space, double, single) => space ?? double ?? single ?? ''),
  )
}

type Scan = {
  // The path in the plugin that each include line names, by the line's number.
  includes: Map<number, string>
  // Every other `@<path>` that Claude Code would look for.
  others: string[]
  shell: number
}

// Claude Code opens an `@` in a fence too, but a fence holds code, where `@name` is mostly no path:
// there only one that starts as a path counts.
function mentions(line: string, fenced: boolean): string[] {
  const tokens = [...line.replace(/`[^`]*`/g, '').matchAll(/(?<!\S)@([^\s`@]+)(?!\S)/g)].map(m => (m[1] ?? '').replace(/[.,;:!?)\]'"]+$/, ''))
  const path = fenced ? /^(?:\$\{|~\/|\.{0,2}\/)/ : /\/|\.[A-Za-z0-9]+$/
  return tokens.filter(token => path.test(token)).map(token => `@${token}`)
}

function scan(text: string): Scan {
  const out: Scan = { includes: new Map(), others: [], shell: 0 }
  let fence: { mark: string; runs: boolean } | undefined
  text.split('\n').forEach((line, i) => {
    const [, mark = '', info = ''] = /^\s*(`{3,}|~{3,})(.*?)\s*$/.exec(line) ?? []
    if (fence) {
      if (mark.startsWith(fence.mark) && !info) {
        fence = undefined
        return
      }
      if (fence.runs) return
    } else if (mark && !info.includes('`')) {
      fence = { mark, runs: info.startsWith('!') }
      if (fence.runs) out.shell++
      return
    }
    // Only at a line's start or after a blank: `KEY=!`cmd`` is text to Claude Code.
    out.shell += (line.match(/(?<!\S)!`[^`]+`/g) ?? []).length
    const path = fence ? undefined : INCLUDE.exec(line)?.[1]
    if (path) out.includes.set(i, path)
    else out.others.push(...mentions(line, !!fence))
  })
  return out
}

// The files that a brief's include lines name, by their path in the plugin's folder, as written.
export function includePaths(markdown: string): string[] {
  return [...new Set(scan(body(markdown)).includes.values())]
}

export type Vars = Partial<
  Record<'CLAUDE_PLUGIN_ROOT' | 'CLAUDE_SKILL_DIR' | 'CLAUDE_PROJECT_DIR' | 'CLAUDE_SESSION_ID', string>
>

// One pass, so a value that looks like a placeholder is never filled in. `took` hears of each
// placeholder that takes an argument: a declared name does without one too.
function withArguments(text: string, args: string, names: string[], took: () => void): string {
  const words = splitWords(args)
  const declared = [...names]
    .sort((a, b) => b.length - a.length)
    .map(name => `|${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\[\\w])`)
    .join('')
  const placeholder = new RegExp(`(\\\\*)\\$(ARGUMENTS\\[\\d+\\]|ARGUMENTS|\\d+(?!\\w)${declared})`, 'g')
  return text.replace(placeholder, (whole: string, slashes: string, token: string) => {
    if (slashes.length === 1) return `$${token}`
    if (slashes.length % 2) return whole
    const place = names.indexOf(token)
    const index = /\d+/.exec(token)?.[0]
    const value =
      token === 'ARGUMENTS' ? args : place >= 0 ? (words[place] ?? '') : index === undefined ? undefined : words[Number(index)]
    if (value === undefined) return whole
    took()
    return slashes + value
  })
}

const withVars = (text: string, vars: Vars) =>
  text.replace(/\$\{(CLAUDE_[A-Z_]+)\}/g, (whole, name: string) => vars[name as keyof Vars] ?? whole)

export type Source = {
  // As it was asked for: `alpha:one`, or an address.
  name: string
  // The server that served it; none for an installed brief.
  server?: string
  // The folder of an installed brief's file, or a served brief's address.
  at: string
  // For an installed brief, a server that has one of the same name.
  also?: string
}

function listed(names: string[]): string {
  const shown = names.slice(0, 3)
  const more = names.length - shown.length
  const last = more ? `${more} more` : names.length > 1 ? shown.pop() : undefined
  return shown.join(', ') + (last ? ` and ${last}` : '')
}

function origin(source: Source, shell: number, unopened: string[]): string {
  const { name, server, at, also } = source
  // "Below" and "already": a reader told only where the text is from tends to fetch it again.
  const from = server
    ? `the ${server} MCP server${name === at ? '' : `, at ${at}`}. Its relative links go from that address.`
    : `the installed plugin, in ${at}. Its relative links go from that folder.`
  const left = [
    ...(shell ? [`${shell} shell line${shell > 1 ? 's' : ''}, not run`] : []),
    ...(unopened.length ? [`${listed(unopened)}, not opened`] : []),
  ]
  return [
    `Below is the text of ${name}, which kb-agents has already read from ${from}`,
    ...(also ? [`The ${also} server has one too.`] : []),
    ...(left.length ? [`Left as written: ${left.join('; ')}.`] : []),
  ].join(' ')
}

export type Given = {
  // The arguments as typed, '' for none. Left out, no placeholder is touched: the server that sent
  // the text has filled it in.
  args?: string
  // The caller's lines after the first.
  rest?: string
  vars?: Vars
  // The text of each include that was opened, by its path as includePaths gives it.
  includes?: ReadonlyMap<string, string>
}

// What the reader gets: one line that says where the brief came from and what was left out, the
// brief with its arguments, then the caller's own lines.
export function render(source: Source, markdown: string, given: Given = {}): string {
  const { args, rest, vars = {}, includes = new Map<string, string>() } = given
  const text = body(markdown)
  const { includes: lines, others, shell } = scan(text)
  const names = frontNames(markdown)
  let taken = false
  const filled = (line: string) =>
    withVars(args === undefined ? line : withArguments(line, args, names, () => (taken = true)), vars)

  const unopened = [...others]
  const out = text.split('\n').map((line, i) => {
    const path = lines.get(i)
    if (path === undefined) return filled(line)
    const file = includes.get(path)
    if (file === undefined) unopened.push(line.trim())
    return file === undefined ? filled(line) : `${filled(line)}\n${body(file)}`
  })
  const parts = [origin(source, shell, [...new Set(unopened)]), out.join('\n')]
  if (args?.trim() && !taken) parts.push(`ARGUMENTS: ${withVars(args, vars)}`)
  if (rest) parts.push(rest)
  return parts.join('\n\n')
}

// The message for a brief that only Claude Code can load: its first line as written, and one line
// that says how. `why` goes after "since".
export function handedOn(line: FirstLine, name: string, why: string): string {
  const load = `load ${name} with the Skill tool${line.args ? ', with the rest of the line as its arguments' : ''}`
  const text = `${line.first}\nkb-agents left that line as it is, since ${why}: ${load}.`
  return line.rest ? `${text}\n\n${line.rest}` : text
}
