#!/bin/sh
# Builds the page and the server into build/. With --dev the server builds faster, but runs slower.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
mode="${1:---release}"

# The page needs Clang 19 or newer. Clang 18 stops at "getelementptr nuw".
if [ -z "${BLOOD_CC:-}" ]; then
  for clang in clang clang-22 clang-21 clang-20 clang-19; do
    version=$("$clang" -dumpversion 2>/dev/null | cut -d. -f1) || continue
    if [ "${version:-0}" -ge 19 ]; then BLOOD_CC=$clang; break; fi
  done
  : "${BLOOD_CC:?Install Clang 19 or newer, or set BLOOD_CC to it}"
  export BLOOD_CC
fi

# The Blood packages in package.lock. Quick when they are here already.
blood pkg fetch
mkdir -p build/web
# Blood 0.0.19 makes a broken module without --release: "i64.load[0] expected type i32".
# BLOOD_CPU is about the server. "generic" stops Clang when it makes WebAssembly.
env -u BLOOD_CPU blood build page --release --target wasm32-unknown-unknown --emit cdylib -o build/page.wasm
blood build server.main "$mode" -o build/server
rm -f build/web/*
cp web/* build/web/
mv build/page.wasm build/web/page.wasm
