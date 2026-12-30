import { ExternalLink } from "../pwa/ExternalLink";
import { useCurrency, useInputs } from "./currency";
import { useEffect, useState } from "react";
import { useLang } from "../pwa/language";
import {
  defaults,
  hardware,
  plan,
  labRangeEUR,
  savings,
  target,
  pricing,
  sensorPrice,
  controllerWatts,
  sensorWatts,
} from "./economics";
import {
  ArrowUpRight,
  Download,
  Calculator,
  Mail,
  Handshake,
  ArrowDown,
} from "lucide-react";
import "./project.css";

export const contactUrl = "https://m.veetr.com/form/5";

export function showContactForm() {
  const footer = document.getElementById("contact");
  footer?.focus({ preventScroll: true });
  footer?.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

export function useFormConsent() {
  const key = "air.mauticConsent.v2";
  const [choice, setChoice] = useState(() => localStorage.getItem(key));
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null)
        setChoice(localStorage.getItem(key));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key]);
  function consent(value: boolean) {
    const next = value ? "yes" : "no";
    localStorage.setItem(key, next);
    setChoice(next);
  }
  return { allowed: choice === "yes", pending: choice === null, consent };
}

export function AirForm({
  contact = false,
  allowed,
  consent,
}: { contact?: boolean } & ReturnType<typeof useFormConsent>) {
  const { en } = useLang();
  const l = (cs: string, english: string) => (en ? english : cs);
  const id = contact ? "5" : "6";
  const name = contact ? "contactformairveetrorg" : "newsletterairveetrorg";
  const title = contact
    ? l("Napište nám", "Contact us")
    : l("Novinky Veetr Air", "Veetr Air newsletter");
  return (
    <div className="airForm">
      {contact && (
        <div className="contactIntro">
          <h2>{title}</h2>
          <p>
            {l(
              "Pro dotazy, spolupráci i investice. Zprávou se nepřihlásíte k odběru novinek.",
              "For questions, partnerships and investment inquiries. Sending a message won’t subscribe you to updates.",
            )}
          </p>
        </div>
      )}
      <div className="formBody">
        {allowed ? (
          <form
            aria-label={title}
            method="post"
            encType="multipart/form-data"
            action={"https://m.veetr.com/form/submit?formId=" + id}
            target="_blank"
            rel="noopener noreferrer"
          >
            <label>
              {l("E-mail", "Email")}
              <input
                type="email"
                name="mauticform[email]"
                autoComplete="email"
                placeholder={l("vas@email.cz", "you@example.com")}
                required
              />
            </label>
            {contact && (
              <label>
                {l("Zpráva", "Message")}
                <textarea
                  rows={4}
                  name="mauticform[whats_on_your_mind]"
                  required
                />
              </label>
            )}
            <input type="hidden" name="mauticform[formId]" value={id} />
            <input type="hidden" name="mauticform[return]" value="" />
            <input type="hidden" name="mauticform[formName]" value={name} />
            <button
              type="submit"
              className="primary"
              name="mauticform[submit]"
              value="1"
            >
              {contact
                ? l("Odeslat zprávu", "Send message")
                : l(
                    "Upozornit na předobjednávky",
                    "Notify me when pre-orders open",
                  )}{" "}
              <ArrowUpRight size={16} />
            </button>
            <small>
              {l(
                "Výsledek odeslání se otevře na m.veetr.com v nové kartě.",
                "The response opens in a new tab on m.veetr.com.",
              )}
            </small>
          </form>
        ) : (
          <>
            <small>
              {l(
                "Při odeslání může m.veetr.com používat cookies. Prohlížeč si vaši volbu zapamatuje.",
                "When you submit the form, m.veetr.com may use cookies. This browser will remember your choice.",
              )}
            </small>
            <button
              type="button"
              className="primary"
              onClick={() => consent(true)}
            >
              {l(
                "Povolit cookies pro načtení formuláře",
                "Allow cookies to load the form",
              )}
            </button>
          </>
        )}
        <div className="formLinks">
          <ExternalLink
            href={
              en
                ? "https://veetr.org/legal/privacy/"
                : "https://veetr.org/cs/legal/privacy/"
            }
          >
            {l("Soukromí", "Privacy")}
          </ExternalLink>
          {allowed && (
            <button type="button" onClick={() => consent(false)}>
              {l("Odvolat souhlas", "Withdraw consent")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export type FormConsent = ReturnType<typeof useFormConsent>;
export function Project({ formConsent }: { formConsent: FormConsent }) {
  const { en } = useLang();
  const l = (cs: string, english: string) => (en ? english : cs);

  const { field, values, valid, reset } = useInputs({
    ...defaults,
    rooms: 1,
  });
  const { rooms } = values;
  const fund = useInputs(plan);
  const n = (v: number, places = 0) =>
    v.toLocaleString(en ? "en-GB" : "cs-CZ", { maximumFractionDigits: places });
  const { currency, estimate: money, rate } = useCurrency();
  const price = pricing(hardware);
  const sensorCost = rooms * sensorPrice;
  const investment = price.sale + sensorCost;
  const r = savings(values, investment, rooms),
    goal = target(fund.values, price.cost, hardware.eur);
  const invalid = l("Doplňte platné hodnoty.", "Enter valid values.");

  const labels = {
    board: l("Osazená deska JLCPCB", "Assembled JLCPCB board"),
    converter: l("Izolovaný měnič RECOM", "RECOM isolated converter"),
    connector: l("PHR-8 a 10 kontaktů", "PHR-8 and 10 contacts"),
    display: l(
      "Displej Waveshare 12956 s kabelem",
      "Waveshare 12956 display and cable",
    ),
    antenna: l("Anténa", "Antenna"),
    printing: l("3D tisk krytu z PETG", "PETG enclosure printing"),
    wiring: l("Kabeláž a montážní materiál", "Wiring and mounting supplies"),
    pcbShipping: l("Doprava z JLCPCB", "Shipping from JLCPCB"),
    partsShipping: l("Doprava ostatních dílů", "Other parts shipping"),
    importFees: l(
      "Celní odbavení a dovozní poplatky",
      "Customs clearance and import fees",
    ),
    packaging: l("Balné", "Packaging"),
    delivery: l("Doručení zákazníkovi", "Customer delivery"),
  };
  const row = (label: string, value: number) => (
    <div key={label}>
      <dt>{label}</dt>
      <dd>{money(value)}</dd>
    </div>
  );
  return (
    <div className="project">
      {formConsent.pending && (
        <div
          className="cookieNotice"
          role="region"
          aria-labelledby="cookieTitle"
        >
          <div>
            <strong id="cookieTitle">
              {l("Cookies pro formuláře", "Form cookies")}
            </strong>
            <p>
              {l(
                "Po povolení se zobrazí kontaktní formulář a přihlášení k novinkám. Při odeslání může m.veetr.com používat cookies.",
                "Allow cookies to show the contact and newsletter forms. When you submit a form, m.veetr.com may use cookies.",
              )}{" "}
              <ExternalLink
                href={
                  en
                    ? "https://veetr.org/legal/privacy/"
                    : "https://veetr.org/cs/legal/privacy/"
                }
              >
                {l("Soukromí", "Privacy")}
              </ExternalLink>
            </p>
          </div>
          <div className="cookieActions">
            <button type="button" onClick={() => formConsent.consent(false)}>
              {l("Odmítnout", "Decline")}
            </button>
            <button type="button" onClick={() => formConsent.consent(true)}>
              {l("Povolit", "Allow")}
            </button>
          </div>
        </div>
      )}
      <section className="estimate" id="savings">
        <div className="projectTitle">
          <h2>
            <Calculator />
            {l("Kolik můžete ušetřit?", "What could you save?")}
          </h2>
          <button onClick={reset}>
            {l("Obnovit příklad", "Reset example")}
          </button>
        </div>
        <p>
          {l(
            "Porovnejte dnešní provoz s řízením podle čidel. Začněte průměrným příkonem za celý den, včetně času na vyšší výkon.",
            "Compare your current routine with sensor control. Use full-day average power, including periods at higher speeds.",
          )}
        </p>
        <div className="estimateGrid">
          <div>
            <div className="fields">
              {field("before", l("Příkon dnes", "Power now"), "W")}
              {field("after", l("Příkon po úpravě", "Power after"), "W")}
              {field("flow", l("Průtok dnes", "Airflow now"), "m³/h")}
              {field("reduced", l("Průtok po úpravě", "Airflow after"), "m³/h")}
              {field(
                "days",
                l("Délka topné sezóny", "Heating season"),
                l("dní", "days"),
                365,
              )}
              {field(
                "delta",
                l("Průměrný rozdíl teplot", "Mean indoor–outdoor gap"),
                "°C",
                100,
              )}
              {field(
                "electric",
                l("Cena elektřiny", "Electricity price"),
                currency + "/kWh",
                undefined,
                undefined,
                rate,
              )}
              {field(
                "heat",
                l("Cena dodaného tepla", "Delivered heat price"),
                currency + "/kWh",
                undefined,
                undefined,
                rate,
              )}
              {field(
                "efficiency",
                l("Účinnost rekuperace", "Heat recovery efficiency"),
                "%",
                100,
              )}
              {field("rooms", l("Čidla", "Sensors"), "", 12, 0, 1, 1)}
              <div className="setupPower">
                {l("Odhad příkonu sestavy", "Estimated setup power")}
                <output>
                  {Number.isFinite(rooms)
                    ? `${l("Centrála", "Controller")} ${controllerWatts} W` +
                      (rooms > 0
                        ? ` + ${rooms} × ${sensorWatts} W = ${r.addedWatts} W`
                        : "")
                    : "—"}
                </output>
              </div>
            </div>
            {valid && (
              <p className="investment">
                {l("Centrála Veetr Air", "Veetr Air controller")}{" "}
                {money(price.sale)}
                {rooms > 0 &&
                  ` + ${rooms} × ALPSTUGA (${money(sensorCost)})`}.{" "}
                <strong>
                  {l("Investice celkem", "Total investment")}{" "}
                  {money(investment)}
                </strong>{" "}
                {l(
                  "Včetně DPH a dopravy centrály.",
                  "Includes VAT and controller shipping.",
                )}
              </p>
            )}
          </div>
          <aside aria-live="polite">
            {!valid ? (
              invalid
            ) : (
              <>
                <span>{l("Roční úspora", "Annual savings")}</span>
                <strong>{money(r.total)}</strong>
                <p>
                  {l("Elektřina", "Electricity")} · {n(r.electricity, 1)} kWh
                  <b>{money(r.powerCost)}</b>
                </p>
                <p>
                  {l("Teplo", "Heat")} · {n(r.thermal, 1)} kWh
                  <b>{money(r.heatCost)}</b>
                </p>
                <span>{l("Jednoduchá návratnost", "Simple payback")}</span>
                <strong>
                  {r.years === null
                    ? l("Nevrátí se", "No payback")
                    : n(r.years, 1) + " " + l("roku", "years")}
                </strong>
                <small>
                  {l(
                    "Modelový výpočet. Skutečný výsledek závisí na obsazenosti a nastavení větrání.",
                    "Illustrative estimate. Actual savings depend on occupancy and ventilation settings.",
                  )}
                </small>
              </>
            )}
          </aside>
        </div>
        <details>
          <summary>
            {l("Jak počítáme úsporu", "How the estimate works")}
          </summary>
          <p>
            {l(
              `Odhadujeme průměrný příkon ${controllerWatts} W pro centrálu a ${sensorWatts} W pro každé čidlo ALPSTUGA.`,
              `We estimate ${controllerWatts} W for the controller and ${sensorWatts} W per ALPSTUGA sensor on average.`,
            )}
          </p>
          <p>
            {l(
              "Od rozdílu příkonů větrací jednotky odečteme odhadovaný příkon centrály a čidel. Počítáme s 8 760 hodinami za rok. U tepla násobíme rozdíl průměrných průtoků v topné sezóně její délkou v hodinách, rozdílem teplot, podílem nevráceného tepla a tepelnou kapacitou vzduchu přibližně 0,34 Wh/(m³·K).",
              "We subtract estimated controller and sensor power from the fan power savings and use 8,760 hours a year. For heating we multiply the seasonal airflow reduction by heating hours, temperature difference, unrecovered fraction and air heat capacity of about 0.34 Wh/(m³·K).",
            )}
          </p>
          <p>
            {l(
              "Výchozí cena tepla odpovídá přímotopu. Cenu za 1 kWh dodaného tepla můžete upravit nezávisle na ceně elektřiny. Do příkonu větrání nezapočítejte dohřev dvakrát. Model nezohledňuje odmrazování, servis ani změny cen. Průtok nelze určit jen z příkonu.",
              "The default heat price assumes direct electric heating. You can edit the price per kWh of delivered heat independently of the electricity price. Exclude heating from fan power to avoid double counting. Defrosting, maintenance and price changes are excluded. Watts alone cannot determine airflow.",
            )}{" "}
            <ExternalLink href="https://vetrani.tzb-info.cz/teorie-a-vypocty-vetrani-klimatizace/2988-tepelna-ztrata-vetranim-a-zpetne-ziskavani-tepla">
              TZB-info ↗
            </ExternalLink>
          </p>
        </details>
      </section>
      <section className="buildAir">
        <img
          src="/build/top.jpg"
          loading="lazy"
          alt={l("Návrh desky Veetr Air", "Veetr Air board rendering")}
        />
        <div>
          <div className="edition">DIY</div>
          <h2>
            {l("Postavte si vlastní centrálu", "Build your own controller")}
          </h2>
          <p>
            {l(
              "Budeme rádi, když koupí centrály přímo od nás podpoříte další vývoj. Pokud si ji raději postavíte sami, je to úplně v pořádku. Právě pro vás jsou tu podklady ke stažení.",
              "We appreciate your support if you buy a controller directly from us. If you’d rather build your own, you’re just as welcome. You’ll find the files below.",
            )}
          </p>
          <p>
            {l(
              `Pět osazených desek z JLCPCB stojí asi ${money(price.batch)} bez dopravy a DPH, tedy ${money(price.perUnit.board)} za desku. Při společném nákupu pro pět lidí vyjde dokončená centrála na ${money(price.shared)} včetně dílů, tisku krytu, dopravy od dodavatelů a DPH. Počítáme s osobním převzetím a vlastní prací.`,
              `Five assembled boards from JLCPCB cost about ${money(price.batch)} before shipping and VAT, or ${money(price.perUnit.board)} each. Split the order five ways and each complete controller costs ${money(price.shared)} including parts, enclosure printing, inbound shipping and VAT. Assumes local pickup and your own labour.`,
            )}
          </p>
          <p>
            {l(
              "Pro osazení v JLCPCB nahrajte Gerbery, BOM a CPL. Deska má 103 osazovaných pozic. Měnič U6 připájejte ručně. Kryt s pantem si vytisknete z PETG. Na zkušebním dílu nejdřív ověřte záslepky, koncovky kabelů a průchodku SMA (otvor 6,6 mm).",
              "Upload Gerbers, BOM and CPL for assembly at JLCPCB. The board has 103 placements. Solder U6 by hand and print the hinged PETG enclosure. Check the knockouts, cable plugs and SMA bulkhead (6.6 mm hole) on the sample first.",
            )}
          </p>
          <div className="files">
            {[
              ["Veetr-Air.zip", "Gerber ZIP"],
              ["Veetr-Air-BOM.csv", "BOM"],
              ["Veetr-Air-CPL.csv", "CPL"],
              ["Air-SMA-full.stl", l("Kryt SMA · STL", "SMA case · STL")],
              [
                "Air-SMA-test.stl",
                l("Zkouška vývodů · STL", "Port sample · STL"),
              ],
              ["assembly-note.txt", l("Poznámky pro JLC", "JLC notes")],
            ].map(([path, label]) => (
              <a key={path} download href={"/build/" + path}>
                <Download />
                {label}
              </a>
            ))}
          </div>
          <details>
            <summary>
              {l(
                "Rozpočet a omezení prototypu",
                "Cost basis and prototype limits",
              )}
            </summary>
            <p>
              {l(
                "JLCPCB Economic za pět kusů účtuje v kalkulaci asi 13 USD za desky a 183 USD za osazení včetně dílů. Před výrobou ověřte impedanci, orientaci součástek a teplotní profil. Usazení v krytu čeká na fyzickou zkoušku.",
                "The JLCPCB Economic quote includes about USD 13 for five boards and USD 183 for assembly and parts. Check impedance, part orientation and reflow profile before ordering. Enclosure fit still needs physical testing.",
              )}{" "}
              <ExternalLink href="https://www.digikey.cz/cs/products/detail/recom-power/RS3E-1205S-H3/14308292">
                RECOM U6 ↗
              </ExternalLink>
            </p>
          </details>
        </div>
      </section>
      <section className="partnersAir">
        <div>
          <div className="edition">
            <Handshake aria-hidden="true" />
            {l("Spolupráce", "Partnerships")}
          </div>
          <h2>
            {l(
              "Chcete vyrábět centrály pod vlastní značkou?",
              "Want to build controllers under your own brand?",
            )}
          </h2>
          <p>
            {l(
              "Využijte otevřený návrh Veetr Air a nabídněte centrálu svým zákazníkům. Můžeme se domluvit třeba na tom, že z každého prodaného kusu přispějete na vývoj funkcí, které vaši zákazníci potřebují.",
              "Use the open Veetr Air design to build a controller for your customers. One way to work together is to contribute a share of each sale toward developing features your customers need.",
            )}
          </p>
        </div>
        <button aria-controls="contact" onClick={showContactForm}>
          {l("Probrat spolupráci", "Discuss a partnership")}{" "}
          <ArrowDown aria-hidden="true" />
        </button>
      </section>
      <section className="priceAir">
        <div className="projectTitle">
          <h2>{l("Jak skládáme cenu", "How we price a controller")}</h2>
        </div>
        <p>
          {l(
            "Náklady na jednu centrálu bez DPH. Dopravu od dodavatelů a dovozní poplatky dělíme mezi pět kusů. Částky zaokrouhlujeme až po výpočtu, takže součet zobrazených položek se může mírně lišit.",
            "Cost per controller before VAT. Inbound freight and import fees are split five ways. We round only for display, so individual amounts may not add up exactly.",
          )}
        </p>
        <dl className="costLines">
          {(
            Object.keys(price.perUnit) as Array<keyof typeof price.perUnit>
          ).map((key) => row(labels[key], price.perUnit[key]))}
          {row(l("Výrobní náklady na kus", "Build cost per unit"), price.cost)}
        </dl>
        <p>
          {l(
            "Stejnou částku přidáváme na montáž, testování, vývoj a podporu a další stejnou částku do fondu certifikací.",
            "We add the same amount for assembly, testing, development and support, and again for certification.",
          )}
        </p>
        <div className="thirds">
          {[
            l("Výrobní náklady", "Build cost"),
            l("Práce, vývoj", "Labour and development"),
            l("Fond certifikací", "Certification fund"),
          ].map((x) => (
            <div key={x}>
              {x}
              <strong>{money(price.cost)}</strong>
            </div>
          ))}
        </div>
        <dl className="costLines">
          {row(l("Centrála bez DPH", "Controller before VAT"), price.cost * 3)}
          {row(labels.packaging, hardware.packaging)}
          {row(labels.delivery, hardware.delivery)}
          {row(l("Celkem bez DPH", "Total before VAT"), price.net)}
          {row(l("DPH", "VAT") + " " + n(hardware.vat, 2) + " %", price.tax)}
          {row(
            l(
              "Navrhovaná cena s DPH a doručením",
              "Proposed price including VAT and delivery",
            ),
            price.sale,
          )}
        </dl>
        <small>
          {l(
            "Příslušenství se kupuje zvlášť. Kalkulačka k ceně centrály přičte zvolený počet čidel.",
            "Accessories are sold separately. The calculator adds the cost of the selected sensors to the controller price.",
          )}
        </small>
        <p>
          {l(
            `Pokud stavíte sami a potřebujete jen jeden kus, za pět osazených desek a dokončení jedné dáte asi ${money(price.diy)}. Zůstanou vám čtyři desky bez doplňků.`,
            `If you only need one controller, buying five assembled boards and finishing one costs about ${money(price.diy)}. You keep four boards without accessories.`,
          )}{" "}
          {price.difference === 0
            ? l("Obě možnosti stojí stejně.", "Both options cost the same.")
            : l(
                `Od Veetr by vás jeden kus vyšel o ${money(Math.abs(price.difference))} ${price.difference > 0 ? "levněji" : "dráž"}.`,
                `One from Veetr would cost ${money(Math.abs(price.difference))} ${price.difference > 0 ? "less" : "more"}.`,
              )}{" "}
          {l(
            "Koupí centrály od Veetr podpoříte další vývoj projektu a budete dostávat aktualizace zdarma.",
            "Buying a controller from Veetr supports further development of the project and gives you free updates.",
          )}
        </p>
        <small>
          {l(
            "Ceny jsou orientační. Konečná cena se může změnit podle cen dílů, dopravy a měnových kurzů.",
            "Prices are estimates. The final price may vary with component costs, shipping and exchange rates.",
          )}
        </small>
      </section>
      <section className="fund">
        <div>
          <div className="edition">{l("Další krok", "Next step")}</div>
          <h2>{l("Jak vzniká první série", "Funding the first batch")}</h2>
          <p>
            {l(
              "Veetr Air vyvíjíme za vlastní peníze, bez velkých investorů. Chceme zjistit, jestli by se centrála hodila i lidem mimo náš okruh přátel.",
              "We’re funding Veetr Air ourselves, without big investors. We’d like to know whether people beyond our circle of friends would use it.",
            )}
          </p>
          <p>
            {l(
              "Jakmile se k e-mailovým novinkám přihlásí dost zájemců, spustíme předprodej. Z předobjednávek zaplatíme potřebné zkoušky, certifikace a výrobu první série. Centrály odešleme až po dokončení certifikace.",
              "Once enough people sign up for email updates, we’ll open pre-orders. Pre-orders will fund testing, certification and production of the first batch. We’ll ship the controllers once certification is complete.",
            )}
          </p>

          {fund.valid && (
            <p>
              {l(
                `Náklady na laboratorní zkoušky odhadujeme na ${money(goal.budget)}.`,
                `We estimate lab testing will cost ${money(goal.budget)}.`,
              )}
            </p>
          )}
          <div className="goal" aria-live="polite">
            {fund.valid ? (
              <>
                <b>{n(goal.units)}</b>
                {l("ks", "units")} × {money(price.cost)}{" "}
                {l("do fondu za kus", "per unit for testing")}
              </>
            ) : (
              invalid
            )}
          </div>
          <details>
            <summary>
              {l("Z čeho vychází odhad", "Basis for the estimate")}
            </summary>
            <p>
              {l(
                "AESTECHNO uvádí u zařízení s jedním předem certifikovaným rádiovým modulem přibližně 12 000 až 15 000 € za laboratorní zkoušky. Zahrnuje rádio, elektromagnetickou kompatibilitu a odolnost, vystavení elektromagnetickému poli i zkoušky zabezpečení.",
                "AESTECHNO reports roughly €12,000 to €15,000 in lab fees for connected devices with one pre-certified radio module. This covers radio, electromagnetic compatibility and immunity, electromagnetic field exposure and security tests.",
              )}
            </p>
            <p>
              {l(
                `Při kurzu ${n(hardware.eur, 2)} Kč/€ je to ${money(labRangeEUR.low * hardware.eur)} až ${money(labRangeEUR.high * hardware.eur)}. Výchozí rozpočet používá střed rozpětí.`,
                `At ${n(hardware.eur, 2)} CZK/EUR this is ${money(labRangeEUR.low * hardware.eur)} to ${money(labRangeEUR.high * hardware.eur)}. The default budget uses the midpoint.`,
              )}
            </p>
            <p>
              {l(
                "Pro srovnání, nabídka DEKRA z roku 2020 začínala na 13 800 € za zkoušky IoT zařízení včetně elektrické bezpečnosti. Přesnou cenu pro Veetr Air určí laboratoř podle antény, firmwaru a rozsahu zkoušek. S úpravami prototypu ani opakováním zkoušek v odhadu nepočítáme.",
                "For comparison, DEKRA’s 2020 IoT testing package started at €13,800 including electrical safety. A lab quote for Veetr Air depends on the antenna, firmware and test scope. The estimate excludes redesigns and retests.",
              )}
            </p>
            <div className="files">
              <ExternalLink href="https://www.aestechno.com/en/electronic-product-development-cost-factors/">
                AESTECHNO <ArrowUpRight />
              </ExternalLink>
              <ExternalLink href="https://hardware.iot.telekom.com/Document/8237707119678723414?t=202507040749164655#page=1">
                DEKRA · PDF <ArrowUpRight />
              </ExternalLink>
            </div>
          </details>
          <details>
            <summary>
              {l("Upravit scénář financování", "Edit funding assumptions")}
            </summary>
            <div className="fields">
              {fund.field(
                "budgetEUR",
                l("Rozpočet zkoušek", "Testing budget"),
                currency,
                10000000,
                0,
                rate / hardware.eur,
              )}
              {fund.field(
                "pledged",
                l("Nevratná podpora", "Non-repayable support"),
                currency,
                10000000,
                0,
                rate,
              )}
            </div>
          </details>
        </div>
        <div className="subscribe" id="preorders" tabIndex={-1}>
          <div className="edition">
            <Mail />
            {l("První série", "First batch")}
          </div>
          <h2>{l("Máte zájem o Veetr Air?", "Interested in Veetr Air?")}</h2>
          <p>
            {l(
              "Přihlaste se k novinkám a dáme vám vědět, jakmile otevřeme předobjednávky. K ničemu se tím nezavazujete.",
              "Sign up for updates and we’ll email you as soon as pre-orders open. There’s no commitment to buy.",
            )}
          </p>
          <AirForm {...formConsent} />
        </div>
      </section>
    </div>
  );
}
