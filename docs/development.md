# Veetr Air

Local ventilation dashboard for [air.veetr.org](https://air.veetr.org). Czech, English, German, Dutch and French UI with an explicitly labelled demo. Demo readings and fan controls are simulated. No cloud account or application backend is required.

The language selector stores an explicit choice in `air.language`. On first use the app follows browser language preferences, maps Slovak to Czech and falls back to English. German, Dutch and French default to EUR. An explicit currency selection always takes precedence. Run `node tests/german.mjs` against the preview server to check language detection, navigation, narrow layouts and saved preferences.

## Development

From the repository root, use Node 22.17 or newer (Pages uses Node 24) and run `npm ci`, then `npm run dev`. Run `npm test` for protocol tests. To test the installable build, run `npm run build`, start `npm run preview` and run `node tests/browser.mjs` with Chrome installed. Cloudflare Pages uses `npm run build` and serves `dist` at the origin root.

The Thumbtroller running the native H2 test firmware uses the standard USB connection in the PWA. No Mac bridge or special development flag is required. The H2 experiment is a sensor-only target. It can exercise Thread, USB and Bluetooth but cannot validate SERV, Ethernet, RC3 storage or dual-slot updates.

## Hardware status

- Firmware 6 adds [USB management of local API keys](../firmware/README.md#local-api-and-home-assistant). Run `node tests/controller.mjs` against preview to test key creation, JSON export and revocation using a simulated controller.
- Web Serial targets the ESP USB console at 115200 baud. It polls `status` every five seconds. New firmware prefixes the status line with `air <supply %> <extract %> <T1 °C>` and one `reading <slot> <ppm> <°C> <RH %> <PM2.5 µg/m³>` per room. Missing percentages use -1 and other missing measurements use null. Older firmware only reports an aggregate.
- USB status starts with `caps 1 MASK` (decimal bits 1 BLE pairing, 2 API keys, 4 labels, 8 Matter commissioning, 16 Ethernet, 32 ventilation, 64 history/clock). Legacy controllers omit the line. Sensor-only boards also send `0x80 | MASK` at BLE header offset 18 instead of a comfort temperature. Capabilities guide the UI only. Firmware must still enforce access rules.
- To commission a Matter device over USB, open the pairing form, choose a slot and name, scan the QR code or enter its manual code and use the physical PAIR button on the controller. The app expects the firmware's 120-second window and a matching confirmation. On USB connection and after pairing, the app requests `labels` from the controller. Firmware supporting `labels begin`, `label room|button <slot> <hex>` and `labels end` accepts a final lowercase hex argument on pair commands (up to 72 UTF-8 bytes). Names persist in ESP NVS. Older firmware pairs without names. Legacy browser names are ignored because they cannot be matched reliably to a controller. Pairing codes are processed locally.
- Optional room diagnostics follow each USB reading as `link <slot> <CO2 age ms> <RSSI dBm>`. BLE room byte 10 marks version 1, bytes 11–14 hold the unsigned little-endian age and byte 15 the signed RSSI. The browser estimates the last reading time from the age. RSSI 127 means unknown. Only a directly identified radio neighbor gets a signal value. The chart keeps signal samples in memory for the current session, up to one hour.
- Firmware 7 reports the comfort setting over USB as `comfort <raw> <writable>` after `air` and in BLE status bytes 18 and 19 (zero-based). A missing line or zero raw value indicates unavailable data. Write `comfort NN` over USB or send `[2, raw]` over authenticated BLE when writable is 1 in automatic mode. Raw values 64–96 represent 12–28 °C using `raw = 2 × (°C + 20)`. The queue expires after four seconds. The controller sends SERV 0xD3 once, then requests 0xD1 and reads the first payload byte of 0xD2. The PWA waits up to 15 seconds for matching telemetry. A transport acknowledgement alone never confirms a setting.
- Firmware 6 reports preheating as an optional `heater 0` or `heater 1` line after `air`. BLE status byte at offset 17 uses 0 for unavailable, 1 for off and 2 for on. The history chart leaves missing intervals blank. Only the demo derives this flag from outdoor temperature.
- Web Bluetooth uses the Air GATT service in controller firmware 6 and later. Hold PAIR for 3 seconds after boot, select VeetrAir within 120 seconds and enter the six-digit code shown on the enabled e-paper panel in the OS pairing dialog. For a headless controller, connect the PWA on a computer via USB before pairing. Choose **Overview → USB → Switch to Bluetooth** for this computer. Keep USB connected until Bluetooth data arrives. In a USB browser without Web Bluetooth, **Start pairing** is shown instead so a second device can connect. Keep the tab visible. The PIN appears automatically when the phone requests it. Alternatively, use `ble-pin` in a USB console with the PWA disconnected. No pairing code is stored by the PWA. The controller allows six seconds for initial setup and a 60-second deadline from connection when a PIN is pending. Each device must pair again 30 days after its original pairing or sooner if the controller loses RTC continuity. See [Bluetooth trust and revocation](../firmware/README.md#reconnecting-and-removing-a-phone). Use USB for Matter commissioning. For editing after commissioning see below.
- The PWA polls five seconds after each completed read. Service UUID `3bb46100-9b26-48d0-81de-f4244bea2071`, characteristics with first field ending 01 (read status and reset room cursor), 02 (write with response, boost [1, minutes] with 0/15/30/60 or comfort [2, raw] since build 7), 03 (read next room). Status and sensor reads are 20 bytes, little-endian. Optional characteristics 04, 05 and 06 carry the device catalog, device information and health statistics respectively. See `pwa/protocol.ts` and `tests/ble.test.mjs`. The timer runs on the controller even if the browser closes. Cancellation releases the boost to the normal automatic policy. The observed fan level is separate from the requested level.
- Run `node tests/ble.mjs` against preview for a simulated Chrome session. This tests browser behavior without a radio or physical controller.
- Use a browser with the required device APIs on HTTPS or localhost. Hardware validation is pending.

Based on the MIT-licensed [Veetr](https://github.com/veetrlabs/veetr) theme, branding and Bluetooth client patterns.

## Data and recovery

- **Connection.** A reload of `/` in the same tab checks session storage for the previous transport. Automatic USB recovery needs a unique eligible authorized port. Bluetooth needs a matching device returned by the browser and valid controller trust. If permission lookup fails, choose the device manually. A manual selection is not evidence that automatic reconnect works. A successful reconnect starts a new chart session.
- **Profiles.** USB advertises `tags v1` during status polling. The app can discover it after the first poll. USB `tags <hex>` and authenticated GATT characteristic 04 transfer the same records. The name is limited to 72 UTF-8 bytes and the whole record to 240 bytes including tab separators and the optional model prefix. The app writes chunks and reads the catalog back to confirm the saved values. Legacy pairing labels alone do not enable profile editing. See [browser codec](../pwa/catalog.ts) and [firmware codec](../firmware/main/catalog.hpp).
- **Backup.** Open **Overview → Veetr Air → Diagnostics and management** on a controller with profile storage. Download `veetr-air-settings.json`. It includes device IDs, names, tags and the selected unit model. Keep this file private. It excludes measurement history, network credentials, pairings and API keys. On a replacement, commission the devices first, load the file, match each entry to a distinct device of the same type and confirm the selected overwrites. Restore writes records individually. After an interruption re-read the settings and verify which changes succeeded before retrying.
- **Health.** USB `info` and `health` correspond to GATT 05 and 06. Restart time is estimated from client time minus uptime with the local UTC offset at restart. Free and total heap refer to dynamically allocated memory. The controller tracks complete CO₂ coverage in five-minute buckets since boot, up to 24 hours. An outage starts when full coverage is lost. With no health packet, the browser measures only observed intervals in the current connection and skips gaps over 16 seconds. See [firmware sampling](../firmware/main/availability.hpp) and [browser fallback](../pwa/availability.ts).
- **Support.** Download the [support log](../firmware/README.md#support-log) before reloading. Its timestamps are UTC. It is separate from the [RC3 archive](local-history.md) and the settings backup. Use USB for a confirmed restart. This interrupts readings and can require Bluetooth pairing again.
- **Local API.** On an Ethernet controller connected over USB, open **Local API key** on the controller card. The [Home Assistant instructions](../firmware/README.md#local-api-and-home-assistant) cover creation, replacement, revocation and legacy keys. The credential file `veetr-air.json` must be protected separately from the settings backup.

### Regression checks

Run `npm test` and `sh firmware/tests/run.sh --host` from the repository root. With the production preview at `http://127.0.0.1:4173`, run the following scripts individually in Chrome. They use simulated devices or demo data.

| Command | Coverage |
| --- | --- |
| `node tests/browser.mjs` | Guide, navigation, demo and offline reload |
| `node tests/tags.mjs` | Profiles, filters, device cards, unit selection and backup restore |
| `node tests/controller.mjs` | USB management, key rotation and revocation |
| `node tests/ble.mjs` | Bluetooth connection and recovery |
| `node tests/firmware.mjs` | Simulated update, reboot and diagnostics |

These tests do not establish radio stability or safe rollback on physical boards. See the [release checklist](../firmware/README.md#update-from-the-controller-card) before tagging firmware.

## Browser routes

Serve the app at the origin root. For direct visits and reloads, configure the host to serve `index.html` at `/demo`, `/demo/devices` and `/docs` without redirecting the browser. Keep asset and download URLs unchanged. The service worker uses the same app shell offline after installation. Old `/#docs` bookmarks open `/docs`.

Both demo routes open the combined overview. Reloading starts a fresh simulation. No pairing or measurement data is persisted for routing.

## Cloudflare Pages

The **Veetr Air Pages** workflow tests changes to main, including pull requests. A successful push to main publishes the built dist directory to the existing veetr-air Pages project. To redeploy, select **Actions → Veetr Air Pages → Run workflow** on main. Local development with `npm run dev` keeps changes on your computer.

After the Chrome checks, Pages mirrors verified firmware packages into `dist/firmware/` outside the offline cache. An empty `latest.json` array means no release is listed. A push to main publishes the web app. Only the dedicated firmware tag workflow publishes signed binaries.

The deploy step uses the repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Edit for the hosting account). Keep these out of the web build. Wrangler has a separate lockfile under .github/deploy.

[Component evidence · HW v1.0-RC1](components.md)
