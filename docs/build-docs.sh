#!/usr/bin/env bash
# Rebuilds docs/index.html after you change something in docs/src/. Needs Node.js 20 or newer.
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install --no-fund --no-audit
node build.mjs
