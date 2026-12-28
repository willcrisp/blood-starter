#!/bin/sh
# Draws the pictures on the upgrade cards, web/card-*.webp, from art/cards. Needs only Node and Playwright (npm install --prefix tests).
#   scripts/cards.sh              all of them, in a few seconds
#   scripts/cards.sh comet fool   only these
set -eu
cd "$(dirname "$0")/.."
exec node art/cards/render.mjs "$@"
