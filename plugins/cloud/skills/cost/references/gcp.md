# The bill on Google Cloud

[gcp](cloud:gcp) has the project and the login. No `gcloud` command returns what was spent. The figures are in the console's
billing reports, and in BigQuery if somebody turned on the export. This page comes from the vendor's docs and has not yet run on a
real bill: say so in the answer, and compare one total with the console or the invoice.

1. Which billing account pays: `gcloud billing projects describe <id> --format='value(billingAccountName)'`. It may pay for
   other projects too.
2. The export is a table `gcp_billing_export_v1_<billing account>`, perhaps in another project. Ask where, and take the name from
   `bq ls -n 1000 <project>:<dataset>`.
3. No export? Say that you could not read the costs, and ask for the console's report. Turning it on is a write,
   and it reaches back to the start of the previous month at most, or not at all in a single-region dataset.

What the query scans is billed. First with `--dry_run`, which says how much; then with `--maximum_bytes_billed=<bytes>` in its place.
Keep `--max_rows`: without it `bq` prints 100 rows and does not say that there were more, and here those are the newest month:

```bash
bq query --project_id=<id> --use_legacy_sql=false --max_rows=100000 --dry_run '
SELECT invoice.month, cost_type, service.description AS service, project.id AS project,
  SUM(cost) AS cost,
  SUM(IFNULL((SELECT SUM(c.amount) FROM UNNEST(credits) c), 0)) AS credits
FROM `<project>.<dataset>.gcp_billing_export_v1_<billing account>`
WHERE invoice.month IN ("<yyyymm>", "<yyyymm>")
GROUP BY 1, 2, 3, 4 ORDER BY 1, 5 DESC'
```

| Mind | Because |
|---|---|
| Data usually takes a day, sometimes more | The newest days are too low |
| `cost` is before credits, and `credits` is negative | What is paid is the two added up. Discounts for commitments and sustained use can be credits too, beside promotions: group by `c.type` in a second query, `FROM <table>, UNNEST(credits) c` with `SUM(c.amount)`, to part them. Only promotions run out like money. Leave `SUM(cost)` out there: it counts a row once per credit |
| `cost_type` | `regular`, `tax`, `adjustment` or `rounding_error` |
| `invoice.month` against `usage_start_time` | Late use lands on the next invoice. For "when did it begin", group by day of `usage_start_time` |
| A day starts at midnight in US Pacific time | In the console's reports |

## Where next

| You want to | Go to |
|---|---|
| Look at the thing that spends | [gcp](cloud:gcp) |
| Write the answer | [cost](../SKILL.md#the-answer) |
