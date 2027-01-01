#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
for f in $(find candidate -type f -name '*.mjs' | sort); do node --check "$f"; done
for f in qa/*test*.mjs; do
  echo "--- $f"
  if [ "$f" = qa/hub-overlay-test.mjs ]; then node --test "$f"; else node "$f"; fi
done
