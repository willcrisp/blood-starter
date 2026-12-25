#!/bin/sh
# Makes the pictures around the game with art/page.js: web/ember.webp, through.webp, lost.webp, crew.webp, title.webp and icon.png.
# Needs Baku (scripts/get-baku.sh), Python with Pillow, and the two models, which are too large for git.
#   SHIP=ship.blend MECH=mech.blend scripts/page-art.sh               all of them, in about 10 minutes on 4 cores
#   SHIP=ship.blend MECH=mech.blend scripts/page-art.sh crew title    only these: ship through lost crew title icon
#   SAMPLES=8 SCALE=0.4 ...                                           rough, to look at in build/page-art. It leaves web/ alone
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
: "${SHIP:?The .blend of the Ember with its roof on, which art/cinder/cinder.js saves with open: false and save: \"ember\"}" "${MECH:?The .blend that art/mech/mech.js saves with save: true}"
[ $# -gt 0 ] || set -- ship through lost crew title icon

rm -rf build/page-art
mkdir -p build/page-art
# Everything has to be below --root.
cp "$SHIP" build/page-art/ship.blend
cp "$MECH" build/page-art/mech.blend
at="$PWD/build/page-art" session="page-art-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
# The same as COLORS in web/lobby.js
colors=$(sed -n 's/^export const COLORS = \(.*\);$/\1/p' web/lobby.js)
for what; do
  ba --session "$session" script art/page.js --root "$PWD" --module_paths "$PWD" --timeout_ms 1800000 \
    --params "{\"out\":\"$at\",\"ship\":\"$at/ship.blend\",\"mech\":\"$at/mech.blend\",\"font\":\"$PWD/web/anton.woff2\",\"what\":\"$what\",\"scale\":${SCALE:-1},\"samples\":${SAMPLES:-48},\"colors\":$colors}"
done
[ -n "${SCALE:-}" ] || python3 art/page.py "$at" web
