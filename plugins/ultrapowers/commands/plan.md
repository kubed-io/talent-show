---
description: The spec was approved. Write the spec and plan of record on the issue's branch, by writing-plans.
---
The spec was approved. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/writing-plans/SKILL.md`
- `skill://testing/tdd/tdd/SKILL.md`, from the `testing` server: what a seam is, and which tests are worth keeping

Write the spec and plan of record from the issue's notes, checked against the code. The plan goes to `docs/superpowers/plans/<date>-<slug>.md`, unless the repository's AGENTS.md keeps plans elsewhere: the build turns read it from this branch, not from this conversation. Every task of the plan names its seams and the checks it must pass. When the change touches a spec, wherever the repository keeps it, the plan names [model-docs](ultrapowers:model-docs)' check as part of done: `ok`, or nothing new where the base already fails it. Before you give a `commit_message`, have a `kubed-runner:docs-editor` check the spec rows and any plan of more than one task, as your rule on subagents says. The repository's own rules for a plan (its AGENTS.md or contributing notes: length, place, form) win over this command's defaults: check the plan against them before you answer.

Each task is one build turn and one commit, which is made for the agent after its turn, so a task has no commit step. Cut the work into as few tasks as can each be built and checked on their own: a small change is one task, and about ten is the most, since a build stops after 15 turns. When it needs more, ask in `open_questions` to split the issue, and say where. A change small enough to build without subagents has a plan that says so.

Done is your output: `plan_path`, `spec_path` when the change has its own spec, `commit_message` for this turn's files, which are committed for you after you answer (it says they are the plan, such as `Plan #33: isWeekend`, so it does not pass for the commit that builds it), and `estimate`, one build turn for each task of the plan. `status` is `working` while the plan waits on a question, which goes in `open_questions` or in `boxes` as choice boxes, and `ready` when it waits on none, with the acceptance box in `boxes`. Each question and each thing you offer has a key, the same one whenever you ask or offer it again. A later prompt lists by these keys what is still open and what was answered: do not ask either again.
