---
name: yaml
description: Use when writing, editing or reviewing Kubernetes manifests or a kustomization.yaml - adding or changing a resource, a kustomize component or a patch, changing one field of a resource that a chart or base renders, or reading a kustomize app to learn what it deploys. Covers API field names, kustomize layout and components, JSON6902 patches, and replacements. Always before writing anything under `patches:`.
---

# Kubernetes manifests

Manifests are a language on top of YAML: the API's schema decides the keys, kustomize decides the
layout, and every patch is JSON6902. YAML itself, from indents to quoting and linting, is in
[coding:yaml](coding:yaml); load it too.

## Keys are the schema's

Spell every key as the API spells it: `apiVersion`, `matchLabels`, `imagePullPolicy`,
`fieldPath`. The lowercase rule for keys you choose doesn't reach them. Keys under `labels`,
`annotations` and a ConfigMap's `data` are yours again.

Look a field up rather than guess it: `kubectl explain deployment.spec.template.spec.containers`,
which works for a custom resource too once its CRD is installed. kustomize builds a misspelt key
without a word.

## Kustomize layout

- An app is a folder with a `kustomization.yaml`. It is the map: read it first to learn what the
  app deploys and how.
- `resources:` lists the base. `components:` lists optional features, each a folder of its own
  with `kind: Component` (`kustomize.config.k8s.io/v1alpha1`) that adds resources and patches.
  An app turns a feature on by listing it.
- A resource or component commented out in `kustomization.yaml` is not deployed. Its files are
  inert: ignore them when working out what runs.
- Build before and after every change and diff the two: `kubectl kustomize <dir>` or
  `kustomize build <dir>`. A patch that builds is not yet a patch that is right.

## Patches: JSON6902 only

Never a strategic merge patch: not `patchesStrategicMerge`, which is deprecated, and not an inline
merge patch under `patches:`. A merge patch merges lists by key and can reorder or rewrite a list
you don't own, so a one-field edit changes the shape of the whole list. If a JSON6902 patch looks
like it would be cleaner as a merge patch, that thought is the bug.

Each patch goes under `patches:` with a `target:`, and its operations in a `patch: |-` block.

| To | Write |
|---|---|
| Change a list element by index | `op: test` first, on a field that identifies the element, then the change. When the order moves, the build fails instead of editing a neighbour |
| Change a field | `op: replace` |
| Delete a field | `op: remove`, or `op: replace` on the whole element with the object you want |
| Append to a list | `op: add` with `-` as the index: `/spec/template/spec/containers/0/env/-` |
| Add a key | `op: add`. kustomize creates a missing parent map on the way |
| Reach a key with `/` in it | `~1` for `/` and `~0` for `~`: `/metadata/annotations/example.com~1owner` |

```yaml
patches:
- target:
    kind: Deployment
    name: app
  patch: |-
    - op: test
      path: /spec/template/spec/containers/1/name
      value: app
    - op: remove
      path: /spec/template/spec/containers/1/env/0/valueFrom
    - op: add
      path: /spec/template/spec/containers/1/env/0/value
      value: batch
    - op: add
      path: /spec/template/spec/containers/1/env/-
      value:
        name: LOG_LEVEL
        value: info
```

## Edits by name: `replacements:`

To set a list element by its name rather than its position, use `replacements:`, which is not a
patch. It copies a value from one resource into others, and its field paths take a `[name=x]`
selector. It can't delete a field: that is `op: remove`.

```yaml
replacements:
- source:
    kind: ConfigMap
    name: app-config
    fieldPath: data.image
  targets:
  - select:
      kind: Deployment
      name: app
    fieldPaths:
    - spec.template.spec.containers.[name=app].image
```

Both examples were built with kustomize 5.8.

## Common mistakes

| Mistake | Fix |
|---|---|
| A merge patch "just for this one field" | JSON6902, with an `op: test` guard if it indexes a list |
| Patching `containers/0` with no guard | `op: test` on `containers/0/name` first |
| A fixed index to append: `env/3` | `env/-` |
| A camelCase key "fixed" to lowercase, or a guessed field name | The schema's spelling, checked with `kubectl explain` |
| Reading a commented-out component's files as live | Only what `kustomization.yaml` lists is deployed |
| Trusting a patch because the build passed | Diff the rendered output before and after |
