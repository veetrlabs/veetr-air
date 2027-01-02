import { ControllerTerms } from "./ControllerTerms";
import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { useLang } from "../pwa/language";
import { ExternalLink } from "../pwa/ExternalLink";
import { useCurrency } from "./currency";
import { hardware, controllerPrice as controller, sensorPrice } from "./economics";

export function PurchaseComparison() {
  const [expanded, setExpanded] = useState(false);
  const { tr } = useLang();
  const { money } = useCurrency();
  const sensorCount = 3;
  const sensors = {
    ikea: { name: "IKEA ALPSTUGA", price: sensorPrice },
    theben: { name: "Theben AMUN 716 S KNX", price: 339.39 * hardware.eur },
  };
  const green = 4999;
  const threadAdapter = 1349;
  const options = [
    {
      name: "Veetr Air",
      sensor: sensors.ikea,
      addHomeAssistant: false,
      category: tr(
        "Samostatné řízení",
        "Standalone control",
        "Eigenständige Steuerung",
        "Zelfstandige regeling",
        "Pilotage autonome",
      ),
      cost: controller,
      description: tr(
        "Centrála řídí větrání podle nejvyššího CO₂ v pokojích a ukládá historii. Čidla IKEA připojíte přímo. Home Assistant je volitelný.",
        "The controller adjusts ventilation to the highest room CO₂ reading and stores history locally. IKEA sensors connect directly. Home Assistant is optional.",
        "Die Zentrale regelt nach dem höchsten CO₂-Wert der Räume und speichert Messwerte lokal. IKEA-Sensoren verbinden Sie direkt. Home Assistant ist optional.",
        "De centrale regelt de ventilatie op basis van de hoogste CO₂-waarde in huis en bewaart de metingen lokaal. U koppelt IKEA-sensoren rechtstreeks. Home Assistant is optioneel.",
        "Le boîtier règle la ventilation selon le taux de CO₂ le plus élevé des pièces et conserve l’historique en local. Les capteurs IKEA se connectent directement. Home Assistant est facultatif.",
      ),
      models: tr(
        "Navrženo pro ComfoAir 180. Ovládání přes konektor SERV zatím čeká na zkoušku s fyzickou jednotkou.",
        "Designed for ComfoAir 180. Control via the SERV port still needs testing on a physical unit.",
        "Für ComfoAir 180 entwickelt. Der Test der Steuerung über den SERV-Anschluss am Gerät steht noch aus.",
        "Ontworpen voor ComfoAir 180. De bediening via de SERV-poort moet nog op een echt toestel worden getest.",
        "Conçu pour la ComfoAir 180. Le pilotage par le port SERV reste à tester sur une unité réelle.",
      ),
    },
    {
      name: "Svenar ComfoAir",
      sensor: sensors.ikea,
      addHomeAssistant: true,
      category: tr(
        "Vlastní automatizace",
        "DIY automation",
        "Eigene Automatisierung",
        "Zelf automatiseren",
        "Automatisation maison",
      ),
      cost: 59.95 * hardware.eur,
      description: tr(
        "Pokud už používáte Home Assistant, adaptér vám umožní měnit stupeň větrání. Čidla připojíte a pravidla podle CO₂ nastavíte sami.",
        "Already running Home Assistant? The adapter lets you change fan speed. Connect your sensors and set up your own CO₂ rules.",
        "Mit dem Adapter ändern Sie die Lüftungsstufe in Home Assistant. Sie binden die Sensoren selbst ein und legen eigene CO₂-Regeln fest.",
        "Gebruikt u al Home Assistant? Met de adapter regelt u de ventilatiestand. U koppelt zelf de sensoren en stelt de CO₂-regels in.",
        "Vous utilisez déjà Home Assistant ? L’adaptateur permet de régler la vitesse de ventilation. À vous de connecter les capteurs et de définir les règles selon le CO₂.",
      ),
      models: tr(
        "Například WHR 930 a ComfoAir 350. Výrobce neuvádí ComfoAir 180 a vylučuje souběh s CC-Ease.",
        "Examples include WHR 930 and ComfoAir 350. The vendor doesn’t list ComfoAir 180 and rules out use with CC-Ease.",
        "Etwa WHR 930 und ComfoAir 350. Der Anbieter führt ComfoAir 180 nicht auf und schließt den Betrieb mit CC-Ease aus.",
        "Onder meer WHR 930 en ComfoAir 350. De leverancier vermeldt ComfoAir 180 niet en sluit gebruik met CC-Ease uit.",
        "Par exemple WHR 930 et ComfoAir 350. Le fabricant ne mentionne pas la ComfoAir 180 et exclut le fonctionnement avec CC-Ease.",
      ),
    },
    {
      name: "ComfoWay V3",
      sensor: sensors.theben,
      addHomeAssistant: false,
      category: tr(
        "Automatizace budov",
        "Building automation",
        "Gebäudeautomation",
        "Gebouwautomatisering",
        "Gestion du bâtiment",
      ),
      cost: 629.2 * hardware.eur,
      description: tr(
        "Pro domy s KNX nebo Modbus. Brána propojí větrání s řízením budovy. Čidla a pravidla pro větrání podle CO₂ řešíte v tomto systému.",
        "For homes with KNX or Modbus. The gateway links ventilation to the building controls. Set up sensors and CO₂ rules in that system.",
        "Für Häuser mit KNX oder Modbus. Das Gateway bindet die Lüftung in die Gebäudeautomation ein. Dort richten Sie Sensoren und CO₂-Regeln ein.",
        "Voor woningen met KNX of Modbus. De gateway koppelt de ventilatie aan de gebouwregeling. Daar stelt u de sensoren en CO₂-regels in.",
        "Pour les logements équipés de KNX ou Modbus. La passerelle relie la VMC à la gestion du bâtiment. Les capteurs et règles de ventilation selon le CO₂ se configurent dans ce système.",
      ),
      models: tr(
        "Výrobce uvádí mimo jiné ComfoAir 180, 350, 550 a WHR 930.",
        "The vendor lists ComfoAir 180, 350, 550 and WHR 930, among others.",
        "Der Anbieter nennt unter anderem ComfoAir 180, 350, 550 und WHR 930.",
        "De leverancier noemt onder meer ComfoAir 180, 350, 550 en WHR 930.",
        "Le fabricant cite notamment les ComfoAir 180, 350, 550 et WHR 930.",
      ),
    },
  ];
  const labels = {
    yes: tr("Ano", "Yes", "Ja", "Ja", "Oui"),
    no: tr("Ne", "No", "Nein", "Nee", "Non"),
  };
  const mark = (value: keyof typeof labels) => (
    <span
      className={value}
      role="img"
      aria-label={labels[value]}
      title={labels[value]}
    >
      {value === "yes" ? (
        <Check aria-hidden="true" />
      ) : (
        <X aria-hidden="true" />
      )}
    </span>
  );
  const yes = mark("yes");
  const no = mark("no");
  type Cell = string | typeof yes;
  type Feature = [string, Cell, Cell, Cell, string?];
  const overview: Feature[] = [
    [
      tr(
        "Autonomní řízení podle CO₂ i při výpadku internetu",
        "Standalone CO₂ control during internet outages",
        "Autonome CO₂-Regelung auch bei Internetausfall",
        "Zelfstandige CO₂-regeling bij internetuitval",
        "Régulation autonome selon le CO₂ même en cas de coupure Internet",
      ),
      yes,
      no,
      no,
      tr(
        "Bez Home Assistantu a cloudu",
        "No Home Assistant or cloud required",
        "Ohne Home Assistant oder Cloud",
        "Zonder Home Assistant of cloud",
        "Sans Home Assistant ni cloud",
      ),
    ],
    [
      tr(
        "Automatika pro více místností bez nastavování pravidel",
        "Multi-room control without writing rules",
        "Mehrere Räume automatisch regeln, ohne Regeln zu erstellen",
        "Automatische regeling voor meerdere kamers zonder zelf regels in te stellen",
        "Pilotage automatique de plusieurs pièces sans programmer de règles",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Přímé párování IKEA ALPSTUGA",
        "Direct IKEA ALPSTUGA pairing",
        "IKEA ALPSTUGA direkt koppeln",
        "IKEA ALPSTUGA direct koppelen",
        "Association directe avec IKEA ALPSTUGA",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Lokální historie až 12 let bez předplatného",
        "Up to 12 years of local history without a subscription",
        "Bis zu 12 Jahre lokaler Messverlauf ohne Abo",
        "Tot 12 jaar lokale meetgegevens zonder abonnement",
        "Jusqu’à 12 ans d’historique local sans abonnement",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Hodnoty CO₂ na e-paper displeji bez telefonu",
        "CO₂ readings on an e-paper display without a phone",
        "CO₂-Werte auf dem E-Paper-Display ohne Smartphone",
        "CO₂-waarden op het e-paperscherm zonder telefoon",
        "Taux de CO₂ sur écran e-paper sans téléphone",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Měření kvality vzduchu už před pořízením rekuperace",
        "Air quality monitoring before buying a ventilation unit",
        "Luftqualität schon vor dem Kauf der Lüftungsanlage messen",
        "Luchtkwaliteit meten vóór aanschaf van een WTW-unit",
        "Mesure de la qualité de l’air avant l’achat d’une VMC",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Otevřený hardware a firmware",
        "Open hardware and firmware",
        "Offene Hardware und Firmware",
        "Open hardware en firmware",
        "Matériel et firmware ouverts",
      ),
      yes,
      tr(
        "Jen firmware",
        "Firmware only",
        "Nur Firmware",
        "Alleen firmware",
        "Firmware seul",
      ),
      no,
      tr(
        "Podklady pro opravy a vlastní výrobu",
        "Design files for repairs and DIY builds",
        "Unterlagen für Reparaturen und Eigenbau",
        "Ontwerpbestanden voor reparatie en zelfbouw",
        "Fichiers pour la réparation et la fabrication maison",
      ),
    ],
  ];
  const more: Feature[] = [
    [
      tr(
        "Přímé připojení kompatibilních čidel Matter over Thread",
        "Direct pairing of compatible Matter over Thread sensors",
        "Kompatible Matter-over-Thread-Sensoren direkt koppeln",
        "Compatibele Matter-over-Thread-sensoren direct koppelen",
        "Association directe de capteurs compatibles Matter over Thread",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Vlastní grafy měření",
        "Built-in charts",
        "Eigene Diagramme",
        "Eigen grafieken",
        "Graphiques intégrés",
      ),
      yes,
      no,
      yes,
    ],
    [
      tr(
        "Přímá integrace s Home Assistantem",
        "Direct Home Assistant integration",
        "Direkte Home Assistant-Anbindung",
        "Directe koppeling met Home Assistant",
        "Intégration directe à Home Assistant",
      ),
      yes,
      yes,
      no,
    ],
    [
      tr(
        "Bezdrátové tlačítko pro dočasné zesílení větrání bez další brány",
        "Direct pairing of a wireless button for timed ventilation boost",
        "Funktaster für zeitlich begrenzte Intensivlüftung direkt koppeln",
        "Draadloze knop voor tijdelijk extra ventileren direct koppelen",
        "Association directe d’un bouton sans fil pour la ventilation intensive temporisée",
      ),
      yes,
      no,
      no,
    ],
    [
      tr(
        "Ruční ovládání bez Home Assistantu či jiného domácího serveru",
        "Manual control without Home Assistant or another home server",
        "Manuelle Bedienung ohne Home Assistant oder anderen Heimserver",
        "Handmatige bediening zonder Home Assistant of andere thuisserver",
        "Commande manuelle sans Home Assistant ni autre serveur domestique",
      ),
      yes,
      yes,
      yes,
    ],
    [
      tr(
        "Místní ovládání bez cloudu výrobce",
        "Local control without the vendor’s cloud",
        "Lokale Bedienung ohne Hersteller-Cloud",
        "Lokale bediening zonder de cloud van de fabrikant",
        "Commande locale sans le cloud du fabricant",
      ),
      yes,
      yes,
      yes,
    ],
    [
      tr(
        "Změna stupně větrání",
        "Fan speed control",
        "Lüftungsstufe ändern",
        "Ventilatiestand aanpassen",
        "Réglage de la vitesse",
      ),
      yes,
      yes,
      yes,
    ],
    [
      tr(
        "Nastavení komfortní teploty",
        "Comfort temperature setting",
        "Komforttemperatur einstellen",
        "Comforttemperatuur instellen",
        "Réglage de la température de confort",
      ),
      yes,
      yes,
      yes,
    ],
    [
      tr(
        "Příklady uváděných modelů",
        "Example models listed",
        "Modellbeispiele",
        "Voorbeelden van modellen",
        "Exemples de modèles",
      ),
      tr(
        "ComfoAir 180 (návrh)",
        "ComfoAir 180 (target)",
        "ComfoAir 180 (geplant)",
        "ComfoAir 180 (beoogd)",
        "ComfoAir 180 (prévu)",
      ),
      "WHR 930, ComfoAir 350",
      "WHR 930, ComfoAir 180, 350",
    ],
  ];
  const features = expanded ? [...overview, ...more] : overview;
  return (
    <section className="purchase" id="purchase" tabIndex={-1}>
      <h2 id="comparisonTitle">
        {tr(
          <>
            Kolik stojí <em>chytré</em> řízení větrání?
          </>,
          <>
            What does <em>smart</em> ventilation control cost?
          </>,
          <>
            Was kostet eine <em>intelligente</em> Lüftungssteuerung?
          </>,
          <>
            Wat kost <em>slimme</em> ventilatiesturing?
          </>,
          <>
            Combien coûte le pilotage <em>intelligent</em> de la ventilation ?
          </>,
        )}
      </h2>
      <p>
        {tr(
          "Veetr Air řídí větrání podle místnosti s nejvyšším CO₂. Stačí připojit čidla. Automatika funguje bez Home Assistantu, brány IKEA i cloudu.",
          "Veetr Air adjusts ventilation to the room with the highest CO₂ level. Just pair the sensors. No Home Assistant, IKEA hub or cloud required.",
          "Veetr Air richtet die Lüftung nach dem Raum mit dem höchsten CO₂-Wert. Einfach Sensoren koppeln. Die Automatik läuft ohne Home Assistant, IKEA-Hub oder Cloud.",
          "Veetr Air stemt de ventilatie af op de kamer met de hoogste CO₂-waarde. Koppel de sensoren en de regeling werkt zonder Home Assistant, IKEA-hub of cloud.",
          "Veetr Air adapte la ventilation à la pièce où le taux de CO₂ est le plus élevé. Il suffit d’associer les capteurs, sans Home Assistant, passerelle IKEA ni cloud.",
        )}
      </p>
      <table
        className="controlPrices"
        id="controlPrices"
        aria-labelledby="comparisonTitle"
        aria-describedby="comparisonKey"
      >
        <thead>
          <tr>
            <th scope="col">
              {tr(
                "Cena bez čidel",
                "Price without sensors",
                "Preis ohne Sensoren",
                "Prijs zonder sensoren",
                "Prix hors capteurs",
              )}{" "}
            </th>
            {options.map((o) => (
              <th key={o.name} scope="col">
                {o.name}
                <span>{o.category}</span>
                <strong>{money(o.cost)}</strong>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {features.map(([label, veetr, svenar, comfoWay, note]) => (
            <tr key={label}>
              <th scope="row">
                {label}
                {note && <span className="featureNote">{note}</span>}
              </th>
              {[veetr, svenar, comfoWay].map((value, i) => (
                <td key={options[i].name}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          {Object.values(sensors).map((sensor) => (
            <tr key={sensor.name}>
              <th scope="row">
                {sensorCount} × {sensor.name}
                <span className="featureNote">
                  {sensorCount} × {money(sensor.price)}
                </span>
              </th>
              {options.map((o) => (
                <td key={o.name}>
                  {o.sensor === sensor
                    ? money(sensorCount * sensor.price)
                    : "—"}
                </td>
              ))}
            </tr>
          ))}
          {(
            [
              ["Home Assistant Green", green],
              ["Connect ZBT-2 · Thread", threadAdapter],
            ] as const
          ).map(([name, cost]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {options.map((o) => (
                <td key={o.name}>{o.addHomeAssistant ? money(cost) : "—"}</td>
              ))}
            </tr>
          ))}
          <tr className="sensorTotal">
            <th scope="row">
              {tr(
                "Celkem pro 3 místnosti",
                "Total for 3 rooms",
                "Gesamt für 3 Räume",
                "Totaal voor 3 kamers",
                "Total pour 3 pièces",
              )}
            </th>
            {options.map((o) => (
              <td key={o.name}>
                <strong>
                  {money(
                    o.cost +
                      sensorCount * o.sensor.price +
                      (o.addHomeAssistant ? green + threadAdapter : 0),
                  )}
                </strong>
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      <p className="comparisonTerms">
        Veetr Air · {money(controller)}
        <ControllerTerms />
      </p>
      <div className="comparisonTools">
        <div className="comparisonKey" id="comparisonKey">
          <span>
            {yes}{" "}
            {tr(
              "Součást řešení",
              "Included",
              "Enthalten",
              "Inbegrepen",
              "Inclus",
            )}
          </span>
          <span>
            {no}{" "}
            {tr(
              "Výrobce neuvádí",
              "Not listed",
              "Nicht aufgeführt",
              "Niet vermeld",
              "Non indiqué",
            )}
          </span>
        </div>
        <button
          type="button"
          className="compareMore"
          aria-expanded={expanded}
          aria-controls="controlPrices"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded
            ? tr(
                "Zobrazit méně",
                "Show less",
                "Weniger anzeigen",
                "Minder tonen",
                "Afficher moins",
              )
            : tr(
                "Porovnat všechny funkce",
                "Compare all features",
                "Alle Funktionen vergleichen",
                "Alle functies vergelijken",
                "Comparer toutes les fonctions",
              )}{" "}
          <ChevronDown aria-hidden="true" size={17} />
        </button>
      </div>
      <p className="comparisonNote">
        {tr(
          "Veetr Air páruje čidla IKEA přímo. U Svenaru počítáme s nákupem Home Assistant Green a adaptéru Thread. U ComfoWay předpokládáme, že už máte napájenou sběrnici KNX pro čidla Theben. Instalace a nastavení nejsou v ceně.",
          "Veetr Air pairs directly with IKEA sensors. The Svenar price includes Home Assistant Green and a Thread adapter. The ComfoWay example assumes an existing powered KNX bus for the Theben sensors. Installation and configuration are extra.",
          "Veetr Air koppelt IKEA-Sensoren direkt. Bei Svenar sind Home Assistant Green und ein Thread-Adapter eingerechnet. Für die Theben-Sensoren bei ComfoWay setzen wir einen vorhandenen KNX-Bus mit Spannungsversorgung voraus. Installation und Konfiguration kosten extra.",
          "Veetr Air koppelt IKEA-sensoren rechtstreeks. Bij Svenar zijn Home Assistant Green en een Thread-adapter meegerekend. Voor ComfoWay met Theben-sensoren gaan we uit van een bestaande KNX-bus met voeding. Installatie en configuratie zijn niet inbegrepen.",
          "Veetr Air se connecte directement aux capteurs IKEA. Le prix de Svenar inclut Home Assistant Green et un adaptateur Thread. Pour ComfoWay avec les capteurs Theben, nous supposons que le logement dispose déjà d’un bus KNX alimenté. Installation et configuration en supplément.",
        )}
      </p>
      <p className="comparisonNote">
        {tr(
          "U Veetr Air uvádíme funkce prototypu. Připojení ke ComfoAir 180 přes SERV zatím čeká na test s fyzickou jednotkou.",
          "Veetr Air features refer to the prototype. We still need to test the SERV connection on a physical ComfoAir 180.",
          "Die Angaben zu Veetr Air beziehen sich auf den Prototyp. Der Test des SERV-Anschlusses an einer ComfoAir 180 steht noch aus.",
          "De functies van Veetr Air gelden voor het prototype. De SERV-aansluiting moet nog op een echte ComfoAir 180 worden getest.",
          "Les fonctions de Veetr Air concernent le prototype. La connexion SERV reste à tester sur une ComfoAir 180 réelle.",
        )}
      </p>
      <details>
        <summary>
          {tr(
            "Kompatibilita, technické detaily a zdroje cen",
            "Compatibility, technical details and price sources",
            "Kompatibilität, technische Details und Preisquellen",
            "Compatibiliteit, technische details en prijsbronnen",
            "Compatibilité, détails techniques et sources des prix",
          )}
        </summary>{" "}
        <p className="comparisonNote">
          {tr(
            "Grafy Veetr Air ukazují poslední hodinu připojení. Hodinové záznamy až za 12 let přečtete přes USB. Svenar využívá grafy Home Assistantu, ComfoWay má vlastní grafy.",
            "Veetr Air charts show the last hour of the connection. Read up to 12 years of hourly records via USB. Svenar uses Home Assistant charts. ComfoWay has built-in charts.",
            "Veetr Air zeigt die letzte Stunde der Verbindung als Diagramm. Über USB lesen Sie bis zu 12 Jahre an Stundenwerten aus. Svenar nutzt Home Assistant für Diagramme, ComfoWay bietet eigene.",
            "Veetr Air toont het laatste uur van de verbinding in grafieken. Via USB leest u tot 12 jaar aan uurwaarden uit. Svenar gebruikt grafieken van Home Assistant, ComfoWay heeft eigen grafieken.",
            "Veetr Air affiche la dernière heure de connexion en graphiques. L’USB donne accès à 12 ans de relevés horaires. Svenar utilise les graphiques de Home Assistant. ComfoWay intègre ses propres graphiques.",
          )}
        </p>
        <h3>
          {tr(
            "Přímé rozhraní KNX",
            "Native KNX interface",
            "Integrierte KNX-Schnittstelle",
            "Ingebouwde KNX-interface",
            "Interface KNX intégrée",
          )}
        </h3>
        <p>
          {tr(
            "Přímé připojení ke sběrnici KNX nabízí z této trojice pouze ComfoWay V3. Veetr Air a Svenar můžete do systému KNX zapojit přes Home Assistant s rozhraním KNX/IP.",
            "Only ComfoWay V3 connects directly to the KNX bus. Veetr Air and Svenar can work with KNX through Home Assistant and a KNX/IP interface.",
            "Nur ComfoWay V3 lässt sich direkt an den KNX-Bus anschließen. Veetr Air und Svenar lassen sich über Home Assistant mit KNX/IP-Schnittstelle einbinden.",
            "Alleen ComfoWay V3 sluit rechtstreeks aan op de KNX-bus. Veetr Air en Svenar kunt u via Home Assistant met een KNX/IP-interface koppelen.",
            "Seule la ComfoWay V3 se raccorde directement au bus KNX. Veetr Air et Svenar peuvent communiquer avec KNX via Home Assistant et une interface KNX/IP.",
          )}
        </p>
        <h3>
          {tr(
            "Čidla a integrace",
            "Sensors and integrations",
            "Sensoren und Integrationen",
            "Sensoren en integraties",
            "Capteurs et intégrations",
          )}
        </h3>
        <p>
          {tr(
            "Pokud už máte Home Assistant a směrovač Thread, u Svenaru je nemusíte kupovat znovu. U ComfoWay je třeba v KNX nastavit pravidla pro větrání podle CO₂. Tuto modelovou sestavu jsme fyzicky netestovali. Použité čidlo",
            "If you already have Home Assistant and a Thread border router, you can reuse them with Svenar. ComfoWay requires CO₂ control rules configured in KNX. We haven’t tested this example on hardware. Sensor model",
            "Bei Svenar können Sie Home Assistant und einen vorhandenen Thread Border Router weiterverwenden. Bei ComfoWay müssen Sie die CO₂-Regelung in KNX konfigurieren. Wir haben diesen Aufbau noch nicht praktisch getestet. Sensormodell",
            "Voor Svenar kunt u een bestaande Home Assistant en Thread-borderrouter gebruiken. Voor ComfoWay stelt u de CO₂-regeling in KNX in. Deze voorbeeldopstelling is nog niet fysiek getest. Sensormodel",
            "Avec Svenar, vous pouvez réutiliser votre installation Home Assistant et votre routeur de bordure Thread. Pour ComfoWay, il faut configurer la régulation selon le CO₂ dans KNX. Nous n’avons pas testé ce montage sur le matériel. Modèle de capteur",
          )}{" "}
          <ExternalLink href="https://www.theben.de/en/amun-716-s-knx-7169230">
            Theben AMUN 716 S KNX ↗
          </ExternalLink>
          .
        </p>
        <ExternalLink href="https://github.com/svenar-iot/esphome-comfoair/blob/master/comfoair_ca.yaml">
          Svenar ESPHome ↗
        </ExternalLink>
        {" · "}
        <ExternalLink href="https://www.home-assistant.io/integrations/knx/">
          Home Assistant KNX ↗
        </ExternalLink>
        {" · "}
        <ExternalLink href="https://www.home-assistant.io/integrations/matter/">
          Matter ↗
        </ExternalLink>
        {" · "}
        <ExternalLink href="https://www.knxlogic.eu/wp-content/uploads/2016/04/WHR_GatewayCommunicationObjects_V1_18.pdf">
          ComfoWay KNX ↗
        </ExternalLink>
        {options.map((o) => (
          <div key={o.name}>
            <h3>
              {o.name} · {o.category}
            </h3>
            <p>
              {o.description} {o.models}
            </p>
          </div>
        ))}
        <small>
          {tr(
            "Orientační ceny k 31. 12. 2026. Cena Veetr Air je navrhovaná. Kabely, napájení čidel a instalaci počítejte zvlášť.",
            "Indicative prices as of 31 December 2026. Veetr Air pricing is proposed. Allow separately for cables, sensor power supplies and installation.",
            "Richtpreise vom 31.12.2026. Der Preis für Veetr Air ist ein Vorschlag. Kabel, Sensornetzteile und Installation kommen bei Bedarf hinzu.",
            "Richtprijzen op 31 december 2026. De prijs van Veetr Air is een voorstel. Reken eventuele kabels, sensorvoedingen en installatie apart.",
            "Prix indicatifs au 31 décembre 2026. Le prix de Veetr Air est prévisionnel. Prévoyez en supplément les câbles, les alimentations des capteurs et l’installation.",
          )}{" "}
          <ExternalLink href="https://www.voltking.de/Theben-7169230-CO2-Sensor-KNX-AMUN-716-S-KNX-Weiss">
            Voltking · Theben 7169230 · 339,39 € ↗
          </ExternalLink>
          {" · "}
          <ExternalLink href="https://www.alza.cz/home-assistant-green-d7998187.htm">
            Home Assistant Green ↗
          </ExternalLink>
          {" · "}
          <ExternalLink href="https://www.evtech.cz/home-assistant-connect-zbt-2-zigbee-a-thread-usb-adapter/">
            Connect ZBT-2 ↗
          </ExternalLink>
          {" · "}
          <ExternalLink href="https://shop.svenar.nl/product/?p=esphome_whr930">
            Svenar ↗
          </ExternalLink>
          {" · "}
          <ExternalLink href="https://www.knxlogic.eu/product/comfoway/">
            ComfoWay V3 ↗
          </ExternalLink>
          {" · "}
          <ExternalLink href="https://www.ikea.com/cz/cs/p/alpstuga-senzor-kvality-vzduchu-chytre-50604187/">
            IKEA ALPSTUGA ↗
          </ExternalLink>
        </small>
      </details>
    </section>
  );
}
