#!/bin/sh
# Makes the lettering and the icon of the page (web/title.webp and web/icon.png) with a simulated fluid. Needs Baku: scripts/get-baku.sh
#   scripts/title.sh               everything, in a few minutes
#   scripts/title.sh pictures      only the pictures, from the last simulation
#   SAMPLES=8 scripts/title.sh     rough, to look at while you work
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.local/bin:$PATH"
command -v ba > /dev/null || { echo "Baku isn't installed. Run scripts/get-baku.sh" >&2; exit 1; }
case "${1:-}" in ""|pictures|simulation) ;; *) echo "Only 'pictures' or 'simulation', or nothing for both: $1" >&2; exit 1 ;; esac

mkdir -p build/title
session="title-$$"
trap 'ba --session "$session" session.shutdown > /dev/null 2>&1 || true' EXIT
ba --session "$session" script art/title.js --root "$PWD" --module_paths "$PWD" --timeout_ms 1800000 \
  --params "{\"root\":\"$PWD\",\"scratch\":\"$PWD/build/title\",\"only\":\"${1:-}\",\"samples\":${SAMPLES:-96}}"
