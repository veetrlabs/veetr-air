#!/bin/bash
set -eo pipefail
b=${1:-/tmp/c28}
mkdir -p out
cp "$b"/{bootloader/bootloader.bin,partition_table/partition-table.bin,veetr_c28.bin,ota_data_initial.bin,paa_cert.bin} out/
cp "$b"/esp-idf/chip/args.gn out/
sed 's|bootloader/||g;s|partition_table/||g' "$b"/flash_args > out/flash_args
python -m esp_idf_size "$b/veetr_c28.map" > size.txt
riscv32-esp-elf-nm -C "$b/veetr_c28.elf" | grep -E 'OpenThreadDnssdResolve\(|otSrpServerSetEnabled|otDnsClientResolveService|pairing_code_thread\(|esp_wifi_init$|esp_eth_mac_new_w5500|esp_ota_mark_app_valid_cancel_rollback|ble_gap_connect$|ot::Dns::ServiceDiscovery::Server::ProcessQuery|ot::Mle::Mle(Router)?::BecomeLeader|ble_sm_inject_io$|veetr::(remote_init|remote_open|SwitchWatch::OnEventData|SwitchWatch::OnSubscriptionEstablished|panel_start|vent_start|ota_start)|esp_ota_write$|spiffs_attestation_trust_store::GetProduct' > out/symbols.txt
(cd out && sha256sum *.bin > SHA256SUMS)
