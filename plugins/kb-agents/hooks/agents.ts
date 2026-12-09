// The agents the kubed MCP family serves as resources, and how one becomes an agent definition.
// No `$` here, so it can be tested on its own: register.ts does the reads.
//
// A kubed server (kb, selenium-flow, any quick-mcp server) serves its plugins' agents at
// `agent://<namespace>/<file>.md`, with `_index.json` beside them. They are unlisted by
// default, so the namespaces come from what the server does list: its `skill://` URIs, which
// share the namespace (quick-mcp PLUG-16, PLUG-18). Behind agentgateway a skill reads as
// `skill://<target>/<namespace>/…` and an agent as `<target>+agent://<namespace>/…`.

import { BASH_HINT } from './skillfiles.ts'

// The shape every kubed server shares (frontmatter, skills), and kb's own extras (library, ...).
export const SHARED_META = 'io.kubed/agent'
export const KB_META = 'io.kubed.mcp-kb/agent'

// The mod's ReadMcpResourceTool for subagents: same arguments, same answer. A background
// subagent gets a fixed set of built-ins, without the resource tools, and every MCP tool
// (2.1.332), so a registered tool is how it reads a resource.
export const READ_RESOURCE = 'mcp__kb-agents__read_resource'

// What a kubed agent reads its skills with: the mod's tool anywhere, the built-ins in the
// foreground. They join any list an agent names.
export const RESOURCE_TOOLS = [READ_RESOURCE, 'ReadMcpResourceTool', 'ListMcpResourcesTool', 'ToolSearch']

export type Options = {
  // Only these MCP servers, by the name /mcp lists. Empty: every connected server.
  servers: string[]
  // Only these namespaces (kb's libraries, a server's own name). Empty: every one.
  namespaces: string[]
  // Only these agents, by the name the server gives them. Empty: every one.
  agents: string[]
  skillUris: boolean
  timeoutMs: number
}

// One row of an `_index.json`: a `resources/list` entry with the agent's metadata.
export type Row = {
  name: string
  uri: string
  description?: string
  _meta?: Record<string, any>
}

// A `multiple` option arrives as an array, or as a JSON string when it was set with
// `claude plugin configure --values-stdin`. A plain string is one value.
export function many(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map(s => s.trim()).filter(Boolean)
  if (typeof value !== 'string' || !value.trim()) return []
  try {
    const parsed = JSON.parse(value)
    if (Array.isArray(parsed)) return many(parsed)
  } catch {
    // not JSON: one value
  }
  return [value.trim()]
}

export function readOptions(options: Readonly<Record<string, unknown>>): Options {
  const timeout = Number(options.timeout_ms)
  return {
    servers: many(options.servers),
    namespaces: many(options.namespaces),
    agents: many(options.agents),
    skillUris: options.skill_uris !== false && options.skill_uris !== 'false',
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 5000,
  }
}

// A tool result too long for the transcript comes back as a pointer to the file holding it.
export function persistedPath(text: string): string | undefined {
  if (!text.startsWith('<persisted-output>')) return undefined
  return /saved to: (\S+)/.exec(text)?.[1]
}

// The URIs a ListMcpResourcesTool answer holds; none for "No resources found".
export function listedUris(text: string): string[] {
  let rows: unknown
  try {
    rows = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []
  return rows.map((r: any) => r?.uri).filter((u: unknown): u is string => typeof u === 'string')
}

const ADDRESS = /^(?:([a-z][a-z0-9.-]*)\+)?(skill|agent):\/\/([^?#]+)$/

// The namespace an agent index sits in: `kb+agent://drawio/_index.json` is in `drawio`.
export function namespaceOf(index: string): string {
  return (ADDRESS.exec(index)?.[3] ?? '').split('/')[0] ?? ''
}

// Every agent index the listed URIs could point at. A skill or agent URI names its namespace
// first; a gateway's skill URI names its target first and the namespace second, so a skill
// four segments deep may be either, and both are tried. A miss costs one read.
export function indexUris(uris: readonly string[]): string[] {
  const out = new Set<string>()
  for (const uri of uris) {
    const m = ADDRESS.exec(uri)
    if (!m) continue
    const [, target, scheme, path = ''] = m
    const parts = path.split('/')
    if (parts.length < 2 || parts.some(p => !p || p === '.' || p === '..')) continue
    out.add(`${target ? `${target}+` : ''}agent://${parts[0]}/_index.json`)
    if (!target && scheme === 'skill' && parts.length >= 4) out.add(`${parts[0]}+agent://${parts[1]}/_index.json`)
  }
  return [...out]
}

export function inScope(o: Options, index: string): boolean {
  return !o.namespaces.length || o.namespaces.includes(namespaceOf(index))
}

// The rows of an `_index.json`, each an agent file with its name.
export function indexRows(text: string): Row[] {
  let rows: unknown
  try {
    rows = JSON.parse(text)
  } catch {
    throw new Error("the index isn't JSON")
  }
  if (!Array.isArray(rows)) throw new Error("the index isn't a list")
  return rows.filter(
    // An index lists the folder's own `_index.md` too: only agent files are agents.
    (r: any): r is Row =>
      typeof r?.name === 'string' && typeof r?.uri === 'string' && /\/[^/_][^/]*\.md$/.test(r.uri),
  )
}

// The agent file without its frontmatter: its prompt.
export function body(markdown: string): string {
  const m = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(markdown)
  return (m ? markdown.slice(m[0].length) : markdown).trim()
}

// The frontmatter's plain `key: value` lines, for a server whose index carries none. Lists
// and nesting are skipped: an index row's `_meta` has them parsed.
export function scalarFrontmatter(markdown: string): Record<string, string> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown)
  const out: Record<string, string> = {}
  for (const line of (m?.[1] ?? '').split(/\r?\n/)) {
    const kv = /^([A-Za-z][A-Za-z0-9_-]*):[ \t]+(\S.*)$/.exec(line)
    if (kv?.[1] && kv[2]) out[kv[1]] = kv[2].trim().replace(/^(['"])(.*)\1$/, '$2')
  }
  return out
}

// Agent type names take letters, digits, `_` and `-`, up to 64. kb's renamed clash
// (`<library>_<name>@<plugin>`) is the one name it serves outside that.
export function agentName(name: string): string {
  return name.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64)
}

// A server's tools as Claude Code names them: `mcp__<server>__<tool>`, the server's name with
// anything but letters, digits, `_` and `-` written `_`.
export function mcpPrefix(server: string): string {
  return `mcp__${server.replace(/[^A-Za-z0-9_-]/g, '_')}__`
}

// A frontmatter tool as this session names it. A kubed agent names its own server's tools bare
// (`open_session`), which in Claude Code are `mcp__<server>__open_session`; a built-in or a name
// already whole stays. Without the session's tool names, a bare name is left as written.
export function sessionTool(name: string, server: string, toolNames: ReadonlySet<string>): string {
  if (toolNames.has(name)) return name
  const whole = mcpPrefix(server) + name
  return toolNames.has(whole) ? whole : name
}

// The skills an agent preloads that its server serves: name to URI, from the index's metadata.
export function servedSkills(row: Row): Record<string, string> {
  const skills = row._meta?.[SHARED_META]?.skills
  if (!skills || typeof skills !== 'object' || Array.isArray(skills)) return {}
  return Object.fromEntries(Object.entries(skills).filter(([, uri]) => typeof uri === 'string')) as Record<string, string>
}

// What the mod read for one agent, beside its file: the session's tool names and the text of
// each served skill it preloads (a skill whose read failed has none).
export type Context = { toolNames: ReadonlySet<string>; skills: Record<string, string | undefined> }

function names(value: unknown): string[] | undefined {
  if (Array.isArray(value)) return value.map(String)
  if (typeof value === 'string') return value.split(',').map(s => s.trim()).filter(Boolean)
  return undefined
}

// A served agent as an agent definition. Like a plugin's agent file in Claude Code, its own
// `mcpServers`, `hooks`, `permissionMode` and `initialPrompt` are dropped: the definition
// comes from a remote catalogue, so it decides prompt, model and tools, not what runs.
export function toSpec(row: Row, markdown: string, server: string, o: Options, ctx?: Context) {
  const toolNames = ctx?.toolNames ?? new Set<string>()
  const fm: Record<string, unknown> =
    row._meta?.[SHARED_META]?.frontmatter ?? row._meta?.[KB_META]?.frontmatter ?? scalarFrontmatter(markdown)
  const spec: Record<string, unknown> = {
    name: agentName(row.name),
    description: row.description ?? String(fm.description ?? row.name),
    prompt: body(markdown),
  }
  // An agent that names no tools gets every tool this session has, spelled out, so the list
  // can carry the skill tools too.
  const tools = names(fm.tools)?.map(t => sessionTool(t, server, toolNames)) ?? (toolNames.size ? [...toolNames] : undefined)
  if (tools) spec.tools = [...new Set([...tools, ...RESOURCE_TOOLS])]
  const disallowed = names(fm.disallowedTools)
    ?.filter(t => !RESOURCE_TOOLS.includes(t))
    .map(t => sessionTool(t, server, toolNames))
  if (disallowed?.length) spec.disallowedTools = disallowed
  if (typeof fm.model === 'string') spec.model = fm.model
  for (const key of ['effort', 'maxTurns', 'autoCompactWindow', 'memory', 'background', 'omitClaudeMd'] as const) {
    if (fm[key] !== undefined) spec[key] = fm[key]
  }
  // A skill the server serves is no Claude skill: preloading it means reading it into the prompt.
  // Any other name is left for Claude Code to preload.
  const served = servedSkills(row)
  const skills = names(fm.skills)
  const local = skills?.filter(s => !(s in served))
  if (local?.length) spec.skills = local
  if (fm.isolation === 'worktree') spec.isolation = 'worktree'

  // In the agent's own prompt: the organization's sec-default skips every hook that adds
  // context, and a subagent doesn't always see a server's instructions.
  spec.prompt +=
    `\n\nYour skills are MCP resources on the \`${server}\` server, not in the Skill tool. Read a ` +
    `skill:// URI with ${READ_RESOURCE}, server \`${server}\` (load it with ToolSearch first when ` +
    `it is deferred).`
  if (o.skillUris) spec.prompt += `\n\n${BASH_HINT}`
  for (const name of skills ?? []) {
    const uri = served[name]
    if (!uri) continue
    const text = ctx?.skills[name]
    spec.prompt += text
      ? `\n\n<skill name="${name}" uri="${uri}">\n${body(text)}\n</skill>`
      : `\n\nRead your ${name} skill at ${uri} before you start.`
  }
  return spec
}
