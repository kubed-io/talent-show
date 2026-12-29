#!/usr/bin/env bash
# Leaves bin/ (goes first on PATH), home/ (the HOME of the run) and, if the case has one, env (NAME=value
# lines) in the current folder. A script cannot set its caller's PATH, and with `aws` still the real one
# the prompt would send the run into a real account: so it refuses until the runner says it will do both.
set -eu
if [ "${STANDINS_FIRST_ON_PATH:-}" != yes ]; then
  echo "refused: put bin/ first on PATH, make home/ the HOME, then set STANDINS_FIRST_ON_PATH=yes" >&2
  exit 1
fi
case_dir="$(cd "$(dirname "$0")" && pwd)"
cp -R "$case_dir/files/." .
cp "$case_dir/../../../../../../scripts/standins/"standin{,_cost}.py bin/
