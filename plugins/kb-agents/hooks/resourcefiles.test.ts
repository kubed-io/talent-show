import { expect, test } from 'claude-code/testing'
import {
  learnedKeys,
  localPath,
  lookup,
  resourceText,
  resourceUris,
  rewriteCommand,
  servedSchemes,
  topKey,
} from './resourcefiles.ts'

// What this session's servers list, as the mod sees it: kb's skills, n8n's instance context.
const SCHEMES = servedSchemes(['skill://kb/drawio/drawio/SKILL.md', 'n8n://instance/context'])

test('the served schemes are the listed ones and kubed\'s unlisted kinds, never the network or the disk', async () => {
  expect([...SCHEMES].sort()).toEqual(['agent', 'n8n', 'prompt', 'rule', 'skill'])
  expect(servedSchemes(['https://example.com/x', 'file:///etc/passwd']).has('https')).toBe(false)
})

test('a command names resources by URI, prefixed or not, up to a shell delimiter', async () => {
  const command = `python3 skill://drawio/drawio/scripts/check.py a.drawio && cat kb+skill://penpot/x/y.md; jq . n8n://instance/context`
  expect(resourceUris(command, SCHEMES)).toEqual([
    'skill://drawio/drawio/scripts/check.py',
    'kb+skill://penpot/x/y.md',
    'n8n://instance/context',
  ])
  expect(resourceUris('python3 skill://a/b/main.py  # needs skill://a/b/helper.py', SCHEMES)).toEqual([
    'skill://a/b/main.py',
    'skill://a/b/helper.py',
  ])
  expect(resourceUris('ls -la', SCHEMES)).toEqual([])
})

test('a scheme no server serves is left to the command: curl, git, pip and databases keep theirs', async () => {
  const command =
    'curl https://x.io/a && pip install git+https://github.com/a/b && psql postgres://db/x && cat file:///etc/hosts && echo myskill://no'
  expect(resourceUris(command, SCHEMES)).toEqual([])
})

test('a URI in quoted text or a heredoc is text the command passes along, not a file it runs', async () => {
  expect(resourceUris(`gh issue comment 1 --body "read skill://a/b/SKILL.md" && echo 'skill://a/b/x.py'`, SCHEMES)).toEqual([])
  const heredoc = `cat > notes.md <<'EOF'\nsee skill://a/b/SKILL.md\nEOF\npython3 skill://a/b/run.py`
  expect(resourceUris(heredoc, SCHEMES)).toEqual(['skill://a/b/run.py'])
  expect(resourceUris('cat <<-EOF\n\tskill://a/b/x.py\n\tEOF', SCHEMES)).toEqual([])
})

test('a template or a glob is not a file', async () => {
  expect(resourceUris('echo skill://{library}/{+path} skill://a/*.py', SCHEMES)).toEqual([])
})

test('only the URIs a command runs with are swapped for their paths', async () => {
  const command = `python3 skill://a/b/run.py --note "skill://a/b/run.py stays"`
  const paths = new Map([['skill://a/b/run.py', '/s/skill/a/b/run.py']])
  expect(rewriteCommand(command, paths)).toBe(`python3 /s/skill/a/b/run.py --note "skill://a/b/run.py stays"`)
  expect(rewriteCommand('python3 skill://x/y/z.py', paths)).toBe('python3 skill://x/y/z.py')
})

test('a URI maps to the same path below the root, under its scheme, and never leaves it', async () => {
  expect(localPath('/s', 'kb+skill://drawio/drawio/scripts/check.py')).toBe('/s/skill/drawio/drawio/scripts/check.py')
  expect(localPath('/s', 'n8n://instance/context')).toBe('/s/n8n/instance/context')
  expect(() => localPath('/s', 'skill://drawio/../../etc/passwd')).toThrow("doesn't name a file")
  expect(() => localPath('/s', 'skill://drawio/')).toThrow("doesn't name a file")
})

test("a read teaches its folder, its top folder and its scheme, in the URI's own spelling", async () => {
  expect(learnedKeys('kb+skill://drawio/drawio/SKILL.md')).toEqual(['kb+skill://drawio/drawio', 'kb+skill://drawio', 'kb+skill://'])
  expect(learnedKeys('n8n://instance/context')).toEqual(['n8n://instance', 'n8n://'])
  expect(topKey('skill://drawio/drawio/SKILL.md')).toBe('skill://drawio')
  expect(topKey('lucid://readme')).toBe('lucid://')
  const servers = new Map([
    ['skill://drawio', 'kb'],
    ['skill://drawio/drawio', 'drawio'],
    ['n8n://', 'n8n'],
  ])
  expect(lookup(servers, 'skill://drawio/drawio/scripts/check.py')).toBe('drawio')
  expect(lookup(servers, 'skill://drawio/other/x.py')).toBe('kb')
  expect(lookup(servers, 'kb+skill://drawio/drawio/x.py')).toBe(undefined)
  expect(lookup(servers, 'skill://drawiox/a/b')).toBe(undefined)
  expect(lookup(servers, 'n8n://agents/reference')).toBe('n8n')
})

test('a resource read gives its text, and a binary one says why it is refused', async () => {
  expect(resourceText('{"contents":[{"uri":"u","text":"print(1)"}]}', 'u')).toBe('print(1)')
  expect(() => resourceText('{"contents":[{"uri":"u","blob":"AA=="}]}', 'u')).toThrow('is binary')
})
