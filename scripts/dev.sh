#!/bin/sh
# Builds and runs everything on http://127.0.0.1:7777. Files in web/ are read again at every request,
# so for those a reload is enough. Run this again after changing Blood code.
set -eu
cd "$(dirname "$0")/.."
scripts/build.sh --dev
# The page's files come straight from web/, next to the module that was just built.
rm -rf build/dev
mkdir -p build/dev
for file in web/*; do ln -s "../../$file" build/dev/; done
ln -s ../web/page.wasm build/dev/page.wasm
DEV=1 WEB=build/dev exec build/server
