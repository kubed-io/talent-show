# The cloud plugin: design

> **History.** Drafted 2026-12-28 from the maintainer's direction: a plugin simply called `cloud` that branches
> out for AWS, Azure and GCP, with the `security` plugin merged into it or renamed to it. Built
> on the branch `cloud-diagnose`. Added the same day, from the maintainer: every page links onward and
> back, so no direction is a dead end, and the spec is model-shaped. What must be true is in
> [the spec](../specs/cloud/spec.md); this page keeps the reasons.

## Why

Agents that work in cloud accounts keep being told the same things in every workspace: how to sign
in without reading the wrong account, how to find out why a deployment failed, what a read-only
question may and may not run. talent-show holds one part of that, the security audit, in a plugin
called `security`. mcp-kb serves it in its `cloud` library, one folder too deep: its agents sit at
`agent://cloud/security/`, and kb-agents loads only what is at `agent://<library>/`. So a chat
connected to the `cloud` library has the audit skill and none of its agents.

A plugin named like its library is that library's main plugin. Its skills are at
`skill://cloud/<skill>` and its agents at `agent://cloud/`.

**Goal:** one library that gives an agent doing cloud work its skills, prompts, agents and rules,
where the page it needs is at most three reads from the index.

**Not goals:** a copy of the vendors' documentation or of their published skills; anything about one
platform, company or customer; anything that changes an account.

**What would make this a failure:** an agent reads five routers before a fact; two pages give the
same fact and drift apart; a page states a CLI flag nobody checked.

## Three axes, one tree

A cloud question has a provider (AWS, Azure, GCP), a job (audit, diagnose, review a change) and a
kind of service (database, queue, cache, secret). A folder tree follows one axis at a time, so each
axis gets the place where it helps:

| Axis | Becomes | Why there |
|---|---|---|
| The job | a skill: `security`, `diagnose` | A skill's description is matched against what the person asks, and they ask for a job. The method is the same on every provider |
| The provider | a skill: `aws`, `azure`, `gcp`; and one page or folder per provider inside each job | An agent that is only told "look in this account" starts here. Signing in, unsafe read calls and the vendor's own skills belong to no single job |
| The kind of service | a page under a provider: `aws/references/<kind>.md` | A queue on AWS and one on GCP share a word and little else |

**Where a fact goes:**

| The fact is about | It lives in |
|---|---|
| How to do the job, on any provider | the job's `SKILL.md` or `references/` |
| Doing that job on one provider | the job's page for the provider |
| The provider, whatever the job | the provider skill |
| One kind of service on one provider | the provider's page for that kind |

One fact, one place. The other axis links to it, and the page links back, so an agent that comes in
from either side finds the other, no page is copied into another, and a page nobody ever follows a
link to shows itself as one we can drop. A page for a crossing is written when it has
something to say, never to fill the grid.

**The path to a page:** the library's index (each skill's "Use when") → one `SKILL.md`, which is a
router of tables → one page. A third read below that is only for deep work, such as one hunt lane of
an audit.

## A skill, a sub-skill or a page

A plugin offers an agent only its top-level folders as skills. Everything below is found by following a
link, so depth hides a page from the agents that do not need it, and the links in two routers let it be
reached from both sides. Billing on AWS is one page with two ways in: `cost` → AWS, and `aws` → cost.

| Make it | When | It costs |
|---|---|---|
| A skill | a person would ask for it by itself: "audit this account", "why did the bill jump" | its description, in every agent's context, always |
| A sub-skill: a folder with a router of its own | one job on one provider needs several pages, as the audit on AWS does | one more read |
| A page under `references/` | only some readers of the skill need it | nothing until it is opened |
| A line in the router | every reader needs it, or missing it does harm | every reader's context |

A vendor's skill is a leaf: our router gives our own way first, then the skill, when to use it and what it
does without asking.

## Vendor skills: served or only named

**Decided 2026-12-28.** The plugin promises to read only, and a library that serves a skill beside it makes
the same promise for that skill. Seven were read whole at a pinned commit, to be served too. None is
malicious, but six change something without asking or can print a secret: `aws-containers`,
`aws-billing-and-cost-management`, `aks-troubleshooting`, `gke-node-notready`,
`google-cloud-networking-observability` and `google-cloud-scc-query`. So the library serves only
`cost-analysis`, which asks before each change. Our pages name the six as "if you have it", with what each
does unasked. The price: whoever wants a vendor's depth there installs the skill themselves.

The five served before stay "if the library has it": `aws-security`, `aws-investigation`, `aws-iam`,
`aws-well-architected-review` and `azure-compliance`. The last prints secrets to read their expiry dates, and
`aws-iam` starts an unpinned download: both are warned about where they are named.

## Which kind of resource

| Kind | Use it for | Here |
|---|---|---|
| Skill | knowledge, read when a task calls for it | the five above |
| Prompt | a job a person starts, or the brief a lead hands a subagent | `audit`, `hunt`, `posture`, `verify`, `report` as today; `ask-account`, `why-broken`, `explain-bill` |
| Agent | long read-only work whose output would flood the main chat | `threat-hunter`, `posture-auditor`, `finding-verifier` as today; `account-explorer`, `diagnoser` |
| Rule | the few lines that must hold in every session | `account-safety` |

A rule is in every session's context, so there is one and it is short. A hook cannot be served over
MCP, so the read-only guard for the CLIs is a plugin of its own, in a later change.

## The tree

```
plugins/cloud/
  .claude-plugin/plugin.json      name: cloud, version 0.3.0
  agents/      account-explorer  diagnoser  threat-hunter  posture-auditor  finding-verifier
  commands/    ask-account  why-broken  explain-bill  audit  hunt  posture  verify  report
  rules/       account-safety.md
  skills/
    security/  today's cloud-audit, moved whole: SKILL.md, references/, scripts/, aws/, evals/
    diagnose/  SKILL.md, references/aws-ecs.md, references/kubernetes.md, evals/
    cost/      SKILL.md, evals/, a page per provider where the vendor's skill leaves a gap
    aws/       SKILL.md, references/, evals/
    azure/     SKILL.md
    gcp/       SKILL.md
```

## The parts

**`security`** is the `cloud-audit` skill under a shorter name. It is a first draft: it was used for one
audit and nothing else has read it since. So the move keeps its text, and then it is treated as the new
skills are: run with and without it, cut where a page changed nothing, corrected where a claim does not
hold. What `aws/SKILL.md` says about access and about read calls that are not safe holds for
every job, so it moves to the `aws` skill, and the audit's page links to it.

**`diagnose`** finds why a deployment failed, from the symptom to the evidence, and changes nothing.
Its `SKILL.md` holds the method and a table from symptom to page. Each platform page goes from a
symptom to the read calls that tell its causes apart, and to what each answer means. The first two
platforms are ECS and Kubernetes. A Kubernetes failure looks the same on every provider, so its page
is one page, with the parts that belong to EKS, AKS or GKE marked.

**`aws`** is written in full: signing in and proving which account you are in, an expired session, the
read calls that are not safe, a map from kind of service to the page or the vendor skill that covers
it. A service page is written only where the vendor's skills leave a gap.

**`azure` and `gcp`** start with the same sections as `aws`, each fact taken from the vendor's docs,
and a line that says what has not been tried in a real account.

**`account-explorer`** answers a question about an account, read-only, with the evidence for each statement
and what it did not look at. It stops and asks when a login has expired.

**`diagnoser`** takes one failed deployment and follows the `diagnose` skill.

**`account-safety`** says: name the profile, subscription or project on every call; confirm the
account before the first read; stay within the organization you were asked about; an expired login means
ask the person; never print a secret.

## mcp-kb

After the plugin is on `main`, the cluster's mcp-kb config changes:

- `cloud` becomes the plugin and is listed first in the `cloud` library, with the categories `cloud`
  and `security`.
- The `security` library stays for now, over the same plugins, since a workspace outside this one
  connects to it by name. It goes once that has moved to `cloud`. Its agents load only from `cloud`.
- Of the vendors' everyday skills only Azure's `cost-analysis` joins:
  [why](#vendor-skills-served-or-only-named).

## Names that change

| Was | Is |
|---|---|
| plugin `security` | `cloud` |
| `security:cloud-audit` | `cloud:security` |
| `/security:audit` and the other prompts | `/cloud:audit` |
| `kb-agents:security_threat-hunter` | `kb-agents:cloud_threat-hunter` |
| `skill://security/cloud-audit/…`, `skill://cloud/security/cloud-audit/…` | `skill://cloud/security/…` |

## How it is proved

- Each new skill starts from a run without it. The scenarios use stand-in `aws` and `kubectl`
  commands that replay recorded-shape output, so no account is touched, and each has a cause that the
  first plausible answer misses.
- The same scenarios run again with the skill, and are kept as `evals/` cases.
- Every CLI command, flag and event name on a page is checked against the tool's own help or the
  vendor's docs, and the page says which.
- The library is loaded into a local mcp-kb: every link on every page resolves, and each scenario's
  page is reached in three reads or fewer.
