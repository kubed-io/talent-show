---
type: llm
focus: trace
weight: 1
---

The answer registers an implementation in the other package's pyproject.toml under `[project.entry-points."<the group name>"]`, and says the entry point only exists once that distribution is installed (for example `pip install -e .` in a checkout)
