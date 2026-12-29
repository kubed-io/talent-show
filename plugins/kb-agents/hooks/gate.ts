// May the mod read, list or hand this over? `$.tool.call` asks nobody and passes over deny rules,
// so every read and listing asks here first. What can't be checked is refused; a session without
// rules is refused nothing.

import { mcpPrefix } from './agents.ts'

// `ask`: a rule or a hook wants a person asked, which `$.tool.call` can't do. `unread`: the check
// itself failed. `skill`: the name the refusal is about, where it is a Skill rule's.
export type Refusal = { kind: 'deny' | 'ask' | 'unread'; why: string; skill?: string }

export class Refused extends Error {
  readonly refusal: Refusal
  constructor(refusal: Refusal) {
    super(refusal.why)
    this.refusal = refusal
  }
}

export const oneLine = (text: unknown) => String(text).replace(/\s+/g, ' ').trim().slice(0, 200)

const unread = (why: unknown): Refusal => ({ kind: 'unread', why: `the permission rules couldn't be checked (${oneLine(why)})` })

const byRule = (kind: 'deny' | 'ask', rule: string): Refusal => ({
  kind,
  why: `the permission rule ${oneLine(rule)} ${kind === 'deny' ? 'denies it' : 'asks first'}`,
})

export function refusedLine(what: string, refusal: Refusal): string {
  return `kb-agents didn't ${what}: ${refusal.why}${refusal.kind === 'ask' ? ", and kb-agents can't ask here" : ''}`
}

// What a `$.tool.check` answer refuses. An ask that nobody made is what Claude Code says of any
// skill it doesn't know, and of a command with `allowed-tools`: no refusal.
export function verdictRefusal(v: any): Refusal | undefined {
  if (v?.decision === 'allow') return undefined
  if (v?.decision === 'deny') return v.rule ? byRule('deny', v.rule) : { kind: 'deny', why: `it was denied: ${oneLine(v.reason ?? 'no reason given')}` }
  if (v?.decision !== 'ask') return unread('no verdict')
  if (v.rule) return byRule('ask', v.rule)
  return v.plugin ? { kind: 'ask', why: `the ${oneLine(v.plugin)} plugin asks first` } : undefined
}

// Whether a rule is about everything of a server, tools and skills: `mcp__beta`, `mcp__beta__*`,
// a wider pattern, or one of them in `Skill(…)`. `$.tool.check` doesn't report these for a skill
// that Claude Code doesn't know (2.1.358).
export function coversServer(rule: string, server: string): boolean {
  const pattern = (/^Skill\((.*)\)$/.exec(rule.trim())?.[1] ?? rule).trim()
  const prefix = mcpPrefix(server)
  if (!pattern.includes('*')) return prefix.startsWith(`${pattern}__`) && pattern.startsWith('mcp__')
  // No tool is named with a NUL, so only a `*` that takes any tool matches it.
  const glob = pattern.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^]*')
  return new RegExp(`^${glob}$`).test(`${prefix}\0`)
}

// The rules of one kind in the `permissions` setting; undefined when it isn't a list of rules.
function rulesOf(permissions: any, kind: 'deny' | 'ask'): string[] | undefined {
  if (permissions === undefined) return []
  if (permissions === null || typeof permissions !== 'object') return undefined
  const rules = permissions[kind] ?? []
  return Array.isArray(rules) && rules.every(r => typeof r === 'string') ? rules : undefined
}

function serverRefusal(permissions: unknown, server: string): Refusal | undefined {
  for (const kind of ['deny', 'ask'] as const) {
    const rules = rulesOf(permissions, kind)
    if (!rules) return unread('the permissions setting is no list of rules')
    const rule = rules.find(r => coversServer(r, server))
    if (rule) return byRule(kind, rule)
  }
  return undefined
}

// The ask rule for this one skill, `Skill(alpha:one)` or `Skill(alpha *)`. Neither `$.tool.check` nor
// the Skill tool heeds one (2.1.358), but a person who wrote it wants to be asked.
function askedFor(permissions: unknown, name: string): Refusal | undefined {
  const rule = rulesOf(permissions, 'ask')?.find(r => {
    const pattern = /^Skill\((?:skill:)?(.*)\)$/.exec(r.trim())?.[1] ?? ''
    const start = pattern.replace(/ \*$/, '')
    return start === name || (start !== pattern && name.startsWith(`${start}:`))
  })
  return rule ? byRule('ask', rule) : undefined
}

const first = (refusals: (Refusal | undefined)[]) =>
  refusals.find(r => r && r.kind !== 'ask') ?? refusals.find(r => r)

// What stands against a brief: the verdicts on its name and its read, and the rules for its
// server where it was found by name. A deny comes before an ask.
export function denied(
  verdicts: readonly unknown[],
  permissions: unknown,
  { name, server }: { name?: string; server?: string },
): Refusal | undefined {
  const found = first([...verdicts.map(verdictRefusal), server === undefined ? undefined : serverRefusal(permissions, server)])
  return found && name ? { ...found, skill: name } : found
}

// An address's path as its server may resolve it: escapes decoded, dots and empty parts gone.
export function addressParts(uri: string): string[] {
  const out: string[] = []
  for (const raw of uri.replace(/^[^:]*:\/\//, '').replace(/[?#].*$/, '').split('/')) {
    let part = raw
    try {
      part = decodeURIComponent(raw)
    } catch {
      // no escape: as written
    }
    if (part === '..') out.pop()
    else if (part && part !== '.') out.push(part)
  }
  return out
}

// The names a Skill rule may know a served skill or prompt by: `<plugin>:<name>` for each folder
// it is in, the plugin its row names, and `<server>:<name>`, as Claude Code calls a server's
// skill. None for any other resource.
export function briefNames(uri: string, { plugin, server }: { plugin?: string; server?: string } = {}): string[] {
  const m = /^(?:[a-z][a-z0-9.-]*\+)?(skill|prompt):\/\/([^?#]+)/i.exec(uri)
  if (!m) return []
  const parts = addressParts(uri)
  let leaf = parts.pop() ?? ''
  if (m[1]?.toLowerCase() === 'skill') {
    if (leaf !== 'SKILL.md') return []
    leaf = parts.pop() ?? ''
  } else {
    leaf = leaf.replace(/\.md$/, '')
  }
  if (!leaf || leaf.startsWith('_')) return []
  const names = [parts.join(':'), ...parts, plugin, server].filter(Boolean).map(p => `${p}:${leaf}`)
  // A server may read the library's name in any case.
  return [...new Set([...names, ...names.map(n => n.toLowerCase())])]
}

// The MCP names that a server may give the prompt at an address, for one whose index has no row for
// it: by its library and its path, alone, or with its plugin where the name was taken; behind a
// gateway, its target first too.
export function promptNames(uri: string): string[] {
  const m = /^(?:([a-z][a-z0-9.-]*)\+)?prompt:\/\//i.exec(uri)
  const parts = m ? addressParts(uri) : []
  const leaf = (parts.pop() ?? '').replace(/\.md$/, '')
  const [library] = parts
  if (!leaf || leaf.startsWith('_') || !library) return []
  const names = [[...parts, leaf].join('_'), `${library}_${leaf}`, leaf]
  if (parts.length > 1) names.push(`${library}_${leaf}@${parts.at(-1)}`)
  return [...new Set([...names, ...(m?.[1] ? names.map(n => `${m[1]}_${n}`) : [])])]
}

// How Claude Code names a server's prompt or skill, and so how a Skill rule may: in the menu, as
// the menu shows it, and in the style of a tool.
export function mcpForms(server: string, name: string): string[] {
  return [`${server}:${name}`, `${server}:${name} (MCP)`, `${mcpPrefix(server)}${name}`]
}

// A flag as front matter or an index row has it.
export const isTrue = (value: unknown) => /^true$/i.test(String(value))

// Whether its author kept the brief for a person.
export function closedToModel(markdown: string): boolean {
  const m = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---/.exec(markdown)
  return /^(['"]?)disable-model-invocation\1:[ \t]*(['"]?)true\2[ \t]*(?:#.*)?\r?$/im.test(m?.[1] ?? '')
}

// The session has no resource tools until a server that serves resources connects, and no Skill
// tool where `--tools` leaves it out.
export function toolMissing(err: unknown): boolean {
  return /no tool named/.test((err as Error)?.message ?? '')
}

// Asks the session's rules about a call the mod is about to make itself. Throws Refused, or the
// engine's own error when the session doesn't have the tool: then there is no call to make.
export async function allowed($: any, tool: string, input: Record<string, unknown>): Promise<void> {
  let verdict: unknown
  try {
    verdict = await $.tool.check({ tool, input })
  } catch (err) {
    if (toolMissing(err)) throw err
    throw new Refused(unread((err as Error)?.message ?? err))
  }
  const refusal = verdictRefusal(verdict)
  if (refusal) throw new Refused(refusal)
}

async function permissionsOf($: any): Promise<unknown> {
  try {
    return await $.settings.read({ key: 'permissions' })
  } catch (err) {
    throw new Refused(unread((err as Error)?.message ?? err))
  }
}

// Whether the Skill tool may hand these names over: all are names of one brief, and `server` is
// where it was found by name.
export async function allowedSkill($: any, names: readonly string[], args?: unknown, server?: string): Promise<void> {
  const refusals: (Refusal | undefined)[] = []
  if (!names.length) return
  // A server's rules are only there, so found by name a brief needs them read.
  const permissions = await permissionsOf($).catch(err => {
    if (server !== undefined) throw err
  })
  for (const name of names) {
    let verdict: unknown
    try {
      verdict = await $.tool.check({ tool: 'Skill', input: typeof args === 'string' ? { skill: name, args } : { skill: name } })
    } catch (err) {
      if (!toolMissing(err)) throw new Refused(unread((err as Error)?.message ?? err))
      // Without the tool no verdict comes, but the session may still have rules for it.
      const rules = await permissionsOf($)
      const [denies, asks] = [rulesOf(rules, 'deny'), rulesOf(rules, 'ask')]
      const rule = [...(denies ?? []), ...(asks ?? [])].find(r => /^Skill\b/.test(r.trim()))
      if (denies && asks && !rule) break
      throw new Refused(unread(rule ? `this session has no Skill tool to check ${rule} with` : 'the permissions setting is no list of rules'))
    }
    const asked = askedFor(permissions, name)
    refusals.push(denied([verdict], undefined, { name }), asked && { ...asked, skill: name })
  }
  if (server !== undefined) refusals.push(denied([], permissions, { name: names[0], server }))
  const refusal = first(refusals)
  if (refusal) throw new Refused(refusal)
}
