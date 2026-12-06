---
trigger: model_decision
description: Apply when reading, writing or reviewing an n8n workflow's JSON export, a file with top-level nodes and connections.
---
# n8n workflow JSON

- Prefer the n8n API or MCP tools to editing an export by hand. A hand-edited export is imported and validated before it is trusted.
- `connections` is keyed by node name: renaming a node means renaming it in every connection, as source and as target.
- Keep each node's `id` stable. A new node gets a new UUID.
- Reference a credential by its `id` and `name`. Never put a secret, token or key in a parameter, a header or a Code node.
- Before committing an export, strip what belongs to one instance: `pinData`, `staticData` and `meta.instanceId`.
- An expression keeps its leading `=`: `"={{ $json.id }}"`.
