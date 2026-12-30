# Veetr Air • HW v1.0-RC1

[KiCad](Veetr-Air/Veetr-Air.kicad_pro) · [Schéma](Veetr-Air/Veetr-Air.pdf) · [Horní strana](review/top.jpg) · [Spodní strana](review/bottom.jpg) · [Servisní karta](review/SERVIS.md) · [Výrobní soubory](order)

[První nahrání přes USB-C](review/SERVIS.md) · [Kontrola zapojení](checks/flash.txt) Obrys 84 × 75 mm, montážní otvory, konektory, anténa a sestava čtyř vrstev zůstávají stejné. Výrobní varianta počítá s D8 a R36, 50 typů a 103 pozic shora. Měnič U6 zůstává k ručnímu osazení, J5 volný. Propojky jsou v mědi bez pasty. Oproti C34 se obrací popisky TX a RX na pohled z centrály. Pořadí vodičů se nemění.

- [Červená LED C2286](https://jlcpcb.com/partdetail/C2286) na GPIO8, aktivní v nule, R36 2k4 využívá C22940 jako R32. V modelu KiCad je katoda pad 1 a v knihovně C2286 pad 2. Kontrola natočení podle polarity dává 270°, katoda směrem k R7. Při zavřeném neprůhledném víku není zaručena viditelnost. Provozní signalizaci musí doplnit firmware.
- JP1 umožní fyzicky odpojit vysílač, JP2 servis watchdogu, JP3 a JP4 doplnění odporů 0603 do větve displeje, JP5 vypnutí LED. Z výroby jsou všechny uzavřené. Podrobný postup je na servisní kartě.
- Na spodní straně jsou popisky J2, J3, J5, adresa air.veetr.org a [QR kód](review/air-qr.png) pro https://air.veetr.org. Bílý potisk na tmavě zelené masce, modul 0,42 mm, včetně okraje 15,54 × 15,54 mm. Samostatné pole 18 × 18 mm zůstává pro individuální štítek. Výrobní data neobsahují párovací údaje.

## Kontroly a omezení

[DRC](Veetr-Air/DRC.txt) a [ERC](Veetr-Air/ERC.txt) uvádějí i ignorované kontroly. [Kontrola sítí](checks/netlist.txt), [GPIO](checks/pinmap.txt), [orientace](checks/rotation.csv), [projekce cest na GND](checks/returns.txt). U USB a LAN vyšla projekce stejně jako u C34. [Doplňková sonda rozestupů](checks/isolation.txt) vypisuje místa pod zvoleným prahem 4 mm, minimum 2,36 mm. Práh slouží k hledání, není to požadavek normy. Sonda neprokazuje bezpečnostní izolaci ani EMC.

[Dotazy pro JLC](assembly-note.txt) zůstávají otevřené, hlavně teplotní profil U1, skladba a impedance, tolerance J3, orientace J2, pastování U9 a podklady k RoHS. Veetr Air nemá novou kalkulaci ani potvrzený náhled JLC. Rendery obsahují zjednodušené modely. Před zapojením do SERV ověřit napájení a rozhraní na prototypu.

Z adresáře `pcb` spusťte s Pythonem a balíčkem `sexpdata` příkazy `python3 review/preflight.py` a `python3 review/pinmap.py`. Pro ERC, DRC a export slouží `sh check.sh` a `sh export.sh` s KiCad 10. Cestu k programu kicad-cli nastavte proměnnou `KICAD_CLI`.
