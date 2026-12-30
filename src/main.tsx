import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bluetooth,
  Usb,
  Wind,
  Fan,
  Plus,
  ChevronRight,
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
import { ble, usb, type Link } from "./link";
import { pair, type State, type Room } from "./protocol";
import "./base.css";
import "./style.css";

const names = [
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
const demo: State = {
  rooms,
  mode: 2,
  thread: 1,
  lan: 1,
  peak: 1072,
  requested: 2,
  level_raw: 2,
  buttons: 1,
};
const fmt = (n: number | null) => (n == null ? "–" : n.toLocaleString("cs-CZ"));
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
          <button aria-label="Zavřít" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
function PairForm({
  live,
  active,
  done,
}: {
  live: boolean;
  active: boolean;
  done: (command: string, name: string) => void;
}) {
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
      E("Našel jsem jiný QR kód. Použij kód u loga Matter.");
      return false;
    }
    try {
      pair(1, false, text);
    } catch {
      E("Nepodporovaný formát Matter kódu. Zkus číselný kód.");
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
          "Kód se nepodařilo přečíst. Zkus ostřejší fotku nebo zadej 11 číslic.",
        );
    } catch {
      E("Fotku nelze načíst. Zkus JPEG nebo PNG.");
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
                "Kód zatím nevidím. Zkus víc světla nebo vyber fotku štítku.",
              );
          } catch {
            Q(false);
            Hint("");
            E("Čtení obrazu selhalo. Vyber fotku nebo zadej kód ručně.");
          }
        }, 240);
      } catch {
        if (active) {
          E("Kamera není dostupná. Zadej číselný kód.");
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
            name.trim() || names[slot - 1] || "Pokoj " + slot,
          );
        } catch (e) {
          E((e as Error).message);
        }
      }}
    >
      <p>
        {live
          ? "Podrž na centrále PAIR alespoň půl sekundy. Pro párování máš dvě minuty. Číslo musí být volné pro daný typ."
          : "Ukázka přiřazení místnosti. Kód zůstane v prohlížeči a žádné zařízení se nespáruje."}
      </p>
      <label>
        Zařízení
        <select value={+button} onChange={(e) => B(e.target.value === "1")}>
          <option value="0">Čidlo</option>
          <option value="1">Tlačítko</option>
        </select>
      </label>
      <label>
        Číslo zařízení
        <input
          type="number"
          min="1"
          max="8191"
          required
          value={slot || ""}
          onChange={(e) => S(+e.target.value)}
        />
      </label>
      <label>
        Místnost
        <input
          placeholder={names[slot - 1] || "Pokoj " + slot}
          value={name}
          onChange={(e) => N(e.target.value)}
          maxLength={36}
        />
      </label>
      <label>
        Kód Matter
        <input
          type="password"
          autoComplete="off"
          placeholder="11 číslic nebo MT:…"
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
        {scan ? "Vypnout kameru" : "Načíst QR kód"}
      </button>
      {hint && <p role="status">{hint}</p>}
      {scan && (
        <>
          <div className="scanview">
            <video muted playsInline ref={video} />
          </div>
          <p>Miř doprostřed. Kód by měl zabírat asi polovinu šířky rámečku.</p>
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
        {reading ? "Čtu fotku…" : "Načíst QR z fotky"}
      </button>

      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        disabled={scan || reading || (live && !active)}
      >
        {live
          ? active
            ? "Spárovat přes USB"
            : "Čekám na PAIR"
          : "Vyzkoušet přiřazení"}
      </button>
    </form>
  );
}

function App() {
  const [source, Source] = useState<"demo" | "USB" | "BLE" | "offline">("demo"),
    [state, State] = useState<State | null>(demo),
    [page, Page] = useState("Přehled"),
    [modal, Modal] = useState(""),
    [notice, Note] = useState(""),
    [busy, Busy] = useState(false);
  const [level, Level] = useState(0),
    [until, Until] = useState(0),
    [now, Now] = useState(Date.now()),
    [stamp, Stamp] = useState(0),
    [windowEnd, WindowEnd] = useState(0);
  const [aliases, Aliases] = useState<Record<string, string>>(() =>
    JSON.parse(localStorage.getItem("air.names") || "{}"),
  );
  const link = useRef<Link>(),
    session = useRef(0),
    pending = useRef<{ key: string; name: string; expires: number }>();
  const sample = source === "demo",
    stale = !sample && now - stamp > 16000;
  useEffect(() => {
    if (pending.current && pending.current.expires <= now) {
      pending.current = undefined;
      Note(
        "Centrála nepotvrdila párování. Zkontroluj zařízení před dalším pokusem.",
      );
    }
  }, [now]);
  const s = stale ? null : state,
    boost = sample && until > now;
  const name = (id: number) =>
    aliases[source + " room " + id] ||
    (sample ? names[id - 1] : null) ||
    "Místnost " + id;
  function reset(text: string) {
    session.current++;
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
    localStorage.setItem("air.names", JSON.stringify(next));
    Aliases(next);
  }
  async function connect(kind: "USB" | "BLE") {
    reset("");
    Busy(true);
    const id = session.current;
    const lost = () => {
      if (session.current === id)
        reset("Spojení se přerušilo. Připoj centrálu znovu.");
    };
    const data = (v: State) => {
      if (session.current === id) {
        State(v);
        Stamp(Date.now());
      }
    };
    function feedback(line: string) {
      if (id !== session.current) return;
      if (line === "pair/unpair 120s") {
        WindowEnd(Date.now() + 120000);
        return;
      }
      const p = pending.current;
      if (!p || p.expires < Date.now()) return;
      if (line === "paired " + p.key) {
        save("USB " + p.key, p.name);
        Note("Spárováno · " + p.name);
      } else if (line.startsWith("paired ")) return;
      else
        Note(
          line === "slot unavailable"
            ? "Číslo je obsazené."
            : "Párování se nezdařilo.",
        );
      pending.current = undefined;
    }
    try {
      const l = await (kind === "USB"
        ? usb(data, lost, feedback)
        : ble(data, lost));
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
            ? "Výběr zařízení byl zrušen."
            : "Spojení se nezdařilo. Zkontroluj firmware a oprávnění prohlížeče.",
        );
    }
  }
  const list = s?.rooms || [],
    peak = s?.peak || 0,
    worst = list.find((r) => r.co2 === peak);
  const speed = boost ? 3 : sample ? level || 2 : s?.requested;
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
        {page === "Místnosti" && <p>PM2,5 · {fmt(r.pm25)} µg/m³</p>}
      </article>
    );
  }
  const connected = source === "USB" || source === "BLE";
  return (
    <>
      <nav>
        <div className="wrap">
          <strong>
            <img src="/favicon.svg" alt="" />
            Veetr <em>Air</em>
          </strong>
          <div className="tabs">
            {["Přehled", "Místnosti", "Zařízení"].map((p) => (
              <button
                key={p}
                aria-current={page === p ? "page" : undefined}
                onClick={() => Page(p)}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="tools">
            <ThemeToggle />
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                connected ? reset("") : Modal("Připojit centrálu")
              }
            >
              {connected ? <Power /> : <Bluetooth />}
              {connected ? "Odpojit" : busy ? "Připojuji…" : "Připojit"}
            </button>
          </div>
        </div>
      </nav>
      <main className="wrap">
        <header className="heading">
          <div>
            <div className="eyebrow">
              <House size={16} />{" "}
              {sample
                ? "Chata · Ukázková data"
                : connected
                  ? "Veetr Air · " + source
                  : "Bez připojení"}
            </div>
            <h1>{page === "Přehled" ? "Vzduch v domě" : page}</h1>
          </div>
          {(sample || source === "USB") && (
            <button onClick={() => Modal("Přidat zařízení")} disabled={!s}>
              <Plus />
              Přidat zařízení
            </button>
          )}
        </header>
        {notice && <p role="status">{notice}</p>}
        {!s && (
          <section>
            <h2>
              {busy
                ? "Připojuji…"
                : connected
                  ? stale
                    ? "Centrála neodpovídá"
                    : "Čekám na data"
                  : "Připoj centrálu"}
            </h2>
            <p>
              {connected
                ? "Zkontroluj spojení. Hodnoty se zobrazí po přijetí platné zprávy."
                : "Připoj se přes Bluetooth nebo USB, případně si prohlédni ukázku."}
            </p>
            {!connected && !busy && (
              <button
                onClick={() => {
                  reset("");
                  Source("demo");
                  State(demo);
                }}
              >
                Otevřít ukázku
              </button>
            )}
          </section>
        )}
        {s && page === "Přehled" && (
          <div className="hero">
            <section className="peak">
              <div className="eyebrow">
                <Activity /> Nejvyšší CO₂
              </div>
              <div className="big">
                {peak ? fmt(peak) : "–"} <small>ppm</small>
              </div>
              <div className={color(peak || null) + " flag"}>
                <span className="dot" />
                {worst
                  ? name(worst.room)
                  : peak
                    ? "Nejvyšší hodnota"
                    : "Bez měření"}
              </div>
              <svg className="flow" viewBox="0 0 360 200" aria-hidden="true">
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
                  <Fan /> Větrání
                </h2>
                <span className="badge">
                  {boost
                    ? "Intenzivní"
                    : sample && level
                      ? "Ručně"
                      : ["Poslech", "Diagnostika", "Automatika"][s.mode]}
                </span>
              </header>
              <div className="speed">
                <b>{speed ? "Stupeň " + speed : "Bez požadavku"}</b>
                <div>
                  {[1, 2, 3].map((i) => (
                    <i key={i} className={i <= (speed || 0) ? "on" : ""} />
                  ))}
                </div>
              </div>
              {sample ? (
                <div className="controls">
                  <select
                    aria-label="Režim větrání"
                    value={level}
                    onChange={(e) => {
                      Level(+e.target.value);
                      Until(0);
                    }}
                  >
                    {["Automaticky", "Stupeň 1", "Stupeň 2", "Stupeň 3"].map(
                      (l, i) => (
                        <option key={l} value={i}>
                          {l}
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    onClick={() => Until(boost ? 0 : Date.now() + 900000)}
                  >
                    <Clock3 />
                    {boost
                      ? "Ukončit · " + Math.ceil((until - now) / 60000) + " min"
                      : "Zesílit na 15 min"}
                  </button>
                </div>
              ) : (
                <p>
                  Požadavek centrály · hlášení jednotky{" "}
                  {s.level_raw >= 2 && s.level_raw <= 4 ? s.level_raw - 1 : "–"}
                </p>
              )}
            </section>
          </div>
        )}
        {s && page !== "Zařízení" && (
          <>
            <header className="row">
              <h2>
                {page === "Přehled" ? "Místnosti" : "Hodnoty čidel"} ·{" "}
                {list.length}
              </h2>
              {page === "Přehled" && !!list.length && (
                <button onClick={() => Page("Místnosti")}>
                  Podrobnosti <ChevronRight />
                </button>
              )}
            </header>
            <div className="grid">{list.map(room)}</div>
            {!list.length && (
              <p>
                {source === "USB"
                  ? "USB konzole poskytuje souhrn, jednotlivá měření neposílá."
                  : "Žádná připojená čidla."}
              </p>
            )}
          </>
        )}
        {s && page === "Zařízení" && (
          <section>
            <h2>
              <Radio /> Veetr Air
            </h2>
            <p>
              Thread · {s.thread ? "připojeno" : "odpojeno"}　 Ethernet ·{" "}
              {s.lan ? "připojeno" : "odpojeno"}
            </p>
            {list.map((r) => (
              <p key={r.room}>
                Čidlo {r.room} · {name(r.room)}
              </p>
            ))}
            {sample && (
              <p>
                <MousePointerClick /> Tlačítko 1 ·{" "}
                {aliases["demo button 1"] || "WC"}
              </p>
            )}
            {Object.entries(aliases)
              .filter(
                ([k]) =>
                  k.startsWith(source + " ") &&
                  !(
                    sample &&
                    (k === "demo button 1" ||
                      list.some((r) => k === "demo room " + r.room))
                  ),
              )
              .map(([k, v]) => (
                <p key={k}>
                  {k.includes("button") ? "Tlačítko" : "Čidlo"}{" "}
                  {k.split(" ")[2]} · {v}
                </p>
              ))}
            <p>Názvy přiřazených místností jsou uložené v tomto prohlížeči.</p>
          </section>
        )}
        <footer>
          {sample
            ? "Ukázkový režim · Ovládání mění pouze simulaci."
            : connected
              ? "Pouze místní připojení · " + source
              : ""}
          <a href="https://github.com/veetrlabs/veetr-air">
            GitHub <ArrowUpRight />
          </a>
        </footer>
      </main>
      {modal && (
        <Dialog close={() => Modal("")} title={modal}>
          {modal === "Připojit centrálu" ? (
            <>
              <p>
                Bluetooth vyžaduje firmware s novou službou Veetr Air. Pro
                současný prototyp použij USB na počítači.
              </p>
              <button
                className="primary"
                disabled={!navigator.bluetooth}
                onClick={() => connect("BLE")}
              >
                <Bluetooth />
                {navigator.bluetooth
                  ? "Vyhledat přes Bluetooth"
                  : "Bluetooth není dostupný"}
              </button>
              <button
                disabled={!("serial" in navigator)}
                onClick={() => connect("USB")}
              >
                <Usb />
                {"serial" in navigator
                  ? "Připojit přes USB"
                  : "USB není dostupné"}
              </button>
              <p>
                Pokud prohlížeč připojení nenabízí, použij Chrome na počítači.
              </p>
            </>
          ) : (
            <PairForm
              live={!sample}
              active={!pending.current && windowEnd > now}
              done={(cmd, n) => {
                const [verb, num] = cmd.split(" "),
                  key = (verb === "pair" ? "room " : "button ") + num;
                Modal("");
                if (sample) {
                  save("demo " + key, n);
                  Page("Zařízení");
                  Note("Ukázkové přiřazení · " + n);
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
                  name: n,
                  expires: Date.now() + 120000,
                };
                Note("Čekám na potvrzení centrály…");
                link.current.send(cmd).catch(() => {
                  if (pending.current?.key === key) {
                    pending.current = undefined;
                    Note("Odeslání selhalo.");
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
    <App />
  </ThemeProvider>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js");
