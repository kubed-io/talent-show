// The plugin's one SendMessage: its spec, and where a call goes. No `$` here, so it can be
// tested alone.

// The registered tool, as the model calls it (`mcp__<plugin>__<name>`), and its short name.
export const WRAPPER_NAME = 'SendMessage'
export const WRAPPER = `mcp__hotline__${WRAPPER_NAME}`
// The built-in it stands in for.
export const NATIVE = 'SendMessage'

// What the model reads after the built-in's own description.
export const HOTLINE_PARAGRAPH =
  '## Hotline\n\n' +
  'A Hotline agent is `<namespace>/<name>`, as ListAgents\' "Hotline agents" block lists it; its reply is this ' +
  'call\'s result. `context_id`, `task_id`, `inputs` and `wait_seconds` are for Hotline agents only: `context_id` ' +
  'continues a conversation, `task_id` with `inputs` ({id: value}) answers a task waiting on input.'

// The built-in's description stands here when the bundled copy no longer matches the session's.
export const NATIVE_SUMMARY =
  '# SendMessage\n\n' +
  'Send a message to another agent: a teammate or subagent by name, `main` (background subagents only), or a ' +
  'session `ListAgents` lists, by its name (add its ` [ref]` only when a listing or an error shows one). Your ' +
  'plain text is not visible to other agents: to communicate, call this tool. `summary` labels your own ' +
  'transcript row. `notify_when_idle: true` asks a session on this machine for one notice when it next goes ' +
  'idle; omit `message` for a pure subscription. To reply to a message, copy its `from` as your `to`. Never ask ' +
  'a peer to do what was denied here.'

export function wrapperDescription(native?: string): string {
  return `${(native ?? '').trim() || NATIVE_SUMMARY}\n\n${HOTLINE_PARAGRAPH}`
}

// Whether the bundled description is the session's: `$.tool.list()` gives the first 300
// characters of a description (S10), perhaps cut with an ellipsis.
export const LISTED_CHARS = 300
export function bundledMatches(bundled: string, listed: unknown): boolean {
  if (typeof listed !== 'string' || !listed) return false
  const head = listed.replace(/…$/, '')
  return head.length > 0 && bundled.slice(0, LISTED_CHARS).startsWith(head) && head.length >= Math.min(bundled.length, LISTED_CHARS) - 1
}

// Names the built-in reserves for itself: never sent on to Hotline.
const RESERVED = new Set(['main'])

// The one Hotline send a bare name may fall back to: a slug no local agent answered to.
export function fallbackTarget(to: unknown): string | undefined {
  return isBareSlug(to) && !RESERVED.has(to) ? `default/${to}` : undefined
}

// A subagent's wrapper can't send as the subagent: its local sends go through its own SendMessage.
export const SUBAGENT_LOCAL =
  'From a subagent, send to local agents with SendMessage; this tool reaches Hotline agents (<namespace>/<name>) only.'

const RANK = { allow: 0, ask: 1, deny: 2 } as const
// The stricter of two permission verdicts; the first on a tie.
export function stricter<T extends { decision: string }>(a: T, b: T): T {
  return (RANK[b.decision as keyof typeof RANK] ?? 2) > (RANK[a.decision as keyof typeof RANK] ?? 2) ? b : a
}

// The built-in's fields, and Hotline's. `to` alone is required: a Hotline answer to a task may
// carry no message, and a pure subscription none either.
const NATIVE_FIELDS = ['to', 'message', 'summary', 'notify_when_idle'] as const
const HOTLINE_FIELDS = ['to', 'message', 'context_id', 'task_id', 'inputs', 'wait_seconds'] as const
const HOTLINE_ONLY = ['context_id', 'task_id', 'inputs', 'wait_seconds'] as const

export const INPUT_SCHEMA = {
  type: 'object',
  properties: {
    to: { type: 'string', description: 'Recipient: a name from ListAgents, a teammate, "main", or a Hotline agent\'s <namespace>/<name>.' },
    message: { type: 'string', description: 'Plain text. Make the first line a clear, self-contained sentence.' },
    summary: { type: 'string', description: 'A 5-10 word label for your own transcript row; not sent.' },
    notify_when_idle: { type: 'boolean', description: 'Local sessions only: one notice when it next goes idle.' },
    context_id: { type: 'string', description: 'Hotline: continue this conversation.' },
    task_id: { type: 'string', description: 'Hotline: the task waiting on input this answers.' },
    inputs: {
      type: 'object',
      additionalProperties: { type: ['boolean', 'string'] },
      description: 'Hotline: answers to a task\'s pending inputs, by id. Only with task_id.',
    },
    wait_seconds: { type: 'number', minimum: 0, description: 'Hotline: how long to wait for the reply.' },
  },
  required: ['to'],
  additionalProperties: false,
}

// A Hotline address, `<namespace>/<name>`; a bare slug may be Hotline's `default/<name>`.
const ADDRESS = /^[a-z0-9-]+\/[a-z0-9-]+$/
const SLUG = /^[a-z0-9-]+$/

export function isHotlineAddress(to: unknown): to is string {
  return typeof to === 'string' && ADDRESS.test(to)
}

export function isBareSlug(to: unknown): to is string {
  return typeof to === 'string' && SLUG.test(to)
}

function pick(args: Record<string, unknown>, fields: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(fields.filter(f => args[f] !== undefined).map(f => [f, args[f]]))
}

export function nativeArgs(args: Record<string, unknown>): Record<string, unknown> {
  return pick(args, NATIVE_FIELDS)
}

export function hotlineArgs(args: Record<string, unknown>): Record<string, unknown> {
  return pick(args, HOTLINE_FIELDS)
}

// Why a call can't go where its `to` points, or undefined.
export function misfit(args: Record<string, unknown>): string | undefined {
  if (isHotlineAddress(args.to)) {
    return args.notify_when_idle !== undefined ? 'notify_when_idle is only for a local session, not a Hotline agent.' : undefined
  }
  const extra = HOTLINE_ONLY.filter(f => args[f] !== undefined)
  return extra.length ? `${extra.join(', ')} ${extra.length > 1 ? 'are' : 'is'} only for a Hotline agent (<namespace>/<name>).` : undefined
}

// The built-in's answer that no agent of that name is reachable (S10).
export function isUnreachable(r: any): boolean {
  const message = r?.result?.message ?? r?.text ?? r?.result
  return r?.result?.success === false && /^No agent named '.*' is reachable/.test(String(message))
}
