#!/bin/sh
# Installs Baku, a Blender without a window, in ~/.local. For Linux x64 and Macs with Apple silicon.
# It comes from GitHub, and Baku's installer checks its signature. About 350 MB to download.
set -eu
VERSION=0.7.5
# Of the installer itself. Change it together with the version.
SHA256=691945d7525d26a2932b183ef86966e66c9d79ba5f013ed2c7df9e3ea6570665

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl -fsSL -o "$tmp/install.sh" "https://github.com/anomalyco/baku/releases/download/v$VERSION/install.sh"
if command -v sha256sum > /dev/null; then sum="$(sha256sum "$tmp/install.sh")"; else sum="$(shasum -a 256 "$tmp/install.sh")"; fi
[ "${sum%% *}" = "$SHA256" ] || { echo "Baku's installer isn't the one we know. Nothing was installed." >&2; exit 1; }
sh "$tmp/install.sh" --version "$VERSION"
