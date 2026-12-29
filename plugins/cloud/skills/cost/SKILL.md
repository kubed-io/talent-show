---
name: cost
description: "Use when someone asks what a cloud account costs or why: the bill jumped or looks wrong, 'what are we paying for', 'is this month going to be worse', what spends the most, a charge nobody recognises, a number for finance. On AWS, Azure or Google Cloud. Also when the figures you found show no jump and the person says there is one. Not for the price of something not built yet."
---

# Explain a bill

All of it only reads. Open the provider's page [below](#where-to-go) before the first call.

## Method

1. **Whose bill?** One account pays for many. The payer sees every charge; a member account, a subscription or a
   project sees its own, and never says that there is more. The default login is often a member. The payer's
   is the one whose bill lists other accounts too. Try only logins that you know are this organization's.
2. **Whole periods.** Run `date`. Compare the last finished month with the one before it. Months differ in
   length, so compare per day too. This month is not over: take its rate from whole days, without the
   newest two, still filling up. Say so.
3. **Kinds of charge before services.** Split into use, credits, refunds, tax, one-off fees and commitments.
   A credit under the same service can hide its growth, so compare **use without credits**, then say what
   they paid. A prepaid commitment is a jump in one month, and makes the use it covers look cheaper after.
4. **Find the change before the reason**: by service, then by account, then by kind of use, then by day. The day
   it began is the best clue. A fee explains the whole jump? Go on: compare the use of every account all the same.
5. **Then the reason**: what changed that day? No evidence? "Not known yet", and who could tell.
6. **What comes next**: use at its newest daily rate, plus fees that repeat, without those that don't. Give it
   with and without the credits: they end.

The person says it jumped and your figures don't? Suspect the account (1) and a net figure (3) first. Still
no jump? Say what you read, and ask which figure they saw.

## Where to go

| Bill | First | Then, a vendor's skill |
|---|---|---|
| AWS | [aws.md](references/aws.md): the payer, two calls for steps 2 to 4 | `aws-billing-and-cost-management`, if you have it, for savings, commitments, budgets. It leaves credits out, and creates enrolments, budgets, exports and endpoints unasked: stop there |
| Azure | [azure.md](references/azure.md): what the data leaves out, a plain query | `cost-analysis`, if the library has it: 92 days at most |
| Google Cloud | [gcp.md](references/gcp.md): the export, and a query for it | `gke-cost-analysis`, if you have it, for one cluster |
| Spend nobody recognises | [An intruder's spend](cloud:security/aws/references/service-abuse.md) | |

## What a reply is worth

| Reply | Say |
|---|---|
| Refused | "Could not read". Never zero |
| Empty | Not zero, until the same query finds another month's data |
| Cut short: it holds a token or link to more | Fetch the rest first. A filter on the output can drop the token, and a top-ten list the credits |
| The newest days | Not final: each page says how late data comes |

**Asking can cost money**: AWS bills each request, Google Cloud the data a query scans. Ask for few, wide replies, and
let a script add them up.

## The answer

| Part | Holds |
|---|---|
| First line | Why it changed, in money, and whether this month will be worse |
| Changes | One-off fees, use, credits, tax: together they make up the difference |
| Risk | What a credit or a commitment hides, and the bill when it ends |
| Basis | Whose bill, which months, with or without credits; that the newest days are incomplete; what is estimated |
| Not known | What was refused or is still open |
| Apart, to the person | How many billed requests you made, and their cost |
