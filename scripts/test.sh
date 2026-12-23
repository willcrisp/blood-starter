#!/bin/sh
# Runs every test: the Blood ones, and then the real server with real browsers.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
blood pkg fetch
blood check --all-errors
blood test
scripts/build.sh
node tests/browser.mjs
