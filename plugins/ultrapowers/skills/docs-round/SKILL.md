---
name: docs-round
description: Use when a project's public face needs a pass - its one-line description, README, wiki and CONTRIBUTING - because the listing sells nothing, the README reads like a spec, examples don't run, or pages can't be reached by links. Also use before a first release to a package index, a container registry or a marketplace, and when several sibling projects should read as one family.
---

# A docs round

A round takes one or more repositories from "the docs exist" to "a stranger wants to try it":
one line that says why it stands out, a README that sells and links, a wiki that explains, and
commands that run. Nothing the software does changes.

Specs under `docs/superpowers/` are not the round's: [model-docs](ultrapowers:model-docs) shapes them.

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
| 6 | Write the one-liner, the README, the wiki's shape and CONTRIBUTING | `docs-lead`, the strongest model | three commits, a claims ledger, a wiki map | [references/readme.md](references/readme.md), [references/wiki.md](references/wiki.md) |
| 7 | Rewrite the wiki's guide pages, one at a time | `wiki-writer`, a cheaper model | a commit per page | [references/wiki.md](references/wiki.md) |
| 8 | Review every diff against the plan, then open one pull request per repo | you | the pull requests | |

A question about the code, or about another repository of the workspace, goes to an explorer, by
[ask-workspace](ultrapowers:ask-workspace): you need the answer in your context, not the files.

Test before you write. A writer who hasn't seen the ledger copies a broken command into a better
sentence.

## The files a round keeps

Keep them outside the repositories, in one folder the plan names. They are the round's memory:
a subagent starts with none.

| File | Written by | Holds |
|---|---|---|
| the plan | you | the rules every writer follows, the one-liners, the task list |
| `commands-<repo>.md` | the tester, then each writer | every documented command, whether it ran, and the fix |
| `claims-<repo>.md` | the README's writer | each claim beside the spec ID (where the spec has IDs), symbol or test that proves it |
| `wiki-map-<repo>.md` | the lead writer | each final page, its one job, where its text came from, what the next writer does to it |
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

## Who does what

Spend the strongest model where a wrong call is expensive and hard to see, and a cheaper one
where the rules are fixed and a checker catches mistakes.

| Work | Model | Because | One run, in the first round |
|---|---|---|---|
| Research | strongest | it weighs sources and reads the neighbours | 135k to 185k tokens, 6 minutes |
| Testing commands | cheaper | long and mechanical; the environments need care, not taste | 135k tokens, 18 minutes |
| The README and the wiki's shape | strongest | marketing copy that must stay true, and structure | 260k to 320k tokens, 17 to 21 minutes |
| Guide pages | cheaper | page by page under fixed rules, with a checker | 150k tokens for 1,350 lines, 4 minutes |
| The one-liner, the plan, the final review | you | one reader over everything | |

Run two repositories side by side and one writer per repository at a time. Split a wiki over about
1,500 lines of guides between two writers, one after the other, by the map.

Give each subagent a brief it can act on alone: the paths, the branch, the files it reads and
writes, and what you already know is wrong. The lead writer's findings go into the next writer's
brief by name. A fact left in your own context is lost.

## The link checker

```sh
python3 scripts/linkcheck.py <repo> --keywords scripts/keywords.tsv
```

It reads `README.md`, `CONTRIBUTING.md` and the wiki, and reports dead links and anchors, wiki
pages nothing links to, references defined and never used, relative links in the README, keywords
a page names and never links, and descriptions over 100 characters or unequal. `--no-http` skips
the network. `--siblings <dir>` says where the sibling repos are checked out, when the repo you
check is a worktree somewhere else. `keywords.tsv` is the glossary: a word, a tab, its URL. A word is matched as it is spelled
there, so "Cursor" is the editor and "cursor" is a word. Add the brands your projects name.

Run it before the writers start, give it to them as their check, and run it again yourself.

## The review

You read everything at the end. Do the cheap checks first: they say where to read closely.

1. The link checker with the network on, and the repo's linter, tests and generators. Run them
   again after your own fixes: a generator's template is code, and a long line fails CI.
2. Each page's first sentence, side by side (`sed -n 3,4p`). A writer told to "open with what the
   reader can do" opens ten pages with the same four words.
3. The diff's size per page. A small diff on a long page is a light pass: read that page.
4. A count of what the writing skills rule out: em dashes, bold inside prose, flow-style YAML.
5. The claims ledger, then the README in full, as a stranger.
6. Every example that needs something running: does the sentence before it say so?

Fix a sentence yourself. Send a page back only when its shape is wrong.

## Common mistakes

| Mistake | What happens | Instead |
|---|---|---|
| Writing before testing | a broken command survives in a better sentence | stage 4 before stages 6 and 7 |
| Two writers in one worktree at once | commits collide | one writer per repo at a time; different repos in parallel |
| A branch name the wiki remote already has | the first push is rejected, or lands on someone's old work | `git ls-remote --heads` on the repo and on its wiki before naming the branch |
| Trusting a description is searched | a marketplace may match names only, so keywords in the line buy nothing | check how its search works; spend the words on what the neighbours don't say |
| Leaving the registry's short description to chance | it stays empty: only the long text is pushed | list every field in stage 1, including the ones no file sets |
| Testing `docker` commands where there is no daemon | the tester guesses | a throwaway Docker-in-Docker container or pod, reached by `exec`, with no network listener |
| Letting a writer invent a command | nobody ran it | a new command is run first and added to the ledger |
| Asking a cheap model to pick the one-liner | it picks the safest sentence | the lead decides; the researcher only proposes |
| Renaming a wiki page without reading the whole tree | it shadows a page in a subfolder: a wiki is flat by file name | search the tree, and run the tests that read the wiki |
| Moving a sentence a test looks for | a docs change turns the suite red | search the tests for the README's and the wiki's file names; point the test at the page the sentence moved to |
| Patching a generated page | the next generation undoes it | the notes fragment, the generator's template, or a report |
| Assuming every repo wants a changelog line | CI fails, or the changelog fills with noise | read CONTRIBUTING: a docs change may need a label instead |
| A brief that says how a page should open | every page opens with the same words | give two examples and name the formula to avoid ("On this page") |
| Telling a writer how the suite runs, from memory | a wrong variable name and a thousand tests skip quietly | point at CI's workflow and CONTRIBUTING; have the writer report the skip count beside the pass count |
| A time in a tutorial's first line ("in ten minutes") | nobody measured it | cut it, or time a run |
| A code excerpt with no imports | the reader can't tell whose `Field` it is | show the import lines an excerpt depends on, or link the full file |
| Running a library's examples against the checkout | the reader installs from the index and gets something else | a fresh environment, the released package |
| An in-page anchor in the README (`#install`) | renderers outside the repository rewrite heading ids | say "below", or link the wiki |
| An example that needs a server, shown before the quick start | the reader pastes it and gets "connection refused" | say what must be running, in the sentence before it |
