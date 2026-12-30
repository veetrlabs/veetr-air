#!/bin/bash
# Run once in a fresh, disposable ARM64 espressif/idf:v5.5.1 container.
set -eo pipefail
source /opt/esp/idf/export.sh >/dev/null
apt-get update
apt-get install -y generate-ninja
pip install lark==1.1.2 stringcase jinja2 pycryptodome protobuf
git init /opt/matter
cd /opt/matter
git remote add origin https://github.com/espressif/esp-matter.git
git fetch --depth 1 origin 0524ffeaa8918b1e040f24c0d6280b61b2c6ff7b
git checkout --detach FETCH_HEAD
git submodule update --init --depth 1 connectedhomeip/connectedhomeip
cd connectedhomeip/connectedhomeip
./scripts/checkout_submodules.py --platform esp32 linux --shallow --jobs 6
touch build_overrides/pigweed_environment.gni
