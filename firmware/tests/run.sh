#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
d=$(mktemp -d)
for t in check policy remote screen; do
  "${CXX:-clang++}" -std=c++17 -Wall -Wextra -Werror -fsanitize=address,undefined "tests/$t.cpp" -o "$d/$t"
  "$d/$t"
  echo "$t OK"
done
if [ "${1:-}" = "--host" ]; then exit 0; fi
python3 tests/artifact.py
(cd out && shasum -a 256 -c SHA256SUMS)
