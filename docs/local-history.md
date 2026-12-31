# Local history on Veetr Air RC3

The RC3 prototype logs readings with the phone disconnected. The browser chart still shows up to one hour from the current session. Use the USB console to read older snapshots. No external service or SD card is required.

## Hardware and first use

- U11 is a [W25Q128JVSIQ](https://jlcpcb.com/partdetail/C97521) on SPI2. GPIO15 selects the chip, with a 10 kΩ pull-up. GPIO6, GPIO7 and GPIO14 carry clock, MOSI and MISO. The logger checks JEDEC ID EF 40 18 before writing. The H4 module keeps both OTA partitions.
- U12 is a [DS3231MZ+](https://www.analog.com/media/en/technical-documentation/data-sheets/ds3231m.pdf#page=7) on I²C address 0x68. GPIO4 and GPIO5 carry SDA and SCL with 2.4 kΩ pull-ups. Leave J5 pins 3–5 free.
- RC3 includes a [Q&J BS12B3AA005 holder](https://jlcpcb.com/partdetail/QJ-BS12B3AA005/C5375986) at J6 between Ethernet and SERV. We fit the 3 V CR1220 during final assembly. For DIY builds, install your own cell on the unpowered board before fitting the display. Check that the positive face touches the upper clip connected to VBAT. The board does not charge the cell. Never bridge the holder contacts. RC2 used an external wired holder.
- Connect the PWA by USB with the computer clock set correctly. Each USB connection sets the RTC to UTC. The clock timestamps history only. It cannot extend Bluetooth trust. A stopped clock or an invalid date suspends logging until the clock is set. The cell keeps time during an outage. No readings are collected while power is off.

## Reading the archive

Disconnect the app and open the USB serial console at 115200 baud. Send one command per line.

- `history` returns the UTC Unix timestamp in seconds, zero for an invalid clock, or an unavailable message if initialization failed.
- `clock 1798761600` sets 2027-01-01 00:00 UTC. Substitute the current timestamp when setting a real controller.
- `history 10 1798761600` reads the ten-minute interval containing that timestamp. Use 1 for minute snapshots or 60 for hourly snapshots. Missing, overwritten or corrupt snapshots return `history missing`.

A frame reports UTC seconds, room count, ventilation level, preheater state, supply percent and extract percent. Unknown level is 255 and other unknown unit values are −1. Each room line reports the one-based slot, CO₂ in ppm, temperature in hundredths of °C, relative humidity in hundredths of a percent and PM2.5 in µg/m³. Missing temperature is −32768 and other missing readings are 65535. A successful response ends with `history end`.

The logger records the first 12 sensor slots in ascending order. Reusing a slot changes which sensor it represents. No names or pairing secrets are stored. Anyone with physical USB access can read the archive. The external flash is unencrypted and independent of the internal flash. Erasing internal storage alone leaves the archive intact.

## Storage layout

Each UTC interval stores its first available snapshot, without averaging. Each 4 KiB sector fits 29 records of 140 bytes, including the version marker and CRC32. Writes split at 256-byte page boundaries. The hourly tier budgets 366 days per year. The remaining 254 sectors are unused. Each tier includes an extra 4 KiB sector so rolling over a sector preserves the requested window.

| Interval | Window | First sector | Sector count |
| --- | --- | ---: | ---: |
| 1 minute | 24 hours | 0 | 51 |
| 10 minutes | 31 days | 51 | 155 |
| 1 hour | 12 years | 206 | 3636 |

This prototype layout requires a blank external chip. Export any data from the earlier 16-record layout before switching firmware. There is no automatic migration.

Before production, check cell insertion and removal clearance, boot straps, concurrent Ethernet and display traffic, clock retention, interruption during program and erase, USB readback and OTA persistence on a populated board. The host tests exercise a simulated NOR device.
