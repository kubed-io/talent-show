#!/usr/bin/env bash
# CloudTrail event history in every enabled region, one line per event, oldest first. Read-only, free.
#
#   events.sh <profile> <days, at most 90> <AttributeKey=value> [region ...]
#
#   events.sh audit 45 ReadOnly=false                         every change
#   events.sh audit 45 AccessKeyId=AKIAIOSFODNN7EXAMPLE       all one key did
#   events.sh audit 90 EventName=AssumeRole us-west-2         one event, one region
#
# Columns, tab-separated: time, region, event, who, access key id, source address, outcome, request.
# responseElements is never printed: for AssumeRole and the like it holds a session token.
# A region that failed, or was cut off at MAX_EVENTS (default 5000), is named on stderr, and the exit
# code is 1: what it held is unknown, not absent. Needs aws CLI v2 and jq.
set -u
P=${1:?profile}; DAYS=${2:?days}; WHAT=${3:?AttributeKey=value, e.g. ReadOnly=false}; shift 3
MAX=${MAX_EVENTS:-5000}
export AWS_PAGER="" AWS_RETRY_MODE=adaptive AWS_MAX_ATTEMPTS=10
START=$(date -u -d "$DAYS days ago" +%FT%TZ 2>/dev/null || date -u -v-"${DAYS}"d +%FT%TZ)
if [ $# -eq 0 ]; then
  REGIONS=$(aws ec2 describe-regions --profile "$P" --region us-east-1 --query 'Regions[].RegionName' --output text) || exit 2
  # shellcheck disable=SC2086
  set -- $REGIONS
fi
T=$(mktemp -d) || exit 2
trap 'rm -rf "$T"' EXIT

one() {
  aws cloudtrail lookup-events --profile "$P" --region "$1" --start-time "$START" --max-items "$MAX" --output json \
    --lookup-attributes "AttributeKey=${WHAT%%=*},AttributeValue=${WHAT#*=}" 2>"$T/$1.err" |
    jq -r '.Events[].CloudTrailEvent | fromjson | .userIdentity as $u | [
      .eventTime, .awsRegion, .eventName,
      (if $u.type == "AWSAccount" then "account " + $u.accountId
       elif $u.sessionContext.sessionIssuer.userName then $u.sessionContext.sessionIssuer.userName + "/" + ($u.arn // "" | sub(".*/"; ""))
       else $u.userName // $u.invokedBy // $u.type // "-" end),
      ($u.accessKeyId // "-"), (.sourceIPAddress // "-"),
      (.errorCode // (if .eventName == "ConsoleLogin" then "\(.responseElements.ConsoleLogin // "?"), MFA \(.additionalEventData.MFAUsed // "?")" else "ok" end)),
      (.requestParameters // {} | tostring | .[0:700])] | @tsv' >"$T/$1.tsv" 2>>"$T/$1.err"
  if [ "${PIPESTATUS[0]}" -ne 0 ] || [ -s "$T/$1.err" ]; then echo "$1: NOT READ: $(tr '\n' ' ' <"$T/$1.err" | head -c 200)"; return; fi
  [ "$(wc -l <"$T/$1.tsv")" -lt "$MAX" ] || echo "$1: CUT OFF at $MAX events, the newest ones; ask for fewer days"
}

# The limit of two requests a second is per region, so the regions go side by side.
for r in "$@"; do one "$r" >"$T/$r.note" & done
wait
cat "$T"/*.tsv | sort
echo "$# regions, $(cat "$T"/*.tsv | wc -l | tr -d ' ') events since $START, $WHAT" >&2
cat "$T"/*.note >&2
! grep -q . "$T"/*.note
