import { useLang } from "../pwa/language";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./board.css";

// Positions use a 480 × 444 reference view of the RC3 KiCad render.
export function Board() {
  const { tr } = useLang();
  const parts = [
    [
      "U1",
      105,
      64,
      33,
      "ESP32-C6",
      "ESP32-C6-MINI-1U-H4",
      tr(
        "Řídí větrání podle hodnot CO₂ z čidel v síti Thread. K centrále se připojíte přes Bluetooth (BLE) nebo kabelem USB-C. Přes USB-C nahrajete první firmware do nové desky.",
        "Controls ventilation using CO₂ readings from sensors on the Thread network. Connect via Bluetooth (BLE) or a USB-C cable. Use USB-C to install the initial firmware on a new board.",
        "Regelt die Lüftung nach den CO₂-Werten der Thread-Sensoren. Verbinden Sie die Zentrale über Bluetooth (BLE) oder USB-C. Die erste Firmware installieren Sie per USB-C.",
        "Regelt de ventilatie op basis van CO₂-metingen via Thread. Verbind via Bluetooth (BLE) of USB-C. Installeer de eerste firmware op een nieuwe printplaat via USB-C.",
        "Pilote la ventilation selon le CO₂ mesuré par les capteurs Thread. Connexion par Bluetooth (BLE) ou USB-C. Installez le premier micrologiciel par USB-C.",
      ),
    ],
    [
      "SW2",
      126,
      135,
      96,
      tr("Párování", "Pairing", "Kopplung", "Koppelen", "Association"),
      "PAIR",
      tr(
        "Podržte PAIR na 3 sekundy nebo na počítači připojeném přes USB zvolte Přehled → USB → Přepnout na Bluetooth. Do 2 minut vyberte VeetrAir. PIN najdete na displeji nebo v aplikaci na počítači.",
        "Hold PAIR for 3 seconds or choose Overview → USB → Switch to Bluetooth on a USB-connected computer. Select VeetrAir within 2 minutes. Read the PIN on the display or computer.",
        "Halten Sie PAIR 3 Sekunden gedrückt oder wählen Sie am per USB verbundenen Computer Übersicht → USB → Zu Bluetooth wechseln. Wählen Sie VeetrAir innerhalb von 2 Minuten. Die PIN erscheint auf dem Display oder am Computer.",
        "Houd PAIR 3 seconden ingedrukt of kies op de via USB aangesloten computer Overzicht → USB → Overschakelen naar Bluetooth. Kies binnen 2 minuten VeetrAir. De pincode verschijnt op het scherm of de computer.",
        "Maintenez PAIR pendant 3 secondes ou choisissez Aperçu → USB → Passer au Bluetooth sur un ordinateur connecté par USB. Sélectionnez VeetrAir dans les 2 minutes. Le code apparaît sur l’écran ou sur l’ordinateur.",
      ),
    ],
    [
      "U11",
      97,
      192,
      159,
      tr(
        "Paměť 16 MB",
        "16 MB flash",
        "16 MB Flash",
        "16 MB flash",
        "Flash 16 Mo",
      ),
      "W25Q128JVSIQ",
      tr(
        "Ukládá historii až 12 čidel. Hodinové záznamy se do paměti vejdou na 12 let bez SD karty.",
        "Stores readings from up to 12 sensors. There’s room for 12 years of hourly records without an SD card.",
        "Speichert die Messwerte von bis zu zwölf Sensoren. Der Speicher reicht für zwölf Jahre mit stündlichen Werten, ganz ohne SD-Karte.",
        "Bewaart metingen van maximaal twaalf sensoren. Ruimte voor twaalf jaar uurwaarden zonder SD-kaart.",
        "Enregistre jusqu’à douze capteurs et douze ans de mesures horaires sans carte SD.",
      ),
    ],
    [
      "U12",
      93,
      246,
      222,
      tr("Hodiny", "Clock", "Echtzeituhr", "Klok", "Horloge"),
      "DS3231MZ+",
      tr(
        "Hodiny přiřazují měřením čas i bez internetu. Při výpadku napájení je udržuje v chodu baterie CR1220 v držáku J6.",
        "The clock timestamps readings offline. A CR1220 cell in holder J6 keeps time during power outages.",
        "Die Uhr versieht Messwerte auch offline mit Zeitstempeln. Bei Stromausfall hält eine CR1220 in J6 die Uhr am Laufen.",
        "De klok geeft metingen offline een tijdstempel. Een CR1220 in J6 houdt de klok bij stroomuitval op tijd.",
        "L’horloge date les mesures hors ligne. Une pile CR1220 en J6 maintient l’heure en cas de coupure.",
      ),
    ],
    [
      "J6",
      281,
      357,
      309,
      tr(
        "Držák CR1220",
        "CR1220 holder",
        "CR1220-Halter",
        "CR1220-houder",
        "Support CR1220",
      ),
      "Q&J BS12B3AA005",
      tr(
        "Baterii CR1220 vložíme do držáku mezi Ethernetem a svorkami SERV při montáži centrály. Při výpadku napájí pouze hodiny.",
        "We install a CR1220 coin cell in the holder between Ethernet and SERV during final assembly. It powers only the clock during an outage.",
        "Bei der Endmontage setzen wir eine CR1220 in den Halter zwischen Ethernet und SERV ein. Bei Stromausfall versorgt sie nur die Uhr.",
        "Bij de eindmontage plaatsen we een CR1220 tussen ethernet en SERV. Bij stroomuitval voedt die alleen de klok.",
        "Nous installons une pile CR1220 entre Ethernet et SERV lors de l’assemblage final. Elle alimente uniquement l’horloge en cas de coupure.",
      ),
    ],
    [
      "J1",
      90,
      383,
      348,
      "USB-C",
      "USB4105-GF-A",
      tr(
        "Kabelem se připojíte i bez Bluetooth. Do nové desky přes USB-C nahrajete firmware z počítače. Kabelem také přidáte čidla, pojmenujete místnosti a nastavíte čas. V USB konzoli můžete číst archiv.",
        "Connect without Bluetooth. Use USB-C to install firmware on a new board from your computer. You can also add sensors, name rooms and set the clock. The USB console provides access to the archive.",
        "Über USB-C verbinden Sie die Zentrale ohne Bluetooth und installieren die Firmware vom Computer aus. Sie können Sensoren hinzufügen, Räume benennen und die Uhr stellen. Die USB-Konsole bietet Zugriff auf das Archiv.",
        "Maak verbinding zonder Bluetooth. Installeer firmware via USB-C vanaf uw computer, voeg sensoren toe, benoem kamers en stel de klok in. Via de USB-console leest u het archief.",
        "Connectez-vous sans Bluetooth. Installez le micrologiciel par USB-C depuis un ordinateur, ajoutez des capteurs, nommez les pièces et réglez l’heure. La console USB donne accès aux archives.",
      ),
    ],
    [
      "J4",
      184,
      412,
      410,
      "Ethernet",
      "HR911105A",
      tr(
        "Konektor RJ45 připojí centrálu k domácí síti pro místní API a aktualizace firmwaru.",
        "The RJ45 socket connects the controller to your home network for local API access and firmware updates.",
        "Über die RJ45-Buchse verbinden Sie die Zentrale für die lokale API und Firmware-Updates mit Ihrem Heimnetz.",
        "De RJ45-poort verbindt de centrale met het thuisnetwerk voor de lokale API en firmware-updates.",
        "La prise RJ45 relie le boîtier au réseau local pour l’API et les mises à jour.",
      ),
    ],
    [
      "J2",
      198,
      61,
      33,
      "E-paper",
      "JST PH · 8 pin",
      tr(
        "Konektor pro volitelný displej s měřením a párovacím PINem. Pokud stavíte centrálu bez displeje, nechte ho volný.",
        "Connects the optional display for readings and the Bluetooth PIN. Leave it unplugged for a build without a display.",
        "Anschluss für das optionale Display mit Messwerten und Bluetooth-PIN. Ohne Display bleibt er frei.",
        "Aansluiting voor het optionele scherm met meetwaarden en pincode. Laat vrij bij montage zonder scherm.",
        "Connexion de l’écran facultatif pour les mesures et le code PIN. Laissez libre sans écran.",
      ),
    ],
    [
      "U4",
      411,
      100,
      107,
      "RS-232",
      "MAX3232EIDR",
      tr(
        "Převádí signály sériové linky na úrovně RS-232 pro komunikaci s větrací jednotkou.",
        "Converts serial signals to RS-232 levels for communication with the ventilation unit.",
        "Wandelt serielle Signale für die Kommunikation mit dem Lüftungsgerät in RS-232-Pegel um.",
        "Zet seriële signalen om naar RS-232-niveaus voor de ventilatie-unit.",
        "Adapte les signaux série aux niveaux RS-232 pour communiquer avec la VMC.",
      ),
    ],
    [
      "U6",
      294,
      192,
      187,
      tr(
        "Měnič napětí",
        "DC converter",
        "Spannungswandler",
        "Omvormer",
        "Convertisseur",
      ),
      "RECOM RS3E-1205S/H3",
      tr(
        "Převádí 12 V na galvanicky oddělených 5 V. Při vlastní stavbě ho na desku připájíte ručně.",
        "Converts 12 V to an isolated 5 V supply. Solder this part by hand when building your own controller.",
        "Erzeugt aus 12 V eine galvanisch getrennte 5-V-Versorgung. Beim Selbstbau löten Sie dieses Bauteil von Hand ein.",
        "Zet 12 V om in een galvanisch gescheiden 5 V. Soldeer dit onderdeel zelf bij zelfbouw.",
        "Convertit le 12 V en 5 V isolé. À souder à la main pour un montage personnel.",
      ),
    ],
    [
      "U10",
      189,
      246,
      248,
      tr(
        "Síťový řadič",
        "Network chip",
        "Netzwerkchip",
        "Netwerkchip",
        "Puce réseau",
      ),
      "W5500",
      tr(
        "Obsluhuje kabelové připojení přes RJ45. Automatické větrání funguje i s odpojeným síťovým kabelem.",
        "Handles the wired Ethernet connection. Automatic ventilation keeps running with the cable unplugged.",
        "Steuert die Ethernet-Verbindung. Die Lüftungsautomatik läuft auch bei abgezogenem Netzwerkkabel weiter.",
        "Verzorgt de ethernetverbinding. Automatische ventilatie blijft werken zonder kabel.",
        "Gère Ethernet. La ventilation automatique fonctionne même sans câble réseau.",
      ),
    ],
    [
      "J3",
      369,
      379,
      365,
      tr(
        "Svorky SERV",
        "SERV terminals",
        "SERV-Klemmen",
        "SERV-klemmen",
        "Bornier SERV",
      ),
      "KF141R-2.54-4P",
      tr(
        "Připojení k jednotce ComfoAir. Před zapojením ověřte pořadí pinů a proudový limit konkrétní jednotky.",
        "Connects to the ComfoAir unit. Check your model’s pinout and current limit before wiring.",
        "Anschluss an das ComfoAir-Gerät. Prüfen Sie vor der Verkabelung die Pinbelegung und die Stromgrenze Ihres Modells.",
        "Aansluiting op ComfoAir. Controleer de pinbezetting en stroomlimiet voor het aansluiten.",
        "Raccordement à la ComfoAir. Vérifiez le brochage et la limite de courant avant le câblage.",
      ),
    ],
  ] as const;
  const [index, setIndex] = useState(0);
  const [ref, , , , label, model, description] = parts[index];
  const step = (delta: number) =>
    setIndex((i) => (i + delta + parts.length) % parts.length);
  return (
    <div className="boardTour">
      <div className="edition">Veetr Air · RC3</div>
      <h2>
        {tr(
          "Prozkoumejte desku",
          "Explore the board",
          "Die Platine entdecken",
          "Ontdek de printplaat",
          "Explorez la carte",
        )}
      </h2>
      <p>
        {tr(
          "Vyberte součástku a zjistěte, co v centrále dělá.",
          "Select a component to see what it does.",
          "Wählen Sie ein Bauteil, um mehr über seine Funktion zu erfahren.",
          "Kies een onderdeel om te zien wat het doet.",
          "Sélectionnez un composant pour découvrir son rôle.",
        )}
      </p>
      <div className="boardStage">
        <img
          src="/build/top.jpg"
          loading="lazy"
          width="1488"
          height="1376"
          alt={tr(
            "Návrh desky Veetr Air",
            "Veetr Air board rendering",
            "3D-Ansicht der Veetr-Air-Platine",
            "3D-weergave van de Veetr Air-printplaat",
            "Vue 3D de la carte Veetr Air",
          )}
        />
        {parts.map(([id, x, y, row, title], i) => {
          const left = i < 7 && id !== "J6";
          const start = left ? -36 : 516;
          const end = x + (left ? -17 : 17);
          const dir = left ? 1 : -1;
          // Route the LAN leader below the adjacent USB socket.
          const route =
            id === "J6"
              ? "L464 320 H315 L293 342 m0 -7 v7 h7"
              : id === "J4"
                ? "L16 435 H128 L150 412"
                : `L${left ? 16 : 464} ${y}`;
          return (
            <button
              type="button"
              className="boardPart"
              key={id}
              aria-label={id + " · " + title}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <svg aria-hidden="true" viewBox="0 0 480 444">
                <path
                  d={
                    `M${start} ${row} H${left ? -15 : 495} ${route}` +
                    (id === "J6"
                      ? ""
                      : ` H${end} m${-6 * dir} -5 l${6 * dir} 5 l${-6 * dir} 5`)
                  }
                />
              </svg>
              <span
                className="partPin"
                data-pads={
                  id === "J6"
                    ? ref === "U12"
                      ? "related"
                      : "battery"
                    : undefined
                }
                style={{
                  left: (x / 480) * 100 + "%",
                  top: (y / 444) * 100 + "%",
                }}
              />
              <span
                className="partName"
                style={{
                  top: (row / 444) * 100 + "%",
                  [left ? "right" : "left"]: "107%",
                }}
              >
                {title}
                <small>{id}</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="boardInfo">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={tr(
            "Předchozí součástka",
            "Previous component",
            "Vorheriges Bauteil",
            "Vorig onderdeel",
            "Composant précédent",
          )}
        >
          <ChevronLeft />
        </button>
        <div aria-live="polite" aria-atomic="true">
          <strong>{label}</strong>{" "}
          <small>
            {ref} · {model}
          </small>
          <p>{description}</p>
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={tr(
            "Další součástka",
            "Next component",
            "Nächstes Bauteil",
            "Volgend onderdeel",
            "Composant suivant",
          )}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
