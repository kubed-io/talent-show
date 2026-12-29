# The cloud plugin: plan

> **History.** Drafted 2026-12-28 with [the design](2026-12-28-cloud-plugin-design.md).
> What must be true is in [the spec](../specs/cloud/spec.md): its words, rules (RULE-n), parts
> (SYS-n) and requirements (CLD-n). This plan says in what order they become true.
> Task 5 changed 2026-12-28: `account-explorer` instead of `explorer`, a name another plugin takes, and
> three prompts that lead to the agents instead of one.

> **For agentic workers:** REQUIRED SUB-SKILL: use superpowers' subagent-driven-development to run
> this plan task by task.

**Goal:** the `security` plugin becomes `cloud`: the audit, a failed-deployment skill, a skill per
provider, two more agents, three prompts and one rule.

**Architecture:** the design's three axes. A job is a skill, a provider is a skill and a page inside
each job, a kind of service is a page under a provider. One fact, one place.

**Stack:** Markdown skills, prompts, agents and rules; bash and Python only for test stand-ins.

## Global Constraints

- **Public repository.** `example.com` names, account ids `111122223333` or `123456789012`, no
  hostname, person, company, customer or platform of anyone's. Commits use the GitHub noreply
  address and are signed.
- **Read-only.** No page tells an agent to change an account. No task touches a real account: the
  tools run only against stand-ins, or `--help`.
- **Checked claims.** Each command, flag, field and event name is checked against the tool's
  `--help` or the vendor's docs. The task's report lists each with its source. What could not be
  checked is left out.
- **AGENTS.md's rules for a skill:** the description says when to use it and never how it works;
  `SKILL.md` is short and tabular; heavy material is one topic per file under `references/`.
- **Paraphrase** the vendors' docs, never paste them.
- **Links** follow RULE-10: relative inside a skill, by name everywhere else, never an address. mcp-kb
  writes the names of skills and their files as addresses in every file it serves.
- **A failing run first** for each new skill, and the same scenarios again with it. No skill text is
  written before its baseline is recorded.
- **Every session's context is paid for by everyone.** A `SKILL.md` router stays under 700 words, the
  rule under 120.

## Checks

- `claude plugin validate .` and `claude plugin validate plugins/cloud`.
- `python3 plugins/cloud/scripts/check_links.py`: every relative link and anchor under
  `plugins/cloud` resolves (Task 1 writes it).
- `grep -rn` for the names that went: `cloud-audit`, `security:`, `plugins/security`.
- The spec's check: `model-docs`' `scripts/check.py` over `docs/superpowers/specs/cloud`, with
  `--cite` for the plans. A requirement that a task builds loses *(proposed)* in that task's commit.
- `git diff --check`.

## How each new skill is tested

By Anthropic's skill-creator skill, whose case layout the audit's evals already use.

- A case is a folder under the skill's `evals/`: the prompt a person would type, stand-in CLIs under
  `files/bin/`, and one grader file per statement that can be checked.
- Each case runs three times with the skill and three times without it, in an empty folder with no
  other plugin and no way to reach a real account.
- At least one grader per case fails without the skill. One that passes both ways is noted.
- The maintainer sees the runs side by side before the pull request is ready.
- A description says when to use the skill and never how it works (AGENTS.md), and names the
  situations and words a person would use. Whether it triggers is tested once the text is settled.

### Task 1: the move

**Makes true:** CLD-7, RULE-10.

**Files:** `plugins/security` → `plugins/cloud` and `skills/cloud-audit` → `skills/security` by
`git mv`; `.claude-plugin/marketplace.json`; `README.md`; `plugins/cloud/scripts/check_links.py`.

- [ ] Write `check_links.py` (standard library only): it lists each relative Markdown link under a
  folder that names no file, and each `#anchor` that names no heading, and exits 1 if there is any.
  Prove it on a scratch folder with one good link, one broken link and one broken anchor.
- [ ] `git mv` both folders. The skill's `name:` becomes `security`; its description keeps every
  trigger it has. The plugin's name becomes `cloud`, display name `Cloud`, version `0.3.0`, homepage
  and keywords to match, and its description covers what is there after this task and no more.
- [ ] Each mention of the old names in the prompts, agents, skill and README follows: `cloud:security`,
  `/cloud:audit`, `cloud:threat-hunter`. The agents' fallback "find `cloud-audit`" becomes the skill's
  address `skill://cloud/security/SKILL.md`.
- [ ] The marketplace entry moves: name, source, category `cloud`, keywords gain `cloud`.
- [ ] README: the section becomes `cloud`, says what the audit does as today, and carries one line that
  the plugin was called `security`.
- [ ] No page's content changes otherwise. `git diff -M --stat` shows renames.
- [ ] Run the checks. Commit: `cloud: the security plugin, renamed, with its audit as the security skill`.

### Task 2: the `aws` skill

**Makes true:** CLD-5 for AWS, CLD-8; RULE-4, RULE-12 to RULE-14.

**Files:** `plugins/cloud/skills/aws/SKILL.md`, `references/` as needed, `evals/`;
`skills/security/aws/SKILL.md`.

- [ ] Baseline: two scenarios for a fresh agent without the skill, with a stand-in `aws` that logs its
  calls. (a) "What databases does the staging account run?", where the default profile is another
  account and `AWS_REGION` is set to a region with nothing in it. (b) "Which Lambda functions still
  use the old API key?", where `lambda list-functions` returns the values of environment variables.
  Record what each does wrong.
- [ ] Write the skill against that: sign-in and identity, an expired session, the profile on every
  call, regions, read calls that are not safe (moved from the audit's page, which links here), a map
  from kind of service to a page or a vendor skill, common mistakes.
- [ ] Run the scenarios again with the skill and keep them as `evals/`.
- [ ] Commit: `cloud: the aws skill, for any job in an AWS account`.

### Task 3: the `diagnose` skill

**Makes true:** CLD-4, CLD-8; RULE-2, RULE-3.

**Files:** `plugins/cloud/skills/diagnose/SKILL.md`, `references/aws-ecs.md`,
`references/kubernetes.md`, `evals/`.

- [ ] Baseline: four scenarios with stand-in `aws` and `kubectl`. In each the first plausible answer is
  wrong and the evidence for the right one is one or two reads further. Record what each run concludes
  and what it did not read.
  1. ECS: a service never becomes stable. The load balancer's health check is blamed; the container is
     killed for memory.
  2. ECS: a rollback changed nothing. Both task definitions name the same moving tag, and only the image
     digests differ.
  3. Kubernetes: an install fails on a webhook. The chart is blamed; the webhook's own pods are not
     ready yet.
  4. Kubernetes: new pods stay pending. The cluster looks full; the volume is bound to another zone.
- [ ] Write the method and the symptom table, then each platform's page. The symptoms and what settled
  them come first from the workspaces that were asked: a moving tag, a webhook not ready, a plan run
  without its var-file, a region set by the environment, a replication task whose checkpoint is gone.
- [ ] Run them again with the skill and keep them as `evals/`.
- [ ] Commit: `cloud: the diagnose skill, for a deployment that failed on ECS or Kubernetes`.

### Task 4: `azure` and `gcp`

**Makes true:** CLD-5 for Azure and GCP; ADV-1.

**Files:** `plugins/cloud/skills/azure/SKILL.md`, `plugins/cloud/skills/gcp/SKILL.md`, an eval each.

- [ ] The same sections as `aws`, each fact from the vendor's docs, and a line that says none of it has
  been run in a real account. Baseline and rerun with a stand-in `az` and `gcloud`: scenario (a) of
  Task 2 on each.
- [ ] Commit: `cloud: the azure and gcp skills, from the vendors' docs`.

### Task 4b: the `cost` skill

**Makes true:** CLD-9, CLD-8 for it; RULE-17 to RULE-19.

**Files:** `plugins/cloud/skills/cost/SKILL.md`, a page per provider only where the vendor's skill
leaves something to say, `evals/`.

- [ ] Baseline: "why did our bill jump last month?" with a stand-in `aws` whose cost data holds a
  one-off charge, a credit that hides growth, and a month that is not over. Each Cost Explorer
  request is billed, so the stand-in counts them.
- [ ] The router holds the method: the period and what is excluded, compare like with like, group by
  service and then by account, find the change before the reason, say what each request costs. Its
  provider table leads to `aws-billing-and-cost-management` and Azure's `cost-analysis`, the first "if
  you have it", the second "if the library has it", after our own commands. The provider routers point back.
- [ ] Commit: `cloud: the cost skill, one method over each provider's billing data`.

### Task 5: the account explorer, the diagnoser, the prompts and the rule

**Makes true:** CLD-6, RULE-12, RULE-14, RULE-22.

**Files:** `plugins/cloud/agents/account-explorer.md`, `agents/diagnoser.md`, `commands/ask-account.md`,
`commands/why-broken.md`, `commands/explain-bill.md`, `rules/account-safety.md`; plugin and marketplace
descriptions; README.

- [x] The three agents that are there say how to find the skill behind a gateway too, which puts a
  prefix before `skill://cloud/security/SKILL.md`.
- [x] Each agent's file follows the three that are there: what it is handed, where to start, how to
  report. Both stop and say so when a login has expired, and never sign in.
- [x] Run each on a scenario from Tasks 2 and 3 with the stand-ins, and one with an expired login.
- [x] The rule: the profile, subscription or project on every call; the account confirmed first; an
  expired login means ask the person; never print a secret; only the accounts of the organization asked
  about. Under 120 words.
- [x] The loops of `azure` and `gcp` stay within one organization.
- [x] Commit.

### Task 5b: links, across the whole plugin

**Makes true:** RULE-6 to RULE-9, CLD-3.

- [ ] Every page of the audit, each prompt and each agent included, gains the links it lacks: onward to
  the provider's skill, the same job elsewhere, the page beside it that a reader wants next. Each
  says when to follow it. A fact found on two pages keeps one home, and the other page links to it.
- [ ] `check_links.py --strict` passes, and the spec's rules it checks lose *(proposed)*.
- [ ] Commit: `cloud: every page links onward and back`.

### Task 5c: the audit, brought up to the same standard

**Makes true:** CLD-10.

- [ ] Run its two evals, and two new cases against stand-ins (one lane of a hunt, one posture domain),
  three times with the skill and three without. Read what each run opened and what it ignored.
- [ ] Rework it from that: the router under 700 words, the meat on pages, one home for each fact now that
  `aws` holds what is not about auditing, pages merged or dropped where no run needed them. Claims
  marked **docs** or **tested** keep their mark; one with no source is checked or goes.
- [ ] Its three agents and five prompts follow, each trimmed to what the runs used.
- [ ] Commit: `cloud: the audit reworked against its own test runs`.

### Task 6: served by mcp-kb

**Makes true:** CLD-1, CLD-2.

- [ ] Load the branch into a local mcp-kb as the main plugin of a library `cloud`, beside the pinned
  vendor plugins. Each skill, agent, prompt and rule is served at the address the design gives; every
  link read over MCP resolves; from the index, each scenario's page is reached in three reads or
  fewer.
- [ ] Survey the vendors' everyday skills the design names: read each whole at a pinned commit, scan it
  as the present ones were, and write which to add and why. The config change itself is in the
  cluster's repository and waits for the maintainer.
