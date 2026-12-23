# The one-liner

One sentence describes the project everywhere it is listed. It is the only thing most people read.

## Where it is published

List every place first. Some are set by a file, some by a setting nobody remembers.

| Place | Field | Limit |
|---|---|---|
| PyPI | `description` in `pyproject.toml` (the summary) | one line; rejected over 512 characters |
| MCP Registry | `description` in `server.json` | 100 characters |
| Docker Hub | the short description, a repository setting | 100 characters |
| GitHub | the repository description, beside the homepage and up to 20 topics | no published limit |

The shortest limit binds them all: write one string of at most 100 characters and use it in every
place. A check that the strings are equal belongs in the round (`scripts/linkcheck.py` compares
`pyproject.toml` and `server.json`).

Docker Hub's long description is the README, pushed by CI, and is cut at 25,000 bytes. Its short
description is a separate field: unless the workflow sets it, it stays empty.

## Find what only this project says

1. From the repository, list what a user gets, most distinctive first, each with the file or spec
   row that proves it. Leave out anything proposed or unbuilt.
2. Read the neighbours. Query the marketplace the way a user would and collect the exact
   descriptions beside which yours will appear. For the MCP Registry:
   `curl -s 'https://registry.modelcontextprotocol.io/v0.1/servers?search=<term>&limit=50&version=latest'`.
   Check how search works while you are there: the MCP Registry matches server names, so a
   description is read and never searched.
3. Sort the claims. What every neighbour says is crowded: saying it too buys nothing. What none of
   them says, and you can prove, is the line.

## Write it

- Start with a verb the reader wants to do, or the category they already know. Then the one thing
  the neighbours lack.
- Name real things: the product it works with, the protocol, the source it reads. A reader
  searching by eye stops on a word they know.
- Spend no words on the category the listing already implies. In an MCP registry, "MCP server
  for" is wasted.
- No adjective that can't be proven false: powerful, seamless, robust, fast without a number.
- No "any" or "every" unless the code enforces it.
- Count the characters with a script, not by eye.

Three checks, for each candidate: can a reader picture it, could it be proven false, and could a
neighbour say the same sentence?

| Before | After |
|---|---|
| Drives a real Chrome or Firefox on Selenium Grid: one browser that stays open between calls. | Give AI agents a persistent browser on your Selenium Grid: MCP or HTTP, saved flows, hidden secrets. |
| Skills, prompts and agent material from git, WebDAV and folders, served as MCP resources or tools. | Serve Agent Skills and prompts from git, WebDAV and plugin marketplaces over MCP, scoped per agent. |
| A hub that puts coding agents and remote agent backends in touch, over MCP and A2A. | Reach n8n and Responses API agents over MCP and A2A, and let coding sessions join and get mail. |

The "before" lines are true and say how the thing works. The "after" lines say what you get, and
name what the neighbours in the list don't.

## Who decides

A researcher proposes five candidates per project with counts and evidence. The lead picks, or
writes a sixth: asked to choose, a cheaper model takes the safest sentence. A family of projects
reads better when its lines share a shape (each opening with a verb, say).

## Keywords and topics

Take them from what the neighbours and searchers use, not from the project's own vocabulary:
lowercase, hyphenated, the protocol, the products it works with, the category. They go in the
package's `keywords` and the repository's topics.
