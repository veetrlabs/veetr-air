# Veetr Air firmware

The [source version](version.txt) is build 8 for Veetr Air C28 (ESP32-C6, H4 or H8). It adds device profiles, diagnostics, API key rotation and signed release installation. A source version does not guarantee a published binary. Physical C28 validation is pending. The separate Thumbtroller H2 experiment can report a different build and feature set. Check the controller card before choosing a procedure.

**Use a new board with no previous pairings.** Do not upgrade a version 1 controller with paired sensors over OTA. Its Matter fabric lacks a unique IPK. Verify voltage levels and available current before connecting SERV. See the [PCB readiness checklist](../pcb/README.md).

See [RC3 history](../docs/local-history.md) for clock setup and USB archive access. Both module options use the same external storage.

For the [H8 prototype](../pcb/variants/h8/), use `bash build.sh H8` in the same container. This generates `sdkconfig.h8` from the pinned configuration and exports to `out-h8/`. Run `sh tests/run.sh H8` to validate the result. Flash the matching bootloader, partition table and images together on a fresh module. OTA does not install a new partition table. The default `bash build.sh` still targets H4.

## Comfort temperature

In the PWA overview, choose a comfort temperature from 12 to 28 °C in 0.5 °C steps and select **Apply**. The [ComfoAir 180 manual](https://www.manualslib.de/manual/190543/Zehnder-Comfoair-180-Serie.html?page=8) specifies the range. This setting influences when the [automatic summer bypass](https://zehnder-systems-de.zendesk.com/hc/de/articles/4402461148689-ComfoAir-Ger%C3%A4te-Bypass-Nachtk%C3%BChlung) can open. It does not maintain a room temperature.

Writes require automatic mode, Thread attachment, a running fan level (1–3) and fresh fan and temperature reports. Commissioning, OTA and trial boots block changes. The controller sends the request once and reads the setting back. Before deployment, verify changes and restore the original value on a physical unit.

## Build 7 footprint (historical H4 measurements)

Rebuild and measure each build 8 profile before release. The following numbers apply only to build 7.

[Partition table](partitions.csv) · [Artifact checks](tests/artifact.py) · Build output directory `out`

| Resource | Bytes |
|---|---:|
| Flash | 4,194,304 |
| Application including headers | 1,523,856 |
| Each of two OTA slots | 1,966,080 |
| Free space per slot | 442,224 |
| NVS | 49,152 |
| SPIFFS with 41 Matter trust roots | 131,072 |
| Static D/IRAM | 178,822 |
| D/IRAM remaining after linking | 273,290 |

Measure minimum free heap at runtime separately. Check fragmentation, stack use and NVS capacity as the device count grows. The first build exceeded its slot by 30,816 bytes. Build 7 used compact newlib formatting, limited logging, disabled assertions and platform DNS-SD. Recheck the size after adding diagnostics or features.

The firmware leaves Wi-Fi off. ESP-IDF includes Wi-Fi support as a dependency. The ELF contains no `esp_wifi_init` symbol and Matter sets `chip_enable_wifi=false`.

## E-paper display

Enable the optional 296 × 128 px [Waveshare 2.9 V2 monochrome panel](https://github.com/waveshareteam/e-Paper/blob/master/RaspberryPi_JetsonNano/c/lib/e-Paper/EPD_2in9_V2.c) with `panel on` and restart. Use `panel off` and restart to disable it. The firmware checks for changes every minute. Dashes indicate missing data. The panel can retain its last image without power.

- **Home overview** shows the highest valid CO₂ reading in ppm, its room number, outdoor temperature (T1), and the last reported ventilation level from 0 to 3. The header shows LISTEN, PROBE, AUTO or BOOST.
- **ROOM** shows the sensor number, CO₂, temperature in °C, relative humidity and PM2.5 in µg/m³.
- **Bluetooth pairing** temporarily shows a six-digit PIN.

Press SW2 briefly after startup or send `panel next` over USB to cycle through rooms and the overview. The overview returns after one minute. Holding SW2 for at least 0.5 seconds opens a pairing window. To use an external dry-contact button between J5.6 and J5.8, send `panel on` and `key on`, then restart. Use `key off` and restart to release GPIO17. The external button cannot authorize pairing.

Verify orientation, refresh after wake, page transitions, PIN clearing after pairing and free RAM on real hardware. The display task has a 7,808-byte stack including a 4,736-byte monochrome framebuffer. The display uses a bitmap subset of [Lato Bold](Lato-OFL.txt). Regenerate it with Pillow from the firmware directory using `python3 tests/panel_font.py /path/to/Lato-Bold.ttf` and the [font source](https://github.com/google/fonts/blob/main/ofl/lato/Lato-Bold.ttf). The [host test](tests/screen.cpp) uses the firmware renderer. To regenerate PWA screenshots on macOS, run `sh tests/export-screen.sh` from the firmware directory.

## Bluetooth

Test on a physical board with J3 disconnected before deployment. PAIR has a separate boot function when held during power-up.

1. After boot, hold PAIR for one second and release to authorize Matter commissioning over USB. Hold PAIR for three seconds to allow a new Bluetooth pairing for 120 seconds.
2. For a controller without a display, connect the PWA on a computer over USB and choose **Overview → USB → Switch to Bluetooth** for this computer. Keep USB connected until Bluetooth data arrives. In a USB browser without Web Bluetooth, **Start pairing** is shown instead so a second device can connect. Keep the tab visible. Select VeetrAir on the device making the Bluetooth connection. When prompted, read the six-digit code on the display or in the USB session on the computer. Alternatively, use `ble-pin` in a USB console instead of the PWA. Complete pairing within one minute. Each of three phone or computer slots has a fixed 30-day lifetime from successful pairing. Test incorrect PIN rejection, screen clearing, reconnection, memory use and coexistence with Thread and Matter scanning.
3. Use a SERV emulator to check listening, diagnostics and automatic control. Only automatic mode accepts 15, 30 or 60 minute boosts with valid CO₂ data, Thread connectivity and a responsive unit. Zero cancels the timer and restores automatic control, including the delay before reducing speed. Verify that commands are blocked during OTA, trial boot and commissioning. Timer acceptance alone does not confirm fan speed.

### Reconnecting and removing a phone

The controller advertises while a trusted device exists and no client is connected. In a supported browser, **Reconnect to VeetrAir** skips the chooser when exactly one previously granted VeetrAir is available to the origin. Otherwise use **Find via Bluetooth**. A browser grant alone cannot authorize a session. The controller checks the authenticated, encrypted Secure Connections bond and its original deadline. Neither a reconnect nor an active session extends that deadline. Expiry disconnects a live client. The USB session may display the temporary PIN. Enter it in the system Bluetooth prompt. The PWA does not persist it.

Run `ble-list` over USB to see trusted slots, remaining whole hours and the connected slot. Record the slot reported at pairing. Use `ble-forget 2` to revoke slot 2, including an active session. When all three slots are occupied, remove one before adding a device. If the phone keeps a stale bond, remove VeetrAir in system Bluetooth settings before pairing again. Bluetooth expiry does not revoke Home Assistant API keys.

NimBLE stores bonds in NVS. On this board the RTC counter and retained, checksummed deadlines can survive a software restart. A cold boot, other reset cause, invalid retained data or a counter earlier than pairing invalidates trust. Repeat pairing after power loss. Enable `CONFIG_BT_NIMBLE_NVS_PERSIST=y` in existing build configurations. Test software restart, power loss, address rotation, revocation and expiry with real phones before deployment.

BLE measurements identify sensors by slot. Compatible firmware also exposes the [device catalog](../docs/development.md#data-and-recovery) over authenticated BLE and USB. Matter commissioning and API key changes require USB. Run `bash tests/run.sh` for logic and artifact checks. Browser and protocol tests live in [ble.mjs](../tests/ble.mjs) and [ble.test.mjs](../tests/ble.test.mjs).

## Initial setup

A new board needs all five images listed in `out/flash_args`. Disconnect J3 and verify the checksums. From `out` in an ESP-IDF 5.5.1 environment, run `esptool.py --chip esp32c6 --port PORT write_flash @flash_args` with the verified USB device in place of `PORT`. **Never use this procedure to update a paired controller.** Check boot and recovery using BOOT and RESET. Open the USB Serial/JTAG console at 115200 baud with CR or LF line endings.

1. Connect Ethernet with DHCP. Send `status` over USB and wait for `thread 1`. The C6 creates a Thread network with a random dataset on channel 20 and local SRP and DNS-SD. It needs no separate Thread router or NAS and provides no Thread border routing to the LAN.
2. Put ALPSTUGA into pairing mode. After controller startup, hold SW2 for one second and release. Within 120 seconds, send `pair 1 CODE` once. Supply the 11 digits without hyphens or the QR payload starting with `MT:`. Keep real codes out of Git and command history. Repeat individually for slots 1–8191. To remove a reachable sensor, authorize with SW2 and run `unpair 1`. If the SDK stalls during commissioning, restart and check the stored devices. SW2 acts as BOOT during reset.
3. Commissioning uses BLE. The controller polls the next paired sensor every 1–7 seconds. Seven slots give up to 49 seconds between attempts per room. It reads attribute 0 on endpoint 1 for the CO₂, temperature, humidity and PM2.5 clusters. USB reports the address and heap. `GET /status` returns room details, `heap`, `min_heap`, mode and OTA state. `GET /v1/state` returns a Veetr Air summary with a 120-second expiry. Without clock synchronization, `observed_at` remains `null`. This build installs no direct Home Assistant integration.
4. The default `listen` mode sends no frames. UART TX remains electrically active at idle. Never wire it in parallel with a ComfoSense transmitter. On a verified interface, `probe` requests status with `0x00CD` every ten seconds and acknowledges valid `0x00CE` replies. In probe and automatic modes, a healthy fan link also enables a read-only preheater query (`0x00E1`) roughly every ten seconds. The [protocol reference](https://www.kincony.com/forum/attachment.php?aid=6346) defines the third data byte of `0x00E2` as active preheating, separate from frost protection. Verify this on the specific CA180 revision. Short cycles can be missed. A timeout clears the reading and the reply never drives fan control. With valid status and CO₂ data, `auto CA180` enables `0x0099` writes. The mode persists across restarts. Return with `listen`. See the [bench protocol reference](https://www.see-solutions.de/sonstiges/Protokollbeschreibung_ComfoAir.pdf).
5. Automatic control uses the highest valid CO₂ value across registered sensors. Samples expire after 180 seconds. The default rising thresholds are 900 and 1,200 ppm with a two-minute delay. Falling thresholds are 750 and 1,000 ppm with a ten-minute delay. Normal automatic control sends only levels 1–3 as values 2–4 after checking status, at most once per minute.

Incomplete data prevents speed reductions. Loss of all readings, Thread or unit communication stops new requests. The current speed may persist. There is no automatic handover to the original controller or shutdown command. Control logic does not yet evaluate alarms, defrosting, bypass or other input priorities.

## Wireless buttons and capacity

After the same physical authorization with SW2, send `pair-button 1 CODE` or `unpair-button 1` over USB. Button and room numbers may overlap. In `listen` mode, check the `live` flag with `status` and monitor actual events. The controller retries 30 seconds after a reported subscription termination. It ignores the initial report to avoid replaying a previous press. Presses during disconnection may be lost.

The software test profile assumes Matter Generic Switch `0x003B`. On endpoint 1, `MultiPressComplete` with a count of one or two requests 15 or 30 minutes. `LongPress` requests 60 minutes. Endpoint 2 cancels the manual request. Each new boost restarts the shared timer. A reboot clears it. Verify endpoints, event order, wake-up, range and resubscription after reboot on a real BILRESA Dual. Start with the ventilation unit disconnected.

Boost requires automatic mode, a valid connection, valid measurements and an allowed level. A change can trigger a write before the usual minute has elapsed, at least two seconds after the last write. Expiry returns control to automatic mode. A higher level may persist because of high CO₂, incomplete data, connection loss or hysteresis.

Sensor RAM usage scales with the actual count. The firmware reads the version 2 `rooms` record until it creates a `devices` record. Do not downgrade after changing pairings. `GET /status` returns only registered rooms identified by `room`, plus `buttons` and `boost_s`.

Polling accelerates to keep a nominal cycle near 90 seconds or less. The software caps sensors at 90 with at most one query per second. Two of eight active CHIP device slots are reserved for reads and commissioning, leaving up to six buttons. Actual network capacity remains unverified. OpenThread allows ten direct children per router. Topology, RAM and NVS also limit capacity. Check data freshness during concurrent control and OTA before expanding.

Since version 3, the pinned SDK skips DataModelLogger diagnostic formatting for reads and subscriptions. Status checks, application callbacks and attestation remain enabled. Apply SDK changes with `c29/sdk.py` before building. Host tests exclude physical commissioning.

## Local API and Home Assistant

Firmware 6 replaces the open HTTP service with HTTPS on port 443. A fresh controller has no readers. Both `GET /v1/state` (maximum CO₂ and fan level) and `GET /status` (device and room diagnostics) require `Authorization: Bearer <token>`. An invalid or missing token returns 401. Keep the controller on a trusted LAN. Do not expose it to the internet.

1. Connect the controller to a trusted computer over USB. Open **Overview → Local API key** in the [PWA](https://air.veetr.org). Close any serial logger first.
2. For optional fan control, select **Allow the new key to control ventilation**. Existing keys retain read-only access. Hold PAIR for one second and release. Within two minutes, select **Create key**. Save `veetr-air.json` within one minute. The display timeout only hides the key. It remains valid until revoked.
3. For Home Assistant, place the JSON file and [air_client.py](air_client.py) under `/config`. Restrict access to the Home Assistant user, protect backups and remove extra downloads. Test with `python3 /config/air_client.py IP_ADDRESS /config/veetr-air.json`. Merge the [sample YAML](../public/build/home-assistant.yaml) into your configuration, replace the example address, check the configuration and restart. The [Command Line integration](https://www.home-assistant.io/integrations/command_line/) runs the client every 30 seconds. If the telemetry entity has a different ID, update both template sensors.
4. To replace the key, repeat the physical confirmation and choose **Generate new key**. The previous token expires immediately on successful replacement. Permissions stay the same. Update every client with the new file. To disable access, choose **Revoke**. On older firmware revoke first and create a new key. Previously issued keys remain valid until explicitly revoked. Reduce multiple legacy keys to one before rotation.

With a control key, the [Shell Command actions](https://www.home-assistant.io/integrations/shell_command/) in the sample YAML call `POST /v1/fan` over the same pinned HTTPS connection. Replace **every** example IP address. Run `shell_command.veetr_air_fan_1`, `_2` or `_3` to request a minimum level for 15 minutes. Use `shell_command.veetr_air_fan_auto` to clear the minimum. The request body is a single ASCII digit (0 clears the minimum). HTTP 202 acknowledges the request. Check the actual level via telemetry. Invalid bodies return 400, missing control permission returns 401 and unavailable control returns 409.

The controller must already be in automatic mode with Thread attached and a fresh fan response. Setting a minimum requires fresh CO₂ and no active boost. A boost supersedes the minimum. CO₂ demand and the existing delay before lowering ventilation remain in effect. Pairing, trial boot and updates block new commands. Reboot clears the minimum.

The USB command `api list` returns the active mask, certificate fingerprint, optional control mask and optional `rotate` capability. Use `api create 1` or `api control 1` (fan control) when empty. Only `api rotate N` may replace the sole active key. Legacy indices 1–4 remain addressable via `api revoke N`. Each change consumes one PAIR window. Creation and rotation return the 32-byte random token as 64 lowercase hex characters. NVS stores a SHA-256 digest of the ASCII token. The controller generates a self-signed TLS certificate and private key on first use. The client checks the exact DER certificate fingerprint from USB before sending credentials on each connection. Never accept a changed fingerprint automatically. Erasing NVS changes the identity and removes all keys. This prototype does not protect the TLS private key against physical flash extraction.

Run `python3 tests/client.py` for the local TLS test. On hardware check boot heap, concurrent Matter traffic, persistence across power cycles, invalid and revoked tokens, and signed OTA. If TLS startup fails, the controller does not fall back to HTTP. For existing build directories, enable `CONFIG_ESP_HTTPS_SERVER_ENABLE=y` in sdkconfig or start from sdkconfig.c28.

## OTA updates and trust

The v6 client requires a v6 or later controller. For a new board, follow the USB flashing instructions above. Older firmware still serves unauthenticated HTTP until replaced. Keep it isolated. A rollback to a pre-v6 image also restores the old service.

Back up the private `local.key` separately. Keep it out of build output and Git. It must match `main/ota.pem` embedded in both the running and replacement firmware. In a fresh clone, generate your own ECDSA P-256 key pair only before the first build for new boards. Increment `PROJECT_VER` via `version.txt` for subsequent builds.

Use the current API key for the update tool. The token alone cannot install firmware. Run `python3 ota.py IP_ADDRESS out/veetr_c28.bin --config /private/path/veetr-air.json` to sign the challenge, size and hash. OTA writes only the application. The PAA store and bootloader remain unchanged.

### Update from the controller card

Firmware 8 introduces signed release installation on Veetr Air C28. An earlier board needs a one-time bootstrap via the existing developer tool for its exact hardware. The Thumbtroller H2 is excluded. Its single application slot requires the separate lab flashing procedure.

* With USB connected, the PWA looks up the current stable release for the reported H4 or H8 profile. Confirm the transfer, keep the cable connected and reconnect the same board after restart to check the running version and trial status. The browser needs access to the release files, the controller does not need Ethernet. A missing feed is not proof of being up to date.
* For Ethernet, use the computer running the PWA. Run `python3 ota.py --web IP_ADDRESS --release C28-H4 --config /private/path/veetr-air.json` or substitute `C28-H8`. The tool downloads and verifies the published image. No signing key is needed. The controller checks the signature and its own profile. The PWA link opens the confirmation page on 127.0.0.1:8765. Leave it open until the expected version is confirmed with trial off. Stop the helper with Ctrl+C. Keep the USB-provisioned API key file private.
* For development only, `python3 ota.py --web IP_ADDRESS out/veetr_c28.bin --config /private/path/veetr-air.json` signs a local image using the original challenge-based protocol. Supply the correct hardware build.

Protect firmware tags and configure required reviewers for the GitHub environment `firmware-release`. Set its `FIRMWARE_SIGNING_KEY` secret to the PEM private key matching the embedded public key. Never commit it. The release workflow checks that the tagged commit is on main and that `fw-vN` matches `version.txt`. It builds both profiles, signs each profile, version, byte count and image digest, verifies both packages, then publishes them on GitHub Releases. After a successful release, Pages redeploys the default branch and mirrors the highest verified stable firmware release under `/firmware/` outside the offline cache. Do not tag until USB interruption, rollback, trial boot and the correct flash layouts have been tested on hardware.

Run `python3 tests/updater.py` for the confirmation and simulated reboot tests.

Within 240 seconds of reboot, the controller must have an IP address (except for a USB trial matching the stored application digest), Thread, running Matter, a valid sample from every registered room and a unit response in active modes. Once uptime exceeds 60 seconds, it confirms the image when those checks pass. Otherwise it requests [rollback](https://docs.espressif.com/projects/esp-idf/en/v5.5.1/esp32c6/api-reference/system/ota.html). Check the version and `trial=0`. Test interruptions during writing and first boot on hardware. OTA signing provides neither Secure Boot nor downgrade protection.

The trust store adds IKEA G1 PAA from the [CSA registry](https://on.dcl.csa-iot.org/dcl/pki/root-certificates) to the SDK’s 40 production roots. Its VID is `117C` and its identifier ends in `B75D9A`. DAC verification stays enabled. Version 3 introduced one randomly generated IPK per controller in NVS. `c29/sdk.py` patches both sites in the pinned SDK and disables test group initialization. Only modify the SDK in a dedicated container.

The firmware still uses a development issuer and other sample SDK data providers. Replace them consistently with production data, verify fabric persistence and protect NVS before distribution. IKEA attestation on this controller remains untested.

## Building on ARM64

Run the following command from the repository root in a fresh container. `setup.sh` installs the SDK inside the container only. Shared logic lives in `core/`.

```sh
docker run --rm --platform linux/arm64 \
  -v "$PWD/firmware:/project" \
  -w /project espressif/idf:v5.5.1 \
  bash -c 'bash setup.sh && bash build.sh'
```

The verified build ran in stages in an existing container with the same revisions. A clean install using the new `setup.sh` has yet to be repeated. From the repository root, run `sh firmware/tests/run.sh --host` without a board. After building, omit `--host` to check binary artifacts as well.


## Support log

The PWA keeps up to 120 technical events in memory for the current page. Diagnostics includes the connection type, Thread status, reporting count, weakest signal, uptime, reset reason, firmware and heap usage. Open the support log to review or download it before reloading. The PWA does not upload it. Version 2 of the diagnostic packet reports free and total default heap in units of 16 bytes. Older v1 packets only report free bytes.
