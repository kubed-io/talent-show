# cloud

Ask about your [AWS](https://aws.amazon.com), [Azure](https://azure.microsoft.com) or
[Google Cloud](https://cloud.google.com) account, and get an answer that says what it rests on: what was read, what was
concluded, and what could not be read. It only reads. The many calls happen in a subagent, so your chat gets the answer and
not the noise.

You need to remember a few prompts, and nothing about the skills behind them:

- **[ask-account](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/commands/ask-account.md)**: what runs there, how it is set up, who can reach it, what still uses the
  old key.
- **[why-broken](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/commands/why-broken.md)**: why a deployment on [ECS](https://aws.amazon.com/ecs/) or
  [Kubernetes](https://kubernetes.io) fails, how sure that is, and what was ruled out. Your own guess is tested like any other.
- **[explain-bill](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/commands/explain-bill.md)**: why the bill jumped, and whether this month will be worse.
- **[audit](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/commands/audit.md)**: a security audit of an AWS account as if an attacker is in it now, with the findings that matter checked a second time.

It names the account on every call, stays out of other companies' accounts that your login happens to reach, prints no secret,
and never signs in for you.

## Start

In [Claude Code](https://code.claude.com/docs/en/overview), with your cloud's own CLI signed in:

```
/plugin marketplace add kubed-io/talent-show
/plugin install cloud@talent-show
```

Then ask, and name the account; `stg-readonly` stands for a profile of yours:

```
/cloud:ask-account what image is the checkout service on, and how many tasks run? aws, profile stg-readonly, eu-west-1
```

## Go further

The knowledge is in skills that you can also read by hand: [aws](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/aws/SKILL.md), [azure](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/azure/SKILL.md),
[gcp](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/gcp/SKILL.md), [diagnose](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/diagnose/SKILL.md), [cost](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/cost/SKILL.md) and
[security](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/skills/security/SKILL.md). Installed as a plugin, Claude Code does not load the
[account-safety](https://github.com/kubed-io/talent-show/blob/main/plugins/cloud/rules/account-safety.md) rule: copy it to your `.claude/rules/`.
