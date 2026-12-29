import { expect, test } from 'claude-code/testing'
import { folderOf, hasCommand, inPlace, installedBrief, nameAt } from './installed.ts'
import { firstLine, type Address } from './names.ts'
import { render } from './render.ts'

type Entry = { scope: string; installPath: string; projectPath?: string }
const file = (plugins: Record<string, Entry[]>) => JSON.stringify({ version: 2, plugins })
const user = (installPath: string): Entry => ({ scope: 'user', installPath })
const project = (installPath: string, projectPath: string, scope = 'project'): Entry => ({ scope, installPath, projectPath })

test("the project's entry comes before the user's, and its local one first", () => {
  const list = file({ 'alpha@m': [user('/p/u'), project('/p/w', '/w'), project('/p/l', '/w', 'local')], 'beta@m': [user('/p/b')] })
  expect(folderOf('alpha', list, ['/w'])).toEqual({ found: 'one', folder: '/p/l', market: 'm' })
  expect(folderOf('alpha', file({ 'alpha@m': [user('/p/u'), project('/p/w', '/w/')] }), ['/w'])).toEqual({ found: 'one', folder: '/p/w', market: 'm' })
  expect(folderOf('alpha', list, ['/x'])).toEqual({ found: 'one', folder: '/p/u', market: 'm' })
  // The same project by its other spelling, as macOS has /tmp and /private/tmp.
  expect(folderOf('alpha', list, ['/link', '/w'])).toEqual({ found: 'one', folder: '/p/l', market: 'm' })
})

test("another project's entry is never used", () => {
  const list = file({ 'alpha@m': [project('/p/x', '/x'), project('/p/y', '/w/below'), project('/p/z', '/', 'local')] })
  expect(folderOf('alpha', list, ['/w'])).toEqual({ found: 'none' })
  expect(folderOf('alpha', file({ 'alpha@m': [{ scope: 'project', installPath: '/p/x' }] }), ['/w'])).toEqual({ found: 'none' })
  expect(folderOf('alpha', file({ 'alpha@m': [project('/p/x', '/x')], 'alpha@n': [user('/p/n')] }), ['/w'])).toEqual({
    found: 'one', folder: '/p/n', market: 'n',
  })
})

test('one plugin name from two marketplaces is two', () => {
  expect(folderOf('alpha', file({ 'alpha@m': [user('/p/m')], 'alpha@n': [project('/p/n', '/w')] }), ['/w'])).toEqual({ found: 'two' })
})

test('a plugin that is not there, or a list that does not read, gives none', () => {
  for (const list of [file({ 'alphabet@m': [user('/p')] }), file({}), '{}', '[]', 'null', 'no json', '{"plugins":{"alpha@m":{"installPath":"/p"}}}', '{"plugins":{"alpha@m":[null,{"scope":"user"}]}}']) {
    expect(folderOf('alpha', list, ['/w']), list).toEqual({ found: 'none' })
  }
})

test("a marketplace in a local folder: its plugins load from there, not from the installed copy", () => {
  const known = JSON.stringify({ m: { source: { source: 'directory', path: '/src' } }, f: { source: { source: 'file' } }, n: { source: { source: 'github' } } })
  expect(['m', 'f', 'n', 'x'].map(market => inPlace(known, market))).toEqual([true, true, false, false])
  expect(inPlace('', 'm')).toBe(false)
  expect(inPlace('null', 'm')).toBe(false)
})

test("a name counts only if a loaded plugin's command or skill has it", () => {
  const list = [
    { name: 'alpha:one', source: 'plugin' },
    { name: 'beta:lib_one (MCP)', source: 'mcp' },
    { name: 'beta:two', source: 'user' },
  ]
  expect(hasCommand(list, 'alpha:one')).toBe(true)
  expect(hasCommand(list, 'alpha:two')).toBe(false)
  expect(hasCommand(list, 'beta:two')).toBe(false)
})

test("an address's name in a plugin", () => {
  const at = (uri: string) => nameAt(firstLine(uri) as Address)
  expect(at('prompt://alpha/one.md')).toEqual({ plugin: 'alpha', path: ['one'] })
  expect(at('prompt://alpha/db/migrate.md?arguments=x')).toEqual({ plugin: 'alpha', path: ['db', 'migrate'] })
  for (const uri of ['kb+prompt://alpha/one.md', 'prompt://alpha/one', 'prompt://alpha/.md', 'prompt://alpha/../one.md', 'prompt://alpha//one.md', 'prompt://alpha/a\\b.md']) {
    expect(at(uri), uri).toBeUndefined()
  }
})

const ROOT = '/home/x/.claude/plugins/cache/m/alpha/1.0.0'

// The calls that installedBrief makes, over files given by path. A `links` entry is a path that is
// a link, and where it leads. Every path read is noted, and no other call exists: a brief's shell
// line would need one.
function fake(files: Record<string, string>, more: { env?: Record<string, string>; names?: string[]; links?: Record<string, string>; root?: string } = {}) {
  const read: string[] = []
  const real = (path: string) => {
    const parts: string[] = []
    for (const part of path.split('/')) {
      if (part === '..') parts.pop()
      else if (part && part !== '.') parts.push(part)
      const link = more.links?.[`/${parts.join('/')}`]
      if (link) parts.splice(0, parts.length, ...link.split('/').filter(Boolean))
    }
    return `/${parts.join('/')}`
  }
  const isDir = (path: string) => Object.keys(files).some(f => f.startsWith(`${path}/`))
  const $: any = {
    command: { list: async () => (more.names ?? ['alpha:one']).map(name => ({ name, description: '', source: 'plugin', plugin: name.split(':')[0] })) },
    env: { get: async (name: string) => ({ HOME: '/home/x', ...more.env })[name] },
    session: { root: async () => more.root ?? '/w', id: async () => 's1' },
    fs: {
      read: async (path: string) => {
        read.push(path)
        const text = files[real(path)]
        if (text === undefined) throw new Error('fs.read failed: ENOENT')
        return text
      },
      stat: async (path: string, options?: { resolve: boolean }) => {
        const at = real(path)
        if (!(at in files) && !isDir(at)) throw new Error('fs.stat failed: ENOENT')
        return { kind: at in files ? 'file' : 'dir', isLink: at !== path, size: 0, mtimeMs: 0, ...(options?.resolve ? { realPath: at } : {}) }
      },
      list: async (path: string) => {
        const at = real(path)
        if (!isDir(at)) throw new Error('fs.list failed: ENOENT')
        const below = Object.keys(files).filter(f => f.startsWith(`${at}/`)).map(f => f.slice(at.length + 1).split('/'))
        return [...new Set(below.map(p => p[0]!))].map(name => ({ name, kind: below.some(p => p[0] === name && p.length > 1) ? 'dir' : 'file' }))
      },
    },
  }
  return { $, read }
}

const LIST = '/home/x/.claude/plugins/installed_plugins.json'
const MANIFEST = `${ROOT}/.claude-plugin/plugin.json`
const base = (more: Record<string, string>) => ({
  [LIST]: file({ 'alpha@m': [user(ROOT)] }),
  [MANIFEST]: '{"name":"alpha"}',
  ...Object.fromEntries(Object.entries(more).map(([path, text]) => [path.startsWith('/') ? path : `${ROOT}/${path}`, text])),
})
const ONE = { plugin: 'alpha', path: ['one'] }

test('a command: its text, its folder and the variables it may use', async () => {
  const { $ } = fake(base({ 'commands/one.md': 'Do it.' }))
  expect(await installedBrief($, ONE)).toEqual({
    found: 'brief',
    name: 'alpha:one',
    folder: `${ROOT}/commands`,
    markdown: 'Do it.',
    vars: { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PROJECT_DIR: '/w', CLAUDE_SESSION_ID: 's1' },
    includes: new Map(),
  })
})

test('a command in a folder is found there', async () => {
  const { $ } = fake(base({ 'commands/db/migrate.md': 'Nested.', 'skills/migrate/SKILL.md': 'No.' }), { names: ['alpha:db:migrate'] })
  expect(await installedBrief($, { plugin: 'alpha', path: ['db', 'migrate'] })).toMatchObject({
    found: 'brief', name: 'alpha:db:migrate', folder: `${ROOT}/commands/db`, markdown: 'Nested.',
  })
})

test('a skill has its own folder, and a command of its name wins', async () => {
  const skill = { 'skills/one/SKILL.md': '---\nname: one\n---\nThe skill.' }
  expect(await installedBrief(fake(base(skill)).$, ONE)).toMatchObject({
    found: 'brief', folder: `${ROOT}/skills/one`, vars: { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_SKILL_DIR: `${ROOT}/skills/one` },
  })
  expect(await installedBrief(fake(base({ ...skill, 'commands/one.md': 'The command.' })).$, ONE)).toMatchObject({ markdown: 'The command.' })
})

test('a skill is found by the name in its front matter, with or without the plugin', async () => {
  for (const name of ['one', 'alpha:one']) {
    const { $ } = fake(base({ 'skills/dir/SKILL.md': `---\nname: ${name}\n---\nBy name.`, 'skills/other/SKILL.md': 'No.', 'skills/README.md': 'No.' }))
    expect(await installedBrief($, ONE)).toMatchObject({ found: 'brief', folder: `${ROOT}/skills/dir` })
  }
  // Claude Code 2.1.358 lists a skill by its folder though its front matter has another name.
  const renamed = { 'skills/one/SKILL.md': '---\nname: two\n---\nBy folder.' }
  expect(await installedBrief(fake(base(renamed)).$, ONE)).toMatchObject({ found: 'brief', folder: `${ROOT}/skills/one` })
  // Which of these it means isn't known.
  const both = fake(base({ ...renamed, 'skills/dir/SKILL.md': '---\nname: one\n---\nBy name.' }))
  expect(await installedBrief(both.$, ONE)).toMatchObject({ found: 'handOn', why: 'two of its skills may have that name' })
})

test('a name that this session has not loaded is nothing, and no file is read', async () => {
  const { $, read } = fake(base({ 'commands/one.md': 'Do it.' }), { names: ['alpha:two', 'beta:one'] })
  expect(await installedBrief($, ONE)).toEqual({ found: 'nothing' })
  expect(read).toEqual([])
})

test('the config folder: the plugins folder that is set, then CLAUDE_CONFIG_DIR, then HOME', async () => {
  const at = (folder: string) => ({ ...base({ 'commands/one.md': 'Home.' }), [`${folder}/installed_plugins.json`]: file({ 'alpha@m': [user('/p')] }), '/p/commands/one.md': folder })
  expect(await installedBrief(fake(at('/cfg/plugins'), { env: { CLAUDE_CONFIG_DIR: '/cfg' } }).$, ONE)).toMatchObject({ markdown: '/cfg/plugins' })
  const both = { CLAUDE_CONFIG_DIR: '/cfg', CLAUDE_CODE_PLUGIN_CACHE_DIR: '/plugins' }
  expect(await installedBrief(fake(at('/plugins'), { env: both }).$, ONE)).toMatchObject({ markdown: '/plugins' })
  expect(await installedBrief(fake(at('/unused')).$, ONE)).toMatchObject({ markdown: 'Home.' })
})

test('a project reached by a link is that project', async () => {
  const files = base({ 'commands/one.md': 'Do it.', '/private/w/a': '' })
  files[LIST] = file({ 'alpha@m': [project(ROOT, '/private/w')] })
  expect(await installedBrief(fake(files, { root: '/w', links: { '/w': '/private/w' } }).$, ONE)).toMatchObject({ found: 'brief' })
  expect(await installedBrief(fake(files, { root: '/v' }).$, ONE)).toMatchObject({ found: 'handOn' })
})

test('handed on: no folder, two folders, commands set elsewhere, no file, front matter that restricts', async () => {
  const why = async (files: Record<string, string>) => {
    const r = await installedBrief(fake(files).$, ONE)
    expect(r).toMatchObject({ found: 'handOn', name: 'alpha:one' })
    return (r as any).why
  }
  const one = { 'commands/one.md': 'Do it.' }
  const unknown = "its plugin's folder isn't known"
  expect(await why({ ...base(one), [LIST]: file({}) })).toBe(unknown)
  const { [LIST]: _, ...unlisted } = base(one)
  expect(await why(unlisted)).toBe(unknown)
  expect(await why({ ...base(one), [LIST]: file({ 'alpha@m': [user(ROOT)], 'alpha@n': [user('/p')] }) })).toBe('two installed plugins have that name')
  expect(await why({ ...base(one), [MANIFEST]: '{"name":"alpha","commands":"./cmds"}' })).toBe('its plugin sets its commands in its manifest')
  // The session runs the source, of which the installed copy may be an old state.
  const known = LIST.replace('installed_plugins', 'known_marketplaces')
  expect(await why({ ...base(one), [known]: '{"m":{"source":{"source":"directory"}}}' })).toBe('its plugin runs from its marketplace\'s own folder')
  // The marketplace's name for a plugin may be another's own.
  expect(await why({ ...base(one), [MANIFEST]: '{"name":"beta"}' })).toBe(unknown)
  expect(await why({ ...base(one), [MANIFEST]: 'no json' })).toBe(unknown)
  expect(await why(base({ 'commands/two.md': 'No.' }))).toBe("its file wasn't found")
  expect(await why(base({ 'commands/one.md': '---\nhooks:\n  Stop: []\n---\nDo it.' }))).toBe('only Claude Code can apply its hooks')
  expect(await why(base({ 'commands/one.md': '---\ndisallowed-tools: Bash\n---\nDo it.' }))).toBe('only Claude Code can apply its disallowed-tools')
})

test('a brief that is handed on for its front matter still shows it, for the gate', async () => {
  const markdown = '---\ndisable-model-invocation: true\nhooks:\n  Stop: []\n---\nDo it.'
  expect(await installedBrief(fake(base({ 'commands/one.md': markdown })).$, ONE)).toMatchObject({ found: 'handOn', markdown })
})

test('a plugin without a manifest has the default folders', async () => {
  const { [MANIFEST]: _, ...files } = base({ 'commands/one.md': 'Do it.' })
  expect(await installedBrief(fake(files).$, ONE)).toMatchObject({ found: 'brief' })
})

test('by its address only a command is found', async () => {
  const skill = { 'skills/one/SKILL.md': 'The skill.' }
  expect(await installedBrief(fake(base({ 'commands/one.md': 'Do it.' })).$, ONE, 'command')).toMatchObject({ found: 'brief' })
  expect(await installedBrief(fake(base(skill)).$, ONE, 'command')).toEqual({ found: 'nothing' })
})

test('a path that leaves the folder is never opened', async () => {
  const outside = { '/secret/one.md': 'SECRET', '/secret/SKILL.md': 'SECRET', [`${ROOT}-2/one.md`]: 'SECRET' }
  const secret = (read: string[]) => read.filter(path => path.includes('secret') || path.includes(`${ROOT}-2`) || path.includes('..'))
  const links = [
    { [`${ROOT}/commands/one.md`]: '/secret/one.md' },
    { [`${ROOT}/commands`]: '/secret' },
    { [`${ROOT}/commands`]: `${ROOT}-2` },
    { [`${ROOT}/skills/one`]: '/secret' },
  ]
  for (const link of links) {
    const { $, read } = fake(base({ ...outside, 'skills/x/SKILL.md': 'No.' }), { links: link })
    expect(await installedBrief($, ONE)).toMatchObject({ found: 'handOn', why: "its file wasn't found" })
    expect(read.filter(path => !path.endsWith('.json') && !path.endsWith('/x/SKILL.md'))).toEqual([])
  }
  for (const path of [['..', '..', 'one'], ['../../one'], ['.', 'one'], ['', 'one'], ['a\\b']]) {
    const { $, read } = fake(base(outside), { names: [`alpha:${path.join(':')}`] })
    expect((await installedBrief($, { plugin: 'alpha', path })).found).toBe('handOn')
    expect(secret(read)).toEqual([])
  }
})

test('a link that stays in the folder is followed, and a linked plugin folder is the plugin', async () => {
  const inside = fake(base({ 'shared/one.md': 'Shared.' }), { links: { [`${ROOT}/commands/one.md`]: `${ROOT}/shared/one.md` } })
  expect(await installedBrief(inside.$, ONE)).toMatchObject({ found: 'brief', markdown: 'Shared.', folder: `${ROOT}/commands` })
  const { [`${ROOT}/x`]: _, ...files } = base({ '/src/alpha/commands/one.md': 'Linked.', '/src/alpha/.claude-plugin/plugin.json': '{"name":"alpha"}' })
  delete files[MANIFEST]
  expect(await installedBrief(fake(files, { links: { [ROOT]: '/src/alpha' } }).$, ONE)).toMatchObject({ found: 'brief', markdown: 'Linked.' })
})

test("includes: inside the plugin's folder only, one level, and the rest is named", async () => {
  const include = (path: string) => `@\${CLAUDE_PLUGIN_ROOT}/${path}`
  const text = ['shared/a.md', '../x/out.md', 'shared/../shared/a.md', 'link.md', 'gone.md', 'shared', './shared/a.md'].map(include).join('\n')
  const { $, read } = fake(
    base({ 'commands/one.md': text, 'shared/a.md': `A\n${include('shared/b.md')}`, 'shared/b.md': 'B', '/secret/s.md': 'SECRET', [`${ROOT}/../x/out.md`]: 'SECRET' }),
    { links: { [`${ROOT}/link.md`]: '/secret/s.md' } },
  )
  const r: any = await installedBrief($, ONE)
  expect([...r.includes]).toEqual([['shared/a.md', `A\n${include('shared/b.md')}`]])
  expect(read.filter(path => !path.endsWith('.json'))).toEqual([`${ROOT}/commands/one.md`, `${ROOT}/shared/a.md`])
  const [line] = render({ name: r.name, at: r.folder }, r.markdown, { args: '', vars: r.vars, includes: r.includes }).split('\n')
  expect(line).toContain(`Left as written: ${include('../x/out.md')}, ${include('shared/../shared/a.md')}, ${include('link.md')} and 3 more, not opened.`)
})

test('a fenced include is not opened', async () => {
  const { $ } = fake(base({ 'commands/one.md': '```\n@${CLAUDE_PLUGIN_ROOT}/a.md\n```', 'a.md': 'A' }))
  expect(((await installedBrief($, ONE)) as any).includes.size).toBe(0)
})
