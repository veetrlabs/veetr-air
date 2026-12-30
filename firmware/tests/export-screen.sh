#!/bin/sh
# macOS: export the exact 1-bit landscape frames from the firmware host test.
set -eu
cd "$(dirname "$0")/.."
dest=../public/build
tmp=$(mktemp -d)
"${CXX:-clang++}" -std=c++17 -Wall -Wextra -Werror tests/screen.cpp -o "$tmp/screen"
"$tmp/screen" "$tmp"
for name in overview room bluetooth; do
  sips -s format png "$tmp/$name.pbm" --out "$dest/panel-$name.png"
done
