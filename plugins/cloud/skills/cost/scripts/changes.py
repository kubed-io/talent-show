#!/usr/bin/env python3
"""What moved between the last two finished months, per day, from replies of `aws ce get-cost-and-usage`.

usage: aws ce get-cost-and-usage ... --granularity MONTHLY --output json | changes.py
       changes.py <page 1.json> <page 2.json>...      the pages of one reply, in order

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


def read(paths):
    """One reply from its pages: a month can go on from one page to the next."""
    months, pages = {}, []
    for path in paths:
        text = sys.stdin.read() if path == "-" else open(path).read()
        if not text.strip():
            raise ValueError("no reply: could not read, not zero")
        pages.append(json.loads(text))
        for month in pages[-1]["ResultsByTime"]:
            kept = months.setdefault(month["TimePeriod"]["Start"], {**month, "Groups": []})
            kept["Groups"] = kept["Groups"] + month["Groups"]
    if pages[-1].get("NextPageToken"):
        raise ValueError("cut short: the last page has a NextPageToken. Give every page in order, or group by less")
    if not all(page.get("NextPageToken") for page in pages[:-1]):
        raise ValueError("not the pages of one reply: only the last may lack a NextPageToken")
    return {**pages[0], "ResultsByTime": [months[start] for start in sorted(months)]}


def report(paths):
    reply = read(paths)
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
    empty = [m["TimePeriod"]["Start"][:7] for at, m in enumerate(months) if not any(row[at] for row in rows.values())]
    if len(empty) == len(months):
        raise ValueError("nothing in any month: a wrong name in a filter gives that too. Not zero until you know")
    if len(rows) > 1:
        rows["ALL",] = [sum(column) for column in zip(*rows.values())]
    lengths = [days(m["TimePeriod"]) for m in months]

    def change(row):
        return row[last] / lengths[last] - row[before] / lengths[before]

    was, now = (months[i]["TimePeriod"]["Start"][:7] for i in (before, last))
    print(f"== {' '.join(paths) if paths != ['-'] else 'reply'}: amounts, then the average day of {now} less the average day of {was} (a step, not a trend)")
    print("".join(f"{m['TimePeriod']['Start'][:7] + ('*' if m['Estimated'] else ''):>13}" for m in months), f"{'avg day':>11}")
    for key, row in sorted(rows.items(), key=lambda item: (item[0] != ("ALL",), -abs(change(item[1])))):
        print("".join(f"{amount:13.2f}" for amount in row), f"{change(row):+11.2f}  {' | '.join(key)}")
    for at, group in enumerate(reply.get("GroupDefinitions", [])):
        if group["Key"] == "LINKED_ACCOUNT" and len({key[at] for key in rows if key != ("ALL",)}) == 1:
            print("! one account only. A member sees no other: is this the account that pays the bill?")
    for start in empty:
        print(f"! {start}: nothing in it. Not zero until you know why: did this account see its bill then?")
    for month, length in zip(months, lengths):
        if month["Estimated"]:
            print(f"* {month['TimePeriod']['Start'][:7]}: {length} days, estimated, the newest ones incomplete")


names = sys.argv[1:] or ["-"]
try:
    report(names)
except (OSError, ValueError, KeyError) as problem:
    print(f"== {' '.join(names)}: NOT SUMMED, {problem or type(problem).__name__}")
    sys.exit(1)
