# Tests that earn their place, in the agent flow — design

> **History.** Built on the branch `testing-agents` on 2026-12-15, from `main` 7d30872, with this
> design. kubed-runner 0.5.0, ultrapowers 0.10.0, kubed-harness 0.4.4 and the new `testing`
> plugin 0.1.0 carry it. kb serves the skills it reads in its `testing` library (cluster
> `ai/mcp/mcp-kb/config.yaml`). The first suite it applies to is Hotline's: kubed-io/hotline's
> `docs/superpowers/plans/2026-12-15-test-diet-design.md`.

## Why

The agent flow writes a test with every change. superpowers' `test-driven-development` drives the
loop, and nothing in the flow asks whether a test earns its place. Hotline shows the result: 72%
of its Python lines are tests, and one CI leg spends about six minutes in pytest. The review agent
asks whether "the tests prove the behaviour", never whether another test already did.

## What changes

| Who | Change |
|---|---|
| kb (cluster) | A `testing` library: `test-audit` and `ci-speedup` (mblode/agent-skills), `tdd` and `codebase-design` (mattpocock/skills), `python-testing-patterns` (wshobson/agents), `property-based-testing` (trailofbits/skills), each pinned |
| kubed-runner `.mcp.json` | A `testing` server: kb at `?library=testing`, beside `superpowers` and `svelte` |
| `plan` agent | Reads `tdd`. Every task names its **seams**: the public interface its tests go through, and what each catches. Dr K's plan approval is the agreement on seams that `tdd` asks for |
| `code` agent and the `plan-approved`, `next-task`, `fix-approved` turns | Read `tdd`'s `tests.md` and `mocking.md`, not its SKILL.md: superpowers' TDD stays the loop, and two TDD loops conflict. A **Tests** section: tests only at the task's seams, no duplicate of a test that already proves it, independent expected values, mocks at boundaries only, no real sleep without a named contract, a matrix only where behaviour differs. The rules go into every implementer's brief, since a subagent sees only its brief. The reply reports test and production lines |
| `review` agent and the `review` turn | Reads `test-audit`'s **Junk patterns** and **Retention bar**. A new test that proves nothing new is a finding. The summary gives the PR's test and production lines. Over 400 net new test lines with no reason given is a finding |
| New `testing` plugin | One agent, `test-auditor`: prunes a suite by `test-audit`, holding coverage. kb serves it, and kb-agents loads it as `kb-agents:testing_test-auditor` |
| kubed-harness | `providers/claude/references/writing-agents.md`: how to write an agent's description, body, output contract and brief, from Anthropic's docs |

## Decisions

- **superpowers keeps the loop.** `tdd`'s SKILL.md is the plan agent's only: it has a red-green
  loop of its own, and the code agent already runs superpowers'. The code agent reads `tdd`'s two
  references, which are about which tests to write, not how to loop.
- **A separate `testing` server, not a wider `superpowers` scope.** `?library=superpowers` stays as
  it is. A category scope would also bring the homelab's own library into public repositories'
  runs.
- **The test-auditor names its skills in its body.** kb resolves an agent's `skills:` only within
  its own plugin (mcp-kb AGT-17), and `test-audit` lives in another repository. An unresolved
  name would go to Claude Code as a local skill. The agent's `tools` name `ReadMcpResourceTool`,
  so kb-agents tells it which server serves its skills, and in the background it gets
  `read_resource` in place of the built-in.
- **The budget is advisory.** 400 net new test lines per pull request, as `test-audit` proposes:
  the review agent asks for a reason over it, and never blocks on the count alone.

## Not here

Repository-side gates (an AGENTS.md **Tests** section, a CI warning for the budget) belong to
each repository. Hotline's are in its own design.
