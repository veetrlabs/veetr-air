import { mergeMinutes, archiveCsv, type Archive } from "./archive";
import { useLang } from "./language";
import { useMemo, useState } from "react";
import {
  demoPage,
  fanProfiles,
  periods,
  type Period,
  type Point,
} from "./history";
import type { Room } from "./protocol";
const colors = [
  "var(--co2)",
  "var(--fan)",
  "#77bbff",
  "#d0a6ff",
  "#ff90a7",
  "#b9e97a",
];
type Line = {
  exterior?: boolean;
  label: string;
  color: string;
  read: (p: Point) => number | null | undefined;
};
type Axis = {
  key: string;
  label: string;
  unit: string;
  lines: Line[];
  step: number;
};
export function Trend({
  archive,
  points: live,
  rooms,
  name,
  demo,
  include,
  controller,
}: {
  archive?: Archive;
  points: Point[];
  rooms: Room[];
  name: (id: number) => string;
  demo: boolean;
  include: (id: number) => boolean;
  controller: boolean;
}) {
  const { tr, t } = useLang();
  const [hidden, hide] = useState<string[]>([]),
    [cursor, focus] = useState<number>();
  const [period, setPeriod] = useState<Period>("hour");
  const [hours, setHours] = useState(1);
  const cutoff = (live.at(-1)?.time ?? Date.now()) - hours * 3600000;
  const stored = useMemo(
    () => archive?.points.filter((p) => p.time >= cutoff) ?? [],
    [archive, cutoff],
  );
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([archiveCsv(stored)], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "veetr-air-" + hours + "h.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const [page, setPage] = useState(0);
  const { data, step, oldest } = useMemo(
    () =>
      demo && live.length
        ? demoPage(live, period, page)
        : {
            data: archive ? mergeMinutes(stored, live, cutoff) : live,
            step: 5000,
            oldest: true,
          },
    [demo, live, period, page, archive, stored, cutoff],
  );
  const move = (n: number) => {
    focus(undefined);
    setPage(n);
  };
  const locale = tr("cs-CZ", "en-GB", "de-DE", "nl-NL", "fr-FR");
  const clock = new Intl.DateTimeFormat(locale, {
    ...(period !== "hour" || hours >= 24
      ? ({ day: "numeric", month: "short" } as const)
      : {}),
    ...(period === "year" ? ({ year: "numeric" } as const) : {}),
    hour: "2-digit",
    minute: "2-digit",
    second: demo ? undefined : "2-digit",
  });
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const end = data.at(-1)?.time ?? Date.now(),
    start = Math.min(end - 60000, data[0]?.time ?? end);
  const x = (p: Point) => (100 * (p.time - start)) / (end - start);
  const selected =
    cursor == null
      ? data.at(-1)
      : data.reduce(
          (best, p) =>
            Math.abs(x(p) - cursor) < Math.abs(x(best) - cursor) ? p : best,
          data[0],
        );
  const maxGap = demo ? step * 1.1 : archive ? 75000 : 16000;
  const ticksFormat = new Intl.DateTimeFormat(
    locale,
    hours >= 24
      ? { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }
      : period === "hour" || period === "day"
        ? { hour: "2-digit", minute: "2-digit" }
        : period === "year"
          ? { month: "short", year: "2-digit" }
          : { day: "numeric", month: "numeric" },
  );
  const range = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(period === "hour"
      ? ({ hour: "2-digit", minute: "2-digit" } as const)
      : {}),
  });
  const heaterLabel = tr(
    "Předehřev",
    "Preheater",
    "Vorheizung",
    "Voorverwarming",
    "Préchauffage",
  );
  const heat = selected?.preheating;
  const heatStatus =
    heat == null
      ? tr(
          "Bez dat",
          "No data",
          "Keine Daten",
          "Geen gegevens",
          "Aucune donnée",
        )
      : heat
        ? tr("Zapnuto", "On", "Ein", "Aan", "Marche")
        : tr("Vypnuto", "Off", "Aus", "Uit", "Arrêt");
  const showHeat = data.some((p) => p.preheating != null);
  const ids = [
    ...new Set([
      ...rooms.map((r) => r.room),
      ...data.flatMap((p) => Object.keys(p.rooms).map(Number)),
    ]),
  ].sort((a, b) => a - b);
  const sources = ids
    .map((id, i) => ({
      id,
      label: name(id),
      color: colors[i] ?? `hsl(${(i * 137.508) % 360} 80% 75%)`,
    }))
    .filter((r) => include(r.id));
  const enabled = (key: string) => !hidden.includes(key);
  const metrics = [
    ["co2", "CO₂", "ppm", 100],
    [
      "temperature",
      tr("Teplota", "Temperature", "Temperatur", "Temperatuur", "Température"),
      "°C",
      1,
    ],
    [
      "humidity",
      tr("Vlhkost", "Humidity", "Luftfeuchte", "Luchtvochtigheid", "Humidité"),
      "%",
      5,
    ],
    ["pm25", tr("PM2,5", "PM2.5", "PM2,5", "PM2,5", "PM2,5"), "µg/m³", 1],
  ] as const;
  const axes: Axis[] = metrics.map(([key, label, unit, step]) => ({
    key,
    label,
    unit,
    step,
    lines: sources
      .filter((r) => enabled(String(r.id)))
      .map((r) => ({ ...r, read: (p: Point) => p.rooms[r.id]?.[key] })),
  }));
  if (data.some((p) => sources.some((r) => p.rooms[r.id]?.rssi != null))) {
    axes.push({
      key: "rssi",
      label: tr(
        "Síla signálu Thread",
        "Thread signal strength",
        "Thread-Signalstärke",
        "Thread-signaalsterkte",
        "Puissance du signal Thread",
      ),
      unit: "dBm",
      step: 5,
      lines: sources
        .filter((r) => enabled(String(r.id)))
        .map((r) => ({ ...r, read: (p) => p.rooms[r.id]?.rssi })),
    });
  }
  const exterior = {
    label: tr("Exteriér", "Outdoors", "Außen", "Buiten", "Extérieur"),
    color: "#e1efff",
    exterior: true,
  };
  const hasExterior =
    controller &&
    data.some((p) => p.outdoor != null || p.outdoorHumidity != null);
  if (hasExterior && enabled("outside")) {
    for (const a of axes) {
      if (a.key === "temperature")
        a.lines.push({ ...exterior, read: (p) => p.outdoor });
      if (a.key === "humidity")
        a.lines.push({ ...exterior, read: (p) => p.outdoorHumidity });
    }
  }
  if (!ids.length)
    axes[0].lines = [
      {
        label: "Maximum",
        color: "var(--blue)",
        read: (p) => p.peak,
      },
    ];
  if (demo && controller) {
    axes.push({
      key: "unit",
      label: tr(
        "Teploty jednotky",
        "Unit temperatures",
        "Gerätetemperaturen",
        "Unittemperaturen",
        "Températures de la VMC",
      ),
      unit: "°C",
      step: 5,
      lines: ["#77bbff", "#61f1cf", "#ffc360", "#d0a6ff"].map((color, i) => ({
        label: "T" + (i + 1),
        color,
        read: (p) => p.temperatures?.[i],
      })),
    });
  }
  if (
    controller &&
    (demo || data.some((p) => p.supply != null || p.extract != null))
  )
    axes.push({
      key: "fan",
      label: tr(
        "Větrání",
        "Ventilation",
        "Lüftung",
        "Ventilatie",
        "Ventilation",
      ),
      unit: "%",
      step: 25,
      lines: [
        {
          label: tr("Přívod", "Supply", "Zuluft", "Toevoer", "Soufflage"),
          color: "var(--co2)",
          read: (p) => p.supply,
        },
        {
          label: tr("Odtah", "Extract", "Abluft", "Afvoer", "Extraction"),
          color: "var(--fan)",
          read: (p) => p.extract,
        },
      ],
    });
  function toggle(key: string, label: string, color?: string) {
    return (
      <button
        key={key}
        aria-pressed={enabled(key)}
        onClick={() =>
          hide((old) =>
            old.includes(key) ? old.filter((v) => v !== key) : [...old, key],
          )
        }
      >
        {color && <i style={{ background: color }} />}
        {label}
      </button>
    );
  }
  const ticks = (
    <div className="ticks">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <span key={f}>{ticksFormat.format(start + f * (end - start))}</span>
      ))}
    </div>
  );
  return (
    <section className="trend airChart">
      <div className="historyHeading">
        <h2>
          {tr("Historie", "History", "Verlauf", "Historie", "Historique")}
        </h2>
        {archive && (
          <div
            className="historyPeriods"
            role="group"
            aria-label={tr(
              "Období",
              "Time range",
              "Zeitraum",
              "Periode",
              "Période",
            )}
          >
            {[1, 6, 12, 24, 48].map((n) => (
              <button
                key={n}
                aria-pressed={hours === n}
                onClick={() => {
                  focus(undefined);
                  setHours(n);
                }}
              >
                {n} h
              </button>
            ))}
            <button
              disabled={!stored.length || archive.state !== "ready"}
              onClick={download}
              aria-label={tr(
                "Stáhnout minutový archiv CSV",
                "Download minute archive CSV",
                "Minutenarchiv CSV herunterladen",
                "Minutenarchief CSV downloaden",
                "Télécharger les minutes en CSV",
              )}
            >
              ↓ CSV
            </button>
          </div>
        )}
        {demo && (
          <div
            className="historyPeriods"
            role="group"
            aria-label={tr(
              "Období",
              "Time range",
              "Zeitraum",
              "Periode",
              "Période",
            )}
          >
            {periods.map((unit, i) => (
              <button
                key={unit}
                aria-pressed={unit === period}
                onClick={() => {
                  setPeriod(unit);
                  move(0);
                }}
              >
                {
                  tr(
                    ["Hodina", "Den", "Týden", "Měsíc", "Rok"],
                    ["Hour", "Day", "Week", "Month", "Year"],
                    ["Stunde", "Tag", "Woche", "Monat", "Jahr"],
                    ["Uur", "Dag", "Week", "Maand", "Jaar"],
                    ["Heure", "Jour", "Semaine", "Mois", "Année"],
                  )[i]
                }
              </button>
            ))}
          </div>
        )}
      </div>
      {demo && (
        <div className="historyPage">
          <button
            disabled={oldest}
            onClick={() => move(page + 1)}
            aria-label={tr(
              "Předchozí období",
              "Previous period",
              "Vorheriger Zeitraum",
              "Vorige periode",
              "Période précédente",
            )}
          >
            ←
          </button>
          <strong aria-live="polite">{range.formatRange(start, end)}</strong>
          <button
            disabled={!page}
            onClick={() => move(page - 1)}
            aria-label={tr(
              "Další období",
              "Next period",
              "Nächster Zeitraum",
              "Volgende periode",
              "Période suivante",
            )}
          >
            →
          </button>
          <button disabled={!page} onClick={() => move(0)}>
            {tr("Nyní", "Latest", "Jetzt", "Nu", "Maintenant")}
          </button>
        </div>
      )}
      {(ids.length > 0 || hasExterior) && (
        <div className="switches">
          {sources.map((r) => toggle(String(r.id), r.label, r.color))}
          {hasExterior && toggle("outside", exterior.label, exterior.color)}
        </div>
      )}
      <div className="trendBar">
        <span>
          {demo && period !== "hour"
            ? tr(
                "Simulace · Ve všední dny je přes den dům prázdný, v pátek a sobotu večer přijde návštěva.",
                "Simulation · Empty on workdays during the day, guests on Friday and Saturday evenings.",
                "Simulation · Werktags tagsüber außer Haus, am Freitag- und Samstagabend Gäste.",
                "Simulatie · Overdag op werkdagen afwezig, gasten op vrijdag- en zaterdagavond.",
                "Simulation · Absence en journée en semaine, invités vendredi et samedi soir.",
              )
            : demo
              ? t("Ukázkový průběh")
              : archive
                ? archive.state === "loading"
                  ? tr(
                      "Načítám archiv…",
                      "Loading history…",
                      "Lade Archiv…",
                      "Archief laden…",
                      "Chargement…",
                    )
                  : archive.state === "error"
                    ? tr(
                        "Archiv se nepodařilo načíst. Zkontrolujte USB.",
                        "Archive unavailable. Check USB.",
                        "Archiv nicht verfügbar. USB prüfen.",
                        "Archief niet beschikbaar. Controleer USB.",
                        "Archive indisponible. Vérifiez USB.",
                      )
                    : tr(
                        "Minutové záznamy v zařízení",
                        "Minute records on device",
                        "Minutenwerte auf dem Gerät",
                        "Minuutmetingen op apparaat",
                        "Relevés par minute sur l’appareil",
                      ) +
                      " · " +
                      stored.length
                : t("Pouze během tohoto připojení")}
        </span>
        {hidden.length > 0 && (
          <button onClick={() => hide([])}>
            {tr(
              "Zobrazit vše",
              "Show all",
              "Alle anzeigen",
              "Alles tonen",
              "Tout afficher",
            )}
          </button>
        )}
      </div>
      {ticks}
      {axes.map((a) => {
        const fan = a.key === "fan";
        let min = Infinity,
          max = -Infinity;
        for (const l of a.lines)
          for (const p of data) {
            const v = l.read(p);
            if (v != null) {
              min = Math.min(min, v);
              max = Math.max(max, v);
            }
          }
        const low = fan ? 0 : Math.floor(min / a.step) * a.step,
          high = fan
            ? 100
            : Math.max(low + a.step, Math.ceil(max / a.step) * a.step);
        const y = (v: number) => (100 * (high - v)) / (high - low);
        return (
          <div key={a.key} className="axis">
            <div className="axisTitle">
              <strong>
                {a.label} <small>{a.unit}</small>
              </strong>
              {selected && min !== Infinity && (
                <>
                  <time>{clock.format(selected.time)}</time>
                  {a.lines.map((l) => {
                    const value = l.read(selected);
                    return (
                      <span
                        key={l.label + l.color}
                        title={l.label}
                        aria-label={
                          l.label +
                          " " +
                          (value == null ? "—" : fmt.format(value)) +
                          " " +
                          a.unit
                        }
                      >
                        <i style={{ background: l.color }} />
                        {(fan || a.key === "unit" || l.exterior) &&
                          l.label + " "}
                        {value == null ? "—" : fmt.format(value)}
                      </span>
                    );
                  })}
                </>
              )}
            </div>
            {min === Infinity ? (
              <div className="sub">
                {!a.lines.length
                  ? tr(
                      "Vyberte místnost",
                      "Select a room",
                      "Raum auswählen",
                      "Kies een kamer",
                      "Choisir une pièce",
                    )
                  : tr(
                      "Bez dat",
                      "No data",
                      "Keine Daten",
                      "Geen gegevens",
                      "Aucune donnée",
                    )}
              </div>
            ) : (
              <div
                className="plot"
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") focus(undefined);
                }}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  focus(((e.clientX - r.left) * 100) / r.width);
                }}
              >
                {[0, 25, 50, 75, 100].map((f) => (
                  <div className="rule" key={f} style={{ top: f + "%" }}>
                    {f % 50 === 0 && (
                      <span>{fmt.format(high - ((high - low) * f) / 100)}</span>
                    )}
                  </div>
                ))}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  {a.lines.map((l, i) => {
                    let path = "",
                      prev: Point | undefined;
                    for (const p of data) {
                      const v = l.read(p);
                      if (v == null) {
                        prev = undefined;
                        continue;
                      }
                      const u = x(p).toFixed(2),
                        h = y(v).toFixed(2);
                      path +=
                        !prev || p.time - prev.time > maxGap
                          ? `M${u} ${h}l0 0`
                          : fan
                            ? `H${u}V${h}`
                            : `L${u} ${h}`;
                      prev = p;
                    }
                    return (
                      <path
                        key={i}
                        d={path}
                        fill="none"
                        stroke={l.color}
                        strokeWidth={a.lines.length === 1 ? 3 : 2.3}
                        strokeDasharray={
                          l.exterior || (fan && i === 1) ? "5 4" : undefined
                        }
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  })}
                </svg>
                {selected && (
                  <>
                    <div
                      className="cursor"
                      style={{ left: x(selected) + "%" }}
                    />
                    {a.lines.map((l, i) => {
                      const v = l.read(selected);
                      return v == null ? null : (
                        <i
                          key={i}
                          style={{
                            left: x(selected) + "%",
                            top: y(v) + "%",
                            background: l.color,
                          }}
                        />
                      );
                    })}
                  </>
                )}
                <input
                  type="range"
                  min="0"
                  max={data.length - 1}
                  aria-label={
                    tr("Čas", "Time", "Uhrzeit", "Tijd", "Heure") +
                    " · " +
                    a.label
                  }
                  aria-valuetext={
                    selected &&
                    clock.format(selected.time) +
                      (fan && showHeat
                        ? ", " + heaterLabel + " " + heatStatus
                        : "")
                  }
                  value={data.indexOf(selected!)}
                  onChange={(e) => focus(x(data[+e.target.value]))}
                />
              </div>
            )}
            {fan && demo && period !== "hour" && (
              <div className="fanMix">
                {period === "year" ? (
                  tr(
                    "Jeden snímek denně. Pro změny během dne zvolte týden.",
                    "One snapshot per day. Choose a week to see changes within each day.",
                    "Ein Messwert pro Tag. Wählen Sie eine Woche für den Verlauf innerhalb der einzelnen Tage.",
                    "Eén meting per dag. Kies een week om het verloop binnen elke dag te zien.",
                    "Une mesure par jour. Choisissez une semaine pour voir les variations en journée.",
                  )
                ) : (
                  <>
                    <span>
                      {tr(
                        "Podíl ukázkových záznamů podle stupně",
                        "Simulated readings by level",
                        "Simulierte Werte je Stufe",
                        "Gesimuleerde waarden per stand",
                        "Mesures simulées par vitesse",
                      )}
                    </span>
                    {fanProfiles.slice(1).map(({ supply }, i) => (
                      <strong key={supply}>
                        {
                          tr(
                            ["Nízký", "Střední", "Vysoký"],
                            ["Low", "Medium", "High"],
                            ["Niedrig", "Mittel", "Hoch"],
                            ["Laag", "Midden", "Hoog"],
                            ["Basse", "Moyenne", "Haute"],
                          )[i]
                        }{" "}
                        {Math.round(
                          (100 *
                            data.filter((p) => p.supply === supply).length) /
                            data.length,
                        )}{" "}
                        %
                      </strong>
                    ))}
                  </>
                )}
              </div>
            )}
            {fan && showHeat && selected && (
              <div className="heaterHistory">
                <div className="axisTitle">
                  <strong>{heaterLabel}</strong>
                  <time>{clock.format(selected.time)}</time>
                  <span>
                    <i data-heating={heat} />
                    {heatStatus}
                  </span>
                </div>
                <div
                  className="heaterTrack"
                  aria-hidden="true"
                  onPointerMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    focus((100 * (e.clientX - r.left)) / r.width);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") focus(undefined);
                  }}
                >
                  {data.map((p, i) => {
                    const next = data[i + 1];
                    if (
                      p.preheating == null ||
                      !next ||
                      next.time - p.time > maxGap
                    )
                      return null;
                    return (
                      <span
                        key={p.time}
                        data-heating={p.preheating}
                        style={{
                          left: x(p) + "%",
                          width: x(next) - x(p) + "%",
                        }}
                      />
                    );
                  })}
                  <b data-heating={heat} style={{ left: x(selected) + "%" }} />
                </div>
              </div>
            )}
          </div>
        );
      })}
      {ticks}
    </section>
  );
}
