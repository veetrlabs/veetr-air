import { ProjectStory, Independence } from "./Trust";
import { useCurrency } from "./currency";
import { hardware, pricing, sensorPrice } from "./economics";
import { ExternalLink } from "../pwa/ExternalLink";
import { ScanPreview } from "./ScanPreview";
import { Equipment } from "./Equipment";
import { Project, type FormConsent } from "./Project";
import { useRef, useState } from "react";
import { Fan, Maximize2, X } from "lucide-react";
import {
  Bluetooth,
  ArrowRight,
  Cpu,
  CloudOff,
  RefreshCw,
  Moon,
  MonitorSmartphone,
  ShieldCheck,
  BadgeCheck,
  Factory,
  History,
  CodeXml,
  Server,
  House,
  ArrowUpRight,
  CirclePlay,
  Radio,
  Usb,
  ScanLine,
  ChartLine,
} from "lucide-react";
import { useLang } from "../pwa/language";
const evidence =
  "https://github.com/veetrlabs/veetr-air/blob/main/docs/components.md";

const night = [
  610, 635, 685, 730, 770, 845, 940, 1020, 1090, 1120, 1070, 995, 925, 865, 810,
  780, 745, 720, 705, 710, 730, 750, 755, 748, 730, 720, 727, 746, 761, 772,
  776, 770, 750, 735, 718, 682, 635, 610, 585, 570, 560,
];
const boostAt = 9;
const xAt = (i: number) => (i * 100) / (night.length - 1);
const yAt = (ppm: number) => 100 - (ppm - 500) / 8.5;
const fanAt = (i: number) => (i < boostAt || i >= 36 ? 28 : i < 14 ? 93 : 54);
const fanCurve = night
  .map((_, i) =>
    i === 0 ? "M0 " + (100 - fanAt(i)) : "H" + xAt(i) + "V" + (100 - fanAt(i)),
  )
  .join(" ");
const curve = night
  .map((v, i) => [xAt(i), yAt(v)])
  .map(([x, y], i, points) => {
    if (!i) return "M0 " + y;
    const [px, py] = points[i - 1];
    const dx = (x - px) / 3;
    const start = py + (y - (points[i - 2]?.[1] ?? py)) / 6;
    const end = y - ((points[i + 1]?.[1] ?? y) - py) / 6;
    return `C${px + dx} ${start} ${x - dx} ${end} ${x} ${y}`;
  })
  .join(" ");

function Scenarios({ demo }: { demo: () => void }) {
  const { tr } = useLang();
  function jump(id: string) {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }
  return (
    <section
      className="scenarios"
      aria-label={tr(
        "Jak využít Veetr Air",
        "Ways to use Veetr Air",
        "So nutzen Sie Veetr Air",
        "Wat kunt u met Veetr Air?",
        "Comment utiliser Veetr Air ?",
      )}
    >
      <div>
        <Fan aria-hidden="true" />
        <h2>
          {tr(
            "Rekuperaci už mám",
            "I already have heat recovery",
            "Ich habe schon eine Lüftungsanlage",
            "Ik heb al een WTW-unit",
            "J’ai déjà une VMC double flux",
          )}
        </h2>
        <p>
          {tr(
            "Kompatibilní jednotku můžete dál používat. Když v některém pokoji stoupne CO₂, Veetr Air zesílí větrání. Jakmile se vzduch vymění, výkon zase sníží.",
            "Keep your compatible unit. Veetr Air raises the fan speed when CO₂ builds up in any room and lowers it again as the air clears.",
            "Nutzen Sie Ihre kompatible Anlage weiter. Steigt der CO₂-Wert in einem Raum, erhöht Veetr Air die Lüftungsstufe. Sobald sich die Luftqualität verbessert, schaltet die Anlage wieder herunter.",
            "Behoud uw compatibele unit. Stijgt het CO₂-gehalte in een kamer, dan verhoogt Veetr Air de ventilatiestand. Zodra de lucht verbetert, daalt de stand weer.",
            "Gardez votre VMC compatible. Veetr Air augmente la ventilation quand le CO₂ monte dans une pièce et la réduit quand la qualité de l’air s’améliore.",
          )}
        </p>
        <button onClick={() => jump("compatibility")}>
          {tr(
            "Ověřit kompatibilitu",
            "Check my unit",
            "Kompatibilität prüfen",
            "Mijn unit controleren",
            "Vérifier ma VMC",
          )}{" "}
          <ArrowRight />
        </button>
      </div>
      <div>
        <ChartLine aria-hidden="true" />
        <h2>
          {tr(
            "Zvažuji rekuperaci",
            "I’m choosing a ventilation unit",
            "Ich plane eine Lüftungsanlage",
            "Ik zoek een ventilatie-unit",
            "J’envisage une VMC double flux",
          )}
        </h2>
        <p>
          {tr(
            "Při výběru jednotky se vyplatí ověřit, jak k ní později připojíte čidla CO₂. Podívejte se, co jednotlivá řešení vyžadují a kolik stojí.",
            "Before choosing a unit, check how you can add CO₂ sensors later. Compare what each setup needs and how much it costs.",
            "Prüfen Sie vor dem Kauf, wie sich CO₂-Sensoren später einbinden lassen. Vergleichen Sie Voraussetzungen und Kosten.",
            "Controleer vóór aankoop hoe u later CO₂-sensoren kunt koppelen. Vergelijk wat u voor elke oplossing nodig hebt en wat die kost.",
            "Avant de choisir une VMC, vérifiez comment y ajouter des capteurs de CO₂. Comparez les équipements nécessaires et leur coût.",
          )}
        </p>
        <button onClick={() => jump("purchase")}>
          {tr(
            "Porovnat možnosti řízení",
            "Compare control options",
            "Kosten vergleichen",
            "Kosten vergelijken",
            "Comparer les coûts",
          )}{" "}
          <ArrowRight />
        </button>
      </div>
      <div>
        <Moon aria-hidden="true" />
        <h2>
          {tr(
            "Větrám okny",
            "I ventilate by opening windows",
            "Ich lüfte über die Fenster",
            "Ik lucht via de ramen",
            "J’ouvre les fenêtres",
          )}
        </h2>
        <p>
          {tr(
            "Za jak dlouho po vyvětrání v ložnici znovu stoupne CO₂? Graf za poslední hodinu uvidíte přímo v aplikaci bez Home Assistantu. Centrála RC3 navíc uchová 12 let hodinových záznamů.",
            "How quickly does CO₂ build up again after you air out the bedroom? See the last hour in the app without Home Assistant. RC3 also keeps 12 years of hourly readings locally.",
            "Wie schnell steigt der CO₂-Wert im Schlafzimmer nach dem Lüften wieder an? Die App zeigt die letzte Stunde auch ohne Home Assistant. Die RC3 speichert zusätzlich zwölf Jahre lang Stundenwerte vor Ort.",
            "Hoe snel stijgt de CO₂-waarde weer na het luchten van de slaapkamer? Bekijk het afgelopen uur zonder Home Assistant. De RC3 bewaart ook twaalf jaar aan uurwaarden lokaal.",
            "À quelle vitesse le CO₂ remonte-t-il après avoir aéré la chambre ? Consultez la dernière heure sans Home Assistant. Le RC3 conserve aussi douze ans de mesures horaires en local.",
          )}
        </p>
        <button onClick={demo}>
          {tr(
            "Prohlédnout ukázková měření",
            "Explore sample readings",
            "Beispieldaten ansehen",
            "Voorbeeldmetingen bekijken",
            "Voir les mesures de démo",
          )}{" "}
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}

function NightPreview() {
  const { tr } = useLang();
  const [index, select] = useState(boostAt);
  const minutes = (22 * 60 + index * 15) % 1440;
  const time =
    String(Math.floor(minutes / 60)).padStart(2, "0") +
    ":" +
    String(minutes % 60).padStart(2, "0");
  return (
    <figure className="night airChart">
      <figcaption>
        <span>
          <Moon />
          {tr("Ložnice", "Bedroom", "Schlafzimmer", "Slaapkamer", "Chambre")}
        </span>
        <time>{time}</time>
      </figcaption>
      <div className="reading">
        {night[index]} <span>ppm CO₂</span>
        <span className="fanReading">
          <Fan />{" "}
          {tr("Větrání", "Ventilation", "Lüftung", "Ventilatie", "Ventilation")}{" "}
          <b>{fanAt(index)} %</b>
        </span>
      </div>
      <div className="nightPlot">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="nightFill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#51efdb" stopOpacity=".45" />
              <stop offset="1" stopColor="#51efdb" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={curve + " L100 100 H0 Z"} fill="url(#nightFill)" />
          <path
            d={curve}
            fill="none"
            vectorEffect="non-scaling-stroke"
            stroke="#78ffdf"
            strokeWidth="3"
          />
          <path
            d={fanCurve}
            fill="none"
            stroke="var(--fan)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <span
          className="nightPoint fanPoint"
          style={{ left: xAt(index) + "%", top: 100 - fanAt(index) + "%" }}
        />
        <span className="eventLine" style={{ left: xAt(index) + "%" }} />
        <span
          className="nightPoint"
          style={{ left: xAt(index) + "%", top: yAt(night[index]) + "%" }}
        />
        <input
          type="range"
          min="0"
          max={night.length - 1}
          value={index}
          aria-label={tr(
            "Čas během noci",
            "Time of night",
            "Uhrzeit in der Nacht",
            "Tijdstip in de nacht",
            "Heure de la nuit",
          )}
          aria-valuetext={
            time +
            ", " +
            night[index] +
            " ppm CO₂, " +
            tr(
              "větrání ",
              "ventilation ",
              "Lüftung ",
              "ventilatie ",
              "ventilation ",
            ) +
            fanAt(index) +
            " %"
          }
          onChange={(e) => select(+e.target.value)}
        />
      </div>
      <div className="hours" aria-hidden="true">
        {["22", "00", "02", "04", "06", "08"].map((h) => (
          <span key={h}>{h}:00</span>
        ))}
      </div>
      <div className="nightEvent">
        <Fan />
        <span>
          {tr(
            "Příklad · V 00:15 se větrání zvýšilo z 28 % na 93 %",
            "Example · At 00:15, ventilation rose from 28% to 93%",
            "Beispiel · Um 00:15 Uhr stieg die Lüftungsleistung von 28 % auf 93 %",
            "Voorbeeld · Om 00:15 steeg de ventilatie van 28% naar 93%",
            "Exemple · À 00 h 15, la ventilation est passée de 28 % à 93 %",
          )}
        </span>
      </div>
    </figure>
  );
}
function EnclosureGallery() {
  const { tr } = useLang();
  const modal = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState(0);
  const views = [
    {
      src: "/build/air-closed.webp",
      label: tr(
        "Zavřená krabička",
        "Closed enclosure",
        "Geschlossenes Gehäuse",
        "Gesloten behuizing",
        "Boîtier fermé",
      ),
      alt: tr(
        "Veetr Air s e-paper displejem a externí anténou",
        "Veetr Air with e-paper display and external antenna",
        "Veetr Air mit E-Paper-Display und externer Antenne",
        "Veetr Air met e-paperscherm en externe antenne",
        "Veetr Air avec écran à encre électronique et antenne externe",
      ),
    },
    {
      src: "/build/air-open.webp",
      label: tr(
        "Otevřená krabička",
        "Inside the controller",
        "Blick ins Innere",
        "Binnenkant van de centrale",
        "Intérieur du boîtier",
      ),
      alt: tr(
        "Odklopené víko, displej nad deskou a koaxiální kabel ke konektoru SMA",
        "Hinged lid open with the display mounted over the board and a coaxial cable to the SMA connector",
        "Geöffneter Deckel, Display über der Platine und Koaxialkabel zum SMA-Anschluss",
        "Open deksel met scherm boven de printplaat en coaxkabel naar de SMA-connector",
        "Couvercle ouvert, écran au-dessus de la carte et câble coaxial vers la prise SMA",
      ),
    },
    {
      src: "/build/air-bottom.webp",
      label: tr(
        "Vývody kabelů",
        "Cable exits",
        "Kabelausgänge",
        "Kabeluitgangen",
        "Sorties de câbles",
      ),
      alt: tr(
        "Tři vyřezávací záslepky ve dně a vnější konektor SMA",
        "Three removable covers in the base and an external SMA connector",
        "Drei herausnehmbare Abdeckungen im Boden und ein externer SMA-Anschluss",
        "Drie uitbreekplaatjes in de bodem en externe SMA-connector",
        "Trois caches amovibles sous le boîtier et prise SMA externe",
      ),
    },
  ];
  return (
    <section className="caseGallery">
      <div className="edition">
        {tr(
          "Veetr Air · 3D náhled",
          "Veetr Air · 3D preview",
          "Veetr Air · 3D-Ansicht",
          "Veetr Air · 3D-weergave",
          "Veetr Air · Vue 3D",
        )}
      </div>
      <h2>
        {tr(
          "Centrála zblízka",
          "A closer look at the controller",
          "Die Zentrale im Detail",
          "De centrale van dichtbij",
          "Le boîtier en détail",
        )}
      </h2>
      <div className="caseViews">
        {views.map((view, i) => (
          <button
            key={view.src}
            aria-haspopup="dialog"
            aria-label={
              tr(
                "Zvětšit – ",
                "Enlarge – ",
                "Vergrößern – ",
                "Vergroten – ",
                "Agrandir – ",
              ) + view.label
            }
            onClick={() => {
              select(i);
              modal.current?.showModal();
            }}
          >
            <img
              src={view.src}
              alt={view.alt}
              width="1200"
              height="900"
              loading="lazy"
            />
            <span>
              {view.label}
              <Maximize2 size={17} />
            </span>
          </button>
        ))}
      </div>
      <p>
        {tr(
          "Kabely USB-C, LAN a SERV můžete vést dnem s kompaktními úhlovými koncovkami nebo bokem. U každé potřebné záslepky stačí přeříznout čtyři tenké můstky. Díky vnějšímu konektoru SMA můžete anténu přes prodlužovací kabel umístit tam, kde je lepší signál. Náhledy ukazují návrh krabičky a ukázková měření.",
          "Route USB-C, Ethernet and SERV cables through the base with compact right-angle plugs, or out the side. Cut the four small tabs on each cover you need. The external SMA connector lets you reposition the antenna with an extension cable. The renders show a proposed design and sample readings.",
          "Führen Sie die Kabel für USB-C, Ethernet und SERV mit kompakten Winkelsteckern durch den Boden oder seitlich nach außen. Trennen Sie dazu die vier Stege der jeweiligen Abdeckung durch. Mit einem Verlängerungskabel am SMA-Anschluss können Sie die Antenne an einem Ort mit besserem Empfang platzieren. Die Abbildungen zeigen den Gehäuseentwurf mit Beispieldaten.",
          "Voer USB-C-, ethernet- en SERV-kabels met compacte haakse stekkers door de bodem of via de zijkant. Snijd per opening de vier lipjes door. Via de externe SMA-connector en een verlengkabel plaatst u de antenne waar het bereik beter is. De afbeeldingen tonen het ontwerp met voorbeeldmetingen.",
          "Faites passer les câbles USB-C, Ethernet et SERV par le fond avec des fiches coudées compactes ou par le côté. Coupez les quatre attaches de chaque cache nécessaire. La prise SMA externe permet de déporter l’antenne avec une rallonge pour améliorer la réception. Les vues montrent le modèle avec des mesures simulées.",
        )}
      </p>
      <h3>
        {tr(
          "Co uvidíte na e-paper displeji",
          "On the e-paper display",
          "Das E-Paper-Display",
          "Op het e-paperscherm",
          "Sur l’écran à encre électronique",
        )}
      </h3>
      <div className="panelShots">
        {[
          [
            "overview",
            tr(
              "Přehled domu",
              "Home overview",
              "Hausübersicht",
              "Woningoverzicht",
              "Vue du logement",
            ),
            tr(
              "Nejvyšší CO₂ a číslo příslušného čidla, venkovní teplota a stupeň větrání.",
              "See which room has the highest CO₂, the outdoor temperature and the ventilation level.",
              "Sie sehen den Raum mit dem höchsten CO₂-Wert, die Außentemperatur und die Lüftungsstufe.",
              "Bekijk de kamer met de hoogste CO₂-waarde, de buitentemperatuur en de ventilatiestand.",
              "Repérez la pièce où le CO₂ est le plus élevé, la température extérieure et la vitesse de ventilation.",
            ),
          ],
          [
            "room",
            tr(
              "Detail místnosti",
              "Room details",
              "Raumdetails",
              "Kamergegevens",
              "Détail d’une pièce",
            ),
            tr(
              "Krátkým stiskem přepínáte čidla. Uvidíte CO₂, teplotu, vlhkost a PM2,5 v µg/m³.",
              "Press briefly to cycle through sensors. See CO₂, temperature, humidity and PM2.5 in µg/m³.",
              "Ein kurzer Tastendruck wechselt zum nächsten Sensor. Das Display zeigt CO₂, Temperatur, Luftfeuchtigkeit und PM2,5 in µg/m³.",
              "Druk kort om van sensor te wisselen. U ziet CO₂, temperatuur, luchtvochtigheid en PM2,5 in µg/m³.",
              "Un appui court change de capteur. Consultez le CO₂, la température, l’humidité et les PM2,5 en µg/m³.",
            ),
          ],
          [
            "bluetooth",
            tr(
              "Párování přes Bluetooth",
              "Bluetooth pairing",
              "Bluetooth-Kopplung",
              "Bluetooth-koppeling",
              "Association Bluetooth",
            ),
            tr(
              "Při každém párování centrála vygeneruje nový PIN. Bez displeje ho získáte přes USB.",
              "The controller generates a new PIN each time you pair. You can also read it over USB without a display.",
              "Bei jeder Kopplung erzeugt die Zentrale eine neue sechsstellige PIN. Ohne Display lässt sie sich über USB abrufen.",
              "Bij elke koppeling maakt de centrale een nieuwe zescijferige pincode aan. Zonder scherm leest u deze via USB.",
              "Le boîtier génère un nouveau code PIN à chaque association. Sans écran, vous pouvez le lire par USB.",
            ),
          ],
        ].map(([key, title, description]) => (
          <figure key={key}>
            <img
              width="296"
              height="128"
              src={"/build/panel-" + key + ".png"}
              loading="lazy"
              alt={title}
            />
            <figcaption>
              <strong>{title}</strong>
              <p>{description}</p>
              {key === "bluetooth" && (
                <a href="/docs">
                  {tr(
                    "Jak spárovat centrálu",
                    "How to pair",
                    "So koppeln Sie die Zentrale",
                    "Zo koppelt u de centrale",
                    "Comment associer le boîtier",
                  )}{" "}
                  <ArrowRight />
                </a>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      <small>
        {tr(
          "Snímky vytvořil firmware z ukázkových dat. Zobrazení na fyzickém displeji ještě ověříme.",
          "Rendered by the firmware using sample data. The physical display still needs testing.",
          "Die Firmware hat diese Ansichten mit Beispieldaten erzeugt. Der Test am echten Display steht noch aus.",
          "De firmware maakte deze beelden met voorbeeldgegevens. De test op het fysieke scherm volgt nog.",
          "Images générées par le micrologiciel avec des données simulées. Les essais sur écran réel restent à faire.",
        )}
      </small>
      <dialog
        ref={modal}
        aria-label={views[selected].label}
        onClick={(event) => {
          if (event.target === event.currentTarget) modal.current?.close();
        }}
      >
        <header>
          <strong>{views[selected].label}</strong>
          <button
            aria-label={tr("Zavřít", "Close", "Schließen", "Sluiten", "Fermer")}
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <img
          src={views[selected].src}
          alt={views[selected].alt}
          width="1200"
          height="900"
        />
      </dialog>
    </section>
  );
}

function Compatibility({ detailed = false }: { detailed?: boolean }) {
  const { tr } = useLang();
  return (
    <section className="compatibility" id="compatibility" tabIndex={-1}>
      <div className="edition">
        {tr(
          "Kompatibilita rekuperačních jednotek",
          "Ventilation unit compatibility",
          "Kompatible Lüftungsgeräte",
          "Compatibele ventilatie-units",
          "Compatibilité des VMC",
        )}
      </div>
      <h2>Zehnder ComfoAir 180</h2>
      <p>
        {tr(
          "Veetr Air jsme navrhli pro konektor SERV této jednotky. Napájení a řízení zatím nejsou ověřené na fyzické desce.",
          "Veetr Air is designed for the SERV port on this model. Power and control have not yet been verified on hardware.",
          "Veetr Air ist für den SERV-Anschluss dieses Modells ausgelegt. Die Prüfung von Stromversorgung und Steuerung am Gerät steht noch aus.",
          "Veetr Air is ontworpen voor de SERV-poort van dit model. Voeding en aansturing moeten we nog op de hardware testen.",
          "Veetr Air est conçu pour la prise SERV de ce modèle. L’alimentation et le pilotage restent à tester sur le matériel.",
        )}
      </p>
      <dl>
        <div>
          <dt>
            {tr(
              "K ověření",
              "Potential matches",
              "Noch zu prüfen",
              "Nog te testen",
              "À vérifier",
            )}
          </dt>
          <dd>
            ComfoAir 160, 200, 350, 500, 550 · ComfoD 300, 350, 450, 550 · WHR
            930, 950 · Wernig G90-380 L Luxe · Paul Santos 370 DC
            <p>
              {tr(
                "V úvahu připadají jen varianty s rozhraním RS-232 a starším protokolem ComfoAir. S Veetr Air jsme je zatím neověřili. Kabel i napájení se mohou lišit.",
                "Only versions with RS-232 and the older ComfoAir protocol are candidates. We haven’t verified them with Veetr Air yet. Cabling and power requirements may vary.",
                "Infrage kommen Varianten mit RS-232 und dem älteren ComfoAir-Protokoll. Wir haben sie noch nicht mit Veetr Air getestet. Kabel und Stromversorgung können abweichen.",
                "Alleen uitvoeringen met RS-232 en het oudere ComfoAir-protocol komen in aanmerking. We hebben ze nog niet met Veetr Air getest. Kabels en voeding kunnen verschillen.",
                "Seules les versions RS-232 utilisant l’ancien protocole ComfoAir sont envisageables. Nous ne les avons pas encore testées avec Veetr Air. Le câblage et l’alimentation peuvent varier.",
              )}
            </p>
          </dd>
        </div>
      </dl>
      <p className="supportUnit">
        {tr(
          "Máte jinou jednotku? Podporu dalších modelů bychom mohli časem přidat pomocí externího převodníku nebo úpravou desky centrály.",
          "Have a different unit? We may be able to support it in the future with an external adapter or a modified controller board.",
          "Sie haben ein anderes Gerät? Mit einem externen Adapter oder einer geänderten Platine könnten wir künftig weitere Modelle unterstützen.",
          "Heeft u een andere unit? Mogelijk kunnen we die later ondersteunen met een externe adapter of een aangepaste printplaat.",
          "Votre modèle est différent ? Un adaptateur externe ou une modification de la carte pourrait permettre sa prise en charge.",
        )}{" "}
        <a href={detailed ? "mailto:hello@veetr.org" : "#contact"}>
          {tr(
            "Napište nám",
            "Contact us",
            "Kontakt aufnehmen",
            "Neem contact op",
            "Nous contacter",
          )}{" "}
          {detailed ? "↗" : "↓"}
        </a>{" "}
        {tr(
          "Uveďte prosím výrobce a přesné označení modelu ze štítku.",
          "Please include the manufacturer and exact model from the label.",
          "Bitte nennen Sie Hersteller und genaue Modellbezeichnung vom Typenschild.",
          "Vermeld het merk en de exacte typeaanduiding op het etiket.",
          "Indiquez le fabricant et le modèle exact figurant sur la plaque signalétique.",
        )}
      </p>
      <details open={detailed || undefined}>
        <summary>
          {tr(
            "Co ověřit před připojením",
            "What to check before connecting",
            "Was Sie vor dem Anschluss prüfen sollten",
            "Controle vóór aansluiting",
            "Vérifications avant le branchement",
          )}
        </summary>
        <p>
          {tr(
            "Ověřte celý název na štítku. ComfoAir 350 a Q350 mají různá rozhraní. V servisní dokumentaci své řídicí desky zkontrolujte zapojení pinů, úrovně RS-232 a povolený odběr z 12 V.",
            "Check the full model name on the label. ComfoAir 350 and Q350 use different interfaces. Use the service manual for your control board to check the pinout, RS-232 signal levels and permitted current at 12 V.",
            "Prüfen Sie die vollständige Modellbezeichnung auf dem Typenschild. ComfoAir 350 und Q350 nutzen unterschiedliche Schnittstellen. Prüfen Sie im Servicehandbuch Ihrer Steuerplatine die Pinbelegung, die RS-232-Signalpegel und die zulässige Stromaufnahme bei 12 V.",
            "Controleer het volledige type op het etiket. ComfoAir 350 en Q350 gebruiken verschillende interfaces. Controleer in de servicehandleiding van uw printplaat de pinbezetting, RS-232-signaalniveaus en de toegestane stroom bij 12 V.",
            "Vérifiez le modèle complet sur l’étiquette. Les ComfoAir 350 et Q350 utilisent des interfaces différentes. Consultez la notice technique de votre carte pour vérifier le brochage, les niveaux RS-232 et le courant admissible sous 12 V.",
          )}
        </p>
        <p>
          {tr(
            "Dokud neověříte proudový limit konektoru SERV, nenapájejte z něj Veetr Air. Vysílač centrály nepřipojujte paralelně k ovladači ComfoSense.",
            "Do not power Veetr Air from SERV until you verify its current limit. Do not connect the controller’s transmitter in parallel with ComfoSense.",
            "Versorgen Sie Veetr Air erst über SERV mit Strom, wenn die Stromgrenze geklärt ist. Schließen Sie den Sender der Zentrale niemals parallel zu ComfoSense an.",
            "Voed Veetr Air pas via SERV als de stroomlimiet bekend is. Sluit de zender van de centrale niet parallel aan op ComfoSense.",
            "N’alimentez pas Veetr Air par SERV avant de vérifier la limite de courant. Ne raccordez pas l’émetteur du boîtier en parallèle avec ComfoSense.",
          )}
        </p>
        {detailed && (
          <>
            <p>
              <ExternalLink href="https://zehnder.hu/wp-content/uploads/2023/05/40010843-1217-zw-zw-A4-ComfoAir180-Installer-Zehnder-General_EN-1.pdf#page=10">
                {tr(
                  "Schéma zapojení ComfoAir 180 (PDF, str. 10)",
                  "ComfoAir 180 wiring diagram (PDF, p. 10)",
                  "Der Schaltplan der ComfoAir 180 (PDF, S. 10)",
                  "Het aansluitschema van de ComfoAir 180 (PDF, p. 10)",
                  "Le schéma de la ComfoAir 180 (PDF, p. 10)",
                )}{" "}
                ↗
              </ExternalLink>{" "}
              {tr(
                "ukazuje, kde na desce najdete konektor SERV. Proudový limit je potřeba ověřit zvlášť.",
                "shows the SERV connector on the control board. The current limit still needs separate verification.",
                "zeigt den SERV-Anschluss auf der Steuerplatine. Die Stromgrenze muss separat geprüft werden.",
                "toont de SERV-aansluiting op de printplaat. Controleer de stroomlimiet apart.",
                "indique la prise SERV sur la carte. Vérifiez séparément la limite de courant.",
              )}
            </p>
            <h3>
              {tr(
                "Jak Veetr Air komunikuje s jednotkou",
                "How Veetr Air communicates with the unit",
                "Kommunikation mit dem Lüftungsgerät",
                "Communicatie met de ventilatie-unit",
                "Communication avec la VMC",
              )}
            </h3>
            <p>
              {tr(
                "Veetr Air komunikuje přes RS-232 vlastním firmwarem. Ve výchozím režimu jen naslouchá při 9 600 Bd. Před povolením řízení ověřte u svého modelu odpověď na dotaz na stav ventilátorů (0x00CD → 0x00CE) a význam povelu pro změnu stupně (0x0099).",
                "Veetr Air handles RS-232 directly in its firmware. It starts in listen mode at 9,600 baud. Before enabling control, verify the fan status response (0x00CD → 0x00CE) and the speed command (0x0099) for your model.",
                "Die Firmware von Veetr Air unterstützt RS-232 direkt. Beim Start hört sie mit 9.600 Baud mit. Prüfen Sie vor der Freigabe der Steuerung die Antwort auf die Statusabfrage der Ventilatoren (0x00CD → 0x00CE) und den Befehl für die Lüftungsstufe (0x0099) an Ihrem Modell.",
                "De firmware verwerkt RS-232 rechtstreeks en luistert bij het opstarten op 9.600 baud. Controleer voor uw model het antwoord op de ventilatorstatus (0x00CD → 0x00CE) en de opdracht voor de stand (0x0099) voordat u de besturing inschakelt.",
                "Le micrologiciel gère directement la liaison RS-232. Il démarre en écoute à 9 600 bauds. Avant d’activer le pilotage, vérifiez la réponse à la demande d’état des ventilateurs (0x00CD → 0x00CE) et la commande de vitesse (0x0099) sur votre modèle.",
              )}
            </p>
            <p>
              {tr(
                "Pro srovnání uvádíme dva další způsoby čtení dat z ComfoAir. Veetr Air funguje samostatně, žádný z těchto projektů nemusíte instalovat.",
                "For comparison, these projects show two other ways to read ComfoAir data. Veetr Air runs independently of both.",
                "Diese Projekte zeigen zwei weitere Möglichkeiten, ComfoAir-Daten auszulesen. Veetr Air arbeitet unabhängig von beiden.",
                "Deze projecten tonen twee andere manieren om ComfoAir uit te lezen. Veetr Air werkt onafhankelijk van beide.",
                "Ces projets illustrent deux autres méthodes de lecture des données ComfoAir. Veetr Air fonctionne indépendamment des deux.",
              )}
            </p>
            <ul>
              <li>
                <ExternalLink href="https://github.com/wichers/esphome-comfoair">
                  ESPHome ComfoAir ↗
                </ExternalLink>{" "}
                {tr(
                  "ukazuje, jak v ESPHome číst hodnoty čidel a měnit stupeň větrání.",
                  "shows how ESPHome reads sensors and controls fan speed.",
                  "zeigt, wie ESPHome Sensoren ausliest und die Lüftungsstufe steuert.",
                  "laat zien hoe ESPHome sensoren uitleest en ventilatoren aanstuurt.",
                  "montre comment ESPHome lit les capteurs et règle la vitesse.",
                )}
              </li>
              <li>
                <ExternalLink href="https://github.com/adorobis/hacomfoairmqtt">
                  hacomfoairmqtt ↗
                </ExternalLink>{" "}
                {tr(
                  "předává údaje z ComfoAir 350 do Home Assistantu přes MQTT. Veetr Air k tomu používá místní rozhraní REST.",
                  "sends ComfoAir 350 data to Home Assistant over MQTT. Veetr Air uses a local REST endpoint.",
                  "sendet Daten der ComfoAir 350 über MQTT an Home Assistant. Veetr Air nutzt eine lokale REST-Schnittstelle.",
                  "stuurt ComfoAir 350-gegevens via MQTT naar Home Assistant. Veetr Air gebruikt een lokale REST-API.",
                  "transmet les données de la ComfoAir 350 à Home Assistant via MQTT. Veetr Air utilise une API REST locale.",
                )}
              </li>
            </ul>
          </>
        )}
      </details>
    </section>
  );
}
type Props = { formConsent: FormConsent; demo: () => void; docs: () => void };
export function Landing({ demo, docs, formConsent }: Props) {
  const { tr } = useLang();
  const { money, estimate } = useCurrency();
  return (
    <div className="landing">
      <div className="intro">
        <div className="pitch">
          <div className="edition">
            <span />
            Veetr Air ·{" "}
            {tr(
              "Chytré větrání s otevřeným kódem",
              "Open-source ventilation controller",
              "Open-Source-Lüftungssteuerung",
              "Open source ventilatieregeling",
              "Pilotage open source de la ventilation",
            )}
          </div>
          <h1>
            {tr(
              "Vaše rekuperace.",
              "Your existing unit.",
              "Ihre Lüftungsanlage.",
              "Uw huidige ventilatie.",
              "Votre VMC actuelle.",
            )}
            <br />
            <em>
              {tr(
                "Nově chytrá.",
                "Smarter ventilation.",
                "Jetzt intelligent gesteuert.",
                "Nu slim geregeld.",
                "Désormais intelligente.",
              )}
            </em>
          </h1>
          <p>
            {tr(
              "S centrálou Veetr Air a čidly IKEA ALPSTUGA můžete sledovat kvalitu vzduchu v každém pokoji i bez rekuperace. Když připojíte kompatibilní jednotku, centrála automaticky upraví větrání podle CO₂.",
              "Track air quality in each room with Veetr Air and IKEA ALPSTUGA sensors, even without a ventilation unit. Connect a compatible unit to adjust ventilation automatically based on CO₂.",
              "Mit Veetr Air und IKEA ALPSTUGA messen Sie die Luftqualität in jedem Raum, auch ohne Lüftungsanlage. Schließen Sie ein kompatibles Gerät an, regelt Veetr Air die Lüftung automatisch nach dem CO₂-Wert.",
              "Meet met Veetr Air en IKEA ALPSTUGA de luchtkwaliteit in elke kamer, ook zonder WTW-unit. Sluit een compatibele unit aan om de ventilatie automatisch op CO₂ te regelen.",
              "Avec Veetr Air et les capteurs IKEA ALPSTUGA, suivez la qualité de l’air dans chaque pièce, même sans VMC. Branchez une VMC compatible pour adapter automatiquement la ventilation au CO₂.",
            )}
          </p>
          <p className="offerAir">
            <a href="#progress">
              {" "}
              {tr(
                "Vývojový prototyp · zatím bez objednávek",
                "Prototype in development · orders not yet open",
                "Prototyp in Entwicklung · noch nicht bestellbar",
                "Prototype in ontwikkeling · nog niet te bestellen",
                "Prototype en développement · commandes à venir",
              )}
            </a>{" "}
            <strong>
              {tr(
                "Navrhovaná cena centrály",
                "Proposed controller price",
                "Geplanter Preis der Zentrale",
                "Richtprijs centrale",
                "Prix envisagé du boîtier",
              )}{" "}
              {estimate(pricing(hardware).sale)}
            </strong>
            {tr(
              "Čidlo IKEA ALPSTUGA",
              "IKEA ALPSTUGA sensor",
              "IKEA ALPSTUGA Sensor",
              "IKEA ALPSTUGA-sensor",
              "Capteur IKEA ALPSTUGA",
            )}{" "}
            +{money(sensorPrice)}
          </p>{" "}
          <div className="actions">
            <button
              className="primary"
              onClick={() => {
                const card = document.getElementById("preorders");
                card?.focus({ preventScroll: true });
                card?.scrollIntoView({ block: "center" });
              }}
            >
              {tr(
                "Mám zájem",
                "I’m interested",
                "Interesse anmelden",
                "Ik heb interesse",
                "Ça m’intéresse",
              )}{" "}
              <ArrowRight />
            </button>
            <button
              onClick={() =>
                document.getElementById("savings")?.scrollIntoView()
              }
            >
              {tr(
                "Spočítat úsporu",
                "Estimate savings",
                "Ersparnis berechnen",
                "Besparing berekenen",
                "Estimer mes économies",
              )}
            </button>
            <button onClick={demo}>
              <CirclePlay />
              {tr(
                "Vyzkoušet demo",
                "Try the demo",
                "Demo starten",
                "Demo starten",
                "Voir la démo",
              )}
            </button>
          </div>
          <p className="noInstall">
            {tr(
              "Přímo v prohlížeči. Bez instalace a registrace.",
              "Runs in your browser. No installation or registration.",
              "Direkt im Browser. Ohne Installation und Registrierung.",
              "Direct in uw browser. Geen installatie of account nodig.",
              "Dans votre navigateur, sans installation ni inscription.",
            )}
          </p>
        </div>
        <NightPreview />
      </div>
      <Scenarios demo={demo} />
      <Compatibility />
      <EnclosureGallery />
      <Equipment />
      <section className="localPwa">
        <MonitorSmartphone aria-hidden="true" />
        <div>
          <h2>
            {tr(
              "Ovládání v prohlížeči",
              "Control from your browser",
              "Steuerung im Browser",
              "Bediening in uw browser",
              "Pilotage depuis le navigateur",
            )}
          </h2>
          <p>
            {tr(
              "Přes Bluetooth si v kompatibilním prohlížeči prohlédnete měření z pokojů a zesílíte větrání na 15, 30 nebo 60 minut. Jedním klepnutím ho můžete vrátit do automatiky i dřív. Čidla spárujete a místnosti pojmenujete přes USB.",
              "Check room readings and boost ventilation for 15, 30 or 60 minutes over Bluetooth in a compatible browser. End the boost early with a tap. Use USB to pair sensors and name rooms.",
              "In einem kompatiblen Browser können Sie über Bluetooth Messwerte abrufen und für 15, 30 oder 60 Minuten intensiver lüften. Ein Fingertipp beendet die Intensivlüftung vorzeitig. Über USB koppeln Sie Sensoren und benennen Räume.",
              "Bekijk de meetwaarden via Bluetooth in een geschikte browser en ventileer 15, 30 of 60 minuten extra. U stopt de boost met één tik. Koppel sensoren en geef kamers een naam via USB.",
              "Dans un navigateur compatible, consultez les mesures par Bluetooth et intensifiez la ventilation pendant 15, 30 ou 60 minutes. Un geste suffit pour l’arrêter plus tôt. Associez les capteurs et nommez les pièces par USB.",
            )}
          </p>
        </div>
        <button onClick={docs}>
          {tr(
            "Jak připojit centrálu",
            "Connection guide",
            "Zentrale verbinden",
            "Zo maakt u verbinding",
            "Guide de connexion",
          )}
        </button>
      </section>
      <div className="reasons">
        <article>
          <Cpu />
          <h2>
            {tr(
              "Centrála i bez čidel",
              "Start with the controller",
              "Auch ohne Raumsensoren",
              "Ook zonder sensoren",
              "Même sans capteurs",
            )}
          </h2>
          <p>
            {tr(
              "Připojte kompatibilní jednotku a v aplikaci uvidíte, kdy se zvýšil výkon přívodu a odtahu. Grafy fungují i bez pokojových čidel a Home Assistantu.",
              "Connect a compatible unit to see supply and extract fan speeds in the app. The graphs work without room sensors or Home Assistant.",
              "Verbinden Sie eine kompatible Anlage, um die Leistung der Zu- und Abluftventilatoren in der App zu sehen. Die Diagramme funktionieren auch ohne Raumsensoren und Home Assistant.",
              "Sluit een compatibele unit aan om de toe- en afvoerventilatoren te volgen. De grafieken werken ook zonder kamersensoren of Home Assistant.",
              "Connectez une VMC compatible pour suivre les ventilateurs d’insufflation et d’extraction. Les graphiques fonctionnent aussi sans capteurs d’ambiance ni Home Assistant.",
            )}
          </p>
        </article>
        <article>
          <History />
          <h2>
            {tr(
              "12 let měření přímo v centrále",
              "12 years of readings at home",
              "12 Jahre Messwerte vor Ort",
              "12 jaar metingen in huis",
              "12 ans de mesures chez vous",
            )}
          </h2>
          <p>
            {tr(
              "Veetr Air RC3 ukládá měření až z 12 čidel i s vypnutým telefonem. Za poslední den uchová záznamy po minutě, za 31 dní po deseti minutách a za 12 let po hodině. Bez cloudu, SD karty a předplatného.",
              "Veetr Air RC3 records up to 12 sensors even with your phone off. It keeps minute readings for a day, ten-minute readings for 31 days and hourly readings for 12 years. No cloud, SD card or subscription required.",
              "Veetr Air RC3 zeichnet die Werte von bis zu zwölf Sensoren auch bei ausgeschaltetem Handy auf. Die Zentrale speichert Minutenwerte einen Tag, Zehnminutenwerte 31 Tage und Stundenwerte zwölf Jahre lang. Ohne Cloud, SD-Karte oder Abo.",
              "Veetr Air RC3 registreert tot twaalf sensoren, ook als uw telefoon uitstaat. De centrale bewaart minuutwaarden één dag, tienminutenwaarden 31 dagen en uurwaarden twaalf jaar. Zonder cloud, SD-kaart of abonnement.",
              "Veetr Air RC3 enregistre jusqu’à douze capteurs même si votre téléphone est éteint. Il conserve les mesures par minute un jour, par tranche de dix minutes 31 jours et par heure douze ans. Sans cloud, carte SD ni abonnement.",
            )}
          </p>
        </article>
        <article>
          <CloudOff />
          <h2>
            {tr(
              "Bez internetu i bez cloudu",
              "No internet or cloud required",
              "Ohne Internet und Cloud",
              "Zonder internet of cloud",
              "Sans Internet ni cloud",
            )}
          </h2>
          <p>
            {tr(
              "Centrále můžete na routeru zablokovat přístup k internetu. Větrání dál řídí podle čidel v místní síti Thread. Používejte důvěryhodnou domácí síť. Od verze firmwaru 6 čte Home Assistant měření přes HTTPS s vlastním API klíčem.",
              "You can block internet access for the controller and it will still adjust ventilation using local Thread sensors. Keep it on a trusted network. With firmware 6 or later, Home Assistant reads measurements over HTTPS with its own API key.",
              "Auch wenn Sie den Internetzugang der Zentrale sperren, regelt sie die Lüftung über lokale Thread-Sensoren. Nutzen Sie ein vertrauenswürdiges Heimnetz. Ab Firmware 6 ruft Home Assistant Messwerte per HTTPS mit eigenem API-Schlüssel ab.",
              "Ook als u internet blokkeert, regelt de centrale de ventilatie via lokale Thread-sensoren. Gebruik een vertrouwd thuisnetwerk. Vanaf firmware 6 leest Home Assistant meetwaarden via HTTPS met een eigen API-sleutel.",
              "Même sans accès Internet, le boîtier règle la ventilation grâce aux capteurs Thread locaux. Utilisez un réseau de confiance. Dès la version 6 du micrologiciel, Home Assistant lit les mesures par HTTPS avec sa propre clé API.",
            )}
          </p>
        </article>
      </div>
      <ProjectStory />
      <Project formConsent={formConsent}>
        <div className="reasons trustAir">
          <article>
            <ShieldCheck />
            <h2>
              {tr(
                "Vaše data zůstávají u vás",
                "Your data stays with you",
                "Ihre Daten bleiben bei Ihnen",
                "Uw gegevens blijven bij u",
                "Vos données restent chez vous",
              )}
            </h2>
            <p>
              {tr(
                "Párovací kódy čte prohlížeč přímo na vašem zařízení. Měření, názvy pokojů ani párovací kódy aplikace neposílá do Veetr ani do cloudu.",
                "Your browser reads pairing codes on your device. The app never sends your readings, room names or pairing codes to Veetr or a cloud service.",
                "Ihr Browser liest Kopplungscodes direkt auf Ihrem Gerät. Die App sendet weder Messwerte noch Raumnamen oder Kopplungscodes an Veetr oder einen Cloud-Dienst.",
                "Uw browser leest koppelcodes lokaal. De app stuurt geen meetwaarden, kamernamen of codes naar Veetr of de cloud.",
                "Votre navigateur lit les codes sur votre appareil. L’application n’envoie ni mesures, ni noms de pièces, ni codes d’association à Veetr ou à un service cloud.",
              )}
            </p>
          </article>
          {(
            [
              [
                BadgeCheck,
                tr(
                  "Šifrované spojení a podepsané aktualizace",
                  "Encrypted connections and signed updates",
                  "Verschlüsselte Verbindungen und signierte Updates",
                  "Versleutelde verbindingen en ondertekende updates",
                  "Connexions chiffrées et mises à jour signées",
                ),
                tr(
                  "Větrání můžete ovládat i bez internetu. Místo společného továrního hesla používá Bluetooth při každém párování nový šestimístný PIN. Spojení je šifrované. U aktualizací firmwaru ze sítě centrála kontroluje digitální podpis i neporušenost souboru.",
                  "You can control ventilation offline. Instead of a shared default password, Bluetooth uses a fresh six-digit PIN for each pairing and encrypts the connection. The controller checks the digital signature and integrity of every firmware update delivered over the network.",
                  "Sie können die Lüftung offline steuern. Bluetooth verwendet bei jeder Kopplung eine neue sechsstellige PIN und verschlüsselt die Verbindung. Es gibt kein gemeinsames Standardpasswort. Die Zentrale prüft die digitale Signatur und Integrität jedes Firmware-Updates über das Netzwerk.",
                  "U kunt de ventilatie offline bedienen. Bluetooth gebruikt bij elke koppeling een nieuwe zescijferige pincode en versleutelt de verbinding. Er is geen gedeeld standaardwachtwoord. De centrale controleert de digitale handtekening en integriteit van elke firmware-update via het netwerk.",
                  "Pilotez la ventilation hors ligne. Bluetooth chiffre la connexion et utilise un nouveau code PIN à six chiffres à chaque association, sans mot de passe commun par défaut. Le boîtier vérifie la signature numérique et l’intégrité de chaque mise à jour réseau.",
                ),
                "https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act",
                tr(
                  "Více o CRA",
                  "About the CRA",
                  "Mehr zum CRA",
                  "Meer over de CRA",
                  "En savoir plus sur le CRA",
                ),
              ],
              [
                Factory,
                tr(
                  "Vývoj a montáž v EU",
                  "Designed and assembled in the EU",
                  "Entwicklung und Montage in der EU",
                  "Ontwikkeld en gemonteerd in de EU",
                  "Conception et assemblage dans l’UE",
                ),
                tr(
                  "Veetr Air vyvíjíme v Česku. Navrhujeme tu desku, píšeme firmware i aplikaci. Každou centrálu tu také sestavíme a před odesláním otestujeme.",
                  "We develop Veetr Air in Czechia, from the circuit board to the firmware and app. We’ll also assemble and test each controller here before shipping.",
                  "Wir entwickeln Veetr Air in Tschechien, von der Platine bis zur Firmware und zur App. Hier montieren und testen wir auch jede Zentrale vor dem Versand.",
                  "We ontwikkelen Veetr Air in Tsjechië, van de printplaat tot de firmware en app. Hier monteren en testen we elke centrale voor verzending.",
                  "Nous développons Veetr Air en Tchéquie, de la carte électronique à l’application en passant par le micrologiciel. Nous y assemblons et testons chaque boîtier avant expédition.",
                ),
              ],
            ] as const
          ).map(([Glyph, title, body, href, action]) => {
            return (
              <article key={title}>
                <Glyph />
                <h2>{title}</h2>
                <p>{body}</p>
                {href && (
                  <ExternalLink href={href}>{action} ↗</ExternalLink>
                )}{" "}
              </article>
            );
          })}
          <article className="otaAir">
            <RefreshCw aria-hidden="true" />
            <div>
              <h2>
                {tr(
                  "Aktualizace firmwaru po domácí síti (OTA)",
                  "Firmware updates over the local network (OTA)",
                  "Firmware-Updates im Heimnetz (OTA)",
                  "Firmware-updates via het thuisnetwerk (OTA)",
                  "Mises à jour sur le réseau local (OTA)",
                )}
              </h2>
              <p>
                {tr(
                  "Veetr Air se bude zlepšovat i po instalaci. Na opravách a nových funkcích se vedle našeho týmu může podílet i open-source komunita. Podepsané aktualizace nahrajete po domácí síti bez otevírání krabičky a připojování USB kabelu.",
                  "Veetr Air will keep improving after installation. Our team and the open-source community can contribute fixes and new features. You can install signed updates over your home network without opening the case or connecting a USB cable.",
                  "Auch nach der Installation entwickeln wir Veetr Air weiter. Unser Team und die Open-Source-Community können Fehler beheben und neue Funktionen beitragen. Signierte Updates installieren Sie über Ihr Heimnetz, ohne das Gehäuse zu öffnen oder ein USB-Kabel anzuschließen.",
                  "Veetr Air blijft na installatie verbeteren. Ons team en de open source-gemeenschap kunnen verbeteringen en nieuwe functies bijdragen. Installeer ondertekende updates via uw thuisnetwerk zonder de behuizing te openen of USB aan te sluiten.",
                  "Veetr Air continue d’évoluer après l’installation. Notre équipe et la communauté open source peuvent apporter des correctifs et de nouvelles fonctions. Installez les mises à jour signées depuis votre réseau local sans ouvrir le boîtier ni brancher de câble USB.",
                )}
              </p>
            </div>
          </article>
        </div>
      </Project>
      <Independence />
    </div>
  );
}
export function Guide({ demo }: { demo?: () => void }) {
  const { tr } = useLang();
  return (
    <div className="guide">
      <div className="edition">Veetr Air</div>
      <h1>
        {tr(
          "Dokumentace",
          "Documentation",
          "Dokumentation",
          "Documentatie",
          "Documentation",
        )}
      </h1>
      <section>
        <h2>
          <CirclePlay />
          {tr(
            "Vyzkoušení bez hardwaru",
            "Explore without hardware",
            "Ohne Hardware ausprobieren",
            "Uitproberen zonder hardware",
            "Essayer sans matériel",
          )}
        </h2>
        <p>
          {tr(
            "Demo simuluje šest místností a tlačítko na WC. V grafech zvolte hodinu, den, týden, měsíc nebo rok. Šipkami se posunete mezi obdobími. Ovládání v demu neposílá příkazy skutečné jednotce.",
            "The demo simulates six rooms and a bathroom button. Switch the charts from an hour to a day, week, month or year. Use the arrows to compare periods. Demo controls never send commands to a real unit.",
            "Die Demo simuliert sechs Räume und einen Taster im Bad. Wählen Sie eine Stunde, einen Tag, eine Woche, einen Monat oder ein Jahr und vergleichen Sie Zeiträume über die Pfeile. Die Demo sendet keine Befehle an echte Geräte.",
            "De demo simuleert zes kamers en een badkamerknop. Kies een uur, dag, week, maand of jaar en vergelijk perioden met de pijlen. De demo stuurt geen opdrachten naar echte apparaten.",
            "La démo simule six pièces et un bouton de salle de bains. Choisissez une heure, un jour, une semaine, un mois ou un an et comparez les périodes avec les flèches. Aucune commande ne parvient à une vraie VMC.",
          )}
        </p>
        {demo && (
          <button onClick={demo}>
            {tr(
              "Vyzkoušet demo",
              "Try the demo",
              "Demo starten",
              "Demo starten",
              "Voir la démo",
            )}
            <ArrowRight />
          </button>
        )}
      </section>
      <section>
        <h2>
          <MonitorSmartphone />
          {tr(
            "Přehled zařízení a tagy",
            "Devices and tags",
            "Geräte und Tags",
            "Apparaten en tags",
            "Appareils et étiquettes",
          )}
        </h2>
        <p>
          {tr(
            "Spojnice mezi kartami Vy a Veetr Air ukazuje připojení aplikace. Klepnutím na USB nebo Bluetooth ho můžete změnit. Thread propojuje centrálu s čidly a tlačítky. Pokud chybí hodnoty, zkontrolujte na kartě čidla čas posledního měření a signál.",
            "The line from You to Veetr Air shows the app connection. Select USB or Bluetooth on that line to switch. Thread connects sensors and buttons to the controller. For missing readings, check the last measurement time and signal on the sensor card.",
            "Die Linie zwischen Ihnen und Veetr Air zeigt die App-Verbindung. Tippen Sie zum Wechseln auf USB oder Bluetooth. Thread verbindet Sensoren und Taster mit der Zentrale. Prüfen Sie bei fehlenden Werten die letzte Messzeit und das Signal auf der Sensorkarte.",
            "De lijn tussen jou en Veetr Air toont de appverbinding. Tik op USB of Bluetooth om te wisselen. Thread verbindt sensoren en knoppen met de centrale. Controleer bij ontbrekende waarden het tijdstip van de laatste meting en het signaal op de sensorkaart.",
            "La ligne entre vous et Veetr Air indique la connexion de l’application. Touchez USB ou Bluetooth pour en changer. Thread relie les capteurs et les boutons au boîtier. En cas de données manquantes, vérifiez l’heure de la dernière mesure et le signal sur la fiche du capteur.",
          )}
        </p>
        <p>
          {tr(
            "Tužkou vpravo nahoře upravte název a přidejte tagy oddělené čárkou, třeba Dům, Ložnice. Uložte změny do centrály. Filtr podle typu nebo tagu upraví karty a grafy. Větrání se dál řídí nejvyšší platnou hodnotou CO₂ ze všech čidel. Výběr modelu rekuperace mění obrázek a výchozí název, kompatibilitu neověřuje.",
            "Use the pencil at the top right to rename a device and add comma-separated tags such as House, Bedroom. Save to the controller. Filtering by type or tag changes cards and charts. Ventilation still uses the highest valid CO₂ reading across all sensors. Selecting a ventilation model sets the image and default name without verifying compatibility.",
            "Mit dem Stift oben rechts ändern Sie den Namen und vergeben durch Kommas getrennte Tags wie Haus, Schlafzimmer. Speichern Sie auf der Zentrale. Filter nach Typ oder Tag ändern Karten und Diagramme. Für die Lüftung gilt weiterhin der höchste gültige CO₂-Wert aller Sensoren. Die Modellwahl setzt Bild und Standardnamen und prüft keine Kompatibilität.",
            "Gebruik het potlood rechtsboven om de naam te wijzigen en tags toe te voegen, gescheiden door komma’s, zoals Huis, Slaapkamer. Sla op in de centrale. Filters op type of tag wijzigen kaarten en grafieken. De hoogste geldige CO₂-waarde van alle sensoren blijft de ventilatie bepalen. De modelkeuze bepaalt afbeelding en standaardnaam zonder de compatibiliteit te controleren.",
            "Utilisez le crayon en haut à droite pour renommer un appareil et ajouter des étiquettes séparées par des virgules, comme Maison, Chambre. Enregistrez sur le boîtier. Le filtre par type ou étiquette modifie les fiches et les graphiques. La ventilation reste basée sur la valeur de CO₂ valide la plus élevée de tous les capteurs. Le choix du modèle définit l’image et le nom par défaut sans vérifier la compatibilité.",
          )}
        </p>
      </section>
      <section>
        <h2>
          <Server />
          {tr(
            "Diagnostika a záloha",
            "Diagnostics and backup",
            "Diagnose und Sicherung",
            "Diagnose en back-up",
            "Diagnostic et sauvegarde",
          )}
        </h2>
        <p>
          {tr(
            "Na kartě Veetr Air rozbalte Diagnostiku a správu. Dostupnost ukazuje, jak často měřila všechna čidla CO₂ ve sledovaném období, nejvýše za 24 hodin. U staršího firmwaru se počítá jen během připojení. Čas restartu je přibližný a vychází z hodin vašeho zařízení. Pro podporu stáhněte záznam událostí před obnovením stránky.",
            "Expand diagnostics on the Veetr Air card. Availability measures how often all CO₂ sensors reported during the observed period, up to 24 hours. Older firmware only shows the connected session. Restart time is estimated from your device clock. Download the support log before reloading the page.",
            "Öffnen Sie die Diagnose auf der Veetr Air-Karte. Die Verfügbarkeit zeigt, wie oft alle CO₂-Sensoren im beobachteten Zeitraum Werte lieferten, maximal 24 Stunden. Ältere Firmware erfasst nur die laufende Verbindung. Die Neustartzeit wird anhand Ihrer Geräteuhr geschätzt. Laden Sie das Protokoll vor dem Neuladen der Seite herunter.",
            "Open de diagnose op de Veetr Air-kaart. Beschikbaarheid toont hoe vaak alle CO₂-sensoren rapporteerden tijdens de meetperiode van maximaal 24 uur. Oudere firmware toont alleen de huidige verbinding. De herstarttijd is geschat op basis van je apparaatklok. Download het logboek voordat je de pagina vernieuwt.",
            "Ouvrez le diagnostic sur la fiche Veetr Air. La disponibilité indique la part du temps observé où tous les capteurs de CO₂ fournissaient des mesures, sur 24 heures au maximum. Les anciens micrologiciels se limitent à la connexion en cours. L’heure de redémarrage est estimée selon votre horloge. Téléchargez le journal avant de recharger la page.",
          )}
        </p>
        <p>
          {tr(
            "Záloha veetr-air-settings.json obsahuje názvy, tagy a model rekuperace. Neobsahuje historii, párování ani klíč API. Po výměně centrály nejdřív znovu spárujte zařízení. Pak otevřete zálohu, zkontrolujte přiřazení a potvrďte přepsání vybraných nastavení.",
            "The veetr-air-settings.json backup includes names, tags and the ventilation model. It excludes history, pairings and the API key. Pair devices with the replacement controller first. Open the backup, check the device mapping and confirm which settings to overwrite.",
            "Die Sicherung veetr-air-settings.json enthält Namen, Tags und Lüftungsmodell. Verlauf, Kopplungen und API-Schlüssel fehlen. Koppeln Sie die Geräte zuerst mit der neuen Zentrale. Öffnen Sie die Sicherung, prüfen Sie die Zuordnung und bestätigen Sie das Überschreiben der ausgewählten Einstellungen.",
            "De back-up veetr-air-settings.json bevat namen, tags en het ventilatiemodel. Geschiedenis, koppelingen en API-sleutel vallen erbuiten. Koppel apparaten eerst aan de nieuwe centrale. Open de back-up, controleer de toewijzing en bevestig welke instellingen je wilt overschrijven.",
            "La sauvegarde veetr-air-settings.json contient les noms, les étiquettes et le modèle de ventilation. Elle exclut l’historique, les associations et la clé API. Associez les appareils au nouveau boîtier, ouvrez la sauvegarde, vérifiez les correspondances et confirmez les réglages à remplacer.",
          )}
        </p>
      </section>
      <section>
        <h2>
          <RefreshCw />
          {tr(
            "Aktualizace firmwaru",
            "Firmware updates",
            "Firmware-Updates",
            "Firmware-updates",
            "Mises à jour du micrologiciel",
          )}
        </h2>
        <p>
          {tr(
            "U Veetr Air od verze 8 připojte USB a na kartě centrály zkontrolujte dostupnost podepsané verze pro svou desku. Prohlížeč potřebuje přístup k souborům, centrála může být bez sítě. Po potvrzení neodpojujte kabel. Po restartu se znovu připojte a ověřte verzi. Ethernet vyžaduje místní aktualizátor. Přes Bluetooth ani na Thumbtrolleru aplikace firmware neinstaluje. V demu je instalace simulovaná.",
            "On Veetr Air v8 or later, connect USB and check the controller card for a signed release matching your board. The browser needs access to the files. The controller can be offline. Confirm and keep USB connected. Reconnect after restart to verify the version. Ethernet requires the local updater. The app cannot install over Bluetooth or on Thumbtroller. The demo simulates installation.",
            "Verbinden Sie Veetr Air ab v8 per USB und prüfen Sie auf der Karte, ob eine signierte Version für Ihre Platine vorliegt. Nur der Browser braucht Zugriff auf die Dateien. Lassen Sie USB nach der Bestätigung angeschlossen. Verbinden Sie sich nach dem Neustart erneut und prüfen Sie die Version. Ethernet erfordert das lokale Updateprogramm. Die App installiert weder über Bluetooth noch auf dem Thumbtroller. Die Demo simuliert die Installation.",
            "Sluit Veetr Air vanaf v8 via USB aan en controleer de kaart op een ondertekende versie voor je printplaat. Alleen de browser heeft toegang tot de bestanden nodig. Laat USB na bevestiging aangesloten. Maak na de herstart opnieuw verbinding en controleer de versie. Ethernet vereist het lokale updateprogramma. De app installeert niet via Bluetooth of op de Thumbtroller. De demo simuleert de installatie.",
            "À partir de Veetr Air v8, branchez le câble USB et recherchez sur la fiche une version signée pour votre carte. Seul le navigateur doit accéder aux fichiers. Confirmez et laissez le câble branché. Après le redémarrage, reconnectez-vous et vérifiez la version. Ethernet nécessite l’utilitaire local. L’application ne permet pas l’installation par Bluetooth ni sur Thumbtroller. La démo simule l’installation.",
          )}
        </p>
      </section>
      <section className="bluetoothGuide">
        <h2>
          <Bluetooth />
          {tr(
            "Párování telefonu nebo počítače přes Bluetooth",
            "Pair your phone or computer via Bluetooth",
            "Handy oder Computer per Bluetooth koppeln",
            "Telefoon of computer koppelen via Bluetooth",
            "Associer un téléphone ou un ordinateur par Bluetooth",
          )}
        </h2>
        <p>
          {tr(
            "PIN ověřuje, že máte k centrále přístup. Teprve potom můžete číst měření a ovládat větrání. Pro každé párování centrála vygeneruje nový kód.",
            "The PIN confirms you have access to the controller before you can read measurements or control ventilation. The controller generates a new code for every pairing.",
            "Die PIN bestätigt den Zugriff auf die Zentrale, bevor Sie Messwerte lesen oder die Lüftung steuern. Bei jeder Kopplung erzeugt die Zentrale einen neuen Code.",
            "De pincode bevestigt dat u toegang tot de centrale heeft voordat u gegevens leest of de ventilatie bedient. Elke koppeling krijgt een nieuwe code.",
            "Le code PIN confirme votre accès au boîtier avant de consulter les mesures ou de piloter la ventilation. Un nouveau code est généré à chaque association.",
          )}
        </p>
        <ol>
          <li>
            {tr(
              "Podržte PAIR na 3 sekundy nebo na počítači připojeném přes USB zvolte Přehled → USB → Přepnout na Bluetooth.",
              "Hold PAIR for 3 seconds or choose Overview → USB → Switch to Bluetooth on a USB-connected computer.",
              "Halten Sie PAIR 3 Sekunden gedrückt oder wählen Sie am per USB verbundenen Computer Übersicht → USB → Zu Bluetooth wechseln.",
              "Houd PAIR 3 seconden ingedrukt of kies op de via USB aangesloten computer Overzicht → USB → Overschakelen naar Bluetooth.",
              "Maintenez PAIR pendant 3 secondes ou choisissez Aperçu → USB → Passer au Bluetooth sur un ordinateur connecté par USB.",
            )}
          </li>
          <li>
            {tr(
              "Do 2 minut vyberte VeetrAir. Při přepínání z USB se výběr otevře přímo. Na jiném zařízení zvolte Připojit → Vyhledat přes Bluetooth. Kabel nechte připojený až do načtení dat.",
              "Select VeetrAir within 2 minutes. Switching from USB opens the chooser directly. On another device use Connect → Find via Bluetooth. Keep USB connected until readings arrive.",
              "Wählen Sie innerhalb von 2 Minuten VeetrAir. Beim Wechsel von USB öffnet sich die Auswahl direkt. Auf einem anderen Gerät wählen Sie Verbinden → Über Bluetooth suchen. Lassen Sie das Kabel bis zum Empfang der Daten angeschlossen.",
              "Kies binnen 2 minuten VeetrAir. Bij het overschakelen van USB opent de lijst vanzelf. Kies op een ander apparaat Verbinden → Zoeken via Bluetooth. Laat de kabel zitten tot de gegevens verschijnen.",
              "Sélectionnez VeetrAir dans les 2 minutes. Le passage depuis USB ouvre directement la liste. Sur un autre appareil, choisissez Connecter → Rechercher en Bluetooth. Gardez le câble branché jusqu’à réception des données.",
            )}
          </li>
          <li>
            {tr(
              "Do 60 sekund od připojení zadejte do systémového dialogu telefonu nebo počítače šestimístný PIN z displeje nebo z počítače připojeného přes USB.",
              "Within 60 seconds of connecting, enter the six-digit PIN from the display or a USB-connected computer in the system pairing dialog.",
              "Geben Sie innerhalb von 60 Sekunden nach dem Verbindungsaufbau die sechsstellige PIN vom Display oder USB-Computer im Kopplungsdialog des Systems ein.",
              "Voer binnen 60 seconden na verbinding de zes cijfers van het scherm of de USB-computer in het koppelvenster van het systeem in.",
              "Dans les 60 secondes suivant la connexion, saisissez dans la fenêtre système les six chiffres affichés sur l’écran ou le PC connecté par USB.",
            )}
          </li>
        </ol>
        <p>
          {tr(
            "Při párování přes USB se PIN zobrazí automaticky. V USB konzoli ho můžete vyžádat příkazem ",
"The USB session shows the PIN automatically. In a USB console, request it with ",
"Die PIN erscheint automatisch in der App. In der USB-Konsole verwenden Sie ",
"De pincode verschijnt automatisch in de app. Gebruik in de USB-console ",
"Le code s’affiche automatiquement dans l’application. Dans la console USB, utilisez ",
          )}
          <code>ble-pin</code>.
        </p>
        <p>
          {tr(
            "Systém může využít uložené klíče po dobu 30 dní od spárování. Připojením se lhůta neprodlužuje. Po vypršení nebo výpadku napájení zopakujte párování. V případě potřeby nejdřív odeberte VeetrAir v nastavení Bluetooth. Aplikace PIN neukládá.",
            "The system can reuse pairing keys for 30 days from pairing. Reconnecting does not extend this period. After expiry or a power outage, pair again. If needed, forget VeetrAir in Bluetooth settings first. The app never saves your PIN.",
            "Das System kann Kopplungsschlüssel ab der Kopplung 30 Tage lang wiederverwenden. Erneutes Verbinden verlängert diese Frist nicht. Koppeln Sie die Geräte nach Ablauf oder einem Stromausfall erneut. Entfernen Sie VeetrAir bei Bedarf zuerst aus den Bluetooth-Einstellungen. Die App speichert die PIN nie.",
            "Het systeem kan de sleutels 30 dagen vanaf de koppeling hergebruiken. Opnieuw verbinden verlengt die termijn niet. Koppel opnieuw na afloop of stroomuitval. Verwijder VeetrAir zo nodig eerst uit de Bluetooth-instellingen. De app bewaart nooit uw pincode.",
            "Le système peut réutiliser les clés pendant 30 jours à compter de l’association. Une reconnexion ne prolonge pas ce délai. Après expiration ou coupure, renouvelez l’association. Si nécessaire, oubliez d’abord VeetrAir dans les réglages Bluetooth. L’application ne conserve jamais votre code PIN.",
          )}
        </p>
        <p>
          {tr(
            "Po obnovení přehledu ve stejné kartě se aplikace pokusí obnovit poslední připojení. Pokud prohlížeč zařízení znovu nenabídne automaticky, vyberte ho přes Připojit. Při platném spárování nový PIN obvykle nepotřebujete.",
            "Reloading the overview in the same tab attempts to restore the previous connection. If the browser cannot retrieve the device automatically, select it via Connect. A valid pairing usually needs no new PIN.",
            "Beim Neuladen der Übersicht im selben Tab versucht die App, die Verbindung wiederherzustellen. Falls nötig, wählen Sie das Gerät über Verbinden aus. Bei gültiger Kopplung ist meist keine neue PIN nötig.",
            "Bij het vernieuwen van het overzicht in hetzelfde tabblad probeert de app opnieuw te verbinden. Kies zo nodig het apparaat via Verbinden. Bij een geldige koppeling is meestal geen nieuwe pincode nodig.",
            "En rechargeant l’aperçu dans le même onglet, l’application tente de rétablir la connexion. Si nécessaire, sélectionnez l’appareil via Connecter. Une association valide dispense généralement de saisir un nouveau code PIN.",
          )}
        </p>
      </section>
      <Compatibility detailed />
      <section>
        <h2>
          <Usb />
          {tr(
            "Připojení centrály",
            "Connect your controller",
            "Zentrale anschließen",
            "Centrale aansluiten",
            "Brancher le boîtier",
          )}
        </h2>
        <p>
          {tr(
            "Použijte datový kabel USB-C a Chrome na počítači. Zavřete ostatní sériové monitory. V záhlaví vyberte Připojit, poté USB a sériový port ESP. Nový firmware přenáší měření pokojů, procenta přívodu a odtahu i venkovní teplotu T1. Venkovní vlhkost vyžaduje samostatné čidlo. Starší verze posílají pouze souhrn.",
            "Use a USB-C data cable and desktop Chrome. Select Connect in the header, then USB and the ESP serial port. Close any other serial monitor first. Updated firmware reports room data, supply and extract percentages and outdoor temperature (T1) over USB. Outdoor humidity requires a separate sensor. Older versions only report the summary.",
            "Verwenden Sie ein USB-C-Datenkabel und Chrome auf dem Computer. Schließen Sie andere serielle Monitore. Wählen Sie oben „Verbinden“, dann USB und den seriellen ESP-Port. Aktuelle Firmware liefert über USB Raumdaten, Zu- und Abluftleistung in Prozent sowie die Außentemperatur (T1). Für die Außenluftfeuchte ist ein separater Sensor nötig. Ältere Versionen liefern nur die Übersicht.",
            "Gebruik een USB-C-datakabel en Chrome op uw computer. Sluit andere seriële monitors. Kies bovenaan Verbinden, dan USB en de seriële ESP-poort. Recente firmware geeft kamergegevens, toe- en afvoerpercentages en buitentemperatuur (T1) via USB door. Buitenluchtvochtigheid vereist een aparte sensor. Oudere versies geven alleen de samenvatting.",
            "Utilisez un câble USB-C de données et Chrome sur ordinateur. Fermez les autres moniteurs série. Choisissez Connecter puis USB et le port série ESP. Le micrologiciel récent transmet par USB les mesures par pièce, les pourcentages d’insufflation et d’extraction et la température extérieure (T1). L’humidité extérieure nécessite un capteur distinct. Les anciennes versions fournissent seulement le résumé.",
          )}
        </p>
        <p>
          {tr(
            "Samotné USB nenapájí SERV. Ověření na fyzické desce ještě neproběhlo.",
            "USB alone does not power SERV. Hardware validation is pending.",
            "USB allein versorgt SERV nicht mit Strom. Der Praxistest steht noch aus.",
            "USB alleen voedt SERV niet. De hardwaretest volgt nog.",
            "L’USB seul n’alimente pas SERV. La validation matérielle reste à faire.",
          )}
        </p>
      </section>
      <section>
        <h2>
          <ScanLine />
          {tr(
            "Párování zařízení Matter",
            "Pair a Matter device",
            "Matter-Gerät koppeln",
            "Matter-apparaat koppelen",
            "Associer un appareil Matter",
          )}
        </h2>
        <p>
          {tr(
            "Ukažte kameře QR kód Matter ze štítku zařízení. Veetr Air ho přečte přímo v prohlížeči a párovací kód za vás vyplní.",
            "Point your camera at the Matter QR code on the device. Veetr Air fills in the code automatically, right in your browser.",
            "Richten Sie die Kamera auf den Matter-QR-Code am Gerät. Veetr Air liest ihn direkt im Browser ein.",
            "Richt de camera op de Matter-QR-code. Veetr Air leest deze automatisch in uw browser.",
            "Visez le QR code Matter de l’appareil. Veetr Air le lit automatiquement dans le navigateur.",
          )}
        </p>
        <div className="pairGuide">
          <ol>
            <li>
              {tr(
                <>
                  V nabídce <strong>Přidat zařízení</strong> vyberte čidlo nebo
                  tlačítko, volné číslo a zadejte název místnosti.
                </>,
                <>
                  In <strong>Add device</strong>, choose a sensor or button,
                  pick a free number and enter the room name.
                </>,
                <>
                  Wählen Sie unter <strong>Gerät hinzufügen</strong> einen
                  Sensor oder Taster, eine freie Nummer und einen Raumnamen.
                </>,
                <>
                  Kies bij <strong>Apparaat toevoegen</strong> een sensor of
                  knop, een vrij nummer en een kamernaam.
                </>,
                <>
                  Dans <strong>Ajouter un appareil</strong>, choisissez un
                  capteur ou un bouton, un numéro libre et le nom de la pièce.
                </>,
              )}
            </li>
            <li>
              {tr(
                <>
                  Klikněte na <strong>Načíst QR kód</strong>, povolte kameru a
                  namiřte kód doprostřed rámečku. Můžete také vybrat fotku
                  štítku nebo zadat 11 číslic.
                </>,
                <>
                  Select <strong>Scan QR code</strong>, allow camera access and
                  center the code in the frame. You can also use a photo or type
                  the 11 digits.
                </>,
                <>
                  Wählen Sie <strong>QR-Code scannen</strong>, erlauben Sie den
                  Kamerazugriff und richten Sie den Code mittig aus. Alternativ
                  verwenden Sie ein Foto oder geben die 11 Ziffern ein.
                </>,
                <>
                  Kies <strong>QR-code scannen</strong>, geef cameratoegang en
                  plaats de code in het midden. Of kies een foto of voer de 11
                  cijfers in.
                </>,
                <>
                  Choisissez <strong>Scanner le QR code</strong>, autorisez la
                  caméra et centrez le code. Vous pouvez aussi utiliser une
                  photo ou saisir les 11 chiffres.
                </>,
              )}
            </li>
            <li>
              {tr(
                <>
                  Podržte <strong>PAIR</strong> na centrále jednu sekundu a
                  uvolněte ho před uplynutím tří sekund. Do dvou minut potvrďte
                  párování v aplikaci a vyčkejte na potvrzení centrály.
                </>,
                <>
                  Hold <strong>PAIR</strong> on the controller for one second
                  and release it. Confirm pairing in the app within two minutes
                  and wait for confirmation.
                </>,
                <>
                  Halten Sie <strong>PAIR</strong> an der Zentrale eine Sekunde
                  gedrückt und lassen Sie die Taste los. Bestätigen Sie die
                  Kopplung innerhalb von zwei Minuten in der App und warten Sie
                  auf die Rückmeldung.
                </>,
                <>
                  Houd <strong>PAIR</strong> één seconde ingedrukt en laat los.
                  Bevestig binnen twee minuten in de app en wacht op de
                  bevestiging.
                </>,
                <>
                  Maintenez <strong>PAIR</strong> une seconde puis relâchez.
                  Validez dans l’application sous deux minutes et attendez la
                  confirmation.
                </>,
              )}
            </li>
          </ol>
          <ScanPreview />
        </div>
        <p>
          {tr(
            "Po úspěšném spárování uloží podporovaný firmware název místnosti do centrály. Na jiném počítači se název načte přes USB. Se starším firmwarem se pole pro název nezobrazí. Staré názvy z prohlížeče se automaticky nepřenášejí.",
            "Compatible firmware saves the room name on the controller when pairing succeeds. Another computer reads it over USB. Older firmware hides the name field. Names from older browser versions are not imported automatically.",
            "Bei erfolgreicher Kopplung speichert die passende Firmware den Raumnamen auf der Zentrale. Andere Computer lesen ihn über USB aus. Ältere Firmware blendet das Namensfeld aus. Namen aus älteren Browserversionen werden nicht automatisch übernommen.",
            "Compatibele firmware bewaart de kamernaam na de koppeling op de centrale. Een andere computer leest die via USB. Oudere firmware verbergt het naamveld. Oude browsernamen worden niet automatisch overgenomen.",
            "Après l’association, le micrologiciel compatible conserve le nom de la pièce sur le boîtier. Un autre ordinateur peut le lire par USB. Les anciennes versions masquent le champ. Les noms enregistrés auparavant dans le navigateur ne sont pas importés automatiquement.",
          )}
        </p>
      </section>
      <section>
        <h2>
          <ChartLine />
          {tr(
            "Jak číst graf",
            "Read the chart",
            "Diagramme lesen",
            "Grafieken lezen",
            "Lire les graphiques",
          )}
        </h2>
        <p>
          {tr(
            "Maximum je nejvyšší z posledních hodnot v pokojích. Po třech minutách už měření neovlivní řízení větrání. Kliknutím na název místnosti nebo Exteriér zobrazíte či skryjete její měření. Posunem v grafu porovnáte údaje ve stejný čas. Grafy fungují bez Home Assistantu a ukazují až hodinu měření z aktuálního připojení. Po odpojení nebo obnovení stránky se hodnoty z paměti prohlížeče smažou.",
            "The maximum is the highest latest reading across rooms. After three minutes, readings no longer influence ventilation. Toggle rooms and the outdoor readings, then scrub across any chart to compare values at the same time. The app charts the last hour of this connection without Home Assistant. Disconnecting or reloading the page clears them from browser memory.",
            "Das Maximum ist der höchste aktuelle Messwert aller Räume. Nach drei Minuten beeinflussen Messwerte die Lüftung nicht mehr. Blenden Sie Räume und Außenwerte ein oder aus. Bewegen Sie den Zeiger über ein Diagramm, um zeitgleiche Werte zu vergleichen. Die App zeigt die letzte Stunde dieser Verbindung ohne Home Assistant. Beim Trennen oder Neuladen löscht der Browser diese Werte aus dem Arbeitsspeicher.",
            "Het maximum is de hoogste actuele kamerwaarde. Na drie minuten beïnvloedt een meting de ventilatie niet meer. Schakel kamers en buitenwaarden in of uit en beweeg over een grafiek om hetzelfde tijdstip te vergelijken. De app toont het laatste uur van deze verbinding zonder Home Assistant. Bij verbreken of herladen verdwijnen deze gegevens uit het browsergeheugen.",
            "Le maximum correspond à la plus haute mesure récente parmi les pièces. Après trois minutes, les valeurs ne pilotent plus la ventilation. Affichez ou masquez les pièces et l’extérieur puis parcourez une courbe pour comparer les valeurs au même instant. L’application affiche la dernière heure de connexion sans Home Assistant. Une déconnexion ou un rechargement efface ces données de la mémoire du navigateur.",
          )}
        </p>
        <p>
          {tr(
            "Připojením přes USB nastavíte hodiny centrály RC3. Za poslední den uchová záznam každou minutu, za 31 dní každých deset minut a za 12 let každou hodinu. Starší záznamy přečtete přes USB konzoli. Listování archivem v grafech je zatím dostupné v demu. Volitelně můžete připojit Home Assistant. S ukázkovou konfigurací načítá každých 30 sekund nejvyšší hodnotu CO₂ ze všech místností a stupeň větrání, i když je aplikace zavřená.",
            "Connect RC3 over USB to set its clock. The controller stores one snapshot per minute for 24 hours, every ten minutes for 31 days and every hour for 12 years. Use the USB console to read older records. Browsing the archive in charts is currently available in the demo only. Home Assistant is optional. The sample configuration polls for the highest CO₂ reading across rooms and the ventilation level every 30 seconds, even when the app is closed.",
            "Verbinden Sie die RC3 per USB, um die Uhr zu stellen. Die Zentrale speichert 24 Stunden lang Minutenwerte, 31 Tage lang Zehnminutenwerte und zwölf Jahre lang Stundenwerte. Ältere Einträge lesen Sie über die USB-Konsole aus. Das Archiv lässt sich derzeit nur in der Demo als Diagramm durchblättern. Home Assistant ist optional. Die Beispielkonfiguration fragt alle 30 Sekunden den höchsten CO₂-Wert und die Lüftungsstufe ab, auch bei geschlossener App.",
            "Verbind de RC3 via USB om de klok in te stellen. De centrale bewaart 24 uur lang minuutwaarden, 31 dagen lang tienminutenwaarden en twaalf jaar lang uurwaarden. Lees oudere gegevens via de USB-console. Alleen de demo toont het archief al in grafieken. Home Assistant is optioneel. De voorbeeldconfiguratie leest elke 30 seconden de hoogste CO₂-waarde en de ventilatiestand, ook met de app gesloten.",
            "Connectez le RC3 par USB pour régler son horloge. Il conserve une mesure par minute pendant 24 heures, toutes les dix minutes pendant 31 jours et par heure pendant douze ans. Lisez les archives via la console USB. Leur navigation graphique est limitée à la démo. Home Assistant reste facultatif. La configuration fournie relève le maximum de CO₂ et la vitesse toutes les 30 secondes, même quand l’application est fermée.",
          )}
        </p>
      </section>
      <section>
        <h2>
          <House />
          Home Assistant
        </h2>
        <p>
          {tr(
            "Připojte centrálu s firmwarem 6 nebo novějším přes USB a otevřete Přehled → Klíč místního API. Pro ovládání zaškrtněte „Povolit novému klíči ovládání větrání“. Podržte PAIR na sekundu, pusťte ho a vytvořte klíč. Do minuty uložte soubor veetr-air.json. Obsahuje tajný klíč a otisk certifikátu.",
            "Connect the controller (firmware 6 or later) over USB and open Overview → Local API key. For fan control, enable “Allow the new key to control ventilation”. Hold PAIR for one second, release it and create a key. Save veetr-air.json within one minute. It contains a secret key and the certificate fingerprint.",
            "Verbinden Sie die Zentrale ab Firmware 6 per USB und öffnen Sie „Übersicht“ → „Lokaler API-Schlüssel“. Aktivieren Sie für die Lüftersteuerung „Lüftung mit dem neuen Schlüssel steuern“. Halten Sie PAIR eine Sekunde gedrückt, lassen Sie los und erstellen Sie den Schlüssel. Speichern Sie veetr-air.json innerhalb einer Minute. Die Datei enthält den geheimen Schlüssel und den Fingerabdruck des Zertifikats.",
            "Verbind de centrale vanaf firmware 6 via USB en open Overzicht → Lokale API-sleutel. Kies voor bediening ‘Ventilatie bedienen met de nieuwe sleutel’. Houd PAIR één seconde ingedrukt, laat los en maak een sleutel. Bewaar veetr-air.json binnen één minuut. Dit bestand bevat de geheime sleutel en de certificaatvingerafdruk.",
            "Connectez le boîtier par USB (micrologiciel 6 ou supérieur), puis ouvrez Aperçu → Clé API locale. Pour le pilotage, cochez « Autoriser la nouvelle clé à piloter la ventilation ». Maintenez PAIR une seconde, relâchez et créez la clé. Enregistrez veetr-air.json dans la minute. Ce fichier contient la clé secrète et l’empreinte du certificat.",
          )}
        </p>
        <p>
          {tr(
            "Centrála používá jeden klíč. Vygenerování nového zachová oprávnění a zneplatní původní klíč. Nový soubor vložte i do Home Assistantu. Pokud starší firmware výměnu nenabízí, klíč nejdřív odvolejte. Thumbtroller síťové API nemá.",
            "Use one key. Generating a replacement preserves permissions and invalidates the old key. Replace the file in Home Assistant too. If older firmware lacks rotation, revoke the existing key first. Thumbtroller has no network API.",
            "Verwenden Sie einen Schlüssel. Ein neuer Schlüssel übernimmt die Rechte und ersetzt den bisherigen. Tauschen Sie auch die Datei in Home Assistant aus. Bei älterer Firmware ohne Schlüsseltausch widerrufen Sie zuerst den alten Schlüssel. Thumbtroller hat keine Netzwerk-API.",
            "Gebruik één sleutel. Een nieuwe sleutel behoudt de rechten en maakt de oude ongeldig. Vervang ook het bestand in Home Assistant. Trek bij oudere firmware zonder vervangingsfunctie eerst de oude sleutel in. Thumbtroller heeft geen netwerk-API.",
            "Utilisez une seule clé. Son remplacement conserve les droits et invalide l’ancienne clé. Remplacez aussi le fichier dans Home Assistant. Si le micrologiciel ne permet pas le remplacement, révoquez d’abord la clé. Thumbtroller ne dispose pas d’API réseau.",
          )}
        </p>
        <p>
          {tr(
            "Soubory veetr-air.json a air_client.py uložte v Home Assistantu do /config a omezte k nim přístup. V ukázce YAML nahraďte 192.0.2.1 místní adresou centrály. Nastavení přidejte do configuration.yaml a před restartem ho zkontrolujte. Skript před odesláním klíče přes HTTPS ověří certifikát. API ponechte v domácí síti.",
            "Place veetr-air.json and air_client.py in Home Assistant’s /config directory. Restrict access to the files. Replace 192.0.2.1 in the YAML with the controller’s LAN address and merge it into configuration.yaml. Validate before restarting. The script checks the certificate before sending the key over HTTPS. Keep the API on your LAN.",
            "Legen Sie veetr-air.json und air_client.py im Verzeichnis /config von Home Assistant ab. Beschränken Sie den Dateizugriff. Ersetzen Sie 192.0.2.1 im YAML-Beispiel durch die LAN-Adresse der Zentrale und übernehmen Sie die Einstellungen in configuration.yaml. Prüfen Sie die Konfiguration vor dem Neustart. Das Skript prüft das Zertifikat, bevor es den Schlüssel per HTTPS sendet. Nutzen Sie die API nur im Heimnetz.",
            "Zet veetr-air.json en air_client.py in /config van Home Assistant. Beperk de bestandstoegang. Vervang 192.0.2.1 in de YAML door het LAN-adres van de centrale en voeg de instellingen toe aan configuration.yaml. Controleer ze voor de herstart. Het script controleert het certificaat voor verzending van de sleutel via HTTPS. Gebruik de API alleen op uw LAN.",
            "Placez veetr-air.json et air_client.py dans /config de Home Assistant. Limitez leur accès. Remplacez 192.0.2.1 par l’adresse locale du boîtier dans le YAML et intégrez les paramètres à configuration.yaml. Validez avant de redémarrer. Le script vérifie le certificat avant d’envoyer la clé par HTTPS. Réservez l’API au réseau local.",
          )}
        </p>
        <p>
          {tr(
            "V automatickém režimu nastaví akce shell_command.veetr_air_fan_2 na 15 minut minimálně druhý stupeň. Číslo můžete změnit na 1 nebo 3. Akcí shell_command.veetr_air_fan_auto požadavek zrušíte. Podle CO₂ může centrála větrat i silněji.",
            "In automatic mode, run shell_command.veetr_air_fan_2 to request at least level 2 for 15 minutes. Use 1 or 3 for other levels, or shell_command.veetr_air_fan_auto to cancel. CO₂ demand can raise the level above the minimum.",
            "Mit shell_command.veetr_air_fan_2 fordern Sie im Automatikbetrieb für 15 Minuten mindestens Stufe 2 an. Verwenden Sie für andere Stufen 1 oder 3. Mit shell_command.veetr_air_fan_auto beenden Sie die Anforderung. Bei erhöhtem CO₂-Wert kann die Automatik eine höhere Stufe wählen.",
            "Vraag in de automatische modus met shell_command.veetr_air_fan_2 minimaal stand 2 aan gedurende 15 minuten. Kies 1 of 3 voor andere standen of shell_command.veetr_air_fan_auto om te annuleren. De CO₂-regeling kan een hogere stand kiezen.",
            "En mode automatique, shell_command.veetr_air_fan_2 impose au moins la vitesse 2 pendant 15 minutes. Utilisez 1 ou 3 pour les autres vitesses ou shell_command.veetr_air_fan_auto pour annuler. Le CO₂ peut entraîner une vitesse supérieure.",
          )}
        </p>
        <div className="files">
          <a href="/build/home-assistant.yaml" download>
            Home Assistant YAML ↓
          </a>{" "}
          <a href="/build/air_client.py" download>
            air_client.py ↓
          </a>
          <ExternalLink href="https://www.home-assistant.io/integrations/command_line/">
            Command Line ↗
          </ExternalLink>
        </div>
      </section>
      {(
        [
          [
            CodeXml,
            tr(
              "Otevřený kód",
              "Open source, yours to change",
              "Offener Quellcode",
              "Open source, zelf aan te passen",
              "Un code ouvert et adaptable",
            ),
            tr(
              "Na GitHubu si ověříte, jak aplikace pracuje s daty. Díky licenci MIT můžete přidat grafy či upozornění sami nebo s pomocí programovacího agenta.",
              "Check how the app handles your data on GitHub. Under the MIT licence you can add charts and alerts yourself or with a coding agent.",
              "Auf GitHub sehen Sie, wie die App Ihre Daten verarbeitet. Dank der MIT-Lizenz können Sie selbst oder mit einem KI-Assistenten Diagramme und Benachrichtigungen ergänzen.",
              "Bekijk op GitHub hoe de app uw gegevens verwerkt. Met de MIT-licentie kunt u zelf of met een programmeerassistent grafieken en meldingen toevoegen.",
              "Consultez sur GitHub le traitement de vos données. La licence MIT permet d’ajouter des graphiques et des alertes, seul ou avec un assistant de programmation.",
            ),
            "https://github.com/veetrlabs/veetr-air",
            tr(
              "Zdrojový kód",
              "Source code",
              "Quellcode",
              "Broncode",
              "Code source",
            ),
          ],
          [
            Server,
            tr(
              "Na vlastní doméně i lokálně",
              "Host it yourself",
              "Selbst hosten",
              "Zelf hosten",
              "Hébergez l’application",
            ),
            tr(
              "Chcete mít pod kontrolou i verzi kódu, kterou používáte? Stáhněte si ji a spusťte na svém počítači nebo na vlastní doméně přes HTTPS.",
              "Want control over the exact code you run? Download a copy, review it and run it locally or on your own domain over HTTPS.",
              "Sie möchten genau wissen, welcher Code bei Ihnen läuft? Laden Sie eine Kopie herunter, prüfen Sie sie und betreiben Sie die App lokal oder per HTTPS unter Ihrer eigenen Domain.",
              "Wilt u weten welke code u draait? Download een kopie, controleer die en draai de app lokaal of via HTTPS op uw eigen domein.",
              "Vous souhaitez contrôler le code exécuté ? Téléchargez une copie, vérifiez-la et lancez-la en local ou sur votre domaine en HTTPS.",
            ),
            "https://github.com/veetrlabs/veetr-air/blob/main/docs/development.md#development",
            tr(
              "Jak na vlastní provoz",
              "Run locally",
              "Lokal ausführen",
              "Lokaal draaien",
              "Exécuter en local",
            ),
          ],
        ] as const
      ).map(([Glyph, title, body, href, action]) => {
        return (
          <section key={title}>
            <Glyph />
            <h2>{title}</h2>
            <p>{body}</p>
            <ExternalLink href={href}>{action} ↗</ExternalLink>
          </section>
        );
      })}{" "}
      <section>
        <h2>
          <Radio />
          {tr(
            "Hardware a doklady",
            "Hardware and evidence",
            "Hardware und Nachweise",
            "Hardware en documentatie",
            "Matériel et justificatifs",
          )}
        </h2>
        <p>
          {tr(
            "Centrála je vývojový prototyp. Doklady k součástkám neprokazují shodu celého výrobku. Zbývá ověřit externí anténu, EMC a možnosti napájení z rozhraní SERV.",
            "The controller is an engineering prototype. Component documents do not establish conformity of the assembled product. The external antenna, EMC and SERV power limits still need verification.",
            "Die Zentrale ist ein Prototyp. Die Nachweise einzelner Bauteile belegen keine Konformität des Gesamtprodukts. Externe Antenne, EMV und Stromgrenzen am SERV-Anschluss müssen noch geprüft werden.",
            "De centrale is een prototype. Documenten van onderdelen bewijzen geen conformiteit van het eindproduct. Externe antenne, EMC en SERV-stroomlimieten moeten nog worden gecontroleerd.",
            "Le boîtier est un prototype. Les documents des composants ne prouvent pas la conformité du produit assemblé. L’antenne externe, la CEM et le courant admissible sur SERV restent à vérifier.",
          )}
        </p>
        <ExternalLink href={evidence}>
          {tr(
            "Doklady na GitHubu",
            "View evidence on GitHub",
            "Nachweise auf GitHub ansehen",
            "Documenten op GitHub",
            "Justificatifs sur GitHub",
          )}{" "}
          <ArrowUpRight />
        </ExternalLink>
      </section>
    </div>
  );
}
