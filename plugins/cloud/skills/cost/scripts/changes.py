#!/usr/bin/env python3
"""What moved between the last two finished months, per day, from replies of `aws ce get-cost-and-usage`.

usage: aws ce get-cost-and-usage ... --granularity MONTHLY --output json | changes.py
       changes.py <reply.json>...

Every row is printed, the largest change first, whether up or down: a credit is negative, and a list of
the largest amounts leaves it out. A reply that was cut short or cannot be read is not summed; exit 1.
"""
import json
import sys
from datetime import date


def days(period):
    return (date.fromisoformat(period["End"][:10]) - date.fromisoformat(period["Start"][:10])).days


def whole(period):
    return period["Start"][8:10] == period["End"][8:10] == "01" and date.fromisoformat(period["End"][:10]) <= date.today()


def report(path):
    text = sys.stdin.read() if path == "-" else open(path).read()
    if not text.strip():
        raise ValueError("no reply: could not read, not zero")
    reply = json.loads(text)
    if reply.get("NextPageToken"):
        raise ValueError("cut short: it has a NextPageToken. Fetch the rest first, or group by less")
    months = reply["ResultsByTime"]
    if not months:
        raise ValueError("no period in it: could not read, not zero")
    done = [i for i, m in enumerate(months) if whole(m["TimePeriod"])]
    if len(done) < 2:
        raise ValueError("it needs two finished months to compare")
    before, last = done[-2:]
    rows = {}
    for at, month in enumerate(months):
        found = month["Groups"] or ([{"Keys": ["total"], "Metrics": month["Total"]}] if month["Total"] else [])
        for group in found:
            amount = next(iter(group["Metrics"].values()))["Amount"]
            rows.setdefault(tuple(group["Keys"]), [0.0] * len(months))[at] = float(amount)
    if len(rows) > 1:
        rows["ALL",] = [sum(column) for column in zip(*rows.values())]
    lengths = [days(m["TimePeriod"]) for m in months]

    def change(row):
        return row[last] / lengths[last] - row[before] / lengths[before]

    was, now = (months[i]["TimePeriod"]["Start"][:7] for i in (before, last))
    print(f"== {path if path != '-' else 'reply'}: amounts, then the average day of {now} less the average day of {was} (a step, not a trend)")
    print("".join(f"{m['TimePeriod']['Start'][:7] + ('*' if m['Estimated'] else ''):>13}" for m in months), f"{'avg day':>11}")
    for key, row in sorted(rows.items(), key=lambda item: (item[0] != ("ALL",), -abs(change(item[1])))):
        print("".join(f"{amount:13.2f}" for amount in row), f"{change(row):+11.2f}  {' | '.join(key)}")
    for at, group in enumerate(reply.get("GroupDefinitions", [])):
        if group["Key"] == "LINKED_ACCOUNT" and len({key[at] for key in rows if key != ("ALL",)}) == 1:
            print("! one account only. A member sees no other: is this the account that pays the bill?")
    for month, length in zip(months, lengths):
        if month["Estimated"]:
            print(f"* {month['TimePeriod']['Start'][:7]}: {length} days, estimated, the newest ones incomplete")


status = 0
for name in sys.argv[1:] or ["-"]:
    try:
        report(name)
    except (OSError, ValueError, KeyError) as problem:
        print(f"== {name}: NOT SUMMED, {problem or type(problem).__name__}")
        status = 1
sys.exit(status)
