import { expect, test } from 'claude-code/testing'
import { allowed, allowedSkill, briefNames, closedToModel, coversServer, denied, mcpForms, promptNames, Refused, refusedLine, verdictRefusal } from './gate.ts'

const ALLOW = { decision: 'allow' }
// What Claude Code says of any name it doesn't know, with no rule about it (2.1.358).
const UNKNOWN = { decision: 'ask', reason: 'Execute skill: alpha:one' }

test('a verdict refuses for a deny, and for an ask that a rule or a hook makes', () => {
  expect(verdictRefusal(ALLOW)).toBeUndefined()
  expect(verdictRefusal(UNKNOWN)).toBeUndefined()
  expect(verdictRefusal({ decision: 'deny', reason: 'blocked', rule: 'Skill(alpha:one)' })).toEqual({
    kind: 'deny',
    why: 'the permission rule Skill(alpha:one) denies it',
  })
  expect(verdictRefusal({ decision: 'deny', reason: 'not on\nthis machine' })).toEqual({ kind: 'deny', why: 'it was denied: not on this machine' })
  expect(verdictRefusal({ decision: 'ask', rule: 'Skill' })).toEqual({ kind: 'ask', why: 'the permission rule Skill asks first' })
  expect(verdictRefusal({ decision: 'ask', plugin: 'guard' })).toEqual({ kind: 'ask', why: 'the guard plugin asks first' })
})

test('an answer that is no verdict refuses: the check failed', () => {
  for (const broken of [undefined, null, {}, { decision: 'maybe' }, { deny: 'no' }]) {
    expect(verdictRefusal(broken)?.kind).toBe('unread')
  }
})

test('a rule covers a server by its name, its pattern or a wider one, and no other server', () => {
  for (const rule of ['mcp__beta', 'mcp__beta__*', 'mcp__*', '*', 'mcp__be*', 'Skill(mcp__beta__*)', 'Skill(mcp__beta)', ' mcp__beta ']) {
    expect([rule, coversServer(rule, 'beta')]).toEqual([rule, true])
  }
  for (const rule of ['mcp__gamma', 'mcp__beta2', 'mcp__beta__list', 'mcp__beta__get_*', 'mcp__*__read', 'Skill(mcp__gamma__*)', 'Skill(beta:one)', 'Skill', 'Bash(mcp__beta)']) {
    expect([rule, coversServer(rule, 'beta')]).toEqual([rule, false])
  }
  // As Claude Code writes a server's name in a rule.
  expect(coversServer('mcp__claude_ai_My_Docs__*', 'claude.ai My Docs')).toBe(true)
  // A bare deny rule for `reports` covers `reports__v2` too (docs, permissions).
  expect(coversServer('mcp__reports', 'reports__v2')).toBe(true)
})

test('a brief is denied by a verdict on its name or its read, or by a rule for its server', () => {
  const brief = { name: 'alpha:one', server: 'beta' }
  expect(denied([UNKNOWN, ALLOW], undefined, brief)).toBeUndefined()
  expect(denied([UNKNOWN, ALLOW], { allow: ['mcp__beta'] }, brief)).toBeUndefined()
  for (const rule of ['Skill', 'Skill(alpha:one)', 'ReadMcpResourceTool']) {
    expect(denied([UNKNOWN, { decision: 'deny', rule }], {}, brief)?.why).toBe(`the permission rule ${rule} denies it`)
  }
  for (const rule of ['Skill(mcp__beta__*)', 'mcp__beta', 'mcp__beta__*']) {
    const skill = brief.name
    expect(denied([UNKNOWN], { deny: ['Bash', rule] }, brief)).toEqual({ kind: 'deny', why: `the permission rule ${rule} denies it`, skill })
    expect(denied([UNKNOWN], { ask: [rule] }, brief)).toEqual({ kind: 'ask', why: `the permission rule ${rule} asks first`, skill })
  }
  expect(denied([UNKNOWN], { deny: ['mcp__gamma', 'Skill(mcp__gamma__*)'], ask: ['mcp__gamma'] }, brief)).toBeUndefined()
  // Found by its address, a brief isn't covered by its server's rules: they leave reads alone.
  expect(denied([ALLOW], { deny: ['mcp__beta'] }, { name: 'alpha:one' })).toBeUndefined()
})

test('a deny comes before an ask, and rules that are no list refuse', () => {
  const asks = { decision: 'ask', rule: 'Skill' }
  const denies = { decision: 'deny', rule: 'ReadMcpResourceTool' }
  expect(denied([asks, denies], {}, {})?.kind).toBe('deny')
  expect(denied([asks], { deny: ['mcp__beta'] }, { server: 'beta' })?.kind).toBe('deny')
  for (const broken of ['Skill', { deny: 'mcp__beta' }, { ask: [1] }, null]) {
    expect(denied([ALLOW], broken, { server: 'beta' })?.kind).toBe('unread')
  }
})

test("a brief's names are the ones a Skill rule could give it", () => {
  expect(briefNames('skill://beta/style/SKILL.md')).toEqual(['beta:style'])
  expect(briefNames('skill://kb/drawio/style/SKILL.md')).toEqual(['kb:drawio:style', 'kb:style', 'drawio:style'])
  expect(briefNames('skill://kb/tools/style/SKILL.md', { plugin: 'kit', server: 'docs' })).toEqual([
    'kb:tools:style', 'kb:style', 'tools:style', 'kit:style', 'docs:style',
  ])
  expect(briefNames('prompt://beta/one.md')).toEqual(['beta:one'])
  expect(briefNames('kb+prompt://alpha/db/migrate.md')).toEqual(['alpha:db:migrate', 'alpha:migrate', 'db:migrate'])
  expect(briefNames('prompt://beta/one.md?arguments=x')).toEqual(['beta:one'])
})

test('another spelling of an address has the same names', () => {
  for (const uri of ['skill://beta/%73tyle/SKILL.md', 'skill://beta/x/../style/SKILL.md', 'skill://beta//./style/SKILL.md']) {
    expect([uri, briefNames(uri)]).toEqual([uri, ['beta:style']])
  }
  expect(briefNames('prompt://BETA/one.md')).toEqual(['BETA:one', 'beta:one'])
})

test('a file beside a skill, an index and other resources are no briefs', () => {
  for (const uri of ['skill://beta/style/references/x.md', 'prompt://beta/_index.json', 'prompt://beta/_index.md', 'agent://beta/helper.md', 'n8n://x/y', 'rule://beta/house.md']) {
    expect([uri, briefNames(uri, { plugin: 'p', server: 's' })]).toEqual([uri, []])
  }
})

test('front matter closes a brief to the model; the same words in its text do not', () => {
  for (const line of ['disable-model-invocation: true', "disable-model-invocation: 'true'", 'disable-model-invocation: True # people only', '"disable-model-invocation": true']) {
    expect([line, closedToModel(`---\nname: one\n${line}\n---\nText`)]).toEqual([line, true])
  }
  expect(closedToModel('---\r\ndisable-model-invocation: true\r\n---\r\nText')).toBe(true)
  expect(closedToModel('---\ndisable-model-invocation: false\n---\nText')).toBe(false)
  expect(closedToModel('---\nname: one\n---\ndisable-model-invocation: true')).toBe(false)
  expect(closedToModel('disable-model-invocation: true')).toBe(false)
})

test('a refusal is one line, and an ask says that nobody can be asked', () => {
  expect(refusedLine('read x://y', { kind: 'deny', why: 'the permission rule R denies it' })).toBe("kb-agents didn't read x://y: the permission rule R denies it")
  expect(refusedLine('read x://y', { kind: 'ask', why: 'the permission rule R asks first' })).toBe(
    "kb-agents didn't read x://y: the permission rule R asks first, and kb-agents can't ask here",
  )
})

// The engine's `$` as far as the gate uses it. `check` and `read` throw what they are given.
const session = (check: unknown, permissions?: unknown) => {
  const answer = (x: unknown) => (x instanceof Error ? Promise.reject(x) : Promise.resolve(x))
  return { tool: { check: () => answer(check) }, settings: { read: () => answer(permissions) } }
}
const outcome = (p: Promise<void>) => p.then(() => 'allowed', err => (err instanceof Refused ? err.message : `threw: ${err.message}`))
const NO_TOOL = new Error('$.tool.check: no tool named "Skill" in this session')

test('a check that fails refuses; a tool the session lacks is no refusal', async () => {
  expect(await outcome(allowed(session(ALLOW), 'ReadMcpResourceTool', {}))).toBe('allowed')
  expect(await outcome(allowed(session(new Error('worker gone')), 'ReadMcpResourceTool', {}))).toBe("the permission rules couldn't be checked (worker gone)")
  expect(await outcome(allowed(session(NO_TOOL), 'ReadMcpResourceTool', {}))).toBe(`threw: ${NO_TOOL.message}`)
  expect(await outcome(allowedSkill(session(new Error('worker gone')), ['alpha:one']))).toBe("the permission rules couldn't be checked (worker gone)")
})

test('settings that fail to read refuse a brief found by name', async () => {
  const failed = session(UNKNOWN, new Error('no settings'))
  expect(await outcome(allowedSkill(failed, ['alpha:one'], undefined, 'beta'))).toBe("the permission rules couldn't be checked (no settings)")
  expect(await outcome(allowedSkill(failed, ['alpha:one']))).toBe('allowed')
})

test('without the Skill tool, a rule for it refuses and no rule does not', async () => {
  expect(await outcome(allowedSkill(session(NO_TOOL), ['alpha:one']))).toBe('allowed')
  expect(await outcome(allowedSkill(session(NO_TOOL, { deny: ['Bash'] }), ['alpha:one']))).toBe('allowed')
  expect(await outcome(allowedSkill(session(NO_TOOL, { deny: ['Skill(alpha:one)'] }), ['alpha:one']))).toContain('no Skill tool to check Skill(alpha:one) with')
})

test("a served prompt's names: the menu's and the tool-style one, by its MCP name", () => {
  expect(mcpForms('my server', 'alpha_one')).toEqual(['my server:alpha_one', 'my server:alpha_one (MCP)', 'mcp__my_server__alpha_one'])
  // Where its index doesn't say, its address does: a server names a prompt by its library and its path.
  expect(promptNames('prompt://alpha/one.md')).toEqual(['alpha_one', 'one'])
  expect(promptNames('prompt://beta/alpha/one.md?arguments=x')).toEqual(['beta_alpha_one', 'beta_one', 'one', 'beta_one@alpha'])
  expect(promptNames('kb+prompt://alpha/one.md')).toEqual(['alpha_one', 'one', 'kb_alpha_one', 'kb_one'])
  expect(promptNames('skill://alpha/one/SKILL.md')).toEqual([])
})

test("an ask rule for one skill is read from the settings: the check doesn't report it", async () => {
  const says = (ask: string[], name = 'alpha:one') => outcome(allowedSkill(session(UNKNOWN, { ask }), [name]))
  for (const rule of ['Skill(alpha:one)', 'Skill(alpha:one *)', 'Skill(alpha *)', 'Skill(skill:alpha:one)', ' Skill(alpha:one) ']) {
    expect([rule, await says([rule])]).toEqual([rule, `the permission rule ${rule.trim()} asks first`])
  }
  for (const rule of ['Skill(alpha:two)', 'Skill(alp *)', 'Skill(alpha)', 'Bash(alpha:one)']) {
    expect([rule, await says([rule])]).toEqual([rule, 'allowed'])
  }
  expect(await outcome(allowedSkill(session({ decision: 'deny', rule: 'Skill' }, { ask: ['Skill(alpha:one)'] }), ['alpha:one']))).toBe('the permission rule Skill denies it')
})
