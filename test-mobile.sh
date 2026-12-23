#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
for t in tests/edit.py tests/custom.py tests/layout.py tests/mixed.py tests/cardio.py tests/test.py; do python3 "$t"; done
