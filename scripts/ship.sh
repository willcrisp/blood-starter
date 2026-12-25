#!/bin/sh
# Renders the ship and its rooms from art/cinder, and packs the pictures for the game into build/ship/game. Needs Baku (scripts/get-baku.sh) and Python with Pillow, NumPy and SciPy, but no graphics card.
#   scripts/ship.sh                   all of it, in about 10 minutes on 4 cores
#   scripts/ship.sh deck whole-open   only what changes with the rooms: then copy deck-N.webp to web/, and ship-open.webp to web/ship.webp
#   scripts/ship.sh door              the sliding doors, build/ship/game/door.webp
#   scripts/ship.sh crate             what the crew drags to the workshop, build/ship/game/crate.webp
#   scripts/ship.sh loft              the room of the main cannon, build/ship/game/loft.webp
#   SHIP=ember scripts/ship.sh deck whole-open whole-closed loft    the small ship for three, into build/ember/game, in about 5 minutes: copy its files to web/
#   SAMPLES=6 LOOK=80,-1,118,23 scripts/ship.sh look    a rough picture of one place, build/ship/look.png
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
ship="${SHIP:-cinder}"
layout="art/$ship/layout.json"
out="$PWD/build/ship"
[ "$ship" = cinder ] || out="$PWD/build/$ship"
mkdir -p "$out/game"
python3 art/cinder/wear.py "$layout" "$out/wear.png"
session="ship-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
if [ "$ship" = ember ]; then [ $# -gt 0 ] || set -- deck whole-open whole-closed loft; fi
[ $# -gt 0 ] || set -- deck whole-open whole-closed door crate loft extinguisher
for shot in "$@"; do
  open=true piece=
  whole="{\"name\":\"$shot\",\"box\":[-52,-20,212,42],\"scale\":13}"
  [ "$ship" = cinder ] || whole="{\"name\":\"$shot\",\"box\":[-42,-20,112,42],\"scale\":13}"
  case "$ship $shot" in
    'ember deck') shots='{"name":"deck-0","box":[-13,-8,37,30],"scale":40},{"name":"deck-1","box":[35,-8,89,30],"scale":40}' ;;
    'ember loft') piece=loft shots='{"name":"loft","box":[31,4,51,18],"scale":40}' ;;
    *' deck') shots='{"name":"deck-0","box":[-5,-8,50,30],"scale":40},{"name":"deck-1","box":[48,-8,103,30],"scale":40},{"name":"deck-2","box":[101,-8,155,30],"scale":40}' ;;
    *' whole-open') shots=$whole ;;
    *' whole-closed') shots=$whole open=false ;;
    *' door') piece=door shots='{"name":"door","box":[74.5,7.5,75.5,14.5],"scale":80}' ;;
    *' crate') piece=crate shots='{"name":"crate","box":[74,10,76,12],"scale":80}' ;;
    *' loft') piece=loft shots='{"name":"loft","box":[59,4,79,18],"scale":40}' ;;
    *' look') shots="{\"name\":\"look\",\"box\":[${LOOK:-0,-1,76,23}],\"scale\":40}" ;;
    *' extinguisher') continue ;; # Made by extinguisher.js, and doesn't change with the ship
    *) echo "There is no $shot" >&2; exit 1 ;;
  esac
  echo "$shot"
  ba --session "$session" script art/cinder/cinder.js --root "$PWD" --module_paths "$PWD/art" --timeout_ms 3000000 \
    --params "{\"out\":\"$out\",\"wear\":\"$out/wear.png\",\"layout\":$(cat "$layout"),\"open\":$open,\"piece\":\"$piece\",\"shots\":[$shots],\"samples\":${SAMPLES:-32}}" > "$out/$shot.log" || { head -c 1500 "$out/$shot.log" >&2; exit 1; }
done
[ "$1" = look ] || python3 art/cinder/pack-ship.py "$out" "$out/game" "$ship"
