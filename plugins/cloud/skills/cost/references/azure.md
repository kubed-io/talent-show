# The bill on Azure

[azure](cloud:azure) has the subscription and the login. This page has what Cost Management does. It comes from the
vendor's docs and has not yet run on a real bill: say so in the answer, and compare one total with the console or the invoice.

| It leaves out | So |
|---|---|
| Credits, taxes and support charges | The invoice differs. A jump on the invoice alone may be a credit that ended: ask for the invoice |
| On pay-as-you-go: purchases of reservations, savings plans and Marketplace offers | A one-off may not show at all |
| Everything outside the scope you ask | A subscription shows itself only. A billing account or a management group shows them together |

A refusal can also mean that somebody has to turn on "view charges" for the agreement, not only that a role is missing
(`Cost Management Reader`).

One query. It is a `POST`, and it only reads:

```bash
az rest --method post \
  --url "https://management.azure.com/subscriptions/<id>/providers/Microsoft.CostManagement/query?api-version=2025-03-01" \
  --body '{"type": "ActualCost", "timeframe": "Custom",
    "timePeriod": {"from": "<yyyy-mm-01>T00:00:00Z", "to": "<last day, yyyy-mm-dd>T23:59:59Z"},
    "dataset": {"granularity": "Monthly", "aggregation": {"cost": {"name": "PreTaxCost", "function": "Sum"}},
      "grouping": [{"type": "Dimension", "name": "ChargeType"}, {"type": "Dimension", "name": "ServiceName"}]}}'
```

| Mind | Because |
|---|---|
| Data takes 8 to 24 hours, on pay-as-you-go up to 72 | The period closes about 72 hours after its end, and can still move until the fifth day. On pay-as-you-go it may not be a calendar month |
| `nextLink` in the reply | There are more rows: send the same body to that address, until it is empty |
| At most two groups | Then ask again with `SubscriptionName` or `ResourceId` |
| `AmortizedCost` instead of `ActualCost` | Spreads a reservation over its term |
| `429` | You asked for too many months at once or too often: wait as long as the reply says |
| More than one currency | Never add them up |

## Where next

| You want to | Go to |
|---|---|
| Look at the thing that spends | [azure](cloud:azure) |
| Write the answer | [cost](../SKILL.md#the-answer) |
