# Veetr Air

**[Explore the 3D model](https://air.veetr.org/#model) · [Try the demo](https://air.veetr.org/demo) · [Read the guide](https://air.veetr.org/docs)**

Veetr Air is an open-source ventilation controller designed for the SERV port on the Zehnder ComfoAir 180. It reads room sensors using Matter over Thread. The highest valid CO₂ reading determines when to increase ventilation. As the air clears, the controller turns the fans back down. This runs locally, even with your phone switched off.

**RC3 is a prototype.** The renders below show the current enclosure with simplified electronics and sample readings. Power and control through SERV still need testing on a physical board.

[![Exploded view of RC3 with the lid, e-paper display, rails, board, magnets and base separated](docs/rc3-exploded.png)](https://air.veetr.org/#model)

| [Closed enclosure](https://air.veetr.org/#model) | [Inside the lid](https://air.veetr.org/?view=open#model) |
| --- | --- |
| [![Veetr Air with the room overview on its e-paper display](docs/rc3-closed.png)](https://air.veetr.org/#model) | [![Open case with a quick guide, display, cable guides and internal antenna](docs/rc3-open.png)](https://air.veetr.org/?view=open#model) |

In the viewer, choose **Explode** to separate the assembly. Drag to rotate, scroll or pinch to zoom, and use the checkboxes to hide individual parts. Inspect the [shared screws for the board and display rails](https://air.veetr.org/?view=rails#model), [magnet retaining rings](https://air.veetr.org/?view=magnets#model) or [internal antenna mount](https://air.veetr.org/?view=antenna#model). The [English quick guide](public/build/air-card-en.svg) slides into the lid.

## Using Veetr Air

- **Start with one room.** Pair an IKEA ALPSTUGA over USB using the browser app. See CO₂, temperature, humidity and PM2.5 on the sensor card.
- **Organize the overview.** Use the pencil to rename a device or assign several tags. Filter cards and charts by type or tag. The controller still considers every valid sensor. Selecting a ventilation model changes its default name and picture only. See [image sources](docs/unit-images.md).
- **Check the connection.** The USB or Bluetooth badge links the browser to the controller. Thread links the controller to sensors and buttons. Open **Diagnostics and management** on the controller card for availability, the downloadable log and settings backup. See [data and recovery](docs/development.md#data-and-recovery).
- **Boost ventilation** for 15, 30 or 60 minutes from a compatible Matter button or a browser with Web Bluetooth. Cancel early to return to automatic control.
- **Connect Home Assistant** using the optional [configuration](public/build/home-assistant.yaml). On firmware 6 or later, [create a local API key over USB](firmware/README.md#local-api-and-home-assistant) to let Home Assistant read measurements over HTTPS.

The [firmware update guide](firmware/README.md#update-from-the-controller-card) describes signed USB updates for Veetr Air starting with build 8 and the local Ethernet updater. Hardware validation and publication of a signed release are separate steps. Thumbtroller has no Ethernet or in-app firmware installation.

The [interactive demo](https://air.veetr.org/demo) works without hardware or an account. It uses sample readings and simulated controls.

## Inside this repository

| Directory | What you’ll find |
| --- | --- |
| [firmware](firmware/) | ESP32-C6 firmware, ventilation policy, Matter, Bluetooth, e-paper graphics and host tests |
| [pcb](pcb/) | KiCad project, [schematic](pcb/Veetr-Air/Veetr-Air.pdf), footprints and [manufacturing files](pcb/order/) including Gerbers, BOM and placement data |
| [enclosure](enclosure/) | Parametric models and print files for earlier enclosures. The external-antenna Air-SMA files differ from the RC3 preview |
| [web](web/) | Product site, interactive 3D viewer, cost breakdown and savings calculator |
| [pwa](pwa/) | Installable browser app, demo, USB and Bluetooth clients, pairing and charts |
| [public/build](public/build/) | Downloads, controller renders and screen previews generated from firmware |
| [docs](docs/) | [Component records](docs/components.md) and [developer guide](docs/development.md) |
| [tests](tests/) | Protocol, calculator and browser tests |

## History and hardware validation

RC3 uses a separate 16 MiB flash chip for [local history](docs/local-history.md). The design stores snapshots for up to 12 sensors at three resolutions.

| Snapshot interval | Retention |
| --- | --- |
| 1 minute | 24 hours |
| 10 minutes | 31 days |
| 1 hour | 12 years |

Connect over USB to set the clock. The coin cell keeps time during power cuts. Recording resumes when the controller has power again. The [USB console](docs/local-history.md#reading-the-archive) can retrieve older RC3 snapshots.

The **Thumbtroller** test board uses a separate archive. With compatible firmware, the app offers 1, 6, 12, 24 and 48 hour views over USB and CSV export of stored minute readings. The selected window may exceed the available data.

Before first power-up, read the [board checklist](pcb/review/SERVICE.md) and [firmware instructions](firmware/README.md). Keep J3 disconnected during initial USB testing.

## Run locally

The site and PWA share a single Vite build. From the repository root with Node.js 22.17 or newer, run

```sh
npm ci
npm test
npm run dev
```

Open [the local demo](http://localhost:5173/demo). Run `npm run build` for the production bundle. To test the controller logic and display without a board, run `sh firmware/tests/run.sh --host` with Clang and C++17.

[MIT license](LICENSE) · Based on [Veetr](https://github.com/veetrlabs/veetr)
