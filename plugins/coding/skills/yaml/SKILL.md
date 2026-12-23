---
name: yaml
description: Use when writing, editing or reviewing any YAML file (config, CI workflow, compose file, Helm values, manifest, frontmatter), or when setting up or fixing yamllint in a repository. Covers flow versus block style, indentation and list dashes, quoting, key case, long descriptions and comments. For Kubernetes manifests and kustomization files, load kubernetes:yaml as well.
---

# YAML

How YAML is written: block style, two-space indents, quotes only where YAML needs them, and a
linter that holds the rest. A repository's own lint config wins over anything here.

This skill owns YAML itself. For Kubernetes manifests and kustomize, the kubernetes plugin's `yaml`
skill (`kubernetes:yaml`) adds what is particular to them.

## The rules

| Rule | Detail |
|---|---|
| Block style | Every map is written one key per line. Never a flow map (`{name: app, port: 80}`); the empty map `{}` is the one exception |
| Two spaces | Two spaces per level, never tabs |
| Dashes at the key | A list's dashes sit in the same column as the key that holds the list, not two spaces in |
| Quote only when needed | Bare by default. Quote a string that holds a special character (`: `, ` #`, a leading `*`, `&`, `!`, `@`, `{` or `[`), starts with a digit (`"1.10"`, `"0755"`), or YAML would read as another type (`"on"`, `"yes"`, `"null"`, `"true"` as text) |
| Booleans | `true` and `false` only. `yes`, `no`, `on` and `off` are booleans to a YAML 1.1 parser and strings to others |
| Keys you choose | Lowercase words, separated by `-` or `_`. A key some schema or tool defines is not yours: spell it as it does. So is a key that names the data's own thing, such as a column called `Time` |
| Long descriptions | A `description` over 100 characters is a `\|` block, wrapped by hand at 100 columns, with a blank line between paragraphs. Never one long quoted line |
| Comments | A `#` comment where a section's purpose isn't plain from its keys: why it is there, not what it says. Two spaces before an inline `#` |

```yaml
name: app
labels: {}
containers:
- name: app
  image: app:1.0
  args:
  - --port=8080
version: "1.10"
enabled: true
mode: "on"
description: |
  A long description is a block, wrapped by hand at 100 columns, so a reader never scrolls
  sideways and a diff shows the sentence that changed.

  A blank line starts a new paragraph.
```

## Linting

Lint with [yamllint](https://github.com/adrienverge/yamllint), configured once in
`.yamllint.yaml` at the repository root. A repository keeps its own config. When a rule is wrong,
change it there, never with a `# yamllint disable` comment in one file.

This config holds the rules above (checked with yamllint 1.38):

```yaml
extends: default

rules:
  # list dashes sit at their parent key's column
  indentation:
    spaces: 2
    indent-sequences: false
    check-multi-line-strings: false
  # block style: a flow map is allowed only when empty
  braces:
    forbid: non-empty
  quoted-strings:
    quote-type: any
    required: only-when-needed
    allow-quoted-quotes: true
  # true and false are the booleans; yes, no, on and off must be quoted to be strings
  truthy:
    allowed-values:
    - "true"
    - "false"
    check-keys: false
  # URLs and queries run long; wrap prose by hand instead
  line-length: disable
  document-start: disable
```

```bash
yamllint .
```

yamllint can't check key case or wrap a long `description`. A repository that wants those
enforced adds a small style check beside it, with its own config, and runs both from one command.

## Common mistakes

| Mistake | Fix |
|---|---|
| A flow map to save lines: `resources: {cpu: 1}` | One key per line. Only `{}` stays inline |
| Dashes indented under their key, as many generators write them | Move them back to the key's column; yamllint's `indent-sequences: false` finds every one |
| Quoting every string "to be safe" | Bare, unless the quote rule above applies. `required: only-when-needed` finds the extra quotes |
| A version or octal mode left bare: `version: 1.10` | Quoted, or the parser reads `1.1` or a number |
| `enabled: yes` | `enabled: true`, or `"yes"` when the value really is text |
| A 300-character `description: "…"` on one line | A `\|` block, wrapped at 100 |
| Silencing one file with `# yamllint disable-line` | Fix the line, or change the rule in `.yamllint.yaml` for every file |
