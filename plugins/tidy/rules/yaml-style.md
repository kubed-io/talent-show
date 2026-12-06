---
trigger: glob
globs: ["**/*.yaml", "**/*.yml"]
description: How YAML is written — indentation, keys, quotes, comments and long descriptions.
---
# YAML style

- Indent two spaces. A list's dashes align with its parent key:
  ```yaml
  containers:
  - name: app
    image: app:1.0
  ```
- Keys you choose are lowercase. Keys a schema defines (`apiVersion`) are spelled as the schema spells them.
- Quote a value only when it needs it: it holds a special character (`: `, ` #`, `*`, `{`, `[`, a leading `@`, `&` or `!`), or it starts with a digit (`"1.10"`). Otherwise leave it bare.
- Comment a section whose purpose its keys do not make plain.
- A `description` longer than 100 characters is a `|` block, wrapped at 100 columns.
