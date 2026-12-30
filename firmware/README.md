# Veetr Air · firmware

Cílový modul ESP32-C6-MINI-1U-H4, 4 MiB. Sestavení 5 s BLE a grafikou e-paperu je určeno pro první oživení. Zatím neběželo na fyzické desce. Pouze pro nový kus bez původního párování. Z verze 1 se spárovanými čidly neaktualizovat přes OTA, starý fabric nemá individuální IPK. Žádné připojení k SERV bez ověření úrovní a odběru. [Stav před výrobou](../pcb/README.md).

## Výsledky

[Oddíly](partitions.csv) · [Kontrola sestavení](tests/artifact.py). Výstupy sestavení vzniknou v adresáři `out`.

| Veličina | Bajty |
|---|---:|
| Flash | 4 194 304 |
| Aplikace včetně hlaviček | 1 445 888 |
| Každý ze dvou OTA oddílů | 1 966 080 |
| Rezerva v každém | 520 192 |
| NVS | 49 152 |
| SPIFFS s 41 kořeny Matter | 131 072 |
| Statická D/IRAM | 177 368 |
| Zbývá po linkování D/IRAM | 274 744 |

Údaj D/IRAM neposkytuje minimum volné haldy za provozu. Ověřit i fragmentaci, zásobníky a kapacitu NVS při škálování počtu zařízení. První varianta překročila slot o 30 816 B. Ve finálním sestavení používáme menší formátování newlib, omezené logování, vypnuté aserce a platformní DNS-SD. Při diagnostice nebo dalších funkcích vždy znovu změřit velikost. Síť Wi-Fi se nespouští. IDF obsahuje podporu Wi-Fi jako závislost. V ELF chybí esp_wifi_init a Matter má chip_enable_wifi=false.

## Veetr Air 5 · E-paper

Volitelný panel 296 × 128 px zapněte příkazem `panel on` a restartem. MAX CO2 zobrazuje maximum v ppm, režim LISTEN, PROBE, AUTO nebo požadavek BOOST, procenta přívodu IN a odtahu OUT a skutečný stupeň FAN 0–3. ROOM ukazuje číslo čidla, CO₂, teplotu ve °C, relativní vlhkost a PM2.5 v µg/m³. Pomlčky označují chybějící údaje. Při párování přes Bluetooth se dočasně zobrazí PIN. Displej může poslední obraz ponechat i bez napájení.

Na skutečném panelu zbývá ověřit orientaci, obnovu po probuzení, změny stránek, odstranění PINu po párování a volnou RAM. Úloha displeje používá zásobník 7 808 B včetně jednobitového obrazu o 4 736 B. Hostitelský test `tests/screen.cpp` používá stejnou vykreslovací funkci jako firmware. Pro obnovu snímků v lokální PWA spusťte na macOS `sh tests/export-screen.sh` ze zdrojového adresáře.

## Veetr Air · Bluetooth

Pro nový modul ESP32-C6 s 4 MB flash. Ověřeno sestavení a simulované rozhraní. Před nasazením ověřit na skutečné desce s odpojeným J3.

- Po startu na 1 s stisknout a uvolnit PAIR pro přidání Matter zařízení přes USB. Držením 3 s se místo toho zapne vysílání VeetrAir na 120 s. Při zapínání napájení má PAIR jinou funkci.
- Vybrat VeetrAir ve Web Bluetooth. Šestimístný kód se po vyžádání zobrazí na aktivním panelu (povolení přes USB příkazem `panel on` a restartem). Alternativně ho při párování zobrazí příkaz `ble-pin` v místní USB konzoli. Párování dokončit do minuty. Ověřit odmítnutí špatného PINu, vymazání displeje a opětovné spojení. Spojení má limit 30 minut. Ověřit souběh s Thread, skenováním Matter a spotřebu RAM.
- S emulátorem SERV ověřit režimy poslech, diagnostika a automatika. Pouze automatika dovoluje časované zesílení v délce 15, 30 a 60 minut s platným CO₂, dostupným Thread a aktivní jednotkou. Nula ruší časovač a vrací řízení automatice včetně prodlevy při poklesu výkonu. Ověřit zákaz příkazů během OTA, zkušebního startu a párování. Přijetí příkazu do časovače není potvrzením otáček ventilátoru.
- Testy `bash tests/run.sh` kontrolují logiku a výstupy sestavení. Webové testy jsou ve [tests/ble.mjs](../tests/ble.mjs) a [ble.test.mjs](../tests/ble.test.mjs). BLE používá číselné pozice místností, názvy a správu zařízení má USB.

## Oživení

Na nový kus patří všech pět obrazů uvedených v `out/flash_args`. Pouze při prvním oživení, s J3 odpojeným, z adresáře out po kontrole součtů zadat v prostředí ESP-IDF 5.5.1 příkaz `esptool.py --chip esp32c6 --port PORT write_flash @flash_args`. PORT nahradit ověřeným USB zařízením. Nikdy takto neaktualizovat spárovanou jednotku. Ověřit následný start a možnost obnovení přes BOOT a RESET. Sériový terminál USB Serial/JTAG, 115200, ukončení řádku CR nebo LF.

1. Připojit Ethernet s DHCP. Na USB vyžádat `status`. Počkat na `thread 1`. C6 založí vlastní síť s náhodným datasetem na kanálu 20 a lokálním SRP a DNS-SD. Nepotřebuje router Thread ani NAS. Nepropojuje Thread s LAN jako border router.
2. Uvést ALPSTUGA do párování. Po startu centrály podržet SW2 půl sekundy a pustit. Do 120 s jednou poslat `pair 1 KOD` s jedenácti číslicemi bez pomlček nebo s obsahem QR začínajícím MT:. Nezapisovat skutečné kódy do repozitáře ani do historie. Opakovat jednotlivě pro zvolená čísla 1 až 8191. Na odstranění musí být čidlo dosažitelné, po SW2 použít `unpair 1`. Při uváznutí SDK během párování restartovat a ověřit seznam uložených zařízení. SW2 při resetu je zaváděcí tlačítko.
3. BLE slouží k párování. Po 1 až 7 s je na řadě další spárované čidlo. Při sedmi pozicích vychází 49 s mezi pokusy na pokoj. Čteme endpoint 1, atribut 0 čtyř clusterů CO₂, teplota, vlhkost, PM2.5. Jedná se o periodické čtení. Adresu a HEAP hlásí USB. GET /status vrací detaily pokojů, heap, min_heap, režim a OTA. GET /v1/state nabízí souhrn pro Veetr Air s expirací 120 s, observed_at bez synchronizace času zůstává null. Přímou integraci v HA tento build neinstaluje.
4. Výchozí `listen` neposílá rámce. UART má elektricky aktivní TX v klidu. Nespojovat paralelně s vysílačem ComfoSense. Teprve na ověřeném rozhraní `probe` čte stav 0x00CD po 10 s a potvrzuje platnou odpověď 0x00CE. Při správném stavu i CO₂ povolí `auto CA180` zápisy 0x0099. Režim se ukládá. Návrat přes `listen`. [Protokol pro kontrolu na stole](https://www.see-solutions.de/sonstiges/Protokollbeschreibung_ComfoAir.pdf).
5. Používá se nejvyšší platné CO₂ ze všech registrovaných čidel, po 180 s bez obnovy vzorek expiruje. Výchozí prahy 900 a 1 200 ppm, pokles pod 750 a 1 000 ppm, zvýšení po 2 min a pokles po 10 min. Přenos pouze stupňů 1–3 jako hodnot 2–4, v běžné automatice maximálně jednou za minutu, po ověření stavu. Při neúplných datech se nesnižuje výkon. Při úplné ztrátě měření, Threadu nebo spojení žádný nový požadavek. Stávající výkon může zůstat nastavený. Automatický návrat na původní ovladač není k dispozici. Bez povelu vypnutí. Alarmy, odmrazování, bypass a priority dalších vstupů zatím nevyhodnocujeme.
6. Samotný displej je volitelný. Příkaz `panel on` nebo `panel off` a restart. Předpokládáme [Waveshare 2.9 V2 monochromatický](https://github.com/waveshareteam/e-Paper/blob/master/RaspberryPi_JetsonNano/c/lib/e-Paper/EPD_2in9_V2.c). Vlevo maximum ppm, vpravo poslední přečtený stupeň, pomlčka pro chybějící údaje. Kontrola změny každou minutu. Po výpadku napájení může e-paper držet starý údaj.

## Tlačítka a počet místností

Po stejném fyzickém povolení SW2 použít přes USB `pair-button 1 KOD` nebo `unpair-button 1`. Číslo tlačítka a místnosti mohou být stejná. V režimu listen zkontrolovat přes `status` příznak live a pozorovat výpis skutečných událostí. Při výpadku odběru po oznámeném ukončení následuje nový pokus po 30 s. Primární hlášení při navázání se ignoruje, aby dřívější stisk nespustil větrání. Během odpojení může být stisk ztracen.

Testovaný softwarový profil předpokládá Matter Generic Switch 0x003B, endpoint 1 MultiPressComplete s počtem 1 nebo 2 pro 15 nebo 30 minut, LongPress pro 60 minut. Endpoint 2 ruší ruční požadavek. Každý nový stisk nastaví společný časovač od začátku. Na skutečné BILRESA Dual potvrdit endpointy, sekvenci událostí, probuzení, dosah a opětovné přihlášení po restartu. Vyzkoušet nejprve bez připojené jednotky. Časovač se při restartu zahodí. Boost je možný jen v automatice při platném spojení, měření a povoleném stupni. Při změně se může vyslat povel dříve než za minutu, nejdříve 2 s po posledním zápisu. Konec časovače vrací řízení automatice. Vyšší stupeň může zůstat při vysokém CO₂, neúplných datech, výpadku spojení nebo do splnění hystereze.

Čidla zabírají RAM podle skutečného počtu. Starý záznam rooms z verze 2 se čte, dokud nevznikne nový záznam devices. Po změně párování nevracet starší firmware. GET /status nově posílá pouze registrované pokoje, podle pole room, dále buttons a boost_s. Interval se zkracuje tak, aby jeden nominální oběh trval kolem 90 s nebo méně. Při nejvýše jednom dotazu za sekundu je ochranný strop 90 čidel. Z osmi současně aktivních zařízení CHIP vyhrazujeme dvě místa pro čtení a párování, takže lze registrovat až šest tlačítek. Není to ověřená kapacita sítě. OpenThread má deset přímých dětských zařízení na router, dále rozhoduje topologie, RAM a NVS. Před rozšířením ověřit čerstvost všech dat při současném ovládání a OTA.

Krátký stisk SW2 po startu nebo USB `panel next` prochází pokoje a souhrn. Dlouhý stisk SW2 od 0,5 s otevírá párovací okno. ROOM označuje číslo čidla, MAX CO2 souhrn. Po minutě se obnoví souhrn. Pro externí bezpotenciálové tlačítko mezi J5.6 a J5.8 zadat `panel on` a `key on`, potom restartovat. `key off` a restart uvolní GPIO17. Externí tlačítko nepovoluje párování.

Verze 3 vynechává formátování diagnostiky DataModelLogger pro read a subscribe v připnutém SDK. Ověření stavu, aplikační callbacky a atestace zůstávají. Pro úpravu SDK používat c29/sdk.py před sestavením. Testy na hostiteli nezahrnují fyzické párování.

## OTA a důvěra

Lokální HTTP na oddělené důvěryhodné síti. Čtení telemetrie je bez přihlášení a přenos není šifrovaný. Nepublikovat do internetu. Zálohovat neveřejný local.key odděleně. Není součástí výstupu ani Gitu. Klíč musí odpovídat main/ota.pem zabudovanému v dosavadní i nové verzi. V novém klonu generovat vlastní pár jen před prvním sestavením pro nové desky. Použít ECDSA P-256. Pro další sestavení použít nové PROJECT_VER.

`python3 ota.py IP_ADRESA out/veetr_c28.bin` podepisuje výzvu, velikost a hash. Zapisuje pouze aplikaci. Úložiště PAA ani bootloader se tím neaktualizují. Po restartu je třeba do 240 s mít IP, Thread, běžící Matter, platný vzorek z každé registrované místnosti a při aktivním režimu odpověď z jednotky. Po 60 s s vyhovujícím stavem proběhne potvrzení. Jinak se žádá [návrat na předchozí obraz](https://docs.espressif.com/projects/esp-idf/en/v5.5.1/esp32c6/api-reference/system/ota.html). Kontrolovat verzi a trial=0. Ověřit fyzickým přerušením zápisu a prvního startu. Nejde o Secure Boot ani ochranu proti downgrade.

PAA IKEA G1 z [registru CSA](https://on.dcl.csa-iot.org/dcl/pki/root-certificates), VID 117C, identifikátor končící B75D9A. K produkčním 40 kořenům SDK je přidaný samostatně. Bez vypnutí ověření DAC. Sestavení 3 používá jeden náhodně vygenerovaný IPK na centrálu v NVS. Skript c29/sdk.py upravuje obě místa v připnutém SDK a vypíná inicializaci testovacích skupin. Vývojový issuer a další ukázkové poskytovatele dat SDK stále používáme. Změny SDK provádět jen ve vyhrazeném kontejneru. Pro další sestavení změnit version.txt. Před distribucí nahradit konzistentně vlastními výrobními údaji, ověřit perzistenci fabricu a chránit NVS. Atestace IKEA na tomto controlleru dosud neproběhla.

## Sestavení na ARM64

Z kořene repozitáře v novém čistém kontejneru. setup.sh instaluje SDK pouze uvnitř kontejneru. Sdílená logika je součástí adresáře core.

```sh
docker run --rm --platform linux/arm64 \
  -v "$PWD/firmware:/project" \
  -w /project espressif/idf:v5.5.1 \
  bash -c 'bash setup.sh && bash build.sh'
```

Ověřený build proběhl postupně v pracovním kontejneru se stejnými revizemi. Čistou instalaci pomocí nového setup.sh jsme neopakovali. Pro kontrolu bez desky spusťte z kořene repozitáře `sh firmware/tests/run.sh --host`. Po sestavení lze stejným příkazem bez `--host` ověřit i binární soubory.
