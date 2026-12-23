---
description: Check a repository's README, CONTRIBUTING and wiki for dead links, unreachable pages, unlinked keywords and descriptions over the limit, and fix what is found.
argument-hint: "[repository path]"
---
Check the links of: $ARGUMENTS (this repository if none is named).

Run `scripts/linkcheck.py` of the `docs-round` skill on it, with the skill's `scripts/keywords.tsv` as the glossary and the network on. Read the skill's "The link checker" section for its options.

Fix what it reports where the fix is a link: a dead address, a missing anchor, a page nothing reaches, a relative link in the README, a keyword named and never linked. A generated page is fixed through its notes fragment or its generator, never by hand. Report, and do not fix, a description over the limit or two descriptions that differ: the line is mine to choose. Run the checker again and show me its last line.
