# Veetr Air board bring-up guide

View the prototype from above with USB and LAN at the bottom. Check all connections with power off. Fit the RS3E-1205S/H3 at U6 by hand with pin 1 on the right. Connect a suitable external antenna to U1 before enabling the radio. The LAN connector has no PoE support.

## Flashing over USB-C

Disconnect J3 for initial bring-up. Use a USB data cable and close the serial terminal.

- On a blank module, hold PAIR while connecting USB. Release PAIR when the port appears.
- If the board already has power, hold PAIR, press and release RST, then release PAIR when the port appears.
- After flashing in manual download mode, press RST without PAIR if needed. Leave both buttons released for routine updates over a working USB Serial/JTAG connection. Use the full factory image only on a new board.

R6 pulls GPIO9 high and PAIR pulls it low. R7 keeps GPIO8 high with D8 fitted. RST drives MR on U5 and resets EN through D3. During flashing, GPIO23 must leave WDI in a high-impedance state. The [TI TPS3823](https://www.ti.com/lit/ds/symlink/tps3823.pdf) disables watchdog supervision in this state. Check that EN stays high during a long write, the application boots and the module can re-enter download mode without pressing buttons. Keep JP2 closed in normal operation.

[Espressif initial download guide](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32c6/download-guidelines.html) · [Automatic download mode over USB](https://docs.espressif.com/projects/esp-idf/en/stable/esp32c6/api-guides/usb-serial-jtag-console.html)

## Isolated grounds

| Reference | Test points | Expected signals in order |
|---|---|---|
| TP1 G | TP5 USB, TP4 AUX, TP3 5V, TP2 3V3 | USB after F1, U6 output, selected supply, logic supply |
| TP6 IG | TP11 VIN, TP7 12, TP8 I3V | J3 input, protected supply, isolated 3.3 V |
| TP6 IG | TP9 RX, TP10 TX | Veetr Air input and output at RS-232 levels |

Use isolated measurements. Never bridge TP1 and TP6 through a common oscilloscope or USB ground. USB alone cannot power the isolated side. Voltage drops across the protection components may put TP7 below TP11.

## J3 pinout

TX and RX labels are relative to Veetr Air.

| Pin from left | Label | Connection |
|---|---|---|
| 1 | G | Ventilation unit IGND |
| 2 | RX | Ventilation unit → Veetr Air input, U4 pin 13 |
| 3 | TX | Veetr Air output, U4 pin 14 → ventilation unit |
| 4 | +12 | Power input to Veetr Air |

1. Disconnect J3. Check polarity, component placement, shorts and ground isolation. Start on USB alone. Verify 3.3 V, flashing, BOOT/RESET and the 115200 baud console. Run `listen` and `status` and verify mode 0. Repeat after reboot. The board remembers the previous mode.
2. With the ventilation unit disconnected, test J3 using a current-limited bench supply. Check startup, current peaks and voltages on both sides. Repeat with USB, connecting the supplies in both orders. Without U6, the logic needs USB power. Never infer the SERV current limit from the fuse rating. Compare the voltage after D5 with the limits for D6.
3. Fit the intended display cable. Test sustained LAN traffic during screen refreshes, LAN loss, pairing, reboot, OTA and watchdog operation. Repeat with the display disconnected. Power down before disconnecting the display.
4. Verify the actual interface, voltage levels and available current before listening. Use an adapter with **J3 pin 3 disconnected** or open JP1. Confirm isolation with a multimeter. Never connect two transmitters together. `listen` provides no electrical isolation. The line may stay silent without an initiator. For active testing, disconnect the original controller, verify the mode and power down before connecting the output. `probe` transmits data.

## Expansion headers

From the square pad at the top, J5 reads `G, 3V3, 4*, 5*, 15*, RX0, TX0, G`. Use 3.3 V logic only. Starred pins can affect boot. RC3 reserves GPIO4 and GPIO5 for SDA and SCL and GPIO15 for flash select. Do not drive these nets externally. See [battery installation](../../docs/local-history.md) before powering RC3. Do not feed external power into J5. For UART0 recovery, use a 3.3 V adapter with its power lead disconnected and cross RX and TX. GPIO17 (RX0) cannot serve as both the service receiver and the external display button input at the same time.

From the left, J2 reads `3V3, GND, MOSI, CLK, CS, DC, RST, BUSY`. The display shares SPI with the W5500.

## Service jumpers

All jumpers ship closed by copper traces. Disconnect both USB and SERV power before making changes. Cut only the narrow central bridge. Check isolation and adjacent traces under magnification and with a multimeter. A 0603 zero-ohm resistor can restore the connection. These jumpers are for servicing only.

| Jumper | Side | Effect of opening |
|---|---|---|
| JP1 TX | Top | Disconnects transmitter U4.14 from J3.3 and TP10. Reception on J3.2 remains available. |
| JP2 WDI | Bottom | Disconnects WDI from GPIO23. Restore before deployment and test reset on loss of pulses. |
| JP3 DI | Bottom | Allows a series resistor on the display MOSI line. |
| JP4 CK | Bottom | Allows a series resistor on the display CLK line. Both W5500 branches stay connected. Choose resistor values after measuring with the actual cable. |
| JP5 | Top | Disconnects the LED permanently while preserving the GPIO8 pull-up. |

D8 is active low on GPIO8 (module pin 22). During reset, leave the pin as an input with R7 pulling it up to 3.3 V through 10 kΩ. After boot, set the output register to 1 before enabling the output. Test cold start, reset and bootloader entry with PAIR held. SW2 doubles as BOOT and can authorize pairing during operation. Firmware behavior and the LED light path through the lid require separate checks.
