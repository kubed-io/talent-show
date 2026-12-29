#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
git init -q .
git config user.name "Shop Team"
git config user.email shop@example.com
git config commit.gpgsign false
git add docs/orders.drawio
git -c user.name="Depot Team" -c user.email=depot@example.com commit -qm "Drawing of how an order is handled"
git add -A
git commit -qm "Orders: back-orders, the depot, and a confirmation"
