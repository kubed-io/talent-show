import { expect, test } from 'claude-code/testing'
import { atServers, firstLine, listsPlugin, mcpNames, promptRow, promptsAt, promptsNamed } from './names.ts'

const plugin = (name: string, more: object = {}) => {
  const [plugin, ...path] = name.split(':')
  return { form: 'plugin', name, plugin, path, first: `/${name}`, args: '', rest: '', maybe: false, ...more }
}

test('an address alone on the line, with the lines after it', () => {
  expect(firstLine('prompt://alpha/one.md\n\nThe scope is docs/.')).toEqual({
    form: 'address',
    uri: 'prompt://alpha/one.md',
    target: undefined,
    namespace: 'alpha',
    path: 'one.md',
    first: 'prompt://alpha/one.md',
    args: undefined,
    rest: 'The scope is docs/.',
    maybe: false,
  })
})

test("a gateway's address keeps its target", () => {
  expect(firstLine('kb+prompt://alpha/db/migrate.md')).toMatchObject({
    form: 'address', uri: 'kb+prompt://alpha/db/migrate.md', target: 'kb', namespace: 'alpha', path: 'db/migrate.md',
  })
})

test("an address keeps the server's own arguments in its URI, and says what they are", () => {
  expect(firstLine('prompt://alpha/one.md?arguments=docs%2Fspecs%20now&x=1')).toMatchObject({
    uri: 'prompt://alpha/one.md?arguments=docs%2Fspecs%20now&x=1', path: 'one.md', args: 'docs/specs now',
  })
  expect(firstLine('prompt://alpha/one.md?arguments=100%')).toMatchObject({ args: '100%' })
  expect(firstLine('prompt://alpha/one.md?arguments=')).toMatchObject({ args: '' })
})

test('a plugin name after a slash is meant as a name, whatever has it', () => {
  expect(firstLine('/alpha:one')).toEqual(plugin('alpha:one'))
  expect(firstLine('/nope:nothing')).toEqual(plugin('nope:nothing'))
  expect(firstLine('/alpha:one docs/superpowers  "two three" \nThe rest.')).toEqual(
    plugin('alpha:one', { first: '/alpha:one docs/superpowers  "two three"', args: 'docs/superpowers  "two three"', rest: 'The rest.' }),
  )
})

test('a command in a folder has more parts', () => {
  expect(firstLine('/alpha:db:migrate now')).toMatchObject({ plugin: 'alpha', path: ['db', 'migrate'], args: 'now' })
})

test('a name without a slash is only a maybe', () => {
  expect(firstLine('alpha:one')).toEqual(plugin('alpha:one', { first: 'alpha:one', maybe: true }))
  expect(firstLine('alpha:db:migrate\nThe rest.')).toMatchObject({ path: ['db', 'migrate'], maybe: true, rest: 'The rest.' })
  expect(firstLine('mcp__beta__alpha_one')).toMatchObject({ form: 'tool', name: 'mcp__beta__alpha_one', maybe: true })
})

test('a menu name with (MCP) is one, its arguments after it', () => {
  const menu = { form: 'menu', name: 'beta:alpha_one', maybe: false }
  expect(firstLine('/beta:alpha_one (MCP)')).toEqual({ ...menu, first: '/beta:alpha_one (MCP)', args: '', rest: '' })
  expect(firstLine('/beta:alpha_one (MCP) hi there \nrest')).toMatchObject({ ...menu, args: 'hi there', rest: 'rest' })
  expect(firstLine('/beta.example:kb_alpha_one@gamma (MCP)')).toMatchObject({ form: 'menu', name: 'beta.example:kb_alpha_one@gamma' })
  expect(firstLine('/plugin:gamma:mail:one (MCP)')).toMatchObject({ form: 'menu', name: 'plugin:gamma:mail:one' })
})

test('a menu name without (MCP) is spelled as a plugin name is', () => {
  expect(firstLine('/beta:alpha_one docs')).toMatchObject({ form: 'plugin', plugin: 'beta', path: ['alpha_one'], args: 'docs' })
})

test('(MCP) belongs to the name only right after it and whole', () => {
  expect(firstLine('/alpha:one see beta:two (MCP)')).toMatchObject({ form: 'plugin', name: 'alpha:one', args: 'see beta:two (MCP)' })
  expect(firstLine('/alpha:one (MCP)x')).toMatchObject({ form: 'plugin', name: 'alpha:one', args: '(MCP)x' })
})

test('a tool-style name', () => {
  expect(firstLine('/mcp__beta__alpha_one docs')).toEqual({
    form: 'tool', name: 'mcp__beta__alpha_one', first: '/mcp__beta__alpha_one docs', args: 'docs', rest: '', maybe: false,
  })
  expect(firstLine('/mcp__my_server__kb_alpha_one@gamma')).toMatchObject({ form: 'tool', name: 'mcp__my_server__kb_alpha_one@gamma' })
})

test('blank lines before the first line, and Windows line ends', () => {
  expect(firstLine('\r\n \r\n/alpha:one docs\r\n\r\n  indented\r\nlast\r\n')).toMatchObject({
    name: 'alpha:one', args: 'docs', first: '/alpha:one docs', rest: '  indented\r\nlast',
  })
  expect(firstLine('alpha:one\r\n')).toMatchObject({ name: 'alpha:one', rest: '' })
  expect(firstLine('prompt://alpha/one.md\r\nrest')).toMatchObject({ uri: 'prompt://alpha/one.md', rest: 'rest' })
})

test('text stays text', () => {
  for (const text of [
    '/etc/hosts is wrong, fix it',
    'note: read this first',
    'localhost:8080',
    '/simplify',
    '/simplify the code',
    'alpha:one is broken',
    'alpha:one docs/superpowers',
    'mcp__beta__list fails',
    'prompt://alpha/one.md and more',
    'read prompt://alpha/one.md',
    'prompt://../one.md',
    'skill://alpha/one/SKILL.md',
    'beta:alpha_one (MCP)',
    '/mcp__beta',
    'mcp__beta',
    '/alpha:one, then the rest',
    '/alpha:',
    '/:one',
    '/alpha: one',
    '/alpha:one/two',
    '/ alpha:one',
    '//alpha:one',
    'https://example.com/a',
    'Fix this.\n/alpha:one',
    '',
    ' \n ',
  ]) {
    expect(firstLine(text), text).toBeUndefined()
  }
  expect(firstLine(undefined)).toBeUndefined()
  expect(firstLine(7)).toBeUndefined()
})

const row = (server: string, uri: string, name: string, more: object = {}) =>
  promptRow(server, { uri, name, _meta: { 'io.kubed/prompt': { name, ...more } } })
const uris = (rows: { server: string; uri: string }[]) => rows.map(r => `${r.server} ${r.uri}`)

test("an index row: its MCP name, and its author's word that it is a person's", () => {
  expect(row('stand', 'prompt://alpha/one.md', 'alpha_one')).toEqual({ server: 'stand', uri: 'prompt://alpha/one.md', name: 'alpha_one', closed: false })
  expect(row('stand', 'prompt://alpha/one.md', 'alpha_one', { 'disable-model-invocation': true }).closed).toBe(true)
  expect(row('stand', 'prompt://alpha/one.md', 'alpha_one', { 'disable-model-invocation': 'True' }).closed).toBe(true)
  expect(promptRow('stand', { uri: 'prompt://alpha/one.md', name: 'alpha_one' }).closed).toBe(false)
})

test("a plugin's prompt is found by its address, in its own library before another's, then by server", () => {
  const rows = [
    row('first', 'prompt://beta/alpha/one.md', 'beta_one'),
    row('second', 'prompt://alpha/one.md', 'alpha_one'),
    row('third', 'kb+prompt://alpha/one.md', 'alpha_one'),
    row('third', 'prompt://alpha/db/one.md', 'alpha_db_one'),
    row('third', 'prompt://gamma/one.md', 'gamma_one'),
  ]
  expect(uris(promptsNamed(rows, { plugin: 'alpha', path: ['one'] }))).toEqual([
    'second prompt://alpha/one.md', 'third kb+prompt://alpha/one.md', 'first prompt://beta/alpha/one.md',
  ])
  expect(uris(promptsNamed(rows, { plugin: 'alpha', path: ['db', 'one'] }))).toEqual(['third prompt://alpha/db/one.md'])
  expect(promptsNamed(rows, { plugin: 'alpha', path: ['two'] })).toEqual([])
})

test('the folder that a plugin keeps its prompts in is no part of their names', () => {
  // As mcp-kb serves a plugin that a library brings along.
  const rows = [
    row('kb', 'prompt://beta/alpha/prompts/one.md', 'beta_one'),
    row('kb', 'prompt://beta/alpha/two.md', 'beta_two'),
    row('kb', 'prompt://alpha/commands/db/three.md', 'alpha_db_three'),
    row('kb', 'prompt://beta/prompts/one.md', 'beta_one'),
    row('kb', 'prompt://beta/alpha/notes/four.md', 'beta_four'),
  ]
  const named = (...path: string[]) => uris(promptsNamed(rows, { plugin: 'alpha', path }))
  expect(named('one')).toEqual(['kb prompt://beta/alpha/prompts/one.md'])
  expect(named('two')).toEqual(['kb prompt://beta/alpha/two.md'])
  expect(named('db', 'three')).toEqual(['kb prompt://alpha/commands/db/three.md'])
  expect(named('three')).toEqual([])
  expect(named('four')).toEqual([])
  // One without the folder comes first.
  const both = [row('kb', 'prompt://alpha/prompts/one.md', 'alpha_one'), row('kb', 'prompt://alpha/one.md', 'alpha_one')]
  expect(uris(promptsNamed(both, { plugin: 'alpha', path: ['one'] }))).toEqual(['kb prompt://alpha/one.md', 'kb prompt://alpha/prompts/one.md'])
})

test("a name that a server had to change still names its plugin's prompt", () => {
  const rows = [row('stand', 'prompt://beta/x/one.md', 'beta_one@alpha'), row('stand', 'prompt://alpha/sub/two.md', 'alpha_two')]
  expect(uris(promptsNamed(rows, { plugin: 'alpha', path: ['one'] }))).toEqual(['stand prompt://beta/x/one.md'])
  expect(uris(promptsNamed(rows, { plugin: 'alpha', path: ['two'] }))).toEqual(['stand prompt://alpha/sub/two.md'])
})

test('a gateway may put its target before the MCP name', () => {
  expect(mcpNames(row('gate', 'kb+prompt://alpha/one.md', 'alpha_one'))).toEqual(['alpha_one', 'kb_alpha_one'])
  expect(mcpNames(row('stand', 'prompt://alpha/one.md', 'alpha_one'))).toEqual(['alpha_one'])
})

test('a menu name or a tool-style name is split by the names of the servers', () => {
  const servers = ['beta', 'my.server v2', 'plugin:gamma:mail', 'beta__x']
  const at = (text: string) => atServers(firstLine(text) as any, servers)
  expect(at('/beta:alpha_one (MCP)')).toEqual([{ server: 'beta', prompt: 'alpha_one' }])
  expect(at('/beta:alpha_one')).toEqual([{ server: 'beta', prompt: 'alpha_one' }])
  expect(at('/plugin:gamma:mail:one (MCP)')).toEqual([{ server: 'plugin:gamma:mail', prompt: 'one' }])
  expect(at('/mcp__my_server_v2__alpha_one')).toEqual([{ server: 'my.server v2', prompt: 'alpha_one' }])
  expect(at('mcp__beta__x__alpha_one')).toEqual([{ server: 'beta', prompt: 'x__alpha_one' }, { server: 'beta__x', prompt: 'alpha_one' }])
  expect(at('/nope:alpha_one (MCP)')).toEqual([])
})

test('a row is found by any spelling of its address', () => {
  const rows = [row('stand', 'prompt://alpha/one.md', 'alpha_one'), row('stand', 'kb+prompt://alpha/one.md', 'alpha_one')]
  for (const uri of ['prompt://alpha/one.md', 'prompt://ALPHA/%6Fne.md', 'prompt://alpha/x/../one.md?arguments=a']) {
    expect(uris(promptsAt(rows, uri)), uri).toEqual(['stand prompt://alpha/one.md'])
  }
})

test('a server lists a plugin by the folders of its addresses, or by what a row says', () => {
  const lists = (plugin: string, ...rows: { uri: string; plugin?: string }[]) => listsPlugin(rows, plugin)
  expect(lists('alpha', { uri: 'skill://alpha/style/SKILL.md' })).toBe(true)
  expect(lists('alpha', { uri: 'skill://kb/beta/alpha/style/SKILL.md' })).toBe(true)
  expect(lists('alpha', { uri: 'skill://beta/style/SKILL.md', plugin: 'alpha' })).toBe(true)
  expect(lists('alpha', { uri: 'skill://alpha/_index.md' })).toBe(true)
  expect(lists('alpha', { uri: 'kb+prompt://alpha/one.md' })).toBe(true)
  // A skill or a file of that name is no plugin.
  expect(lists('style', { uri: 'skill://alpha/style/SKILL.md' })).toBe(false)
  expect(lists('alpha', { uri: 'notes://alpha/x.md' }, { uri: 'skill://beta/x/SKILL.md' })).toBe(false)
  expect(lists('alpha')).toBe(false)
})
