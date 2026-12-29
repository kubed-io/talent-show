import { expect, test } from 'claude-code/testing'
import type { Listed } from './agents.ts'
import { pluginName, qualified, servedSkill, skillAnswer, unknownSkill } from './skills.ts'

test('a qualified name is plugin and skill; anything else is not one', () => {
  expect(qualified('drawio:style')).toEqual({ plugin: 'drawio', skill: 'style' })
  expect(qualified('modeling:uml')).toEqual({ plugin: 'modeling', skill: 'uml' })
  expect(qualified('style')).toBeUndefined()
  expect(qualified('drawio:xml/scripts/check.py')).toBeUndefined()
  expect(qualified('mcp:server:skill')).toBeUndefined()
  expect(qualified(undefined)).toBeUndefined()
})

test("a plugin's name for a prompt may have folders and any letters; a menu name with (MCP) or a tool-style name is none", () => {
  expect(pluginName('selenium-flow:build_flow')).toMatchObject({ form: 'plugin', plugin: 'selenium-flow', path: ['build_flow'] })
  expect(pluginName(' alpha:db:migrate ')).toMatchObject({ name: 'alpha:db:migrate', path: ['db', 'migrate'] })
  for (const name of ['style', 'stand:alpha_one (MCP)', 'mcp__stand__alpha_one', 'alpha:one two', 'alpha:one\nx', undefined]) {
    expect(pluginName(name)).toBeUndefined()
  }
})

test('only Claude Code\'s own "Unknown skill" for that name counts', () => {
  const says = (text: string) => ({ isError: true, text })
  const unknown = '<tool_use_error>Unknown skill: drawio:style</tool_use_error>'
  expect(unknownSkill(says(unknown), 'drawio:style')).toBe(true)
  expect(unknownSkill(says(unknown), 'drawio:xml')).toBe(false)
  expect(unknownSkill({ deny: 'Unknown skill: drawio:style' }, 'drawio:style')).toBe(false)
  expect(unknownSkill({ result: 'Unknown skill: drawio:style' }, 'drawio:style')).toBe(false)
  expect(unknownSkill(undefined, 'drawio:style')).toBe(false)
  for (const other of [
    'Unknown skill: drawio:style', // a hook's own text comes without the tag
    '<tool_use_error>Unknown skill: drawio:style. Ask an administrator.</tool_use_error>',
    'PreToolUse:Skill hook error: Unknown skill: drawio:style',
    'Skill execution blocked by permission rules',
    '<tool_use_error>Skill drawio:style cannot be used with Skill tool due to disable-model-invocation.</tool_use_error>',
    '<tool_use_error>Skill drawio:style is disabled for model invocation in skillOverrides settings</tool_use_error>',
    'On the Team and Enterprise plans, this app uses the skills of an MCP server that it connects to directly only if managed settings turn them on',
  ]) {
    expect([other, unknownSkill(says(other), 'drawio:style')]).toEqual([other, false])
  }
})

test("a plugin's skill is found as its own library and as a folder in another, its own first", () => {
  const rows = (...uris: string[]) => uris.map(uri => ({ uri }))
  const listings: [string, Listed[]][] = [
    ['drawio', rows('skill://kb/drawio/style/SKILL.md', 'skill://kb/drawio/modeling/uml/SKILL.md', 'skill://kb/drawio/style/references/style.md')],
    ['kb', rows('skill://modeling/uml/SKILL.md', 'skill://tidy/house/SKILL.md')],
  ]
  expect(servedSkill(listings, { plugin: 'drawio', skill: 'style' })).toEqual([{ server: 'drawio', uri: 'skill://kb/drawio/style/SKILL.md' }])
  expect(servedSkill(listings, { plugin: 'modeling', skill: 'uml' })).toEqual([
    { server: 'kb', uri: 'skill://modeling/uml/SKILL.md' },
    { server: 'drawio', uri: 'skill://kb/drawio/modeling/uml/SKILL.md' },
  ])
  expect(servedSkill(listings, { plugin: 'drawio', skill: 'xml' })).toEqual([])
  expect(servedSkill([['x', rows('prompt://drawio/style/SKILL.md')]], { plugin: 'drawio', skill: 'style' })).toEqual([])
})

test('a row that names its plugin is found by that name, wherever the library put it', () => {
  // A library's main plugin sits at the library's own name: `ultrapowers` here, not `kit`.
  const listings: [string, Listed[]][] = [
    ['kb', [
      { uri: 'skill://kb/ultrapowers/model-docs/SKILL.md', plugin: 'kit' },
      { uri: 'skill://kb/ultrapowers/superpowers/brainstorming/SKILL.md', plugin: 'superpowers' },
      { uri: 'skill://kb/ultrapowers/model-docs/references/folder-contract.md' },
    ]],
  ]
  expect(servedSkill(listings, { plugin: 'kit', skill: 'model-docs' })).toEqual([
    { server: 'kb', uri: 'skill://kb/ultrapowers/model-docs/SKILL.md' },
  ])
  // The plugin it names is the answer: the path no longer guesses past it.
  expect(servedSkill(listings, { plugin: 'ultrapowers', skill: 'model-docs' })).toEqual([])
  expect(servedSkill(listings, { plugin: 'superpowers', skill: 'brainstorming' })).toEqual([
    { server: 'kb', uri: 'skill://kb/ultrapowers/superpowers/brainstorming/SKILL.md' },
  ])
})

test("a row that names no plugin, from a server older than quick-mcp 0.16, is guessed from its path", () => {
  const listings: [string, Listed[]][] = [
    ['old', [{ uri: 'skill://drawio/style/SKILL.md' }]],
    ['new', [{ uri: 'skill://kb/drawio/style/SKILL.md', plugin: 'drawio' }]],
  ]
  expect(servedSkill(listings, { plugin: 'drawio', skill: 'style' })).toEqual([
    { server: 'old', uri: 'skill://drawio/style/SKILL.md' },
    { server: 'new', uri: 'skill://kb/drawio/style/SKILL.md' },
  ])
})

test('the answer says where the skill came from, then the skill, then any arguments', () => {
  const text = skillAnswer('drawio:style', { server: 'drawio', uri: 'skill://kb/drawio/style/SKILL.md' }, '# Style', 'a page')
  expect(text).toContain('from the drawio MCP server, at skill://kb/drawio/style/SKILL.md')
  expect(text).toContain('\n\n# Style\n\nARGUMENTS: a page')
  expect(skillAnswer('drawio:style', { server: 'drawio', uri: 'u' }, '# Style')).not.toContain('ARGUMENTS')
})
