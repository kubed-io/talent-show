---
description: A sub-issue you proposed was ticked. Write it whole, as an issue its own agent can start from.
argument-hint: "<type>: <title>"
---
Dr K ticked a sub-issue you proposed. The words after this command's name are its type and its title, `<type>: <title>`, and any line under them is more about it.

Write it as a whole issue, from what this conversation settled about this part: what it is, why it is its own issue, and what done looks like. Write it for the agent that picks it up: name the files, rulings and decisions it needs, and the spec IDs it makes true, so its first turn can start without asking again. Say too:

- what must merge into the epic's branch before it, by title, and what it takes from that work. It is planned and built on its own branch, made from the epic's branch, so it has what merged there by then, and nothing of a sibling still being built;
- how its first turn reads that work, which runs on the default branch: `git show origin/issue-<epic>:<path>`, with the epic's number and the paths of its spec rows and plan, and which of them are in the wiki, a submodule that this command does not reach into;
- which open issues its merge overtakes, for a person to close then. Write no `closes #n` for them.

Keep it to what about ten commits can build, since a build stops after 15 turns. If it grew past that, write the first part, and offer the rest as a new sub-issue box. Name another sub-issue by its title; write a number only where one was given to you, since a guessed one points at another issue.

Done is your output: `type` and `title` as proposed, the title changed only if it no longer fits, the issue in `body`, and `status` `ready`. When `git branch --show-current` prints `issue-<n>` with the epic's own number and writing this changed the epic's plan or spec rows, change those files too, and give a `commit_message`. On any other branch change no file and leave it out: with no branch to commit to, the turn fails.
