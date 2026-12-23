---
description: The plan is approved. Read the code agent's skills, then build the first task by subagent-driven development.
---
The plan is approved. First read these skills:

- `skill://superpowers/subagent-driven-development/SKILL.md`
- `skill://superpowers/test-driven-development/SKILL.md`
- `skill://superpowers/receiving-code-review/SKILL.md`
- `skill://superpowers/verification-before-completion/SKILL.md`
- `skill://testing/tdd/tdd/tests.md` and `skill://testing/tdd/tdd/mocking.md`, from the `testing` server: which tests to write. Tests go only at the seams the plan names (see your **Tests** rules)

Then do the plan's first task by subagent-driven development: an implementer subagent, then the spec and code-quality reviewer subagents. A task that touches `docs/superpowers/` is done only when [model-docs](ultrapowers:model-docs)' check prints `ok`.
