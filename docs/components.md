# Veetr Air · v1.0-RC1 · Component evidence / Doklady součástek

**Engineering prototype.** This register covers 103 assembly positions across 50 order codes plus the separately fitted U6. Source snapshot from the v1.0-RC1 manufacturing BOM and U6 schematic value. The external antenna, screen, enclosure, wiring and unpopulated J5 are outside this count.

**Vývojový prototyp.** Přehled vychází z výrobního kusovníku v1.0-RC1 a hodnoty U6 ze schématu. Zahrnuje 103 pozic pro strojní osazení a samostatný měnič U6. Do součtu nepatří externí anténa, displej, kryt, kabeláž a neosazený J5.

## Evidence / Podklady

- **U1** · [Espressif EU type examination SN24C0053, rev. A](https://documentation.espressif.com/ESP32-C6-MINI-1U%20CE%20Certification.pdf) covers ESP32-C6-MINI-1U HW V1.2. Check the actual H4 module revision, software, antenna, RF settings and installation against the certificate and [module datasheet](https://documentation.espressif.com/esp32-c6-mini-1_mini-1u_datasheet_en.pdf). Pro H4 ověřit konkrétní revizi, software, anténu a RF konfiguraci v krytu.
- **U3** · [Texas Instruments ISO7721DR](https://www.ti.com/product/ISO7721/part-details/ISO7721DR) lists RoHS and describes the UL 1577 and VDE programmes. Verify the D package and application limits. Izolaci celé desky je potřeba ověřit samostatně.
- **U6** · [RECOM RS3E datasheet](https://g.recomcdn.com/media/Datasheet/pdf/.fgOwPLnX/.ta93ececc9aa80a1b412c/Datasheet-447/RS3E.pdf) reports IEC/EN and UL/CSA 62368-1 certification for the series. Obtain the applicable certificates and check the exact H3 variant and current material exemptions. Ověřit rozsah dokladů pro H3 včetně výjimek a jejich platnosti.

**RoHS** means the manufacturer states compliance. Exemptions may apply. **Open** means current evidence for the exact part remains to be verified. **Catalogue** links identify ordering records only.

**RoHS** označuje údaj výrobce, který může zahrnovat výjimky. **Open** znamená, že aktuální doklad pro daný díl ještě musíme ověřit. Katalogové odkazy slouží pouze k identifikaci.

| PCB | Part / Součástka | Catalogue / Katalog | Evidence / Doklad |
|---|---|---|---|
| U1 | ESP32-C6-MINI-1U-H4 | [C20627095](https://jlcpcb.com/partdetail/C20627095) | EU type examination* |
| U10 | W5500 | [C32843](https://jlcpcb.com/partdetail/C32843) | Open · [WIZnet](https://docs.wiznet.io/Product/Chip/Ethernet/W5500) |
| U2 | TLV62569DBVR | [C141836](https://jlcpcb.com/partdetail/C141836) | [TI RoHS](https://www.ti.com/product/TLV62569/part-details/TLV62569DBVR) |
| U3 | ISO7721DR | [C366164](https://jlcpcb.com/partdetail/C366164) | [TI RoHS](https://www.ti.com/product/ISO7721/part-details/ISO7721DR) |
| U4 | MAX3232EIDR | [C193666](https://jlcpcb.com/partdetail/C193666) | [TI RoHS](https://www.ti.com/product/MAX3232E/part-details/MAX3232EIDR) |
| U5 | TPS3823-33DBVR | [C7719](https://jlcpcb.com/partdetail/C7719) | [TI RoHS](https://www.ti.com/product/TPS3823/part-details/TPS3823-33DBVR) |
| U7 | TPS2116DRLR | [C3235557](https://jlcpcb.com/partdetail/C3235557) | [TI RoHS](https://www.ti.com/product/TPS2116/part-details/TPS2116DRLR) |
| U8 | TPS25961DRVR | [C5571272](https://jlcpcb.com/partdetail/C5571272) | Open · [TI report](https://www.ti.com/quality-reliability-packaging-download/en-us/report?opn=TPS25961DRVR) |
| U9 | HT7533-1 | [C14289](https://jlcpcb.com/partdetail/C14289) | Open |
| C1, C4, C11, C23 | CL21A106KAYNNNE | [C15850](https://jlcpcb.com/partdetail/C15850) | Open |
| C19, C21, C10, C18 | CL21A475KBQNNNE | [C98192](https://jlcpcb.com/partdetail/C98192) | Open |
| C22, C31, C32, C33, C34, C35, C36, C3, C8, C9, C12, C13, C14, C15, C16, C17, C27 | CC0603KRX7R9BB104 | [C14663](https://jlcpcb.com/partdetail/C14663) | Open |
| C37 | GRM188R61A475KE15D | [C71633](https://jlcpcb.com/partdetail/C71633) | Open |
| C38, C43 | 0603B103K500NT | [C57112](https://jlcpcb.com/partdetail/C57112) | Open |
| C39, C40 | CL10C180JB8NNNC | [C1647](https://jlcpcb.com/partdetail/C1647) | Open |
| C41, C42 | 0603B682K500NT | [C1631](https://jlcpcb.com/partdetail/C1631) | Open |
| C44 | CL10B223KB8NNNC | [C21122](https://jlcpcb.com/partdetail/C21122) | Open |
| C45 | CC1206JKX7RDBB102 | [C541498](https://jlcpcb.com/partdetail/C541498) | Open |
| C5, C20, C26, C30 | CL21B105KBFNNNE | [C28323](https://jlcpcb.com/partdetail/C28323) | Open |
| C6, C7 | CL21A226MAQNNNE | [C45783](https://jlcpcb.com/partdetail/C45783) | Open |
| D1 | USBLC6-2SC6 | [C2827654](https://jlcpcb.com/partdetail/C2827654) | [ST RoHS](https://www.st.com/en/protections-and-emi-filters/usblc6-2.html) |
| D2 | SMF5.0A | [C151296](https://jlcpcb.com/partdetail/C151296) | Open |
| D3, D5, D7 | B5819W SL | [C8598](https://jlcpcb.com/partdetail/C8598) | Open |
| D6 | SMAJ12A | [C113957](https://jlcpcb.com/partdetail/C113957) | Open |
| D8 | KT-0603R | [C2286](https://jlcpcb.com/partdetail/C2286) | Open |
| F1 | 1206L075THYR | [C99563](https://jlcpcb.com/partdetail/C99563) | Open · [Littelfuse CoC](https://www.littelfuse.com/assetdocs/coc-rohs10-1206l075thyr?assetguid=93656946-eddd-429d-a11b-338d29ed6a15) |
| F2 | 0468.500NRHF | [C206993](https://jlcpcb.com/partdetail/C206993) | Open |
| FB1 | BLM15EX331SN1D | [C596498](https://jlcpcb.com/partdetail/C596498) | Open |
| FB3 | BLM31PG601SN1L | [C16902](https://jlcpcb.com/partdetail/C16902) | Open |
| J1 | USB4105-GF-A | [C3020560](https://jlcpcb.com/partdetail/C3020560) | Open |
| J2 | B8B-PH-K-S(LF)(SN) | [C157974](https://jlcpcb.com/partdetail/C157974) | Open |
| J3 | KF141R-2.54-4P | [C475126](https://jlcpcb.com/partdetail/C475126) | Open |
| J4 | HR911105A | [C12074](https://jlcpcb.com/partdetail/C12074) | Open |
| L1 | SPM5030T-2R2M-HZ | [C531456](https://jlcpcb.com/partdetail/C531456) | Open |
| R1, R2, R31 | 0805W8F5101T5E | [C27834](https://jlcpcb.com/partdetail/C27834) | Open |
| R15, R29 | 0603WAF3303T5E | [C23137](https://jlcpcb.com/partdetail/C23137) | Open |
| R16 | 0603WAF6802T5E | [C23231](https://jlcpcb.com/partdetail/C23231) | Open |
| R18 | 0603WAF1003T5E | [C25803](https://jlcpcb.com/partdetail/C25803) | Open |
| R20, R35, R5, R6, R7, R8, R9, R11, R12, R14, R17, R19 | 0805W8F1002T5E | [C17414](https://jlcpcb.com/partdetail/C17414) | Open |
| R21 | 0603WAF1004T5E | [C22935](https://jlcpcb.com/partdetail/C22935) | Open |
| R22, R23, R24, R25 | 0603WAF499JT5E | [C23185](https://jlcpcb.com/partdetail/C23185) | Open |
| R26 | 0603WAF100JT5E | [C22859](https://jlcpcb.com/partdetail/C22859) | Open |
| R27, R28 | 0805W8F3300T5E | [C17630](https://jlcpcb.com/partdetail/C17630) | Open |
| R3, R4 | 0805W8F220JT5E | [C17561](https://jlcpcb.com/partdetail/C17561) | Open |
| R30 | 0603WAF8201T5E | [C25981](https://jlcpcb.com/partdetail/C25981) | Open |
| R32, R36 | 0603WAF2401T5E | [C22940](https://jlcpcb.com/partdetail/C22940) | Open |
| R33, R13 | 0805W8F3302T5E | [C17633](https://jlcpcb.com/partdetail/C17633) | Open |
| R34 | 0603WAF1202T5E | [C22790](https://jlcpcb.com/partdetail/C22790) | Open |
| SW1, SW2 | TS-1187A-C-E-B | [C318887](https://jlcpcb.com/partdetail/C318887) | Open |
| Y1 | X322525MOB4SI | [C9006](https://jlcpcb.com/partdetail/C9006) | Open |
| U6 | RS3E-1205S/H3 | [RECOM](https://recom-power.com/en/products/dc-dc-converters/dc-dc-sip/rec-p-RS3E-1205S%21sH3.html) | Series 62368-1* |

\* See scope above / Rozsah viz výše.

## Before release / Před uvedením na trh

Match the purchased parts and any substitutions to the register. Retain dated material declarations, exemption details, PCB and solder documentation. Check the assembled configuration for radio, EMC and electrical safety. This project has no published EU declaration of conformity for the complete controller.

Doplnit doklady pro nakoupené varianty, náhrady, plošný spoj a pájku. Zkontrolovat platnost výjimek. Ověřit rádiové parametry, EMC a elektrickou bezpečnost celé sestavy. Pro hotovou centrálu zatím nemáme zveřejněné EU prohlášení o shodě.
