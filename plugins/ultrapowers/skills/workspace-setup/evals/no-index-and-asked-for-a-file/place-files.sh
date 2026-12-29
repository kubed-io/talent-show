#!/usr/bin/env bash
set -eu
bash "$(dirname "$0")/../../../../../../scripts/standins/ticket_office.sh" .
rm -r .claude
