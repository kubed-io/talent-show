import { expect, mock, test } from 'claude-code/testing'
import { fresh, unchecked } from './register.ts'

const OPTIONS = { options: { timeout_ms: 5000 } }

const DRAWIO_ROW = {
  name: 'drawio_diagrammer',
  uri: 'kb+agent://drawio/diagrammer.md',
  description: 'Draws diagrams',
  _meta: { 'io.kubed/agent': { name: 'drawio_diagrammer', frontmatter: { name: 'diagrammer', model: 'sonnet' } } },
}
// selenium-flow's explorer as its index serves it: its own tools bare, its skills by URI.
const EXPLORER_ROW = {
  name: 'explorer',
  uri: 'agent://selenium-flow/explorer.md',
  description: 'Explores a site',
  _meta: {
    'io.kubed/agent': {
      name: 'explorer',
      frontmatter: { name: 'explorer', tools: ['open_session', 'Read', 'ReadMcpResourceTool', 'ToolSearch'], skills: ['driving-a-browser'] },
      skills: { 'driving-a-browser': 'skill://selenium-flow/driving-a-browser/SKILL.md' },
    },
  },
}

// Each server as the session's connections see it: what it lists, and what reads by URI.
// `refuses`: what its listing answers instead, as an error.
type Served = { list: string[]; read: Record<string, string>; refuses?: string }
const SERVED: Record<string, Served> = {
  drawio: {
    list: ['skill://kb/drawio/drawio/SKILL.md'],
    read: {
      'kb+agent://drawio/_index.json': JSON.stringify([DRAWIO_ROW]),
      'kb+agent://drawio/diagrammer.md': '---\nname: diagrammer\n---\nYou draw diagrams.',
      'skill://kb/drawio/drawio/scripts/check.py': 'print("ok")',
    },
  },
  'selenium-flow': {
    list: ['skill://selenium-flow/driving-a-browser/SKILL.md'],
    read: {
      'agent://selenium-flow/_index.json': JSON.stringify([EXPLORER_ROW]),
      'agent://selenium-flow/explorer.md': '---\nname: explorer\n---\nExplore.',
      'skill://selenium-flow/driving-a-browser/SKILL.md': '---\nname: driving-a-browser\n---\n# Driving a browser\nPrefer extract.',
      'prompt://selenium-flow/build_flow.md': '---\ndescription: Build a flow\n---\nBuild a selenium-flow flow.',
    },
  },
  jina: { list: [], read: {} },
}

const FILE_TOOLS = ['Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit']

// Row ids, unique across tests.
let rowIds = 0

const NONE = 'No resources found. MCP servers may still provide tools even if they have no resources.'

// The verdict Claude Code gives by these rules: none reported for a server's rule, and an ask of
// its own for a skill it doesn't know (2.1.358).
type Rules = { deny?: string[]; ask?: string[] } | 'unreadable'
function verdictBy(rules: Rules, tool: string, input: any) {
  const covers = (rule: string) => rule === tool || (tool === 'Skill' && rule === `Skill(${input.skill})`)
  for (const kind of ['deny', 'ask'] as const) {
    // An ask rule for one skill isn't reported, by the check or by the Skill tool itself.
    const said = rules === 'unreadable' ? [] : (rules[kind] ?? []).filter(rule => kind === 'deny' || !/^Skill\(/.test(rule))
    const rule = said.find(covers)
    if (rule) return { decision: kind, reason: 'by a rule', rule }
  }
  return tool === 'Skill' ? { decision: 'ask', reason: `Execute skill: ${input.skill}` } : { decision: 'allow' }
}

// The engine beneath the plugin. `listsAt` holds a server's listing back until that time, as a
// gateway's is for a moment after it connects. `toolsAt` holds back the resource tools
// themselves, which arrive with the first server that serves resources. `readsTake` holds back
// a URI's read by that long. `session.rules` is its `permissions` setting, or `unreadable`.
function engine(
  on: any,
  {
    listsAt = {} as Record<string, number>,
    served = SERVED,
    registerAfter = 0,
    toolsAt = 0,
    readsTake = {} as Record<string, number>,
    rules = {} as Rules,
    commands = [] as { name: string; source: string }[],
    agents = [] as { id: string; type: string; parentId?: string }[],
  } = {},
) {
  const clock = mock.clock(on)
  const logs: string[] = []
  const specs: any[] = []
  const reads: string[] = []
  // The servers asked for their listing, '' for all of them.
  const lists: string[] = []
  // The Bash commands that ran, as the mod passed them on.
  const ran: string[] = []
  const session = { rules }
  on('session.id', () => ({ value: 's1' }))
  on('settings.read', () => (session.rules === 'unreadable' ? { deny: 'settings unreadable' } : { value: { permissions: session.rules } }))
  // The kit asks this of a call too, which has an id: only the mod's own questions are answered by the rules.
  on('tool.check', (_: any, e: any) =>
    e.tool_use_id === undefined ? verdictBy(session.rules, e.tool, e.input) : { decision: 'allow' },
  )
  on('command.list', () => ({ value: commands.map(c => ({ description: '', ...c })) }))
  on('agent.list', () => ({ value: agents }))
  on('command.register', () => ({ value: { command: 'kb-agents' } }))
  on('tool.register', (_: any, e: any) => ({ value: { tool: `mcp__kb-agents__${e.name}` } }))
  on('ui.log', (_: any, e: any) => {
    logs.push(e.text)
    return { value: undefined }
  })
  on('mcp.connect', (_: any, e: any) => ({ value: { isConnected: true, server: e.server } }))
  // What the next request is built from, by context: the main session, or a subagent's id.
  // `newest` is each context's newest row's uuid; `reads` counts whole reads, `marks` newest-row
  // reads. `refuse` answers every read `{ deny }`; `throws` throws as the read is made.
  const messages = {
    byContext: new Map<string, unknown[]>(),
    newest: new Map<string, string>(),
    refuse: false,
    throws: false,
    reads: 0,
    marks: 0,
    roots: 0,
  }
  // A prompt that enters lands in the main messages with its context, as a new row.
  on('prompt.submit', (_: any, e: any) => {
    const text = [e.text, ...(e.context ?? [])].join('\n\n')
    messages.byContext.set('main', [...(messages.byContext.get('main') ?? []), { role: 'user', content: [{ type: 'text', text }] }])
    messages.newest.set('main', `row-${++rowIds}`)
    return { text: e.text, context: e.context, origin: e.origin }
  })
  on('session.root', () => {
    messages.roots++
    return { value: '/w' }
  })
  on('session.cwd', () => ({ value: '/w' }))
  on('session.messages', (_: any, e: any) => {
    if (messages.throws) throw new Error('transcript unreadable')
    const key = e.agentId ?? 'main'
    if (e.last !== undefined) {
      messages.marks++
      if (messages.refuse) return { deny: 'no transcript' }
      const uuid = messages.newest.get(key)
      return { value: uuid ? [{ role: 'user', text: '', toolUses: [], uuid }] : [] }
    }
    messages.reads++
    if (messages.refuse) return { deny: 'no transcript' }
    return { value: messages.byContext.get(key) ?? [] }
  })
  on('tool.call', async (_: any, e: any) => {
    const s = served[e.server]
    if (/McpResource/.test(e.tool) && clock.now() < toolsAt) {
      return { deny: `$.tool.call: no tool named "${e.tool}" in this session` }
    }
    if (e.tool === 'ListMcpResourcesTool') {
      lists.push(e.server ?? '')
      if (s?.refuses) return { isError: true, result: undefined, text: s.refuses }
      const ready = (server: string) => clock.now() >= (listsAt[server] ?? 0)
      const names = e.server ? (s ? [e.server] : []) : Object.keys(served)
      const rows = names.filter(ready).flatMap(n => served[n].list.map(uri => ({ uri, server: n })))
      return { result: rows.length ? rows : NONE }
    }
    if (e.tool === 'ReadMcpResourceTool') {
      if (readsTake[e.uri]) await clock.sleep(readsTake[e.uri])
      reads.push(`${e.server} ${e.uri}`)
      const text = s?.read[e.uri]
      // No error to Claude Code, only its words in place of a resource (2.1.358).
      if (text === undefined) {
        const gone = `Resource not found: ${e.uri} — it may have been deleted or the URI is stale. Re-run ListMcpResourcesTool to refresh.`
        return { result: gone, text: gone }
      }
      return { result: { contents: [{ uri: e.uri, text }] } }
    }
    if (e.tool === 'Bash') {
      ran.push(e.command)
      return { result: 'ok' }
    }
    if (FILE_TOOLS.includes(e.tool)) {
      const path = e.file_path ?? e.notebook_path ?? ''
      if (path.includes('denied')) return { deny: 'Permission to read denied' }
      if (path.includes('missing')) return { isError: true, result: undefined, text: 'File does not exist.' }
      return { result: 'ok' }
    }
    if (e.tool === 'Glob' || e.tool === 'Grep') return { result: 'No files found' }
    // Claude Code's Skill tool: one installed skill, one the person refuses, the rest unknown.
    if (e.tool === 'Skill') {
      if (e.skill === 'tidy:house') return { result: 'Launching skill: tidy:house' }
      if (e.skill === 'drawio:refused') return { deny: 'Permission to use Skill has been denied.' }
      return { isError: true, result: undefined, text: `<tool_use_error>Unknown skill: ${e.skill}</tool_use_error>` }
    }
    return { deny: `no ${e.tool} here` }
  })
  on('agent.register', async (_: any, e: any) => {
    // Claude Code answers a register once the session binds, later at a busy start.
    if (registerAfter) await clock.sleep(registerAfter)
    specs.push(e)
    return { value: { agent: `kb-agents:${e.name}` } }
  })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  // The kit has no core to bind another conversation: the swap is answered skipped, and the
  // test sets the messages it would bring.
  on('session.load', () => ({ skip: 'no core in the kit' }))
  on('agent.offer', () => ({ isOffered: true }))
  on('tool.offer', () => ({ isOffered: true }))
  on('tool.list', () => ({
    value: [
      { name: 'Read' },
      { name: 'mcp__selenium-flow__open_session' },
      ...(clock.now() >= toolsAt ? [{ name: 'ListMcpResourcesTool' }, { name: 'ReadMcpResourceTool' }] : []),
    ],
  }))
  return { clock, logs, specs, reads, lists, ran, messages, session }
}

test('the start loads every connected server through its resources, and no URL is involved', OPTIONS, async ($, on) => {
  const { clock, logs, specs, reads } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.settle()

  expect(specs.map(s => s.name).sort()).toEqual(['drawio_diagrammer', 'explorer'])
  const explorer = specs.find(s => s.name === 'explorer')
  // Its own server's tools as this session names them; its served skill read into the prompt.
  // The built-in it names is the mod's copy now: the only resource tool it gets.
  expect(explorer.tools).toEqual(['mcp__selenium-flow__open_session', 'Read', 'mcp__kb-agents__read_resource', 'ToolSearch'])
  expect(explorer.skills).toBe(undefined)
  expect(explorer.prompt.startsWith('Explore.\n\nYour skills are MCP resources on the `selenium-flow` server')).toBe(true)
  expect(explorer.prompt).toContain(
    '<skill name="driving-a-browser" uri="skill://selenium-flow/driving-a-browser/SKILL.md">\n# Driving a browser',
  )
  expect(specs.every(s => s.mcpServers === undefined)).toBe(true)
  expect(reads).toContain('drawio kb+agent://drawio/_index.json')
  expect(logs.some(l => l.includes('2 agents:'))).toBe(true)
})

// The test engine raises no mcp.connect: the start's wait for a late gateway, the next turn's
// look and a server connecting after the start are proven live, under claude -p.
test("a server that hadn't listed at the start is found by /kb-agents", OPTIONS, async ($, on) => {
  const { clock, specs } = engine(on, { listsAt: { drawio: 60_000 } })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.advance(2_000)
  await started
  await clock.settle()
  expect(specs.map(s => s.name)).toEqual(['explorer'])

  await clock.advance(60_000)
  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(2_000)
  expect((await ran).text).toBe(
    '2 agents: kb-agents:drawio_diagrammer (drawio), kb-agents:explorer (selenium-flow)\n0 rules',
  )
})

test('the namespaces and agents options narrow what loads', { options: { namespaces: ['drawio'] } }, async ($, on) => {
  const { clock, specs, reads } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.settle()
  expect(specs.map(s => s.name)).toEqual(['drawio_diagrammer'])
  expect(reads.some(r => r.includes('selenium-flow/_index.json'))).toBe(false)
})

test('/kb-agents loads again and reports what it registered', { options: { servers: ['selenium-flow'] } }, async ($, on) => {
  const { clock } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(2_000)
  expect((await ran).text).toBe('1 agents: kb-agents:explorer (selenium-flow)\n0 rules')
})

test('an agent a server stops serving is withheld after a reload', OPTIONS, async ($, on) => {
  const served = { 'selenium-flow': { ...SERVED['selenium-flow'], read: { ...SERVED['selenium-flow'].read } } }
  const { clock } = engine(on, { served })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.settle()
  expect(await $.agent.offer({ agent: 'kb-agents:explorer', description: 'Explores a site' } as any)).toEqual({ isOffered: true })

  served['selenium-flow'].read['agent://selenium-flow/_index.json'] = '[]'
  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(2_000)
  await ran
  expect(await $.agent.offer({ agent: 'kb-agents:explorer', description: 'Explores a site' } as any)).toEqual({ isOffered: false })
})

// A server that connects again mid-session is loaded again, through the same load as /kb-agents
// (the test engine raises no mcp.connect); what it answers then must not cost an agent.
async function reloaded($: any, on: any, change: (s: Served) => void) {
  const served = { 'selenium-flow': { list: [...SERVED['selenium-flow'].list], read: { ...SERVED['selenium-flow'].read } } }
  const { clock } = engine(on, { served })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.settle()
  change(served['selenium-flow'])
  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(2_000)
  await ran
  return $.agent.offer({ agent: 'kb-agents:explorer', description: 'Explores a site' } as any)
}

test("a reload whose index read fails keeps the server's agents", OPTIONS, async ($, on) => {
  const offered = await reloaded($, on, s => delete s.read['agent://selenium-flow/_index.json'])
  expect(offered).toEqual({ isOffered: true })
})

test('a reload whose listing comes back without the namespace keeps its agents', OPTIONS, async ($, on) => {
  const offered = await reloaded($, on, s => (s.list = ['session://selenium-flow/console']))
  expect(offered).toEqual({ isOffered: true })
})

test('a reload that serves the same agents keeps them', OPTIONS, async ($, on) => {
  expect(await reloaded($, on, () => {})).toEqual({ isOffered: true })
})

test('/kb-agents twice registers the agents both times', OPTIONS, async ($, on) => {
  const { clock } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  for (let i = 0; i < 2; i++) {
    const ran = $.command.run({ command: 'kb-agents', args: '' })
    await clock.advance(2_000)
    expect((await ran).text).toContain('kb-agents:explorer (selenium-flow)')
  }
  expect(await $.agent.offer({ agent: 'kb-agents:explorer', description: 'Explores a site' } as any)).toEqual({ isOffered: true })
})

test('a start before any resource server connects waits for the resource tools', { options: { servers: ['selenium-flow'] } }, async ($, on) => {
  const { clock, specs } = engine(on, { toolsAt: 800 })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.settle()
  expect(specs.map(s => s.name)).toEqual(['explorer'])
  expect(await $.agent.offer({ agent: 'kb-agents:explorer', description: 'Explores a site' } as any)).toEqual({ isOffered: true })
})

test('without the servers option the start waits for the resource tools too', OPTIONS, async ($, on) => {
  const { clock, specs } = engine(on, { toolsAt: 800 })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(4_000)
  await started
  await clock.settle()
  expect(specs.map(s => s.name).sort()).toEqual(['drawio_diagrammer', 'explorer'])
})

test('resource tools that never arrive leave the servers to the next turn, not to /kb-agents', { options: { servers: ['selenium-flow'], timeout_ms: 1000 } }, async ($, on) => {
  const { clock, specs } = engine(on, { toolsAt: 3_000 })
  on('turn.start', (_: any, e: any) => e)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  expect(specs).toEqual([])
  await clock.advance(2_000)
  await $.turn.start({ turnId: 't1', prompt: 'hi' } as any)
  await clock.advance(2_000)
  await clock.settle()
  expect(specs.map(s => s.name)).toEqual(['explorer'])
})

test('the start waits for its registers, so the first turn has the agents', { options: { servers: ['selenium-flow'] } }, async ($, on) => {
  const { clock, specs } = engine(on, { registerAfter: 1_000 })
  let done = false
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  started.then(() => (done = true))
  await clock.advance(500)
  expect(done).toBe(false)
  await clock.advance(1_000)
  await clock.settle()
  expect(done).toBe(true)
  expect(specs.map(s => s.name)).toEqual(['explorer'])
})

test("a register Claude Code answers late doesn't hold the start past its cap", { options: { servers: ['selenium-flow'] } }, async ($, on) => {
  const { clock, logs } = engine(on, { registerAfter: 60_000 })
  let done = false
  $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true }).then(() => (done = true))
  await clock.advance(3_000)
  await clock.settle()
  expect(done).toBe(true)
  await clock.advance(60_000)
  await clock.settle()
  expect(logs.some(l => l.includes('1 agents: kb-agents:explorer'))).toBe(true)
})

test('a named server is waited for until it lists, however quiet the others are', { options: { servers: ['drawio'] } }, async ($, on) => {
  const { clock, specs } = engine(on, { listsAt: { drawio: 3_500 } })
  let done = false
  $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false }).then(() => (done = true))
  await clock.advance(3_000)
  expect(done).toBe(false)
  await clock.advance(1_000)
  await clock.settle()
  expect(done).toBe(true)
  expect(specs.map(s => s.name)).toEqual(['drawio_diagrammer'])
})

test('read_resource answers as ReadMcpResourceTool does, for any URI', OPTIONS, async ($, on) => {
  const { clock, reads } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  const r: any = await $.tool.call({
    tool: 'mcp__kb-agents__read_resource',
    server: 'drawio',
    uri: 'kb+agent://drawio/_index.json',
  } as any)
  expect(JSON.parse(r.result).contents[0].text).toBe(JSON.stringify([DRAWIO_ROW]))
  expect(reads.at(-1)).toBe('drawio kb+agent://drawio/_index.json')
  const missing: any = await $.tool.call({ tool: 'mcp__kb-agents__read_resource', server: 'drawio', uri: 'x://nope' } as any)
  expect(missing.result).toContain('Resource not found: x://nope')
  const bare: any = await $.tool.call({ tool: 'mcp__kb-agents__read_resource', uri: 'x://nope' } as any)
  expect(bare.deny).toBe('server and uri are both required')
})

test('only subagents are offered read_resource: the main conversation has the built-in', OPTIONS, async ($, on) => {
  engine(on)
  const offer = (agentId?: string) =>
    $.tool.offer({ tool: 'mcp__kb-agents__read_resource', provider: { plugin: 'kb-agents' }, for: 'list', agentId } as any)
  expect(await offer()).toEqual({ isOffered: false })
  expect(await offer('a1')).toEqual({ isOffered: true })
})

test('list_resources answers as ListMcpResourcesTool does, and only subagents are offered it', OPTIONS, async ($, on) => {
  const { clock } = engine(on)
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  const one: any = await $.tool.call({ tool: 'mcp__kb-agents__list_resources', server: 'drawio' } as any)
  expect(JSON.parse(one.result).map((r: any) => r.uri)).toEqual(['skill://kb/drawio/drawio/SKILL.md'])
  const all: any = await $.tool.call({ tool: 'mcp__kb-agents__list_resources' } as any)
  expect(JSON.parse(all.result).map((r: any) => r.server)).toContain('selenium-flow')
  const offer = (agentId?: string) =>
    $.tool.offer({ tool: 'mcp__kb-agents__list_resources', provider: { plugin: 'kb-agents' }, for: 'list', agentId } as any)
  expect(await offer()).toEqual({ isOffered: false })
  expect(await offer('a1')).toEqual({ isOffered: true })
})

test("a prompt:// URI reaches the subagent it starts, or the agent it is sent to, as the prompt's text", OPTIONS, async ($, on) => {
  const { clock, reads } = engine(on)
  const spawned: string[] = []
  const sent: string[] = []
  on('agent.spawn', (_: any, e: any) => {
    spawned.push(e.prompt)
    return { model: 'sonnet' }
  })
  on('session.send', (_: any, e: any) => {
    sent.push(e.text)
    return { isDelivered: true }
  })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  const expanded = 'Below is the text of prompt://selenium-flow/build_flow.md, which kb-agents has already read from the selenium-flow MCP server. Its relative links go from that address.\n\nBuild a selenium-flow flow.\n\nTask: x'
  const spawn = (prompt: string) =>
    $.agent.spawn({ tool_use_id: 't1', prompt, description: 'd', subagentType: 'general-purpose', provider: { plugin: 'engine' } } as any) as any

  await spawn('prompt://selenium-flow/build_flow.md\nTask: x')
  await spawn('Just do the task.')
  expect(spawned).toEqual([expanded, 'Just do the task.'])
  expect(reads.at(-1)).toBe('selenium-flow prompt://selenium-flow/build_flow.md')
  expect((await spawn('prompt://selenium-flow/nope.md')).deny).toBe(
    'kb-agents found no prompt at prompt://selenium-flow/nope.md, on selenium-flow.',
  )

  await $.session.send({ to: 'worker', text: 'prompt://selenium-flow/build_flow.md\nTask: x' } as any)
  expect(sent).toEqual([expanded])
})

// n8n lists its instance context; a Bash command reads it, and a kb skill's script, by URI.
const WITH_N8N: Record<string, Served> = {
  ...SERVED,
  n8n: { list: ['n8n://instance/context'], read: { 'n8n://instance/context': '{"workflows":3}' } },
}

// kb serves superpowers' rules a folder down; grafana, a gateway, serves its own the same way.
const ruleRow = (name: string, uri: string, trigger: string, globs: string[]) => ({
  name,
  uri,
  description: `${name} rules.`,
  mimeType: 'text/markdown',
  _meta: { 'io.kubed/rule': { name, trigger, globs, description: `${name} rules.` } },
})
const folderRow = (name: string, uri: string) => ({ name, uri, description: `A folder of rules in ${name}`, mimeType: 'inode/directory' })
const DASHBOARD_GLOBS = ['**/dashboards/**/*.json', '**/grafana/**/*.json', '**/dashboard*.json', '**/dashboard*.yaml']
const KB: Served = {
  list: ['skill://superpowers/brainstorming/SKILL.md'],
  read: {
    'rule://superpowers/_index.json': JSON.stringify([folderRow('superpowers/tidy', 'rule://superpowers/tidy')]),
    'rule://superpowers/tidy/_index.json': JSON.stringify([
      ruleRow('superpowers_house', 'rule://superpowers/tidy/house.md', 'always_on', []),
      ruleRow('superpowers_kustomize-patches', 'rule://superpowers/tidy/kustomize-patches.md', 'glob', ['**/kustomization.yaml']),
      ruleRow('superpowers_yaml-style', 'rule://superpowers/tidy/yaml-style.md', 'glob', ['**/*.yaml', '**/*.yml']),
    ]),
    'rule://superpowers/tidy/house.md': '---\ndescription: House rules.\n---\n# House rules',
    'rule://superpowers/tidy/kustomize-patches.md': '---\npaths: ["**/kustomization.yaml"]\n---\n# JSON6902 only',
    'rule://superpowers/tidy/yaml-style.md': '---\npaths: ["**/*.yaml", "**/*.yml"]\n---\n# YAML style',
  },
}
const GRAFANA: Served = {
  list: ['skill://kb/grafana/grafana-house/SKILL.md'],
  read: {
    'kb+rule://grafana/_index.json': JSON.stringify([folderRow('grafana/grafana-rules', 'kb+rule://grafana/grafana-rules')]),
    'kb+rule://grafana/grafana-rules/_index.json': JSON.stringify([
      ruleRow('grafana_dashboard-json', 'kb+rule://grafana/grafana-rules/dashboard-json.md', 'glob', DASHBOARD_GLOBS),
    ]),
    'kb+rule://grafana/grafana-rules/dashboard-json.md': '---\npaths: ["**/dashboards/**/*.json"]\n---\n# Grafana dashboard JSON',
  },
}
const WITH_RULES: Record<string, Served> = { ...SERVED, kb: KB, grafana: GRAFANA }
const copied = (served: Record<string, Served>) =>
  Object.fromEntries(Object.entries(served).map(([n, s]) => [n, { list: [...s.list], read: { ...s.read } }]))

// Starts the session, then reports through /kb-agents.
async function rulesReported($: any, on: any, served: Record<string, Served>) {
  const { clock, reads } = engine(on, { served })
  const started = $.session.start({ cwd: '/', surface: 'terminal', isInteractive: false })
  await clock.advance(4_000)
  await started
  await clock.settle()
  const kbAgents = async () => {
    const ran = $.command.run({ command: 'kb-agents', args: '' })
    await clock.advance(4_000)
    return (await ran).text as string
  }
  return { reads, kbAgents }
}

test('the start loads the rules every connected server serves, walking folders', OPTIONS, async ($, on) => {
  const { reads, kbAgents } = await rulesReported($, on, WITH_RULES)
  expect(reads).toContain('kb rule://superpowers/tidy/_index.json')
  expect(reads).toContain('grafana kb+rule://grafana/grafana-rules/dashboard-json.md')
  const text = await kbAgents()
  expect(text).toContain('4 rules: 1 always on (superpowers_house), 3 by path')
  expect(text).toContain(`grafana_dashboard-json [${DASHBOARD_GLOBS.join(', ')}]`)
  // A namespace that serves no rules is a miss, not a problem.
  expect(text).not.toContain('Resource not found')
})

test('the same rule from a second server is skipped: the first server wins', OPTIONS, async ($, on) => {
  const second: Served = {
    list: ['skill://kb/grafana/grafana-house/SKILL.md'],
    read: {
      ...GRAFANA.read,
      'kb+rule://grafana/grafana-rules/_index.json': JSON.stringify([
        ruleRow('grafana_dashboard-json', 'kb+rule://grafana/grafana-rules/dashboard-json.md', 'glob', ['**/other.json']),
      ]),
    },
  }
  const { reads, kbAgents } = await rulesReported($, on, { ...WITH_RULES, 'grafana-too': second })
  expect(reads).toContain('grafana-too kb+rule://grafana/grafana-rules/dashboard-json.md')
  const text = await kbAgents()
  expect(text).toContain('4 rules:')
  expect(text).toContain(`grafana_dashboard-json [${DASHBOARD_GLOBS.join(', ')}]`)
  expect(text).not.toContain('**/other.json')
  expect(text).toContain('dashboard-json.md (grafana-too) has the name of grafana_dashboard-json (grafana)')
})

test("a reload whose rule index read fails keeps that server's rules", OPTIONS, async ($, on) => {
  const served = copied(WITH_RULES)
  const { kbAgents } = await rulesReported($, on, served)
  delete served.kb.read['rule://superpowers/_index.json']
  const text = await kbAgents()
  expect(text).toContain('4 rules: 1 always on (superpowers_house), 3 by path')
})

// A folder an index listed must be there: its index failing is a read failure, not an empty folder.
test("a reload whose folder index fails keeps that server's rules, and names the folder", OPTIONS, async ($, on) => {
  const served = copied(WITH_RULES)
  const { kbAgents } = await rulesReported($, on, served)
  delete served.kb.read['rule://superpowers/tidy/_index.json']
  const text = await kbAgents()
  expect(text).toContain('4 rules: 1 always on (superpowers_house), 3 by path')
  expect(text).toContain('rule://superpowers/tidy (kb): ')
})

test("a reload whose rule index answers something that isn't a list keeps that server's rules", OPTIONS, async ($, on) => {
  const served = copied(WITH_RULES)
  const { kbAgents } = await rulesReported($, on, served)
  served.kb.read['rule://superpowers/_index.json'] = 'Internal Server Error'
  const text = await kbAgents()
  expect(text).toContain('4 rules: 1 always on (superpowers_house), 3 by path')
})

test('a rule file that fails to read is a problem, named by its rule', OPTIONS, async ($, on) => {
  const served = copied(WITH_RULES)
  delete served.kb.read['rule://superpowers/tidy/yaml-style.md']
  const { kbAgents } = await rulesReported($, on, served)
  const text = await kbAgents()
  expect(text).toContain('3 rules:')
  expect(text).toContain('superpowers_yaml-style (kb): ')
})

test('with rules off nothing rule:// is read and /kb-agents says rules are off', { options: { rules: false } }, async ($, on) => {
  const { reads, kbAgents } = await rulesReported($, on, WITH_RULES)
  const text = await kbAgents()
  expect(reads.filter(r => r.includes('rule://'))).toEqual([])
  expect(text).toContain('rules: off')
  expect(text).toContain('agents:')
})

test('Bash runs on local copies of the resources it names, and leaves other schemes alone', OPTIONS, async ($, on) => {
  const { clock, reads, ran } = engine(on, { served: WITH_N8N })
  const files = new Map<string, string>()
  on('fs.write', (_: any, e: any) => {
    files.set(e.path, e.content ?? e.text ?? e.data)
    return { value: undefined }
  })
  on('fs.list', () => ({ value: [] }))
  on('fs.stat', () => ({ value: undefined }))
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started

  await $.tool.call({ tool: 'Bash', command: 'jq .workflows n8n://instance/context && python3 skill://kb/drawio/drawio/scripts/check.py' } as any)
  const root = [...files.keys()][0].replace(/\/n8n\/instance\/context$/, '')
  expect(ran.at(-1)).toBe(`jq .workflows ${root}/n8n/instance/context && python3 ${root}/skill/kb/drawio/drawio/scripts/check.py`)
  expect(files.get(`${root}/n8n/instance/context`)).toBe('{"workflows":3}')
  expect(reads).toContain('n8n n8n://instance/context')
  expect(reads).toContain('drawio skill://kb/drawio/drawio/scripts/check.py')

  await $.tool.call({ tool: 'Bash', command: 'curl https://x.io/a && psql postgres://db/x' } as any)
  expect(ran.at(-1)).toBe('curl https://x.io/a && psql postgres://db/x')

  const missing: any = await $.tool.call({ tool: 'Bash', command: 'cat n8n://nope/x' } as any)
  expect(ran.at(-1)).toBe('cat n8n://nope/x')
  expect(missing.context.join('\n')).toContain("kb-agents couldn't fetch n8n://nope/x")
})

test('Bash, Agent and SendMessage say what the mod adds to them; other tools are untouched', OPTIONS, async ($, on) => {
  engine(on)
  on('tool.describe', (_: any, e: any) => ({ description: e.description }))
  const describe = async (tool: string) =>
    ((await $.tool.describe({ tool, description: `${tool} does things.`, provider: { plugin: 'engine' } } as any)) as any).description
  expect(await describe('Bash')).toContain('kb-agents: where a file path goes, a command may name an MCP resource')
  expect(await describe('Agent')).toContain('first line names a prompt, a command or a skill')
  expect(await describe('SendMessage')).toContain('first line names a prompt, a command or a skill')
  expect(await describe('Read')).toBe('Read does things.')
})

test('with resource_uris off, Bash is neither rewritten nor described as taking URIs', { options: { resource_uris: false } }, async ($, on) => {
  const { clock, ran } = engine(on, { served: WITH_N8N })
  on('tool.describe', (_: any, e: any) => ({ description: e.description }))
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await $.tool.call({ tool: 'Bash', command: 'cat n8n://instance/context' } as any)
  expect(ran).toEqual(['cat n8n://instance/context'])
  const d: any = await $.tool.describe({ tool: 'Bash', description: 'Bash.', provider: { plugin: 'engine' } } as any)
  expect(d.description).toBe('Bash.')
})

const KUSTOMIZE_BLOCK = 'Contents of rule://superpowers/tidy/kustomize-patches.md:\n\n# JSON6902 only'
const YAML_BLOCK = 'Contents of rule://superpowers/tidy/yaml-style.md:\n\n# YAML style'

// A session with kb's rules loaded, its root and cwd `/w`. `delivered` lands a result in the
// messages of the context that made the call, as a new row, as the engine does once the batch
// ends; `call` delivers at once. `compact` drops a context's messages for a summary row.
async function withRules($: any, on: any, served: Record<string, Served> = WITH_RULES) {
  const handles = engine(on, { served })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await handles.clock.advance(4_000)
  await started
  await handles.clock.settle()
  const { byContext, newest } = handles.messages
  const delivered = (r: any, agentId?: string) => {
    const key = agentId ?? 'main'
    const text = ['tool.call hook additional context:', ...(r.context ?? [])].join('\n')
    byContext.set(key, [...(byContext.get(key) ?? []), { role: 'user', content: [{ type: 'text', text }] }])
    newest.set(key, `row-${++rowIds}`)
    return r
  }
  const compact = (agentId?: string) => {
    const key = agentId ?? 'main'
    byContext.set(key, [{ role: 'user', content: 'Summary: we read some YAML.' }])
    newest.set(key, `row-${++rowIds}`)
  }
  const call = async (input: Record<string, unknown>, agentId?: string) =>
    delivered(await $.tool.call({ ...input, ...(agentId ? { agentId } : {}) } as any), agentId)
  return { ...handles, call, delivered, compact }
}

test('a matching Read brings the rule once; a second matching file brings nothing', OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  const r1: any = await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  expect(r1.context).toEqual([KUSTOMIZE_BLOCK, YAML_BLOCK])
  // A context's first call reads its messages once, for the blocks it already holds.
  expect(messages.reads).toBe(1)
  const r2: any = await call({ tool: 'Read', file_path: '/w/b.yaml' })
  expect(r2.context ?? []).toEqual([])
})

test('a relative path is matched from the working folder', OPTIONS, async ($, on) => {
  const { call } = await withRules($, on)
  const r: any = await call({ tool: 'Edit', file_path: 'apps/kustomization.yaml' }, 'rel')
  expect(r.context).toEqual([KUSTOMIZE_BLOCK, YAML_BLOCK])
})

// Calls in one assistant message run before any of their results is in the messages: the newest
// row is still the one they came from.
test('calls in one batch bring a rule once, before their results land', OPTIONS, async ($, on) => {
  const { delivered, messages } = await withRules($, on)
  // The assistant message the calls came in.
  messages.newest.set('main', `row-${++rowIds}`)
  const read = (file_path: string) => $.tool.call({ tool: 'Read', file_path } as any)
  const both: any[] = await Promise.all([read('/w/b.yaml'), read('/w/c.yaml')])
  expect(both.flatMap((r) => r.context ?? [])).toEqual([YAML_BLOCK])
  const third: any = await read('/w/d.yaml')
  expect(third.context ?? []).toEqual([])
  for (const r of [...both, third]) delivered(r)
  const after: any = await read('/w/e.yaml')
  expect(after.context ?? []).toEqual([])
})

test('a rule its batch delivered comes back once after a compaction', OPTIONS, async ($, on) => {
  const { call, compact } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  compact()
  const again: any = await call({ tool: 'Read', file_path: '/w/c.yaml' })
  expect(again.context).toEqual([YAML_BLOCK])
  compact()
  const read = (file_path: string) => $.tool.call({ tool: 'Read', file_path } as any)
  const both: any[] = await Promise.all([read('/w/d.yaml'), read('/w/e.yaml')])
  expect(both.flatMap((r) => r.context ?? [])).toEqual([YAML_BLOCK])
})

// A read that throws counts a rule sent before as there, and never holds back a new one.
test('a messages read that throws still sends new rules, and repeats none', OPTIONS, async ($, on) => {
  const { call, compact, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  compact()
  messages.throws = true
  const r: any = await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  expect(r.context).toEqual([KUSTOMIZE_BLOCK])
})

// The kit's `$` is frozen, so a read that throws as it is made, rather than rejecting, is played
// on `fresh` itself.
test('a messages read that throws as it is made still sends new blocks', async () => {
  const throwing = {
    session: {
      messages: () => {
        throw new Error('transcript unreadable')
      },
    },
  }
  expect(await fresh(throwing, ['A'], 'throws-at-once')).toEqual(['A'])
  expect(await fresh(throwing, ['A', 'B'], 'throws-at-once')).toEqual(['B'])
})

test('after a compaction the next matching read brings the rule again', OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  messages.byContext.set('main', [])
  const r: any = await call({ tool: 'Read', file_path: '/w/b.yaml' })
  expect(r.context).toEqual([YAML_BLOCK])
})

test('a subagent gets its own copy, once', OPTIONS, async ($, on) => {
  const { call } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  const first: any = await call({ tool: 'Read', file_path: '/w/c.yaml' }, 'a1')
  expect(first.context).toEqual([YAML_BLOCK])
  const again: any = await call({ tool: 'Read', file_path: '/w/d.yaml' }, 'a1')
  expect(again.context ?? []).toEqual([])
  const other: any = await call({ tool: 'Read', file_path: '/w/d.yaml' }, 'a2')
  expect(other.context).toEqual([YAML_BLOCK])
  const main: any = await call({ tool: 'Read', file_path: '/w/e.yaml' })
  expect(main.context ?? []).toEqual([])
})

test('Write and a Bash cat bring rules; Glob, Grep and misses do not', OPTIONS, async ($, on) => {
  const { call } = await withRules($, on)
  expect(((await call({ tool: 'Glob', pattern: '**/*.yaml' })) as any).context ?? []).toEqual([])
  expect(((await call({ tool: 'Grep', pattern: 'kind', path: '/w/apps/kustomization.yaml' })) as any).context ?? []).toEqual([])
  expect(((await call({ tool: 'Bash', command: 'ls /w/apps && echo done' })) as any).context ?? []).toEqual([])
  expect(((await call({ tool: 'Read', file_path: '/w/README.md' })) as any).context ?? []).toEqual([])
  expect(((await call({ tool: 'Write', file_path: '/w/b.yml', content: 'a: 1' })) as any).context).toEqual([YAML_BLOCK])
  expect(((await call({ tool: 'Bash', command: 'cat apps/kustomization.yaml | head' })) as any).context).toEqual([KUSTOMIZE_BLOCK])
  expect(((await call({ tool: 'NotebookEdit', notebook_path: '/w/dashboards/x/n.json' })) as any).context).toEqual([
    'Contents of kb+rule://grafana/grafana-rules/dashboard-json.md:\n\n# Grafana dashboard JSON',
  ])
})

test('a denied or failed call brings nothing, and the rule waits for one that works', OPTIONS, async ($, on) => {
  const { call } = await withRules($, on)
  const denied: any = await call({ tool: 'Read', file_path: '/w/denied.yaml' })
  expect(denied.deny).toBeDefined()
  expect(denied.context ?? []).toEqual([])
  const failed: any = await call({ tool: 'Edit', file_path: '/w/missing.yaml' })
  expect(failed.isError).toBe(true)
  expect(failed.context ?? []).toEqual([])
  const r: any = await call({ tool: 'Read', file_path: '/w/b.yaml' })
  expect(r.context).toEqual([YAML_BLOCK])
})

// Repeating a rule is worse than missing one compaction: a read that is refused counts as present.
test('a refused messages read does not re-send a block already sent', OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  messages.byContext.set('main', [])
  messages.refuse = true
  const r: any = await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  expect(r.context).toEqual([KUSTOMIZE_BLOCK])
  expect(messages.reads).toBe(2)
})

test("a summary that quotes a rule's words is not the rule", OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  messages.byContext.set('main', [{ role: 'user', content: 'Summary: the YAML rule said\n\n# YAML style' }])
  const r: any = await call({ tool: 'Read', file_path: '/w/c.yaml' })
  expect(r.context).toEqual([YAML_BLOCK])
})

test('with rules off a matching call brings nothing', { options: { rules: false } }, async ($, on) => {
  const { call, messages } = await withRules($, on)
  const r: any = await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  expect(r).toEqual({ result: 'ok' })
  expect(messages.reads).toBe(0)
})

// The command is judged as the model wrote it: a resource's local copy is not a file it named.
test('a Bash command that names a resource URI still runs on its copy, and brings rules', OPTIONS, async ($, on) => {
  const drawio = { ...SERVED.drawio, read: { ...SERVED.drawio.read, 'skill://kb/drawio/drawio/assets/kustomization.yaml': 'a: 1' } }
  on('fs.write', () => ({ value: undefined }))
  on('fs.list', () => ({ value: [] }))
  on('fs.stat', () => ({ value: undefined }))
  const { call, ran } = await withRules($, on, { ...WITH_RULES, drawio })
  const copy: any = await call({ tool: 'Bash', command: 'cat skill://kb/drawio/drawio/assets/kustomization.yaml' })
  expect(ran.at(-1)).toEndWith('/skill/kb/drawio/drawio/assets/kustomization.yaml')
  expect(copy.context ?? []).toEqual([])
  const both: any = await call({ tool: 'Bash', command: 'diff skill://kb/drawio/drawio/assets/kustomization.yaml b.yaml' })
  expect(ran.at(-1)).toEndWith(' b.yaml')
  expect(both.context).toEqual([YAML_BLOCK])
  const missing: any = await call({ tool: 'Bash', command: 'cat skill://kb/drawio/nope.yaml apps/kustomization.yaml' })
  expect(missing.context[0]).toContain("kb-agents couldn't fetch skill://kb/drawio/nope.yaml")
  expect(missing.context.slice(1)).toEqual([KUSTOMIZE_BLOCK])
})

const HOUSE_BLOCK = 'Contents of rule://superpowers/tidy/house.md:\n\n# House rules'
const submit = ($: any, text: string, kind = 'sdk') => $.prompt.submit({ text, origin: { kind } } as any) as Promise<any>
const spawnWith = ($: any, prompt: string, extra: Record<string, unknown> = {}) =>
  $.agent.spawn({
    tool_use_id: 't1',
    prompt,
    description: 'd',
    subagentType: 'general-purpose',
    provider: { plugin: 'engine' },
    fork: false,
    ...extra,
  } as any) as Promise<any>
// The prompts the engine started subagents with.
function spawns(on: any): string[] {
  const prompts: string[] = []
  on('agent.spawn', (_: any, e: any) => {
    prompts.push(e.prompt)
    return { model: 'sonnet', agentId: `a${prompts.length}` }
  })
  return prompts
}

test('the first prompt carries the always-on rules, and later prompts do not', OPTIONS, async ($, on) => {
  await withRules($, on)
  const first = await submit($, 'hi')
  expect(first.context).toEqual([HOUSE_BLOCK])
  const second = await submit($, 'again', 'task-notification')
  expect(second.context ?? []).toEqual([])
})

test('after a compaction the next prompt carries them again', OPTIONS, async ($, on) => {
  const { compact } = await withRules($, on)
  await submit($, 'hi')
  compact()
  expect((await submit($, 'go on')).context).toEqual([HOUSE_BLOCK])
  expect((await submit($, 'and on')).context ?? []).toEqual([])
})

test("a subagent's prompt ends with the always-on rules; a fork's does not", OPTIONS, async ($, on) => {
  const prompts = spawns(on)
  await withRules($, on)
  await spawnWith($, 'Do the task.')
  await spawnWith($, 'Do another.')
  await spawnWith($, 'Carry on.', { fork: true, subagentType: 'fork' })
  await spawnWith($, 'prompt://selenium-flow/build_flow.md\nTask: x')
  expect(prompts).toEqual([
    `Do the task.\n\n${HOUSE_BLOCK}`,
    `Do another.\n\n${HOUSE_BLOCK}`,
    'Carry on.',
    `Below is the text of prompt://selenium-flow/build_flow.md, which kb-agents has already read from the selenium-flow MCP server. Its relative links go from that address.\n\nBuild a selenium-flow flow.\n\nTask: x\n\n${HOUSE_BLOCK}`,
  ])
  expect((await spawnWith($, 'prompt://selenium-flow/nope.md')).deny).toContain('kb-agents found no prompt at')
})

test('with rules off, prompts and subagents are passed on as they came', { options: { rules: false } }, async ($, on) => {
  const prompts = spawns(on)
  await withRules($, on)
  expect((await submit($, 'hi')).context).toBe(undefined)
  await spawnWith($, 'Do the task.')
  expect(prompts).toEqual(['Do the task.'])
})

// kb's rules arrive after the start, its always-on rule slow to read, through /kb-agents: the kit
// has no `$.mcp`, and a server connecting mid-session goes through the same load. No jina, whose
// empty listing would hold every load for QUIET_MS.
async function lateRules($: any, on: any, houseTakes: number) {
  const served = copied(WITH_RULES)
  delete served.jina
  const index = served.kb.read['rule://superpowers/_index.json']
  delete served.kb.read['rule://superpowers/_index.json']
  const handles = engine(on, { served, readsTake: { 'rule://superpowers/tidy/house.md': houseTakes } })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await handles.clock.advance(4_000)
  await started
  await handles.clock.settle()
  served.kb.read['rule://superpowers/_index.json'] = index
  // Starts a load and lets it run as far as it goes without the clock moving.
  const reload = async () => {
    $.command.run({ command: 'kb-agents', args: '' })
    await handles.clock.settle()
  }
  return { ...handles, served, reload }
}

// The earlier load is the slower and the only one that finds the rule: a wait on the latest load
// alone would let the prompt through at once, bare.
test('a prompt or a subagent while two loads overlap waits for both rule walks', OPTIONS, async ($, on) => {
  const prompts = spawns(on)
  const { clock, served, reload } = await lateRules($, on, 2_000)
  await reload()
  delete served.kb.read['rule://superpowers/_index.json']
  await reload()
  let done = false
  const first = submit($, 'hi').then(r => ((done = true), r))
  const spawned = spawnWith($, 'Do the task.')
  await clock.advance(1_000)
  expect(done).toBe(false)
  expect(prompts).toEqual([])
  await clock.advance(1_500)
  expect(done).toBe(true)
  expect((await first).context).toEqual([HOUSE_BLOCK])
  await spawned
  expect(prompts).toEqual([`Do the task.\n\n${HOUSE_BLOCK}`])
})

test('a prompt waits for rules no longer than the cap, and the next prompt brings them', OPTIONS, async ($, on) => {
  const { clock, reload } = await lateRules($, on, 60_000)
  await reload()
  let done = false
  const first = submit($, 'hi').then(r => ((done = true), r))
  await clock.advance(3_000)
  expect(done).toBe(true)
  expect((await first).context ?? []).toEqual([])
  await clock.advance(60_000)
  expect((await submit($, 'again')).context).toEqual([HOUSE_BLOCK])
})

// A load that hangs (every MCP call timing out) is time-boxed from its own start, not from each
// prompt's: the prompts after it don't each wait out the cap.
test("a load whose rule walk never ends holds prompts no longer than the cap from that load's start", OPTIONS, async ($, on) => {
  const { clock, reload } = await lateRules($, on, 1e9)
  await reload()
  await clock.advance(4_000)
  let done = false
  submit($, 'hi').then(() => (done = true))
  await clock.settle()
  expect(done).toBe(true)
})

// `claude --continue` starts a new process on a conversation that already holds the rules.
test('a resumed session whose messages hold rules gets none of them again', OPTIONS, async ($, on) => {
  const { call, compact, messages } = await withRules($, on)
  const text = `hi\n\n${HOUSE_BLOCK}\n\ntool.call hook additional context:\n${YAML_BLOCK}`
  messages.byContext.set('main', [{ role: 'user', content: [{ type: 'text', text }] }])
  messages.newest.set('main', `row-${++rowIds}`)
  expect((await submit($, 'go on')).context ?? []).toEqual([])
  expect(((await call({ tool: 'Read', file_path: '/w/b.yaml' })) as any).context ?? []).toEqual([])
  compact()
  expect((await submit($, 'and on')).context).toEqual([HOUSE_BLOCK])
})

// A fork's messages start as a copy of its parent's.
test("a fork whose messages hold its parent's rules gets only the ones it lacks", OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  messages.byContext.set('f1', [...(messages.byContext.get('main') ?? [])])
  messages.newest.set('f1', `row-${++rowIds}`)
  const both: any[] = await Promise.all(
    ['/w/c.yaml', '/w/apps/kustomization.yaml'].map(file_path => $.tool.call({ tool: 'Read', file_path, agentId: 'f1' } as any)),
  )
  expect(both.flatMap(r => r.context ?? [])).toEqual([KUSTOMIZE_BLOCK])
  const fresh: any = await call({ tool: 'Read', file_path: '/w/c.yaml' }, 'a9')
  expect(fresh.context).toEqual([YAML_BLOCK])
})

// /clear, a rewind to the start, or a first slash command that writes no row: the context is
// empty again, as it was when the first prompt's rules went out.
test('a context emptied after the first prompt gets the always-on rules again', OPTIONS, async ($, on) => {
  const { messages } = await withRules($, on)
  expect((await submit($, 'hi')).context).toEqual([HOUSE_BLOCK])
  messages.byContext.set('main', [])
  messages.newest.delete('main')
  expect((await submit($, 'hi again')).context).toEqual([HOUSE_BLOCK])
})

test('a conversation /resume swaps in is read before rules go to it', OPTIONS, async ($, on) => {
  const { call, messages } = await withRules($, on)
  await call({ tool: 'Read', file_path: '/w/b.yaml' })
  await $.session.load({ id: 's2' })
  const text = `tool.call hook additional context:\n${KUSTOMIZE_BLOCK}`
  messages.byContext.set('main', [{ role: 'user', content: [{ type: 'text', text }] }])
  messages.newest.set('main', `row-${++rowIds}`)
  const r: any = await call({ tool: 'Read', file_path: '/w/apps/kustomization.yaml' })
  expect(r.context).toEqual([YAML_BLOCK])
})

test('with no paths rules loaded, a file call asks nothing of the session', OPTIONS, async ($, on) => {
  const { clock, messages } = engine(on)
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await $.tool.call({ tool: 'Read', file_path: '/w/b.yaml' } as any)
  expect(messages.roots).toBe(0)
})

// The drawio route as kb serves it: its own skills, and the modeling plugin's in a folder.
const WITH_SKILLS: Record<string, Served> = {
  drawio: {
    list: ['skill://kb/drawio/style/SKILL.md', 'skill://kb/drawio/modeling/uml/SKILL.md', 'skill://kb/drawio/refused/SKILL.md'],
    read: {
      'skill://kb/drawio/style/SKILL.md': '---\nname: style\n---\n# Styling',
      'skill://kb/drawio/modeling/uml/SKILL.md': '---\nname: uml\n---\n# UML',
      'skill://kb/drawio/refused/SKILL.md': '---\nname: refused\n---\n# Refused',
    },
  },
}

test("a skill linked by name that nothing installed has is answered with the one a server serves", OPTIONS, async ($, on) => {
  const { clock, reads } = engine(on, { served: WITH_SKILLS })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started

  const style: any = await $.tool.call({ tool: 'Skill', skill: 'drawio:style', args: 'page 2' } as any)
  expect(style.isError).toBeFalsy()
  expect(style.result).toEqual({ success: true, commandName: 'drawio:style', status: 'inline', fromMcpServer: true })
  const told = style.context.join('\n')
  expect(told).toContain('from the drawio MCP server, at skill://kb/drawio/style/SKILL.md')
  expect(told).toContain('# Styling')
  expect(told).toContain('ARGUMENTS: page 2')
  expect(reads).toContain('drawio skill://kb/drawio/style/SKILL.md')

  const uml: any = await $.tool.call({ tool: 'Skill', skill: 'modeling:uml' } as any)
  expect(uml.context.join('\n')).toContain('# UML')
})

test('an installed skill, a refusal, a bare name and a skill no server serves are left as Claude Code answers', OPTIONS, async ($, on) => {
  const { clock, reads } = engine(on, { served: WITH_SKILLS })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  const before = reads.length

  const installed: any = await $.tool.call({ tool: 'Skill', skill: 'tidy:house' } as any)
  expect(installed.result).toBe('Launching skill: tidy:house')
  const refused: any = await $.tool.call({ tool: 'Skill', skill: 'drawio:refused' } as any)
  expect(refused.deny).toContain('denied')
  const bare: any = await $.tool.call({ tool: 'Skill', skill: 'style' } as any)
  expect(bare.isError).toBe(true)
  const nowhere: any = await $.tool.call({ tool: 'Skill', skill: 'drawio:nothing' } as any)
  expect(nowhere.text).toContain('Unknown skill: drawio:nothing')
  expect(reads.slice(before).filter(r => r.includes('SKILL.md'))).toEqual([])
})

test("a server that listed only after the start is listed again for the skill", { options: { servers: ['drawio'], timeout_ms: 1000 } }, async ($, on) => {
  const { clock } = engine(on, { served: WITH_SKILLS, listsAt: { drawio: 5_000 } })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(2_000)
  await started
  await clock.advance(5_000)

  const style: any = await $.tool.call({ tool: 'Skill', skill: 'drawio:style' } as any)
  expect(style.context.join('\n')).toContain('# Styling')
})

// A library as mcp-kb serves it: its included plugins' agents and rules a folder down, each
// named by the library.
const kbAgent = (library: string, plugin: string, name: string) => ({
  name: `${library}_${name}`,
  uri: `agent://${library}/${library === plugin ? '' : `${plugin}/`}${name}.md`,
  description: `The ${name}.`,
  mimeType: 'text/markdown',
  _meta: {
    'io.kubed/agent': { frontmatter: { name }, skills: {} },
    'io.kubed.mcp-kb/agent': { plugin, library, path: `agents/${name}.md` },
  },
})
const reads = (rows: any[], text = (row: any) => `You are ${row.uri}.`) =>
  Object.fromEntries(rows.map(row => [row.uri, text(row)]))
const DEVOPS_AGENTS = [kbAgent('devops', 'security', 'threat-hunter'), kbAgent('devops', 'security', 'auditor')]
const TESTER = kbAgent('devops', 'testing', 'tester')
const DEVOPS: Served = {
  list: ['skill://devops/security/cloud-audit/SKILL.md'],
  read: {
    'agent://devops/_index.json': JSON.stringify([
      folderRow('devops/security', 'agent://devops/security'),
      folderRow('devops/testing', 'agent://devops/testing'),
    ]),
    'agent://devops/security/_index.json': JSON.stringify(DEVOPS_AGENTS),
    'agent://devops/testing/_index.json': JSON.stringify([TESTER]),
    ...reads([...DEVOPS_AGENTS, TESTER]),
  },
}
const SECURITY_AGENTS = [kbAgent('security', 'security', 'threat-hunter'), kbAgent('security', 'security', 'auditor')]
const SECURITY: Served = {
  list: ['skill://security/cloud-audit/SKILL.md'],
  read: { 'agent://security/_index.json': JSON.stringify(SECURITY_AGENTS), ...reads(SECURITY_AGENTS) },
}
const offers = async ($: any, name: string) =>
  ((await $.agent.offer({ agent: `kb-agents:${name}`, description: '' } as any)) as any).isOffered

async function agentsLoaded($: any, on: any, served: Record<string, Served>, over = {}) {
  const handles = engine(on, { served, ...over })
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await handles.clock.advance(4_000)
  await started
  await handles.clock.settle()
  const kbAgents = async () => {
    const ran = $.command.run({ command: 'kb-agents', args: '' })
    await handles.clock.advance(4_000)
    return (await ran).text as string
  }
  return { ...handles, kbAgents }
}

test("a library's included plugins bring their agents, named by the plugin", OPTIONS, async ($, on) => {
  const { specs, kbAgents } = await agentsLoaded($, on, { kb: DEVOPS })
  expect(specs.map(s => s.name).sort()).toEqual(['security_auditor', 'security_threat-hunter', 'testing_tester'])
  expect(specs.find(s => s.name === 'testing_tester').prompt).toStartWith('You are agent://devops/testing/tester.md.')
  expect(await kbAgents()).toBe(
    '3 agents: kb-agents:security_auditor (kb), kb-agents:security_threat-hunter (kb), kb-agents:testing_tester (kb)\n0 rules',
  )
})

test('a plugin the session has twice brings its agents once, and /kb-agents names the copies', OPTIONS, async ($, on) => {
  const { specs, kbAgents } = await agentsLoaded($, on, { devops: DEVOPS, security: SECURITY })
  expect(specs.map(s => s.name).sort()).toEqual(['security_auditor', 'security_threat-hunter', 'testing_tester'])
  // The plugin's own library wins, though devops came first.
  expect(specs.find(s => s.name === 'security_threat-hunter').prompt).toStartWith('You are agent://security/threat-hunter.md.')
  const text = await kbAgents()
  expect(text).toStartWith('3 agents: ')
  expect(text).toContain(
    'agents left out as duplicates: agent://devops/security/threat-hunter.md (devops) is kb-agents:security_threat-hunter (security); ' +
      'agent://devops/security/auditor.md (devops) is kb-agents:security_auditor (security)',
  )
})

test('two libraries of one server that hold one plugin bring it once', OPTIONS, async ($, on) => {
  const both = { list: [...DEVOPS.list, ...SECURITY.list], read: { ...DEVOPS.read, ...SECURITY.read } }
  const { specs } = await agentsLoaded($, on, { kb: both })
  expect(specs.map(s => s.name).sort()).toEqual(['security_auditor', 'security_threat-hunter', 'testing_tester'])
})

test("the agents option takes an included agent by its server's name or by its type's", { options: { agents: ['devops_auditor', 'testing_tester'] } }, async ($, on) => {
  const { specs } = await agentsLoaded($, on, { kb: DEVOPS })
  expect(specs.map(s => s.name).sort()).toEqual(['security_auditor', 'testing_tester'])
})

test('folders and files are read side by side: a level costs one read', OPTIONS, async ($, on) => {
  const slow = Object.fromEntries(Object.keys(DEVOPS.read).map(uri => [uri, 300]))
  const { clock, specs } = engine(on, { served: { kb: DEVOPS }, readsTake: slow })
  $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await clock.advance(950)
  await clock.settle()
  expect(specs).toHaveLength(3)
})

test('a folder that fails is a problem and costs no other agent; on a reload its agents stay', OPTIONS, async ($, on) => {
  const served = copied({ kb: DEVOPS })
  const { kbAgents } = await agentsLoaded($, on, served)
  const folder = served.kb.read['agent://devops/testing/_index.json']
  delete served.kb.read['agent://devops/testing/_index.json']
  const text = await kbAgents()
  expect(text).toContain('3 agents: ')
  expect(text).toContain('agent://devops/testing (kb): ')
  expect(await offers($, 'testing_tester')).toBe(true)

  // A file that fails is kept the same way.
  served.kb.read['agent://devops/testing/_index.json'] = folder
  delete served.kb.read[TESTER.uri]
  expect(await kbAgents()).toContain('devops_tester (kb): ')
  expect(await offers($, 'testing_tester')).toBe(true)

  // The library's index no longer lists the folder: the plugin is gone.
  served.kb.read['agent://devops/_index.json'] = JSON.stringify([folderRow('devops/security', 'agent://devops/security')])
  expect(await kbAgents()).toStartWith('2 agents: ')
  expect(await offers($, 'testing_tester')).toBe(false)
  expect(await offers($, 'security_auditor')).toBe(true)
})

test('a folder that fails at the start leaves the other agents', OPTIONS, async ($, on) => {
  const served = copied({ kb: DEVOPS })
  served.kb.read['agent://devops/testing/_index.json'] = 'Internal Server Error'
  const { specs, logs } = await agentsLoaded($, on, served)
  expect(specs.map(s => s.name).sort()).toEqual(['security_auditor', 'security_threat-hunter'])
  expect(logs.join('\n')).toContain('agent://devops/testing (kb): ')
})

test('when the server of an agent stops serving it, the copy left out takes its place', OPTIONS, async ($, on) => {
  const served = copied({ devops: DEVOPS, security: SECURITY })
  const { specs, kbAgents } = await agentsLoaded($, on, served)
  served.security.read['agent://security/_index.json'] = '[]'
  await kbAgents()
  expect(await offers($, 'security_auditor')).toBe(true)
  expect(specs.filter(s => s.name === 'security_auditor').at(-1).prompt).toStartWith('You are agent://devops/security/auditor.md.')
})

const notFound = (server: string) => `Server "${server}" not found. Available servers: kb, jina`

test("a server of the client's own that can't be listed is passed over; other failures show", OPTIONS, async ($, on) => {
  const { kbAgents } = await agentsLoaded($, on, {
    kb: DEVOPS,
    'claude-artifacts': { list: ['x://y'], read: {}, refuses: notFound('claude-artifacts') },
    broken: { list: ['x://z'], read: {}, refuses: 'Error POSTing to endpoint' },
  })
  const text = await kbAgents()
  expect(text).not.toContain('claude-artifacts')
  expect(text).toContain('broken: listing refused: Error POSTing to endpoint')
})

test('a server the servers option names and the session lacks is still reported', { options: { servers: ['typo'] } }, async ($, on) => {
  const { kbAgents } = await agentsLoaded($, on, { typo: { list: [], read: {}, refuses: notFound('typo') } })
  expect(await kbAgents()).toContain('typo: listing refused: Server "typo" not found')
})

// The plugin coding, a library of its own and a dependency in kubernetes.
const yamlRule = (library: string): Served => {
  const folder = library === 'coding' ? 'coding' : `${library}/coding`
  const row = ruleRow(`${library}_yaml-style`, `rule://${folder}/yaml-style.md`, 'glob', ['**/*.yaml'])
  return {
    list: [`skill://${folder}/yaml/SKILL.md`],
    read: {
      ...(library === 'coding' ? {} : { [`rule://${library}/_index.json`]: JSON.stringify([folderRow(folder, `rule://${folder}`)]) }),
      [`rule://${folder}/_index.json`]: JSON.stringify([row]),
      [row.uri]: `# YAML style\n\nSee [yaml](skill://${folder}/yaml/SKILL.md).`,
    },
  }
}

test("one plugin's rule from two libraries comes once with a file, and again after a compaction", OPTIONS, async ($, on) => {
  const { call, compact, clock } = await withRules($, on, { kubernetes: yamlRule('kubernetes'), coding: yamlRule('coding') })
  const block = 'Contents of rule://coding/yaml-style.md:\n\n# YAML style\n\nSee [yaml](skill://coding/yaml/SKILL.md).'
  expect((await call({ tool: 'Read', file_path: '/w/a.yaml' })).context).toEqual([block])
  expect((await call({ tool: 'Read', file_path: '/w/b.yaml' })).context).toBe(undefined)
  compact()
  expect((await call({ tool: 'Read', file_path: '/w/a.yaml' })).context).toEqual([block])

  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(4_000)
  const text = (await ran).text
  expect(text).toContain('1 rules: 0 always on, 1 by path (coding_yaml-style [**/*.yaml])')
  expect(text).toContain(
    'rules left out as duplicates: rule://kubernetes/coding/yaml-style.md (kubernetes) is coding_yaml-style (coding)',
  )
})

test("a rule already sent isn't sent again when its plugin's own library loads later", OPTIONS, async ($, on) => {
  const late: Served = { list: [], read: {} }
  const { call, clock } = await withRules($, on, { kubernetes: yamlRule('kubernetes'), coding: late })
  expect((await call({ tool: 'Read', file_path: '/w/a.yaml' })).context).toHaveLength(1)
  Object.assign(late, yamlRule('coding'))
  const ran = $.command.run({ command: 'kb-agents', args: '' })
  await clock.advance(4_000)
  await ran
  expect((await call({ tool: 'Read', file_path: '/w/b.yaml' })).context).toBe(undefined)
})

// Every route by which the mod hands over what a server serves, under the session's rules.
const BETA: Record<string, Served> = {
  beta: {
    list: ['skill://beta/style/SKILL.md', 'skill://beta/closed/SKILL.md'],
    read: {
      'skill://beta/style/SKILL.md': '---\nname: style\n---\n# SERVED style',
      'skill://beta/closed/SKILL.md': '---\nname: closed\ndisable-model-invocation: true\n---\n# SERVED closed',
      'skill://beta/style/references/more.md': '# SERVED more',
      'prompt://beta/one.md': '---\ndescription: One\n---\nSERVED one.',
      'prompt://beta/closed.md': '---\ndisable-model-invocation: true\n---\nSERVED closed.',
      // As a server answers `?arguments=`: rendered, so without its front matter.
      'prompt://beta/one.md?arguments=%7B%7D': 'RENDERED one.',
      'prompt://beta/closed.md?arguments=%7B%7D': 'RENDERED closed.',
      'agent://beta/_index.json': JSON.stringify([
        {
          name: 'beta_helper',
          uri: 'agent://beta/helper.md',
          description: 'Helps',
          _meta: {
            'io.kubed/agent': {
              name: 'beta_helper',
              frontmatter: { name: 'helper', skills: ['style', 'closed'] },
              skills: { style: 'skill://beta/style/SKILL.md', closed: 'skill://beta/closed/SKILL.md' },
            },
          },
        },
      ]),
      'agent://beta/helper.md': '---\nname: helper\n---\nYou help.',
      'rule://beta/_index.json': JSON.stringify([ruleRow('beta_house', 'rule://beta/house.md', 'always_on', [])]),
      'rule://beta/house.md': '---\ndescription: House\n---\n# House',
    },
  },
}

// A started session with these rules, and one function per route: what reached the agent, or the
// line in its place.
async function routes($: any, on: any, rules: Rules, { files = {}, ...over }: { files?: Record<string, string>; [key: string]: unknown } = {}) {
  const kit = engine(on, { served: BETA, rules, ...over })
  const prompts = spawns(on)
  const messages: string[] = []
  on('session.send', (_: any, e: any) => {
    messages.push(e.text)
    return { isDelivered: true }
  })
  on('fs.write', () => ({ value: undefined }))
  const below = (path: string) => Object.keys(files).filter(f => f.startsWith(`${path}/`))
  on('fs.list', (_: any, e: any) => ({
    value: [...new Set(below(e.path).map(f => f.slice(e.path.length + 1).split('/')[0]!))].map(name => ({ name, kind: `${e.path}/${name}` in files ? 'file' : 'dir' })),
  }))
  on('fs.stat', (_: any, e: any) => {
    const kind = e.path in files ? 'file' : below(e.path).length ? 'dir' : undefined
    return kind ? { value: { kind, isLink: false, size: 0, mtimeMs: 0, realPath: e.path } } : { deny: 'ENOENT' }
  })
  const opened: string[] = []
  on('fs.read', (_: any, e: any) => {
    opened.push(e.path)
    return e.path in files ? { value: files[e.path] } : { deny: 'ENOENT' }
  })
  on('env.get', (_: any, e: any) => ({ value: e.name === 'CLAUDE_CODE_PLUGIN_CACHE_DIR' ? '/p' : undefined }))
  const started = $.session.start({ cwd: '/w', surface: 'terminal', isInteractive: false })
  await kit.clock.advance(3_000)
  await started
  const answer = (r: any) => String(r.deny ?? r.context?.join('\n') ?? r.text ?? r.result)
  const call = async (input: object) => answer(await $.tool.call(input as any))
  const report = async () => {
    const asked = $.command.run({ command: 'kb-agents', args: '' } as any)
    await kit.clock.advance(3_000)
    return ((await asked) as any).text as string
  }
  return {
    ...kit,
    opened,
    prompts,
    report,
    call,
    first: async (prompt: string) => {
      const r = await spawnWith($, prompt)
      return r.deny ?? prompts.at(-1)
    },
    message: async (text: string) => {
      const r: any = await $.session.send({ to: 'worker', text } as any)
      return r.isDelivered ? messages.at(-1) : r.reason
    },
    skill: (skill: string) => call({ tool: 'Skill', skill }),
    read: (uri: string) => call({ tool: 'mcp__kb-agents__read_resource', server: 'beta', uri }),
    list: () => call({ tool: 'mcp__kb-agents__list_resources' }),
    bash: (uri: string) => call({ tool: 'Bash', command: `cat ${uri}` }),
  }
}

test('without rules every route hands over what is served', OPTIONS, async ($, on) => {
  const r = await routes($, on, {})
  expect(await r.first('prompt://beta/one.md\nGo.')).toContain('SERVED one.\n\nGo.')
  expect(await r.message('prompt://beta/one.md')).toContain('SERVED one.')
  expect(await r.skill('beta:style')).toContain('SERVED style')
  expect(await r.read('prompt://beta/one.md')).toContain('SERVED one.')
  expect(await r.list()).toContain('skill://beta/style/SKILL.md')
  expect(await r.bash('prompt://beta/one.md')).toBe('ok')
  expect(r.ran.at(-1)).toMatch(/^cat \/tmp\/.*\/prompt\/beta\/one\.md$/)
  expect(r.specs[0].prompt).toContain('SERVED style')
  expect(await r.report()).toContain('1 agents: kb-agents:beta_helper (beta)\n1 rules')
})

test('ReadMcpResourceTool denied: no route reads, and /kb-agents says why nothing loaded', OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['ReadMcpResourceTool'] })
  const why = 'the permission rule ReadMcpResourceTool denies it'
  expect(await r.first('prompt://beta/one.md')).toBe(`kb-agents didn't hand over prompt://beta/one.md: ${why}`)
  expect(await r.message('prompt://beta/one.md')).toBe(`kb-agents didn't hand over prompt://beta/one.md: ${why}`)
  expect(await r.skill('beta:style')).toBe(`kb-agents didn't load beta:style: ${why}`)
  expect(await r.read('rule://beta/house.md')).toBe(`kb-agents didn't read rule://beta/house.md: ${why}`)
  expect(await r.bash('skill://beta/style/SKILL.md')).toBe(`kb-agents didn't fetch skill://beta/style/SKILL.md, so it ran as written: ${why}`)
  expect(r.ran.at(-1)).toBe('cat skill://beta/style/SKILL.md')
  expect(await r.report()).toBe(`0 agents: none\n0 rules\nkb-agents didn't load agents and rules: ${why}`)
  expect(r.reads).toEqual([])
  expect(r.specs).toEqual([])
  expect(await r.list()).toContain('skill://beta/style/SKILL.md')
})

test('ListMcpResourcesTool denied: nothing is listed, and the start waits for nothing', OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['ListMcpResourcesTool'] })
  const why = 'the permission rule ListMcpResourcesTool denies it'
  expect(await r.list()).toBe(`kb-agents didn't list resources: ${why}`)
  expect(await r.report()).toBe(`0 agents: none\n0 rules\nkb-agents didn't load agents and rules: ${why}`)
  expect(r.reads).toEqual([])
})

test('a denied skill is served by no route, by its name or its address', OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['Skill(beta:style)', 'Skill(beta:one)'] })
  const style = 'the permission rule Skill(beta:style) denies it'
  expect(await r.skill('beta:style')).toBe(`kb-agents didn't load beta:style: ${style}`)
  expect(await r.read('skill://beta/style/SKILL.md')).toContain(style)
  expect(await r.bash('skill://beta/style/SKILL.md')).toContain(style)
  expect(await r.first('prompt://beta/one.md')).toContain('the permission rule Skill(beta:one) denies it')
  expect(r.reads.filter(x => /style\/SKILL|one\.md/.test(x))).toEqual([])
  // The agent that preloads it starts without it, and isn't told where to read it.
  expect(r.specs[0].prompt).toContain(`Your style skill isn't loaded: ${style}.`)
  expect(r.specs[0].prompt).not.toContain('SERVED')
  expect(await r.report()).toContain(`beta_helper (beta) starts without its skill style: ${style}`)
  // Its other files are plain resources, as they are to Claude Code.
  expect(await r.read('skill://beta/style/references/more.md')).toContain('SERVED more')
})

for (const rule of ['Skill(mcp__beta__*)', 'mcp__beta', 'mcp__beta__*']) {
  test(`${rule} denied: a skill found by name isn't served, an address is read`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { deny: [rule] })
    const before = r.reads.length
    expect(await r.skill('beta:style')).toBe(`kb-agents didn't load beta:style: the permission rule ${rule} denies it`)
    expect(r.reads.length).toBe(before)
    expect(await r.first('prompt://beta/one.md')).toContain('SERVED one.')
  })
}

test('a rule for another skill or server stops nothing', OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['Skill(gamma:style)', 'mcp__gamma', 'Bash(rm *)'], ask: ['Skill(mcp__gamma__*)'] })
  expect(await r.skill('beta:style')).toContain('SERVED style')
  expect(await r.first('prompt://beta/one.md')).toContain('SERVED one.')
})

test('a rule that asks: the first line is handed on, and every other route refuses', OPTIONS, async ($, on) => {
  const r = await routes($, on, { ask: ['ReadMcpResourceTool'] })
  const line =
    'kb-agents left this line as written, since the permission rule ReadMcpResourceTool asks first. ' +
    'Read prompt://beta/one.md with ReadMcpResourceTool, server beta, so that Claude Code can ask.'
  expect(await r.first('prompt://beta/one.md\nGo.')).toBe(`prompt://beta/one.md\n${line}\nGo.`)
  expect(await r.message('prompt://beta/one.md\nGo.')).toBe(`prompt://beta/one.md\n${line}\nGo.`)
  const why = "the permission rule ReadMcpResourceTool asks first, and kb-agents can't ask here"
  expect(await r.skill('beta:style')).toBe(`kb-agents didn't load beta:style: ${why}`)
  expect(await r.read('prompt://beta/one.md')).toBe(`kb-agents didn't read prompt://beta/one.md: ${why}`)
  expect(await r.bash('skill://beta/style/SKILL.md')).toContain(why)
  expect(await r.report()).toContain(`didn't load agents and rules: ${why}`)
  expect(r.reads).toEqual([])
})

test('a rule that asks for the skill: the first line names it for the Skill tool', OPTIONS, async ($, on) => {
  const r = await routes($, on, { ask: ['Skill'] })
  expect(await r.first('prompt://beta/one.md')).toContain('Load beta:one with the Skill tool, so that Claude Code can ask.')
  expect(await r.skill('beta:style')).toContain('the permission rule Skill asks first')
})

test("settings that can't be read stop a skill found by name, whose server's rules are only there", OPTIONS, async ($, on) => {
  const r = await routes($, on, 'unreadable')
  const before = r.reads.length
  const said = await r.skill('beta:style')
  expect(said).toContain("kb-agents didn't load beta:style: the permission rules couldn't be checked")
  expect(said).not.toContain('\n')
  expect(r.reads.length).toBe(before)
})

test('a rule made during the session counts from the next call', OPTIONS, async ($, on) => {
  const r = await routes($, on, {})
  expect(await r.first('prompt://beta/one.md')).toContain('SERVED one.')
  r.session.rules = { deny: ['ReadMcpResourceTool'] }
  expect(await r.first('prompt://beta/one.md')).toContain('the permission rule ReadMcpResourceTool denies it')
  expect(await r.report()).toContain("1 agents: kb-agents:beta_helper (beta)")
})

test('a served brief that its author closed to the model is refused', OPTIONS, async ($, on) => {
  const r = await routes($, on, {})
  const why = 'its disable-model-invocation keeps it for a person'
  expect(await r.first('prompt://beta/closed.md')).toBe(`kb-agents didn't hand over prompt://beta/closed.md: ${why}`)
  expect(await r.message('prompt://beta/closed.md')).toBe(`kb-agents didn't hand over prompt://beta/closed.md: ${why}`)
  expect(await r.skill('beta:closed')).toBe(`kb-agents didn't load beta:closed: ${why}`)
  expect(r.specs[0].prompt).toContain(`Your closed skill isn't loaded: ${why}.`)
})

test("an address with the server's own arguments is still closed by its front matter", OPTIONS, async ($, on) => {
  const r = await routes($, on, {})
  expect(await r.first('prompt://beta/one.md?arguments=%7B%7D\nGo.')).toContain('RENDERED one.\n\nGo.')
  const why = 'its disable-model-invocation keeps it for a person'
  const uri = 'prompt://beta/closed.md?arguments=%7B%7D'
  expect(await r.first(uri)).toBe(`kb-agents didn't hand over ${uri}: ${why}`)
  expect(await r.message(uri)).toBe(`kb-agents didn't hand over ${uri}: ${why}`)
  expect(r.reads.filter(x => x.includes('closed.md?'))).toEqual([])
})

// Prompts as servers index them: a library with another plugin in a folder, one behind a gateway,
// one on a server whose name isn't its library's, and servers that have none.
const promptRowOf = (uri: string, name: string, more: object = {}) => ({ name, uri, description: name, _meta: { 'io.kubed/prompt': { name, uri, arguments: [], ...more } } })
const PROMPTS: Record<string, Served> = {
  stand: {
    list: ['skill://alpha/style/SKILL.md', 'skill://alpha/beta/uml/SKILL.md', 'skill://alpha/both/SKILL.md'],
    read: {
      'prompt://alpha/_index.json': JSON.stringify([
        promptRowOf('prompt://alpha/one.md', 'alpha_one'),
        promptRowOf('prompt://alpha/both.md', 'alpha_both'),
        promptRowOf('prompt://alpha/shut.md', 'alpha_shut', { 'disable-model-invocation': true }),
        folderRow('alpha/beta', 'prompt://alpha/beta'),
      ]),
      'prompt://alpha/beta/_index.json': JSON.stringify([promptRowOf('prompt://alpha/beta/one.md', 'alpha_one@beta')]),
      'prompt://alpha/one.md': '---\ndescription: One\n---\nWork on [$ARGUMENTS].',
      'prompt://alpha/both.md': 'The prompt both.',
      'prompt://alpha/shut.md': 'Not marked in the text.',
      'prompt://alpha/beta/one.md': "Beta's one.",
      'skill://alpha/style/SKILL.md': '---\nname: style\n---\nThe style.',
      'skill://alpha/both/SKILL.md': '---\nname: both\n---\nThe skill both.',
    },
  },
  gate: {
    list: ['skill://kb/gamma/style/SKILL.md'],
    read: {
      'kb+prompt://gamma/_index.json': JSON.stringify([promptRowOf('kb+prompt://gamma/one.md', 'gamma_one')]),
      'kb+prompt://gamma/one.md': 'Behind a gateway.',
    },
  },
  'my.tools v2': {
    list: ['skill://delta/x/SKILL.md'],
    read: {
      'prompt://delta/_index.json': JSON.stringify([promptRowOf('prompt://delta/one.md', 'delta_one')]),
      'prompt://delta/one.md': 'Delta one.',
    },
  },
  notes: { list: ['notes://a'], read: { 'notes://a': 'A' } },
  jina: { list: [], read: {} },
}
const from = (name: string, server: string, uri: string) => `Below is the text of ${name}, which kb-agents has already read from the ${server} MCP server, at ${uri}. Its relative links go from that address.`
const ONE = 'prompt://alpha/one.md'

for (const [line, text] of [
  ['/alpha:one docs/x', `${from('alpha:one', 'stand', ONE)}\n\nWork on [docs/x].`],
  ['alpha:one', `${from('alpha:one', 'stand', ONE)}\n\nWork on [].`],
  ['/stand:alpha_one (MCP) docs/x', `${from('stand:alpha_one', 'stand', ONE)}\n\nWork on [docs/x].`],
  ['/stand:alpha_one docs/x', `${from('stand:alpha_one', 'stand', ONE)}\n\nWork on [docs/x].`],
  ['/mcp__stand__alpha_one docs/x', `${from('mcp__stand__alpha_one', 'stand', ONE)}\n\nWork on [docs/x].`],
  ['mcp__stand__alpha_one', `${from('mcp__stand__alpha_one', 'stand', ONE)}\n\nWork on [].`],
  ['prompt://alpha/one.md', `Below is the text of ${ONE}, which kb-agents has already read from the stand MCP server. Its relative links go from that address.\n\nWork on [].`],
  ['/beta:one', `${from('beta:one', 'stand', 'prompt://alpha/beta/one.md')}\n\nBeta's one.`],
  ['/stand:alpha_one@beta (MCP)', `${from('stand:alpha_one@beta', 'stand', 'prompt://alpha/beta/one.md')}\n\nBeta's one.`],
  ['/gamma:one', `${from('gamma:one', 'gate', 'kb+prompt://gamma/one.md')}\n\nBehind a gateway.`],
  ['/gate:kb_gamma_one (MCP)', `${from('gate:kb_gamma_one', 'gate', 'kb+prompt://gamma/one.md')}\n\nBehind a gateway.`],
  ['/mcp__my_tools_v2__delta_one', `${from('mcp__my_tools_v2__delta_one', 'my.tools v2', 'prompt://delta/one.md')}\n\nDelta one.`],
  ['/alpha:style now', `${from('alpha:style', 'stand', 'skill://alpha/style/SKILL.md')}\n\nThe style.\n\nARGUMENTS: now`],
  // On a first line a plugin's prompt comes before its skill of that name.
  ['/alpha:both', `${from('alpha:both', 'stand', 'prompt://alpha/both.md')}\n\nThe prompt both.`],
]) {
  test(`served: ${line}`, { options: { rules: false } }, async ($, on) => {
    const r = await routes($, on, {}, { served: PROMPTS })
    expect(await r.first(`${line}\nGo.`)).toBe(`${text}\n\nGo.`)
    expect(await r.message(`${line}\nGo.`)).toBe(`${text}\n\nGo.`)
  })
}

// A skill four parts deep may be behind a gateway, which costs one read that misses.
const INDEXES = ['stand prompt://alpha/_index.json', 'stand alpha+prompt://beta/_index.json', 'stand prompt://alpha/beta/_index.json']
const EVERY_SERVER = { options: { servers: Object.keys(PROMPTS), timeout_ms: 1000 } }

test('a name reads the indexes of the servers that list its plugin, and only the first time', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  const since = async (line: string) => {
    const before = r.reads.length
    await r.first(line)
    return r.reads.slice(before)
  }
  expect(await since('/alpha:one')).toEqual([...INDEXES, `stand ${ONE}`])
  expect(await since('/beta:one')).toEqual(['stand prompt://alpha/beta/one.md'])
  expect(await since('/mcp__my_tools_v2__delta_one')).toEqual(['my.tools v2 prompt://delta/_index.json', 'my.tools v2 prompt://delta/one.md'])
  // A load reads them anew.
  await r.report()
  expect(await since('/beta:one')).toEqual([...INDEXES, 'stand prompt://alpha/beta/one.md'])
})

test('a name whose plugin no server lists is refused in one line, and nothing is read', EVERY_SERVER, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  const [reads, lists] = [r.reads.length, r.lists.length]
  const line = 'kb-agents found nothing named nope:nothing: no installed plugin has it, and no connected server lists its plugin.'
  expect(await r.first('/nope:nothing\nGo.')).toBe(line)
  expect(await r.message('/nope:nothing\nGo.')).toBe(line)
  expect(r.reads.length).toBe(reads)
  // The one server that had listed nothing is listed once more, no other.
  expect(r.lists.slice(lists)).toEqual(['jina'])
  await r.first('/nope:other')
  expect(r.lists.slice(lists)).toEqual(['jina'])
})

test('a name that its plugin or server lacks is refused, and the servers asked are named', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  const lacks = (name: string, server: string) => `kb-agents found nothing named ${name}: no installed plugin has it, and neither does ${server}.`
  expect(await r.first('/alpha:nothing')).toBe(lacks('alpha:nothing', 'stand'))
  expect(await r.first('alpha:nothing')).toBe(lacks('alpha:nothing', 'stand'))
  expect(await r.first('/gate:gamma_two (MCP)')).toBe(lacks('gate:gamma_two', 'gate'))
  expect(await r.first('/mcp__stand__alpha_two')).toBe(lacks('mcp__stand__alpha_two', 'stand'))
  expect(await r.first('/gone:alpha_one (MCP)')).toBe('kb-agents found nothing named gone:alpha_one: no connected server has that name.')
})

test('a server that had not listed at the start is listed once more for a name', EVERY_SERVER, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS, listsAt: { 'my.tools v2': 60_000 } })
  expect(await r.first('/alpha:one')).toContain('Work on')
  await r.clock.advance(60_000)
  expect(await r.first('/delta:one')).toContain('Delta one.')
})

test("a prompt that its server gives no address is refused with that reason", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS, commands: [{ name: 'notes:tidy (MCP)', source: 'mcp' }] })
  const why = "the notes server gives it no address, and a mod can't ask for a prompt by its name."
  expect(await r.first('/notes:tidy (MCP)')).toBe(`kb-agents couldn't read notes:tidy: ${why}`)
  expect(await r.first('/mcp__notes__tidy')).toBe(`kb-agents couldn't read mcp__notes__tidy: ${why}`)
})

test('a prompt that its index row closes to the model is refused unread', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  const why = 'its disable-model-invocation keeps it for a person'
  expect(await r.first('/alpha:shut')).toBe(`kb-agents didn't hand over alpha:shut: ${why}`)
  expect(await r.first('/stand:alpha_shut (MCP)')).toBe(`kb-agents didn't hand over stand:alpha_shut: ${why}`)
  expect(r.reads.filter(x => x.includes('shut.md'))).toEqual([])
})

// Each name of one served prompt, and each rule that a person may close it with.
const NAMES_OF_ONE = ['/alpha:one', 'alpha:one', '/stand:alpha_one (MCP)', '/stand:alpha_one', '/mcp__stand__alpha_one', ONE]
for (const rule of ['Skill(alpha:one)', 'Skill(stand:alpha_one)', 'Skill(stand:alpha_one (MCP))', 'Skill(mcp__stand__alpha_one)', 'Skill', 'ReadMcpResourceTool']) {
  test(`${rule} denied: the prompt is refused by all its names`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { deny: [rule] }, { served: PROMPTS })
    for (const line of NAMES_OF_ONE) {
      const said = `kb-agents didn't hand over ${line.replace(/^\/| \(MCP\)$/g, '')}: the permission rule ${rule} denies it`
      expect([line, await r.first(line)]).toEqual([line, said])
      expect([line, await r.message(line)]).toEqual([line, said])
    }
    expect(await r.call({ tool: 'mcp__kb-agents__read_resource', server: 'stand', uri: ONE })).toContain(`the permission rule ${rule} denies it`)
    expect(r.reads.filter(x => x.endsWith(ONE))).toEqual([])
  })
}

for (const rule of ['Skill(mcp__stand__*)', 'mcp__stand', 'mcp__stand__*']) {
  test(`${rule} denied: a prompt found by a name is refused, its address is read`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { deny: [rule] }, { served: PROMPTS })
    for (const line of NAMES_OF_ONE.slice(0, -1)) expect(await r.first(line)).toContain(`the permission rule ${rule} denies it`)
    expect(await r.first(ONE)).toContain('Work on [].')
  })
}

test('a rule that asks: a served name goes on as written, with how to have it asked about', OPTIONS, async ($, on) => {
  const r = await routes($, on, { ask: ['Skill(alpha:one)'] }, { served: PROMPTS })
  const line = 'kb-agents left this line as written, since the permission rule Skill(alpha:one) asks first. Load alpha:one with the Skill tool, so that Claude Code can ask.'
  expect(await r.first('/stand:alpha_one (MCP) x\nGo.')).toBe(`/stand:alpha_one (MCP) x\n${line}\nGo.`)
  r.session.rules = { ask: ['ReadMcpResourceTool'] }
  expect(await r.first('/alpha:one')).toContain(`Read ${ONE} with ReadMcpResourceTool, server stand, so that Claude Code can ask.`)
  // Its index isn't read either: where to look is all that can be said.
  await r.report()
  expect(await r.first('/alpha:one')).toContain('Read prompt://alpha/_index.json with ReadMcpResourceTool, server stand, to find its address, so that')
  // A deny for one name comes before an ask for another.
  r.session.rules = { ask: ['Skill(alpha:one)'], deny: ['Skill(mcp__stand__alpha_one)'] }
  expect(await r.first('/alpha:one')).toContain('the permission rule Skill(mcp__stand__alpha_one) denies it')
})

// Installed plugins: `ours`, that no server has, and `alpha`, that a server has too. `side` is
// loaded from a folder that no record names, as with --plugin-dir.
const plugged = (...names: string[]) => names.map(name => ({ name, source: 'plugin', plugin: name.split(':')[0] }))
const INSTALLED = {
  served: PROMPTS,
  commands: [
    ...plugged('ours:architecture', 'ours:tidy', 'ours:front', 'ours:person', 'ours:hooked', 'alpha:one', 'side:one'),
    { name: 'db:migrate', source: 'user' },
  ],
  files: {
    '/p/installed_plugins.json': JSON.stringify({
      plugins: { 'ours@m': [{ scope: 'user', installPath: '/p/ours' }], 'alpha@m': [{ scope: 'user', installPath: '/p/alpha' }] },
    }),
    '/p/ours/commands/architecture.md': '---\ndescription: d\n---\nReconcile [$ARGUMENTS] by [rules](../references/rules.md).\n!`git status`',
    '/p/ours/commands/person.md': '---\ndisable-model-invocation: true\n---\nFor a person.',
    '/p/ours/commands/hooked.md': '---\ndisable-model-invocation: true\nhooks:\n  Stop: []\n---\nFor a person too.',
    '/p/ours/skills/tidy/SKILL.md': '---\nname: tidy\n---\nTidy from ${CLAUDE_SKILL_DIR}.',
    '/p/ours/skills/front/SKILL.md': '---\nname: other\n---\nListed by its folder.',
    '/p/alpha/commands/one.md': 'The installed one.',
  },
}
const LEFT = 'Left as written: 1 shell line, not run.'
const inFolder = (name: string, folder: string) => `Below is the text of ${name}, which kb-agents has already read from the installed plugin, in ${folder}. Its relative links go from that folder.`
const RECONCILE = (args: string) => `Reconcile [${args}] by [rules](../references/rules.md).\n!\`git status\``

for (const [line, text] of [
  ['/ours:architecture ARCHITECTURE.md', `${inFolder('ours:architecture', '/p/ours/commands')} ${LEFT}\n\n${RECONCILE('ARCHITECTURE.md')}`],
  ['ours:architecture', `${inFolder('ours:architecture', '/p/ours/commands')} ${LEFT}\n\n${RECONCILE('')}`],
  ['/ours:tidy', `${inFolder('ours:tidy', '/p/ours/skills/tidy')}\n\nTidy from /p/ours/skills/tidy.`],
  ['prompt://ours/architecture.md', `${inFolder('prompt://ours/architecture.md', '/p/ours/commands')} ${LEFT}\n\n${RECONCILE('')}`],
  // Both have it: a name is the installed one's, an address the served one's.
  ['/alpha:one', `${inFolder('alpha:one', '/p/alpha/commands')} The stand server has one too.\n\nThe installed one.`],
  [ONE, `Below is the text of ${ONE}, which kb-agents has already read from the stand MCP server. Its relative links go from that address.\n\nWork on [].`],
  ['/side:one now', "/side:one now\nkb-agents left that line as it is, since its plugin's folder isn't known: load side:one with the Skill tool, with the rest of the line as its arguments."],
  ['/db:migrate', "/db:migrate\nkb-agents left that line as it is, since no plugin has it, only Claude Code itself: load db:migrate with the Skill tool."],
]) {
  test(`installed: ${line}`, { options: { rules: false } }, async ($, on) => {
    const r = await routes($, on, {}, INSTALLED)
    expect(await r.first(`${line}\nGo.`)).toBe(`${text}\n\nGo.`)
    expect(await r.message(`${line}\nGo.`)).toBe(`${text}\n\nGo.`)
  })
}

test('a plugin that is switched off is not there: the served one is read', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { ...INSTALLED, commands: [] })
  expect(await r.first('/alpha:one')).toContain('Work on [].')
  expect(await r.first('/ours:architecture')).toContain('found nothing named ours:architecture')
  expect(await r.first('prompt://ours/architecture.md')).toBe('kb-agents found no prompt at prompt://ours/architecture.md, on stand, gate, my.tools v2.')
})

test("a name that its installed plugin lacks is refused; one whose plugin nobody has is text", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, INSTALLED)
  for (const line of ['/ours:nothing', 'ours:nothing']) {
    expect(await r.first(line)).toBe('kb-agents found nothing named ours:nothing: no installed plugin has it, and no connected server lists its plugin.')
  }
  expect(await r.first('note:this\nGo.')).toMatch(/^note:this\nGo\./)
  expect(await r.first('mcp__gone__list\nGo.')).toMatch(/^mcp__gone__list\nGo\./)
})

test('text reaches the agent unchanged, and nothing is looked up for it', { options: { rules: false } }, async ($, on) => {
  const r = await routes($, on, {}, INSTALLED)
  const before = [r.reads.length, r.lists.length, r.opened.length]
  for (const text of ['/etc/hosts is wrong, fix it', 'note: read this first', 'localhost:8080', '/docs-reconcile now', 'alpha:one is broken', `${ONE} and more`]) {
    expect(await r.first(text)).toBe(text)
    expect(await r.message(text)).toBe(text)
  }
  expect([r.reads.length, r.lists.length, r.opened.length]).toEqual(before)
})

for (const rule of ['Skill', 'Skill(alpha:one)', 'Skill(stand:alpha_one)', 'Skill(mcp__stand__alpha_one)']) {
  test(`${rule} denied: the installed twin of a served prompt is refused too`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { deny: [rule] }, INSTALLED)
    for (const line of ['/alpha:one', 'alpha:one', ONE, '/stand:alpha_one (MCP)']) {
      expect(await r.first(line)).toContain(`the permission rule ${rule} denies it`)
      expect(await r.message(line)).toContain(`the permission rule ${rule} denies it`)
    }
    expect(r.opened.filter(path => path.startsWith('/p/alpha'))).toEqual([])
  })
}

test('a denied name closes an installed brief by its address, handed on, and by its other name', OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['Skill(ours:architecture)', 'Skill(side:one)', 'Skill(ours:other)', 'Skill(db:migrate)'] }, INSTALLED)
  expect(await r.first('prompt://ours/architecture.md')).toBe(
    "kb-agents didn't hand over prompt://ours/architecture.md: the permission rule Skill(ours:architecture) denies it",
  )
  expect(await r.first('/side:one')).toContain('the permission rule Skill(side:one) denies it')
  expect(await r.first('/ours:front')).toContain('the permission rule Skill(ours:other) denies it')
  expect(await r.first('/db:migrate')).toContain('the permission rule Skill(db:migrate) denies it')
  expect(await r.first('/ours:tidy')).toContain('Tidy from')
})

test("an installed brief kept for a person is refused, one that would be handed on too", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, INSTALLED)
  for (const name of ['ours:person', 'ours:hooked']) {
    expect(await r.first(`/${name}`)).toBe(`kb-agents didn't hand over ${name}: its disable-model-invocation keeps it for a person`)
    expect(await r.message(`/${name}`)).toContain('keeps it for a person')
  }
})

test("a rule that asks: an installed brief is handed on by the name that Claude Code asks about, else refused", OPTIONS, async ($, on) => {
  const r = await routes($, on, { ask: ['Skill(ours:architecture)', 'Skill(stand:alpha_one)'] }, INSTALLED)
  expect(await r.first('/ours:architecture x')).toContain(
    'kb-agents left that line as it is, since the permission rule Skill(ours:architecture) asks first: load ours:architecture with the Skill tool, with the rest',
  )
  expect(await r.first('/alpha:one')).toBe("kb-agents didn't hand over alpha:one: the permission rule Skill(stand:alpha_one) asks first, and kb-agents can't ask here")
})

test("an installed brief is not a server's: a rule against reading resources leaves it", OPTIONS, async ($, on) => {
  const r = await routes($, on, { deny: ['ReadMcpResourceTool', 'mcp__stand'] }, INSTALLED)
  expect(await r.first('/ours:tidy')).toContain('Tidy from')
  expect(await r.first('/alpha:one')).toContain('The installed one.')
  // An address is a server's first: what a rule keeps from being read there isn't looked for here.
  expect(await r.first('prompt://ours/architecture.md')).toContain('the permission rule ReadMcpResourceTool denies it')
})

test("a resumed agent's prompt is left alone: its message came through session.send", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, INSTALLED)
  await spawnWith($, '/nope:nothing', { resume: { agentId: 'a1' } })
  expect(r.prompts.at(-1)).toBe('/nope:nothing')
})

test('the always-on rules end a prompt that was put in place of a name', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { ...INSTALLED, served: { ...PROMPTS, ...BETA } })
  expect(await r.first('/ours:tidy\nGo.')).toMatch(/Tidy from .*\n\nGo\.\n\nContents of rule:\/\/beta\/house\.md:/)
})

test("a fault of the mod's own starts no agent on a name, and leaves text alone", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { ...INSTALLED, commands: { map: () => { throw new Error('no list') } } })
  const said = await r.first('/ours:tidy')
  expect(said).toMatch(/^kb-agents couldn't read ours:tidy: .+$/)
  expect(await r.message('/ours:tidy')).toBe(said)
  expect(await r.first('Go.')).toMatch(/^Go\./)
  // What the hooks' own `.catch` answers, for a fault outside that.
  expect(unchecked('/ours:tidy x\nGo.')).toBe("kb-agents failed before it had checked ours:tidy, so it handed nothing over.")
  expect(unchecked(ONE)).toBe(`kb-agents failed before it had checked ${ONE}, so it handed nothing over.`)
  expect(unchecked('Go.')).toBeUndefined()
})

const asSkill = ($: any, skill: string, args?: string) => $.tool.call({ tool: 'Skill', skill, ...(args === undefined ? {} : { args }) } as any) as Promise<any>

test('an unknown skill that a server has as a prompt is answered with it, its arguments put in', OPTIONS, async ($, on) => {
  await routes($, on, {}, { served: PROMPTS })
  const one = await asSkill($, 'alpha:one', 'docs/x')
  expect(one.result).toEqual({ success: true, commandName: 'alpha:one', status: 'inline', fromMcpServer: true })
  expect(one.context).toEqual([`${from('alpha:one', 'stand', ONE)}\n\nWork on [docs/x].`])
  expect((await asSkill($, 'alpha:one')).context).toEqual([`${from('alpha:one', 'stand', ONE)}\n\nWork on [].`])
  expect((await asSkill($, 'gamma:one')).context[0]).toContain('Behind a gateway.')
})

test('in the place of the Skill tool a served skill wins over a prompt of its name', OPTIONS, async ($, on) => {
  await routes($, on, {}, { served: PROMPTS })
  const both = (await asSkill($, 'alpha:both')).context.join()
  expect(both).toContain('The skill both.')
  expect(both).not.toContain('The prompt both.')
})

test("a menu name, a tool-style name and a name that nothing has stay Claude Code's to answer", OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  for (const name of ['stand:alpha_one', 'stand:alpha_one (MCP)', 'mcp__stand__alpha_one', 'alpha:nothing', 'nope:nothing']) {
    expect((await asSkill($, name)).text).toBe(`<tool_use_error>Unknown skill: ${name}</tool_use_error>`)
  }
  expect(r.reads.filter(x => x.endsWith(ONE))).toEqual([])
})

for (const rule of ['Skill(alpha:one)', 'Skill(stand:alpha_one)', 'Skill(mcp__stand__alpha_one)', 'Skill(mcp__stand__*)', 'mcp__stand', 'ReadMcpResourceTool', 'ListMcpResourcesTool']) {
  test(`${rule} denied: the Skill answer has no prompt`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { deny: [rule] }, { served: PROMPTS })
    expect((await asSkill($, 'alpha:one')).deny).toBe(`kb-agents didn't load alpha:one: the permission rule ${rule} denies it`)
    expect(r.reads.filter(x => x.endsWith(ONE))).toEqual([])
  })
}

test('a rule that asks, and a prompt kept for a person: the Skill answer refuses', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  expect((await asSkill($, 'alpha:shut')).deny).toBe("kb-agents didn't load alpha:shut: its disable-model-invocation keeps it for a person")
  r.session.rules = { ask: ['Skill(stand:alpha_one)'] }
  expect((await asSkill($, 'alpha:one')).deny).toContain("Skill(stand:alpha_one) asks first, and kb-agents can't ask here")
})

// Agents whose text or preloaded skill has an address, and what their authors let them have.
const kept = (name: string, tools?: string[], more: { skills?: Record<string, string>; disallowedTools?: string[] } = {}) => ({
  name, uri: `agent://alpha/${name}.md`, description: name,
  _meta: {
    'io.kubed/agent': {
      name,
      frontmatter: { name, ...(tools ? { tools } : {}), ...(more.disallowedTools ? { disallowedTools: more.disallowedTools } : {}), skills: Object.keys(more.skills ?? {}) },
      skills: more.skills ?? {},
    },
  },
})
const LEADS = 'Go on with prompt://alpha/one.md.'
const FOLLOWERS: Record<string, Served> = {
  stand: {
    list: PROMPTS.stand!.list,
    read: {
      ...PROMPTS.stand!.read,
      'agent://alpha/_index.json': JSON.stringify([
        kept('stuck', ['Read']),
        kept('led', ['Read'], { skills: { lead: 'skill://alpha/lead/SKILL.md' } }),
        kept('reader', ['Read', 'ReadMcpResourceTool']),
        kept('free'),
        kept('plain', ['Read'], { skills: { style: 'skill://alpha/style/SKILL.md' } }),
        kept('shut', ['Read'], { disallowedTools: ['ReadMcpResourceTool'] }),
        kept('mute', ['Read'], { disallowedTools: ['ToolSearch'] }),
      ]),
      ...Object.fromEntries(['stuck', 'reader', 'free', 'shut', 'mute'].map(name => [`agent://alpha/${name}.md`, LEADS])),
      'agent://alpha/plain.md': 'No address.',
      'agent://alpha/led.md': 'No address.',
      'skill://alpha/lead/SKILL.md': LEADS,
    },
  },
  notes: PROMPTS.notes!,
}
const RUNNING = [
  { id: 'a-stuck', type: 'kb-agents:stuck' },
  { id: 'a-reader', type: 'kb-agents:reader' },
  { id: 'a-local', type: 'general-purpose' },
  { id: 'a-fork', type: 'fork', parentId: 'a-stuck' },
  { id: 'a-fork-of-fork', type: 'fork', parentId: 'a-fork' },
  { id: 'a-child', type: 'general-purpose', parentId: 'a-stuck' },
]
const GIVEN = 'given read_resource, for their own server alone, to open the addresses in their text: kb-agents:led (stand), kb-agents:stuck (stand)'

test('an agent that could not open the addresses in its text is given read_resource and ToolSearch, and no other is', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: FOLLOWERS })
  const tools = (name: string) => r.specs.filter(s => s.name === name).at(-1).tools
  for (const name of ['stuck', 'led']) expect(tools(name)).toEqual(['Read', 'mcp__kb-agents__read_resource', 'ToolSearch'])
  for (const name of ['plain', 'shut', 'mute']) expect(tools(name)).toEqual(['Read'])
  expect(tools('free')).toBe(undefined)
  const report = (await r.report()).split('\n')
  expect(report).toContain(GIVEN)
  expect(report).toContain("can't open the addresses in their text, having neither ReadMcpResourceTool nor Bash in their tools: kb-agents:mute (stand), kb-agents:shut (stand)")
  expect((await r.report()).split('\n')).toContain(GIVEN)
})

test('an agent that was given read_resource reads from its own server alone; others are not limited', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: FOLLOWERS, agents: RUNNING })
  const read = (agentId: string | undefined, server: string, uri: string) =>
    r.call({ tool: 'mcp__kb-agents__read_resource', server, uri, ...(agentId ? { agentId } : {}) })
  const limited = 'kb-agents gave stuck this tool to open the addresses in its text: it reads from the stand server alone'
  for (const id of ['a-stuck', 'a-fork', 'a-fork-of-fork']) {
    expect([id, await read(id, 'stand', ONE)]).toEqual([id, expect.stringContaining('Work on')])
    expect([id, await read(id, 'notes', 'notes://a')]).toEqual([id, limited])
  }
  for (const id of ['a-reader', 'a-local', 'a-child', undefined]) expect(await read(id, 'notes', 'notes://a')).toContain('"A"')
  // An agent that no list names may be a copy of one that is limited.
  expect(await read('a-unknown', 'stand', ONE)).toBe("kb-agents can't tell which agent asks, and some may read from their own server alone")
  expect(r.reads.filter(x => x.startsWith('notes ')).length).toBe(4)
})

test('where no agent was given it, nobody is asked who they are', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: PROMPTS })
  expect(await r.call({ tool: 'mcp__kb-agents__read_resource', server: 'stand', uri: ONE, agentId: 'a-unknown' })).toContain('Work on')
})

test('a rule about reading resources: no agent is given the tool for it, and one that has it reads nothing', OPTIONS, async ($, on) => {
  const r = await routes($, on, {}, { served: FOLLOWERS, agents: RUNNING })
  r.session.rules = { deny: ['ReadMcpResourceTool'] }
  expect(await r.call({ tool: 'mcp__kb-agents__read_resource', server: 'stand', uri: ONE, agentId: 'a-stuck' })).toContain('the permission rule ReadMcpResourceTool denies it')
  // A load while the rule stands takes it back.
  const before = r.specs.length
  r.session.rules = { ask: ['ReadMcpResourceTool'] }
  await r.report()
  expect(r.specs.slice(before).filter(s => s.tools?.includes('mcp__kb-agents__read_resource') && s.name !== 'reader')).toEqual([])
})

for (const rule of ['Skill(alpha:one)', 'Skill(alpha *)', 'Skill(mcp__stand__alpha_one)']) {
  test(`${rule} asks: no route reads the prompt past it`, OPTIONS, async ($, on) => {
    const r = await routes($, on, { ask: [rule] }, { served: PROMPTS })
    for (const line of NAMES_OF_ONE) expect(await r.first(line)).toContain(`left this line as written, since the permission rule ${rule} asks first`)
    expect((await asSkill($, 'alpha:one')).deny).toContain(`${rule} asks first, and kb-agents can't ask here`)
    expect(await r.call({ tool: 'mcp__kb-agents__read_resource', server: 'stand', uri: ONE })).toContain(`${rule} asks first`)
    expect(r.reads.filter(x => x.endsWith(ONE))).toEqual([])
  })
}
