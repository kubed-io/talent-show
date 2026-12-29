#!/usr/bin/env bash
# Summarise what preflight.sh saved: one block per account, regions with identical detector
# coverage grouped on one line. Reads local files only.
#
#   preflight-summary.sh <run-folder> [profile ...]     (default: every profile preflighted)
#
# "off", "none" and 0 are printed only for a read that worked, or for the one error that means it.
# Anything else is NOT READ: record it as `denied`, and look at the .err file for the reason. What
# each service says when it is off: ../references/preflight.md. Exit 1: a preflight is missing or
# did not finish.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"
set -u
RUN=${1:?run folder}; shift
cd "$RUN/evidence/preflight" || { echo "No preflight in $RUN: NOT READ" >&2; exit 1; }
[ $# -gt 0 ] || set -- */
CODE=0

# val <file> <jq> [<error that means "not set"> <what to print for it>]
val() {
  local out
  if [ -s "$d/$1" ]; then
    if out=$(jq -r "$2" "$d/$1" 2>/dev/null) && [ -n "$out" ]; then echo "$out"; else echo "NOT READ"; fi
  elif [ -n "${3:-}" ] && grep -qsE "$3" "$d/$1.err"; then echo "$4"
  else echo "NOT READ"; fi
}
code() { sed -n 's/.*occurred (\([A-Za-z]*\)).*/\1/p' "$1" 2>/dev/null | head -n 1; }

SELECTORS='if .AdvancedEventSelectors then [.AdvancedEventSelectors[] | (.Name // "-") + " {"
    + ([.FieldSelectors[] | .Field as $f | to_entries[] | select((.value | type) == "array" and (.value | length) > 0) | "\($f) \(.key) \(.value | join(","))"] | join(" & ")) + "}"
    + (if any(.FieldSelectors[]; .Field == "readOnly" and (.Equals == ["false"] or .NotEquals == ["true"])) then " WRITE-ONLY" else "" end)] | join(" | ")
  else [.EventSelectors[] | "read-write=\(.ReadWriteType) management=\(.IncludeManagementEvents) data-resources=\(.DataResources | length)"
    + (if (.ExcludeManagementEventSources // []) != [] then " excluded=\(.ExcludeManagementEventSources | join(","))" else "" end)] | join(" | ") end'
LIFECYCLE='[.Rules[] | "\(.Status):" + ([(.Expiration.Days // empty | "after \(.)d"), (.Expiration.Date // empty | "on \(.)"),
    (.NoncurrentVersionExpiration.NoncurrentDays // empty | "old versions after \(.)d")] | if . == [] then "deletes nothing" else join(" and ") end)] | join("; ")'

for d in "$@"; do
  d=${d%/}
  if [ ! -d "$d" ]; then echo "=== $d: NOT READ, no preflight of it here"; CODE=1; continue; fi
  echo "=== $d  account=$(val identity.json .Account)  alias=$(val aliases.json '.AccountAliases | if . == [] then "none" else join(",") end')"
  if [ ! -e "$d/finished" ]; then echo "NOT FINISHED: preflight.sh stopped on the way, so this is a part of the account at most"; CODE=1; fi
  echo "identity: $(val identity.json '.Arn | sub("/[^/]*$"; "/...")')"
  echo "org: $(val organization.json '.Organization | "\(.Id) management=\(.MasterAccountId)"' AWSOrganizationsNotInUseException none)"
  regions=$(jq -r '.Regions[].RegionName' "$d/regions.json" 2>/dev/null)
  [ -n "$regions" ] || { echo "regions enabled: NOT READ, and so nothing per region"; continue; }
  echo "regions enabled: $(echo "$regions" | wc -l | tr -d ' ')  opted into: $(val region-optin.json '[.Regions[] | select(.RegionOptStatus == "ENABLED") | .RegionName] | if . == [] then "none" else join(",") end')"
  echo "security contact: $(val security-contact.json '"set"' ResourceNotFoundException none)  password policy: $(val password-policy.json '"set"' NoSuchEntity none)"
  echo "iam: $(val account-summary.json '.SummaryMap | "users=\(.Users) roles=\(.Roles) mfa-devices=\(.MFADevices) root-mfa=\(.AccountMFAEnabled) root-keys=\(.AccountAccessKeysPresent) identity-providers=\(.Providers // 0)"')"

  unread=; for r in $regions; do [ "$(val "trails-in/$r.json" '.trailList | type')" = array ] || unread="$unread $r"; done
  found=$(jq '.trailList | length' "$d/trails.json" 2>/dev/null)
  echo "trails: $([ "${found:-0}" -eq 0 ] && [ -n "$unread" ] && echo "none seen" || echo "${found:-NOT READ}")${unread:+, NOT READ in$unread}"
  jq -r '.trailList[]? | "  \(.Name) home=\(.HomeRegion) multi-region=\(.IsMultiRegionTrail) org=\(.IsOrganizationTrail) validation=\(.LogFileValidationEnabled) kms=\(.KmsKeyId != null) logs-group=\(.CloudWatchLogsLogGroupArn != null) bucket=\(.S3BucketName)"' "$d/trails.json" 2>/dev/null
  for n in $(jq -r '.trailList[]? | (.TrailARN | sub(".*/"; "")) + "_" + .HomeRegion' "$d/trails.json" 2>/dev/null); do
    echo "  status $n: $(val "trail-status-$n.json" '"logging=\(.IsLogging) since=\(.StartLoggingTime // "-") stopped=\(.StopLoggingTime // "-") last-delivery=\(.LatestDeliveryTime // "-") delivery-error=\(.LatestDeliveryError // "-")"')"
    echo "  selectors $n: $(val "trail-selectors-$n.json" "$SELECTORS")"
  done
  for b in $(jq -r '.trailList[]?.S3BucketName // empty' "$d/trails.json" 2>/dev/null | sort -u); do
    if [ ! -s "$d/bucket-location-$b.json" ]; then
      case $(code "$d/bucket-location-$b.json.err") in
        NoSuchBucket) echo "  bucket $b: NoSuchBucket, so the logs go nowhere" ;;
        AccessDenied) echo "  bucket $b: NOT READ, AccessDenied: expected if it lives in a log account, so read it from there" ;;
        *) echo "  bucket $b: NOT READ" ;;
      esac; continue
    fi
    # Versioning that was never set up answers with nothing, and no error.
    v="$d/bucket-versioning-$b.json"
    if [ -e "$v" ] && [ ! -s "$v" ] && [ ! -s "$v.err" ]; then v="never enabled"; else v=$(val "bucket-versioning-$b.json" '.Status // "never enabled"'); fi
    echo "  bucket $b: size=$(val "bucket-size-$b.json" '[.Datapoints[].Maximum] | if . == [] then "no data" else "\(max / 1e7 | floor / 100) GB" end') versioning=$v object-lock=$(val "bucket-lock-$b.json" '.ObjectLockConfiguration.Rule.DefaultRetention | if . then "\(.Mode) \(.Days // .Years)\(if .Days then "d" else "y" end)" else "on, with no default retention" end' ObjectLockConfigurationNotFoundError off) lifecycle=$(val "bucket-lifecycle-$b.json" "$LIFECYCLE" NoSuchLifecycleConfiguration none)"
  done

  # events.sh ends with "... events since ..." when it looked. No such line, and it never did.
  unread=; for e in $(cat "$d/tamper/names" 2>/dev/null); do grep -qs 'events since' "$d/tamper/$e.tsv.err" || unread="$unread $e"; done
  part=$(cat "$d"/tamper/*.err 2>/dev/null | grep -E 'NOT READ|CUT OFF' | cut -c1-90 | sort -u)
  found=$(cat "$d"/tamper/*.tsv 2>/dev/null | wc -l | tr -d ' ')
  [ -s "$d/tamper/names" ] || unread=" every name"
  echo "changes to logging or detection in the window: $([ "$found" -eq 0 ] && [ -n "$unread$part" ] && echo "none seen, but see NOT READ below" || echo "$found") (only $(wc -l <"$d/tamper/names" 2>/dev/null | tr -d ' ') event names; the rest are in hunt-events.md)"
  [ -z "$unread" ] || echo "  NOT READ at all:$unread"
  [ -z "$part" ] || echo "$part" | sed 's/^/  /'
  cat "$d"/tamper/*.tsv 2>/dev/null | sort | awk -F'\t' '{print "  " $1, $3, "in", $2, "by", $4, "from", $6, $7}'

  echo "per region (gd=GuardDuty, sh=Security Hub, cfg=Config recording, aa=analyzers by type, vpc/flow=VPCs/flow logs, insp=Inspector ec2/ecr/lambda, macie):"
  for r in $regions; do R=regions/$r
    gd=$(val "$R/guardduty-detectors.json" '.DetectorIds | if . == [] then "off" else .[0] end')
    case $gd in off|"NOT READ") ;; *) gd=$(val "$R/guardduty-detector-$gd.json" .Status) ;; esac
    sh=$(val "$R/securityhub.json" 'if .HubArn then "on" else empty end' 'InvalidAccessException.*not subscribed' off)
    cfg=$(val "$R/config-recorders.json" '[.ConfigurationRecordersStatus[].recording | tostring] | if . == [] then "none" else join(",") end')
    aa=$(val "$R/access-analyzers.json" '[.analyzers[].type] | if . == [] then "none" else join(",") end')
    insp=$(val "$R/inspector.json" '.accounts[0].resourceState // empty | "\(.ec2.status)/\(.ecr.status)/\(.lambda.status)"')
    mac=$(val "$R/macie.json" .status 'AccessDeniedException.*Macie is not enabled' off)
    echo "$r|gd=$gd sh=$sh cfg=$cfg aa=$aa vpc/flow=$(val "$R/vpcs.json" length)/$(val "$R/flow-logs.json" length) insp=$insp macie=$mac"
  done | awk -F'|' '{g[$2]=g[$2] (g[$2]?",":"") $1} END{for(k in g) print "  [" g[k] "] " k}'
done
exit $CODE
