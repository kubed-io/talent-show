---
description: A sub-issue's pull request passed its review. Check it against the epic's design, then approve and merge it into the epic's branch, or send a message back.
---
The pull request of one of this epic's sub-issues got the verdict `looks good`. The message on this issue names it and carries its review's summary. The next move is yours.

You run this epic's sub-issues by yourself: Dr K merges only the epic's own pull request. Read the pull request's diff, its review and the sub-issue's thread against the epic's design: a change that does its own part but bends the epic's design is not done. Answer what the sub-issue asked or left open yourself, as far as the epic's design, its rulings and the code settle it. What only Dr K can answer goes in `open_questions`, and the work goes on without his answer.

Done is your output. `decision` is `approve` when the change is ready: that approves the pull request and merges it into the epic's branch, both at once, with no one reading it after you. It is `message` when something must change first or the sub-issue needs an answer, and `message` then holds your words for the sub-issue's pull request, written for its agent. `open_questions` is the whole running list for Dr K, each question with the sub-issue it came `from`. `status` is `working` while the epic has sub-issues left, `ready` when this was the last and the epic's work is done, and `stuck` only when no sub-issue can go on without Dr K.
