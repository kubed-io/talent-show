import { expect, test } from 'claude-code/testing'
import {
  agentName,
  body,
  indexRows,
  indexUris,
  inScope,
  listedUris,
  many,
  namespaceOf,
  persistedPath,
  readOptions,
  mcpPrefix,
  RESOURCE_TOOLS,
  sessionTool,
  toSpec,
} from './agents.ts'
import { BASH_HINT } from './skillfiles.ts'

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
  expect(listedUris('[{"uri":"a"},{"name":"no uri"}]')).toEqual(['a'])
  expect(listedUris('No resources found. MCP servers may still provide tools even if they have no resources.')).toEqual([])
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
  expect(spec.prompt.endsWith(BASH_HINT)).toBe(true)
  expect(spec.tools).toBe(undefined)
  expect(spec.mcpServers).toBe(undefined)
})

test('a tools list keeps the resource tools, and a server without metadata still gives the frontmatter', async () => {
  const row = { name: 'explorer', uri: 'agent://selenium-flow/explorer.md' }
  const file = '---\nname: explorer\ndescription: "Explores a site"\ntools: Read, Bash\nmodel: haiku\n---\nExplore.'
  const spec: any = toSpec(row, file, 'selenium-flow', readOptions({ skill_uris: false }))
  expect(spec.tools).toEqual(['Read', 'Bash', ...RESOURCE_TOOLS])
  expect(spec.description).toBe('Explores a site')
  expect(spec.model).toBe('haiku')
  expect(spec.prompt.includes(BASH_HINT)).toBe(false)
  expect(body(file)).toBe('Explore.')
})

test('a disallowed resource tool is kept: the agent could not read its skills without it', async () => {
  const row = { ...ROW, _meta: { 'io.kubed/agent': { frontmatter: { disallowedTools: ['Write', 'ReadMcpResourceTool'] } } } }
  expect((toSpec(row, FILE, 'drawio', o) as any).disallowedTools).toEqual(['Write'])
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

test('an agent that names no tools gets every tool of the session, the resource tools spelled out', async () => {
  const spec: any = toSpec(ROW, FILE, 'drawio', o, { toolNames: new Set(['Read', 'mcp__drawio__add-edge']), skills: {} })
  expect(spec.tools).toEqual(['Read', 'mcp__drawio__add-edge', ...RESOURCE_TOOLS])
})
