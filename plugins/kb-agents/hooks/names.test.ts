import { expect, test } from 'claude-code/testing'
import { promptRef } from './agents.ts'
import { firstLine } from './names.ts'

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

test('every address that promptRef takes is one here, with the same parts', () => {
  for (const text of ['prompt://alpha/one.md', '\n kb+prompt://alpha/one.md \r\nrest', 'prompt://alpha/x?arguments=a']) {
    const { uri, target, namespace, rest } = promptRef(text)!
    expect(firstLine(text)).toMatchObject({ uri, target, namespace, rest })
  }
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
