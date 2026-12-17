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

// A folder's index lists its own `_index.md` too, and the folders below it: neither is a rule.
export function ruleRows(text: string): Row[] {
  return rows(text).filter(
    (r): r is Row =>
      typeof r?.name === 'string' && typeof r?.uri === 'string' && /\/[^/_][^/]*\.md$/.test(r.uri),
  )
}

// A rule that applies everywhere (`always_on`) or to paths (`glob`). Any other trigger is a
// rule Claude Code would not load by itself, so it is reported, not applied.
export function ruleOf(row: Row, server: string, markdown: string): Rule | { skipped: string } {
  const meta = row._meta?.[RULE_META] ?? {}
  const key: string = meta.name ?? row.name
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
    description: meta.description ?? row.description ?? '',
    text: body(markdown),
  }
  if (meta.trigger === 'always_on') return { ...rule, kind: 'always' }
  if (meta.trigger === 'glob') {
    return globs.length ? { ...rule, kind: 'paths' } : { skipped: `${key}: no globs` }
  }
  return { skipped: `${key}: trigger ${meta.trigger}` }
}

// What replaces a rule too big to carry: its address and what it is for.
function pointer(rule: Rule): string {
  return `${rule.uri}: ${rule.description.replace(/\.$/, '')}. Read it before you change a file it covers.`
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
