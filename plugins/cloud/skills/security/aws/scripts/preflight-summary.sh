#!/usr/bin/env bash
# Summarise what preflight.sh saved: one block per account, regions with identical detector
# coverage grouped on one line. Reads local files only.
#
#   preflight-summary.sh <run-folder> [profile ...]     (default: every profile preflighted)
#
# Services that are off answer with errors that look like denials (Security Hub
# InvalidAccessException, Macie AccessDeniedException, ...). Here a missing or failed read
# shows as "off"; check ../references/preflight.md before recording any of it as `denied`.
set -u
RUN=${1:?run folder}; shift
cd "$RUN/evidence/preflight" || exit 1
[ $# -gt 0 ] && set -- "$@" || set -- */
for d in "$@"; do
  d=${d%/}; [ -d "$d" ] || continue
  j() { [ -s "$d/$1" ] && jq -r "$2" "$d/$1" 2>/dev/null; }
  echo "=== $d  account=$(j identity.json .Account)  alias=$(j aliases.json '.AccountAliases|join(",")')"
  echo "identity: $(j identity.json '.Arn|sub("/[^/]*$";"/...")')"
  echo "org: $(j organization.json '.Organization|"\(.Id) management=\(.MasterAccountId)"' || echo 'none or not readable')"
  echo "regions enabled: $(j regions.json '.Regions|length')  opt-in enabled: $(j region-optin.json '[.Regions[]|select(.RegionOptStatus=="ENABLED")|.RegionName]|join(",")')"
  echo "security contact: $([ -s "$d/security-contact.json" ] && echo set || echo none)  password policy: $([ -s "$d/password-policy.json" ] && echo set || echo none)"
  j account-summary.json '.SummaryMap|"iam: users=\(.Users) roles=\(.Roles) mfa-devices=\(.MFADevices) root-mfa=\(.AccountMFAEnabled) root-keys=\(.AccountAccessKeysPresent) identity-providers=\(.Providers // 0)"'
  echo "trails: $(j trails.json '.trailList|length')"
  j trails.json '.trailList[]|"  \(.Name) home=\(.HomeRegion) multi-region=\(.IsMultiRegionTrail) org=\(.IsOrganizationTrail) validation=\(.LogFileValidationEnabled) kms=\(.KmsKeyId!=null) logs-group=\(.CloudWatchLogsLogGroupArn!=null) bucket=\(.S3BucketName)"'
  for s in "$d"/trail-status-*.json; do [ -s "$s" ] || continue; n=${s##*/trail-status-}; n=${n%.json}
    jq -r --arg n "$n" '"  status \($n): logging=\(.IsLogging) since=\(.StartLoggingTime // "-") stopped=\(.StopLoggingTime // "-") last-delivery=\(.LatestDeliveryTime // "-") delivery-error=\(.LatestDeliveryError // "-")"' "$s"; done
  for s in "$d"/trail-selectors-*.json; do [ -s "$s" ] || continue; n=${s##*/trail-selectors-}; n=${n%.json}
    jq -r --arg n "$n" '"  selectors \($n): " + (if .AdvancedEventSelectors then ([.AdvancedEventSelectors[]|((.Name // "-") + " {" + ([.FieldSelectors[]|"\(.Field)=\((.Equals // .NotEquals // .StartsWith)|join(","))"]|join(" & ")) + "}" + (if ([.FieldSelectors[]|select(.Field=="readOnly" and .Equals==["false"])]|length)>0 then " WRITE-ONLY" else "" end))]|join(" | ")) else ([.EventSelectors[]|"read-write=\(.ReadWriteType) management=\(.IncludeManagementEvents) data-resources=\(.DataResources|length)"]|join(" | ")) end)' "$s"; done
  for s in "$d"/bucket-location-*; do b=${s##*/bucket-location-}; b=${b%.json}; b=${b%.json.err}
    case $s in *.err) echo "  bucket $b: not readable from this account (expected if it lives in a log account)";; esac; done
  for s in "$d"/bucket-size-*.json; do [ -s "$s" ] || continue; b=${s##*/bucket-size-}; b=${b%.json}
    echo "  bucket $b: size=$(jq -r '([.Datapoints[].Maximum]|max // 0)/1e9|.*100|floor/100' "$s") GB versioning=$(v=$(j "bucket-versioning-$b.json" '.Status // empty'); echo "${v:-never enabled}") object-lock=$([ -s "$d/bucket-lock-$b.json" ] && echo on || echo off) lifecycle=$([ -s "$d/bucket-lifecycle-$b.json" ] && j "bucket-lifecycle-$b.json" '[.Rules[]|"\(.Status):\(.Expiration.Days // "-")d"]|join(",")' || echo none)"; done
  echo "changes to logging or detection in the window: $(cat "$d"/tamper/*.tsv 2>/dev/null | wc -l | tr -d ' ')"
  cat "$d"/tamper/*.tsv 2>/dev/null | sort | awk -F'\t' '{print "  " $1, $3, "in", $2, "by", $4, "from", $6, $7}'
  grep -h "NOT READ\|CUT OFF" "$d"/tamper/*.err 2>/dev/null | cut -d: -f1,2 | sort -u | sed 's/^/  region /'
  echo "per region (gd=GuardDuty, sh=Security Hub, cfg=Config recording, aa=analyzers, vpc/flow=VPCs/flow logs, insp=Inspector ec2/ecr/lambda, macie):"
  for r in "$d"/regions/*/; do R=$(basename "$r")
    gd=$(cat "$r"/guardduty-detector-*.json 2>/dev/null | jq -r .Status | head -1); gd=${gd:-off}
    sh=$([ -s "$r/securityhub.json" ] && echo on || echo off)
    cfg=$(jq -r '[.ConfigurationRecordersStatus[].recording|tostring]|if length==0 then "none" else join(",") end' "$r/config-recorders.json" 2>/dev/null || echo "?")
    aa=$(jq -r '.analyzers|length' "$r/access-analyzers.json" 2>/dev/null || echo "?")
    vpc=$(jq -r length "$r/vpcs.json" 2>/dev/null || echo "?"); fl=$(jq -r length "$r/flow-logs.json" 2>/dev/null || echo "?")
    insp=$(jq -r '.accounts[0].resourceState|"\(.ec2.status)/\(.ecr.status)/\(.lambda.status)"' "$r/inspector.json" 2>/dev/null || echo "?")
    mac=$([ -s "$r/macie.json" ] && jq -r .status "$r/macie.json" || echo off)
    echo "$R|gd=$gd sh=$sh cfg=$cfg aa=$aa vpc/flow=$vpc/$fl insp=$insp macie=$mac"
  done | awk -F'|' '{g[$2]=g[$2] (g[$2]?",":"") $1} END{for(k in g) print "  [" g[k] "] " k}'
done
