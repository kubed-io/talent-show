---
description: The checks of a Renovate pull request ended, Renovate pushed to it, or Dr K answered. Find out what the bump changes, fix what it breaks, give a verdict, and offer what is new in it as ideas.
---
Look at this pull request of Renovate, at its head as it is now. The words after this say why now: what its checks found, or what Dr K says.

1. Read `.issue/diff.md` for each package that moved, from which version to which, and `.issue/pr.md` for what Renovate says of it. If you looked before, `.issue/notes.md` has what you found: keep what is still true of these versions, and see in `git log` whether a commit of yours is still there.
2. Read the release notes of every version in between. For a major version, or several packages, hand each to a `kubed-runner:release-reader`, side by side.
3. Hold what broke, went away or is new against this repository. Where the package is used widely, give a `kubed-runner:usage-finder` the package and the list of changes. A patch of a development tool with green checks needs neither subagent.
4. When checks failed, `.issue/checks/report.md`, when it is there, has each failing job and the end of its log. Find each cause before you change anything ([systematic-debugging](skill://ultrapowers/superpowers/systematic-debugging/SKILL.md)): the bump's, one that was there before, or an outage. Fix what the bump broke, and run that check here. Any other failure is a question for Dr K, with the evidence.
5. When Dr K answered, do what he says. His answer settles that question for this pull request.
6. Check every claim that your verdict rests on against the note or the line itself ([verification-before-completion](skill://ultrapowers/superpowers/verification-before-completion/SKILL.md)).

Done is your output. `verdict` is `looks good` when Dr K can merge it as it is, `changed` when you left a fix in the tree, with its `commit_message`, and `question` when he must decide first. `bumps` has each package that moved, and `breaking` each breaking change, with its link and what it means here. `boxes` has an `idea` for each new thing in the release that this repository could use, written up in its `body` so that the issue stands by itself, and never adopted in this pull request. `open_questions` has what he answers in words. `status` is `ready` with `looks good`, `working` with `changed` or `question`, and `stuck` when there is no way on, with no verdict and why in `open_questions`.
