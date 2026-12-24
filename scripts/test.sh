#!/bin/sh
# Runs every test: the Blood ones, and then the real server with real browsers. "quick" is only the first, "browsers" only the second.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
what="${1:-all}"
case "$what" in all | quick | browsers) ;; *) echo "Say quick, browsers or nothing, not $what" >&2; exit 2 ;; esac
if [ "$what" != browsers ]; then
  blood pkg fetch
  blood check --all-errors
  blood test
fi
if [ "$what" != quick ]; then
  scripts/build.sh
  node tests/browser.mjs
fi
