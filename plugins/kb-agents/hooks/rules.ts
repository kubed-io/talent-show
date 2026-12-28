// Rules the kubed servers serve at `rule://`, as Claude Code's own `.claude/rules` would load.
// Pure: no `$`, so register.ts does the reading and this decides what goes in front of the model.
import { body, type Row } from './agents.ts'

// The key of an index row's `_meta` that holds the rule.
export const RULE_META = 'io.kubed/rule'

// A rule's body goes in whole up to this many bytes; past it the model gets a pointer to read.
const LIMIT = 16 * 1024

export type Rule = {
  key: string
  uri: string
  server: string
  kind: 'always' | 'paths'
  globs: string[]
  description: string
  text: string
}

const bytes = (text: string) => new TextEncoder().encode(text).length

function rows(text: string): any[] {
  try {
    const parsed = JSON.parse(text)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// The `_index.json` of every folder an index lists: where its rules are.
export function folderUris(text: string): string[] {
  return rows(text)
    .filter((r) => r?.mimeType === 'inode/directory' && typeof r?.uri === 'string')
    .map((r) => `${r.uri}/_index.json`)
}

// Settles, never failing, once both have: an earlier load's walk may end after a later one's.
export function settledAfter(earlier: Promise<unknown>, later: Promise<unknown>): Promise<void> {
  const settled = (p: Promise<unknown>) => p.then(() => {}, () => {})
  return Promise.all([settled(earlier), settled(later)]).then(() => {})
}

// A field the server sent as something other than text is read as absent.
const str = (value: unknown) => (typeof value === 'string' ? value : undefined)

// A rule is known by its io.kubed/rule name, else its row's, whichever server serves it.
export function ruleKey(row: Row): string {
  return str(row._meta?.[RULE_META]?.name) ?? row.name
}

// A rule that applies everywhere (`always_on`) or to paths (`glob`). Any other trigger is a
// rule Claude Code would not load by itself, so it is reported, not applied.
export function ruleOf(row: Row, server: string, markdown: string): Rule | { skipped: string } {
  const meta = row._meta?.[RULE_META] ?? {}
  const key = ruleKey(row)
  const globs: string[] = Array.isArray(meta.globs)
    ? meta.globs.filter((g: unknown): g is string => typeof g === 'string')
    : typeof meta.globs === 'string'
      ? [meta.globs]
      : []
  const rule = {
    key,
    uri: row.uri,
    server,
    globs,
    description: str(meta.description) ?? str(row.description) ?? '',
    text: body(markdown),
  }
  if (meta.trigger === 'always_on') return { ...rule, kind: 'always' }
  if (meta.trigger === 'glob') {
    return globs.length ? { ...rule, kind: 'paths' } : { skipped: `${key}: no globs` }
  }
  return { skipped: `${key}: trigger ${meta.trigger}` }
}

// What replaces a rule too big to carry: its address, what it is for, and when to read it.
function pointer(rule: Rule): string {
  const when = rule.kind === 'paths' ? 'Read it before you change a file it covers.' : 'Read it before you start.'
  return `${rule.uri}: ${rule.description.replace(/\.$/, '')}. ${when}`
}

export function block(rule: Rule): string {
  return bytes(rule.text) > LIMIT ? pointer(rule) : `Contents of ${rule.uri}:\n\n${rule.text}`
}

// The always-on rules in name order, so which one turns into a pointer once the total passes the
// limit is the same on every run.
export function alwaysBlocks(rules: readonly Rule[]): string[] {
  let total = 0
  return rules
    .filter((r) => r.kind === 'always')
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((r) => {
      const size = bytes(r.text)
      if (size > LIMIT || total + size > LIMIT) return pointer(r)
      total += size
      return block(r)
    })
}

// What a server writes for a plugin's file, and the name, `<plugin>:<skill>`, it leaves as it was
// where the library doesn't have that plugin.
const LINK = /(?:[a-z][a-z0-9.-]*\+)?(?:skill|agent|prompt|rule):\/\/[^\s()<>[\]"'`]+|\b[a-z][a-z0-9-]*:[a-z0-9][\w./-]*/g

// An address from its namespace down. A gateway writes its target before the scheme, and in a
// skill's address as the first folder. A name reads as its plugin's own library would serve it.
function segments(uri: string, target: string): string[] {
  if (!uri.includes('://')) {
    const [plugin = '', path = ''] = uri.split(':')
    return [plugin, ...(path.includes('/') ? path : `${path}/SKILL.md`).split('/')]
  }
  const parts = uri.replace(/^[^:]*:\/\//, '').split('/')
  return target && /^skill:/.test(uri) && parts[0] === target ? parts.slice(1) : parts
}

// Whether two addresses are one plugin's one file: a plugin's own library serves it at
// `<plugin>/<path>`, any other at `<library>/<plugin>/<path>`.
function samePlace(a: string[], b: string[]): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a]
  const tail = (parts: string[], n: number) => parts.slice(-n).join('/')
  if (short.length < long.length) return long.length === short.length + 1 && tail(long, short.length) === short.join('/')
  return a.join('/') === b.join('/') || (a.length > 2 && tail(a, a.length - 1) === tail(b, b.length - 1))
}

// Whether two servers' rules are one plugin's one file. A rule's row doesn't name its plugin, so
// this goes by what is certain: when it applies, the end of its address, and its text, where only
// the addresses in the links may differ, and each must end alike too.
export function sameRule(a: Rule, b: Rule): boolean {
  if (a.kind !== b.kind || a.globs.join('\n') !== b.globs.join('\n')) return false
  const target = (r: Rule) => /^([^:+]+)\+/.exec(r.uri)?.[1] ?? ''
  const [ta, tb] = [target(a), target(b)]
  if (!samePlace(segments(a.uri, ta), segments(b.uri, tb))) return false
  if (a.text.replace(LINK, '<>') !== b.text.replace(LINK, '<>')) return false
  const linksB = b.text.match(LINK) ?? []
  return (a.text.match(LINK) ?? []).every((link, i) => samePlace(segments(link, ta), segments(linksB[i] ?? '', tb)))
}

// The rules to apply, in name order, out of all that every server serves, in the order the
// servers connected: one for each name and for each plugin's file. The place the model already
// has it from wins (`placed`), then its plugin's own library, then the first server.
export function offeredRules(
  all: readonly Rule[],
  placed: (rule: Rule) => boolean = () => false,
): { rules: Rule[]; duplicates: { rule: Rule; of: Rule }[] } {
  const rank = (r: Rule) => (placed(r) ? 0 : segments(r.uri, '').length === 2 ? 1 : 2)
  const rules: Rule[] = []
  const duplicates: { rule: Rule; of: Rule }[] = []
  for (const rule of [...all].sort((a, b) => rank(a) - rank(b))) {
    const of = rules.find((r) => r.key === rule.key || sameRule(r, rule))
    if (of) duplicates.push({ rule, of })
    else rules.push(rule)
  }
  return { rules: rules.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)), duplicates }
}

export function rulesReport(rules: readonly Rule[], skipped: readonly string[]): string {
  const byKey = (a: Rule, b: Rule) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  const always = rules.filter((r) => r.kind === 'always').sort(byKey)
  const paths = rules.filter((r) => r.kind === 'paths').sort(byKey)
  const lines: string[] = []
  if (rules.length) {
    const group = (n: number, list: string[], label: string, sep: string) =>
      n ? `${n} ${label} (${list.join(sep)})` : `0 ${label}`
    lines.push(
      `${rules.length} rules: ` +
        [
          group(always.length, always.map((r) => r.key), 'always on', ', '),
          group(paths.length, paths.map((r) => `${r.key} [${r.globs.join(', ')}]`), 'by path', '; '),
        ].join(', '),
    )
  } else lines.push('0 rules')
  if (skipped.length) lines.push(`skipped rules: ${skipped.join('; ')}`)
  return lines.join('\n')
}

// `{a,b}` lists, nested or not, become one glob per choice.
function expandBraces(glob: string): string[] {
  const open = glob.indexOf('{')
  if (open < 0) return [glob]
  let depth = 0
  const commas: number[] = []
  for (let i = open; i < glob.length; i++) {
    const c = glob[i]
    if (c === '{') depth++
    else if (c === ',' && depth === 1) commas.push(i)
    else if (c === '}' && --depth === 0) {
      const head = glob.slice(0, open)
      const tail = glob.slice(i + 1)
      const cuts = [open, ...commas, i]
      return cuts
        .slice(1)
        .flatMap((end, n) => expandBraces(head + glob.slice(cuts[n] + 1, end) + tail))
    }
  }
  return [glob]
}

function globRegExp(glob: string): RegExp {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      // `**/` is zero or more whole folders, so `**/*.yaml` matches a top-level `a.yaml`.
      if (glob[i + 2] === '/') {
        re += '(?:[^/]*/)*'
        i += 2
      } else {
        re += '.*'
        i += 1
      }
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`)
}

export function globMatch(glob: string, path: string): boolean {
  return expandBraces(glob).some((g) => globRegExp(g).test(path))
}

function resolve(cwd: string, path: string): string {
  const segments: string[] = []
  for (const s of (path.startsWith('/') ? path : `${cwd}/${path}`).split('/')) {
    if (s === '..') segments.pop()
    else if (s && s !== '.') segments.push(s)
  }
  return `/${segments.join('/')}`
}

// Words as the shell would split them, quotes removed; operators and redirections end a word.
function words(command: string): string[] {
  const out: string[] = []
  let word = ''
  let quote = ''
  let started = false
  const end = () => {
    if (started) out.push(word)
    word = ''
    started = false
  }
  for (let i = 0; i < command.length; i++) {
    const c = command[i]
    if (quote) {
      if (c === quote) quote = ''
      else if (c === '\\' && quote === '"' && i + 1 < command.length) word += command[++i]
      else word += c
    } else if (c === "'" || c === '"') {
      quote = c
      started = true
    } else if (c === '\\' && i + 1 < command.length) {
      word += command[++i]
      started = true
    } else if (/[\s|&;<>()]/.test(c)) end()
    else {
      word += c
      started = true
    }
  }
  end()
  return out
}

// A word names a file when it holds a folder or ends in `name.ext`; flags, assignments and
// URLs (`https://`, `skill://`) do not.
function isPath(word: string): boolean {
  if (!word || word === '.' || word === '..' || word.startsWith('-')) return false
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(word) || word.includes('://')) return false
  return word.includes('/') || /[^/.]\.[^/.]+$/.test(word)
}

const PATH_KEYS: Record<string, string> = {
  Read: 'file_path',
  Write: 'file_path',
  Edit: 'file_path',
  MultiEdit: 'file_path',
  NotebookEdit: 'notebook_path',
}

// The tools whose input names the file they touched, the ones the rules hooks watch.
export const FILE_TOOLS = Object.keys(PATH_KEYS)

// Glob and Grep name patterns, not files, and Claude Code's own rules do not fire on them.
export function touchedPaths(tool: string, input: Record<string, unknown>, cwd: string): string[] {
  if (tool === 'Bash') {
    const command = input.command
    if (typeof command !== 'string') return []
    return [...new Set(words(command).filter(isPath).map((w) => resolve(cwd, w)))]
  }
  const value = PATH_KEYS[tool] ? input[PATH_KEYS[tool]] : undefined
  return typeof value === 'string' ? [resolve(cwd, value)] : []
}

// Claude Code matches a rule's globs relative to the project root.
export function matchPath(root: string, path: string): string {
  const prefix = `${root.replace(/\/+$/, '')}/`
  return path.startsWith(prefix) ? path.slice(prefix.length) : path
}

// The engine keeps a context entry whole, so a block is there only as its exact text, escaped as
// the serializer escapes it. A compaction summary that quotes a rule's words has no header.
export function inMessages(messages: unknown): (block: string) => boolean {
  const text = JSON.stringify(messages ?? null)
  return (block) => text.includes(JSON.stringify(block).slice(1, -1))
}

export function matching(rules: readonly Rule[], root: string, paths: readonly string[]): Rule[] {
  const relative = paths.map((p) => matchPath(root, p))
  return rules
    .filter((r) => r.kind === 'paths' && r.globs.some((g) => relative.some((p) => globMatch(g, p))))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}
