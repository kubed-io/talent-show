import { expect, test } from 'claude-code/testing'
import { body } from './agents.ts'
import { firstLine } from './names.ts'
import { frontNames, frontValue, handedOn, includePaths, render, type Source, splitWords } from './render.ts'

const INSTALLED: Source = { name: 'alpha:one', at: '/plugins/alpha/commands' }
const LINE = 'Below is the text of alpha:one, which kb-agents has already read from the installed plugin, in /plugins/alpha/commands. Its relative links go from that folder.'

// The brief's text alone, without the line before it.
const filled = (markdown: string, args?: string, more: object = {}) => {
  const text = render(INSTALLED, markdown, { args, ...more })
  return text.slice(text.indexOf('\n\n') + 2)
}

// What Claude Code 2.1.358 made of these two command files: the runs behind CC-10.
const ALL = '---\ndescription: all args\n---\nALL=[$ARGUMENTS] ZERO=[$0] ONE=[$1] FIVE=[$5] IDX=[$ARGUMENTS[1]] ESC=[\\$0]\n'
const NAMED = '---\ndescription: named args\narguments: [issue, branch]\n---\nI=[$issue] B=[$branch] X=[$issues]\n'

test('$ARGUMENTS is all of it as typed, a number is one word, quotes group words', () => {
  expect(filled(ALL, 'one "two three" four')).toBe(
    'ALL=[one "two three" four] ZERO=[one] ONE=[two three] FIVE=[$5] IDX=[two three] ESC=[$0]',
  )
})

test('with nothing given, $ARGUMENTS is empty and a number stays as letters', () => {
  expect(filled(ALL, '')).toBe('ALL=[] ZERO=[$0] ONE=[$1] FIVE=[$5] IDX=[$ARGUMENTS[1]] ESC=[$0]')
})

test('a declared name takes the word at its place, or nothing', () => {
  expect(filled(NAMED, '42')).toBe('I=[42] B=[] X=[$issues]')
  expect(filled(NAMED, '')).toBe('I=[] B=[] X=[$issues]')
  expect(filled('---\narguments:\n  - a\n  - b\n---\nB=[$b]', 'one')).toBe('B=[]')
})

test('arguments that no placeholder takes follow the text', () => {
  expect(filled('---\ndescription: none\n---\nThe code word is PLUM.\n', 'extra words')).toBe('The code word is PLUM.\n\nARGUMENTS: extra words')
  expect(filled('THREE=[$3]', 'one')).toBe('THREE=[$3]\n\nARGUMENTS: one')
  expect(filled('ESC=[\\$0]', 'one')).toBe('ESC=[$0]\n\nARGUMENTS: one')
  expect(filled('Do {{ task }}.', 'one')).toBe('Do {{ task }}.\n\nARGUMENTS: one')
  expect(filled('The code word is PLUM.', '')).toBe('The code word is PLUM.')
})

// Another run, 2.1.358: what stands right beside a placeholder.
const EDGES =
  '---\narguments: [who, who-else]\n---\n' +
  String.raw`EE1=[\\$1] EEE1=[\\\$1] EA=[\$ARGUMENTS] EN=[\$who] EO=[\$other] ST=[$1st] AX=[$ARGUMENTSX] AI=[$ARGUMENTS[0]x] AB=[$ARGUMENTS[x]] W=[$who] WH=[$who-else] WB=[$who[0]] WX=[${'$'}{who}]`

test('only one backslash escapes, and a longer name is another name', () => {
  expect(filled(EDGES, "don't stop now")).toBe(
    String.raw`EE1=[\\stop] EEE1=[\\\$1] EA=[$ARGUMENTS] EN=[$who] EO=[\$other] ST=[$1st] AX=[don't stop nowX] AI=[don'tx] AB=[don't stop now[x]] W=[don't] WH=[stop] WB=[$who[0]] WX=[${'$'}{who}]`,
  )
})

test('words are split as Claude Code splits them', () => {
  expect(splitWords("don't stop now")).toEqual(["don't", 'stop', 'now'])
  expect(splitWords("Bob's and Al's x")).toEqual(['Bobs and Als', 'x'])
  expect(splitWords(String.raw`a\b "c\"d e" f\ g`)).toEqual([String.raw`a\b`, String.raw`c\"d e`, 'f g'])
  expect(splitWords(`a"b c"d 'x y' z`)).toEqual(['ab cd', 'x y', 'z'])
  expect(splitWords('a;b > x # c *.md')).toEqual(['a;b', '>', 'x', '#', 'c', '*.md'])
  expect(splitWords('"" two')).toEqual(['', 'two'])
  expect(splitWords('  ')).toEqual([])
})

test('an argument that looks like a placeholder or a pattern goes in as it is', () => {
  const args = String.raw`$1 $ARGUMENTS $& \$0 C:\dir`
  expect(filled('ALL=[$ARGUMENTS] ZERO=[$0] ONE=[$1] TWO=[$2] THREE=[$3] FOUR=[$4]', args)).toBe(
    String.raw`ALL=[$1 $ARGUMENTS $& \$0 C:\dir] ZERO=[$1] ONE=[$ARGUMENTS] TWO=[$&] THREE=[\$0] FOUR=[C:\dir]`,
  )
  expect(filled('No placeholder.', args)).toBe(`No placeholder.\n\nARGUMENTS: ${args}`)
  expect(filled('---\narguments: a\n---\nA=[$a]', '$a')).toBe('A=[$a]')
})

test('a text that its server filled in is left alone', () => {
  expect(filled('The task: $1 costs \\$5, $ARGUMENTS')).toBe('The task: $1 costs \\$5, $ARGUMENTS')
})

test('the four variables are filled in, any other stays, and so does one without a value', () => {
  const vars = { CLAUDE_PLUGIN_ROOT: '/plugins/alpha', CLAUDE_PROJECT_DIR: '/w', CLAUDE_SESSION_ID: 's1' }
  const text = 'R=${CLAUDE_PLUGIN_ROOT}/x P=${CLAUDE_PROJECT_DIR} S=${CLAUDE_SESSION_ID} K=${CLAUDE_SKILL_DIR} D=${CLAUDE_PLUGIN_DATA} H=${HOME} $HOME'
  expect(filled(text, '', { vars })).toBe(
    'R=/plugins/alpha/x P=/w S=s1 K=${CLAUDE_SKILL_DIR} D=${CLAUDE_PLUGIN_DATA} H=${HOME} $HOME',
  )
  expect(filled('K=${CLAUDE_SKILL_DIR}', '', { vars: { CLAUDE_SKILL_DIR: '/plugins/$&/s' } })).toBe('K=/plugins/$&/s')
  // As Claude Code does, in the arguments too.
  expect(filled('ALL=[$ARGUMENTS]', '${CLAUDE_PLUGIN_ROOT}/x', { vars })).toBe('ALL=[/plugins/alpha/x]')
})

test("the caller's lines follow the text and nothing in them is filled in", () => {
  const rest = 'Look at $1 in ${CLAUDE_PLUGIN_ROOT}.'
  const vars = { CLAUDE_PLUGIN_ROOT: '/plugins/alpha' }
  expect(render(INSTALLED, 'Do $0.', { args: 'it', rest, vars })).toBe(`${LINE}\n\nDo it.\n\n${rest}`)
  expect(render(INSTALLED, 'Do it.', { args: 'now', rest })).toBe(`${LINE}\n\nDo it.\n\nARGUMENTS: now\n\n${rest}`)
})

test('the line before the text says who read it, what it is and where its links go from', () => {
  expect(render(INSTALLED, 'Text.')).toBe(`${LINE}\n\nText.`)
  expect(render({ ...INSTALLED, also: 'beta' }, 'Text.')).toBe(`${LINE} The beta server has one too.\n\nText.`)
  expect(render({ name: 'alpha:one', server: 'beta', at: 'kb+prompt://alpha/one.md' }, 'Text.')).toBe(
    'Below is the text of alpha:one, which kb-agents has already read from the beta MCP server, at kb+prompt://alpha/one.md. Its relative links go from that address.\n\nText.',
  )
  // Asked for by its address, it isn't named twice.
  expect(render({ name: 'prompt://alpha/one.md', server: 'beta', at: 'prompt://alpha/one.md' }, 'Text.')).toBe(
    'Below is the text of prompt://alpha/one.md, which kb-agents has already read from the beta MCP server. Its relative links go from that address.\n\nText.',
  )
})

test('shell lines stay, inline and fenced, and the line before the text counts them', () => {
  const text = ['Out: !`echo RAN`, and KEY=!`no`', '!`git status`', '```!', 'node --version', 'x !`y`', '```', '```sh', 'ls', '```'].join('\n')
  expect(render(INSTALLED, text, { args: '' })).toBe(`${LINE} Left as written: 3 shell lines, not run.\n\n${text}`)
  expect(render(INSTALLED, 'Diff: !`git diff $0`', { args: 'main' })).toBe(
    `${LINE} Left as written: 1 shell line, not run.\n\nDiff: !\`git diff main\``,
  )
})

test("a shell line in an argument isn't the brief's", () => {
  expect(render(INSTALLED, 'Do $ARGUMENTS', { args: '!`id`' })).toBe(`${LINE}\n\nDo !\`id\``)
})

test('an include line is followed by its file, with nothing in that filled in', () => {
  const text = 'Before $0.\n@${CLAUDE_PLUGIN_ROOT}/shared/one.md\n\nThe task: $ARGUMENTS'
  const one = '---\ndescription: d\n---\nONE $0 $ARGUMENTS ${CLAUDE_PLUGIN_ROOT} !`id`\n@${CLAUDE_PLUGIN_ROOT}/shared/two.md\n'
  const includes = new Map([['shared/one.md', one]])
  expect(render(INSTALLED, text, { args: 'it', vars: { CLAUDE_PLUGIN_ROOT: '/plugins/alpha' }, includes })).toBe(
    [
      LINE,
      '',
      'Before it.',
      '@/plugins/alpha/shared/one.md',
      'ONE $0 $ARGUMENTS ${CLAUDE_PLUGIN_ROOT} !`id`',
      '@${CLAUDE_PLUGIN_ROOT}/shared/two.md',
      '',
      'The task: it',
    ].join('\n'),
  )
})

test('arguments follow a brief that is only an include', () => {
  const includes = new Map([['one.md', 'ONE $ARGUMENTS']])
  expect(filled('@${CLAUDE_PLUGIN_ROOT}/one.md', 'it', { includes })).toBe('@${CLAUDE_PLUGIN_ROOT}/one.md\nONE $ARGUMENTS\n\nARGUMENTS: it')
})

test('an include that was not opened is named', () => {
  const left = (text: string) => /Left as written: (.*), not opened\./.exec(render(INSTALLED, text).split('\n')[0]!)?.[1]
  expect(left('@${CLAUDE_PLUGIN_ROOT}/gone.md')).toBe('@${CLAUDE_PLUGIN_ROOT}/gone.md')
  expect(left('Read @notes/a.md, then @b.md.')).toBe('@notes/a.md and @b.md')
  expect(left('```\n@${CLAUDE_PLUGIN_ROOT}/a.md\n```')).toBe('@${CLAUDE_PLUGIN_ROOT}/a.md')
  expect(left('@a.md @b.md @c.md @d.md @e.md @a.md')).toBe('@a.md, @b.md, @c.md and 2 more')
  for (const text of ['Ask @someone.', 'me@example.com', '`@a.md`', '```py\n@pytest.fixture\n```', '@agent-alpha:one']) {
    expect(left(text), text).toBeUndefined()
  }
  expect(render(INSTALLED, '!`id`\n@a.md').split('\n')[0]).toBe(`${LINE} Left as written: 1 shell line, not run; @a.md, not opened.`)
})

test('include lines: alone on the line, outside a fence, by their path in the plugin', () => {
  const text = [
    '---', 'x: "@${CLAUDE_PLUGIN_ROOT}/front.md"', '---',
    '@${CLAUDE_PLUGIN_ROOT}/a.md', '  @${CLAUDE_PLUGIN_ROOT}/b/c.md  ',
    'See @${CLAUDE_PLUGIN_ROOT}/mid.md', '~~~~', '```', '@${CLAUDE_PLUGIN_ROOT}/fenced.md', '~~~', '~~~~',
    '@${CLAUDE_SKILL_DIR}/skill.md', '@/abs.md', '@${CLAUDE_PLUGIN_ROOT}/a.md',
  ]
  expect(includePaths(text.join('\r\n'))).toEqual(['a.md', 'b/c.md'])
})

test('front matter: a value, a list either way, a key that opens a block', () => {
  const text = '---\nname: "one"\nflag: true # why\narguments: issue branch\nlist: [a, "b c"]\nblock:\n- a\n- b\nhooks:\n  Stop: []\n---\nname: two'
  expect(frontValue(text, 'name')).toBe('one')
  expect(frontValue(text, 'flag')).toBe('true')
  expect(frontValue(text, 'list')).toEqual(['a', 'b c'])
  expect(frontValue(text, 'block')).toEqual(['a', 'b'])
  expect(frontValue(text, 'hooks')).toEqual([])
  expect(frontValue(text, 'Stop')).toBeUndefined()
  expect(frontValue('name: two', 'name')).toBeUndefined()
  expect(frontValue(text.replaceAll('\n', '\r\n'), 'block')).toEqual(['a', 'b'])
  expect(frontNames(text)).toEqual(['issue', 'branch'])
  expect(body(text)).toBe('name: two')
})

test('handed on: the line as written, then how to load it', () => {
  expect(handedOn(firstLine('/alpha:one docs/x\nThe rest.')!, 'alpha:one', "its plugin's folder isn't known")).toBe(
    "/alpha:one docs/x\nkb-agents left that line as it is, since its plugin's folder isn't known: load alpha:one with the " +
      'Skill tool, with the rest of the line as its arguments.\n\nThe rest.',
  )
  expect(handedOn(firstLine('alpha:one')!, 'alpha:one', 'it has hooks')).toBe(
    'alpha:one\nkb-agents left that line as it is, since it has hooks: load alpha:one with the Skill tool.',
  )
})
