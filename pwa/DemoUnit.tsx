import { AirFlow } from "./AirFlow";
import { useState } from "react";
import {
  Droplet,
  Fan,
  Wind,
  Snowflake,
  Pause,
  Play,
  Heater,
} from "lucide-react";
import { demoUnit, fanProfiles } from "./history";
import { useLang } from "./language";
import "./unit.css";

export function DemoUnit({
  level,
  outdoor,
  toggleFrost,
}: {
  level: number;
  outdoor: number;
  toggleFrost: () => void;
}) {
  const { tr } = useLang();
  const [paused, setPaused] = useState(false);
  const { temperatures, humidity, supply, extract, rpm, preheat, inlet } =
    demoUnit(level, outdoor);
  const [, t2, t3] = temperatures;
  const efficiency = (t2 - inlet) / (t3 - inlet);
  const number = new Intl.NumberFormat(
    tr("cs-CZ", "en-GB", "de-DE", "nl-NL", "fr-FR"),
    {
      maximumFractionDigits: 1,
    },
  );
  const labels = [
    tr("Zvenku", "From outside", "Außenluft", "Buitenlucht", "Air neuf"),
    tr("Do domu", "Into the house", "Zuluft", "Toevoer", "Soufflage"),
    tr("Z domu", "From the house", "Abluft", "Afvoer", "Extraction"),
    tr("Ven", "To outside", "Fortluft", "Uitblaas", "Rejet"),
  ];
  const off = tr("Vypnuto", "Off", "Aus", "Uit", "Arrêt");
  const heatStatus = preheat
    ? tr("Zapnuto", "On", "Ein", "Aan", "Marche")
    : off;
  const groups = [
    [
      tr("Regulace", "Control", "Steuerung", "Regeling", "Régulation"),
      [
        [
          tr(
            "Komfortní teplota",
            "Comfort temperature",
            "Komforttemperatur",
            "Comforttemperatuur",
            "Température de confort",
          ),
          "20 °C",
        ],
        ["Bypass", tr("Zavřený", "Closed", "Geschlossen", "Gesloten", "Fermé")],
        [
          tr(
            "Předehřev",
            "Preheater",
            "Vorheizung",
            "Voorverwarming",
            "Préchauffage",
          ),
          heatStatus,
        ],
        [
          tr(
            "Protimrazová ochrana",
            "Frost protection",
            "Frostschutz",
            "Vorstbeveiliging",
            "Protection antigel",
          ),
          heatStatus,
        ],
        [
          tr(
            "Krbový režim",
            "Fireplace mode",
            "Kaminbetrieb",
            "Haardmodus",
            "Mode cheminée",
          ),
          off,
        ],
        [
          tr(
            "Entalpický výměník",
            "Enthalpy exchanger",
            "Enthalpietauscher",
            "Enthalpiewisselaar",
            "Échangeur enthalpique",
          ),
          tr(
            "Neosazen",
            "Not fitted",
            "Nicht eingebaut",
            "Niet aanwezig",
            "Absent",
          ),
        ],
      ],
    ],
    [
      tr(
        "Provoz a servis",
        "Operation and service",
        "Betrieb und Wartung",
        "Gebruik en onderhoud",
        "Utilisation et entretien",
      ),
      [
        [
          tr(
            "Provoz celkem",
            "Operating time",
            "Betriebszeit",
            "Bedrijfsduur",
            "Durée de fonctionnement",
          ),
          "4 320 h",
        ],
        [
          tr(
            "Od výměny filtrů",
            "Since filter change",
            "Seit Filterwechsel",
            "Sinds filterwissel",
            "Depuis le remplacement du filtre",
          ),
          "1 008 h",
        ],
        [
          tr(
            "Upozornění na filtry",
            "Filter reminder",
            "Filtererinnerung",
            "Filterherinnering",
            "Rappel du filtre",
          ),
          tr(
            "Po 16 týdnech",
            "After 16 weeks",
            "Nach 16 Wochen",
            "Na 16 weken",
            "Après 16 semaines",
          ),
        ],
        [
          tr(
            "Stav filtrů",
            "Filter status",
            "Filterstatus",
            "Filterstatus",
            "État du filtre",
          ),
          tr(
            "Bez upozornění",
            "No alert",
            "Keine Warnung",
            "Geen melding",
            "Aucune alerte",
          ),
        ],
        [
          tr(
            "Aktuální poruchy",
            "Active faults",
            "Aktive Fehler",
            "Actieve storingen",
            "Défauts actifs",
          ),
          tr("Žádné", "None", "Keine", "Geen", "Aucun"),
        ],
        [
          tr(
            "Poslední 3 poruchy",
            "Last 3 faults",
            "Letzte 3 Fehler",
            "Laatste 3 storingen",
            "3 derniers défauts",
          ),
          tr(
            "Bez záznamu",
            "No entries",
            "Keine Einträge",
            "Geen gegevens",
            "Aucun historique",
          ),
        ],
      ],
    ],
    [
      tr(
        "Výkon při jednotlivých stupních",
        "Fan settings by level",
        "Ventilatoreinstellungen je Stufe",
        "Ventilatoren per stand",
        "Réglages par vitesse",
      ),
      [
        [
          tr("Stupeň", "Level", "Stufe", "Stand", "Vitesse"),
          tr(
            "Přívod / odtah",
            "Supply / extract",
            "Zuluft / Abluft",
            "Toevoer / afvoer",
            "Soufflage / extraction",
          ),
        ],
        ...fanProfiles.map(({ supply, extract }, i) => [
          i === 0
            ? tr("Nepřítomnost", "Away", "Abwesend", "Afwezig", "Absence")
            : String(i),
          `${supply} % / ${extract} %`,
        ]),
      ],
    ],
    [
      tr(
        "Časovače jednotky",
        "Unit timers",
        "Zeiteinstellungen",
        "Tijdinstellingen",
        "Temporisations",
      ),
      [
        [
          tr(
            "Zpoždění v koupelně",
            "Bathroom delay",
            "Einschaltverzögerung Bad",
            "Vertraging badkamer",
            "Délai salle de bains",
          ),
          "0 min",
        ],
        [
          tr(
            "Doběh v koupelně",
            "Bathroom overrun",
            "Nachlauf Bad",
            "Nalooptijd badkamer",
            "Prolongation salle de bains",
          ),
          "30 min",
        ],
        [
          tr(
            "Doběh 3. stupně",
            "High speed overrun",
            "Nachlauf auf hoher Stufe",
            "Nalooptijd hoge stand",
            "Prolongation grande vitesse",
          ),
          "0 min",
        ],
        [
          tr(
            "Krátký / dlouhý stisk RF",
            "RF short / long press",
            "Funk · kurz / lang drücken",
            "RF kort / lang indrukken",
            "RF appui court / long",
          ),
          "10 / 30 min",
        ],
        [
          tr(
            "Intenzivní větrání",
            "Boost duration",
            "Dauer der Intensivlüftung",
            "Boostduur",
            "Durée du mode intensif",
          ),
          "30 min",
        ],
      ],
    ],
  ] as const;
  const reading = (i: number) => (
    <div className={"port port" + i}>
      <span>
        T{i + 1} · {labels[i]}
      </span>
      <strong>{number.format(temperatures[i])} °C</strong>
      <span className="portHumidity">
        <Droplet size={14} aria-hidden="true" />
        {humidity[i]} % RH
      </span>
    </div>
  );
  return (
    <section className="demoUnit" aria-labelledby="unitHeading">
      <div className="unitHeading">
        <h2 id="unitHeading">
          <Wind aria-hidden="true" /> Zehnder ComfoAir 180
        </h2>
        <span className="unitEfficiency">
          {tr(
            "Teplotní účinnost",
            "Temperature efficiency",
            "Temperaturwirkungsgrad",
            "Temperatuurrendement",
            "Rendement thermique",
          )}
          <strong>
            {Number.isFinite(efficiency) && efficiency >= 0 && efficiency <= 1
              ? number.format(efficiency * 100) + " %"
              : "—"}
          </strong>
        </span>
      </div>
      <div className="unitDiagram" data-paused={paused}>
        <div className="airTemps">
          {reading(0)}
          {reading(1)}
          {reading(2)}
          {reading(3)}
          <AirFlow rpm={rpm} heating={!!preheat} />
        </div>
        <div className="unitFans">
          {[supply, extract].map((power, i) => (
            <div className="unitFan" key={i}>
              <Fan size={18} aria-hidden="true" />
              <b>
                {i
                  ? tr("Odtah", "Extract", "Abluft", "Afvoer", "Extraction")
                  : tr("Přívod", "Supply", "Zuluft", "Toevoer", "Soufflage")}
              </b>
              <span>
                {power} % · {number.format(rpm[i])}{" "}
                {tr("ot/min", "rpm", "U/min", "omw/min", "tr/min")}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="heatControls">
        <span className="heatState" data-active={!!preheat}>
          <Heater size={18} aria-hidden="true" />
          {tr(
            "Předehřev",
            "Preheater",
            "Vorheizung",
            "Voorverwarming",
            "Préchauffage",
          )}
          <b>
            {preheat
              ? "+" +
                number.format(preheat) +
                " °C → " +
                number.format(inlet) +
                " °C"
              : heatStatus}
          </b>
        </span>
        <button type="button" aria-pressed={!!preheat} onClick={toggleFrost}>
          <Snowflake size={16} aria-hidden="true" />
          {tr(
            "Ukázka mrazu",
            "Simulate frost",
            "Frost simulieren",
            "Vorst simuleren",
            "Simuler le gel",
          )}
        </button>
        <button
          type="button"
          aria-label={
            paused
              ? tr(
                  "Spustit animaci",
                  "Play animation",
                  "Animation starten",
                  "Animatie starten",
                  "Lire l’animation",
                )
              : tr(
                  "Pozastavit animaci",
                  "Pause animation",
                  "Animation anhalten",
                  "Animatie pauzeren",
                  "Suspendre l’animation",
                )
          }
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <details>
        <summary>
          {tr(
            "Nastavení a diagnostika jednotky",
            "Unit settings and diagnostics",
            "Einstellungen und Diagnose",
            "Instellingen en diagnose",
            "Réglages et diagnostic",
          )}
        </summary>
        <p>
          {tr(
            "Teplotní účinnost odhadujeme z ohřevu přiváděného vzduchu.",
            "We estimate temperature efficiency from the supply air temperature rise.",
            "Den Temperaturwirkungsgrad schätzen wir anhand der Erwärmung der Zuluft.",
            "We schatten het temperatuurrendement uit de opwarming van de toevoerlucht.",
            "Le rendement est estimé à partir du réchauffement de l’air neuf.",
          )}{" "}
          {preheat
            ? tr(
                "V ukázce mrazu předehřev ohřeje vzduch na 0 °C. Ve výpočtu proto místo T1 používáme teplotu za předehřevem.",
                "In the frost example, the preheater raises the air temperature to 0 °C. We use this inlet temperature instead of T1.",
                "Im Frostbeispiel erwärmt die Vorheizung die Luft auf 0 °C. Wir rechnen mit dieser Eintrittstemperatur anstelle von T1.",
                "Bij vorst verwarmt de voorverwarmer de lucht in dit voorbeeld tot 0 °C. We gebruiken die inlaattemperatuur in plaats van T1.",
                "Dans cette simulation de gel, le préchauffage porte l’air à 0 °C. Cette température d’entrée remplace T1 dans le calcul.",
              )
            : "(T2 − T1) / (T3 − T1) × 100 %"}
        </p>
        <p>
          {tr(
            "Relativní vlhkost (RH) v demu vychází z ukázkových hodnot venku a v domě. Na výstupech ji počítáme podle změny teploty bez přenosu vlhkosti mezi proudy.",
            "The demo uses sample outdoor and indoor relative humidity (RH). Outlet values reflect temperature changes without moisture transfer between air streams.",
            "Die Demo verwendet Beispielwerte für die relative Luftfeuchte (rF) innen und außen. Die Austrittswerte berücksichtigen die Temperaturänderung ohne Feuchteübertragung zwischen den Luftströmen.",
            "De demo gebruikt voorbeeldwaarden voor de relatieve vochtigheid binnen en buiten. De uitlaatwaarden volgen de temperatuurverandering zonder vochtoverdracht tussen luchtstromen.",
            "La démo simule l’humidité relative intérieure et extérieure. Les valeurs en sortie tiennent compte des températures sans transfert d’humidité entre les flux.",
          )}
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
          {tr(
            "Ukázkové hodnoty. Dostupné údaje závisí na výbavě jednotky a firmwaru centrály.",
            "Sample values. Available readings depend on the unit configuration and controller firmware.",
            "Beispielwerte. Welche Daten verfügbar sind, hängt von der Anlage und der Firmware der Zentrale ab.",
            "Voorbeeldwaarden. Beschikbare metingen hangen af van de configuratie en firmware.",
            "Exemples de mesures. Les données disponibles dépendent de la configuration et du micrologiciel.",
          )}
        </small>
      </details>
    </section>
  );
}
