import { AirIdentity, FounderStory } from "../web/Trust";
import { Comfort } from "./Comfort";
import { PairingPin } from "./PairingPin";
import { ApiKeys } from "./ApiKeys";
import { ExternalLink } from "./ExternalLink";
import { CurrencyProvider, CurrencySelect } from "../web/currency";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bluetooth,
  Play,
  Usb,
  Wind,
  Fan,
  Plus,
  ScanLine,
  House,
  Power,
  Activity,
  X,
  ArrowUpRight,
  Clock3,
  MousePointerClick,
  Radio,
  Check,
} from "lucide-react";
import { ThemeProvider } from "./context/ThemeContext";
import ThemeToggle from "./components/ThemeToggle";
import { ble, knownController, usb, type Link } from "./link";
import {
  encodeLabel,
  parseLabel,
  parseState,
  pair,
  type State,
  type Room,
} from "./protocol";
import { Trend } from "./Trend";
import { DemoUnit } from "./DemoUnit";
import {
  record,
  example,
  demoUnit,
  demoOutdoorHumidity,
  type Point,
} from "./history";
import "./base.css";
import "./style.css";
import "../web/landing.css";
import { AirForm, showContactForm, useFormConsent } from "../web/Project";
import { Landing, Guide } from "../web/Landing";
import { LanguageProvider, LanguageSelect, useLang } from "./language";

const thumbtrollerEnabled =
  import.meta.env.DEV &&
  import.meta.env.VITE_THUMBTROLLER === "1" &&
  location.origin === "http://127.0.0.1:5173";

const roomNames = [
  "Ložnice",
  "Dětský pokoj",
  "Pokoj pro hosty",
  "Obývací pokoj",
  "Koupelna",
  "Technická místnost",
];
const rooms = [728, 1072, 682, 812, 622, 516].map((co2, i) => ({
  room: i + 1,
  co2,
  temperature: [20.8, 21.4, 20.2, 22.1, 23.5, 18.3][i],
  humidity: [46, 49, 44, 47, 63, 42][i],
  pm25: [3, 5, 4, 6, 3, 2][i],
}));
const demo = {
  rooms,
  mode: 2,
  thread: 1,
  lan: 1,
  peak: 1072,
  outdoor: 4.5,
  outdoorHumidity: demoOutdoorHumidity,
  requested: 2,
  level_raw: 2,
  buttons: 1,
} satisfies State;

const color = (n: number | null) =>
  n == null ? "muted" : n >= 1200 ? "bad" : n >= 900 ? "warn" : "ok";
function Dialog({
  close,
  title,
  children,
}: {
  close: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label={t("Zavřít")} onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
function PairForm({
  labels,
  live,
  active,
  done,
}: {
  labels: boolean;
  live: boolean;
  active: boolean;
  done: (command: string, name: string) => void;
}) {
  const { t } = useLang();
  const names = roomNames.map(t);
  const [button, B] = useState(false),
    [slot, S] = useState(1),
    [name, N] = useState(""),
    [code, C] = useState(""),
    [error, E] = useState(""),
    [scan, Q] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [hint, Hint] = useState("");
  const [reading, Reading] = useState(false);
  function accept(text: string) {
    if (!text.startsWith("MT:")) {
      E(t("Našel jsem jiný QR kód. Použij kód u loga Matter."));
      return false;
    }
    try {
      pair(1, false, text);
    } catch {
      E(t("Nepodporovaný formát Matter kódu. Zkus číselný kód."));
      return false;
    }
    C(text);
    E("");
    Hint("Matter QR kód načten. Zkontroluj místnost a potvrď přiřazení.");
    return true;
  }
  async function photo(f: File) {
    Q(false);
    C("");
    Hint("");
    E("");
    Reading(true);
    let bitmap: ImageBitmap | undefined;
    try {
      const { scanner } = await import("./scan");
      bitmap = await createImageBitmap(f);
      const read = scanner();
      let other = false;
      for (const pass of [2, 0, 1, 6, 4, 3, 5, 7]) {
        const text = read(bitmap, pass);
        if (text) {
          if (accept(text)) return;
          other = true;
        }
      }
      if (!other)
        E(
          t(
            "Kód se nepodařilo přečíst. Zkus ostřejší fotku nebo zadej 11 číslic.",
          ),
        );
    } catch {
      E(t("Fotku nelze načíst. Zkus JPEG nebo PNG."));
    } finally {
      bitmap?.close();
      Reading(false);
    }
  }
  useEffect(() => {
    if (!scan) return;
    let active = true,
      stream: MediaStream | undefined,
      timer: number;
    async function start() {
      try {
        const { scanner } = await import("./scan");
        const read = scanner();
        if (!active) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 },
            facingMode: { ideal: "environment" },
          },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        if (!active) return;
        v.scrollIntoView({ block: "nearest" });
        let pass = 0;
        timer = window.setInterval(() => {
          if (!v.videoWidth || v.readyState < 2) return;
          try {
            const text = read(v, pass++);
            if (text && accept(text)) {
              clearInterval(timer);
              Q(false);
              return;
            }
            if (pass === 12)
              Hint(
                t(
                  "Kód zatím nevidím. Zkus víc světla nebo vyber fotku štítku.",
                ),
              );
          } catch {
            Q(false);
            Hint("");
            E(t("Čtení obrazu selhalo. Vyber fotku nebo zadej kód ručně."));
          }
        }, 240);
      } catch {
        if (active) {
          E(t("Kamera není dostupná. Zadej číselný kód."));
          Q(false);
        }
      }
    }
    void start();
    return () => {
      active = false;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scan]);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        try {
          done(
            pair(slot, button, code),
            name.trim() || names[slot - 1] || t("Pokoj ") + slot,
          );
        } catch (e) {
          E((e as Error).message);
        }
      }}
    >
      <p>
        {live
          ? t(
              "Podrž na centrále PAIR jednu sekundu a uvolni ho. Pro párování máš dvě minuty. Číslo musí být volné pro daný typ.",
            )
          : t(
              "Ukázka přiřazení místnosti. Kód zůstane v prohlížeči a žádné zařízení se nespáruje.",
            )}
      </p>
      <label>
        {t("Zařízení")}
        <select value={+button} onChange={(e) => B(e.target.value === "1")}>
          <option value="0">{t("Čidlo")}</option>
          <option value="1">{t("Tlačítko")}</option>
        </select>
      </label>
      <label>
        {t("Číslo zařízení")}
        <input
          type="number"
          min="1"
          max="8191"
          required
          value={slot || ""}
          onChange={(e) => S(+e.target.value)}
        />
      </label>
      {labels && (
        <label>
          {t("Místnost")}
          <input
            placeholder={names[slot - 1] || t("Pokoj ") + slot}
            value={name}
            onChange={(e) => N(e.target.value)}
            maxLength={36}
          />
        </label>
      )}
      <label>
        {t("Kód Matter")}
        <input
          type="password"
          autoComplete="off"
          placeholder={t("11 číslic nebo MT:…")}
          required
          value={code}
          onChange={(e) => {
            Q(false);
            Hint("");
            E("");
            C(e.target.value);
          }}
        />
      </label>
      <button
        type="button"
        disabled={reading}
        onClick={() => {
          if (!scan) C("");
          Hint("");
          Q(!scan);
          E("");
        }}
      >
        <ScanLine />
        {scan ? t("Vypnout kameru") : t("Načíst QR kód")}
      </button>
      {hint && <p role="status">{t(hint)}</p>}
      {scan && (
        <>
          <div className="scanview">
            <video muted playsInline ref={video} />
          </div>
          <p>
            {t(
              "Miř doprostřed. Kód by měl zabírat asi polovinu šířky rámečku.",
            )}
          </p>
        </>
      )}
      <input
        hidden
        ref={file}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void photo(f);
        }}
      />
      <button
        type="button"
        disabled={reading}
        onClick={() => file.current?.click()}
      >
        {reading ? t("Čtu fotku…") : t("Načíst QR z fotky")}
      </button>

      {error && <p role="alert">{t(error)}</p>}
      <button
        className="primary"
        disabled={scan || reading || (live && !active)}
      >
        {live
          ? active
            ? t("Spárovat přes USB")
            : t("Čekám na PAIR")
          : t("Vyzkoušet přiřazení")}
      </button>
    </form>
  );
}

type Route = "/" | "/docs" | "/demo" | "/demo/devices";

function readRoute(): Route {
  const path = location.pathname.replace(/\/+$/, "");
  if (location.hash === "#docs") return "/docs";
  if (path === "/demo" || path === "/demo/devices" || path === "/docs")
    return path;
  return "/";
}

function App() {
  const { t, tr } = useLang();
  const names = roomNames.map(t);
  const fmt = (n: number | null) =>
    n == null
      ? "–"
      : n.toLocaleString(tr("cs-CZ", "en-GB", "de-DE", "nl-NL", "fr-FR"));
  const [route, setRoute] = useState(readRoute);
  const docs = route === "/docs";
  const demoStart = () => navigate("/demo");

  const [history, setHistory] = useState<Point[]>([]);
  const [source, Source] = useState<
      "demo" | "USB" | "BLE" | "offline" | "Thumbtroller"
    >("offline"),
    [state, State] = useState<State | null>(null),
    [page, Page] = useState("Přehled"),
    [modal, Modal] = useState(""),
    [notice, Note] = useState(""),
    [busy, Busy] = useState(false);
  const [duration, setDuration] = useState(15);
  const [sending, setSending] = useState(false);
  async function remoteBoost(minutes: number) {
    const id = session.current;
    const write = link.current?.boost;
    if (!write || sending) return;
    setSending(true);
    Note("");
    try {
      await write(minutes);
    } catch {
      if (session.current === id)
        Note(
          tr(
            "Příkaz se nepodařilo potvrdit. Zkontrolujte aktuální stav centrály.",
            "Command not confirmed. Check the current controller status.",
            "Befehl nicht bestätigt. Prüfen Sie den aktuellen Status der Zentrale.",
            "Opdracht niet bevestigd. Controleer de status van de centrale.",
            "Commande non confirmée. Vérifiez l’état du boîtier.",
          ),
        );
    } finally {
      if (session.current === id) setSending(false);
    }
  }
  const [level, Level] = useState(0),
    [until, Until] = useState(0),
    [now, Now] = useState(Date.now()),
    [stamp, Stamp] = useState(0),
    [windowEnd, WindowEnd] = useState(0);
  const [aliases, Aliases] = useState<Record<string, string>>({});
  const [labels, setLabels] = useState(false);
  const pinReply = useRef<((pin: string) => void) | null>(null);
  const apiReply = useRef<((line: string) => void) | null>(null);
  const link = useRef<Link>(),
    session = useRef(0),
    pending = useRef<{ key: string; expires: number }>();
  const sample = source === "demo",
    stale = !sample && now - stamp > 16000;
  useEffect(() => {
    if (pending.current && pending.current.expires <= now) {
      pending.current = undefined;
      Note(
        t(
          "Centrála nepotvrdila párování. Zkontroluj zařízení před dalším pokusem.",
        ),
      );
    }
  }, [now]);
  const s = stale ? null : state,
    boost = sample ? until > now : source === "BLE" && !!s?.boostSeconds;
  const name = (id: number) =>
    aliases[source + " room " + id] ||
    (source === "Thumbtroller"
      ? "IKEA ALPSTUGA"
      : sample
        ? names[id - 1]
        : null) ||
    t("Místnost ") + id;
  function reset(text: string) {
    session.current++;
    setSending(false);
    Aliases({});
    setLabels(false);
    setHistory([]);
    link.current?.close();
    link.current = undefined;
    pending.current = undefined;
    WindowEnd(0);
    Source("offline");
    State(null);
    Modal("");
    Note(text);
    Page("Přehled");
    Busy(false);
    Level(0);
    Until(0);
  }
  useEffect(() => {
    const tick = setInterval(() => Now(Date.now()), 1000);
    return () => {
      clearInterval(tick);
      link.current?.close();
    };
  }, []);
  function save(key: string, name: string) {
    const next = { ...aliases, [key]: name };

    Aliases(next);
  }
  const [known, setKnown] = useState<BluetoothDevice>();
  useEffect(() => {
    if (modal !== "Připojit centrálu") return;
    let active = true;
    setKnown(undefined);
    void knownController().then((device) => {
      if (active) setKnown(device);
    });
    return () => {
      active = false;
    };
  }, [modal]);
  async function connect(
    kind: "USB" | "BLE" | "Thumbtroller",
    device?: BluetoothDevice,
  ) {
    navigate("/");
    if (!sample) reset("");
    Busy(true);
    const id = session.current;
    const lost = () => {
      if (session.current === id)
        reset("Spojení se přerušilo. Připoj centrálu znovu.");
    };
    const data = (v: State) => {
      if (session.current === id) {
        const time = Date.now();
        State(v);
        setHistory((prev) => record(prev, v, time));
        Stamp(time);
      }
    };
    let incoming: Record<string, string> | null = null;
    let labelError = false;
    function feedback(line: string) {
      if (id !== session.current) return;
      if (line.startsWith("BLE ")) {
        pinReply.current?.(line.slice(4));
        return;
      }
      if (line.startsWith("api ")) {
        if (!line.startsWith("api state ")) WindowEnd(0);
        apiReply.current?.(line);
        return;
      }
      if (line === "labels begin") {
        incoming = {};
        return;
      }
      if (line === "labels failed" || line === "label failed") {
        if (line === "label failed") labelError = true;
        incoming = null;
        Note(t("Chyba paměti názvů v centrále."));
        return;
      }
      if (incoming && line === "labels end") {
        setLabels(true);
        Aliases(incoming);
        incoming = null;
        return;
      }
      if (incoming && line.startsWith("label ")) {
        const item = parseLabel(line);
        if (item) incoming["USB " + item.key] = item.name;
        else {
          incoming = null;
          Note(t("Neplatný název z centrály."));
        }
        return;
      }
      if (line === "pair/unpair 120s") {
        WindowEnd(Date.now() + 120000);
        return;
      }
      const p = pending.current;
      if (!p || p.expires < Date.now()) return;
      if (line === "paired " + p.key) {
        if (!labelError) Note(t("Spárováno · ") + p.key.split(" ")[1]);
        labelError = false;
        link.current?.send?.("labels").catch(lost);
      } else if (line.startsWith("paired ")) return;
      else
        Note(
          line === "slot unavailable"
            ? t("Číslo je obsazené.")
            : t("Párování se nezdařilo."),
        );
      pending.current = undefined;
    }
    try {
      if (kind === "Thumbtroller") {
        if (!thumbtrollerEnabled) throw Error();
        const stream = new EventSource("http://127.0.0.1:17543/stream");
        link.current = { close: () => stream.close() };
        stream.onmessage = (event) => {
          try {
            data(parseState(event.data));
          } catch {
            lost();
          }
        };
        stream.onerror = lost;
        Source(kind);
        Stamp(Date.now());
        Busy(false);
        return;
      }
      const l = await (kind === "USB"
        ? usb(data, lost, feedback)
        : ble(data, lost, device));
      if (id !== session.current) {
        l.close();
        return;
      }
      link.current = l;
      Source(kind);
      Stamp(Date.now());
      Busy(false);
    } catch (e) {
      if (id === session.current)
        reset(
          (e as Error).name === "NotFoundError"
            ? t("Výběr zařízení byl zrušen.")
            : kind === "BLE"
              ? tr(
                  "Zkontrolujte Bluetooth a dosah. Po vypršení platnosti odeberte VeetrAir v nastavení Bluetooth a znovu spárujte pomocí PAIR.",
                  "Check Bluetooth and range. If trust expired, forget VeetrAir in system settings and pair again using PAIR.",
                  "Prüfen Sie Bluetooth und Reichweite. Entfernen Sie VeetrAir nach Ablauf der Kopplung in den Systemeinstellungen und koppeln Sie es über PAIR erneut.",
                  "Controleer Bluetooth en bereik. Verwijder VeetrAir na het verstrijken van de termijn uit de systeeminstellingen en koppel opnieuw met PAIR.",
                  "Vérifiez Bluetooth et la portée. Après expiration, oubliez VeetrAir dans les réglages et associez-le à nouveau avec PAIR.",
                )
              : t(
                  "Spojení se nezdařilo. Zkontroluj firmware a oprávnění prohlížeče.",
                ),
        );
    }
  }
  const list = s?.rooms || [],
    peak = s?.peak || 0,
    worst = list.find((r) => r.co2 === peak);
  const speed =
    boost && (sample || (s?.canControl && s.peak))
      ? 3
      : sample
        ? level || 2
        : s?.requested;
  const demoOutdoor = s?.outdoor ?? demo.outdoor;
  useEffect(() => {
    if (!sample) return;
    const { supply, extract, temperatures, preheat } = demoUnit(
      speed!,
      demoOutdoor,
    );
    const update = () =>
      setHistory((prev) =>
        record(
          prev,
          {
            ...demo,
            outdoor: demoOutdoor,
            supply,
            extract,
            preheating: preheat > 0,
          },
          Date.now(),
          temperatures,
        ),
      );
    update();
    const tick = setInterval(update, 60000);
    return () => clearInterval(tick);
  }, [sample, speed, demoOutdoor]);
  function room(r: Room) {
    return (
      <article key={r.room} className={"room " + color(r.co2)}>
        <header>
          <h3>{name(r.room)}</h3>
          <span className="dot" />
        </header>
        <div className="measure">
          {fmt(r.co2)} <small>ppm CO₂</small>
        </div>
        <div className="sub">
          {fmt(r.temperature)} °C <span>·</span> {fmt(r.humidity)} % RH
        </div>
        {r.pm25 != null && (
          <div className="sub">
            {tr("PM2,5", "PM2.5", "PM2,5", "PM2,5", "PM2,5")} · {fmt(r.pm25)}{" "}
            µg/m³
          </div>
        )}
      </article>
    );
  }
  const lab = source === "Thumbtroller";
  const connected = lab || source === "USB" || source === "BLE";
  const formConsent = useFormConsent();
  const showContact = !connected && !sample && !busy;
  function navigate(next: Route, restore = false) {
    // A previous demo entry must never replace a live device session.
    if (next === "/demo" || next === "/demo/devices") {
      if (connected || busy) next = "/";
      else {
        if (!sample) {
          reset("");
          Source("demo");
          State(demo);
          setHistory(example(demo, Date.now()));
        }
        Page(next === "/demo/devices" ? "Zařízení" : "Přehled");
      }
    }
    if (next === "/" && sample) reset("");
    Modal("");
    setRoute(next);
    if (restore) {
      if (location.pathname !== next || location.hash === "#docs")
        window.history.replaceState(null, "", next + location.search);
    } else {
      if (next !== route) window.history.pushState(null, "", next);
      window.scrollTo(0, 0);
    }
  }

  useLayoutEffect(() => {
    navigate(readRoute(), true);
  }, []);
  useEffect(() => {
    const restore = () => navigate(readRoute(), true);
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [source, busy]);

  return (
    <>
      <nav>
        <div className="wrap">
          <a
            href={sample ? "/demo" : "/"}
            className="brand"
            aria-label={tr(
              "Veetr Air – Přehled",
              "Veetr Air – Overview",
              "Veetr Air – Übersicht",
              "Veetr Air – Overzicht",
              "Veetr Air – Aperçu",
            )}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              Page("Přehled");
              navigate(sample ? "/demo" : "/");
            }}
          >
            <strong>
              <img src="/favicon.svg" alt="" />
              Veetr <em>Air</em>
            </strong>
          </a>
          <div className="tabs">
            {connected || sample ? (
              ["Přehled", "Zařízení"].map((p) => (
                <button
                  key={p}
                  aria-current={!docs && page === p ? "page" : undefined}
                  onClick={() => {
                    if (sample)
                      navigate(p === "Zařízení" ? "/demo/devices" : "/demo");
                    else {
                      Page(p);
                      navigate("/");
                    }
                  }}
                >
                  {t(p)}
                </button>
              ))
            ) : (
              <button
                aria-current={!docs ? "page" : undefined}
                onClick={() => navigate("/")}
              >
                {tr("Úvod", "Home", "Start", "Start", "Accueil")}
              </button>
            )}
            <button
              aria-current={docs ? "page" : undefined}
              onClick={() => navigate("/docs")}
            >
              {tr(
                "Dokumentace",
                "Documentation",
                "Dokumentation",
                "Documentatie",
                "Documentation",
              )}
            </button>
            {showContact && (
              <button aria-controls="contact" onClick={showContactForm}>
                {tr(
                  "Kontakt",
                  "Contact us",
                  "Kontakt",
                  "Neem contact op",
                  "Nous contacter",
                )}
              </button>
            )}
            {sample && (
              <button onClick={() => navigate("/")}>
                {tr(
                  "Ukončit demo",
                  "Exit demo",
                  "Demo beenden",
                  "Demo sluiten",
                  "Quitter la démo",
                )}
              </button>
            )}
          </div>
          <div className="tools">
            <LanguageSelect />
            <CurrencySelect />
            <ThemeToggle />
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                connected ? reset("") : Modal("Připojit centrálu")
              }
            >
              {connected ? <Power /> : <Bluetooth />}
              {connected
                ? t("Odpojit")
                : busy
                  ? t("Připojuji…")
                  : t("Připojit")}
            </button>
          </div>
        </div>
      </nav>
      <main className="wrap">
        {notice && <p role="status">{t(notice)}</p>}
        {docs ? (
          <Guide demo={!connected && !busy ? demoStart : undefined} />
        ) : !connected && !sample && !busy ? (
          <Landing
            formConsent={formConsent}
            demo={demoStart}
            docs={() => navigate("/docs")}
          />
        ) : (
          <>
            <header className="heading">
              <div>
                <div className="eyebrow">
                  <House size={16} />{" "}
                  {sample
                    ? t("Ukázková data")
                    : connected
                      ? "Veetr Air · " + source
                      : t("Bez připojení")}
                </div>
                {page === "Zařízení" && <h1>{t("Zařízení")}</h1>}
              </div>
              {(sample || source === "USB") && (
                <button onClick={() => Modal("Přidat zařízení")} disabled={!s}>
                  <Plus />
                  {t("Přidat zařízení")}
                </button>
              )}
            </header>

            {!s && (
              <section>
                <h2>
                  {busy
                    ? t("Připojuji…")
                    : connected
                      ? stale
                        ? t("Centrála neodpovídá")
                        : t("Čekám na data")
                      : t("Připoj centrálu")}
                </h2>
                <p>
                  {connected
                    ? t(
                        "Zkontroluj spojení. Hodnoty se zobrazí po přijetí platné zprávy.",
                      )
                    : t(
                        "Připoj se přes Bluetooth nebo USB, případně si prohlédni ukázku.",
                      )}
                </p>
              </section>
            )}
            {s && page === "Přehled" && (
              <div className="hero">
                <section className="peak">
                  <div className="eyebrow">
                    <Activity /> {t("Nejvyšší CO₂ právě teď")}
                  </div>
                  <div className="big">
                    {peak ? fmt(peak) : "–"} <small>ppm</small>
                  </div>
                  <div className={color(peak || null) + " flag"}>
                    <span className="dot" />
                    {worst
                      ? name(worst.room)
                      : peak
                        ? t("Napříč místnostmi")
                        : t("Bez měření")}
                  </div>
                  <svg
                    className="flow"
                    viewBox="0 0 360 200"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 18 }, (_, i) => (
                      <path
                        key={i}
                        d={`M0 ${120 + i * 4} C120 ${235 - i * 7} 190 ${-90 + i * 11} 370 ${85 + i * 6}`}
                      />
                    ))}
                  </svg>
                </section>
                <section className="vent">
                  <header>
                    <h2>
                      <Fan /> {t("Větrání")}
                    </h2>
                    <span className="badge">
                      {lab
                        ? tr(
                            "Test na stole",
                            "Bench test",
                            "Prüfbetrieb",
                            "Testopstelling",
                            "Banc d’essai",
                          )
                        : boost
                          ? t("Intenzivní")
                          : sample && level
                            ? t("Ručně")
                            : [t("Poslech"), t("Diagnostika"), t("Automatika")][
                                s.mode
                              ]}
                    </span>
                  </header>
                  <div className="speed">
                    <b>{speed ? t("Stupeň ") + speed : t("Bez požadavku")}</b>
                    <div>
                      {[1, 2, 3].map((i) => (
                        <i key={i} className={i <= (speed || 0) ? "on" : ""} />
                      ))}
                    </div>
                  </div>
                  {lab ? (
                    <p>
                      {tr(
                        "Pouze vypočtený požadavek. Rekuperace není připojená.",
                        "Calculated demand only. No ventilation unit connected.",
                        "Nur berechneter Bedarf. Kein Lüftungsgerät angeschlossen.",
                        "Alleen berekende vraag. Geen ventilatie-unit aangesloten.",
                        "Demande calculée uniquement. Aucune VMC connectée.",
                      )}
                    </p>
                  ) : sample ? (
                    <div className="controls">
                      <select
                        aria-label={t("Režim větrání")}
                        value={level}
                        onChange={(e) => {
                          Level(+e.target.value);
                          Until(0);
                        }}
                      >
                        {[
                          t("Automaticky"),
                          t("Stupeň 1"),
                          t("Stupeň 2"),
                          t("Stupeň 3"),
                        ].map((l, i) => (
                          <option key={l} value={i}>
                            {l}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => Until(boost ? 0 : Date.now() + 900000)}
                      >
                        <Clock3 />
                        {boost
                          ? t("Ukončit · ") +
                            Math.ceil((until - now) / 60000) +
                            " min"
                          : t("Zesílit na 15 min")}
                      </button>
                    </div>
                  ) : (
                    <>
                      {source === "BLE" &&
                        (s.canControl && (boost || s.peak > 0) ? (
                          <div className="controls">
                            {!boost && (
                              <select
                                aria-label={tr(
                                  "Délka zesílení",
                                  "Boost duration",
                                  "Dauer der Intensivlüftung",
                                  "Boostduur",
                                  "Durée du mode intensif",
                                )}
                                value={duration}
                                onChange={(e) => setDuration(+e.target.value)}
                                disabled={sending}
                              >
                                {[15, 30, 60].map((m) => (
                                  <option key={m} value={m}>
                                    {m} min
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              disabled={sending}
                              onClick={() => remoteBoost(boost ? 0 : duration)}
                            >
                              <Clock3 />
                              {boost
                                ? t("Ukončit · ") +
                                  Math.ceil((s.boostSeconds || 0) / 60) +
                                  " min"
                                : tr(
                                    "Zesílit větrání",
                                    "Boost",
                                    "Intensiv",
                                    "Boost",
                                    "Intensive",
                                  )}
                            </button>
                          </div>
                        ) : (
                          <p>
                            {tr(
                              "Zesílení vyžaduje automatický režim, spojení s jednotkou a aktuální měření CO₂.",
                              "Boost requires automatic mode, a live unit and a current CO₂ reading.",
                              "Für die Intensivlüftung brauchen Sie den Automatikmodus, ein verbundenes Gerät und einen aktuellen CO₂-Wert.",
                              "Boost vereist de automatische modus, een verbonden unit en een actuele CO₂-meting.",
                              "Le mode intensif nécessite le mode automatique, une VMC connectée et une mesure récente de CO₂.",
                            )}
                          </p>
                        ))}
                      <p>
                        {t("Požadavek centrály · hlášení jednotky")}{" "}
                        {s.level_raw >= 2 && s.level_raw <= 4
                          ? s.level_raw - 1
                          : "–"}
                      </p>
                    </>
                  )}
                </section>
              </div>
            )}
            {s && page !== "Zařízení" && (
              <>
                {(source === "BLE" || source === "USB") &&
                  s.comfort !== undefined && (
                    <Comfort
                      key={session.current}
                      current={s.comfort}
                      writable={s.mode === 2 && !!s.canSetComfort}
                      write={async (v) => {
                        const write = link.current?.comfort;
                        if (!write) throw Error("Disconnected");
                        await write(v);
                      }}
                    />
                  )}
                {sample && (
                  <DemoUnit
                    level={speed!}
                    outdoor={demoOutdoor}
                    toggleFrost={() =>
                      State({
                        ...demo,
                        outdoor: demoOutdoor < 0 ? demo.outdoor : -8,
                      })
                    }
                  />
                )}
                <header className="row">
                  <h2>
                    {list.length
                      ? t("Místnosti · ") + list.length
                      : t("Místnosti")}
                  </h2>
                </header>
                <div className="grid">{list.map(room)}</div>
                {!sample &&
                  (s.outdoor != null || s.outdoorHumidity != null) && (
                    <article className="exterior">
                      <h3>
                        {tr(
                          "Exteriér",
                          "Outdoors",
                          "Außen",
                          "Buiten",
                          "Extérieur",
                        )}
                      </h3>
                      <span>{fmt(s.outdoor ?? null)} °C</span>
                      <span>{fmt(s.outdoorHumidity ?? null)} % RH</span>
                    </article>
                  )}
                {!list.length && (
                  <p>
                    {source === "USB"
                      ? t("Zatím bez údajů z místností.")
                      : t("Žádná připojená čidla.")}
                  </p>
                )}
                <Trend
                  key={source}
                  points={history}
                  rooms={list}
                  name={name}
                  demo={sample}
                />{" "}
              </>
            )}
            {s && page === "Zařízení" && (
              <section>
                <h2>
                  <Radio /> Veetr Air
                </h2>
                <p>
                  Thread · {s.thread ? t("připojeno") : t("odpojeno")}　
                  Ethernet · {s.lan ? t("připojeno") : t("odpojeno")}
                </p>
                {list.map((r) => (
                  <p key={r.room}>
                    {t("Čidlo")} {r.room} · {name(r.room)}
                  </p>
                ))}
                {sample && (
                  <p>
                    <MousePointerClick /> {t("Tlačítko 1 ·")}{" "}
                    {aliases["demo button 1"] || "WC"}
                  </p>
                )}
                {Object.entries(aliases)
                  .filter(
                    ([k]) =>
                      k.startsWith(source + " ") &&
                      !(
                        (sample && k === "demo button 1") ||
                        list.some((r) => k === source + " room " + r.room)
                      ),
                  )
                  .map(([k, v]) => (
                    <p key={k}>
                      {k.includes("button") ? t("Tlačítko") : t("Čidlo")}{" "}
                      {k.split(" ")[2]} · {v}
                    </p>
                  ))}
                {sample ? (
                  <p>
                    {tr(
                      "Při ukončení ukázky se přiřazení smažou.",
                      "Assignments reset when you exit the demo.",
                      "Beim Verlassen der Demo werden alle Zuordnungen zurückgesetzt.",
                      "Toewijzingen verdwijnen bij het sluiten van de demo.",
                      "Les attributions sont effacées en quittant la démo.",
                    )}
                  </p>
                ) : (
                  source === "USB" && (
                    <p>
                      {labels
                        ? tr(
                            "Názvy místností jsou uložené v centrále.",
                            "Room names are stored on the controller.",
                            "Die Zentrale speichert die Raumnamen.",
                            "Kamernamen staan op de centrale.",
                            "Le boîtier conserve les noms des pièces.",
                          )
                        : tr(
                            "Názvy nejsou dostupné. Zkontrolujte firmware centrály.",
                            "Room names unavailable. Check the controller firmware.",
                            "Raumnamen nicht verfügbar. Prüfen Sie die Firmware der Zentrale.",
                            "Kamernamen niet beschikbaar. Controleer de firmware.",
                            "Noms indisponibles. Vérifiez le micrologiciel.",
                          )}
                    </p>
                  )
                )}
              </section>
            )}
            {s &&
              page === "Zařízení" &&
              source === "USB" &&
              link.current?.send && (
                <>
                  {!modal && (
                    <PairingPin send={link.current.send} reply={pinReply} />
                  )}
                  <ApiKeys
                    send={link.current.send}
                    reply={apiReply}
                    armed={!pending.current && windowEnd > now}
                  />
                </>
              )}
          </>
        )}
        <footer className={showContact ? "publicFooter" : undefined}>
          {showContact && (
            <div id="contact" tabIndex={-1}>
              <AirForm contact {...formConsent} />
            </div>
          )}
          {showContact && !docs && <FounderStory />}
          {sample
            ? t("Ukázkový režim · Ovládání mění pouze simulaci.")
            : connected
              ? t("Pouze místní připojení · ") + source
              : ""}
          {showContact ? (
            <AirIdentity />
          ) : (
            <ExternalLink href="https://github.com/veetrlabs/veetr-air">
              GitHub <ArrowUpRight />
            </ExternalLink>
          )}
        </footer>
      </main>
      {modal && (
        <Dialog close={() => Modal("")} title={t(modal)}>
          {modal === "Připojit centrálu" ? (
            <>
              <p>
                {t(
                  "Při prvním párování, po 30 dnech nebo po výpadku napájení podržte PAIR na 3 sekundy. Do 2 minut vyberte VeetrAir. Až systém požádá o PIN, opište ho z displeje. Bez displeje ho zobrazíte na počítači připojeném přes USB v části Zařízení → Zobrazit párovací PIN.",
                )}
              </p>
              {known && (
                <button
                  className="primary"
                  onClick={() => connect("BLE", known)}
                >
                  <Bluetooth />{" "}
                  {tr(
                    "Znovu připojit VeetrAir",
                    "Reconnect to VeetrAir",
                    "VeetrAir erneut verbinden",
                    "Opnieuw verbinden met VeetrAir",
                    "Reconnecter VeetrAir",
                  )}
                </button>
              )}
              <button
                className={known ? undefined : "primary"}
                disabled={!navigator.bluetooth}
                onClick={() => connect("BLE")}
              >
                <Bluetooth />
                {navigator.bluetooth
                  ? t("Vyhledat přes Bluetooth")
                  : t("Bluetooth není dostupný")}
              </button>
              {thumbtrollerEnabled && (
                <button onClick={() => connect("Thumbtroller")}>
                  Thumbtroller · Thread + Mac
                </button>
              )}
              <button
                disabled={!("serial" in navigator)}
                onClick={() => connect("USB")}
              >
                <Usb />
                {"serial" in navigator
                  ? t("Připojit přes USB")
                  : t("USB není dostupné")}
              </button>
              <button onClick={demoStart}>
                <Play />
                {sample
                  ? tr(
                      "Zpět do dema",
                      "Return to demo",
                      "Zurück zur Demo",
                      "Terug naar demo",
                      "Retour à la démo",
                    )
                  : tr(
                      "Vyzkoušet demo",
                      "Try the demo",
                      "Demo starten",
                      "Demo starten",
                      "Voir la démo",
                    )}
              </button>
              <p>
                {t(
                  "Pokud prohlížeč připojení nenabízí, použij Chrome na počítači.",
                )}
              </p>
            </>
          ) : (
            <PairForm
              labels={sample || labels}
              live={!sample}
              active={!pending.current && windowEnd > now}
              done={(cmd, n) => {
                const [verb, num] = cmd.split(" "),
                  key = (verb === "pair" ? "room " : "button ") + num;
                const suffix = labels ? " " + encodeLabel(n) : "";
                Modal("");
                if (sample) {
                  save("demo " + key, n);
                  navigate("/demo/devices");
                  Note(t("Ukázkové přiřazení · ") + n);
                  return;
                }
                if (
                  pending.current ||
                  source !== "USB" ||
                  !link.current?.send ||
                  Date.now() >= windowEnd
                )
                  return;
                WindowEnd(0);
                pending.current = {
                  key,

                  expires: Date.now() + 120000,
                };
                Note(t("Čekám na potvrzení centrály…"));
                link.current.send(cmd + suffix).catch(() => {
                  if (pending.current?.key === key) {
                    pending.current = undefined;
                    Note(t("Odeslání selhalo."));
                  }
                });
              }}
            />
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <LanguageProvider>
      <CurrencyProvider>
        <App />
      </CurrencyProvider>
    </LanguageProvider>
  </ThemeProvider>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
