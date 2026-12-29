---
description: Find out why a deployment, rollout or service is failing, on ECS, Kubernetes or elsewhere in the cloud. Changes nothing.
argument-hint: "<what fails, since when> [which account or cluster]"
---
Find out why this fails: $ARGUMENTS

1. **Settle the place first**: the account and region, or the context and namespace. My words and this workspace don't say? Ask me. The
   default login is a guess.
2. **Hand it over** to a [diagnoser](cloud:diagnoser): what fails and since when, that place, what changed, what I suspect (as my guess),
   and how long the reply may be. Your list may give it a longer name, such as `kb-agents:cloud_diagnoser`. No such
   agent at all? Do it yourself, by [diagnose](cloud:diagnose).
3. **Tell me** the cause and how sure it is, what was ruled out, what to do, and what could not be read. Change nothing until I say
   so. The login has expired? Give me the command, and start again once I have signed in.

If nothing fails and I only want to know, it is [ask-account](cloud:ask-account).
