---
paths: ["**/*.yaml", "**/*.yml"]
description: How YAML is written — load the yaml skill before changing a YAML file.
---
# YAML style

- Block style, two-space indents, list dashes at their key's column, quotes only when needed, a
  long `description` as a `|` block. The rules, an example and the yamllint config:
  [yaml](coding:yaml).
- A Kubernetes manifest or `kustomization.yaml` also takes the kubernetes plugin's `yaml` skill.
