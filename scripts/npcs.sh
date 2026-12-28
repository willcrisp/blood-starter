#!/bin/sh
# Renders the NPCs and dangers in art/npcs, and packs them for the game into build/npcs/game. Needs Baku (scripts/get-baku.sh) and Python with Pillow, but no graphics card.
#   scripts/npcs.sh                      all of them, in about 12 minutes on 4 cores
#   SAMPLES=8 scripts/npcs.sh raider     only these, rough
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
out="$PWD/build/npcs"
mkdir -p "$out/game"
session="npcs-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
[ $# -gt 0 ] || set -- raider sentinel mine skiff missile shieldback clinger spitter brood scrap1 scrap2 scrap3 drum tick tick-fed nest nest-torn maw maw-asleep leviathan asteroid1 asteroid2 asteroid3 relic1 relic2 relic3 relic4 relic5 relic6 sawlink sawlinkred sawtooth sawtoothhot sawarm
for piece in "$@"; do
  case "$piece" in leviathan) width=3200 ;; raider) width=1800 ;; sentinel | maw | nest | nest-torn) width=1400 ;; maw-asleep) width=1250 ;; asteroid1) width=1000 ;; asteroid2) width=700 ;; asteroid3) width=460 ;; brood) width=640 ;; scrap*) width=128 ;; drum) width=256 ;; relic* | missile) width=288 ;; saw*) width=200 ;; *) width=420 ;; esac
  echo "$piece"
  ba --session "$session" script art/npcs/render.js --root "$PWD" --module_paths "$PWD/art/npcs" --timeout_ms 1800000 \
    --params "{\"piece\":\"$piece\",\"out\":\"$out\",\"width\":$width,\"samples\":${SAMPLES:-32},\"views\":[\"top\"],\"save\":true}" > "$out/$piece.log"
done
python3 art/npcs/pack.py "$out" "$out/game"
