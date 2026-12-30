import { ExternalLink } from "../pwa/ExternalLink";
import { ScanPreview } from "./ScanPreview";
import { Equipment } from "./Equipment";
import { Project, contactUrl, type FormConsent } from "./Project";
import { useRef, useState } from "react";
import { Fan, Maximize2, X } from "lucide-react";
import {
  Bluetooth,
  ArrowRight,
  Cpu,
  Layers,
  CloudOff,
  RefreshCw,
  Moon,
  MonitorSmartphone,
  ShieldCheck,
  LockKeyhole,
  BadgeCheck,
  Factory,
  UserRoundCheck,
  History,
  CodeXml,
  Server,
  House,
  ArrowUpRight,
  CirclePlay,
  Radio,
  FileCheck2,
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

function NightPreview() {
  const { en } = useLang();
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
          {en ? "Bedroom" : "Ložnice"}
        </span>
        <time>{time}</time>
      </figcaption>
      <div className="reading">
        {night[index]} <span>ppm CO₂</span>
        <span className="fanReading">
          <Fan /> {en ? "Ventilation" : "Větrání"} <b>{fanAt(index)} %</b>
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
          aria-label={en ? "Time of night" : "Čas během noci"}
          aria-valuetext={
            time +
            ", " +
            night[index] +
            " ppm CO₂, " +
            (en ? "ventilation " : "větrání ") +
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
          {en
            ? "Example · At 00:15, ventilation rose from 28% to 93%"
            : "Příklad · V 00:15 se větrání zvýšilo z 28 % na 93 %"}
        </span>
      </div>
    </figure>
  );
}
function EnclosureGallery() {
  const { en } = useLang();
  const modal = useRef<HTMLDialogElement>(null);
  const [selected, select] = useState(0);
  const views = [
    {
      src: "/build/air-closed.webp",
      label: en ? "Closed enclosure" : "Zavřená krabička",
      alt: en
        ? "Veetr Air with e-paper display and external antenna"
        : "Veetr Air s e-paper displejem a externí anténou",
    },
    {
      src: "/build/air-open.webp",
      label: en ? "Inside the controller" : "Otevřená krabička",
      alt: en
        ? "Hinged lid open with the display mounted over the board and a coaxial cable to the SMA connector"
        : "Odklopené víko, displej nad deskou a koaxiální kabel ke konektoru SMA",
    },
    {
      src: "/build/air-bottom.webp",
      label: en ? "Cable exits" : "Vývody kabelů",
      alt: en
        ? "Three removable covers in the base and an external SMA connector"
        : "Tři vyřezávací záslepky ve dně a vnější konektor SMA",
    },
  ];
  return (
    <section className="caseGallery">
      <div className="edition">
        {en ? "Veetr Air · 3D preview" : "Veetr Air · 3D náhled"}
      </div>
      <h2>{en ? "A closer look at the controller" : "Centrála zblízka"}</h2>
      <div className="caseViews">
        {views.map((view, i) => (
          <button
            key={view.src}
            aria-haspopup="dialog"
            aria-label={(en ? "Enlarge – " : "Zvětšit – ") + view.label}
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
        {en
          ? "Route USB-C, Ethernet and SERV cables through the base with compact right-angle plugs, or out the side. Cut the four small tabs on each cover you need. The external SMA connector lets you reposition the antenna with an extension cable. The renders show a proposed design and sample readings."
          : "Kabely USB-C, LAN a SERV můžete vést dnem s kompaktními úhlovými koncovkami nebo bokem. U každé potřebné záslepky stačí přeříznout čtyři tenké můstky. Díky vnějšímu konektoru SMA můžete anténu přes prodlužovací kabel umístit tam, kde je lepší signál. Náhledy ukazují návrh krabičky a ukázková měření."}
      </p>
      <h3>
        {en ? "On the e-paper display" : "Co uvidíte na e-paper displeji"}
      </h3>
      <div className="panelShots">
        {[
          [
            "overview",
            en ? "Home overview" : "Přehled domu",
            en
              ? "See which room has the highest CO₂, the outdoor temperature and the ventilation level."
              : "Nejvyšší CO₂ a číslo příslušného čidla, venkovní teplota a stupeň větrání.",
          ],
          [
            "room",
            en ? "Room details" : "Detail místnosti",
            en
              ? "Press briefly to cycle through sensors. See CO₂, temperature, humidity and PM2.5 in µg/m³."
              : "Krátkým stiskem přepínáte čidla. Uvidíte CO₂, teplotu, vlhkost a PM2,5 v µg/m³.",
          ],
          [
            "bluetooth",
            en ? "Bluetooth pairing" : "Párování přes Bluetooth",
            en
              ? "The controller generates a new PIN each time you pair. Use the code on your own display."
              : "Při každém párování centrála vygeneruje nový PIN. Opište kód ze svého displeje.",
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
                  {en ? "How to pair" : "Jak spárovat centrálu"} <ArrowRight />
                </a>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      <small>
        {en
          ? "Rendered by the firmware using sample data. The physical display still needs testing."
          : "Snímky vytvořil firmware z ukázkových dat. Zobrazení na fyzickém displeji ještě ověříme."}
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
            aria-label={en ? "Close" : "Zavřít"}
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
  const { en } = useLang();
  return (
    <section className="compatibility">
      <div className="edition">
        {en
          ? "Ventilation unit compatibility"
          : "Kompatibilita rekuperačních jednotek"}
      </div>
      <h2>Zehnder ComfoAir 180</h2>
      <p>
        {en
          ? "Veetr Air is designed for the SERV port on this model. Power and control have not yet been verified on hardware."
          : "Veetr Air jsme navrhli pro konektor SERV této jednotky. Napájení a řízení zatím nejsou ověřené na fyzické desce."}
      </p>
      <dl>
        <div>
          <dt>{en ? "Potential matches" : "K ověření"}</dt>
          <dd>
            ComfoAir 160, 200, 350, 500, 550 · ComfoD 300, 350, 450, 550 · WHR
            930, 950
            <p>
              {en
                ? "Only versions with RS-232 and the older ComfoAir protocol are candidates. We haven’t verified them with Veetr Air yet. Cabling and power requirements may vary."
                : "V úvahu připadají jen varianty s rozhraním RS-232 a starším protokolem ComfoAir. S Veetr Air jsme je zatím neověřili. Kabel i napájení se mohou lišit."}
            </p>
          </dd>
        </div>
      </dl>
      <p className="supportUnit">
        {en
          ? "Have a different unit? We may be able to support it in the future with an external adapter or a modified controller board."
          : "Máte jinou jednotku? Podporu dalších modelů bychom mohli časem přidat pomocí externího převodníku nebo úpravou desky centrály."}{" "}
        <ExternalLink href={contactUrl}>
          {en ? "Contact us" : "Napište nám"} ↗
        </ExternalLink>{" "}
        {en
          ? "Please include the manufacturer and exact model from the label."
          : "Uveďte prosím výrobce a přesné označení modelu ze štítku."}
      </p>
      <details open={detailed || undefined}>
        <summary>
          {en ? "What to check before connecting" : "Co ověřit před připojením"}
        </summary>
        <p>
          {en
            ? "Check the full model name on the label. ComfoAir 350 and Q350 use different interfaces. Use the service manual for your control board to check the pinout, RS-232 signal levels and permitted current at 12 V."
            : "Ověřte celý název na štítku. ComfoAir 350 a Q350 mají různá rozhraní. V servisní dokumentaci své řídicí desky zkontrolujte zapojení pinů, úrovně RS-232 a povolený odběr z 12 V."}
        </p>
        <p>
          {en
            ? "Do not power Veetr Air from SERV until you verify its current limit. Do not connect the controller’s transmitter in parallel with ComfoSense."
            : "Dokud neověříte proudový limit konektoru SERV, nenapájejte z něj Veetr Air. Vysílač centrály nepřipojujte paralelně k ovladači ComfoSense."}
        </p>
        {detailed && (
          <>
            <p>
              <ExternalLink href="https://zehnder.hu/wp-content/uploads/2023/05/40010843-1217-zw-zw-A4-ComfoAir180-Installer-Zehnder-General_EN-1.pdf#page=10">
                {en
                  ? "ComfoAir 180 wiring diagram (PDF, p. 10)"
                  : "Schéma zapojení ComfoAir 180 (PDF, str. 10)"}{" "}
                ↗
              </ExternalLink>{" "}
              {en
                ? "shows the SERV connector on the control board. The current limit still needs separate verification."
                : "ukazuje, kde na desce najdete konektor SERV. Proudový limit je potřeba ověřit zvlášť."}
            </p>
            <h3>
              {en
                ? "How Veetr Air communicates with the unit"
                : "Jak Veetr Air komunikuje s jednotkou"}
            </h3>
            <p>
              {en
                ? "Veetr Air handles RS-232 directly in its firmware. It starts in listen mode at 9,600 baud. Before enabling control, verify the fan status response (0x00CD → 0x00CE) and the speed command (0x0099) for your model."
                : "Veetr Air komunikuje přes RS-232 vlastním firmwarem. Ve výchozím režimu jen naslouchá při 9 600 Bd. Před povolením řízení ověřte u svého modelu odpověď na dotaz na stav ventilátorů (0x00CD → 0x00CE) a význam povelu pro změnu stupně (0x0099)."}
            </p>
            <p>
              {en
                ? "For comparison, these projects show two other ways to read ComfoAir data. Veetr Air runs independently of both."
                : "Pro srovnání uvádíme dva další způsoby čtení dat z ComfoAir. Veetr Air funguje samostatně, žádný z těchto projektů nemusíte instalovat."}
            </p>
            <ul>
              <li>
                <ExternalLink href="https://github.com/wichers/esphome-comfoair">
                  ESPHome ComfoAir ↗
                </ExternalLink>{" "}
                {en
                  ? "shows how ESPHome reads sensors and controls fan speed."
                  : "ukazuje, jak v ESPHome číst hodnoty čidel a měnit stupeň větrání."}
              </li>
              <li>
                <ExternalLink href="https://github.com/adorobis/hacomfoairmqtt">
                  hacomfoairmqtt ↗
                </ExternalLink>{" "}
                {en
                  ? "sends ComfoAir 350 data to Home Assistant over MQTT. Veetr Air uses a local REST endpoint."
                  : "předává údaje z ComfoAir 350 do Home Assistantu přes MQTT. Veetr Air k tomu používá místní rozhraní REST."}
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
  const { en } = useLang();
  return (
    <div className="landing">
      <div className="intro">
        <div className="pitch">
          <div className="edition">
            <span />
            Veetr Air ·{" "}
            {en
              ? "Open-source ventilation controller"
              : "Chytré větrání s otevřeným kódem"}
          </div>
          <h1>
            {en ? "Your existing unit." : "Vaše rekuperace."}
            <br />
            <em>{en ? "Smarter ventilation." : "Nově chytrá."}</em>
          </h1>
          <p>
            {en
              ? "Veetr Air is an add-on controller for compatible heat recovery ventilation units. Pair it with IKEA ALPSTUGA sensors and it automatically adjusts airflow based on CO₂ levels in each room, so you only ventilate as much as needed."
              : "Veetr Air je malá centrála pro vaši stávající rekuperační jednotku. Připojte čidla IKEA ALPSTUGA a větrejte podle skutečné potřeby. Centrála podle hladiny CO₂ v místnostech automaticky upraví výkon, takže nevětráte zbytečně."}
          </p>
          <div className="actions">
            <button
              className="primary"
              onClick={() => {
                const card = document.getElementById("preorders");
                card?.focus({ preventScroll: true });
                card?.scrollIntoView({ block: "center" });
              }}
            >
              {en ? "I’m interested" : "Mám zájem"} <ArrowRight />
            </button>
            <button
              onClick={() =>
                document.getElementById("savings")?.scrollIntoView()
              }
            >
              {en ? "Estimate savings" : "Spočítat úsporu"}
            </button>
            <button onClick={demo}>
              <CirclePlay />
              {en ? "Try the demo" : "Vyzkoušet demo"}
            </button>
          </div>
          <p className="noInstall">
            {en
              ? "Runs in your browser. No installation or registration."
              : "Přímo v prohlížeči. Bez instalace a registrace."}
          </p>
        </div>
        <NightPreview />
      </div>
      <EnclosureGallery />
      <Compatibility />
      <Equipment />
      <section className="localPwa">
        <MonitorSmartphone aria-hidden="true" />
        <div>
          <h2>{en ? "Control from your browser" : "Ovládání v prohlížeči"}</h2>
          <p>
            {en
              ? "Check room readings and boost ventilation for 15, 30 or 60 minutes over Bluetooth in a compatible browser. End the boost early with a tap. Use USB to pair sensors and name rooms."
              : "Přes Bluetooth si v kompatibilním prohlížeči prohlédnete měření z pokojů a zesílíte větrání na 15, 30 nebo 60 minut. Jedním klepnutím ho můžete vrátit do automatiky i dřív. Čidla spárujete a místnosti pojmenujete přes USB."}
          </p>
        </div>
        <button onClick={docs}>
          {en ? "Connection guide" : "Jak připojit centrálu"}
        </button>
      </section>
      <div className="reasons">
        <article>
          <Cpu />
          <h2>{en ? "Start with the controller" : "Centrála i bez čidel"}</h2>
          <p>
            {en
              ? "Connect Veetr Air to a compatible unit and track fan levels in Home Assistant. You can see when ventilation kicks up and how long it stays high, even without room sensors."
              : "Připojte Veetr Air ke kompatibilní jednotce a sledujte stupeň větrání v Home Assistantu. I bez pokojových čidel uvidíte, kdy jednotka zvýšila výkon a jak dlouho tak běžela."}
          </p>
        </article>
        <article>
          <Layers />
          <h2>{en ? "Expand at your own pace" : "Sestava podle vás"}</h2>
          <p>
            {en
              ? "Start with one CO₂ sensor in the bedroom. Add a bathroom button or sensors in the children’s rooms as your needs and budget change."
              : "Začněte třeba jedním čidlem CO₂ v ložnici. Tlačítko do koupelny nebo čidla do dětských pokojů přidáte podle potřeby a rozpočtu."}
          </p>
        </article>
        <article>
          <CloudOff />
          <h2>
            {en
              ? "No internet or cloud required"
              : "Bez internetu i bez cloudu"}
          </h2>
          <p>
            {en
              ? "You can block internet access for the controller and it will still adjust ventilation using local Thread sensors. Keep it on a trusted network. Home Assistant reads measurements over HTTP without a password or encryption."
              : "Centrále můžete na routeru zablokovat přístup k internetu. Větrání dál řídí podle čidel v místní síti Thread. Používejte důvěryhodnou domácí síť. Home Assistant čte měření přes HTTP bez hesla a šifrování."}
          </p>
        </article>
        {(
          [
            [
              LockKeyhole,
              en ? "Bluetooth access with a PIN" : "Přístup přes Bluetooth",
              en
                ? "Bluetooth range alone doesn’t grant control. Hold PAIR on the controller for three seconds, then enter the new six-digit PIN. The app never saves the PIN. Adding sensors requires USB."
                : "K ovládání nestačí být v dosahu Bluetooth. Na centrále podržíte tlačítko PAIR tři sekundy a párování potvrdíte novým šestimístným PINem. Aplikace PIN neukládá. Čidla přidáváte přes USB.",
            ],
            [
              BadgeCheck,
              en ? "Security comes first" : "Bezpečnost na prvním místě",
              en
                ? "You can control ventilation offline. Instead of a shared default password, Bluetooth uses a fresh PIN for each pairing and encrypts the connection. The controller checks the digital signature and integrity of every firmware update delivered over the network."
                : "Větrání můžete ovládat i bez internetu. Místo společného továrního hesla používá Bluetooth při každém párování nový PIN. Spojení je šifrované. U aktualizací firmwaru ze sítě centrála kontroluje digitální podpis i neporušenost souboru.",
              "https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act",
              en ? "About the CRA" : "Více o CRA",
            ],
            [
              Factory,
              en ? "Designed and assembled in the EU" : "Vývoj a montáž v EU",
              en
                ? "We develop Veetr Air in Czechia, from the circuit board to the firmware and app. We’ll also assemble and test each controller here before shipping."
                : "Veetr Air vyvíjíme v Česku. Navrhujeme tu desku, píšeme firmware i aplikaci. Každou centrálu tu také sestavíme a před odesláním otestujeme.",
            ],
            [
              ShieldCheck,
              en ? "Privacy first" : "Soukromí na prvním místě",
              en
                ? "Your browser reads pairing codes on your device. The app never sends your readings, room names or pairing codes to Veetr or a cloud service."
                : "Párovací kódy čte prohlížeč přímo na vašem zařízení. Měření, názvy pokojů ani párovací kódy aplikace neposílá do Veetr ani do cloudu.",
            ],
            [
              UserRoundCheck,
              en ? "No account needed" : "Bez účtu a hesla",
              en
                ? "Connect the controller and start using the app without sharing your email. The contact and newsletter forms appear only with your consent."
                : "Připojte centrálu a začněte bez registrace. E-mail nepotřebujete. Kontaktní formulář a přihlášení k novinkám se zobrazí jen s vaším souhlasem.",
            ],
            [
              History,
              en
                ? "Readings stay in browser memory"
                : "Měření jen v paměti prohlížeče",
              en
                ? "Your phone or computer keeps up to an hour of readings for the chart. Disconnecting or reloading the page clears them. The browser keeps your language, currency, theme and app files for offline use."
                : "Telefon nebo počítač uchovává pro graf až hodinu měření. Po odpojení nebo obnovení stránky se hodnoty smažou. Prohlížeč si pamatuje jazyk, měnu, vzhled a soubory aplikace pro offline použití.",
            ],
            [
              CodeXml,
              en ? "Open source, yours to change" : "Otevřený kód",
              en
                ? "Check how the app handles your data on GitHub. Under the MIT licence you can add charts and alerts yourself or with a coding agent."
                : "Na GitHubu si ověříte, jak aplikace pracuje s daty. Díky licenci MIT můžete přidat grafy či upozornění sami nebo s pomocí programovacího agenta.",
              "https://github.com/veetrlabs/veetr-air",
              en ? "Source code" : "Zdrojový kód",
            ],
            [
              Server,
              en ? "Host it yourself" : "Na vlastní doméně i lokálně",
              en
                ? "Want control over the exact code you run? Download a copy, review it and run it locally or on your own domain over HTTPS."
                : "Chcete mít pod kontrolou i verzi kódu, kterou používáte? Stáhněte si ji a spusťte na svém počítači nebo na vlastní doméně přes HTTPS.",
              "https://github.com/veetrlabs/veetr-air/blob/main/docs/development.md#development",
              en ? "Run locally" : "Jak na vlastní provoz",
            ],
            [
              House,
              "Home Assistant",
              en
                ? "Optionally connect Home Assistant to track the highest CO₂ reading across rooms and fan levels over weeks or months. Build your own automations, like an alert if high CO₂ persists for 30 minutes."
                : "S Home Assistantem můžete dlouhodobě sledovat nejvyšší hodnotu CO₂ z pokojů i stupeň větrání. Vytvořte si vlastní automatizace. Třeba upozornění, když CO₂ zůstane půl hodiny nad zvolenou hranicí.",
              "/build/home-assistant.yaml",
              en ? "Sample YAML" : "Ukázka YAML",
            ],
          ] as const
        ).map(([Glyph, title, body, href, action]) => {
          return (
            <article key={title}>
              <Glyph />
              <h2>{title}</h2>
              <p>{body}</p>
              {href &&
                (href.startsWith("/") ? (
                  <a href={href} download>
                    {action} ↓
                  </a>
                ) : (
                  <ExternalLink href={href}>{action} ↗</ExternalLink>
                ))}
            </article>
          );
        })}
        <article className="otaAir">
          <RefreshCw aria-hidden="true" />
          <div>
            <h2>{en ? "Firmware updates over the local network (OTA)" : "Aktualizace firmwaru po domácí síti (OTA)"}</h2>
            <p>
              {en
                ? "Veetr Air will keep improving after installation. Our team and the open-source community can contribute fixes and new features. You can install signed updates over your home network without opening the case or connecting a USB cable."
                : "Veetr Air se bude zlepšovat i po instalaci. Na opravách a nových funkcích se vedle našeho týmu může podílet i open-source komunita. Podepsané aktualizace nahrajete po domácí síti bez otevírání krabičky a připojování USB kabelu."}
            </p>
          </div>
        </article>
      </div>
      <Project formConsent={formConsent} />
      <div className="evidence">
        <FileCheck2 />
        <div>
          <h2>
            {en ? "What’s inside the controller?" : "Co je uvnitř centrály?"}
          </h2>
          <p>
            {en
              ? "Explore the components, manufacturer evidence and open checks for hardware."
              : "Projděte si součástky, podklady výrobců a otevřené otázky k hardwaru."}
          </p>
        </div>
        <ExternalLink href={evidence}>
          {en ? "Component records" : "Doklady součástek"} <ArrowUpRight />
        </ExternalLink>
      </div>
    </div>
  );
}
export function Guide({ demo }: { demo?: () => void }) {
  const { en } = useLang();
  return (
    <div className="guide">
      <div className="edition">Veetr Air</div>
      <h1>{en ? "Documentation" : "Dokumentace"}</h1>
      <section>
        <h2>
          <CirclePlay />
          {en ? "Explore without hardware" : "Vyzkoušení bez hardwaru"}
        </h2>
        <p>
          {en
            ? "The demo simulates six rooms and a bathroom button. Change the fan level or try a timed boost. Demo controls never send commands to a real unit."
            : "Demo simuluje šest místností a tlačítko na WC. Změňte stupeň větrání nebo vyzkoušejte časované zesílení. Ovládání v demu neposílá příkazy skutečné jednotce."}
        </p>
        {demo && (
          <button onClick={demo}>
            {en ? "Try the demo" : "Vyzkoušet demo"}
            <ArrowRight />
          </button>
        )}
      </section>
      <section className="bluetoothGuide">
        <h2>
          <Bluetooth />
          {en
            ? "Pair your phone or computer via Bluetooth"
            : "Párování telefonu nebo počítače přes Bluetooth"}
        </h2>
        <p>
          {en
            ? "The PIN confirms you have access to the controller before you can read measurements or control ventilation. The controller generates a new code for every pairing."
            : "PIN ověřuje, že máte k centrále přístup. Teprve potom můžete číst měření a ovládat větrání. Pro každé párování centrála vygeneruje nový kód."}
        </p>
        <ol>
          <li>
            {en
              ? "Once the controller has started, hold PAIR for 3 seconds, then release it."
              : "Po spuštění centrály podržte tlačítko PAIR 3 sekundy a uvolněte ho."}
          </li>
          <li>
            {en
              ? "In a browser with Web Bluetooth, choose Connect → Find via Bluetooth. Select VeetrAir within 2 minutes."
              : "V prohlížeči s podporou Web Bluetooth zvolte Připojit → Vyhledat přes Bluetooth. Do 2 minut vyberte VeetrAir."}
          </li>
          <li>
            {en
              ? "Within 60 seconds of connecting, enter the six digits from your controller’s display in the system pairing dialog."
              : "Do 60 sekund od připojení zadejte do systémového dialogu telefonu nebo počítače šest číslic z displeje své centrály."}
          </li>
        </ol>
        <p>
          {en
            ? "No display? While the system asks for the PIN, run "
            : "Nemáte displej? Když systém požádá o PIN, zadejte v USB konzoli centrály příkaz "}
          <code>ble-pin</code>
          {en ? " in the controller’s USB console." : "."}
        </p>
        <p>
          {en
            ? "The app never stores the PIN. A session lasts up to 30 minutes. Repeat the steps to reconnect. Boost requires automatic mode, a connected ventilation unit and fresh CO₂ readings. To add sensors and buttons, use Matter pairing over USB."
            : "Aplikace PIN neukládá. Spojení trvá nejvýše 30 minut. Pro další připojení postup zopakujte. Zesílení větrání vyžaduje automatický režim, spojení s rekuperační jednotkou a aktuální měření CO₂. Čidla a tlačítka přidáte přes USB postupem pro Matter."}
        </p>
      </section>
      <Compatibility detailed />
      <section>
        <h2>
          <Usb />
          {en ? "Connect your controller" : "Připojení centrály"}
        </h2>
        <p>
          {en
            ? "Use a USB-C data cable and desktop Chrome. Select Connect in the header, then USB and the ESP serial port. Close any other serial monitor first. Updated firmware reports room data, supply and extract percentages and outdoor temperature (T1) over USB. Outdoor humidity requires a separate sensor. Older versions only report the summary."
            : "Použijte datový kabel USB-C a Chrome na počítači. Zavřete ostatní sériové monitory. V záhlaví vyberte Připojit, poté USB a sériový port ESP. Nový firmware přenáší měření pokojů, procenta přívodu a odtahu i venkovní teplotu T1. Venkovní vlhkost vyžaduje samostatné čidlo. Starší verze posílají pouze souhrn."}
        </p>
        <p>
          {en
            ? "USB alone does not power SERV. Hardware validation is pending."
            : "Samotné USB nenapájí SERV. Ověření na fyzické desce ještě neproběhlo."}
        </p>
      </section>
      <section>
        <h2>
          <ScanLine />
          {en ? "Pair a Matter device" : "Párování zařízení Matter"}
        </h2>
        <p>
          {en
            ? "Point your camera at the Matter QR code on the device. Veetr Air fills in the code automatically, right in your browser."
            : "Ukažte kameře QR kód Matter ze štítku zařízení. Veetr Air ho přečte přímo v prohlížeči a párovací kód za vás vyplní."}
        </p>
        <div className="pairGuide">
          <ol>
            <li>
              {en ? (
                <>
                  In <strong>Add device</strong>, choose a sensor or button,
                  pick a free number and enter the room name.
                </>
              ) : (
                <>
                  V nabídce <strong>Přidat zařízení</strong> vyberte čidlo nebo
                  tlačítko, volné číslo a zadejte název místnosti.
                </>
              )}
            </li>
            <li>
              {en ? (
                <>
                  Select <strong>Scan QR code</strong>, allow camera access and
                  center the code in the frame. You can also use a photo or type
                  the 11 digits.
                </>
              ) : (
                <>
                  Klikněte na <strong>Načíst QR kód</strong>, povolte kameru a
                  namiřte kód doprostřed rámečku. Můžete také vybrat fotku
                  štítku nebo zadat 11 číslic.
                </>
              )}
            </li>
            <li>
              {en ? (
                <>
                  Hold <strong>PAIR</strong> on the controller for one second
                  and release it. Confirm pairing in the app within two minutes
                  and wait for confirmation.
                </>
              ) : (
                <>
                  Podržte <strong>PAIR</strong> na centrále půl sekundy a
                  uvolněte ho před uplynutím tří sekund. Do dvou minut potvrďte
                  párování v aplikaci a vyčkejte na potvrzení centrály.
                </>
              )}
            </li>
          </ol>
          <ScanPreview />
        </div>
        <p>
          {en
            ? "Compatible firmware saves the room name on the controller when pairing succeeds. Another computer reads it over USB. Older firmware hides the name field. Names from older browser versions are not imported automatically."
            : "Po úspěšném spárování uloží podporovaný firmware název místnosti do centrály. Na jiném počítači se název načte přes USB. Se starším firmwarem se pole pro název nezobrazí. Staré názvy z prohlížeče se automaticky nepřenášejí."}
        </p>
      </section>
      <section>
        <h2>
          <ChartLine />
          {en ? "Read the chart" : "Jak číst graf"}
        </h2>
        <p>
          {en
            ? "The maximum is the highest latest reading across rooms. The controller discards readings after three minutes. Toggle rooms and the outdoor readings, then scrub across any chart to compare values at the same time. The chart uses up to an hour of readings from the current connection. Disconnecting or reloading the page clears them from browser memory."
            : "Maximum je nejvyšší z posledních hodnot v pokojích. Po třech minutách centrála stará měření vyřadí. Kliknutím na název místnosti nebo Exteriér zobrazíte či skryjete její měření. Posunem v grafu porovnáte údaje ve stejný čas. Graf ukazuje až hodinu měření z aktuálního připojení. Po odpojení nebo obnovení stránky se hodnoty z paměti prohlížeče smažou."}
        </p>
        <p>
          {en
            ? "For long-term history, set up Home Assistant using the instructions below. The sample configuration polls for the highest CO₂ reading across rooms and the ventilation level every 30 seconds, even when the app is closed."
            : "Pro dlouhodobé ukládání historie nastavte Home Assistant podle návodu níže. S ukázkovou konfigurací načítá každých 30 sekund nejvyšší hodnotu CO₂ ze všech místností a stupeň větrání, i když je aplikace zavřená."}
        </p>
      </section>
      <section>
        <h2>
          <House />
          Home Assistant
        </h2>
        <p>
          {en
            ? "Download the REST configuration, replace 192.0.2.1 with the controller’s LAN address and merge the sensors into configuration.yaml. Validate the configuration before restarting. The read-only /v1/state endpoint reports peak CO₂ and fan level. Readings are available over HTTP without a password or encryption. Keep the endpoint on a trusted LAN and never expose it to the internet."
            : "Stáhněte konfiguraci REST, nahraďte 192.0.2.1 adresou centrály v LAN a slučte čidla se svým configuration.yaml. Před restartem ověřte konfiguraci. Rozhraní /v1/state slouží pouze ke čtení nejvyšší hodnoty CO₂ a stupně větrání. Údaje přes HTTP jsou dostupné bez hesla a šifrování. Rozhraní ponechte v důvěryhodné místní síti a nezpřístupňujte ho z internetu."}
        </p>
        <div className="files">
          <a href="/build/home-assistant.yaml" download>
            Home Assistant YAML ↓
          </a>{" "}
          <ExternalLink href="https://www.home-assistant.io/integrations/rest/">
            REST ↗
          </ExternalLink>
        </div>
      </section>
      <section>
        <h2>
          <Radio />
          {en ? "Hardware and evidence" : "Hardware a doklady"}
        </h2>
        <p>
          {en
            ? "The controller is an engineering prototype. Component documents do not establish conformity of the assembled product. The external antenna, EMC and SERV power limits still need verification."
            : "Centrála je vývojový prototyp. Doklady k součástkám neprokazují shodu celého výrobku. Zbývá ověřit externí anténu, EMC a možnosti napájení z rozhraní SERV."}
        </p>
        <ExternalLink href={evidence}>
          {en ? "View evidence on GitHub" : "Doklady na GitHubu"}{" "}
          <ArrowUpRight />
        </ExternalLink>
      </section>
    </div>
  );
}
