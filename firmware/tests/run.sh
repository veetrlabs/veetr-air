#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -d ../pcb ]; then python3 tests/storage.py; fi
d=$(mktemp -d)
for t in check policy remote screen api trust history catalog availability; do
  "${CXX:-clang++}" -std=c++17 -Wall -Wextra -Werror -fsanitize=address,undefined "tests/$t.cpp" -o "$d/$t"
  "$d/$t"
  echo "$t OK"
done
if [ "${1:-}" = "--host" ]; then exit 0; fi
case ${1:-H4} in
  H4) out=out ;;
  H8) out=out-h8 ;;
  *) exit 2 ;;
esac
python3 tests/artifact.py "${1:-H4}"
(cd "$out" && shasum -a 256 -c SHA256SUMS)
