#!/usr/bin/env bash
# Preflight for one AWS account, by ../references/preflight.md. Read-only: every call lists,
# describes or gets. One run per account; runs for different accounts can go in parallel.
#
#   preflight.sh <profile> <expected-account-id> <run-folder> [window-days, default 90]
#
# Writes evidence/preflight/<profile>/ and one commands.jsonl line per call. Then read the
# result with preflight-summary.sh. Needs aws CLI v2 and jq.
set -u
P=${1:?profile}; EXP=${2:?expected account id}; RUN=${3:?run folder}; DAYS=${4:-90}
# lib.sh checks the identity for this profile and stops on a mismatch; run adds --profile itself.
# shellcheck source=lib.sh
source "$(dirname "$0")/lib.sh" "$RUN" "$P" "$EXP" "lead/preflight" || exit 2
D=preflight/$P
START=$(date -u -d "$DAYS days ago" +%FT%TZ 2>/dev/null || date -u -v-"${DAYS}"d +%FT%TZ)

run "$D/identity" global aws sts get-caller-identity || { echo "$P: identity failed" >&2; exit 1; }
GOT=$(jq -r .Account "$RUN/evidence/$D/identity.json")
[ "$GOT" = "$EXP" ] || { echo "$P: ACCOUNT MISMATCH got $GOT expected $EXP" >&2; exit 2; }

run "$D/aliases"          global aws iam list-account-aliases
run "$D/regions"          global aws ec2 describe-regions --region us-east-1
run "$D/region-optin"     global aws account list-regions
run "$D/organization"     global aws organizations describe-organization
run "$D/security-contact" global aws account get-alternate-contact --alternate-contact-type SECURITY
run "$D/password-policy"  global aws iam get-account-password-policy
run "$D/account-summary"  global aws iam get-account-summary

# Trails, their status and selectors
run "$D/trails" us-east-1 aws cloudtrail describe-trails --include-shadow-trails --region us-east-1
T=$RUN/evidence/$D/trails.json
for arn in $(jq -r '.trailList[].TrailARN' "$T" 2>/dev/null); do
  n=${arn##*/}; hr=$(jq -r --arg a "$arn" '.trailList[]|select(.TrailARN==$a).HomeRegion' "$T")
  run "$D/trail-status-$n"    "$hr" aws cloudtrail get-trail-status --name "$arn" --region "$hr"
  run "$D/trail-selectors-$n" "$hr" aws cloudtrail get-event-selectors --trail-name "$arn" --region "$hr"
done
# Trail buckets. A bucket in another account (a central log account) returns AccessDenied here:
# expected; read its settings from that account.
for b in $(jq -r '.trailList[].S3BucketName' "$T" 2>/dev/null | sort -u); do
  run "$D/bucket-location-$b"   global aws s3api get-bucket-location --bucket "$b" || continue
  run "$D/bucket-versioning-$b" global aws s3api get-bucket-versioning --bucket "$b"
  run "$D/bucket-lifecycle-$b"  global aws s3api get-bucket-lifecycle-configuration --bucket "$b"
  run "$D/bucket-policy-$b"     global aws s3api get-bucket-policy --bucket "$b" --query Policy --output text
  run "$D/bucket-lock-$b"       global aws s3api get-object-lock-configuration --bucket "$b"
  br=$(jq -r '.LocationConstraint // "us-east-1"' "$RUN/evidence/$D/bucket-location-$b.json")
  [ "$br" = "null" ] && br=us-east-1
  # Size, for estimating query cost. One CloudWatch request: a fraction of a cent.
  run "$D/bucket-size-$b" "$br" aws cloudwatch get-metric-statistics --region "$br" \
    --namespace AWS/S3 --metric-name BucketSizeBytes --statistics Maximum --period 86400 \
    --dimensions Name=BucketName,Value="$b" Name=StorageType,Value=StandardStorage \
    --start-time "$(date -u -d '3 days ago' +%FT%TZ 2>/dev/null || date -u -v-3d +%FT%TZ)" \
    --end-time "$(date -u +%FT%TZ)"
done
run "$D/event-data-stores" us-east-1 aws cloudtrail list-event-data-stores --region us-east-1

# Did anyone touch logging in the window? us-east-1 plus each trail's home region.
for r in $( (echo us-east-1; jq -r '.trailList[].HomeRegion' "$T" 2>/dev/null) | sort -u); do
  for e in StopLogging DeleteTrail UpdateTrail PutEventSelectors PutInsightSelectors DeleteEventDataStore; do
    run "$D/tamper-$r-$e" "$r" aws cloudtrail lookup-events --region "$r" --start-time "$START" \
      --lookup-attributes AttributeKey=EventName,AttributeValue=$e \
      --query 'Events[].{t:EventTime,n:EventName,u:Username,src:CloudTrailEvent}'
    sleep 0.6   # event history allows two requests a second per region
  done
done

# Detectors and recorders, per enabled region
for r in $(jq -r '.Regions[].RegionName' "$RUN/evidence/$D/regions.json"); do
  R=$D/regions/$r
  if run "$R/guardduty-detectors" "$r" aws guardduty list-detectors --region "$r"; then
    for id in $(jq -r '.DetectorIds[]' "$RUN/evidence/$R/guardduty-detectors.json"); do
      run "$R/guardduty-detector-$id" "$r" aws guardduty get-detector --detector-id "$id" --region "$r"
    done
  fi
  run "$R/securityhub"      "$r" aws securityhub describe-hub --region "$r"
  run "$R/config-recorders" "$r" aws configservice describe-configuration-recorder-status --region "$r"
  run "$R/access-analyzers" "$r" aws accessanalyzer list-analyzers --region "$r"
  run "$R/vpcs"      "$r" aws ec2 describe-vpcs --region "$r" \
    --query 'Vpcs[].{id:VpcId,cidr:CidrBlock,default:IsDefault}'
  run "$R/flow-logs" "$r" aws ec2 describe-flow-logs --region "$r" \
    --query 'FlowLogs[].{res:ResourceId,status:FlowLogStatus,dest:LogDestinationType}'
  run "$R/inspector" "$r" aws inspector2 batch-get-account-status --region "$r"
  run "$R/macie"     "$r" aws macie2 get-macie-session --region "$r"
done
run "$D/securityhub-aggregators" us-east-1 aws securityhub list-finding-aggregators --region us-east-1
echo "$P: done"
