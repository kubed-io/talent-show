import { expect, test } from 'claude-code/testing'
import { qualified, servedSkill, skillAnswer, unknownSkill } from './skills.ts'

test('a qualified name is plugin and skill; anything else is not one', () => {
  expect(qualified('drawio:style')).toEqual({ plugin: 'drawio', skill: 'style' })
  expect(qualified('modeling:uml')).toEqual({ plugin: 'modeling', skill: 'uml' })
  expect(qualified('style')).toBeUndefined()
  expect(qualified('drawio:xml/scripts/check.py')).toBeUndefined()
  expect(qualified('mcp:server:skill')).toBeUndefined()
  expect(qualified(undefined)).toBeUndefined()
})

test('only an unknown name counts; a refusal does not', () => {
  expect(unknownSkill({ isError: true, text: '<tool_use_error>Unknown skill: drawio:style</tool_use_error>' })).toBe(true)
  expect(unknownSkill({ deny: 'Unknown skill: drawio:style' })).toBe(true)
  expect(unknownSkill({ deny: 'Permission to use Skill denied' })).toBe(false)
  expect(unknownSkill({ result: 'Launching skill: drawio:style' })).toBe(false)
})

test("a plugin's skill is found as its own library and as a folder in another, its own first", () => {
  const listings: [string, string[]][] = [
    ['drawio', ['skill://kb/drawio/style/SKILL.md', 'skill://kb/drawio/modeling/uml/SKILL.md', 'skill://kb/drawio/style/references/style.md']],
    ['kb', ['skill://modeling/uml/SKILL.md', 'skill://tidy/house/SKILL.md']],
  ]
  expect(servedSkill(listings, { plugin: 'drawio', skill: 'style' })).toEqual([{ server: 'drawio', uri: 'skill://kb/drawio/style/SKILL.md' }])
  expect(servedSkill(listings, { plugin: 'modeling', skill: 'uml' })).toEqual([
    { server: 'kb', uri: 'skill://modeling/uml/SKILL.md' },
    { server: 'drawio', uri: 'skill://kb/drawio/modeling/uml/SKILL.md' },
  ])
  expect(servedSkill(listings, { plugin: 'drawio', skill: 'xml' })).toEqual([])
  expect(servedSkill([['x', ['prompt://drawio/style/SKILL.md']]], { plugin: 'drawio', skill: 'style' })).toEqual([])
})

test('the answer says where the skill came from, then the skill, then any arguments', () => {
  const text = skillAnswer('drawio:style', { server: 'drawio', uri: 'skill://kb/drawio/style/SKILL.md' }, '# Style', 'a page')
  expect(text).toContain('from the drawio MCP server, at skill://kb/drawio/style/SKILL.md')
  expect(text).toContain('\n\n# Style\n\nARGUMENTS: a page')
  expect(skillAnswer('drawio:style', { server: 'drawio', uri: 'u' }, '# Style')).not.toContain('ARGUMENTS')
})
