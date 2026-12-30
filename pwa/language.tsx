import {
  createContext,
  useState,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
const english: Record<string, string> = {
  Ložnice: "Bedroom",
  "Dětský pokoj": "Children’s room",
  "Pokoj pro hosty": "Guest room",
  "Obývací pokoj": "Living room",
  Koupelna: "Bathroom",
  "Technická místnost": "Utility room",
  Zavřít: "Close",
  "Našel jsem jiný QR kód. Použij kód u loga Matter.":
    "Different QR code detected. Use the one next to the Matter logo.",
  "Nepodporovaný formát Matter kódu. Zkus číselný kód.":
    "Unsupported Matter code. Try the numeric code.",
  "Matter QR kód načten. Zkontroluj místnost a potvrď přiřazení.":
    "Matter QR code scanned. Check the room and confirm.",
  "Kód se nepodařilo přečíst. Zkus ostřejší fotku nebo zadej 11 číslic.":
    "Could not read the code. Try a clearer photo or enter 11 digits.",
  "Fotku nelze načíst. Zkus JPEG nebo PNG.":
    "Could not open this photo. Try JPEG or PNG.",
  "Kód zatím nevidím. Zkus víc světla nebo vyber fotku štítku.":
    "Still looking for a code. Try more light or select a photo of the label.",
  "Čtení obrazu selhalo. Vyber fotku nebo zadej kód ručně.":
    "Scan failed. Choose a photo or enter the code.",
  "Kamera není dostupná. Zadej číselný kód.":
    "Camera unavailable. Enter the numeric code.",
  "Zadej 11 číslic nebo naskenuj Matter QR kód.":
    "Enter 11 digits or scan the Matter QR code.",
  "Pokoj ": "Room ",
  "Podrž na centrále PAIR jednu sekundu a uvolni ho. Pro párování máš dvě minuty. Číslo musí být volné pro daný typ.":
    "Hold PAIR for one second and release it. Choose a free number for this device type and pair within two minutes.",
  "Ukázka přiřazení místnosti. Kód zůstane v prohlížeči a žádné zařízení se nespáruje.":
    "Practice assigning a room. Codes stay in this browser. No device will be paired.",
  Zařízení: "Devices",
  Čidlo: "Sensor",
  Tlačítko: "Button",
  "Číslo zařízení": "Device number",
  Místnost: "Room",
  "Kód Matter": "Matter code",
  "11 číslic nebo MT:…": "11 digits or MT:…",
  "Vypnout kameru": "Stop camera",
  "Načíst QR kód": "Scan QR code",
  "Miř doprostřed. Kód by měl zabírat asi polovinu šířky rámečku.":
    "Centre the code so it fills about half the frame width.",
  "Čtu fotku…": "Reading photo…",
  "Načíst QR z fotky": "Read QR from photo",
  "Spárovat přes USB": "Pair via USB",
  "Čekám na PAIR": "Waiting for PAIR",
  "Vyzkoušet přiřazení": "Try assigning",
  Přehled: "Overview",
  "Centrála nepotvrdila párování. Zkontroluj zařízení před dalším pokusem.":
    "Pairing timed out. Check the device before retrying.",
  "Místnost ": "Room ",
  "Spojení se přerušilo. Připoj centrálu znovu.":
    "Connection lost. Reconnect the controller.",
  "Spárováno · ": "Paired · ",
  "Číslo je obsazené.": "This number is taken.",
  "Párování se nezdařilo.": "Pairing failed.",
  "Výběr zařízení byl zrušen.": "Device selection cancelled.",
  "Spojení se nezdařilo. Zkontroluj firmware a oprávnění prohlížeče.":
    "Connection failed. Check firmware and browser permissions.",
  Odpojit: "Disconnect",
  "Připojuji…": "Connecting…",
  Připojit: "Connect",
  "Chata · Ukázková data": "Cabin · Demo data",
  "Bez připojení": "Disconnected",
  "Přidat zařízení": "Add device",
  "Centrála neodpovídá": "Controller is not responding",
  "Čekám na data": "Waiting for data",
  "Připoj centrálu": "Connect the controller",
  "Zkontroluj spojení. Hodnoty se zobrazí po přijetí platné zprávy.":
    "Check the connection. Readings will appear once a valid message arrives.",
  "Připoj se přes Bluetooth nebo USB, případně si prohlédni ukázku.":
    "Connect via Bluetooth or USB, or explore the demo.",
  "Nejvyšší CO₂ právě teď": "Highest CO₂ right now",
  "Napříč místnostmi": "Across rooms",
  "Bez měření": "No readings",
  Větrání: "Ventilation",
  Intenzivní: "Boost",
  Ručně: "Manual",
  Poslech: "Listen only",
  Diagnostika: "Diagnostics",
  Automatika: "Automatic",
  "Stupeň ": "Level ",
  "Bez požadavku": "No demand",
  "Režim větrání": "Ventilation mode",
  Automaticky: "Automatic",
  "Stupeň 1": "Level 1",
  "Stupeň 2": "Level 2",
  "Stupeň 3": "Level 3",
  "Ukončit · ": "Stop · ",
  "Zesílit na 15 min": "Boost for 15 min",
  "Požadavek centrály · hlášení jednotky": "Controller request · unit reports",
  "Místnosti · ": "Rooms · ",
  Místnosti: "Rooms",
  "Zatím bez údajů z místností.": "No room data yet.",
  "Žádná připojená čidla.": "No sensors connected.",
  připojeno: "connected",
  odpojeno: "disconnected",
  "Tlačítko 1 ·": "Button 1 ·",
  "Zkrať název místnosti.": "Shorten the room name.",
  "Neplatný název z centrály.": "Invalid room name from controller.",
  "Chyba paměti názvů v centrále.": "Controller name storage error.",
  "Ukázkový režim · Ovládání mění pouze simulaci.":
    "Demo mode · Controls affect the simulation only.",
  "Pouze místní připojení · ": "Local connection only · ",
  "Připojit centrálu": "Connect controller",
  "Pro Bluetooth podrž PAIR na centrále 3 sekundy. Do 2 minut vyber VeetrAir a zadej do systémového dialogu šestimístný kód z displeje. Pro přidání čidel použij USB.":
    "For Bluetooth, hold PAIR for 3 seconds. Select VeetrAir within 2 minutes and enter the six-digit display code in the system prompt. Use USB to add sensors.",
  "Vyhledat přes Bluetooth": "Find via Bluetooth",
  "Bluetooth není dostupný": "Bluetooth unavailable",
  "Připojit přes USB": "Connect via USB",
  "USB není dostupné": "USB unavailable",
  "Pokud prohlížeč připojení nenabízí, použij Chrome na počítači.":
    "If these options are unavailable, try Chrome on a computer.",
  "Ukázkové přiřazení · ": "Demo assignment · ",
  "Čekám na potvrzení centrály…": "Waiting for controller confirmation…",
  "Odeslání selhalo.": "Sending failed.",
  "Vývoj CO₂": "CO₂ trend",
  "Místnost v grafu": "Room in chart",
  "Maximum napříč pokoji": "Highest across rooms",
  "Období grafu": "Chart period",
  "Čekám na další měření…": "Waiting for the next reading…",
  "Zatím bez měření CO₂.": "No CO₂ readings yet.",
  "CO₂ od ": "CO₂ from ",
  " do ": " to ",
  "Ukázkový průběh": "Sample trend",
  "Pouze během tohoto připojení": "Current session only",
  " · V každém okamžiku nejvyšší hodnota z dostupných čidel.":
    " · Highest available sensor reading at each point in time.",
};
const ctx = createContext({ en: false, t: (v: string) => v, toggle: () => {} });
export const useLang = () => useContext(ctx);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [en, set] = useState(
    () => localStorage.getItem("air.language") === "en",
  );
  useEffect(() => {
    const lang = en ? "en" : "cs";
    document.documentElement.lang = lang;
    document.title = en ? "Veetr Air · Ventilation" : "Veetr Air · Větrání";
    localStorage.setItem("air.language", lang);
  }, [en]);
  function t(v: string) {
    return en && Object.hasOwn(english, v) ? english[v] : v;
  }
  return (
    <ctx.Provider value={{ en, t, toggle: () => set(!en) }}>
      {children}
    </ctx.Provider>
  );
}
