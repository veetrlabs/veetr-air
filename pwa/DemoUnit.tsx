import { ArrowRight, Fan, Wind } from "lucide-react";
import { demoUnit, fanProfiles } from "./history";
import { useLang } from "./language";
import "./unit.css";

export function DemoUnit({
  level,
  outdoor,
}: {
  level: number;
  outdoor: number;
}) {
  const { en } = useLang();
  const l = (cs: string, english: string) => (en ? english : cs);
  const { temperatures, supply, extract, rpm } = demoUnit(level, outdoor);
  const [t1, t2, t3] = temperatures;
  const efficiency = (t2 - t1) / (t3 - t1);
  const number = new Intl.NumberFormat(en ? "en-GB" : "cs-CZ", {
    maximumFractionDigits: 1,
  });
  const labels = [
    l("Zvenku", "From outside"),
    l("Do domu", "Into the house"),
    l("Z domu", "From the house"),
    l("Ven", "To outside"),
  ];
  const off = l("Vypnuto", "Off");
  const groups = [
    [
      l("Regulace", "Control"),
      [
        [l("Komfortní teplota", "Comfort temperature"), "20 °C"],
        ["Bypass", l("Zavřený", "Closed")],
        [l("Předehřev", "Preheater"), off],
        [l("Protimrazová ochrana", "Frost protection"), off],
        [l("Krbový režim", "Fireplace mode"), off],
        [
          l("Entalpický výměník", "Enthalpy exchanger"),
          l("Neosazen", "Not fitted"),
        ],
      ],
    ],
    [
      l("Provoz a servis", "Operation and service"),
      [
        [l("Provoz celkem", "Operating time"), "4 320 h"],
        [l("Od výměny filtrů", "Since filter change"), "1 008 h"],
        [
          l("Upozornění na filtry", "Filter reminder"),
          l("Po 16 týdnech", "After 16 weeks"),
        ],
        [l("Stav filtrů", "Filter status"), l("Bez upozornění", "No alert")],
        [l("Aktuální poruchy", "Active faults"), l("Žádné", "None")],
        [
          l("Poslední 3 poruchy", "Last 3 faults"),
          l("Bez záznamu", "No entries"),
        ],
      ],
    ],
    [
      l("Výkon při jednotlivých stupních", "Fan settings by level"),
      [
        [l("Stupeň", "Level"), l("Přívod / odtah", "Supply / extract")],
        ...fanProfiles.map(({ supply, extract }, i) => [
          i === 0 ? l("Nepřítomnost", "Away") : String(i),
          `${supply} % / ${extract} %`,
        ]),
      ],
    ],
    [
      l("Časovače jednotky", "Unit timers"),
      [
        [l("Zpoždění v koupelně", "Bathroom delay"), "0 min"],
        [l("Doběh v koupelně", "Bathroom overrun"), "30 min"],
        [l("Doběh 3. stupně", "High speed overrun"), "0 min"],
        [l("Krátký / dlouhý stisk RF", "RF short / long press"), "10 / 30 min"],
        [l("Intenzivní větrání", "Boost duration"), "30 min"],
      ],
    ],
  ] as const;
  const reading = (i: number) => (
    <div>
      <span>
        T{i + 1} · {labels[i]}
      </span>
      <strong>{number.format(temperatures[i])} °C</strong>
    </div>
  );
  return (
    <section className="demoUnit" aria-labelledby="unitHeading">
      <div className="unitHeading">
        <h2 id="unitHeading">
          <Wind aria-hidden="true" /> Zehnder ComfoAir 180
        </h2>
        <span className="unitEfficiency">
          {l("Teplotní účinnost", "Temperature efficiency")}
          <strong>
            {Number.isFinite(efficiency) && efficiency >= 0 && efficiency <= 1
              ? number.format(efficiency * 100) + " %"
              : "—"}
          </strong>
        </span>
      </div>
      <div className="airPaths">
        {[supply, extract].map((power, i) => (
          <div className="airPath" key={i}>
            <div className="fanReading">
              <Fan size={18} aria-hidden="true" />
              <b>{i ? l("Odtah", "Extract") : l("Přívod", "Supply")}</b>
              <span>
                {power} % · {number.format(rpm[i])} {l("ot/min", "rpm")}
              </span>
            </div>
            <div className="airTemps">
              {reading(i * 2)}
              <ArrowRight aria-hidden="true" />
              {reading(i * 2 + 1)}
            </div>
          </div>
        ))}
      </div>
      <details>
        <summary>
          {l(
            "Nastavení a diagnostika jednotky",
            "Unit settings and diagnostics",
          )}
        </summary>
        <p>
          {l(
            "Teplotní účinnost odhadujeme z ohřevu přiváděného vzduchu.",
            "We estimate temperature efficiency from the supply air temperature rise.",
          )}{" "}
          (T2 − T1) / (T3 − T1) × 100 %
        </p>
        <div className="unitGroups">
          {groups.map(([title, rows]) => (
            <div key={title}>
              <h3>{title}</h3>
              <dl>
                {rows.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <small>
          {l(
            "Ukázkové hodnoty. Dostupné údaje závisí na výbavě jednotky a firmwaru centrály.",
            "Sample values. Available readings depend on the unit configuration and controller firmware.",
          )}
        </small>
      </details>
    </section>
  );
}
