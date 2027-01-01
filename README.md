# Veetr Air

**[air.veetr.org](https://air.veetr.org) · [Try the demo](https://air.veetr.org/demo) · [Read the guide](https://air.veetr.org/docs)**

Veetr Air is an open-source controller that adjusts home ventilation to the rooms people actually use. It connects to the SERV port of a Zehnder ComfoAir 180 and reads CO₂ sensors over Matter over Thread.

When CO₂ builds up in a bedroom overnight, the controller can raise the fan speed. As the air clears, it turns ventilation back down. The highest valid room reading drives the decision. Everything runs locally, even with your phone switched off.

| Controller with e-paper display | Inside the hinged enclosure |
| --- | --- |
| ![Closed Veetr Air enclosure](public/build/air-closed.webp) | ![Open enclosure showing the PCB and display](public/build/air-open.webp) |

## Using Veetr Air

- **Start with one room.** Pair an IKEA ALPSTUGA over USB using the browser app. See CO₂, temperature, humidity and PM2.5 on the sensor card.
- **Organize the overview.** Use the pencil to rename a device or assign several tags. Filter cards and charts by type or tag. The controller still considers every valid sensor. Selecting a ventilation model changes its default name and picture only. See [image sources](docs/unit-images.md).
- **Check the connection.** The USB or Bluetooth badge links the browser to the controller. Thread links the controller to sensors and buttons. Open **Diagnostics and management** on the controller card for availability, the downloadable log and settings backup. See [data and recovery](docs/development.md#data-and-recovery).
- **Boost ventilation** for 15, 30 or 60 minutes from a compatible Matter button or a browser with Web Bluetooth. Cancel early to return to automatic control.
- **Keep a history** with the optional [Home Assistant configuration](public/build/home-assistant.yaml). On firmware 6 or later, [create a local API key over USB](firmware/README.md#local-api-and-home-assistant) to let Home Assistant read measurements over HTTPS.

The [firmware update guide](firmware/README.md#update-from-the-controller-card) describes signed USB updates for Veetr Air starting with build 8 and the local Ethernet updater. Hardware validation and publication of a signed release are separate steps. Thumbtroller has no Ethernet or in-app firmware installation.

The [interactive demo](https://air.veetr.org/demo) works without hardware or an account. It uses sample readings and simulated controls.

## Inside this repository

| Directory | What you’ll find |
| --- | --- |
| [firmware](firmware/) | ESP32-C6 firmware, ventilation policy, Matter, Bluetooth, e-paper graphics and host tests |
| [pcb](pcb/) | KiCad project, [schematic](pcb/Veetr-Air/Veetr-Air.pdf), footprints and [manufacturing files](pcb/order/) including Gerbers, BOM and placement data |
| [enclosure](enclosure/) | Parametric Python model, printable STL files and a test piece for the cable exits |
| [web](web/) | Product site, hardware gallery, cost breakdown and savings calculator |
| [pwa](pwa/) | Installable browser app, demo, USB and Bluetooth clients, pairing and charts |
| [public/build](public/build/) | Downloads, controller renders and screen previews generated from firmware |
| [docs](docs/) | [Component records](docs/components.md) and [developer guide](docs/development.md) |
| [tests](tests/) | Protocol, calculator and browser tests |

The RC3 prototype adds [12 years of local history](docs/local-history.md) for up to 12 sensors. A separate 16 MiB flash chip stores readings and a battery-backed clock keeps time across power cuts. Hardware validation is pending.

**Hardware status.** The renders show the design with sample data. Power and control still need verification on a physical board. Read the [board checklist](pcb/review/SERVICE.md) and [firmware instructions](firmware/README.md) before first power-up. Keep J3 disconnected during initial USB testing.

## Run locally

The site and PWA share a single Vite build. From the repository root with Node.js 22.17 or newer, run

```sh
npm ci
npm test
npm run dev
```

Open [the local demo](http://localhost:5173/demo). Run `npm run build` for the production bundle. To test the controller logic and display without a board, run `sh firmware/tests/run.sh --host` with Clang and C++17.

[MIT license](LICENSE) · Based on [Veetr](https://github.com/veetrlabs/veetr)
