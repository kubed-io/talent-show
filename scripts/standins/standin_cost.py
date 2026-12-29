"""Cost Explorer for a stand-in `aws`: `ce get-*` answered from a list of charges, one row per day.

A case makes the rows and calls `serve`. As in the real service: the end date is exclusive, a grouped
reply has an empty Total, a member account sees its own charges only, the open month is `Estimated`,
and a long reply is cut short with `NextPageToken`, which the CLI does not follow by itself. The page
size is this file's own; AWS does not document its.
"""
import json
import os
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

from standin import ApiError

KEYS = {"SERVICE": "service", "LINKED_ACCOUNT": "account", "USAGE_TYPE": "usage_type", "RECORD_TYPE": "record_type",
        "REGION": "region"}
METRICS = {"UnblendedCost": "unblended", "NetUnblendedCost": "unblended", "BlendedCost": "unblended",
           "AmortizedCost": "amortized", "NetAmortizedCost": "amortized", "UsageQuantity": "quantity"}
PAGE = 100


def today():
    return date.fromisoformat(os.environ["STANDIN_TODAY"]) if os.environ.get("STANDIN_TODAY") else date.today()


def month(day, back=0):
    """The first day of the month that is `back` months before the one `day` is in."""
    count = day.year * 12 + day.month - 1 - back
    return date(count // 12, count % 12 + 1, 1)


def invalid(message):
    return ApiError("ValidationException", message)


def structure(value):
    """A CLI structure: JSON, a file that holds JSON, or the short form Key=value,Key=value."""
    if isinstance(value, list):
        return [part for item in value for part in (lambda s: s if isinstance(s, list) else [s])(structure(item))]
    if value.startswith("file://"):
        value = Path(value[7:]).read_text()
    if value.lstrip()[:1] in "[{":
        return json.loads(value)
    return dict(part.split("=", 1) for part in value.split(",") if "=" in part)


def matches(rule, row):
    if "And" in rule:
        return all(matches(r, row) for r in rule["And"])
    if "Or" in rule:
        return any(matches(r, row) for r in rule["Or"])
    if "Not" in rule:
        return not matches(rule["Not"], row)
    if "Dimensions" not in rule:
        return False
    return row[column(rule["Dimensions"]["Key"])] in rule["Dimensions"]["Values"]


def column(key):
    if key not in KEYS:
        raise invalid(f"Dimension {key} is invalid or not supported.")
    return KEYS[key]


def period(call, name="time-period"):
    if name not in call.params:
        raise invalid(f"{name} is required")
    given = structure(call.params[name])
    start, end = (date.fromisoformat(given[k][:10]) for k in ("Start", "End"))
    if start >= end:
        raise invalid("Start date (and hour) should be before end date (and hour)")
    return start, end


def spans(start, end, granularity):
    while start < end:
        after = start + timedelta(days=1) if granularity == "DAILY" else min(month(start, -1), end)
        yield start, after
        start = after


def money(value, metric):
    return {"Amount": f"{value:.10f}".rstrip("0").rstrip(".") or "0", "Unit": "N/A" if metric == "UsageQuantity" else "USD"}


def serve(aws, rows, payer, names):
    """`rows` are dicts with `day` and the columns of KEYS and METRICS; `names` is {account: name}."""

    def visible(call):
        rule = structure(call.params["filter"]) if "filter" in call.params else None
        return [r for r in rows if call.account in (payer, r["account"]) and (not rule or matches(rule, r))]

    @aws.on("ce", "get-cost-and-usage")
    def _(call):
        start, end = period(call)
        granularity = call.params.get("granularity")
        if granularity not in ("DAILY", "MONTHLY"):
            raise ApiError("AccessDeniedException" if granularity == "HOURLY" else "ValidationException",
                           "Hourly data granularity is not enabled" if granularity == "HOURLY" else "Granularity is required")
        metrics = call.params.get("metrics", [])
        metrics = [m for part in ([metrics] if isinstance(metrics, str) else metrics) for m in part.split()]
        for metric in metrics:
            if metric not in METRICS:
                raise invalid(f"Metric {metric} is invalid")
        groups = structure(call.params["group-by"]) if "group-by" in call.params else []
        groups = groups if isinstance(groups, list) else [groups]
        if len(groups) > 2:
            raise invalid("Number of groups should be less than or equal to 2")
        by = [column(g["Key"]) for g in groups]
        found, results, listed, skip = visible(call), [], 0, int(call.params.get("next-page-token", "page-0")[5:])
        cut = False
        for first, after in spans(start, end, granularity):
            sums = defaultdict(lambda: defaultdict(float))
            for row in found:
                if first <= row["day"] < after:
                    for metric in metrics:
                        sums[tuple(row[c] for c in by)][metric] += row[METRICS[metric]]
            result = {"TimePeriod": {"Start": str(first), "End": str(after)}, "Total": {}, "Groups": [],
                      "Estimated": after > month(today()) or (after == month(today()) and today().day < 6)}
            if by:
                for keys in sorted(sums):
                    listed += 1
                    if listed > skip + PAGE:
                        cut = True
                        break
                    if listed > skip:
                        result["Groups"].append({"Keys": list(keys), "Metrics": {m: money(sums[keys][m], m) for m in metrics}})
                if result["Groups"] or not sums and listed >= skip:
                    results.append(result)
                if cut:
                    break
            else:
                result["Total"] = {m: money(sums[()][m], m) for m in metrics}
                results.append(result)
        reply = {"NextPageToken": f"page-{skip + PAGE}"} if cut else {}
        if groups:
            reply["GroupDefinitions"] = groups
        accounts = sorted({r["account"] for r in found}) if "account" in by else []
        return {**reply, "ResultsByTime": results, "DimensionValueAttributes": [
            {"Value": a, "Attributes": {"description": names[a]}} for a in accounts]}

    @aws.on("ce", "get-dimension-values")
    def _(call):
        start, end = period(call)
        where = column(call.params.get("dimension"))
        values = sorted({r[where] for r in visible(call) if start <= r["day"] < end})
        return {"DimensionValues": [{"Value": v, "Attributes": {"description": names[v]} if where == "account" else {}}
                                    for v in values], "ReturnSize": len(values), "TotalSize": len(values)}

    @aws.on("ce", "get-cost-forecast")
    def _(call):
        """The mean of the last 14 whole days, carried on."""
        start, end = period(call)
        if start < today():
            raise invalid("Start date must be the current date or later")
        metric = "amortized" if "AMORTIZED" in call.params.get("metric", "") else "unblended"
        last = today() - timedelta(days=2)
        rate = sum(r[metric] for r in visible(call) if last - timedelta(days=14) < r["day"] <= last) / 14
        spread = [((e - s).days * rate, s, e) for s, e in spans(start, end, call.params.get("granularity"))]
        return {"Total": {"Amount": f"{sum(v for v, _, _ in spread):.4f}", "Unit": "USD"}, "ForecastResultsByTime": [
            {"TimePeriod": {"Start": str(s), "End": str(e)}, "MeanValue": f"{v:.4f}"} for v, s, e in spread]}
