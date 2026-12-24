#!/bin/sh
# Renders the guns that have no barrels that spin, and puts them into web/. Needs Baku (scripts/get-baku.sh) and Python with Pillow and NumPy, but no graphics card.
#   scripts/guns.sh                      all of them, in about five minutes on 4 cores
#   SAMPLES=8 scripts/guns.sh rail       one, rough
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
out="$PWD/build/guns"
mkdir -p "$out"
[ $# -gt 0 ] || set -- rail lightning flame cannon
session="guns-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
for make in "$@"; do
  case "$make" in rail | lightning | flame) scale=240 ;; cannon) scale=120 ;; *) echo "There is no $make" >&2; exit 1 ;; esac
  ba --session "$session" script art/gun/gun.js --root "$PWD" --timeout_ms 600000 \
    --params "{\"out\":\"$out\",\"make\":\"$make\",\"engine\":\"CYCLES\",\"scale\":$scale,\"samples\":${SAMPLES:-64}}" > "$out/$make.log" || { head -c 1500 "$out/$make.log" >&2; exit 1; }
done
python3 art/gun/pack.py "$out" web "$@"
