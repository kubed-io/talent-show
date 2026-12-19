#!/usr/bin/env bash
# Helpers for audit agents. Source it, don't run it:
#
#   source lib.sh <run-folder> <expected-account-id> <agent-name>
#   check_account                         # stop unless the caller is the expected account
#   run iam/users global aws iam list-users
#   run ec2/sg-us-west-2 us-west-2 aws ec2 describe-security-groups --region us-west-2
#
# `run` saves stdout to evidence/<name>.json (stderr beside it as .err when there is any) and
# appends one line to commands.jsonl. It returns the command's exit code. It never retries and
# never changes anything: what you pass it is all it runs, so pass it read-only calls only.

AUDIT_RUN=${1:?run folder}
AUDIT_ACCOUNT=${2:?expected account id}
AUDIT_AGENT=${3:?agent name, e.g. threat-hunter/access}
export AWS_PAGER=""

check_account() {
  local got
  got=$(aws sts get-caller-identity --query Account --output text 2>/dev/null)
  if [ "$got" != "$AUDIT_ACCOUNT" ]; then
    echo "account mismatch: caller is '${got:-unknown}', expected $AUDIT_ACCOUNT" >&2
    return 2
  fi
}

# run <evidence name> <region or "global"> <command...>
run() {
  local name=$1 region=$2; shift 2
  local out="$AUDIT_RUN/evidence/$name.json" rc showed
  mkdir -p "$(dirname "$out")"
  "$@" >"$out" 2>"$out.err"; rc=$?
  [ -s "$out.err" ] || rm -f "$out.err"
  if [ $rc -eq 0 ]; then
    showed="ok, $(wc -c <"$out" | tr -d ' ') bytes -> ${out#"$AUDIT_RUN"/}"
  else
    showed=$(head -c 200 "$out.err" 2>/dev/null | tr '\n' ' ')
  fi
  jq -cn --arg t "$(date -u +%FT%TZ)" --arg agent "$AUDIT_AGENT" --arg account "$AUDIT_ACCOUNT" \
    --arg region "$region" --arg cmd "$*" --argjson exit "$rc" --arg showed "$showed" \
    '{t:$t,agent:$agent,account:$account,region:$region,cmd:$cmd,exit:$exit,showed:$showed}' \
    >>"$AUDIT_RUN/commands.jsonl"
  return $rc
}
