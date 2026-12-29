#!/usr/bin/env bash
# CloudTrail event history in every enabled region, one line per event, oldest first. Read-only, free.
#
#   events.sh <profile> <days, 1 to 90> <AttributeKey=value> [region ...]
#
#   events.sh audit 45 ReadOnly=false                         every change
#   events.sh audit 45 AccessKeyId=AKIAIOSFODNN7EXAMPLE       all one key did
#   events.sh audit 90 EventName=AssumeRole us-west-2         one event, one region
#
# Columns, tab-separated: time, region, event, who, access key id, source address, outcome, request.
# responseElements is never printed: for AssumeRole and the like it holds a session token. In the
# request, values that look like a secret or a variable are [hidden], and a long one ends in [cut]:
# look at the thing itself, since what was cut may be the stranger in a policy.
# What could not be read is named on stderr as NOT READ or CUT OFF, and the exit code is 1: what it
# held is unknown, not absent. Exit 2: nothing was read at all. Needs aws CLI v2 and jq.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"   # zsh would run it, and lose the errors
set -u
P=${1:?profile}; DAYS=${2:?days}; WHAT=${3:?AttributeKey=value, e.g. ReadOnly=false}; shift 3
MAX=${MAX_EVENTS:-5000}
case $DAYS in *[!0-9]*) DAYS=0 ;; esac
if [ "$DAYS" -lt 1 ] || [ "$DAYS" -gt 90 ]; then
  echo "events.sh: days must be 1 to 90, which is all that event history holds. Nothing was read." >&2; exit 2
fi
export AWS_PAGER="" AWS_RETRY_MODE=adaptive AWS_MAX_ATTEMPTS=10
START=$(date -u -d "$DAYS days ago" +%FT%TZ 2>/dev/null || date -u -v-"${DAYS}"d +%FT%TZ)
if [ $# -eq 0 ]; then
  REGIONS=$(aws ec2 describe-regions --profile "$P" --region us-east-1 --query 'Regions[].RegionName' --output text)
  # shellcheck disable=SC2086
  set -- $REGIONS
  [ $# -gt 0 ] || { echo "events.sh: no list of regions. Nothing was read." >&2; exit 2; }
fi
T=$(mktemp -d) || exit 2
trap 'rm -rf "$T"' EXIT

# END proves that the whole reply was read; an event that cannot be read is counted, not dropped.
# shellcheck disable=SC2016
PROGRAM='
def hide: walk(if type == "object" then
      (if has("name") and has("value") then .value = "[hidden]" else . end)
      | with_entries(
          if .key | test("passw(or)?d|passphrase|token$|secret$|secret_?(string|binary|access_?key)|(private|api)_?key|parametervalue|userdata"; "i")
          then .value = "[hidden]"
          elif (.key | test("^(environment|environmentvariables|variables)$"; "i")) and (.value | type) == "object"
          then .value |= map_values(if type == "object" then . else "[hidden]" end) else . end)
    else . end)
  | tostring | gsub("(IQoJ|FwoG|FQoG|AgoJ)[A-Za-z0-9+/=]{20,}"; "[hidden]") | gsub("://[^/@\" ]+@"; "://[hidden]@");
(.Events[] | try (.CloudTrailEvent | fromjson | .userIdentity as $u | [
  .eventTime, .awsRegion, .eventName,
  (if $u.type == "AWSAccount" then "account " + $u.accountId
   elif $u.sessionContext.sessionIssuer.userName then $u.sessionContext.sessionIssuer.userName + "/" + ($u.arn // "" | sub(".*/"; ""))
   else $u.userName // $u.invokedBy // $u.type // "-" end),
  ($u.accessKeyId // "-"), (.sourceIPAddress // "-"),
  (.errorCode // (if .eventName == "ConsoleLogin" then "\(.responseElements.ConsoleLogin // "?"), MFA \(.additionalEventData.MFAUsed // "?")" else "ok" end)),
  (.requestParameters // {} | hide | if length > 700 then .[0:700] + " [cut]" else . end)] | @tsv) catch "UNREADABLE"), "END"'

one() {
  local all bad
  aws cloudtrail lookup-events --profile "$P" --region "$1" --start-time "$START" --max-items "$MAX" --output json \
    --lookup-attributes "AttributeKey=${WHAT%%=*},AttributeValue=${WHAT#*=}" 2>"$T/$1.err" | jq -r "$PROGRAM" >"$T/$1.raw" 2>>"$T/$1.err"
  if [ "${PIPESTATUS[0]}" -ne 0 ] || [ "$(tail -n 1 "$T/$1.raw")" != END ]; then
    echo "$1: NOT READ: $(tr '\n' ' ' <"$T/$1.err" | head -c 200)"; return
  fi
  grep -vx -e END -e UNREADABLE "$T/$1.raw" >"$T/$1.tsv"
  all=$(($(wc -l <"$T/$1.raw") - 1)); bad=$(grep -cx UNREADABLE "$T/$1.raw")
  [ "$bad" -eq 0 ] || echo "$1: $bad events NOT READ: not in the form this script knows"
  [ "$all" -lt "$MAX" ] || echo "$1: CUT OFF at $MAX events. Only the newest are here, and fewer days will not bring the older ones: raise MAX_EVENTS, or ask for one key, name or event"
}

# The limit of two requests a second is per region, so the regions go side by side.
for r in "$@"; do one "$r" >"$T/$r.note" & done
wait
FOUND=$(cat "$T"/*.tsv 2>/dev/null | wc -l | tr -d ' ')
cat "$T"/*.tsv 2>/dev/null | sort
cat "$T"/*.note >&2
echo "$# regions, $(grep -L ': NOT READ' "$T"/*.note | wc -l | tr -d ' ') of them read: $FOUND events since $START, $WHAT" >&2
case $WHAT in EventName=*) [ "$FOUND" -gt 0 ] ||
  echo "The lookup is exact: is ${WHAT#*=} the name CloudTrail writes? Lambda's carry a version" >&2 ;; esac
! grep -q . "$T"/*.note
