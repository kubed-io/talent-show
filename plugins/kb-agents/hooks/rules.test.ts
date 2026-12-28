import { expect, test } from 'claude-code/testing'
import {
  alwaysBlocks,
  block,
  folderUris,
  globMatch,
  inMessages,
  matching,
  matchPath,
  offeredRules,
  ruleOf,
  rulesReport,
  sameRule,
  settledAfter,
  touchedPaths,
  type Rule,
} from './rules.ts'

// The live texts and index rows mcp-kb and the grafana server serve (read 2026-12-17). Later
// tests build their rules from these, so they stay whole.
const HOUSE_MD = [
  "---",
  "description: House rules for every change — comments, READMEs, and what never goes in a public repository.",
  "---",
  "# House rules",
  "",
  "- A comment earns its line: it says why, or what the code cannot. It never restates the code, narrates a change or talks to a reviewer.",
  "- A README advertises: what the project is, how to start, and links to the docs. The explaining lives in the docs.",
  "- Never put a hostname, an internal address or a personal name in a public repository: not in code, config, docs, examples, comments or commit messages. Use a placeholder such as `example.com`.",
].join('\n') + '\n'

const YAML_MD = [
  "---",
  "paths: [\"**/*.yaml\", \"**/*.yml\"]",
  "description: How YAML is written — indentation, keys, quotes, comments and long descriptions.",
  "---",
  "# YAML style",
  "",
  "- Indent two spaces. A list's dashes align with its parent key:",
  "  ```yaml",
  "  containers:",
  "  - name: app",
  "    image: app:1.0",
  "  ```",
  "- Keys you choose are lowercase. Keys a schema defines (`apiVersion`) are spelled as the schema spells them.",
  "- Quote a value only when it needs it: it holds a special character (`: `, ` #`, `*`, `{`, `[`, a leading `@`, `&` or `!`), or it starts with a digit (`\"1.10\"`). Otherwise leave it bare.",
  "- Comment a section whose purpose its keys do not make plain.",
  "- A `description` longer than 100 characters is a `|` block, wrapped at 100 columns.",
].join('\n') + '\n'

const KUSTOMIZE_MD = [
  "---",
  "paths: [\"**/kustomization.yaml\"]",
  "description: Kustomize patches are JSON6902 only — never a strategic merge patch.",
  "---",
  "# Kustomize patches: JSON6902 only",
  "",
  "- Patch with JSON6902 operations under `patches:`, each with a `target:`. Never a strategic merge patch, inline or in a file.",
  "- Before changing a list element by index, guard it with `op: test` on a field that identifies it, so the patch fails when the order moves.",
  "- Append to a list with `/-`, never a fixed index.",
  "- To reach an element by its name rather than its position, use `replacements:` with a name selector.",
  "",
  "```yaml",
  "patches:",
  "- target:",
  "    kind: Deployment",
  "    name: app",
  "  patch: |-",
  "    - op: test",
  "      path: /spec/template/spec/containers/0/name",
  "      value: app",
  "    - op: replace",
  "      path: /spec/template/spec/containers/0/image",
  "      value: app:1.1",
  "    - op: add",
  "      path: /spec/template/spec/containers/0/env/-",
  "      value:",
  "        name: LOG_LEVEL",
  "        value: info",
  "```",
].join('\n') + '\n'

const DASHBOARD_MD = [
  "---",
  "paths: [\"**/dashboards/**/*.json\", \"**/grafana/**/*.json\", \"**/dashboard*.json\", \"**/dashboard*.yaml\"]",
  "description: Grafana dashboard JSON — portable datasources, stable uids, no instance details.",
  "---",
  "# Grafana dashboard JSON",
  "",
  "- Leave `id` null. Set `uid` yourself and keep it stable, so links and provisioning survive a re-import.",
  "- Reference a datasource through a `datasource` template variable (`${datasource}`), never a fixed uid.",
  "- Filter with template variables (namespace, job, instance), never a hardcoded host or address.",
  "- Give every panel a unit and a short description.",
  "- Lay panels out on the 24-column `gridPos` grid, related panels grouped in rows.",
  "- Leave `schemaVersion` as Grafana last wrote it.",
].join('\n') + '\n'

const SUPERPOWERS_INDEX = JSON.stringify([
  {
    name: 'superpowers/tidy',
    uri: 'rule://superpowers/tidy',
    description: 'A folder of rules in superpowers/tidy',
    mimeType: 'inode/directory',
  },
])

const HOUSE_ROW = {
  name: 'superpowers_house',
  uri: 'rule://superpowers/tidy/house.md',
  description: 'House rules for every change — comments, READMEs, and what never goes in a public repository.',
  mimeType: 'text/markdown',
  _meta: {
    'io.kubed/rule': {
      name: 'superpowers_house',
      trigger: 'always_on',
      globs: [],
      description: 'House rules for every change — comments, READMEs, and what never goes in a public repository.',
    },
  },
}
const YAML_ROW = {
  name: 'superpowers_yaml-style',
  uri: 'rule://superpowers/tidy/yaml-style.md',
  description: 'How YAML is written — indentation, keys, quotes, comments and long descriptions.',
  mimeType: 'text/markdown',
  _meta: {
    'io.kubed/rule': {
      name: 'superpowers_yaml-style',
      trigger: 'glob',
      globs: ['**/*.yaml', '**/*.yml'],
      description: 'How YAML is written — indentation, keys, quotes, comments and long descriptions.',
    },
  },
}
const KUSTOMIZE_ROW = {
  name: 'superpowers_kustomize-patches',
  uri: 'rule://superpowers/tidy/kustomize-patches.md',
  description: 'Kustomize patches are JSON6902 only — never a strategic merge patch.',
  mimeType: 'text/markdown',
  _meta: {
    'io.kubed/rule': {
      name: 'superpowers_kustomize-patches',
      trigger: 'glob',
      globs: ['**/kustomization.yaml'],
      description: 'Kustomize patches are JSON6902 only — never a strategic merge patch.',
    },
  },
}
const DASHBOARD_ROW = {
  name: 'grafana_dashboard-json',
  uri: 'kb+rule://grafana/grafana-rules/dashboard-json.md',
  description: 'Grafana dashboard JSON — portable datasources, stable uids, no instance details.',
  mimeType: 'text/markdown',
  _meta: {
    'io.kubed/rule': {
      name: 'grafana_dashboard-json',
      trigger: 'glob',
      globs: ['**/dashboards/**/*.json', '**/grafana/**/*.json', '**/dashboard*.json', '**/dashboard*.yaml'],
      description: 'Grafana dashboard JSON — portable datasources, stable uids, no instance details.',
    },
  },
}

const HOUSE_RULE = ruleOf(HOUSE_ROW, 'kb', HOUSE_MD) as Rule
const YAML_RULE = ruleOf(YAML_ROW, 'kb', YAML_MD) as Rule
const KUSTOMIZE_RULE = ruleOf(KUSTOMIZE_ROW, 'kb', KUSTOMIZE_MD) as Rule
export { DASHBOARD_MD, DASHBOARD_ROW, HOUSE_RULE, KUSTOMIZE_RULE, YAML_RULE }

const bytes = (s: string) => new TextEncoder().encode(s).length

test('a folder row points at its own index', () => {
  expect(folderUris(SUPERPOWERS_INDEX)).toEqual(['rule://superpowers/tidy/_index.json'])
})

test('always_on and glob rows become rules; any other trigger is skipped', () => {
  expect(HOUSE_RULE).toMatchObject({ key: 'superpowers_house', server: 'kb', kind: 'always', globs: [] })
  expect(YAML_RULE).toMatchObject({ kind: 'paths', globs: ['**/*.yaml', '**/*.yml'] })
  expect(ruleOf({ ...HOUSE_ROW, _meta: { 'io.kubed/rule': { name: 'x', trigger: 'manual', globs: [] } } }, 'kb', HOUSE_MD)).toEqual({
    skipped: 'x: trigger manual',
  })
})

test('a glob row without globs is skipped; a string glob is one glob', () => {
  const meta = (globs: unknown) => ({ ...YAML_ROW, _meta: { 'io.kubed/rule': { name: 'y', trigger: 'glob', globs } } })
  expect(ruleOf(meta([]), 'kb', YAML_MD)).toEqual({ skipped: 'y: no globs' })
  expect(ruleOf(meta('**/*.md'), 'kb', YAML_MD)).toMatchObject({ globs: ['**/*.md'] })
})

test('the key and description fall back to the row when the meta has none', () => {
  const row = { ...HOUSE_ROW, _meta: { 'io.kubed/rule': { trigger: 'always_on' } } }
  expect(ruleOf(row, 'kb', HOUSE_MD)).toMatchObject({ key: 'superpowers_house', description: HOUSE_ROW.description })
})

test('a name or description that is not a string falls back as if absent', () => {
  const meta = { 'io.kubed/rule': { name: 7, trigger: 'always_on', description: { text: 'x' } } }
  const rule = ruleOf({ ...HOUSE_ROW, _meta: meta } as any, 'kb', HOUSE_MD) as Rule
  expect(rule).toMatchObject({ key: 'superpowers_house', description: HOUSE_ROW.description })
  const bare = ruleOf({ ...HOUSE_ROW, description: 42, _meta: meta } as any, 'kb', HOUSE_MD) as Rule
  expect(bare.description).toBe('')
  expect(block({ ...bare, text: 'x'.repeat(16385) })).toStartWith('rule://superpowers/tidy/house.md: ')
})

test('a block is the rule text under its address, frontmatter stripped', () => {
  expect(block(HOUSE_RULE)).toBe(`Contents of rule://superpowers/tidy/house.md:\n\n${HOUSE_MD.split('---\n')[2].trim()}`)
  expect(block(HOUSE_RULE)).toContain('# House rules\n\n- A comment earns its line')
  expect(block(HOUSE_RULE)).not.toContain('description:')
})

test('past 16 KiB a rule goes in as a pointer line', () => {
  const big = { ...HOUSE_RULE, text: 'x'.repeat(16385) }
  expect(block(big)).toBe(
    'rule://superpowers/tidy/house.md: House rules for every change — comments, READMEs, and what never goes in a public repository. Read it before you start.',
  )
  expect(block({ ...YAML_RULE, text: 'x'.repeat(16385) })).toBe(
    'rule://superpowers/tidy/yaml-style.md: How YAML is written — indentation, keys, quotes, comments and long descriptions. Read it before you change a file it covers.',
  )
  expect(block({ ...HOUSE_RULE, text: 'x'.repeat(16384) })).toStartWith('Contents of ')
})

test('the 16 KiB limit counts UTF-8 bytes, not characters', () => {
  const text = '—'.repeat(5462) // 16386 bytes, 5462 characters
  expect(bytes(text)).toBeGreaterThan(16384)
  expect(block({ ...HOUSE_RULE, text })).toStartWith('rule://')
})

test('always-on blocks past a 16 KiB total become pointers, in name order', () => {
  const rule = (key: string): Rule => ({
    ...HOUSE_RULE,
    key,
    uri: `rule://superpowers/tidy/${key}.md`,
    text: 'y'.repeat(9 * 1024),
  })
  const blocks = alwaysBlocks([rule('b'), rule('a'), { ...YAML_RULE, text: 'ignored' }])
  expect(blocks).toHaveLength(2)
  expect(blocks[0]).toStartWith('Contents of rule://superpowers/tidy/a.md:')
  expect(blocks[1]).toStartWith('rule://superpowers/tidy/b.md: ')
  expect(blocks[1]).toEndWith('Read it before you start.')
})

test('the report counts always-on and by-path rules, then lists what was skipped', () => {
  expect(rulesReport([HOUSE_RULE, YAML_RULE], [])).toBe(
    '2 rules: 1 always on (superpowers_house), 1 by path (superpowers_yaml-style [**/*.yaml, **/*.yml])',
  )
  expect(rulesReport([YAML_RULE, KUSTOMIZE_RULE], ['x: trigger manual', 'y: no globs'])).toBe(
    '2 rules: 0 always on, 2 by path (superpowers_kustomize-patches [**/kustomization.yaml]; superpowers_yaml-style [**/*.yaml, **/*.yml])\nskipped rules: x: trigger manual; y: no globs',
  )
  expect(rulesReport([], [])).toBe('0 rules')
  expect(rulesReport([], ['x: trigger manual'])).toBe('0 rules\nskipped rules: x: trigger manual')
  expect(rulesReport([HOUSE_RULE], [])).toBe('1 rules: 1 always on (superpowers_house), 0 by path')
})

test("kb's globs match as Claude Code matches them", () => {
  expect(globMatch('**/*.yaml', 'a.yaml')).toBe(true) // top level, as the lab showed
  expect(globMatch('**/*.yaml', 'apps/x/y.yaml')).toBe(true)
  expect(globMatch('**/kustomization.yaml', 'apps/x/kustomization.yaml')).toBe(true)
  expect(globMatch('**/dashboards/**/*.json', 'apps/grafana/dashboards/k8s/a.json')).toBe(true)
  expect(globMatch('**/dashboard*.json', 'dashboard-k8s.json')).toBe(true)
  expect(globMatch('**/workflows/**/*.json', 'n8n/workflows/a.json')).toBe(true)
  expect(globMatch('docs/*.json', 'docs/d.json')).toBe(true)
  expect(globMatch('docs/*.json', 'docs/sub/d.json')).toBe(false)
  expect(globMatch('**/*.{txt,ini}', 'e.ini')).toBe(true)
  expect(globMatch('?.yaml', 'a.yaml')).toBe(true)
  expect(globMatch('**/*.yaml', 'a.yaml.bak')).toBe(false)
})

test('the paths a call touched', () => {
  expect(touchedPaths('Read', { file_path: '/w/a.yaml' }, '/w')).toEqual(['/w/a.yaml'])
  expect(touchedPaths('NotebookEdit', { notebook_path: 'n.ipynb' }, '/w')).toEqual(['/w/n.ipynb'])
  expect(touchedPaths('Bash', { command: "cat 'a b.yaml' | jq ." }, '/w')).toEqual(['/w/a b.yaml'])
  expect(touchedPaths('Bash', { command: 'FOO=1 head -1 sub/c.yaml>out' }, '/w')).toEqual(['/w/sub/c.yaml'])
  expect(touchedPaths('Bash', { command: 'cat ../o/x.yaml' }, '/w/p')).toEqual(['/w/o/x.yaml'])
  expect(touchedPaths('Bash', { command: 'curl https://example.com/a.json && cat skill://x/y.md' }, '/w')).toEqual([])
  expect(touchedPaths('Glob', { pattern: '**/*.yaml' }, '/w')).toEqual([])
})

test('inside the root a path matches relative; outside, absolute', () => {
  expect(matchPath('/w', '/w/apps/k.yaml')).toBe('apps/k.yaml')
  expect(matchPath('/w', '/etc/x.yaml')).toBe('/etc/x.yaml')
  expect(
    matching([YAML_RULE, KUSTOMIZE_RULE, HOUSE_RULE], '/w', ['/w/apps/kustomization.yaml', '/w/b.yaml']).map((r) => r.key),
  ).toEqual(['superpowers_kustomize-patches', 'superpowers_yaml-style'])
})

// The engine keeps a context entry whole, after its own line, inside the messages it sends.
const sentWith = (text: string) => [
  { role: 'user', content: [{ type: 'tool_result', content: 'ok' }, { type: 'text', text: `tool.call hook additional context:\n${text}` }] },
]

test('a block is in the messages only as the whole block, however the serializer escapes it', () => {
  const yaml = block(YAML_RULE)
  expect(yaml).toContain('"1.10"')
  expect(inMessages(sentWith(yaml))(yaml)).toBe(true)
  expect(inMessages(sentWith(block(KUSTOMIZE_RULE)))(yaml)).toBe(false)
  // A compaction summary that quotes the rule's words is not the rule.
  expect(inMessages(sentWith(`The user follows these rules:\n${YAML_RULE.text}`))(yaml)).toBe(false)
  expect(inMessages([])(yaml)).toBe(false)
})

test('the messages are serialized once, however many blocks are looked for', () => {
  let serialized = 0
  const messages = { toJSON: () => (serialized++, sentWith(block(YAML_RULE))) }
  const has = inMessages(messages)
  expect([YAML_RULE, KUSTOMIZE_RULE, HOUSE_RULE].map((r) => has(block(r)))).toEqual([true, false, false])
  expect(serialized).toBe(1)
})

// Loads overlap (a server connecting while the start's load runs): rules are loaded only once
// every walk begun so far has ended, the earlier slower one included, a failed one too.
test('settledAfter settles once both walks have ended, and never fails', async () => {
  let endEarlier!: () => void
  let failLater!: (err: Error) => void
  const earlier = new Promise<void>((resolve) => (endEarlier = resolve))
  const later = new Promise<void>((_, reject) => (failLater = reject))
  let settled = false
  const both = settledAfter(earlier, later).then(() => {
    settled = true
  })
  failLater(new Error('reconnecting'))
  for (let i = 0; i < 10; i++) await Promise.resolve()
  expect(settled).toBe(false)
  endEarlier()
  await both
  expect(settled).toBe(true)
})

// A rule of one plugin as two libraries serve it: only the addresses in it differ.
const yamlAt = (server: string, uri: string, skill: string, over: Partial<Rule> = {}): Rule => ({
  key: `${uri.split('/')[2]}_yaml-style`,
  uri,
  server,
  kind: 'paths',
  globs: ['**/*.yaml'],
  description: 'How YAML is written',
  text: `# YAML style\n\n- Block style: [yaml](${skill}).`,
  ...over,
})
const YAML_OWN = yamlAt('coding', 'rule://coding/yaml-style.md', 'skill://coding/yaml/SKILL.md')
const YAML_IN_K8S = yamlAt('kubernetes', 'rule://kubernetes/coding/yaml-style.md', 'skill://kubernetes/coding/yaml/SKILL.md')

test("one plugin's rule served in two libraries is the same rule, whatever its addresses", () => {
  const gateway = yamlAt('g', 'kb+rule://devops/coding/yaml-style.md', 'skill://kb/devops/coding/yaml/SKILL.md')
  expect(sameRule(YAML_OWN, YAML_IN_K8S)).toBe(true)
  expect(sameRule(YAML_IN_K8S, YAML_OWN)).toBe(true)
  expect(sameRule(YAML_IN_K8S, gateway)).toBe(true)
  expect(sameRule(YAML_OWN, gateway)).toBe(true)
  // A library without the plugin a link names leaves the name.
  const named = (r: Rule, link: string) => ({ ...r, text: `${r.text} See [k](${link}).` })
  const inK8s = named(YAML_IN_K8S, 'skill://kubernetes/kustomize/SKILL.md')
  expect(sameRule(named(YAML_OWN, 'kubernetes:kustomize'), inK8s)).toBe(true)
  expect(sameRule(named(YAML_OWN, 'kubernetes:helm'), inK8s)).toBe(false)
})

test('rules that differ in more than their addresses are two rules', () => {
  expect(sameRule(YAML_OWN, { ...YAML_IN_K8S, text: `${YAML_IN_K8S.text}\n- Quotes only when needed.` })).toBe(false)
  expect(sameRule(YAML_OWN, { ...YAML_IN_K8S, globs: ['**/*.yml'] })).toBe(false)
  expect(sameRule(YAML_OWN, { ...YAML_IN_K8S, kind: 'always' })).toBe(false)
  // The same words that link to another skill.
  expect(sameRule(YAML_OWN, { ...YAML_IN_K8S, text: YAML_IN_K8S.text.replace('/yaml/', '/toml/') })).toBe(false)
  // The same words in another plugin's file of that name.
  const other = (ns: string) => yamlAt('s', `rule://${ns}/house.md`, 'skill://shared/style/SKILL.md')
  expect(sameRule(other('one'), other('two'))).toBe(false)
  expect(sameRule(other('one'), other('devops/two'))).toBe(false)
})

test("a rule's main place wins, then the first server; the copies are named", () => {
  const second = { ...YAML_OWN, server: 'coding-too' }
  const { rules, duplicates } = offeredRules([YAML_IN_K8S, YAML_OWN, second, HOUSE_RULE])
  expect(rules.map((r) => `${r.key} ${r.server}`)).toEqual(['coding_yaml-style coding', 'superpowers_house kb'])
  expect(duplicates).toEqual([
    { rule: second, of: YAML_OWN },
    { rule: YAML_IN_K8S, of: YAML_OWN },
  ])
  // One the model already has stays, or it would get the rule twice.
  expect(offeredRules([YAML_IN_K8S, YAML_OWN], (r) => r === YAML_IN_K8S).rules).toEqual([YAML_IN_K8S])
})
