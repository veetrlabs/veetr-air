# Veetr Air hardware v1.0-RC3

[KiCad project](Veetr-Air/Veetr-Air.kicad_pro) · [Schematic](Veetr-Air/Veetr-Air.pdf) · [Top](review/top.jpg) · [Bottom](review/bottom.jpg) · [First power-up and USB flashing](review/SERVICE.md) · [Manufacturing files](order/)

For an 8 MiB quote, see the [H8 assembly variant](variants/h8/). The RC3 drawings, order files and published cost estimate still use H4.

The 84 × 75 mm board has four layers. The assembly order covers 111 top-side placements across 53 part numbers, including U11 and U12. Fit converter U6 by hand and leave J5 empty. Follow the [clock and storage instructions](../docs/local-history.md) for J6. The jumpers use copper bridges without solder paste.

## RTC backup

J6 is a [Q&J BS12B3AA005](https://jlcpcb.com/partdetail/QJ-BS12B3AA005/C5375986) for a CR1220. JLCPCB lists C5375986 as Extended SMT for Economic and Standard PCBA. JLCPCB fits the empty holder. We install the cell during final assembly in Czechia. DIY builders supply their own cell. The holder fits between J4 and J3 without changing the board outline. The 3D model is a clearance approximation.

The EasyEDA part has pad 1 on the left. The top-side CPL rotates it 270° so the positive terminal faces U6. Check this in the assembly preview. The pad centres are 16 mm apart. Pad 2 faces the connector edge and connects to logic ground.

## Assembly notes

- The mounting holes, connectors, antenna and layer stack are unchanged. Since C34, the TX and RX labels have been reversed to reflect the controller’s perspective. The wire order is unchanged. See the [wiring check](checks/flash.txt).
- The [red LED D8](https://jlcpcb.com/partdetail/C2286) is active low on GPIO8. R36 uses the same 2.4 kΩ part as R32 (C22940). The cathode is pad 1 in KiCad and pad 2 in the C2286 library. The polarity check gives a rotation of 270°, with the cathode facing R7. The opaque lid may obscure the LED. Status indication needs firmware support.
- All jumpers ship closed. JP1 disconnects the transmitter, JP2 isolates the watchdog input, JP3 and JP4 accept 0603 resistors on the display bus, and JP5 disables the LED. See the [service guide](review/SERVICE.md).
- The bottom silkscreen identifies J2, J3 and J5. The [QR code](review/air-qr.png) links to [air.veetr.org](https://air.veetr.org). It uses white ink on a dark green solder mask, with 0.42 mm modules and a 15.54 × 15.54 mm footprint including the quiet zone. A separate 18 × 18 mm area accommodates an individual label. Manufacturing files contain no pairing credentials.

## Checks and limitations

The [DRC](Veetr-Air/DRC.txt) and [ERC](Veetr-Air/ERC.txt) reports include ignored checks. Review the [netlist](checks/netlist.txt), [GPIO mapping](checks/pinmap.txt), [part rotations](checks/rotation.csv) and [ground return paths](checks/returns.txt). USB and LAN trace projections match C34.

The [clearance scan](checks/isolation.txt) flags distances below 4 mm. The minimum found was 2.36 mm. The 4 mm threshold is a search parameter. This scan cannot establish safety isolation or EMC compliance.

[Open questions for JLCPCB](assembly-note.txt) include the U1 reflow profile, stack-up and impedance, J3 tolerances, J2 orientation, U9 paste application and RoHS evidence. An updated quote and placement preview are pending. Renders use simplified models. Verify power and signal levels on the prototype before connecting SERV.

## Reproduce the checks

From the repository root, with Python and `sexpdata` installed, run

```sh
cd pcb
python3 review/preflight.py
python3 review/pinmap.py
```

With KiCad 10 installed, set `KICAD_CLI` to the path of `kicad-cli`. Run `sh check.sh` for ERC and DRC and `sh export.sh` to export fabrication files.
