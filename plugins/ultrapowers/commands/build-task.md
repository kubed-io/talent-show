---
description: The plan was approved, or the last build push landed. Build the plan's next task by subagent-driven development.
---
The plan was approved, or your last build push landed. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/subagent-driven-development/SKILL.md`
- `skill://ultrapowers/superpowers/test-driven-development/SKILL.md`
- `skill://ultrapowers/superpowers/verification-before-completion/SKILL.md`
- `skill://testing/tdd/tdd/tests.md` and `skill://testing/tdd/tdd/mocking.md`, from the `testing` server: which tests to write. Tests go only at the seams the plan names (see your **Tests** rules)

Check the branch's log against the plan, then build the first task the branch does not have, by subagent-driven development: an implementer subagent, then the spec and code-quality reviewer subagents. A task that touches `docs/superpowers/` is done only when [model-docs](ultrapowers:model-docs)' check prints `ok`. After the plan's last task, do the whole-branch review in the same turn.

Done is your output: `commit_message` for this turn's changes, and `status`. `working`: plan tasks are left, and the next turn builds the next one. `ready`: every task of the plan is done. `stuck`: this task cannot be built without Dr K, and `open_questions` says why.
