---
description: Run every command a repository's docs show, in a clean environment, and write a ledger of what works and the verified fix for what doesn't.
argument-hint: "[repository path]"
---
Test every documented command of: $ARGUMENTS (this repository if none is named).

Read `references/commands.md` of the `docs-round` skill first: it says what counts as a command, where each kind runs, the verdicts and the ledger's layout. Hand the work to the `doc-tester` subagent when one is available, with the repository path, where its wiki is, the names it is published under, a place to run containers, a scratch folder and a ledger path. Otherwise do it yourself, the same way.

Change no file in the repository. Tell me the counts by verdict, the findings that matter most, and anything that is a fault in the program and not in the page.
