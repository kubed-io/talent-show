---
paths: ["**/kustomization.yaml"]
description: Kustomize patches are JSON6902 only — never a strategic merge patch.
---
# Kustomize patches: JSON6902 only

- Every patch is JSON6902 under `patches:` with a `target:`. Never a strategic merge patch, inline
  or in a file. Guard an indexed list edit with `op: test`, append with `/-`, and reach an element
  by name with `replacements:`.
- The operations, examples and kustomize layout: [yaml](kubernetes:yaml).
