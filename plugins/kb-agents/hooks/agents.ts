// The agents the kubed MCP family serves as resources, and how one becomes an agent definition.
// No `$` here, so it can be tested on its own: register.ts does the reads.
//
// A kubed server (kb, selenium-flow, any quick-mcp server) serves its plugins' agents at
// `agent://<namespace>/<file>.md`, with `_index.json` beside them. They are unlisted by
// default, so the namespaces come from what the server does list: its `skill://` URIs, which
// share the namespace (quick-mcp PLUG-16, PLUG-18). Behind agentgateway a skill reads as
// `skill://<target>/<namespace>/…` and an agent as `<target>+agent://<namespace>/…`.

// The shape every kubed server shares (frontmatter, skills), and kb's own extras (library, ...).
export const SHARED_META = 'io.kubed/agent'
export const KB_META = 'io.kubed.mcp-kb/agent'

// The mod's copies of the resource built-ins, for subagents: same arguments, same answers. A
// background subagent gets a fixed set of built-ins, without these, and every MCP tool
// (2.1.332), so a registered tool is how it reads resources.
export const READ_RESOURCE = 'mcp__kb-agents__read_resource'
export const LIST_RESOURCES = 'mcp__kb-agents__list_resources'

// A built-in a served agent names, and the mod's copy that stands in for it.
export const WRAPPERS: Readonly<Record<string, string>> = {
  ReadMcpResourceTool: READ_RESOURCE,
  ListMcpResourcesTool: LIST_RESOURCES,
}

// The agent's text with each built-in it names swapped for the mod's copy.
export function wrapped(text: string): string {
  return text.replace(/\b(ReadMcpResourceTool|ListMcpResourcesTool)\b/g, name => WRAPPERS[name] ?? name)
}

export type Options = {
  // Only these MCP servers, by the name /mcp lists. Empty: every connected server.
  servers: string[]
  // Only these namespaces (kb's libraries, a server's own name). Empty: every one.
  namespaces: string[]
  // Only these agents, by the name the server gives them. Empty: every one.
  agents: string[]
  // A Bash command may name an MCP resource by its URI where a file path goes.
  resourceUris: boolean
  // The rules the servers serve (rule://) go in front of the model as Claude Code's own would.
  rules: boolean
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
    resourceUris: options.resource_uris !== false && options.resource_uris !== 'false',
    rules: options.rules !== false && options.rules !== 'false',
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : 5000,
  }
}

// A tool result too long for the transcript comes back as a pointer to the file holding it.
export function persistedPath(text: string): string | undefined {
  if (!text.startsWith('<persisted-output>')) return undefined
  return /saved to: (\S+)/.exec(text)?.[1]
}

// The key of a SKILL.md row's `_meta` that names the plugin serving the skill (quick-mcp 0.16).
export const SKILL_META = 'io.kubed/skill'

// A listed resource: its URI, and for a plugin's SKILL.md the plugin its row names.
export type Listed = { uri: string; plugin?: string }

// The rows a ListMcpResourcesTool answer holds; none for "No resources found".
export function listedRows(text: string): Listed[] {
  let rows: unknown
  try {
    rows = JSON.parse(text)
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []
  return rows
    .filter((r: any) => typeof r?.uri === 'string')
    .map((r: any) => {
      const plugin = r._meta?.[SKILL_META]?.plugin
      return typeof plugin === 'string' ? { uri: r.uri, plugin } : { uri: r.uri }
    })
}

const ADDRESS = /^(?:([a-z][a-z0-9.-]*)\+)?(skill|agent|rule):\/\/([^?#]+)$/

// The namespace an agent or rule index sits in: `kb+agent://drawio/_index.json` is in `drawio`.
export function namespaceOf(index: string): string {
  return (ADDRESS.exec(index)?.[3] ?? '').split('/')[0] ?? ''
}

// Every agent index (or rule index, for `kind` rule) the listed URIs could point at. A skill,
// agent or rule URI names its namespace first; a gateway's skill URI names its target first and
// the namespace second, so a skill four segments deep may be either, and both are tried. A miss
// costs one read.
export function indexUris(uris: readonly string[], kind: 'agent' | 'rule' = 'agent'): string[] {
  const out = new Set<string>()
  for (const uri of uris) {
    const m = ADDRESS.exec(uri)
    if (!m) continue
    const [, target, scheme, path = ''] = m
    const parts = path.split('/')
    if (parts.length < 2 || parts.some(p => !p || p === '.' || p === '..')) continue
    out.add(`${target ? `${target}+` : ''}${kind}://${parts[0]}/_index.json`)
    if (!target && scheme === 'skill' && parts.length >= 4) out.add(`${parts[0]}+${kind}://${parts[1]}/_index.json`)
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
  // A built-in resource tool the agent names becomes the mod's copy; one it doesn't name isn't
  // added. An agent that names no tools gets every MCP tool, the copies included.
  const tools = names(fm.tools)?.map(t => WRAPPERS[t] ?? sessionTool(t, server, toolNames))
  if (tools) {
    // The copies are deferred, as the built-ins are: loading one takes ToolSearch.
    if (tools.some(t => t === READ_RESOURCE || t === LIST_RESOURCES)) tools.push('ToolSearch')
    spec.tools = [...new Set(tools)]
  }
  const disallowed = names(fm.disallowedTools)?.map(t => WRAPPERS[t] ?? sessionTool(t, server, toolNames))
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

  // Which server its skills are on, for an agent that can read them: the text can't know the
  // name this session gave its server. In the agent's own prompt, since the organization's
  // sec-default skips every hook that adds context.
  if (!tools || tools.includes(READ_RESOURCE)) {
    spec.prompt +=
      `\n\nYour skills are MCP resources on the \`${server}\` server, not in the Skill tool: read ` +
      `a skill:// URI with ReadMcpResourceTool, server \`${server}\`.`
  }
  for (const name of skills ?? []) {
    const uri = served[name]
    if (!uri) continue
    const text = ctx?.skills[name]
    spec.prompt += text
      ? `\n\n<skill name="${name}" uri="${uri}">\n${body(text)}\n</skill>`
      : `\n\nRead your ${name} skill at ${uri} before you start.`
  }
  spec.prompt = wrapped(spec.prompt as string)
  return spec
}

// A subagent prompt whose first line is a prompt:// URI (a gateway may prefix it, as in
// kb+prompt://): the URI, the namespace it names, and the lines after it.
export type PromptRef = { uri: string; target?: string; namespace: string; rest: string }

export function promptRef(prompt: unknown): PromptRef | undefined {
  if (typeof prompt !== 'string') return undefined
  const [first = '', ...rest] = prompt.trimStart().split('\n')
  const m = /^(?:([a-z][a-z0-9.-]*)\+)?prompt:\/\/([^\s/]+)\/\S+$/.exec(first.trim())
  if (!m || m[2] === '.' || m[2] === '..') return undefined
  return { uri: first.trim(), target: m[1], namespace: m[2] ?? '', rest: rest.join('\n').trim() }
}

// What the receiving agent gets: where the text came from, the served prompt's body, then what
// the caller wrote after the URI.
export function expandedPrompt(uri: string, served: string, rest: string): string {
  const text = `kb-agents read this prompt from ${uri}:\n\n${body(served)}`
  return rest ? `${text}\n\n${rest}` : text
}

// Whether a listed URI is in this namespace, in the spelling its server uses: direct
// (`skill://drawio/…`, `prompt://drawio/…`) or through a gateway target (`skill://kb/drawio/…`,
// `kb+prompt://drawio/…`).
export function servesNamespace(listed: string, ref: Pick<PromptRef, 'target' | 'namespace'>): boolean {
  const ns = ref.namespace
  if (ref.target) {
    return listed.startsWith(`${ref.target}+`) ? listed.includes(`://${ns}/`) : listed.includes(`://${ref.target}/${ns}/`)
  }
  return !/^[a-z][a-z0-9.-]*\+/.test(listed) && listed.includes(`://${ns}/`)
}
