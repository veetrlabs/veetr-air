# Veetr Air • karta pro první oživení

Pohled shora, USB a LAN dole. Deska je prototyp. Zapojení ověřit bez napětí. U6 je ručně osazovaný RS3E-1205S/H3, pin 1 vpravo. U1 vyžaduje správnou externí anténu před zapnutím rádia. Konektor LAN je bez PoE.

## Nahrávání přes USB-C

Při prvním oživení odpojit J3, použít datový kabel a zavřít sériový terminál. Prázdný modul přepnout do režimu nahrávání přidržením PAIR před připojením USB. Po objevení portu PAIR uvolnit. U již napájené desky držet PAIR, krátce stisknout a uvolnit RST a po objevení portu pustit PAIR. Po ručním vstupu a dokončení nahrávání případně stisknout RST bez PAIR. Pro běžnou aktualizaci přes funkční USB Serial/JTAG nechat obě tlačítka volná. Plný výrobní obraz používat pouze pro nový kus.

GPIO9 drží R6 vysoko, PAIR jej stáhne k zemi. R7 drží GPIO8 vysoko i s D8. RST ovládá MR na U5 a přes D3 resetuje EN. Při nahrávání musí GPIO23 ponechat WDI ve vysoké impedanci. [TI TPS3823](https://www.ti.com/lit/ds/symlink/tps3823.pdf) v tomto stavu vypne dohled. Na vzorku ověřit, že EN během delšího zápisu nepadá, následný start aplikace a opakovaný vstup bez tlačítek. JP2 ponechat spojenou při standardním provozu.

[Espressif – první nahrání](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32c6/download-guidelines.html) · [Automatické přepnutí přes USB](https://docs.espressif.com/projects/esp-idf/en/stable/esp32c6/api-guides/usb-serial-jtag-console.html)

## Dvě oddělené země

| Měř vůči | Kontrolní body | Co čekat |
|---|---|---|
| TP1 G | TP5 USB, TP4 AUX, TP3 5V, TP2 3V3 | USB za F1, výstup U6, vybraný zdroj, logika |
| TP6 IG | TP11 VIN, TP7 12, TP8 I3V | napětí na J3, napětí za ochranami, izolovaných 3,3 V |
| TP6 IG | TP9 RX, TP10 TX | vstup do Veetr Air a výstup z Veetr Air v úrovních RS-232 |

Nespojovat TP1 a TP6 přes společnou zem osciloskopu nebo USB. Použít oddělené měření. Samotné USB nenapájí izolovanou stranu. TP7 může být nižší než TP11 o úbytky na ochranách.

## J3 • popisky TX a RX jsou z pohledu centrály Veetr Air

| Pin zleva | Potisk | Směr |
|---|---|---|
| 1 | G | IGND jednotky |
| 2 | RX | jednotka → vstup Veetr Air, U4 pin 13 |
| 3 | TX | výstup Veetr Air, U4 pin 14 → jednotka |
| 4 | +12 | vstup napájení do Veetr Air |

1. J3 odpojený. Zkontrolovat polaritu, osazení, zkraty a dvě oddělené země. Nejprve jen USB, ověřit 3,3 V, nahrání, BOOT/RESET a konzoli 115200. Zadat `listen` a `status`, ověřit mode 0. Po restartu zopakovat. Předchozí režim se pamatuje.
2. Bez jednotky vyzkoušet J3 na laboratorním zdroji s omezením proudu. Kontrolovat náběh, proudové špičky a napětí obou stran, potom s USB v obou pořadích. Bez osazeného U6 potřebuje logika USB. Neodvozovat dovolený proud SERV z nastavení pojistky. Zkontrolovat napětí za D5 vůči mezím D6.
3. S cílovým kabelem displeje ověřit dlouhý přenos po LAN při překreslování, výpadek LAN, párování, restart, OTA a watchdog. Srovnat i s odpojeným displejem. Displej odpojovat při vypnutém napájení.
4. Teprve po ověření skutečného rozhraní, jeho napětí a proudového rozpočtu použít pro první poslech adaptér s **rozpojeným J3.3** nebo přerušenou JP1 po ověření multimetrem. Nikdy nespojovat dva vysílače. `listen` nezajišťuje elektrické odpojení. Bez iniciátoru může být linka tichá. Pro aktivní zkoušku odpojit původní ovladač, ověřit režim a teprve bez napětí zapojit výstup. `probe` už vysílá.

## Rozšíření bez pájení na ESP

J5 od horního čtvercového padu dolů podle potisku G, 3V3, 4*, 5*, 15*, RX0, TX0, G. Pouze logika 3,3 V. Piny s hvězdičkou mohou ovlivnit start. Nepřivádět externí napájení. Pro obnovu přes UART0 použít 3,3V adaptér bez napájecího vodiče, RX a TX křížem. GPIO17 (RX0) nelze současně používat pro servisní příjem a externí tlačítko displeje.

J2 zleva 3V3, GND, MOSI, CLK, CS, DC, RST, BUSY. SPI je sdílené s W5500.

## Servisní propojky

Všechny jsou ve výchozím stavu spojené mědí. Zasahovat jen bez napájení z USB i SERV. Při úpravě přerušit pouze tenký můstek uprostřed, ověřit oddělení a sousední vodiče pod zvětšením a multimetrem. K obnovení lze použít 0 Ω velikosti 0603. Propojky nejsou určeny k běžné obsluze.

| Pozice | Strana | Účel při přerušení |
|---|---|---|
| JP1 TX | horní | Odpojí vysílač U4.14 od J3.3 a TP10. Příjem z J3.2 zůstane funkční. |
| JP2 WDI | spodní | Odpojí vstup WDI od GPIO23 pro servis. Před nasazením obnovit a vyzkoušet reset při ztrátě pulzů. |
| JP3 DI | spodní | Umožní vložit sériový odpor do MOSI displeje. |
| JP4 CK | spodní | Totéž pro CLK displeje. Obě větve W5500 zůstávají spojené. Hodnoty zvolit až podle měření s reálným kabelem. |
| JP5 | horní | Trvale odpojí LED bez změny pull-upu GPIO8. |

D8, GPIO8 na vývodu 22 modulu, svítí při logické nule. Při resetu ponechat vstup s R7 10 kΩ na 3,3 V. Po startu nejprve nastavit výstupní registr na 1, potom povolit výstup. Ověřit studený start, reset i vstup do bootloaderu se stisknutým PAIR. SW2 je také BOOT, za běhu může sloužit k fyzickému potvrzení párování. Firmware a optická cesta skrz víko nejsou součástí této změny.
