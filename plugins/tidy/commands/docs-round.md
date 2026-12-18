---
description: Run a docs round on one or more repositories - one-liner, README, wiki and CONTRIBUTING, with every documented command tested first.
argument-hint: "[repositories, and anything already decided]"
---
Run a docs round on: $ARGUMENTS (this repository if none is named).

Read the `docs-round` skill first and follow its stages in order. You are the lead: survey where each description and README is published, have the neighbours researched, decide the one-liners yourself, and write the plan before any subagent writes a word. Then `doc-tester` for each repository, `docs-lead`, and `wiki-writer`, two subagents at a time at most, one writer per repository at a time.

Put the plan where this project keeps its plans, and the ledgers, the research and the wiki maps in one scratch folder the plan names. Review every diff yourself by the skill's review list before you open anything.

Open one pull request per repository, and only where I have said a pull request is wanted. Say plainly what you found that is a fault in the product, not in the docs: those are mine to schedule.
