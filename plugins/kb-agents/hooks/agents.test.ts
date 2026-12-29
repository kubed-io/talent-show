import { expect, test } from 'claude-code/testing'
import {
  agentName,
  body,
  cannotFollow,
  indexRows,
  indexUris,
  inScope,
  listedRows,
  many,
  namespaceOf,
  offeredAgents,
  persistedPath,
  readOptions,
  mcpPrefix,
  LIST_RESOURCES,
  mayGive,
  READ_RESOURCE,
  servesNamespace,
  sessionTool,
  toSpec,
  typeNames,
  withOwnSkills,
  wrapped,
} from './agents.ts'

const o = readOptions({})

// The drawio row kb serves through agentgateway, as read live on 2026-12-08.
const ROW = {
  name: 'drawio_diagrammer',
  uri: 'kb+agent://drawio/diagrammer.md',
  description: 'Draws diagrams',
  _meta: {
    'io.kubed/agent': { name: 'drawio_diagrammer', frontmatter: { name: 'diagrammer', model: 'sonnet' }, skills: {} },
    'io.kubed.mcp-kb/agent': { library: 'drawio', frontmatter: { name: 'diagrammer', model: 'opus' } },
  },
}
const FILE = '---\nname: diagrammer\nmodel: sonnet\n---\n\nYou draw diagrams.\n'

test('a multiple option set through --values-stdin arrives as JSON text', async () => {
  expect(many('["a","b"]')).toEqual(['a', 'b'])
  expect(many(['a', ' ', 'b'])).toEqual(['a', 'b'])
  expect(many('')).toEqual([])
  expect(readOptions({ servers: '["drawio"]', timeout_ms: 'x' })).toMatchObject({ servers: ['drawio'], timeoutMs: 5000 })
})

test('the namespaces come from the listed skills, direct and through a gateway', async () => {
  expect(
    indexUris([
      'skill://selenium-flow/driving-a-browser/SKILL.md',
      'skill://kb/drawio/drawio/SKILL.md',
      'skill://kb/n8n/n8n-house/n8n-mcp-instructions/SKILL.md',
      'workspace://current',
      'grafana+grafana://datasources/x',
    ]),
  ).toEqual([
    'agent://selenium-flow/_index.json',
    'agent://kb/_index.json',
    'kb+agent://drawio/_index.json',
    'kb+agent://n8n/_index.json',
  ])
})

test('a listed agent, prefixed or not, points at its own folder index', async () => {
  expect(indexUris(['agent://selenium-flow/explorer.md', 'kb+agent://drawio/_index.md'])).toEqual([
    'agent://selenium-flow/_index.json',
    'kb+agent://drawio/_index.json',
  ])
  expect(indexUris(['skill://../x/SKILL.md', 'skill://a'])).toEqual([])
})

test('the namespaces option narrows the indexes read', async () => {
  expect(namespaceOf('kb+agent://drawio/_index.json')).toBe('drawio')
  const scoped = readOptions({ namespaces: ['drawio'] })
  expect(inScope(scoped, 'kb+agent://drawio/_index.json')).toBe(true)
  expect(inScope(scoped, 'agent://selenium-flow/_index.json')).toBe(false)
  expect(inScope(o, 'agent://selenium-flow/_index.json')).toBe(true)
})

test('a long answer is read from the file it was saved to', async () => {
  expect(persistedPath('<persisted-output>\nOutput too large (71.6KB). Full output saved to: /c/t/x.txt\n')).toBe('/c/t/x.txt')
  expect(persistedPath('[{"uri":"a"}]')).toBe(undefined)
  expect(listedRows('[{"uri":"a"},{"name":"no uri"}]')).toEqual([{ uri: 'a' }])
  expect(listedRows(JSON.stringify([
    { uri: 'skill://kb/x/s/SKILL.md', _meta: { 'io.kubed/skill': { plugin: 'x' }, fastmcp: { tags: [] } } },
    { uri: 'skill://kb/x/t/SKILL.md', _meta: { 'io.kubed/skill': { plugin: 7 } } },
  ]))).toEqual([{ uri: 'skill://kb/x/s/SKILL.md', plugin: 'x' }, { uri: 'skill://kb/x/t/SKILL.md' }])
  expect(listedRows('No resources found. MCP servers may still provide tools even if they have no resources.')).toEqual([])
})

test("an index's rows are its agent files", async () => {
  expect(indexRows(JSON.stringify([ROW, { name: 'x', uri: 'agent://a/_index.md' }, { uri: 'agent://a/y.md' }]))).toEqual([ROW])
  expect(() => indexRows('nope')).toThrow("isn't JSON")
})

test('a served agent becomes a definition: the body is its prompt, the shared frontmatter wins', async () => {
  const spec: any = toSpec(ROW, FILE, 'drawio', o)
  expect(spec.name).toBe('drawio_diagrammer')
  expect(spec.description).toBe('Draws diagrams')
  expect(spec.model).toBe('sonnet')
  expect(spec.prompt.startsWith('You draw diagrams.\n\nYour skills are MCP resources on the `drawio` server')).toBe(true)
  expect(spec.prompt).toContain('with mcp__kb-agents__read_resource, server `drawio`')
  expect(spec.prompt).not.toContain('kb-agents: where a file path goes')
  expect(spec.tools).toBe(undefined)
  expect(spec.mcpServers).toBe(undefined)
})

test('the resource tools are opt-in: a tools list that names them gets the copies, one that does not, nothing', async () => {
  const row = { name: 'explorer', uri: 'agent://selenium-flow/explorer.md' }
  const named = '---\nname: explorer\ndescription: "Explores a site"\ntools: Read, ReadMcpResourceTool, ListMcpResourcesTool\nmodel: haiku\n---\nExplore.'
  const spec: any = toSpec(row, named, 'selenium-flow', readOptions({ resource_uris: false }))
  expect(spec.tools).toEqual(['Read', READ_RESOURCE, LIST_RESOURCES, 'ToolSearch'])
  expect(spec.description).toBe('Explores a site')
  expect(spec.model).toBe('haiku')
  expect(spec.prompt).toContain(`read a skill:// URI with ${READ_RESOURCE}, server \`selenium-flow\``)
  expect(body(named)).toBe('Explore.')

  const unnamed: any = toSpec(row, '---\ntools: Read, Bash\n---\nExplore.', 'selenium-flow', o)
  expect(unnamed.tools).toEqual(['Read', 'Bash'])
  expect(unnamed.prompt).not.toContain('Your skills are MCP resources')
})

test("the agent's text names the copies wherever it names the built-ins", async () => {
  expect(wrapped('Read it with ReadMcpResourceTool; ListMcpResourcesTool lists them. ReadMcpResourceToolX stays.')).toBe(
    `Read it with ${READ_RESOURCE}; ${LIST_RESOURCES} lists them. ReadMcpResourceToolX stays.`,
  )
  const spec: any = toSpec(ROW, '---\nname: d\n---\nUse ReadMcpResourceTool first.', 'drawio', o)
  expect(spec.prompt.startsWith(`Use ${READ_RESOURCE} first.`)).toBe(true)
  expect(spec.prompt).not.toContain('ReadMcpResourceTool')
})

test('a disallowed resource tool is withheld as its copy', async () => {
  const row = { ...ROW, _meta: { 'io.kubed/agent': { frontmatter: { disallowedTools: ['Write', 'ReadMcpResourceTool'] } } } }
  expect((toSpec(row, FILE, 'drawio', o) as any).disallowedTools).toEqual(['Write', READ_RESOURCE])
})

test('agent names keep to the characters a type allows', async () => {
  expect(agentName('drawio_diagrammer')).toBe('drawio_diagrammer')
  expect(agentName('grafana_x@grafana')).toBe('grafana_x-grafana')
})

test("a served agent's bare tools are its server's, named as this session names them", async () => {
  const names = new Set(['Read', 'mcp__claude_ai_Gmail__send', 'mcp__sf-local__navigate'])
  expect(mcpPrefix('claude.ai Gmail')).toBe('mcp__claude_ai_Gmail__')
  expect(sessionTool('send', 'claude.ai Gmail', names)).toBe('mcp__claude_ai_Gmail__send')
  expect(sessionTool('navigate', 'sf-local', names)).toBe('mcp__sf-local__navigate')
  expect(sessionTool('Read', 'sf-local', names)).toBe('Read')
  expect(sessionTool('unknown', 'sf-local', names)).toBe('unknown')
})

test("a served skill is preloaded from its text, or named when it couldn't be read", async () => {
  const row = {
    name: 'explorer',
    uri: 'agent://sf/explorer.md',
    _meta: {
      'io.kubed/agent': {
        frontmatter: { skills: ['driving', 'local-one'] },
        skills: { driving: 'skill://sf/driving/SKILL.md' },
      },
    },
  }
  const read: any = toSpec(row, 'Go.', 'sf', o, { toolNames: new Set(), skills: { driving: '# Driving\n' } })
  expect(read.skills).toEqual(['local-one'])
  expect(read.prompt.endsWith('<skill name="driving" uri="skill://sf/driving/SKILL.md">\n# Driving\n</skill>')).toBe(true)
  const unread: any = toSpec(row, 'Go.', 'sf', o, { toolNames: new Set(), skills: {} })
  expect(unread.prompt.endsWith('Read your driving skill at skill://sf/driving/SKILL.md before you start.')).toBe(true)
})

test('an agent that names no tools gets no tools list: every MCP tool, the copies included', async () => {
  const spec: any = toSpec(ROW, FILE, 'drawio', o, { toolNames: new Set(['Read', 'mcp__drawio__add-edge']), skills: {} })
  expect(spec.tools).toBe(undefined)
})

test('a listed URI serves a namespace in its own spelling, direct or through a gateway', async () => {
  const direct = { namespace: 'selenium-flow' }
  const gateway = { target: 'kb', namespace: 'drawio' }
  expect(servesNamespace('skill://selenium-flow/driving-a-browser/SKILL.md', direct)).toBe(true)
  expect(servesNamespace('skill://kb/drawio/drawio/SKILL.md', gateway)).toBe(true)
  expect(servesNamespace('kb+agent://drawio/_index.md', gateway)).toBe(true)
  expect(servesNamespace('skill://kb/drawio/drawio/SKILL.md', direct)).toBe(false)
  expect(servesNamespace('grafana+grafana://drawio/x', { namespace: 'drawio' })).toBe(false)
})

test('rule indexes come from the same listed skills as agent indexes', () => {
  expect(indexUris(['skill://superpowers/brainstorming/SKILL.md'], 'rule')).toEqual(['rule://superpowers/_index.json'])
  expect(indexUris(['skill://kb/grafana/grafana-house/SKILL.md'], 'rule'))
    .toEqual(['rule://kb/_index.json', 'kb+rule://grafana/_index.json'])
  expect(namespaceOf('kb+rule://grafana/_index.json')).toBe('grafana')
})
test('prompt indexes come from the listed skills and prompts', () => {
  expect(indexUris(['skill://alpha/style/SKILL.md', 'prompt://beta/one.md', 'kb+prompt://gamma/one.md'], 'prompt')).toEqual([
    'prompt://alpha/_index.json', 'prompt://beta/_index.json', 'kb+prompt://gamma/_index.json',
  ])
})
test('the rules option is on unless set off', () => {
  expect(readOptions({}).rules).toBe(true)
  expect(readOptions({ rules: false }).rules).toBe(false)
  expect(readOptions({ rules: 'false' }).rules).toBe(false)
})

// An agent's row as mcp-kb serves it: its plugin and path in kb's own key, its name the library's.
const kbRow = (uri: string, name: string, plugin: string, file: string, own: Record<string, unknown> = {}) => ({
  name,
  uri,
  _meta: {
    'io.kubed/agent': { frontmatter: { name: file.replace(/^.*\//, ''), ...own }, skills: {} },
    'io.kubed.mcp-kb/agent': { plugin, library: uri.split('/')[2], path: `agents/${file}.md` },
  },
})
const HUNTER_MAIN = kbRow('agent://security/threat-hunter.md', 'security_threat-hunter', 'security', 'threat-hunter')
const HUNTER_IN_DEVOPS = kbRow('agent://devops/security/threat-hunter.md', 'devops_threat-hunter', 'security', 'threat-hunter')
const at = (server: string, row: any) => ({ server, row })
const offeredTypes = (all: any[], held = new Map()) => {
  const { types, duplicates } = offeredAgents(all, held)
  return {
    types: [...types].map(([type, a]) => `${type} ${a.server} ${a.row.uri}`),
    duplicates: duplicates.map(d => `${d.server} ${d.row.uri} is ${d.type}`),
  }
}

test('a main agent keeps the name its server gives it; an included one is named by its plugin', () => {
  expect(typeNames(ROW)[0]).toBe('drawio_diagrammer')
  expect(typeNames(HUNTER_MAIN)[0]).toBe('security_threat-hunter')
  expect(typeNames({ name: 'explorer', uri: 'agent://selenium-flow/explorer.md' })[0]).toBe('explorer')
  expect(typeNames(HUNTER_IN_DEVOPS)[0]).toBe('security_threat-hunter')
  // Renamed by its server for a clash, taken from a marketplace, or with no metadata at all.
  expect(typeNames(kbRow('agent://devops/security/devops_x@security.md', 'devops_x@security', 'security@market', 'x'))[0]).toBe('security_x')
  expect(typeNames({ name: 'devops_x', uri: 'kb+agent://devops/security/x.md' })[0]).toBe('security_x')
  // A folder of its plugin's own is in the name, as the plugin's own library has it.
  expect(typeNames(kbRow('agent://devops/security/deep/x.md', 'devops_deep_x', 'security', 'deep/x'))[0]).toBe('security_deep_x')
  // A main plugin that isn't called what its library is keeps the library's name.
  expect(typeNames(kbRow('agent://n8n/helper.md', 'n8n_helper', 'n8n-house', 'helper'))[0]).toBe('n8n_helper')
  expect(typeNames(kbRow('agent://n8n/deep/helper.md', 'n8n_helper', 'n8n-house', 'deep/helper'))[0]).toBe('n8n_helper')
})

test("one plugin's agent in two libraries is offered once, at its main place, then by the first server", () => {
  expect(offeredTypes([at('devops', HUNTER_IN_DEVOPS), at('security', HUNTER_MAIN), at('other', HUNTER_MAIN)])).toEqual({
    types: ['security_threat-hunter security agent://security/threat-hunter.md'],
    duplicates: [
      'other agent://security/threat-hunter.md is security_threat-hunter',
      'devops agent://devops/security/threat-hunter.md is security_threat-hunter',
    ],
  })
  // The server's own agent and kb's copy of its plugin are one file too, metadata or none.
  const own = { name: 'explorer', uri: 'agent://selenium-flow/explorer.md' }
  const kbs = kbRow('kb+agent://web/selenium-flow/explorer.md', 'web_explorer', 'selenium-flow', 'explorer')
  expect(offeredTypes([at('web', kbs), at('sf', own)]).types).toEqual(['explorer sf agent://selenium-flow/explorer.md'])
})

test('two different agents with one name are both offered, each within 64 characters', () => {
  const a = { name: 'explorer', uri: 'agent://one/explorer.md' }
  const b = { name: 'explorer', uri: 'agent://two/explorer.md' }
  expect(offeredTypes([at('s1', a), at('s2', b)])).toEqual({
    types: ['explorer s1 agent://one/explorer.md', 'two_explorer s2 agent://two/explorer.md'],
    duplicates: [],
  })
  const long = 'x'.repeat(70)
  const cut = offeredTypes([
    at('s', kbRow(`agent://l/p/${long}a.md`, 'l_a', 'p', `${long}a`)),
    at('s', kbRow(`agent://l/p/${long}b.md`, 'l_b', 'p', `${long}b`)),
  ]).types.map(t => t.split(' ')[0])
  expect(cut).toEqual([`p_${'x'.repeat(62)}`, `p_${'x'.repeat(60)}-2`])
  // Two marketplaces may each have a plugin of that name.
  expect(
    offeredTypes([
      at('s1', kbRow('agent://a/security/x.md', 'a_x', 'security@one', 'x')),
      at('s2', kbRow('agent://b/security/x.md', 'b_x', 'security@two', 'x')),
    ]).types.map(t => t.split(' ')[0]),
  ).toEqual(['security_x', 'security_x-2'])
})

test('an agent keeps the name it was given when a namesake comes later', () => {
  const a = at('s1', { name: 'explorer', uri: 'agent://one/explorer.md' })
  const b = at('s2', { name: 'explorer', uri: 'agent://two/explorer.md' })
  expect(offeredTypes([b, a], new Map([['explorer', a]])).types.sort()).toEqual([
    'explorer s1 agent://one/explorer.md',
    'two_explorer s2 agent://two/explorer.md',
  ])
})

test("an agent's preloaded skills are its own plugin's first", () => {
  const listed = [
    { uri: 'skill://design/style/SKILL.md', plugin: 'design' },
    { uri: 'skill://design/drawio/style/SKILL.md', plugin: 'drawio' },
    { uri: 'skill://design/editor/SKILL.md', plugin: 'design' },
  ]
  const row: any = kbRow('agent://design/drawio/diagrammer.md', 'design_diagrammer', 'drawio', 'diagrammer', {
    skills: ['style', 'editor', 'local'],
  })
  row._meta['io.kubed/agent'].skills = { style: 'skill://design/style/SKILL.md', editor: 'skill://design/editor/SKILL.md' }
  expect(withOwnSkills(row, listed)._meta?.['io.kubed/agent'].skills).toEqual({
    style: 'skill://design/drawio/style/SKILL.md',
    editor: 'skill://design/editor/SKILL.md',
  })
  // A server that maps no skills still lists its own plugin's.
  row._meta['io.kubed/agent'].skills = {}
  expect(withOwnSkills(row, listed)._meta?.['io.kubed/agent'].skills).toEqual({ style: 'skill://design/drawio/style/SKILL.md' })
})

test('an agent that names tools and none to read an address with cannot follow one in its text', () => {
  const cannot = (tools: string[] | undefined, text: string, more: object = {}) => cannotFollow({ tools, ...more }, [text], o)
  expect(cannot(['Read'], 'Then read prompt://alpha/one.md.')).toBe(true)
  expect(cannot(['Read'], 'Its rules: kb+rule://alpha/house.md')).toBe(true)
  expect(cannotFollow({ tools: ['Read'] }, ['No address.', 'The skill reads skill://alpha/x/SKILL.md'], o)).toBe(true)
  // What reads one: the mod's copy, or Bash, whose commands take an address.
  expect(cannot(['Read', READ_RESOURCE], 'prompt://alpha/one.md')).toBe(false)
  expect(cannot(['Bash'], 'prompt://alpha/one.md')).toBe(false)
  expect(cannotFollow({ tools: ['Bash'] }, ['prompt://alpha/one.md'], { ...o, resourceUris: false })).toBe(true)
  expect(cannot(undefined, 'prompt://alpha/one.md')).toBe(false)
  expect(cannot(undefined, 'prompt://alpha/one.md', { disallowedTools: [READ_RESOURCE, 'Bash'] })).toBe(true)
  for (const text of ['Nothing here.', 'https://example.com/a', 'An address is skill://<library>/<skill>.']) {
    expect(cannot(['Read'], text), text).toBe(false)
  }
})

test("an agent is given the reader unless its author closed that or the tool that loads it", () => {
  expect(mayGive({ tools: ['Read'] })).toBe(true)
  expect(mayGive({ tools: ['Read'], disallowedTools: ['Bash', 'mcp__other__*', 'mcp__kb-agents__list_resources'] })).toBe(true)
  for (const closed of [READ_RESOURCE, 'ToolSearch', 'mcp__kb-agents', 'mcp__kb-agents__*', 'mcp__*', '*']) {
    expect([closed, mayGive({ tools: ['Read'], disallowedTools: ['Edit', closed] })]).toEqual([closed, false])
  }
  // Without a list it has every tool that its author didn't take away.
  expect(mayGive({ disallowedTools: [READ_RESOURCE] })).toBe(false)
  expect(mayGive({})).toBe(false)
})

test('given the reader, an agent has that and ToolSearch more, and is told its server', () => {
  const row = { ...ROW, _meta: { 'io.kubed/agent': { frontmatter: { name: 'diagrammer', tools: ['Read'] } } } }
  const [as, given] = [false, true].map(give => toSpec(row, FILE, 'drawio', o, { toolNames: new Set(), skills: {}, give }))
  expect(as!.tools).toEqual(['Read'])
  expect(given!.tools).toEqual(['Read', READ_RESOURCE, 'ToolSearch'])
  expect(given!.prompt).toBe(
    `You draw diagrams.\n\nRead an address in your text (prompt://, skill://) with ${READ_RESOURCE}, server \`drawio\`: you have it for that server alone.`,
  )
})
