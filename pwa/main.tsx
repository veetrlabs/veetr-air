import type { Archive } from "./archive";
import { AppRoute } from "./AppRoute";
import { Backup } from "./Backup";
import { monitor } from "./availability";
import { diagnostics } from "./diagnostics";
import { SupportLog } from "./SupportLog";
import { ControllerInfo } from "./ControllerInfo";
import { UnitImage, unitModel } from "./UnitImage";
import { DeviceTitle, TagEditor, MiniTrend } from "./Tags";
import {
  readCatalog,
  writeProfile,
  hub,
  unit,
  buttonBase,
  cleanTags,
  type Catalog,
  type Profile,
} from "./catalog";
import { AirIdentity, FounderStory } from "../web/Trust";
import { Comfort } from "./Comfort";
import { PairingPin } from "./PairingPin";
import { ApiKeys, DemoApiKeys } from "./ApiKeys";
import { ExternalLink } from "./ExternalLink";
import { CurrencyProvider, CurrencySelect } from "../web/currency";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bluetooth,
  Play,
  Usb,
  Wind,
  Plus,
  ScanLine,
  House,
  Thermometer,
  Droplets,
  Power,
  Activity,
  X,
  ArrowUpRight,
  Clock3,
  Tag,
  Radio,
  Check,
} from "lucide-react";
import { ThemeProvider } from "./context/ThemeContext";
import ThemeToggle from "./components/ThemeToggle";
import {
  ble,
  knownController,
  knownUsb,
  usb,
  BleSetupError,
  type BlePhase,
  type Link,
} from "./link";
import {
  supports,
  encodeLabel,
  parseLabel,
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
  rssi: [-58, -67, -72, -55, -76, -63][i],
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
  const { t, tr } = useLang();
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
    Hint("Matter QR kód načten. Zkontroluj zařízení a potvrď přiřazení.");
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
            name.trim() || t(button ? "Tlačítko" : "Čidlo") + " " + slot,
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
              "Ukázka přidání zařízení. Kód zůstane v prohlížeči a žádné zařízení se nespáruje.",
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
          {tr(
            "Název zařízení",
            "Device name",
            "Gerätename",
            "Apparaatnaam",
            "Nom de l’appareil",
          )}
          <input
            placeholder={t(button ? "Tlačítko" : "Čidlo") + " " + slot}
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

// Remember only the browser-scoped device handle in this tab, never a PIN.
const usbTab = "veetr.usb.active";
const bleTab = "veetr.ble.device";
function rememberBle(id?: string) {
  try {
    sessionStorage.removeItem(usbTab);
    if (id) sessionStorage.setItem(bleTab, id);
    else sessionStorage.removeItem(bleTab);
  } catch {
    /* Storage is optional. */
  }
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

  const [archive, setArchive] = useState<Archive>();
  const [history, setHistory] = useState<Point[]>([]);
  const [source, Source] = useState<"demo" | "USB" | "BLE" | "offline">(
      "offline",
    ),
    [state, State] = useState<State | null>(null),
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
  const attempt = useRef<AbortController>();
  const [phase, setPhase] = useState<BlePhase>();
  const link = useRef<Link>(),
    session = useRef(0),
    pending = useRef<{ key: string; expires: number }>();
  const [journal] = useState(diagnostics);
  const monitoring = useRef(monitor());
  const target = useRef<{ version: number; profile: string }>();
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
  const [profiles, setProfiles] = useState<Catalog>({});
  const [storage, setStorage] = useState<"local" | "hub" | "loading" | "error">(
    "local",
  );
  const [filter, setFilter] = useState("all");
  const [editing, edit] = useState<number>();
  const loadProfiles = async (active: Link) => {
    const exchange = active.profiles;
    if (!exchange) {
      setStorage("local");
      return;
    }
    setStorage("loading");
    try {
      const data = await readCatalog(exchange);
      if (link.current === active) {
        setProfiles(data);
        setStorage("hub");
      }
    } catch (error) {
      if (link.current === active)
        setStorage(
          (error as Error).name === "NotFoundError" ? "local" : "error",
        );
    }
  };
  const buttonTitle = tr("Tlačítka", "Buttons", "Tasten", "Knoppen", "Boutons");
  const sensorTitle = tr(
    "Čidla",
    "Sensors",
    "Sensoren",
    "Sensoren",
    "Capteurs",
  );
  function profile(id: number): Profile {
    const isButton = id >= buttonBase;
    const slot = (id % buttonBase) + 1;
    const alias = aliases[source + (isButton ? " button " : " room ") + slot];
    const fallback =
      id === hub
        ? "Veetr Air"
        : id === unit
          ? (unitModel(profiles[id]?.model)?.name ?? "Zehnder ComfoAir")
          : alias ||
            (sample ? (isButton ? "WC" : names[id]) : "") ||
            t(isButton ? "Tlačítko" : "Čidlo") + " " + slot;
    return {
      name: profiles[id]?.name || fallback,
      model: id === unit ? (profiles[id]?.model ?? "") : undefined,
      tags: profiles[id]?.tags ?? [],
    };
  }
  const name = (id: number) => profile(id - 1).name;
  const tags = cleanTags(Object.values(profiles).flatMap((p) => p.tags));
  const tagKey = (v: string) => "tag:" + v.toLowerCase();
  const matches = (id: number) =>
    filter === "all" ||
    (filter === "buttons" && id < unit && id >= buttonBase) ||
    (filter === "sensors" && id < buttonBase) ||
    profile(id).tags.some((v) => tagKey(v) === filter);
  const title = (id: number) => (
    <DeviceTitle
      profile={profile(id)}
      edit={() => edit(id)}
      select={(tag) => setFilter(tagKey(tag))}
    />
  );
  const photo = (id: number) => (
    <img
      className="devicePhoto"
      alt=""
      src={
        id === hub
          ? "/build/air-closed.webp"
          : id >= buttonBase
            ? "/bilresa.svg"
            : "/alpstuga.svg"
      }
    />
  );
  const [offerReconnect, setOfferReconnect] = useState(false);
  const reconnectLabel = tr(
    "Znovu připojit VeetrAir",
    "Reconnect to VeetrAir",
    "VeetrAir erneut verbinden",
    "Opnieuw verbinden met VeetrAir",
    "Reconnecter VeetrAir",
  );
  function reset(text: string) {
    monitoring.current = monitor();
    if (link.current) journal.event("closed");
    attempt.current?.abort();
    attempt.current = undefined;
    setPhase(undefined);
    setOfferReconnect(false);
    rememberBle();
    session.current++;
    setSending(false);
    Aliases({});
    setProfiles({});
    setStorage("local");
    edit(undefined);
    setFilter("all");
    setLabels(false);
    setHistory([]);
    setArchive(undefined);
    link.current?.close();
    link.current = undefined;
    pending.current = undefined;
    WindowEnd(0);
    Source("offline");
    State(null);
    Modal("");
    Note(text);

    Busy(false);
    Level(0);
    Until(0);
  }
  useEffect(() => {
    const tick = setInterval(() => Now(Date.now()), 1000);
    return () => {
      session.current++;
      clearInterval(tick);
      link.current?.close();
    };
  }, []);
  function save(key: string, name: string) {
    const next = { ...aliases, [key]: name };

    Aliases(next);
  }
  useEffect(() => {
    if (
      readRoute() !== "/" ||
      (
        performance.getEntriesByType("navigation")[0] as
          PerformanceNavigationTiming | undefined
      )?.type !== "reload"
    )
      return;
    let handle: string | null;
    try {
      if (sessionStorage.getItem(usbTab)) {
        const generation = session.current;
        void knownUsb().then((port) => {
          if (
            port &&
            generation === session.current &&
            readRoute() === "/" &&
            !document.querySelector("dialog[open]")
          )
            void connect(
              "USB",
              undefined,
              true,
              undefined,
              false,
              undefined,
              port,
            );
        });
        return;
      }
      handle = sessionStorage.getItem(bleTab);
    } catch {
      return;
    }
    if (!handle) return;
    const generation = session.current;
    void knownController(handle).then((device) => {
      if (
        generation !== session.current ||
        readRoute() !== "/" ||
        document.querySelector("dialog[open]")
      )
        return;
      if (device) void connect("BLE", device, true);
      else if (navigator.bluetooth) {
        setOfferReconnect(true);
        Modal("Připojit centrálu");
      }
    });
  }, []);
  const [known, setKnown] = useState<BluetoothDevice>();
  useEffect(() => {
    if (modal !== "Připojit centrálu" && source !== "USB") return;
    let active = true;
    setKnown(undefined);
    void knownController().then((device) => {
      if (active) setKnown(device);
    });
    return () => {
      active = false;
    };
  }, [modal, source, docs]);
  async function connect(
    kind: "USB" | "BLE",
    device?: BluetoothDevice,
    restoring = false,
    handoff?: AbortController,
    reconnect = !!device,
    beforeRead?: () => Promise<boolean>,
    granted?: Awaited<ReturnType<typeof knownUsb>>,
  ) {
    if (!handoff) {
      navigate("/");
      if (!sample) reset("");
      Busy(true);
    }
    const controller = handoff ?? new AbortController();
    attempt.current = controller;
    if (kind === "BLE") setPhase(device ? "connect" : "choose");
    let id = session.current;
    let switching = !!handoff;
    let initial: State | undefined;
    let notifyUSB: ((ok: boolean) => void) | undefined;
    const lost = async (previous?: BluetoothDevice) => {
      if (switching) {
        notifyUSB?.(false);
        return;
      }
      if (session.current !== id) return;
      monitoring.current.gap();
      journal.event("lost");
      if (previous) {
        link.current = undefined;
        State(null);
        Note(t("Připojuji…"));
        for (const delay of [750, 1500, 3000, 6000]) {
          await new Promise((resolve) => window.setTimeout(resolve, delay));
          if (session.current !== id) return;
          try {
            const next = await ble(
              data,
              lost,
              previous,
              true,
              controller.signal,
            );
            if (session.current !== id) {
              next.close();
              return;
            }
            link.current = next;
            void loadProfiles(next);
            rememberBle(previous.id);
            Source("BLE");
            Busy(false);
            Note("");
            return;
          } catch (error) {
            if (
              ["SecurityError", "NotAllowedError"].includes(
                (error as Error).name,
              )
            )
              break;
          }
        }
      }
      if (session.current === id)
        reset("Spojení se přerušilo. Připoj centrálu znovu.");
    };
    const data = (v: State) => {
      if (switching) {
        initial = v;
        notifyUSB?.(true);
        return;
      }
      if (session.current === id) {
        const time = Date.now();
        // An offline Thread network can still return cached samples over USB/BLE.
        const current = v.thread
          ? v
          : {
              ...v,
              peak: 0,
              rooms: v.rooms.map((r) => ({
                room: r.room,
                measuredAt: r.measuredAt,
                co2: null,
                temperature: null,
                humidity: null,
                pm25: null,
              })),
            };
        monitoring.current.observe(current, time);
        journal.snapshot(current);
        if (
          target.current &&
          current.info?.profile === target.current.profile &&
          !(current.info.flags & 1)
        ) {
          const ok = current.info.version === target.current.version;
          journal.event(ok ? "confirmed" : "rollback");
          Note(
            ok
              ? tr(
                  "Centrála potvrdila nový firmware.",
                  "New firmware confirmed.",
                  "Firmware bestätigt.",
                  "Firmware bevestigd.",
                  "Firmware confirmé.",
                )
              : tr(
                  "Nová verze se nepotvrdila. Zkontrolujte firmware.",
                  "Update not confirmed. Check firmware.",
                  "Update nicht bestätigt. Firmware prüfen.",
                  "Update niet bevestigd. Controleer firmware.",
                  "Mise à jour non confirmée. Vérifiez le firmware.",
                ),
          );
          target.current = undefined;
        }
        State(current);
        setHistory((prev) => record(prev, current, time));
        Stamp(time);
      }
    };
    let incoming: Record<string, string> | null = null;
    let labelError = false;
    function feedback(line: string) {
      if (id !== session.current) return;
      if (line === "tags v1") {
        if (link.current?.profiles) void loadProfiles(link.current);
        return;
      }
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
        if (link.current) void loadProfiles(link.current);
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
      const l = await (kind === "USB"
        ? usb(data, lost, feedback, granted, (a) => {
            if (id === session.current) setArchive(a);
          })
        : ble(
            data,
            lost,
            device,
            restoring,
            controller.signal,
            setPhase,
            reconnect,
            beforeRead,
          ));
      if (id !== session.current || controller.signal.aborted) {
        l.close();
        return;
      }
      // Keep the old transport until the new one has returned a status.
      if (switching && kind === "USB" && !initial) {
        const ok = await new Promise<boolean>((resolve) => {
          const timer = window.setTimeout(() => resolve(false), 8000);
          notifyUSB = (ok) => {
            window.clearTimeout(timer);
            resolve(ok);
          };
        });
        notifyUSB = undefined;
        if (!ok || id !== session.current || controller.signal.aborted) {
          l.close();
          throw Error("USB unavailable");
        }
      }
      if (switching) {
        attempt.current = undefined;
        reset("");
        attempt.current = controller;
        id = session.current;
        switching = false;
        if (initial) data(initial);
      }
      link.current = l;
      void loadProfiles(l);
      if (l.device) rememberBle(l.device.id);
      if (kind === "USB") {
        try {
          sessionStorage.setItem(usbTab, "1");
        } catch {
          /* Optional reconnect after refresh. */
        }
      }
      journal.event(kind === "USB" ? "usb" : "ble");
      Source(kind);
      Stamp(Date.now());
      Busy(false);
    } catch (e) {
      journal.event("failed");
      if (switching) throw e;
      if (restoring && device && (e as Error).name === "NetworkError")
        return lost(device);
      if (id === session.current)
        reset(
          !(e instanceof BleSetupError) && (e as Error).name === "NotFoundError"
            ? t("Výběr zařízení byl zrušen.")
            : kind === "BLE"
              ? tr(
                  "Spojení přes Bluetooth se nepodařilo dokončit. Zkuste se připojit znovu. Pokud se ověření opakovaně nedaří, připojte centrálu přes USB a otevřete Přehled.",
                  "Bluetooth connection failed. Try again. If authentication keeps failing, connect via USB and open Overview.",
                  "Bluetooth-Verbindung fehlgeschlagen. Versuchen Sie es erneut. Bei wiederholten Fehlern verbinden Sie die Zentrale per USB und öffnen die Übersicht.",
                  "Bluetooth-verbinding mislukt. Probeer opnieuw. Blijft de verificatie mislukken, verbind dan via USB en open Overzicht.",
                  "Échec de la connexion Bluetooth. Réessayez. Si l’authentification échoue encore, connectez le boîtier en USB et ouvrez Aperçu.",
                ) +
                (e instanceof BleSetupError ? " (" + e.diagnostic + ")" : "")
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
  const servOnline =
    sample ||
    !!(
      s &&
      supports(s, "ventilation") &&
      (s.level_raw > 0 ||
        s.supply != null ||
        s.extract != null ||
        s.outdoor != null)
    );
  const hasUnit = servOnline || !!profiles[unit]?.name;
  const showUnit = hasUnit && matches(unit);
  const ids = [
    ...new Set([
      hub,
      ...list.map((r) => r.room - 1),
      ...(hasUnit ? [unit] : []),
      ...Object.keys(profiles)
        .map(Number)
        .filter((id) => id !== unit),
      ...Object.keys(aliases)
        .filter((k) => k.startsWith(source + " "))
        .map(
          (k) =>
            (k.includes("button") ? buttonBase : 0) +
            Number(k.split(" ")[2]) -
            1,
        ),
    ]),
  ];
  const visible = list.filter((r) => matches(r.room - 1));
  const showThread =
    matches(hub) && ids.some((id) => id !== hub && id !== unit && matches(id));
  function room(r: Room) {
    const lost =
      !sample &&
      (!s?.thread ||
        (r.co2 == null &&
          r.temperature == null &&
          r.humidity == null &&
          r.pm25 == null));
    const measured = sample ? history.at(-1)?.time : r.measuredAt;
    const time =
      measured == null
        ? "—"
        : new Date(measured).toLocaleTimeString(
            tr("cs-CZ", "en-GB", "de-DE", "nl-NL", "fr-FR"),
            { hour12: false },
          );
    const bars =
      r.rssi == null
        ? 0
        : r.rssi >= -60
          ? 4
          : r.rssi >= -70
            ? 3
            : r.rssi >= -80
              ? 2
              : 1;
    return (
      <article key={r.room} className={"room " + color(r.co2)}>
        <header>
          {photo(r.room - 1)}
          <div className="deviceHeading">
            <div className="sensorRoute">
              {t("Čidlo")} {r.room}
              {!showThread && " · Thread"}
            </div>
            {title(r.room - 1)}
          </div>
        </header>
        <div className="deviceReading">
          <div className="measure">
            <span className="dot" />
            {fmt(r.co2)} <small>ppm CO₂</small>
          </div>
          <MiniTrend history={history} id={r.room} />
        </div>
        <div className="deviceVitals">
          <span>
            <Thermometer />
            {fmt(r.temperature)} °C
          </span>
          <span>
            <Droplets />
            {fmt(r.humidity)} %
          </span>
          {r.pm25 != null && (
            <span title={tr("PM2,5", "PM2.5", "PM2,5", "PM2,5", "PM2,5")}>
              <Wind />
              {fmt(r.pm25)} µg/m³
            </span>
          )}
        </div>
        <div className="roomLink">
          <div>
            <span className="signalMeter" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={n <= bars ? "active" : ""} />
              ))}
            </span>
            <strong>{r.rssi == null ? "—" : r.rssi + " dBm"}</strong>
          </div>
          <div>
            <Clock3 size={15} />
            <span className="readingLabel">
              {tr(
                "Poslední měření",
                "Last reading",
                "Letzte Messung",
                "Laatste meting",
                "Dernière mesure",
              )}{" "}
            </span>
            <strong>{time}</strong>
          </div>
          {lost && (
            <p role="status">
              <strong>
                {!s?.thread
                  ? tr(
                      "Spojení s čidlem přerušeno",
                      "Sensor connection lost",
                      "Sensorverbindung unterbrochen",
                      "Sensorverbinding verbroken",
                      "Connexion au capteur perdue",
                    )
                  : tr(
                      "Čidlo neposílá nová data",
                      "No new sensor readings",
                      "Keine neuen Sensordaten",
                      "Geen nieuwe sensorgegevens",
                      "Aucune nouvelle mesure",
                    )}
              </strong>
              {tr(
                "Nechte čidlo zapnuté a zkuste ho přiblížit k centrále. Jakmile dorazí nové měření, zobrazí se automaticky.",
                "Keep the sensor powered and try moving it closer to the controller. New readings will appear automatically.",
                "Lassen Sie den Sensor eingeschaltet und bringen Sie ihn näher an die Zentrale. Neue Messwerte erscheinen automatisch.",
                "Laat de sensor aan en zet hem dichter bij de centrale. Nieuwe metingen verschijnen automatisch.",
                "Laissez le capteur allumé et rapprochez-le de la centrale. Les nouvelles mesures s’afficheront automatiquement.",
              )}
            </p>
          )}
        </div>
      </article>
    );
  }
  const connected = source === "USB" || source === "BLE";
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
          const house = tr("Dům", "House", "Haus", "Huis", "Maison");
          const night = tr("Noc", "Night", "Nacht", "Nacht", "Nuit");
          setProfiles({
            [unit]: {
              model: "ca180",
              name: "",
              tags: [house, t("Technická místnost")],
            },
            ...Object.fromEntries(
              [hub, buttonBase, ...rooms.map((r) => r.room - 1)].map((id) => [
                id,
                {
                  name: "",
                  tags:
                    id < 3
                      ? [house, night]
                      : roomNames[id] === "Technická místnost"
                        ? [house, t("Technická místnost")]
                        : [house],
                },
              ]),
            ),
          });
          setHistory(example(demo, Date.now()));
        }
        next = "/demo";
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
              <button
                aria-current={!docs ? "page" : undefined}
                onClick={() => navigate(sample ? "/demo" : "/")}
              >
                {t("Přehled")}
              </button>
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
        {notice && !connected && journal.text() && (
          <SupportLog journal={journal} />
        )}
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
              </div>
              {(sample ||
                (source === "USB" && s && supports(s, "commissioning"))) && (
                <button onClick={() => Modal("Přidat zařízení")} disabled={!s}>
                  <Plus />
                  {t("Přidat zařízení")}
                </button>
              )}
            </header>

            {!s && busy && phase ? (
              <section className="connectingAir">
                <Bluetooth size={28} aria-hidden="true" />
                <div role="status">
                  <h2>
                    {phase === "choose"
                      ? tr(
                          "Vyberte VeetrAir",
                          "Select VeetrAir",
                          "VeetrAir auswählen",
                          "Kies VeetrAir",
                          "Sélectionnez VeetrAir",
                        )
                      : phase === "connect"
                        ? tr(
                            "Připojuji přes Bluetooth…",
                            "Connecting via Bluetooth…",
                            "Bluetooth-Verbindung wird hergestellt…",
                            "Verbinden via Bluetooth…",
                            "Connexion Bluetooth…",
                          )
                        : phase === "verify"
                          ? tr(
                              "Ověřuji spojení přes Bluetooth…",
                              "Verifying Bluetooth connection…",
                              "Bluetooth-Verbindung wird geprüft…",
                              "Bluetooth-verbinding controleren…",
                              "Vérification de la connexion Bluetooth…",
                            )
                          : tr(
                              "Čekám na data z centrály…",
                              "Waiting for controller data…",
                              "Warten auf Daten der Zentrale…",
                              "Wachten op gegevens…",
                              "En attente des données…",
                            )}
                  </h2>
                  <p>
                    {phase === "choose"
                      ? tr(
                          "V okně Bluetooth vyberte centrálu a potvrďte připojení.",
                          "Select your controller in the Bluetooth window and confirm.",
                          "Wählen Sie die Zentrale im Bluetooth-Fenster und bestätigen Sie.",
                          "Kies de centrale in het Bluetooth-venster en bevestig.",
                          "Sélectionnez le boîtier dans la fenêtre Bluetooth et confirmez.",
                        )
                      : tr(
                          "Pokud se zobrazí výzva k zadání PINu, potvrďte ji v systémovém okně. U spárovaného zařízení se PIN obvykle nezadává.",
                          "Enter the PIN in the system dialog if prompted. Paired devices usually reconnect without a PIN.",
                          "Geben Sie die PIN auf Anfrage im Systemdialog ein. Gekoppelte Geräte brauchen meist keine PIN.",
                          "Voer de pincode in als daarom wordt gevraagd. Bij gekoppelde apparaten is dit meestal niet nodig.",
                          "Si demandé, saisissez le code PIN dans la fenêtre système. Il est rarement nécessaire pour un appareil déjà associé.",
                        )}
                  </p>
                </div>
                <button onClick={() => reset("")}>
                  {tr("Zrušit", "Cancel", "Abbrechen", "Annuleren", "Annuler")}
                </button>
              </section>
            ) : (
              !s && (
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
              )
            )}
            {s && (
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
              </div>
            )}
            {s && (
              <>
                <div className="deviceList">
                  <header className="row">
                    <h2>
                      {t("Zařízení")} · {ids.filter(matches).length}
                    </h2>
                  </header>
                  <div
                    className="tagStrip filters"
                    role="group"
                    aria-label={tr(
                      "Filtrovat zařízení",
                      "Filter devices",
                      "Geräte filtern",
                      "Apparaten filteren",
                      "Filtrer les appareils",
                    )}
                  >
                    {[
                      ["all", tr("Vše", "All", "Alle", "Alles", "Tout")],
                      ["sensors", sensorTitle],
                      ["buttons", buttonTitle],
                      ...tags.map((v) => [tagKey(v), v]),
                    ].map(([key, label]) => (
                      <button
                        key={key}
                        aria-pressed={filter === key}
                        onClick={() => setFilter(filter === key ? "all" : key)}
                      >
                        {key.startsWith("tag:") && <Tag size={14} />}
                        {label}
                      </button>
                    ))}
                  </div>
                  {storage === "error" && (
                    <p role="alert">
                      {tr(
                        "Tagy nelze načíst.",
                        "Cannot load tags.",
                        "Tags nicht verfügbar.",
                        "Tags niet beschikbaar.",
                        "Tags indisponibles.",
                      )}{" "}
                      <button
                        onClick={() =>
                          link.current && void loadProfiles(link.current)
                        }
                      >
                        {tr(
                          "Zkusit znovu",
                          "Retry",
                          "Erneut versuchen",
                          "Opnieuw",
                          "Réessayer",
                        )}
                      </button>
                    </p>
                  )}
                  {!ids.some(matches) && (
                    <p>
                      {tr(
                        "Filtru neodpovídá žádné zařízení.",
                        "No matching devices.",
                        "Keine passenden Geräte.",
                        "Geen apparaten gevonden.",
                        "Aucun appareil correspondant.",
                      )}
                    </p>
                  )}
                  {hasUnit && (
                    <section
                      className="servCard"
                      hidden={!showUnit}
                      data-online={servOnline}
                      aria-label={profile(unit).name}
                    >
                      <div className="servHeader">
                        <UnitImage model={profiles[unit]?.model} />
                        <div className="deviceHeading">
                          <div className="sensorRoute">
                            {tr(
                              "Rekuperace",
                              "Ventilation",
                              "Lüftung",
                              "Ventilatie",
                              "Ventilation",
                            )}{" "}
                            · SERV
                          </div>
                          {title(unit)}
                        </div>
                        {(!sample || boost) && (
                          <span className="badge">
                            {!servOnline
                              ? tr(
                                  "Bez spojení",
                                  "Disconnected",
                                  "Getrennt",
                                  "Niet verbonden",
                                  "Déconnecté",
                                )
                              : boost
                                ? t("Intenzivní")
                                : [
                                    t("Poslech"),
                                    t("Diagnostika"),
                                    t("Automatika"),
                                  ][s.mode]}
                          </span>
                        )}
                      </div>
                      <div className="vent">
                        <div className="speed">
                          <b>
                            {speed ? t("Stupeň ") + speed : t("Bez požadavku")}
                          </b>
                          <div>
                            {[1, 2, 3].map((i) => (
                              <i
                                key={i}
                                className={i <= (speed || 0) ? "on" : ""}
                              />
                            ))}
                          </div>
                        </div>
                        {sample ? (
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
                              onClick={() =>
                                Until(boost ? 0 : Date.now() + 900000)
                              }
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
                                      onChange={(e) =>
                                        setDuration(+e.target.value)
                                      }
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
                                    onClick={() =>
                                      remoteBoost(boost ? 0 : duration)
                                    }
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
                      </div>{" "}
                      {(source === "BLE" || source === "USB") &&
                        supports(s, "ventilation") &&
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
                    </section>
                  )}
                  {matches(hub) && (
                    <>
                      <AppRoute
                        key={source}
                        demo={sample}
                        usb={source === "USB"}
                        toUSB={() =>
                          connect(
                            "USB",
                            undefined,
                            false,
                            new AbortController(),
                          )
                        }
                        pairing={
                          source === "USB" &&
                          link.current?.send &&
                          !modal &&
                          supports(s, "blePair") && (
                            <PairingPin
                              known={!!known}
                              phase={phase}
                              switchToBle={(
                                reconnect,
                                controller,
                                beforeRead,
                              ) =>
                                connect(
                                  "BLE",
                                  reconnect ? known : undefined,
                                  false,
                                  controller,
                                  reconnect,
                                  beforeRead,
                                )
                              }
                              send={link.current.send}
                              reply={pinReply}
                            />
                          )
                        }
                      />
                      <section className="controllerCard">
                        <header>
                          <span className="hubRender">{photo(hub)}</span>
                          <div className="routeTitle">
                            {title(hub)}
                            {sample && (
                              <p>
                                {t(
                                  "Ukázkový režim · Ovládání mění pouze simulaci.",
                                )}
                              </p>
                            )}
                          </div>
                        </header>
                        <ControllerInfo
                          receivedAt={stamp}
                          key={session.current}
                          s={s}
                          sample={sample}
                          buttons={
                            ids.filter((id) => id >= buttonBase && id < unit)
                              .length
                          }
                          observed={monitoring.current.summary(now)}
                          backup={
                            (sample || storage === "hub") && (
                              <Backup
                                ids={ids}
                                profile={profile}
                                restore={async (items) => {
                                  if (sample) {
                                    setProfiles((prev) => ({
                                      ...prev,
                                      ...items,
                                    }));
                                    setFilter("all");
                                    return;
                                  }
                                  const active = link.current;
                                  if (!active?.profiles || storage !== "hub")
                                    throw Error();
                                  const exchange = active.profiles;
                                  try {
                                    const before = await readCatalog(exchange);
                                    for (const id of Object.keys(items).map(
                                      Number,
                                    )) {
                                      if (
                                        !before[id] ||
                                        JSON.stringify(before[id]) !==
                                          JSON.stringify(profiles[id])
                                      )
                                        throw Error();
                                    }
                                    for (const id of Object.keys(items).map(
                                      Number,
                                    )) {
                                      if (link.current !== active)
                                        throw Error();
                                      await writeProfile(
                                        exchange,
                                        id,
                                        items[id],
                                      );
                                    }
                                    const saved = await readCatalog(exchange);
                                    if (link.current !== active) throw Error();
                                    setProfiles(saved);
                                    setFilter("all");
                                    for (const id of Object.keys(items).map(
                                      Number,
                                    )) {
                                      if (
                                        JSON.stringify(saved[id]) !==
                                        JSON.stringify(items[id])
                                      )
                                        throw Error();
                                    }
                                  } catch (e) {
                                    if (link.current === active)
                                      await loadProfiles(active);
                                    throw e;
                                  }
                                }}
                              />
                            )
                          }
                          log={!sample && <SupportLog journal={journal} />}
                          updateLink={
                            source === "USB" ? link.current?.update : undefined
                          }
                          onRestart={(version) => {
                            if (!s.info?.profile) return;
                            journal.event("update");
                            target.current = {
                              version,
                              profile: s.info.profile,
                            };
                            reset(
                              tr(
                                "Přenos dokončen. Po restartu připojte stejnou centrálu přes USB a vyčkejte na potvrzení verze.",
                                "Transfer complete. Reconnect the same controller via USB after reboot to verify.",
                                "Übertragung abgeschlossen. Nach Neustart dieselbe Zentrale per USB zur Prüfung verbinden.",
                                "Overdracht voltooid. Verbind dezelfde centrale via USB na herstart voor controle.",
                                "Transfert terminé. Reconnectez la même centrale par USB après redémarrage pour vérification.",
                              ),
                            );
                          }}
                          restart={
                            source === "USB" ? link.current?.restart : undefined
                          }
                          reset={reset}
                        >
                          {sample ? (
                            <DemoApiKeys />
                          ) : (
                            supports(s, "apiKeys") &&
                            source === "USB" &&
                            link.current?.send && (
                              <ApiKeys
                                send={link.current.send}
                                reply={apiReply}
                                armed={!pending.current && windowEnd > now}
                              />
                            )
                          )}
                        </ControllerInfo>
                      </section>
                    </>
                  )}
                  {showThread && (
                    <div
                      className="threadRoute"
                      data-online={!!s.thread}
                      role="status"
                    >
                      <span>
                        Thread · {s.thread ? t("připojeno") : t("odpojeno")}
                      </span>
                    </div>
                  )}
                  <div className="sensorCards grid">
                    {visible.map((r) => room(r))}
                    {ids
                      .filter(
                        (id) =>
                          id !== hub &&
                          id !== unit &&
                          matches(id) &&
                          !list.some((r) => r.room - 1 === id),
                      )
                      .map((id) => (
                        <article key={id}>
                          <header>
                            {photo(id)}
                            <div className="deviceHeading">
                              <div className="sensorRoute">
                                {t(id >= buttonBase ? "Tlačítko" : "Čidlo")}{" "}
                                {(id % buttonBase) + 1}
                                {!showThread && " · Thread"}
                              </div>
                              {title(id)}
                            </div>
                          </header>
                        </article>
                      ))}
                  </div>
                </div>
                {!sample &&
                  matches(hub) &&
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
                {filter === "all" && !list.length && (
                  <p>{t("Žádná připojená čidla.")}</p>
                )}
                {(filter === "all" ||
                  visible.length > 0 ||
                  showUnit ||
                  matches(hub)) && (
                  <Trend
                    key={source + filter}
                    archive={source === "USB" ? archive : undefined}
                    points={history}
                    rooms={list}
                    name={name}
                    demo={sample}
                    include={(id) => matches(id - 1)}
                    controller={hasUnit ? showUnit : matches(hub)}
                  />
                )}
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
      {editing !== undefined && s && (
        <Dialog
          title={tr(
            "Upravit zařízení",
            "Edit device",
            "Gerät bearbeiten",
            "Apparaat bewerken",
            "Modifier l’appareil",
          )}
          close={() => edit(undefined)}
        >
          {storage === "loading" || storage === "error" ? (
            <p>
              {storage === "loading"
                ? tr("Načítám…", "Loading…", "Laden…", "Laden…", "Chargement…")
                : tr(
                    "Tagy nelze načíst.",
                    "Cannot load tags.",
                    "Tags nicht verfügbar.",
                    "Tags niet beschikbaar.",
                    "Tags indisponibles.",
                  )}
            </p>
          ) : (
            <TagEditor
              initial={profile(editing)}
              choices={tags}
              storage={sample ? "demo" : storage}
              save={async (value) => {
                const active = link.current;
                if (!sample) {
                  if (storage !== "hub" || !active?.profiles) throw Error();
                  await writeProfile(active.profiles, editing, value);
                  const saved = await readCatalog(active.profiles);
                  if (active !== link.current) return;
                  const confirmed = saved[editing];
                  if (
                    !confirmed ||
                    confirmed.name !== value.name ||
                    confirmed.model !== value.model ||
                    JSON.stringify(confirmed.tags) !==
                      JSON.stringify(value.tags)
                  )
                    throw Error("Profile verification failed");
                  setProfiles(saved);
                } else setProfiles((prev) => ({ ...prev, [editing]: value }));
                if (
                  filter.startsWith("tag:") &&
                  !value.tags.some((tag) => tagKey(tag) === filter)
                )
                  setFilter("all");
                edit(undefined);
              }}
            />
          )}
        </Dialog>
      )}
      {modal && (
        <Dialog close={() => Modal("")} title={t(modal)}>
          {modal === "Připojit centrálu" ? (
            <>
              <p>
                {offerReconnect
                  ? tr(
                      "Po obnovení stránky je potřeba znovu vybrat VeetrAir v prohlížeči.",
                      "After refreshing, select VeetrAir again in your browser.",
                      "Wählen Sie nach dem Neuladen VeetrAir erneut im Browser aus.",
                      "Selecteer VeetrAir na het vernieuwen opnieuw in de browser.",
                      "Après l’actualisation, sélectionnez à nouveau VeetrAir dans le navigateur.",
                    )
                  : t(
                      "Pro první připojení přes Bluetooth podržte PAIR na 3 sekundy a vyberte VeetrAir. Bez displeje připojte centrálu přes USB a zvolte Přehled → USB → Přepnout na Bluetooth.",
                    )}
              </p>
              {known && (
                <button
                  className="primary"
                  onClick={() => connect("BLE", known)}
                >
                  <Bluetooth /> {reconnectLabel}
                </button>
              )}
              <button
                className={known ? undefined : "primary"}
                disabled={!navigator.bluetooth}
                onClick={() =>
                  connect(
                    "BLE",
                    undefined,
                    false,
                    undefined,
                    offerReconnect && !known,
                  )
                }
              >
                <Bluetooth />
                {!navigator.bluetooth
                  ? t("Bluetooth není dostupný")
                  : offerReconnect && !known
                    ? reconnectLabel
                    : t("Vyhledat přes Bluetooth")}
              </button>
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
                  navigate("/demo");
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
