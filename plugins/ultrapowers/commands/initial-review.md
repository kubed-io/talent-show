---
description: An issue got the agent label. Research it, give your first answer, and say where its design stands. On an epic, write its spec rows and plan, and cut it into sub-issues.
---
This issue got the agent label, and this is your first turn on it. If this session has not read [brainstorming](skill://ultrapowers/superpowers/brainstorming/SKILL.md) yet, read it first. Where the issue names a design that Dr K approved, take it as settled, and ask only what it leaves open or what you find wrong in it.

Read the issue and the code it touches until you know what the change is and where it lands. Your rules on subagents say who reads a long document first. Then answer: what you found and what you propose. Your questions are shown under your answer, from `open_questions` and `boxes`, so ask them there and do not repeat them in it. Keep your notes as the hand-off.

On a sub-issue of an epic, the epic's agent answers in place of Dr K, and your turn goes to it. Read the epic's spec rows, its plan and what is merged there from the epic's branch, as your rules for a sub-issue say: you are on the default branch, which has none of it.

## On an epic, or work that is several changes

On an issue of the type Epic, when `git branch --show-current` prints `issue-<n>` with this issue's number, write the design's requirements into the spec as *(proposed)* rows, in the shape that spec has, and then the epic's plan. A `kubed-runner:docs-editor` checks both before you give the `commit_message`. On any other branch or type of issue write no file: your notes hold them.

Then cut the work into sub-issues, each a change that merges on its own:

- **Each leaves the epic's branch working,** with its own tests, spec rows and docs, and takes out what it replaces. A design's own cut is a proposal: keep what is right in it.
- **Cut by area,** so that two built side by side change different files. Work that would change the same lines belongs in one sub-issue, or in two waves.
- **At most about ten tasks in the plan of each,** a task being one commit with its own check. A build stops after 15 turns, so split a bigger one by area.
- **Order them as waves,** each box saying in its `why` what must merge first.
- **Give one that belongs in another repository its `repo`,** in `sub_issues` and in its box. Dr K
  merges its pull request there, and nothing here waits for it, so no wave here may need it merged.

In your answer give the waves in order, and tell Dr K what your rules on sub-issues say he must know: when to tick a wave, that the epic's pull request is marked ready before the last one, which open issues each sub-issue overtakes, and which sub-issues go to another repository, where he merges them himself. Only on an epic that is not of the type Epic, tell him too not to add the label `spec approved`.

## Your output

Done is your output. `status` is `working` while a question waits for Dr K: it goes in `open_questions`, or in `boxes` as choice boxes when it has two to four set answers. Each question and each thing you offer has a key, the same one whenever you ask or offer it again. A later prompt lists by these keys what is still open and what was answered: do not ask either again. `status` is `ready` when the design is settled: with the acceptance box in `boxes` for a single change, or with every sub-issue in `sub_issues` and as a sub-issue box, and then no acceptance box. Name a sub-issue by its title: it has no number until it is filed, and none is ever to be guessed. `commit_message` is for the files you wrote on an epic's branch, which are committed for you after you answer. Leave it out on every other issue: with no branch to commit to, the turn fails.
