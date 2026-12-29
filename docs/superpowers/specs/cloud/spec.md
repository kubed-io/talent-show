# The cloud plugin

> **Viewpoint.** For the maintainers and the agents that add to `plugins/cloud`, who ask: where does
> this fact go, what must every file do, and how is it known to work? Language: an SBVR vocabulary and
> rulebook, then SysML parts and requirements. Each rule and requirement is one paragraph with its ID
> in bold. Subject: the plugin and the library mcp-kb serves from it. Complete for both; why it is
> shaped so is in [the design](../../plans/2026-12-28-cloud-plugin-design.md), and what is next is in
> [the plan](../../plans/2026-12-28-cloud-plugin.md).

## Vocabulary

| | |
|---|---|
| Description | the words of the cloud plugin: what they mean, once each |
| Speech community | everyone who writes, reviews or is served by the plugin |

### Kinds of knowledge

| Term | Definition | Synonyms | In the code |
|---|---|---|---|
| **provider** | company whose cloud an account is in: AWS, Azure or GCP | | the folder and skill `aws`, `azure`, `gcp` |
| **job** | piece of work a person asks for whose method is the same on every provider | topic | the folder and skill `security`, `diagnose`, `cost` |
| **platform** | thing a job is done on that is not a provider, such as Kubernetes | | `references/kubernetes.md` |
| **kind of service** | group of services that do one thing, such as queues or databases | tool | `<provider>/references/<kind>.md` |
| **fact** | statement an agent acts on: a command, a limit, a cause, a rule | | |

### Kinds of file

| Term | Definition | Synonyms | In the code |
|---|---|---|---|
| **page** | Markdown file of the plugin that an agent reads | | any `.md` but an eval's |
| **router** | page that opens a skill and leads to its other pages | | `SKILL.md` |
| **sub-skill** | crossing with a router and pages of its own, reached from its job's router and never offered by itself | | `security/aws/SKILL.md` |
| **home** | the one page that states a fact in full | owner, source of truth | |
| **crossing** | page about a job on one provider or platform | | `security/aws/`, `diagnose/references/aws-ecs.md` |
| **entry** | page an agent can reach with no link: a router, a prompt, an agent or a rule | | |
| **vendor skill** | skill a provider publishes | | |
| **served vendor skill** | vendor skill that the library serves beside the plugin, at a pinned commit | | mcp-kb's config; "if the library has it" on a page |
| **named vendor skill** | vendor skill that a page names and the library does not serve | | "if you have it" on a page |

### Verb concepts

| Verb concept | Definition | Synonymous form |
|---|---|---|
| page *links to* page | the first page has a Markdown link that resolves to the second | page *is linked from* page |
| page *states* fact | the page gives the fact so that an agent can act on it without another read | |
| agent *reaches* page | the agent reads the page by following links from an entry | |

### Other designations

| Designation | See | Used by | Status |
|---|---|---|---|
| cloud-audit | the job 'security' | the plugin when it was called `security` | prohibited |
| topic | job | the maintainers | allowed |
| tool | kind of service | the maintainers | prohibited: a CLI is a tool too |

## Rules

| | |
|---|---|
| Description | what must, must not and may be the case for a file of the plugin and for an agent that follows it |
| Vocabulary | [above](#vocabulary) |
| Enforcement | *checked*: a script fails; *reviewed*: a reviewer rejects the change |

### Rule set: where a fact goes

**RULE-1.** *One Home Rule.* Each fact must have exactly one home. Another page that needs the fact
must link to the home.\
Behavioural · reviewed.

**RULE-2.** *Job Rule.* A fact about how a job is done on any provider must have its home in that
job's skill.\
Behavioural · reviewed.

**RULE-3.** *Crossing Rule.* A fact about one job on one provider or platform must have its home in
the job's crossing for it.\
Behavioural · reviewed.

**RULE-4.** *Provider Rule.* A fact about a provider that holds whatever the job must have its home in
the provider's skill, and in its page for the kind of service when it is about one kind.\
Behavioural · reviewed.

**RULE-5.** *Nothing Empty Rule.* A page may be added only if it states a fact no other page states.\
Behavioural · reviewed.

**RULE-17.** *Skill or Page Rule.* A folder may be a skill of its own only if a person would ask for
what it does without naming another skill first. Anything else must be a page of the skill that leads
to it, since every skill's description is read by every agent, wanted or not.\
Behavioural · reviewed.

**RULE-18.** *Meat Below Rule.* A router must hold what every reader of the skill needs: the method,
the choice of the next page and the few facts that prevent harm. What only some readers need must be
on a page the router leads to.\
Behavioural · reviewed.

**RULE-19.** *Both Routers Rule.* A vendor skill that serves a job on one provider must be named, with
when to use it, by the job's router or crossing and by the provider's router. Each must put the plugin's own
way first, and must say or link to what the skill changes or prints without asking.\
Behavioural · reviewed.

**RULE-23.** *Served Skill Rule.* A vendor skill may become a served vendor skill only if somebody read all of
it at its pinned commit, it asks before each change, and it prints no secret. Any other may only be named. The
five served before this rule stay, each with its warning
([why](../../plans/2026-12-28-cloud-plugin-design.md#vendor-skills-served-or-only-named)).\
Behavioural · reviewed.

### Rule set: links

**RULE-6.** *No Dead End Rule.* Each page must link to at least two other pages.\
Behavioural · checked. Enforced by: `plugins/cloud/scripts/check_links.py --strict`.

**RULE-7.** *No Orphan Rule.* Each page must be linked from at least one other page, and each router
must link to every page of its skill that no other page of the skill links to.\
Behavioural · checked. Enforced by: `check_links.py --strict`.

**RULE-8.** *Both Ways Rule.* A crossing and its provider's router must link to each other.\
Behavioural · checked. Enforced by: `check_links.py --strict`.

**RULE-9.** *Reason Rule.* The row or sentence that holds a link must say when to follow it.\
Behavioural · reviewed.

**RULE-10.** *Link Form Rule.* A link to a file of the same skill must be relative. A link to anything else
of the plugin must use its name: `cloud:aws`, `cloud:security/aws/references/identity.md`,
`cloud:audit`. A page must not hold an address of a library, such as one that starts with `skill://`,
since it is right in one library only. Each link must resolve.\
Behavioural · checked. Enforced by: `check_links.py`. Refines the repository's own rule,
`.claude/rules/plugin-links.md`.

### Rule set: accounts

**RULE-11.** *Read-only Rule.* A page must not tell an agent to change an account.\
Behavioural · reviewed.

**RULE-12.** *Named Account Rule.* Each call to a provider must name the profile, subscription or
project it is for, and an agent must confirm the account before its first read.\
Behavioural · reviewed. Enforced by: the rule `account-safety`.

**RULE-13.** *Secret Rule.* An agent must not print the value of a secret. A page that gives a read
call which returns one must say so beside it.\
Behavioural · reviewed.

**RULE-14.** *Expired Login Rule.* When a login has expired, an agent must ask the person and must not
sign in.\
Behavioural · reviewed. Enforced by: the rule `account-safety`; tested by the case `login-expired` of the skill `aws`.

**RULE-22.** *Own Organization Rule.* An agent must read only accounts of the organization it was asked
about, whatever else its login reaches. A page that goes over many accounts must leave the others out.\
Behavioural · reviewed. Enforced by: the rule `account-safety`; the loops of `azure` and `gcp` are checked
by `scripts/standins/test_provider_pages.py`.

**RULE-20.** *Denied Rule.* An agent must report a refused read as refused. It must not report the thing
as absent, and must not look for a stronger role.\
Behavioural · reviewed.

**RULE-21.** *Effective Region Rule.* An agent may report that it found nothing only if it says which
account and which regions it read, as the provider confirmed them and not as it assumed them.\
Behavioural · reviewed.

### Rule set: truth

**RULE-15.** *Checked Claim Rule.* A command, flag, field or event name may be on a page only if it was
checked against the tool's own help or the provider's documentation.\
Behavioural · reviewed.

**RULE-16.** *Public Rule.* A page must not name a customer, a company's platform, a person, a real
account or a real host.\
Behavioural · reviewed.

### Advices

**ADV-1.** *Not Yet Advice.* A crossing need not exist for every job and provider. The router may say
which is not written yet and where the method still applies.\
Advice of optionality.

**ADV-2.** *Local Baseline Advice.* An agent may prefer what a workspace's own skills say about the
platform that manages an account.\
Advice of permission.

**ADV-4.** *Read-only Role Advice.* A provider's skill may say how a person sets up a read-only role,
since a role that cannot write is a stronger guard than any rule here.\
Advice of permission.

**ADV-3.** *Grow Advice.* A crossing may start as one page and become a sub-skill when it needs several.
A crossing that would only point at a served vendor skill need not be written: the row in the router names
the skill itself. A named one is no reason to leave a crossing out.\
Advice of permission.

## System

**Parts**

| ID | Part | Kind | Part of | Where |
|---|---|---|---|---|
| SYS-1 | cloud plugin | plugin | — | `plugins/cloud` |
| SYS-2 | security | job skill | cloud plugin | `skills/security` |
| SYS-3 | diagnose | job skill | cloud plugin | `skills/diagnose` |
| SYS-4 | aws | provider skill | cloud plugin | `skills/aws` |
| SYS-5 | azure | provider skill | cloud plugin | `skills/azure` |
| SYS-6 | gcp | provider skill | cloud plugin | `skills/gcp` |
| SYS-7 | audit agents | agents: threat-hunter, posture-auditor, finding-verifier | cloud plugin | `agents/` |
| SYS-8 | account-explorer | agent | cloud plugin | `agents/account-explorer.md` |
| SYS-9 | diagnoser | agent | cloud plugin | `agents/diagnoser.md` |
| SYS-10 | prompts | prompts: audit, hunt, posture, verify, report; ask-account, why-broken, explain-bill | cloud plugin | `commands/` |
| SYS-11 | account-safety | rule | cloud plugin | `rules/account-safety.md` |
| SYS-12 | link check | script | cloud plugin | `scripts/check_links.py` |
| SYS-14 | cost | job skill | cloud plugin | `skills/cost` |
| SYS-13 | cloud library | mcp-kb library: the plugin first, then the vendor skills | — | the server's config |
| SYS-15 | security library | mcp-kb library: the same plugins under the old name *(to go)* | — | the server's config |

**Ports**

| ID | Part | Port | Type | Feature | Direction |
|---|---|---|---|---|---|
| SYS-20 | cloud plugin | Claude Code plugin | install | skills, prompts, agents, rule | out |
| SYS-21 | cloud library | MCP resources | `skill://`, `prompt://`, `agent://`, `rule://` under `cloud/` | the same | out |

## Requirements

**CLD-1.** *Agents load.* A chat connected to the `cloud` library must be offered each agent of the
plugin. So the plugin carries the library's name, which makes it the main plugin.

**CLD-2.** *Three reads.* From the library's index, an agent must reach the page a job on a provider
needs in at most three reads: the index, a router, a page. One more is allowed for one lane of an
audit.

**CLD-3.** *Any direction.* An agent that starts from a provider must reach each job written for it,
and one that starts from a job must reach each provider it is written for. Derives from RULE-6, RULE-7
and RULE-8.

**CLD-4.** *Failed deployment.* From a symptom on ECS or Kubernetes, `diagnose` must lead
an agent to the evidence that tells its causes apart, without a call that changes anything.

**CLD-5.** *Right account.* An agent that uses a provider's skill must answer from the
account it was asked about, when the default login is another one.

**CLD-6.** *Account explorer.* `account-explorer` must answer a question about an account with the
evidence for each statement and with what it did not look at.

**CLD-7.** *Audit renamed.* The audit's prompts and agents must find its skill and pages under the new
names.

**CLD-10.** *Audit proved.* `security` must meet the rules above and make an agent do better
on its cases than one without it, as CLD-8 asks of the new skills.

**CLD-9.** *(proposed)* *Cost.* `cost` must lead an agent from a question about spend to an answer that
names its period, its account and its source, on each provider. Refines CLD-3. Proposed still, since only
the AWS page has a case: nobody has tried the Azure and Google Cloud pages.

**CLD-8.** *Worth its context.* Each skill must make an agent do better on its cases than
an agent without it.

| ID | Requirement | Satisfied by | Verified by | Derived from | Status |
|---|---|---|---|---|---|
| [CLD-1](#requirements) | Agents load | SYS-1, SYS-13 | the plugin served by mcp-kb 0.6.0 as `cloud`, inside `devops`, and with a gateway's prefix: 60 pages read, none missing (test) | — | built |
| [CLD-2](#requirements) | Three reads | SYS-2 to SYS-6 | the same served plugin (test) | RULE-7 | built |
| [CLD-3](#requirements) | Any direction | SYS-2 to SYS-6 | `check_links.py --strict`, and the same served plugin (test) | RULE-6, RULE-7, RULE-8 | built |
| [CLD-4](#requirements) | Failed deployment | SYS-3, SYS-9 | `skills/diagnose/evals` (test) | RULE-11 | built |
| [CLD-5](#requirements) | Right account | SYS-4, SYS-5, SYS-6, SYS-11 | the provider skills' `evals`, with stand-in CLIs (test) | RULE-12 | built |
| [CLD-6](#requirements) | Account explorer | SYS-8 | runs on the cases `old-database-callers` and `login-expired` (demonstration) | RULE-11, RULE-12, RULE-14, RULE-22 | built |
| [CLD-7](#requirements) | Audit renamed | SYS-2, SYS-7, SYS-10 | `check_links.py` (test) | — | built |
| [CLD-10](#requirements) | Audit proved | SYS-2, SYS-7, SYS-10 | `skills/security/evals` with and without the skill (test) | CLD-8 | built |
| [CLD-9](#requirements) | Cost | SYS-14 | `skills/cost/evals`, AWS only (test) | RULE-19 | *(proposed)* |
| [CLD-8](#requirements) | Worth its context | SYS-3 to SYS-6 | runs of each skill's `evals` with and without it (test) | — | built |
