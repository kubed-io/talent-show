---
description: A sub-issue you proposed was ticked. Write it whole, as an issue its own agent can start from.
argument-hint: "<type>: <title>"
---
Dr K ticked a sub-issue you proposed. The words after this command's name are its type and its title, `<type>: <title>`, and any line under them is more about it.

Write it as a whole issue, from what this conversation settled about this part: what it is, why it is its own issue, and what done looks like. Write it for the agent that picks it up: name the files, rulings and decisions it needs, and the spec IDs it makes true, so its first turn can start without asking again. When a line under the title names another repository, the issue is filed there: give that name as `repo`, and write for an agent that has that repository checked out and none of this one. Its pull request goes into that repository's default branch, where Dr K merges it. Name every issue and file of this repository in full, as `owner/name#number` or by its link. The flow adds the line that names the epic.

Say too:

- what must merge into the epic's branch before it, by title, and what it takes from that work. It is planned and built on its own branch, made from the epic's branch, so it has what merged there by then, and nothing of a sibling still being built. One in another repository has nothing of the epic's branch: say what must be merged or released here before it, and put into the issue what it needs to know of it;
- how its first turn reads that work, which runs on the default branch: `git show origin/issue-<epic>:<path>`, with the epic's number and the paths of its spec rows and plan, and which of them are in the wiki, a submodule that this command does not reach into. From another repository it is a clone beside its notes: `git clone --depth 1 --branch issue-<epic> https://github.com/<owner/name of the epic> .issue/scratch/epic`;
- which open issues it overtakes, for Dr K to close when the work reaches the default branch: here, when the epic's pull request merges. Write no `closes #n` for them.

What the issue decides about what the system must do goes into the epic's rows in this turn too, or into `open_questions` when the design does not settle it.

Keep it to what about ten commits can build, since a build stops after 15 turns. If it grew past that, write the first part, and offer the rest as a new sub-issue box. Name another sub-issue by its title; write a number only where one was given to you, since a guessed one points at another issue.

Done is your output: `type`, `title` and, when you were given one, `repo` as proposed, the title changed only if it no longer fits, the issue in `body`, and `status` `ready`. When `git branch --show-current` prints `issue-<n>` with the epic's own number and writing this changed the epic's plan or spec rows, change those files too, and give a `commit_message`. On any other branch change no file and leave it out: with no branch to commit to, the turn fails.
