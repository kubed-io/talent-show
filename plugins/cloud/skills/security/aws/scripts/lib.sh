#!/usr/bin/env bash
# Helpers for audit agents. Source it at the top of EVERY Bash call: shell state (variables,
# exports, functions) does not survive between an agent's tool calls, so an `export AWS_PROFILE`
# from an earlier call is gone and the next read would hit whatever the default profile is.
#
#   source lib.sh <run-folder> <profile> <expected-account-id> <agent-name> || exit 2
#   run iam/users global aws iam list-users
#   run ec2/sg-us-west-2 us-west-2 aws ec2 describe-security-groups --region us-west-2
#   run hunt/writes.tsv all bash "$AUDIT_SCRIPTS/events.sh" <profile> 90 ReadOnly=false
#
# Sourcing checks the caller identity for <profile> and returns 2 on a mismatch: keep the
# `|| exit 2`, or the rest of the call runs anyway.
# `run` adds `--profile <profile>` to every aws command itself, saves stdout to
# evidence/<name>.json, or <name> as it is when that ends in .tsv (stderr beside it as .err when
# there is any), and appends one line to commands.jsonl. Before saving, it redacts STS session tokens,
# secret access keys and fields named password; a secret under any other name is yours to leave out,
# with --query. It returns the command's exit code. It never retries and never changes anything: what
# you pass it is all it runs, so pass it read-only calls only.

AUDIT_RUN=${1:?run folder}
AUDIT_PROFILE=${2:?aws profile}
AUDIT_ACCOUNT=${3:?expected account id}
AUDIT_AGENT=${4:?agent name, e.g. threat-hunter/access}
# Where this file is: bash and zsh each have their own way to say it.
if [ -n "${BASH_SOURCE:-}" ]; then AUDIT_SCRIPTS=$(dirname "$BASH_SOURCE"); else eval 'AUDIT_SCRIPTS=${${(%):-%x}:h}'; fi
export AWS_PAGER=""
command -v jq >/dev/null || { echo "lib.sh: jq is missing, so nothing could be logged. Stop." >&2; return 2 2>/dev/null || exit 2; }

# redact: stdin to stdout with STS session tokens and secret keys replaced. Matches plain and
# escaped JSON (CloudTrailEvent is a JSON string inside JSON) and bare tokens by their prefixes.
redact() {
  sed -E \
    -e 's/(\\?"(sessionToken|secretAccessKey|SessionToken|SecretAccessKey)\\?" *: *\\?")[^"\\]+/\1[REDACTED]/g' \
    -e 's/(\\*"[A-Za-z]*[Pp]assword\\*" *: *\\*")[^"\\]+/\1[REDACTED]/g' \
    -e 's/(IQoJ|FwoG|FQoG|AgoJ)[A-Za-z0-9+\/=]{20,}/[REDACTED-STS-TOKEN]/g'
}

# run <evidence name> <region or "global"> <command...>
run() {
  local name=$1 region=$2; shift 2
  local out="$AUDIT_RUN/evidence/$name.json" rc showed
  case $name in *.tsv) out="$AUDIT_RUN/evidence/$name" ;; esac
  [ "${1:-}" = aws ] && set -- "$@" --profile "$AUDIT_PROFILE"
  mkdir -p "$(dirname "$out")" && : >"$out" || { echo "lib.sh: cannot write $out. Nothing was run." >&2; return 3; }
  # Not PIPESTATUS: this file is sourced, often into zsh, which has no such variable.
  { "$@" 2>"$out.err"; echo $? >"$out.rc"; } | redact >"$out"
  rc=$(cat "$out.rc"); rm -f "$out.rc"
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

check_account() {
  local got
  got=$(aws sts get-caller-identity --profile "$AUDIT_PROFILE" --query Account --output text 2>&1 | tr -d '\n')
  if [ "$got" != "$AUDIT_ACCOUNT" ]; then
    echo "lib.sh: profile $AUDIT_PROFILE is not account $AUDIT_ACCOUNT. sts get-caller-identity says: $got. Stop." >&2
    return 2
  fi
}

check_account || return 2 2>/dev/null || exit 2
