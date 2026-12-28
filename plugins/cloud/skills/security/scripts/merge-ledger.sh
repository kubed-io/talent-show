#!/usr/bin/env bash
# Merge an audit's append-only ledgers. Lines for one finding id merge in time order, later fields
# overriding earlier ones (a verifier's line adds status and verify without repeating the title).
# Coverage lines merge per account, region and domain. Provider-neutral; reads local files only.
#
#   merge-ledger.sh <run-folder>
#
# Writes findings-merged.json and coverage-merged.json in the run folder and prints counts. What the
# merge drops or the counts leave out is named on a line that starts with CHECK, and the exit code is 1.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"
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

check() { if [ -n "$2" ] && [ "$2" != 0 ]; then echo "CHECK: $1: $2"; LOST=1; fi; }
LOST=0
check "findings with no id, which the merge drops" "$(jq -s 'map(select(.id == null)) | length' findings.jsonl)"
check "one id with two titles, perhaps two findings of which the later hides the first" \
  "$(jq -rs 'map(select(.id != null and .title != null)) | group_by(.id) | map(select(map(.title) | unique | length > 1) | .[0].id) | join(" ")' findings.jsonl)"
check "status not open, verified, downgraded, dropped or explained, so not in the counts by severity" \
  "$(jq -r 'map(select(.status // "open" | IN("open","verified","downgraded","dropped","explained") | not) | .id) | join(" ")' findings-merged.json)"
check "severity missing, or not critical, high, medium or low, so not in the counts" \
  "$(jq -r 'map(select(.kind != "note" and (.severity // "" | IN("critical","high","medium","low") | not)) | .id) | join(" ")' findings-merged.json)"
n=$(jq -s 'map(select(.account == null or .domain == null)) | length' coverage.jsonl)
[ "$n" -eq 0 ] || check "coverage without an account or a domain, which the merge drops" "$n coverage line(s)"
exit $LOST
