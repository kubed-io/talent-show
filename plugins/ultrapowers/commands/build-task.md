---
description: The plan was approved, or the last build turn's commit landed. Build the plan's next task by subagent-driven development.
---
The plan was approved, or the commit of your last build turn landed. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/subagent-driven-development/SKILL.md`
- `skill://ultrapowers/superpowers/test-driven-development/SKILL.md`
- `skill://ultrapowers/superpowers/verification-before-completion/SKILL.md`
- `skill://testing/tdd/tdd/tests.md` and `skill://testing/tdd/tdd/mocking.md`, from the `testing` server: which tests to write. Tests go only at the seams the plan names (see your **Tests** rules)

The plan is the file the plan turn added on this branch, in `docs/superpowers/plans/` unless the repository's AGENTS.md keeps plans elsewhere; the branch's log names it. Check the log against the plan, then build the first task the branch does not have, and only that one, whatever a skill says of going on to the next. Build it by subagent-driven development: an implementer subagent, then the spec and code-quality reviewer subagents. A task that touches a spec, wherever the repository keeps it, is done only when [model-docs](ultrapowers:model-docs)' check prints `ok`, or nothing new where the base already fails it. After the plan's last task, do the whole-branch review in the same turn. Where the plan says to build without subagents, build and check the task yourself, and leave the whole-branch review to the review turn.

Nobody commits or pushes in this turn, a subagent included, and each brief says so: the turn's changes are committed for you after you answer, as one commit.

Done is your output: `commit_message` for this turn's changes, and `status`. `working`: plan tasks are left. The next turn builds the next one, and it starts when this turn's commit lands, so a `working` turn always leaves changes and a `commit_message`. `ready`: every task of the plan is done, and the pull request is then marked ready for review. `stuck`: this task cannot be built without Dr K, and `open_questions` says why.
