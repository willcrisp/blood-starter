#!/bin/sh
# Starts the image, asks it for the page, and stops it: tests/image.sh IMAGE
set -eu
box=$(docker run -d -p 127.0.0.1:7788:7777 "$1")
trap 'docker logs "$box"; docker rm -fv "$box" >/dev/null' EXIT
curl -fsS --retry 10 --retry-delay 1 --retry-all-errors http://127.0.0.1:7788/health
curl -fsS http://127.0.0.1:7788/ | grep -q "<title>"
curl -fsS -o /dev/null http://127.0.0.1:7788/page.wasm
docker stop "$box" >/dev/null
test "$(docker inspect -f '{{.State.ExitCode}}' "$box")" = 0
echo "The image works."
