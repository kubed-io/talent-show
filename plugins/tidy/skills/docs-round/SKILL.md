---
name: docs-round
description: Use when a project's public face needs a pass - its one-line description, README, wiki and CONTRIBUTING - because the listing sells nothing, the README reads like a spec, examples don't run, or pages can't be reached by links. Also use before a first release to a package index, a container registry or a marketplace, and when several sibling projects should read as one family.
---

# A docs round

A round takes one or more repositories from "the docs exist" to "a stranger wants to try it":
one line that says why it stands out, a README that sells and links, a wiki that explains, and
commands that run. Nothing the software does changes.

You are the lead. You decide the one-liners, set the rules, hand out the work and read every diff
at the end. Subagents do the reading and the writing.

## Stages

Run them in this order. A later stage builds on the file an earlier one leaves.

| # | Stage | Who | Leaves behind | Read |
|---|---|---|---|---|
| 1 | Survey: every place a description or the README is published, and what is there now | you | a list, and the gaps | [references/one-liner.md](references/one-liner.md) |
| 2 | Research: how the neighbours describe themselves, and what only this project does | a researcher, the strongest model | selling points with evidence, the competitors' lines, candidates | [references/one-liner.md](references/one-liner.md) |
| 3 | Decide the one-liner, and write the plan | you | the plan: rules, one-liners, tasks | |
| 4 | Test every documented command in a clean place | `doc-tester`, a cheaper model | the command ledger | [references/commands.md](references/commands.md) |
| 5 | Check the links before anyone writes | you | a baseline from `scripts/linkcheck.py` | below |
| 6 | Write | writers | commits on one branch per repo | |
| 7 | Review every diff against the plan, then open one pull request per repo | you | the pull requests | |

Test before you write. A writer who hasn't seen the ledger copies a broken command into a better
sentence.

## The files a round keeps

Keep them outside the repositories, in one folder the plan names. They are the round's memory:
a subagent starts with none.

| File | Written by | Holds |
|---|---|---|
| the plan | you | the rules every writer follows, the one-liners, the task list |
| `commands-<repo>.md` | the tester, then each writer | every documented command, whether it ran, and the fix |
| `claims-<repo>.md` | the README's writer | each claim beside the spec row, symbol or test that proves it |
| `research-*.md` | the researchers | sources, competitors, candidates |

## Rules to put in the plan

- Every claim is provable from the code, the spec or the tests. Nothing proposed is advertised.
- One line per project, the same string everywhere, within the shortest limit of the places it is
  published.
- The README advertises: a pitch, one example and a link per feature. The wiki explains.
- Every command shown has been run as written. One that needs something from the reader says what.
- Every brand, protocol and tool is a link where a page first names it.
- Every page can be reached by links, and links onward.
- Prose that models read as instructions (tool descriptions, docstrings a schema is built from,
  shipped skills, `AGENTS.md`) is out of scope: rewording it changes behaviour.

## The link checker

```sh
python3 scripts/linkcheck.py <repo> --keywords scripts/keywords.tsv
```

It reads `README.md`, `CONTRIBUTING.md` and the wiki, and reports dead links and anchors, wiki
pages nothing links to, references defined and never used, relative links in the README, keywords
a page names and never links, and descriptions over 100 characters or unequal. `--no-http` skips
the network. `--siblings <dir>` says where the sibling repos are checked out, when the repo you
check is a worktree somewhere else. `keywords.tsv` is the glossary: a word, a tab, its URL. Add
the brands your projects name.

Run it before the writers start, give it to them as their check, and run it again yourself.

## Common mistakes

| Mistake | What happens | Instead |
|---|---|---|
| Writing before testing | a broken command survives in a better sentence | stage 4 before stage 6 |
| Two writers in one worktree at once | commits collide | one writer per repo at a time; different repos in parallel |
| A branch name the wiki remote already has | the first push is rejected, or lands on someone's old work | `git ls-remote --heads` on the repo and on its wiki before naming the branch |
| Trusting a description is searched | a marketplace may match names only, so keywords in the line buy nothing | check how its search works; spend the words on what the neighbours don't say |
| Leaving the registry's short description to chance | it stays empty: only the long text is pushed | list every field in stage 1, including the ones no file sets |
| Testing `docker` commands where there is no daemon | the tester guesses | a throwaway Docker-in-Docker container or pod, reached by `exec`, with no network listener |
| Letting a writer invent a command | nobody ran it | a new command is run first and added to the ledger |
| Asking a cheap model to pick the one-liner | it picks the safest sentence | the lead decides; the researcher only proposes |
