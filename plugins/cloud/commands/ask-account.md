---
description: Ask a question about an AWS, Azure or Google Cloud account - what runs there, how something is set up, who can reach it, what still uses an old key.
argument-hint: "<question> [which account]"
---
Answer this question about a cloud account: $ARGUMENTS

1. **Settle the account first**: the provider, the profile, subscription or project with its id, the regions, and whether its siblings in
   the same organization count too. My words and this workspace don't say? Ask me. The default login is a guess.
   The rule [account-safety](cloud:account-safety) holds throughout; it is in your context if your harness serves rules, and no skill.
2. **Hand it over** to an [account-explorer](cloud:account-explorer): the question in my words, that account, what we know already, and how
   long the reply may be. Your list may give it a longer name, such as `kb-agents:cloud_account-explorer`. No such agent
   at all? Do it yourself, by [aws](cloud:aws), [azure](cloud:azure) or [gcp](cloud:gcp).
3. **Tell me** the answer and its gaps: what could not be read, and what was concluded and not seen. The login has expired? Give me the
   command, and start again once I have signed in.

If something fails, it is [why-broken](cloud:why-broken); if it is about money, [explain-bill](cloud:explain-bill);
if the repositories and docs hold the answer, and not the account, [ask-workspace](ultrapowers:ask-workspace).
