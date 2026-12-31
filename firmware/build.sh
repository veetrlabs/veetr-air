#!/bin/bash
set -eo pipefail
export ESP_MATTER_PATH=/opt/matter
source /opt/esp/idf/export.sh >/dev/null
cd /project
case ${1:-H4} in
  H4)
    b=/tmp/c28
    config=sdkconfig
    if [ ! -f sdkconfig ]; then cp sdkconfig.c28 sdkconfig; fi
    ;;
  H8)
    b=/tmp/c28-h8
    config=sdkconfig.h8
    sed -e 's/^CONFIG_ESPTOOLPY_FLASHSIZE_4MB=y$/# CONFIG_ESPTOOLPY_FLASHSIZE_4MB is not set/' \
        -e 's/^# CONFIG_ESPTOOLPY_FLASHSIZE_8MB is not set$/CONFIG_ESPTOOLPY_FLASHSIZE_8MB=y/' \
        -e 's/FLASHSIZE="4MB"/FLASHSIZE="8MB"/' \
        -e 's/"partitions.csv"/"partitions-h8.csv"/' sdkconfig.c28 > "$config"
    ;;
  *) echo "Expected H4 or H8" >&2; exit 2 ;;
esac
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
idf.py -B "$b" -D SDKCONFIG="$PWD/$config" reconfigure
ninja -C "$b" -j2
bash export.sh "$b" "${1:-H4}"
python3 tests/artifact.py "${1:-H4}"
