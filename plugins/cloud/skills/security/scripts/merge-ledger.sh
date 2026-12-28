#!/usr/bin/env bash
# Merge an audit's append-only ledgers. Lines for one finding id merge in time order, later fields
# overriding earlier ones (a verifier's line adds status and verify without repeating the title).
# Coverage lines merge per account, region and domain. Provider-neutral; reads local files only.
#
#   merge-ledger.sh <run-folder>
#
# Writes findings-merged.json and coverage-merged.json in the run folder and prints counts.
set -eu
RUN=${1:?run folder}
cd "$RUN"
jq -s 'map(select(.id != null))
       | sort_by(.t // "")
       | group_by(.id)
       | map(reduce .[] as $l ({}; . + $l))
       | sort_by(.account // "", .id)' findings.jsonl > findings-merged.json
jq -s 'map(select(.account != null and .domain != null))
       | group_by([.account, (.region // "all"), .domain])
       | map(reduce .[] as $l ({}; . + $l))' coverage.jsonl > coverage-merged.json
echo "findings: $(jq length findings-merged.json)  coverage rows: $(jq length coverage-merged.json)"
echo "by status:"
jq -r 'group_by(.status // "open") | .[] | "  \(.[0].status // "open"): \(length)"' findings-merged.json
echo "reportable (open, verified or downgraded; medium or above), by severity:"
jq -r '[.[] | select((.status // "open") | test("^(open|verified|downgraded)$"))
             | select((.severity // "") | test("^(critical|high|medium)$"))]
       | group_by(.severity) | .[] | "  \(.[0].severity): \(length)"' findings-merged.json
echo "still open and needing verification (leads, or gaps of medium or above):"
jq -r '[.[] | select((.status // "open") == "open")
             | select(.kind == "lead" or ((.severity // "") | test("^(critical|high|medium)$")))] | length' findings-merged.json
echo "missing title or account after merge: $(jq '[.[] | select(.title == null or .account == null)] | length' findings-merged.json)"
