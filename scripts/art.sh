#!/bin/sh
# Renders the pieces in art/pieces to art/out, with a Blender that has no window. Needs Baku: scripts/get-baku.sh. On Windows: art.ps1
#   scripts/art.sh               all of them
#   scripts/art.sh ship tree     only these
#   SAMPLES=8 scripts/art.sh     rough, to look at while you work
set -eu
cd "$(dirname "$0")/../art"
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }

mkdir -p out
only=""
for name in "$@"; do
  case "$name" in *[!a-z0-9]*) echo "A piece has only small letters and digits in its name: $name" >&2; exit 1 ;; esac
  only="$only${only:+,}\"$name\""
done

# A session of its own, so that this never touches one that someone is working in.
session="art-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
ba --session "$session" script render.js --root "$PWD" --module_paths "$PWD" --timeout_ms 1800000 \
  --params "{\"out\":\"$PWD/out\",\"only\":[$only],\"scale\":${SCALE:-2},\"samples\":${SAMPLES:-64}}"
