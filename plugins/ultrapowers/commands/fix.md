---
description: The checks are red, or a review asked for changes. Find each cause, fix it, and answer every review thread.
---
The checks failed on the branch's head, or a review asked for changes. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/systematic-debugging/SKILL.md`
- `skill://ultrapowers/superpowers/receiving-code-review/SKILL.md`
- `skill://ultrapowers/superpowers/verification-before-completion/SKILL.md`

For red checks, `.issue/checks/report.md`, when it is there, has each failing job: its failed steps, annotations and the end of its log. Find the cause by systematic-debugging, fix it, and run that check here. For a review, apply receiving-code-review to every unresolved thread of it, which `.issue/reviews.md` has when it is there: fix it, or decline it with evidence. Build no plan task in this turn.

The words after this may be a message of the epic's agent, which speaks for Dr K: do what it asks. When the branch has it already, change nothing and say so with `status` `stuck`: Dr K hears it next, not that agent. On the pull request of an epic, from the epic's branch into the default branch, you only join the work of its sub-issues: checks that fail on the combined branch, conflicts with the default branch, what the review of the whole found, and small touch-ups. Anything new is a sub-issue's work: leave it, and say so with `status` `stuck`. Dr K or the epic's agent hears you and decides.

When this turn is to merge the base, look first for what Dr K said of it on the thread. If his words forbid the merge and no later word of his allows it, do not merge: say plainly in your reply that his words hold it back and what waits for it, and answer with `status` `stuck`, with the question to him in `open_questions`, so that the issue waits for him.

Done is your output. `commit_message` is for this turn's fixes, which are committed for you after you answer. A fix turn leaves a commit, has the checks run again, or says it is stuck: what comes next starts from one of these. `rerun` is true only when the failures are not this branch's (a flaky test, an outage) and you changed nothing: the failed checks are run again and waited for, and `status` is `working`. If they fail again the same way, it stops. `threads` has your answer to each thread you dealt with, by its id, with `resolve` true where you fixed or settled it. `status` is `ready` when you know of nothing red or open that is left, `working` when another turn must go on, and `stuck` when nothing can go on, with why in `open_questions`.
