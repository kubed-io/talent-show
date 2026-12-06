---
trigger: glob
globs: ["**/kustomization.yaml"]
description: Kustomize patches are JSON6902 only — never a strategic merge patch.
---
# Kustomize patches: JSON6902 only

- Patch with JSON6902 operations under `patches:`, each with a `target:`. Never a strategic merge patch, inline or in a file.
- Before changing a list element by index, guard it with `op: test` on a field that identifies it, so the patch fails when the order moves.
- Append to a list with `/-`, never a fixed index.
- To reach an element by its name rather than its position, use `replacements:` with a name selector.

```yaml
patches:
- target:
    kind: Deployment
    name: app
  patch: |-
    - op: test
      path: /spec/template/spec/containers/0/name
      value: app
    - op: replace
      path: /spec/template/spec/containers/0/image
      value: app:1.1
    - op: add
      path: /spec/template/spec/containers/0/env/-
      value:
        name: LOG_LEVEL
        value: info
```
