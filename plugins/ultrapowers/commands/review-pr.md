---
description: The checks are green. Review the whole branch against its base, with a security review by a subagent, and give a verdict.
---
The checks are green on this pull request. If this session has not read these skills yet, read them first:

- `skill://ultrapowers/superpowers/requesting-code-review/SKILL.md`
- `skill://testing/test-suite/test-audit/SKILL.md`, from the `testing` server: its junk patterns and retention bar

Review the whole branch against its base, as the skill's code reviewer does, against the plan it was built from and the issue's notes. On a sub-issue's pull request the base is the epic's branch, and you review against the epic's design too: a change that does its own part but bends the epic's design is not done. What the epic's plan gives to another sub-issue is not missing here. The words after this command's name may list requests of Dr K or of the epic's agent that were carried out on the branch: each was asked for on purpose and stands above the plan, so judge how it was done, and never ask for it to be undone. A new or changed test that proves nothing another test doesn't is a finding, with the keeper named. A change to a spec folder is also judged against the folder's README, by [model-docs](ultrapowers:model-docs).

Before you review, dispatch a subagent to security-review the diff in `.issue/diff.md`: injection, authentication and authorisation, secrets, unsafe deserialisation, data exposure. High-confidence findings only, each with its file, line, severity and fix; nothing in docs, and no denial of service or rate limiting. A real finding is a line comment, and one that must be fixed means `changes requested`.

Done is your output. `verdict` is `looks good` when nothing must change, and `changes requested` when the code agent has findings to act on, each a line comment in `review`. On a sub-issue's pull request, `looks good` hands it to the epic's agent, which decides the merge: give `summary`, and put there anything you would raise that is not a must-fix, in place of a line comment. On a lone issue's pull request the merge is Dr K's. `status` is `ready` with `looks good` and `working` with `changes requested`. When you cannot judge it, `status` is `stuck`, with no verdict and what Dr K should look at in `open_questions`. On a sub-issue's pull request prefer `changes requested` to `stuck`: the code agent can act on it, and `stuck` stops the work for a turn of the epic's agent.
