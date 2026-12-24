---
description: An issue got the agent label. Research it, give your first answer, and say where its design stands.
---
This issue got the agent label, and this is your first turn on it. If this session has not read `skill://ultrapowers/superpowers/brainstorming/SKILL.md` yet, read it first.

Read the issue and the code it touches until you know what the change is and where it lands. Then answer: what you found and what you propose. Your questions are shown under your answer, from `open_questions` and `boxes`, so ask them there and do not repeat them in it. Keep your notes as the hand-off.

On a sub-issue of an epic, the epic's agent answers in place of Dr K, and your turn goes to it.

Done is your output. `status` is `working` while a question waits for Dr K: it goes in `open_questions`, or in `boxes` as choice boxes when it has two to four set answers. Each question and each thing you offer has a key, the same one whenever you ask or offer it again. A later prompt lists by these keys what is still open and what was answered: do not ask either again. `status` is `ready` when the design is settled, with the acceptance box in `boxes`. When the work is several changes that each merge on their own, give them in `sub_issues`, and each as a sub-issue box too. Sub-issues are built side by side, each on its own branch from the epic's branch, and none can wait for another's merge: each must build on its own, so work that depends on other work belongs in the same sub-issue. Name a sub-issue by its title: it has no number until it is filed, and none is ever to be guessed.
