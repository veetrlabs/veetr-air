#!/bin/bash
set -eo pipefail
export ESP_MATTER_PATH=/opt/matter
source /opt/esp/idf/export.sh >/dev/null
cd /project
if [ ! -f sdkconfig ]; then cp sdkconfig.c28 sdkconfig; fi
export IDF_TARGET=esp32c6
M=$ESP_MATTER_PATH/connectedhomeip/connectedhomeip
test "$(git -C "$ESP_MATTER_PATH" rev-parse HEAD)" = 0524ffeaa8918b1e040f24c0d6280b61b2c6ff7b
test "$(git -C "$M" rev-parse HEAD)" = a6892983d6d761a9a787f2e11177a85d28bd1022
mkdir -p /tmp/jobs paa_cert
printf '#!/bin/sh\nexec /usr/bin/ninja -j2 "$@"\n' >/tmp/jobs/ninja
chmod +x /tmp/jobs/ninja
export PATH=/tmp/jobs:$PATH
openssl verify -check_ss_sig -CAfile trust/ikea.pem trust/ikea.pem
openssl x509 -in trust/ikea.pem -outform DER -out paa_cert/ikea.der
i=0
for f in "$M"/credentials/production/paa-root-certs/*.der; do
  cp "$f" paa_cert/$i.der
  i=$((i+1))
done
test "$i" = 40
test "$(ls -A paa_cert |wc -l)" = 41
python3 c29/sdk.py
idf.py -B /tmp/c28 reconfigure
ninja -C /tmp/c28 -j2
bash export.sh
python3 tests/artifact.py
