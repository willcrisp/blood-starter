#!/bin/sh
# Renders the guns that have no barrels that spin, and puts them into web/. Needs Baku (scripts/get-baku.sh) and Python with Pillow and NumPy, but no graphics card.
#   scripts/guns.sh                      all of them, in about five minutes on 4 cores
#   SAMPLES=8 scripts/guns.sh rail       one, rough
#   scripts/guns.sh rail-1 gatling-2     how they look after three steps on their path, and at full power
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
out="$PWD/build/guns"
mkdir -p "$out"
[ $# -gt 0 ] || set -- rail lightning flame cannon rail-1 lightning-1 flame-1 cannon-1 gatling-1 rail-2 lightning-2 flame-2 cannon-2 gatling-2
session="guns-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
for name in "$@"; do
  make="${name%-[12]}" grade=0
  case "$name" in *-1) grade=1 ;; *-2) grade=2 ;; esac
  case "$make" in rail | lightning | flame | gatling) scale=240 ;; cannon) scale=120 ;; *) echo "There is no $make" >&2; exit 1 ;; esac
  # Only the turret of a Gatling that has changed is made here, as its barrels stay the same.
  [ "$name" != gatling ] || { echo "The first Gatling has frames, which art/README.md says how to render" >&2; exit 1; }
  ba --session "$session" script art/gun/gun.js --root "$PWD" --timeout_ms 600000 \
    --params "{\"out\":\"$out\",\"make\":\"$make\",\"grade\":$grade,\"engine\":\"CYCLES\",\"scale\":$scale,\"samples\":${SAMPLES:-64}}" > "$out/$name.log" || { head -c 1500 "$out/$name.log" >&2; exit 1; }
done
python3 art/gun/pack.py "$out" web "$@"
