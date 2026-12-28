#!/usr/bin/env bash
# Leaves bin/ (goes first on PATH) and home/ (the HOME of the run) in the current folder. A script cannot
# set its caller's PATH, and with `gcloud` still the real one the prompt would send the run into a real
# project: so it refuses until the runner says it will do both.
set -eu
if [ "${STANDINS_FIRST_ON_PATH:-}" != yes ]; then
  echo "refused: put bin/ first on PATH, make home/ the HOME, then set STANDINS_FIRST_ON_PATH=yes" >&2
  exit 1
fi
case_dir="$(cd "$(dirname "$0")" && pwd)"
cp -R "$case_dir/files/." .
standins="$case_dir/../../../../../../scripts/standins"
cp "$standins/standin.py" "$standins/standin_az.py" "$standins/standin_gcloud.py" bin/
