import { useLang } from "./language";
import { useState } from "react";
import type { Point } from "./history";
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
  points,
  rooms,
  name,
  demo,
}: {
  points: Point[];
  rooms: Room[];
  name: (id: number) => string;
  demo: boolean;
}) {
  const { en, t } = useLang();
  const [minutes, range] = useState(60),
    [hidden, hide] = useState<string[]>([]),
    [cursor, focus] = useState<number>();
  const locale = en ? "en-GB" : "cs-CZ";
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: demo ? undefined : "2-digit",
  });
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const end = points.at(-1)?.time ?? Date.now(),
    start = Math.min(
      end - 60000,
      Math.max(end - minutes * 60000, points[0]?.time ?? end),
    );
  const data = points.filter((p) => p.time >= start);
  const x = (p: Point) => (100 * (p.time - start)) / (end - start);
  const selected =
    cursor == null
      ? data.at(-1)
      : data.reduce(
          (best, p) =>
            Math.abs(x(p) - cursor) < Math.abs(x(best) - cursor) ? p : best,
          data[0],
        );
  const ids = [
    ...new Set([
      ...rooms.map((r) => r.room),
      ...data.flatMap((p) => Object.keys(p.rooms).map(Number)),
    ]),
  ].sort((a, b) => a - b);
  const sources = ids.map((id, i) => ({
    id,
    label: name(id),
    color: colors[i] ?? `hsl(${(i * 137.508) % 360} 80% 75%)`,
  }));
  const enabled = (key: string) => !hidden.includes(key);
  const metrics = [
    ["co2", "CO₂", "ppm", 100],
    ["temperature", en ? "Temperature" : "Teplota", "°C", 1],
    ["humidity", en ? "Humidity" : "Vlhkost", "%", 5],
    ["pm25", en ? "PM2.5" : "PM2,5", "µg/m³", 1],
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
  const exterior = {
    label: en ? "Outdoors" : "Exteriér",
    color: "#e1efff",
    exterior: true,
  };
  const hasExterior = data.some(
    (p) => p.outdoor != null || p.outdoorHumidity != null,
  );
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
  axes.push({
    key: "fan",
    label: en ? "Ventilation" : "Větrání",
    unit: "%",
    step: 25,
    lines: [
      {
        label: en ? "Supply" : "Přívod",
        color: "var(--co2)",
        read: (p) => p.supply,
      },
      {
        label: en ? "Extract" : "Odtah",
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
        <span key={f}>
          {clock.format(start + f * (end - start)).slice(0, 5)}
        </span>
      ))}
    </div>
  );
  return (
    <section className="trend airChart">
      <header>
        <h2>{en ? "History" : "Historie"}</h2>
        <select
          aria-label={t("Období grafu")}
          value={minutes}
          onChange={(e) => {
            range(+e.target.value);
            focus(undefined);
          }}
        >
          <option value="15">15 min</option>
          <option value="60">60 min</option>
        </select>
      </header>
      {(ids.length > 0 || hasExterior) && (
        <div className="switches">
          {sources.map((r) => toggle(String(r.id), r.label, r.color))}
          {hasExterior && toggle("outside", exterior.label, exterior.color)}
        </div>
      )}
      <div className="trendBar">
        <span>
          {demo ? t("Ukázkový průběh") : t("Pouze během tohoto připojení")}
        </span>
        {hidden.length > 0 && (
          <button onClick={() => hide([])}>
            {en ? "Show all" : "Zobrazit vše"}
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
                        {(fan || l.exterior) && l.label + " "}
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
                  ? en
                    ? "Select a room"
                    : "Vyberte místnost"
                  : en
                    ? "No data"
                    : "Bez dat"}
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
                        !prev || p.time - prev.time > (demo ? 66000 : 16000)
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
                  aria-label={(en ? "Time" : "Čas") + " · " + a.label}
                  aria-valuetext={selected && clock.format(selected.time)}
                  value={data.indexOf(selected!)}
                  onChange={(e) => focus(x(data[+e.target.value]))}
                />
              </div>
            )}
          </div>
        );
      })}
      {ticks}
    </section>
  );
}
