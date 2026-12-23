---
paths:
- "plugins/**/*.md"
description: "A plugin's markdown: how one skill links to another."
---
# Links in a plugin

- A skill's own file: a relative link. Another skill: by name, `[style](drawio:style)`. A file of another skill: its name and the path, `[use cases](modeling:uml/references/use-case.md)`. Never a `skill://` address: it is right in one library only, and nowhere when installed.
- The rest, and what works installed and served: [Links between skills](../../plugins/kubed-harness/skills/providers/claude/references/plugins.md#links-between-skills).
