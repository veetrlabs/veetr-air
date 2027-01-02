import { ControllerTerms } from "./ControllerTerms";
import { Fragment, useState } from "react";
import { useLang } from "../pwa/language";
import { useCurrency } from "./currency";
import { controllerPrice } from "./economics";

export function InstallationShare() {
  const { lang, tr } = useLang();
  const { money } = useCurrency();
  const [costs, setCosts] = useState({
    unit: 90000,
    ducts: 80000,
    labour: 30000,
  });
  const items = [
    {
      id: "unit",
      label: tr(
        "Rekuperační jednotka",
        "Ventilation unit",
        "Lüftungsgerät",
        "Ventilatie-unit",
        "Unité de ventilation",
      ),
      min: 10000,
      max: 400000,
    },
    {
      id: "ducts",
      label: tr(
        "Rozvody a příslušenství",
        "Ductwork and accessories",
        "Luftleitungen und Zubehör",
        "Luchtkanalen en accessoires",
        "Gaines et accessoires",
      ),
      min: 0,
      max: 250000,
    },
    {
      id: "labour",
      label: tr(
        "Montáž a zprovoznění",
        "Installation and commissioning",
        "Montage und Inbetriebnahme",
        "Montage en inbedrijfstelling",
        "Pose et mise en service",
      ),
      min: 0,
      max: 150000,
    },
  ] as const;
  const total = costs.unit + costs.ducts + costs.labour + controllerPrice;
  const angle = (amount: number) => (amount / total) * 360;
  const slices = [
    `var(--blue) 0 ${angle(controllerPrice)}deg`,
    `var(--unit) 0 ${angle(controllerPrice + costs.unit)}deg`,
    `var(--ducts) 0 ${angle(controllerPrice + costs.unit + costs.ducts)}deg`,
    "var(--labour) 0 360deg",
  ];
  const share = controllerPrice / total;
  const percent = new Intl.NumberFormat(lang, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(share);

  return (
    <section
      id="budget"
      className="installationShare"
      aria-labelledby="shareTitle"
    >
      <div className="shareHeading">
        <div className="edition">
          <span />
          {tr(
            "Příklad rozpočtu",
            "Example budget",
            "Beispielbudget",
            "Voorbeeldbudget",
            "Exemple de budget",
          )}
        </div>
        <h2 id="shareTitle">
          {tr(
            "Kolik z ceny rekuperace tvoří Veetr Air?",
            "How much of the system cost is Veetr Air?",
            "Welchen Anteil am Gesamtpreis hat Veetr Air?",
            "Welk deel van de totaalprijs is Veetr Air?",
            "Quelle part du budget représente Veetr Air ?",
          )}
        </h2>
      </div>
      <div
        className="shareRing"
        style={{
          background: `conic-gradient(${slices.join(", ")})`,
        }}
      >
        <div>
          <span>Veetr Air</span>
          <output
            htmlFor="budget-unit budget-ducts budget-labour"
            aria-label="Veetr Air"
          >
            {percent}
          </output>
        </div>
      </div>
      <div className="shareItems">
        {items.map(({ id, label, min, max }) => (
          <Fragment key={id}>
            <label htmlFor={`budget-${id}`} className={`budget-${id}`}>
              <span>{label}</span>
              <b aria-hidden="true">{money(costs[id])}</b>
            </label>
            <input
              id={`budget-${id}`}
              type="range"
              min={min}
              max={max}
              step={5000}
              value={costs[id]}
              aria-valuetext={money(costs[id])}
              onChange={(e) =>
                setCosts({ ...costs, [id]: e.currentTarget.valueAsNumber })
              }
            />
          </Fragment>
        ))}
        <div className="shareController">
          <span>
            {tr(
              "Centrála Veetr Air",
              "Veetr Air controller",
              "Veetr Air Zentrale",
              "Veetr Air-centrale",
              "Boîtier Veetr Air",
            )}
          </span>
          <b>{money(controllerPrice)}</b>
        </div>
        <ControllerTerms />
        <div className="shareTotal">
          <span>{tr("Celkem", "Total", "Gesamt", "Totaal", "Total")}</span>
          <b>{money(total)}</b>
        </div>
        <small>
          {tr(
            "Zadejte částky včetně DPH podle své nabídky. Pokud už je montáž v ceně, nastavte ji na nulu. Cena centrály je navrhovaná, čidla se počítají zvlášť.",
            "Enter quoted amounts including VAT. Set labour to zero if already included. The controller price is proposed. Sensors are extra.",
            "Geben Sie die Beträge inklusive MwSt. ein. Ist die Montage enthalten, setzen Sie sie auf null. Der Preis der Zentrale ist vorläufig. Sensoren kosten extra.",
            "Vul de offertebedragen inclusief btw in. Zet montage op nul als deze al is inbegrepen. De prijs van de centrale is voorlopig. Sensoren komen er apart bij.",
            "Indiquez les montants TTC du devis. Si la pose est comprise, réglez la main-d’œuvre sur zéro. Le prix du boîtier est indicatif. Les capteurs sont en supplément.",
          )}
        </small>
      </div>
    </section>
  );
}
