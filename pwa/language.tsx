import {
  createContext,
  useState,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
const messages: Record<string, [string, string, string, string]> = {
  Ložnice: ["Bedroom", "Schlafzimmer", "Slaapkamer", "Chambre"],
  "Dětský pokoj": [
    "Children’s room",
    "Kinderzimmer",
    "Kinderkamer",
    "Chambre des enfants",
  ],
  "Pokoj pro hosty": [
    "Guest room",
    "Gästezimmer",
    "Logeerkamer",
    "Chambre d’amis",
  ],
  "Obývací pokoj": ["Living room", "Wohnzimmer", "Woonkamer", "Salon"],
  Koupelna: ["Bathroom", "Bad", "Badkamer", "Salle de bains"],
  "Technická místnost": [
    "Utility room",
    "Hauswirtschaftsraum",
    "Technische ruimte",
    "Local technique",
  ],
  Zavřít: ["Close", "Schließen", "Sluiten", "Fermer"],
  "Našel jsem jiný QR kód. Použij kód u loga Matter.": [
    "Different QR code detected. Use the one next to the Matter logo.",
    "Anderer QR-Code erkannt. Verwenden Sie den Code neben dem Matter-Logo.",
    "Andere QR-code gevonden. Gebruik de code naast het Matter-logo.",
    "Autre QR code détecté. Utilisez celui près du logo Matter.",
  ],
  "Nepodporovaný formát Matter kódu. Zkus číselný kód.": [
    "Unsupported Matter code. Try the numeric code.",
    "Dieses Matter-Format wird nicht unterstützt. Geben Sie den Zahlencode ein.",
    "Onbekend Matter-formaat. Voer de cijfercode in.",
    "Format Matter non pris en charge. Saisissez le code numérique.",
  ],
  "Matter QR kód načten. Zkontroluj místnost a potvrď přiřazení.": [
    "Matter QR code scanned. Check the room and confirm.",
    "Matter-Code gelesen. Prüfen Sie den Raum und bestätigen Sie die Zuordnung.",
    "Matter-code gelezen. Controleer de kamer en bevestig.",
    "Code Matter lu. Vérifiez la pièce et confirmez.",
  ],
  "Kód se nepodařilo přečíst. Zkus ostřejší fotku nebo zadej 11 číslic.": [
    "Could not read the code. Try a clearer photo or enter 11 digits.",
    "Code nicht lesbar. Verwenden Sie ein schärferes Foto oder geben Sie die 11 Ziffern ein.",
    "Code onleesbaar. Kies een scherpere foto of voer de 11 cijfers in.",
    "Code illisible. Choisissez une photo plus nette ou saisissez les 11 chiffres.",
  ],
  "Fotku nelze načíst. Zkus JPEG nebo PNG.": [
    "Could not open this photo. Try JPEG or PNG.",
    "Foto lässt sich nicht öffnen. Verwenden Sie JPEG oder PNG.",
    "Foto niet leesbaar. Probeer JPEG of PNG.",
    "Photo illisible. Essayez un fichier JPEG ou PNG.",
  ],
  "Kód zatím nevidím. Zkus víc světla nebo vyber fotku štítku.": [
    "Still looking for a code. Try more light or select a photo of the label.",
    "Noch kein Code erkannt. Versuchen Sie es mit mehr Licht oder einem Foto des Etiketts.",
    "Nog geen code gevonden. Zorg voor meer licht of kies een foto van het etiket.",
    "Aucun code détecté. Améliorez l’éclairage ou choisissez une photo de l’étiquette.",
  ],
  "Čtení obrazu selhalo. Vyber fotku nebo zadej kód ručně.": [
    "Scan failed. Choose a photo or enter the code.",
    "Scan fehlgeschlagen. Wählen Sie ein Foto oder geben Sie den Code ein.",
    "Scan mislukt. Kies een foto of voer de code in.",
    "Échec de la lecture. Choisissez une photo ou saisissez le code.",
  ],
  "Kamera není dostupná. Zadej číselný kód.": [
    "Camera unavailable. Enter the numeric code.",
    "Kamera nicht verfügbar. Geben Sie den Zahlencode ein.",
    "Camera niet beschikbaar. Voer de cijfercode in.",
    "Caméra indisponible. Saisissez le code numérique.",
  ],
  "Zadej 11 číslic nebo naskenuj Matter QR kód.": [
    "Enter 11 digits or scan the Matter QR code.",
    "Geben Sie 11 Ziffern ein oder scannen Sie den Matter-QR-Code.",
    "Voer 11 cijfers in of scan de Matter-QR-code.",
    "Saisissez 11 chiffres ou scannez le QR code Matter.",
  ],
  "Pokoj ": ["Room ", "Raum ", "Kamer ", "Pièce "],
  "Podrž na centrále PAIR jednu sekundu a uvolni ho. Pro párování máš dvě minuty. Číslo musí být volné pro daný typ.":
    [
      "Hold PAIR for one second and release it. Choose a free number for this device type and pair within two minutes.",
      "Halten Sie PAIR eine Sekunde gedrückt und lassen Sie die Taste los. Wählen Sie eine freie Nummer für diesen Gerätetyp und koppeln Sie ihn innerhalb von zwei Minuten.",
      "Houd PAIR één seconde ingedrukt en laat los. Kies een vrij nummer voor dit type en koppel binnen twee minuten.",
      "Maintenez PAIR une seconde puis relâchez. Choisissez un numéro libre pour ce type d’appareil et associez-le dans les deux minutes.",
    ],
  "Ukázka přiřazení místnosti. Kód zůstane v prohlížeči a žádné zařízení se nespáruje.":
    [
      "Practice assigning a room. Codes stay in this browser. No device will be paired.",
      "Probieren Sie die Raumzuordnung aus. Der Code bleibt im Browser. Es wird kein Gerät gekoppelt.",
      "Probeer een kamer toe te wijzen. De code blijft in de browser. Er wordt niets gekoppeld.",
      "Essayez d’attribuer une pièce. Le code reste dans le navigateur. Aucun appareil ne sera associé.",
    ],
  Zařízení: ["Devices", "Geräte", "Apparaten", "Appareils"],
  Čidlo: ["Sensor", "Sensor", "Sensor", "Capteur"],
  Tlačítko: ["Button", "Taster", "Knop", "Bouton"],
  "Číslo zařízení": [
    "Device number",
    "Gerätenummer",
    "Apparaatnummer",
    "Numéro de l’appareil",
  ],
  Místnost: ["Room", "Raum", "Kamer", "Pièce"],
  "Kód Matter": ["Matter code", "Matter-Code", "Matter-code", "Code Matter"],
  "11 číslic nebo MT:…": [
    "11 digits or MT:…",
    "11 Ziffern oder MT:…",
    "11 cijfers of MT:…",
    "11 chiffres ou MT:…",
  ],
  "Vypnout kameru": [
    "Stop camera",
    "Kamera ausschalten",
    "Camera uit",
    "Arrêter la caméra",
  ],
  "Načíst QR kód": [
    "Scan QR code",
    "QR-Code scannen",
    "QR-code scannen",
    "Scanner le QR code",
  ],
  "Miř doprostřed. Kód by měl zabírat asi polovinu šířky rámečku.": [
    "Centre the code so it fills about half the frame width.",
    "Richten Sie die Kamera mittig aus. Der Code sollte etwa die Hälfte der Rahmenbreite einnehmen.",
    "Plaats de code in het midden op ongeveer de helft van de kaderbreedte.",
    "Centrez le code de façon à occuper environ la moitié de la largeur du cadre.",
  ],
  "Čtu fotku…": [
    "Reading photo…",
    "Foto wird gelesen…",
    "Foto lezen…",
    "Lecture de la photo…",
  ],
  "Načíst QR z fotky": [
    "Read QR from photo",
    "QR-Code aus Foto lesen",
    "QR-code uit foto lezen",
    "Lire le QR code sur une photo",
  ],
  "Spárovat přes USB": [
    "Pair via USB",
    "Über USB koppeln",
    "Koppelen via USB",
    "Associer par USB",
  ],
  "Čekám na PAIR": [
    "Waiting for PAIR",
    "Warten auf PAIR",
    "Wachten op PAIR",
    "En attente de PAIR",
  ],
  "Vyzkoušet přiřazení": [
    "Try assigning",
    "Zuordnung testen",
    "Toewijzing testen",
    "Tester l’attribution",
  ],
  Přehled: ["Overview", "Übersicht", "Overzicht", "Aperçu"],
  "Centrála nepotvrdila párování. Zkontroluj zařízení před dalším pokusem.": [
    "Pairing timed out. Check the device before retrying.",
    "Zeitüberschreitung beim Koppeln. Prüfen Sie das Gerät vor dem nächsten Versuch.",
    "Tijd verstreken. Controleer het apparaat en probeer opnieuw.",
    "Délai dépassé. Vérifiez l’appareil avant de réessayer.",
  ],
  "Místnost ": ["Room ", "Raum ", "Kamer ", "Pièce "],
  "Spojení se přerušilo. Připoj centrálu znovu.": [
    "Connection lost. Reconnect the controller.",
    "Verbindung unterbrochen. Verbinden Sie die Zentrale erneut.",
    "Verbinding verbroken. Verbind de centrale opnieuw.",
    "Connexion perdue. Reconnectez le boîtier.",
  ],
  "Spárováno · ": ["Paired · ", "Gekoppelt · ", "Gekoppeld · ", "Associé · "],
  "Číslo je obsazené.": [
    "This number is taken.",
    "Diese Nummer ist schon vergeben.",
    "Nummer al in gebruik.",
    "Numéro déjà utilisé.",
  ],
  "Párování se nezdařilo.": [
    "Pairing failed.",
    "Kopplung fehlgeschlagen.",
    "Koppelen mislukt.",
    "Échec de l’association.",
  ],
  "Výběr zařízení byl zrušen.": [
    "Device selection cancelled.",
    "Geräteauswahl abgebrochen.",
    "Apparaatkeuze geannuleerd.",
    "Sélection annulée.",
  ],
  "Spojení se nezdařilo. Zkontroluj firmware a oprávnění prohlížeče.": [
    "Connection failed. Check firmware and browser permissions.",
    "Verbindung fehlgeschlagen. Prüfen Sie Firmware und Browserberechtigungen.",
    "Verbinding mislukt. Controleer firmware en browserrechten.",
    "Échec de la connexion. Vérifiez le micrologiciel et les autorisations du navigateur.",
  ],
  Odpojit: ["Disconnect", "Trennen", "Verbreken", "Déconnecter"],
  "Připojuji…": ["Connecting…", "Verbinden…", "Verbinden…", "Connexion…"],
  Připojit: ["Connect", "Verbinden", "Verbinden", "Connecter"],
  "Ukázková data": [
    "Demo data",
    "Demodaten",
    "Demogegevens",
    "Données de démo",
  ],
  "Bez připojení": ["Disconnected", "Getrennt", "Niet verbonden", "Déconnecté"],
  "Přidat zařízení": [
    "Add device",
    "Gerät hinzufügen",
    "Apparaat toevoegen",
    "Ajouter un appareil",
  ],
  "Centrála neodpovídá": [
    "Controller is not responding",
    "Die Zentrale antwortet nicht",
    "Centrale reageert niet",
    "Le boîtier ne répond pas",
  ],
  "Čekám na data": [
    "Waiting for data",
    "Warten auf Daten",
    "Wachten op gegevens",
    "En attente de données",
  ],
  "Připoj centrálu": [
    "Connect the controller",
    "Zentrale verbinden",
    "Centrale verbinden",
    "Connecter le boîtier",
  ],
  "Zkontroluj spojení. Hodnoty se zobrazí po přijetí platné zprávy.": [
    "Check the connection. Readings will appear once a valid message arrives.",
    "Prüfen Sie die Verbindung. Sobald gültige Daten eintreffen, erscheinen hier die Messwerte.",
    "Controleer de verbinding. De meetwaarden verschijnen na ontvangst van geldige gegevens.",
    "Vérifiez la connexion. Les mesures apparaîtront dès réception de données valides.",
  ],
  "Připoj se přes Bluetooth nebo USB, případně si prohlédni ukázku.": [
    "Connect via Bluetooth or USB, or explore the demo.",
    "Verbinden Sie die Zentrale über Bluetooth oder USB oder öffnen Sie die Demo.",
    "Maak verbinding via Bluetooth of USB of bekijk de demo.",
    "Connectez-vous par Bluetooth ou USB ou explorez la démo.",
  ],
  "Nejvyšší CO₂ právě teď": [
    "Highest CO₂ right now",
    "Aktuell höchster CO₂-Wert",
    "Hoogste CO₂-waarde nu",
    "Pic de CO₂ actuel",
  ],
  "Napříč místnostmi": [
    "Across rooms",
    "Alle Räume",
    "Alle kamers",
    "Toutes les pièces",
  ],
  "Bez měření": [
    "No readings",
    "Keine Messwerte",
    "Geen meetwaarden",
    "Aucune mesure",
  ],
  Větrání: ["Ventilation", "Lüftung", "Ventilatie", "Ventilation"],
  Intenzivní: ["Boost", "Intensiv", "Boost", "Intensive"],
  Ručně: ["Manual", "Manuell", "Handmatig", "Manuel"],
  Poslech: ["Listen only", "Nur mithören", "Alleen luisteren", "Écoute seule"],
  Diagnostika: ["Diagnostics", "Diagnose", "Diagnose", "Diagnostic"],
  Automatika: ["Automatic", "Automatik", "Automatisch", "Automatique"],
  "Stupeň ": ["Level ", "Stufe ", "Stand ", "Vitesse "],
  "Bez požadavku": ["No demand", "Kein Bedarf", "Geen vraag", "Aucune demande"],
  "Režim větrání": [
    "Ventilation mode",
    "Lüftungsmodus",
    "Ventilatiemodus",
    "Mode de ventilation",
  ],
  Automaticky: ["Automatic", "Automatik", "Automatisch", "Automatique"],
  "Stupeň 1": ["Level 1", "Stufe 1", "Stand 1", "Vitesse 1"],
  "Stupeň 2": ["Level 2", "Stufe 2", "Stand 2", "Vitesse 2"],
  "Stupeň 3": ["Level 3", "Stufe 3", "Stand 3", "Vitesse 3"],
  "Ukončit · ": ["Stop · ", "Beenden · ", "Stoppen · ", "Arrêter · "],
  "Zesílit na 15 min": [
    "Boost for 15 min",
    "15 Min. intensiv lüften",
    "15 min extra ventileren",
    "Intensifier 15 min",
  ],
  "Požadavek centrály · hlášení jednotky": [
    "Controller request · unit reports",
    "Anforderung der Zentrale · Rückmeldung des Geräts",
    "Vraag centrale · melding ventilatie-unit",
    "Consigne du boîtier · état de la VMC",
  ],
  "Místnosti · ": ["Rooms · ", "Räume · ", "Kamers · ", "Pièces · "],
  Místnosti: ["Rooms", "Räume", "Kamers", "Pièces"],
  "Zatím bez údajů z místností.": [
    "No room data yet.",
    "Noch keine Raumdaten.",
    "Nog geen kamergegevens.",
    "Aucune donnée par pièce.",
  ],
  "Žádná připojená čidla.": [
    "No sensors connected.",
    "Keine Sensoren verbunden.",
    "Geen sensoren verbonden.",
    "Aucun capteur connecté.",
  ],
  připojeno: ["connected", "verbunden", "verbonden", "connecté"],
  odpojeno: ["disconnected", "getrennt", "niet verbonden", "déconnecté"],
  "Tlačítko 1 ·": ["Button 1 ·", "Taster 1 ·", "Knop 1 ·", "Bouton 1 ·"],
  "Zkrať název místnosti.": [
    "Shorten the room name.",
    "Kürzen Sie den Raumnamen.",
    "Kort de kamernaam in.",
    "Raccourcissez le nom de la pièce.",
  ],
  "Neplatný název z centrály.": [
    "Invalid room name from controller.",
    "Ungültiger Raumname von der Zentrale.",
    "Ongeldige naam van de centrale.",
    "Nom transmis par le boîtier non valide.",
  ],
  "Chyba paměti názvů v centrále.": [
    "Controller name storage error.",
    "Fehler beim Speichern der Namen in der Zentrale.",
    "Fout bij het opslaan van namen in de centrale.",
    "Erreur de stockage des noms dans le boîtier.",
  ],
  "Ukázkový režim · Ovládání mění pouze simulaci.": [
    "Demo mode · Controls affect the simulation only.",
    "Demo · Die Bedienung wirkt sich nur auf die Simulation aus.",
    "Demo · De bediening beïnvloedt alleen de simulatie.",
    "Démo · Les commandes agissent uniquement sur la simulation.",
  ],
  "Pouze místní připojení · ": [
    "Local connection only · ",
    "Nur lokale Verbindung · ",
    "Alleen lokale verbinding · ",
    "Connexion locale uniquement · ",
  ],
  "Připojit centrálu": [
    "Connect controller",
    "Zentrale verbinden",
    "Centrale verbinden",
    "Connecter le boîtier",
  ],
  "Při prvním párování, po 30 dnech nebo po výpadku napájení podržte PAIR na 3 sekundy. Do 2 minut vyberte VeetrAir. Až systém požádá o PIN, opište ho z displeje. Bez displeje ho zobrazíte na počítači připojeném přes USB v části Zařízení → Zobrazit párovací PIN.":
    [
      "On first use, after 30 days or after a power outage, hold PAIR for 3 seconds. Select VeetrAir within 2 minutes. When prompted for the PIN, read it on the display. Without a display, connect a computer via USB and choose Devices → Show pairing PIN.",
      "Halten Sie bei der ersten Kopplung, nach 30 Tagen oder nach einem Stromausfall PAIR 3 Sekunden gedrückt. Wählen Sie innerhalb von 2 Minuten VeetrAir. Lesen Sie die PIN auf dem Display ab. Ohne Display finden Sie sie am über USB verbundenen Computer unter Geräte → Kopplungs-PIN anzeigen.",
      "Houd bij de eerste koppeling, na 30 dagen of na een stroomstoring PAIR 3 seconden ingedrukt. Kies binnen 2 minuten VeetrAir. Lees de pincode van het scherm. Zonder scherm vindt u de code op een computer via USB onder Apparaten → Pincode tonen.",
      "À la première association, après 30 jours ou après une coupure, maintenez PAIR 3 secondes. Sélectionnez VeetrAir dans les 2 minutes. Lisez le code PIN sur l’écran. Sans écran, utilisez un ordinateur connecté par USB et choisissez Appareils → Afficher le code PIN.",
    ],
  "Vyhledat přes Bluetooth": [
    "Find via Bluetooth",
    "Über Bluetooth suchen",
    "Zoeken via Bluetooth",
    "Rechercher en Bluetooth",
  ],
  "Bluetooth není dostupný": [
    "Bluetooth unavailable",
    "Bluetooth nicht verfügbar",
    "Bluetooth niet beschikbaar",
    "Bluetooth indisponible",
  ],
  "Připojit přes USB": [
    "Connect via USB",
    "Über USB verbinden",
    "Verbinden via USB",
    "Connecter par USB",
  ],
  "USB není dostupné": [
    "USB unavailable",
    "USB nicht verfügbar",
    "USB niet beschikbaar",
    "USB indisponible",
  ],
  "Pokud prohlížeč připojení nenabízí, použij Chrome na počítači.": [
    "If these options are unavailable, try Chrome on a computer.",
    "Falls diese Optionen fehlen, verwenden Sie Chrome auf einem Computer.",
    "Geen verbinding mogelijk? Probeer Chrome op een computer.",
    "Si ces options sont indisponibles, essayez Chrome sur ordinateur.",
  ],
  "Ukázkové přiřazení · ": [
    "Demo assignment · ",
    "Demo-Zuordnung · ",
    "Demotoewijzing · ",
    "Attribution de démo · ",
  ],
  "Čekám na potvrzení centrály…": [
    "Waiting for controller confirmation…",
    "Warten auf Bestätigung der Zentrale…",
    "Wachten op bevestiging van de centrale…",
    "En attente de confirmation du boîtier…",
  ],
  "Odeslání selhalo.": [
    "Sending failed.",
    "Senden fehlgeschlagen.",
    "Verzenden mislukt.",
    "Échec de l’envoi.",
  ],
  "Vývoj CO₂": ["CO₂ trend", "CO₂-Verlauf", "CO₂-verloop", "Évolution du CO₂"],
  "Místnost v grafu": [
    "Room in chart",
    "Raum im Diagramm",
    "Kamer in grafiek",
    "Pièce du graphique",
  ],
  "Maximum napříč pokoji": [
    "Highest across rooms",
    "Höchster Wert aller Räume",
    "Hoogste waarde in alle kamers",
    "Maximum toutes pièces confondues",
  ],
  "Čekám na další měření…": [
    "Waiting for the next reading…",
    "Warten auf nächste Messung…",
    "Wachten op de volgende meting…",
    "En attente de la prochaine mesure…",
  ],
  "Zatím bez měření CO₂.": [
    "No CO₂ readings yet.",
    "Noch keine CO₂-Messwerte.",
    "Nog geen CO₂-metingen.",
    "Aucune mesure de CO₂.",
  ],
  "CO₂ od ": ["CO₂ from ", "CO₂ von ", "CO₂ van ", "CO₂ de "],
  " do ": [" to ", " bis ", " tot ", " à "],
  "Ukázkový průběh": [
    "Sample trend",
    "Beispielverlauf",
    "Voorbeeldverloop",
    "Exemple de courbe",
  ],
  "Pouze během tohoto připojení": [
    "Current session only",
    "Nur für diese Verbindung",
    "Alleen deze verbinding",
    "Connexion en cours uniquement",
  ],
  " · V každém okamžiku nejvyšší hodnota z dostupných čidel.": [
    " · Highest available sensor reading at each point in time.",
    " · Jeweils der höchste Messwert aller verfügbaren Sensoren.",
    " · Telkens de hoogste waarde van de beschikbare sensoren.",
    " · Valeur la plus élevée des capteurs disponibles à chaque instant.",
  ],
};
const languages = {
  cs: "Čeština",
  en: "English",
  de: "Deutsch",
  nl: "Nederlands",
  fr: "Français",
} as const;
type Language = keyof typeof languages;
function supported(code: string | null): code is Language {
  return !!code && Object.hasOwn(languages, code);
}
function initialLanguage(): Language {
  const saved = localStorage.getItem("air.language");
  if (supported(saved)) return saved;
  for (const locale of navigator.languages?.length
    ? navigator.languages
    : [navigator.language]) {
    const code = locale.split("-")[0].toLowerCase();
    if (supported(code)) return code;
    if (code === "sk") return "cs";
  }
  return "en";
}

function translator(lang: Language) {
  return <T,>(cs: T, en: T, de: T, nl: T, fr: T): T =>
    ({ cs, en, de, nl, fr })[lang];
}
const ctx = createContext({
  lang: "cs" as Language,
  tr: translator("cs"),
  t: (v: string) => v,
  setLanguage: (_lang: Language) => {},
});
export const useLang = () => useContext(ctx);

export function LanguageSelect() {
  const { lang, tr, setLanguage } = useLang();
  return (
    <select
      className="lang"
      value={lang}
      aria-label={tr("Jazyk", "Language", "Sprache", "Taal", "Langue")}
      onChange={(event) => setLanguage(event.target.value as Language)}
    >
      {Object.entries(languages).map(([code, name]) => (
        <option key={code} value={code} lang={code} aria-label={name}>
          {code.toUpperCase()}
        </option>
      ))}
    </select>
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState(initialLanguage);
  const tr = translator(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      "Veetr Air · " +
      translator(lang)(
        "Větrání",
        "Ventilation",
        "Lüftung",
        "Ventilatie",
        "Ventilation",
      );
  }, [lang]);
  function setLanguage(next: Language) {
    localStorage.setItem("air.language", next);
    set(next);
  }
  function t(v: string) {
    if (lang === "cs" || !Object.hasOwn(messages, v)) return v;
    return tr(v, ...messages[v]);
  }
  return (
    <ctx.Provider value={{ lang, tr, t, setLanguage }}>{children}</ctx.Provider>
  );
}
