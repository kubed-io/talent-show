# The bill on AWS

[aws](cloud:aws) has the profile, the region and the login. This page has what Cost Explorer does.

## The payer

A member account sees its own costs only. The management account sees all.

1. `aws organizations describe-organization --profile <name> --query Organization.MasterAccountId --output text` names it, from
   any account.
2. Refused? List the logins with `aws configure list-profiles`, and pick those that belong to this organization, by name or because the
   person said so. **Never try them all**: another one may be another company's, and each try is a request on its bill. Unsure? Ask.
   Then one at a time, until one lists more than one account:

   ```bash
   aws ce get-cost-and-usage --profile <name> --region us-east-1 --granularity MONTHLY --metrics UnblendedCost \
     --time-period Start=<yyyy-mm-01>,End=<today> --group-by Type=DIMENSION,Key=LINKED_ACCOUNT \
     --query 'ResultsByTime[].Groups[].[Keys[0],Metrics.UnblendedCost.Amount]' --output text
   ```
3. None does? Then you may have read one member only: say so first in the answer, and ask for the payer's.

The bill is the payer's, so reading that profile is part of the question.

An account that joined or left an organization has lost sight of what it cost before.

## Two calls for steps 2 to 4

The end date is not included. Take the first of the month before last, and today. First the kinds of charge by service,
credits and all; then use alone, by account and kind of use:

```bash
aws ce get-cost-and-usage --profile <payer> --region us-east-1 --granularity MONTHLY --metrics UnblendedCost \
  --time-period Start=<yyyy-mm-01>,End=<today> --output json \
  --group-by Type=DIMENSION,Key=RECORD_TYPE Type=DIMENSION,Key=SERVICE | python3 scripts/changes.py
aws ce get-cost-and-usage --profile <payer> --region us-east-1 --granularity MONTHLY --metrics UnblendedCost \
  --time-period Start=<yyyy-mm-01>,End=<today> --output json \
  --filter '{"Not": {"Dimensions": {"Key": "RECORD_TYPE", "Values": ["Credit", "Refund", "Tax"]}}}' \
  --group-by Type=DIMENSION,Key=LINKED_ACCOUNT Type=DIMENSION,Key=USAGE_TYPE | python3 scripts/changes.py
```

[The script](../scripts/changes.py) prints every row, the largest change first; its path is from this skill's folder. No such folder
here? Save it first, or print every row yourself: credits are negative, and a list of the largest amounts leaves them out. The total
of the second call still holds one-off fees: take them off before you call it use.

The day it began: ask again with `--granularity DAILY`, no `--group-by`, and the kind of use that moved. Keep the `Not`, or the
credit hides the day. Take names for a filter from a reply: a wrong name gives nothing, and no error.

```bash
  --filter '{"And": [{"Not": {"Dimensions": {"Key": "RECORD_TYPE", "Values": ["Credit", "Refund", "Tax"]}}},
    {"Dimensions": {"Key": "USAGE_TYPE", "Values": ["<name>"]}}]}'
```

| Mind | Because |
|---|---|
| Each page of each `ce` reply costs 0.01 dollars | Count them, and say it in the answer |
| Data arrives at least once a day, some of it later | The month is final with its invoice; `Estimated: true` until then |
| `NextPageToken` in a reply | The CLI does not fetch the next page of this call by itself: ask again with `--next-page-token`, and give the script **all** pages at once, as files, in order. The last page alone looks complete |
| At most two groups; `Total` is empty when there is one | Add up the groups |
| `UnblendedCost` puts an upfront fee on the day it was paid | `AmortizedCost` spreads it over its term: ask for both when a commitment was bought (`savingsplans describe-savings-plans`) |
| Savings Plan "covered usage" and "negation" cancel out | They are not a saving. The plan's fee is the cost |
| `get-cost-forecast` | It goes on from the past: check it against the newest daily rate |
| `get-cost-comparison-drivers` | Compares two whole months and names what drove the change. It needs a permission of its own |
| `get-cost-and-usage-with-resources` | Which resource, for the last 14 days, if somebody turned it on |

"EC2 - Other" is not machines: NAT gateways, disks, traffic. Its usage types say which.

## Where next

| You want to | Go to |
|---|---|
| Find what changed on the day it began | `cloudtrail lookup-events`, 90 days: [CloudTrail](cloud:security/aws/references/cloudtrail.md) |
| Look at the thing that spends | [services.md](cloud:aws/references/services.md) |
| Write the answer | [cost](../SKILL.md#the-answer) |
