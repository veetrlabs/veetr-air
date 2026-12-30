# Veetr Air

Local ventilation dashboard for [air.veetr.org](https://air.veetr.org). Czech and English UI with an explicitly labelled demo. Demo readings and fan controls are simulated. No cloud account or application backend is required.

## Development

From the repository root, use Node 22.17 and run `npm ci`, then `npm run dev`. Run `npm test` for protocol tests. To test the installable build, run `npm run build`, start `npm run preview` and run `node tests/browser.mjs` with Chrome installed. Cloudflare Pages uses `npm run build` and serves `dist` at the origin root.

## Hardware status

- Web Serial targets the ESP USB console at 115200 baud. It polls `status` every five seconds. New firmware prefixes the status line with `air <supply %> <extract %> <T1 °C>` and one `reading <slot> <ppm> <°C> <RH %> <PM2.5 µg/m³>` per room. Missing percentages use -1 and other missing measurements use null. Older firmware only reports an aggregate.
- To commission a Matter device over USB, open the pairing form, choose a slot and name, scan the QR code or enter its manual code and use the physical PAIR button on the controller. The app expects the firmware's 120-second window and a matching confirmation. On USB connection and after pairing, the app requests `labels` from the controller. Firmware supporting `labels begin`, `label room|button <slot> <hex>` and `labels end` accepts a final lowercase hex argument on pair commands (up to 72 UTF-8 bytes). Names persist in ESP NVS. Older firmware pairs without names. Legacy browser names are ignored because they cannot be matched reliably to a controller. Pairing codes are processed locally.
- Web Bluetooth uses the Air GATT service in controller firmware 4. Hold PAIR for 3 seconds after boot, select VeetrAir within 120 seconds and enter the six-digit code shown on the enabled e-paper panel in the OS pairing dialog. On a headless controller, request the code via the local USB console with `ble-pin`. No pairing code is stored by the PWA. Authentication times out after one minute and sessions end after 30 minutes. Use USB for Matter commissioning and room labels.
- The PWA polls five seconds after each completed read. Service UUID `3bb46100-9b26-48d0-81de-f4244bea2071`, characteristics with first field ending 01 (read status and reset room cursor), 02 (write with response, bytes 1 and minutes 0/15/30/60), 03 (read next room). Each read returns 20 bytes, little-endian. See `pwa/protocol.ts` and `tests/ble.test.mjs`. The timer runs on the controller even if the browser closes. Cancellation releases the boost to the normal automatic policy. The observed fan level is separate from the requested level.
- Run `node tests/ble.mjs` against preview for a simulated Chrome session. This tests browser behavior without a radio or physical controller.
- Use a browser with the required device APIs on HTTPS or localhost. Hardware validation is pending.

Based on the MIT-licensed [Veetr](https://github.com/veetrlabs/veetr) theme, branding and Bluetooth client patterns.

## Browser routes

Serve the app at the origin root. For direct visits and reloads, configure the host to serve `index.html` at `/demo`, `/demo/devices` and `/docs` without redirecting the browser. Keep asset and download URLs unchanged. The service worker uses the same app shell offline after installation. Old `/#docs` bookmarks open `/docs`.

Reloading a demo URL starts a fresh simulation on the selected tab. No pairing or measurement data is persisted for routing.

## Cloudflare Pages

The **Veetr Air Pages** workflow tests changes to main, including pull requests. A successful push to main publishes the built dist directory to the existing veetr-air Pages project. To redeploy, select **Actions → Veetr Air Pages → Run workflow** on main. Local development with `npm run dev` keeps changes on your computer.

The deploy step uses the repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Edit for the hosting account). Keep these out of the web build. Wrangler has a separate lockfile under .github/deploy.

[Component evidence / Doklady součástek · HW v1.0-RC1](components.md)
