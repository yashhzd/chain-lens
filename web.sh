#!/usr/bin/env bash
set -euo pipefail

###############################################################################
# web.sh — Bitcoin transaction web visualizer
###############################################################################

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

export PORT="${PORT:-3000}"

exec node "$SCRIPT_DIR/dist/web/server.js"
