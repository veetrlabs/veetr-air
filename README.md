# Veetr Air

Local ventilation dashboard for [air.veetr.org](https://air.veetr.org). Czech UI with an explicitly labelled demo. Demo readings and fan controls are simulated. No cloud account or application backend is required.

## Development

Use Node 22.17 and run `npm ci`, then `npm run dev`. Run `npm test` for protocol tests. To test the installable build, run `npm run build`, start `npm run preview` and run `node tests/browser.mjs` with Chrome installed. Cloudflare Pages uses `npm run build` and serves `dist` at the origin root.

## Hardware status

- Web Serial targets the ESP USB console at 115200 baud. It polls `status` every five seconds. The console reports an aggregate. Individual room readings require additional firmware support.
- To commission a Matter device over USB, open the pairing form, choose a slot and name, scan the QR code or enter its manual code and use the physical PAIR button on the controller. The app expects the firmware's 120-second window and a matching confirmation. Names are stored in the browser per connection type and slot. Use separate browser profiles for different controllers. Pairing codes are processed locally.
- Web Bluetooth implements the client side of a proposed read-only Air service. See src/link.ts for UUIDs and src/protocol.ts for newline-delimited UTF-8 JSON notifications. This requires new controller firmware. Remote writes are disabled.
- Use a browser with the required device APIs on HTTPS or localhost. Hardware validation is pending.

Based on the MIT-licensed [Veetr](https://github.com/veetrlabs/veetr) theme, branding and Bluetooth client patterns.

## Cloudflare Pages

The **Veetr Air Pages** workflow tests changes to main, including pull requests. A successful push to main publishes the built dist directory to the existing veetr-air Pages project. To redeploy, select **Actions → Veetr Air Pages → Run workflow** on main. Local development with `npm run dev` keeps changes on your computer.

The deploy step uses the repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` (Cloudflare Pages Edit for the hosting account). Keep these out of the web build. Wrangler has a separate lockfile under .github/deploy.

[Component evidence / Doklady součástek · HW v1.0-RC1](docs/components.md)
