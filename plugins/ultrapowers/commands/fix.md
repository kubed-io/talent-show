---
description: The checks are red, or a review asked for changes. Find each cause, fix it, and answer every review thread.
---
The checks failed on the branch's head, or a review asked for changes. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/systematic-debugging/SKILL.md`
- `skill://ultrapowers/superpowers/receiving-code-review/SKILL.md`
- `skill://ultrapowers/superpowers/verification-before-completion/SKILL.md`

For red checks, `.issue/checks/report.md`, when it is there, has each failing job: its failed steps, annotations and the end of its log. Find the cause by systematic-debugging, fix it, and run that check here. For a review, apply receiving-code-review to every unresolved thread of it, which `.issue/reviews.md` has when it is there: fix it, or decline it with evidence. Build no plan task in this turn.

Done is your output. `commit_message` is for this turn's fixes, which are committed for you after you answer. A fix turn leaves a commit or says it is stuck: the checks and the next review start from that commit, so with nothing changed nothing comes next. `rerun` is true only when the failures are not this branch's (a flaky test, an outage) and you changed nothing; nothing runs the checks again for you, so that turn is `stuck` too. `threads` has your answer to each thread you dealt with, by its id, with `resolve` true where you fixed or settled it. `status` is `ready` when you know of nothing red or open that is left, `working` when another turn must go on, and `stuck` when you changed nothing or the fix needs Dr K, with why in `open_questions`.
