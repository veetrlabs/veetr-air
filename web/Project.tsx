import { Email, PrivacyLink } from "./Trust";
import { Board } from "./Board";
import { PurchaseComparison } from "./PurchaseComparison";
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
import { ArrowUpRight, Download, Calculator, Mail } from "lucide-react";
import "./project.css";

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
  const { tr } = useLang();
  const id = contact ? "5" : "6";
  const name = contact ? "contactformairveetrorg" : "newsletterairveetrorg";
  const title = contact
    ? tr(
        "Napište nám",
        "Contact us",
        "Kontakt aufnehmen",
        "Neem contact op",
        "Nous contacter",
      )
    : tr(
        "Novinky Veetr Air",
        "Veetr Air newsletter",
        "Veetr Air Newsletter",
        "Veetr Air-nieuwsbrief",
        "Lettre d’information Veetr Air",
      );
  return (
    <div className="airForm">
      {contact && (
        <div className="contactIntro">
          <h2>{title}</h2>
          <Email />
          <p>
            {tr(
              "Pro dotazy, spolupráci i investice. Zprávou se nepřihlásíte k odběru novinek.",
              "For questions, partnerships and investment inquiries. Sending a message won’t subscribe you to updates.",
              "Für Fragen, Kooperationen und Investitionsanfragen. Mit Ihrer Nachricht abonnieren Sie keinen Newsletter.",
              "Voor vragen, samenwerking en investeringen. Een bericht versturen meldt u niet aan voor de nieuwsbrief.",
              "Questions, partenariats ou investissements. Envoyer un message ne vous inscrit pas à la lettre d’information.",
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
              {tr("E-mail", "Email", "E-Mail", "E-mail", "E-mail")}
              <input
                type="email"
                name="mauticform[email]"
                autoComplete="email"
                placeholder={tr(
                  "vas@email.cz",
                  "you@example.com",
                  "name@beispiel.de",
                  "naam@voorbeeld.nl",
                  "nom@exemple.fr",
                )}
                required
              />
            </label>
            {contact && (
              <label>
                {tr("Zpráva", "Message", "Nachricht", "Bericht", "Message")}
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
                ? tr(
                    "Odeslat zprávu",
                    "Send message",
                    "Nachricht senden",
                    "Bericht sturen",
                    "Envoyer",
                  )
                : tr(
                    "Upozornit na předobjednávky",
                    "Notify me when pre-orders open",
                    "Zum Vorverkauf benachrichtigen",
                    "Meld mij de start van de voorverkoop",
                    "Me prévenir à l’ouverture des précommandes",
                  )}{" "}
              <ArrowUpRight size={16} />
            </button>
            <small>
              {tr(
                "Formulář zpracuje naše služba Mautic na m.veetr.com. Potvrzení se otevře v nové kartě.",
                "Our Mautic service at m.veetr.com processes this form and opens a confirmation in a new tab.",
                "Unser Mautic-Dienst auf m.veetr.com verarbeitet das Formular. Die Bestätigung öffnet sich in einem neuen Tab.",
                "Onze Mautic-dienst op m.veetr.com verwerkt het formulier. De bevestiging opent in een nieuw tabblad.",
                "Notre service Mautic sur m.veetr.com traite le formulaire. La confirmation s’ouvre dans un nouvel onglet.",
              )}
            </small>
          </form>
        ) : (
          <>
            <small>
              {tr(
                "Při odeslání může m.veetr.com používat cookies. Prohlížeč si vaši volbu zapamatuje.",
                "When you submit the form, m.veetr.com may use cookies. This browser will remember your choice.",
                "Beim Absenden kann m.veetr.com Cookies verwenden. Dieser Browser speichert Ihre Auswahl.",
                "Bij verzending kan m.veetr.com cookies gebruiken. Deze browser onthoudt uw keuze.",
                "À l’envoi, m.veetr.com peut utiliser des cookies. Ce navigateur mémorise votre choix.",
              )}
            </small>
            <button
              type="button"
              className="primary"
              onClick={() => consent(true)}
            >
              {tr(
                "Povolit cookies pro načtení formuláře",
                "Allow cookies to load the form",
                "Cookies zulassen und Formular laden",
                "Cookies toestaan en formulier laden",
                "Autoriser les cookies pour charger le formulaire",
              )}
            </button>
          </>
        )}
        <div className="formLinks">
          <PrivacyLink />
          {allowed && (
            <button type="button" onClick={() => consent(false)}>
              {tr(
                "Odvolat souhlas",
                "Withdraw consent",
                "Einwilligung widerrufen",
                "Toestemming intrekken",
                "Retirer mon consentement",
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export type FormConsent = ReturnType<typeof useFormConsent>;
export function Project({
  formConsent,
  children,
}: {
  formConsent: FormConsent;
  children: React.ReactNode;
}) {
  const { tr } = useLang();

  const { field, values, valid, reset } = useInputs({
    ...defaults,
    rooms: 1,
  });
  const { rooms } = values;
  const fund = useInputs(plan);
  const n = (v: number, places = 0) =>
    v.toLocaleString(tr("cs-CZ", "en-GB", "de-DE", "nl-NL", "fr-FR"), {
      maximumFractionDigits: places,
    });
  const { currency, estimate: money, rate } = useCurrency();
  const price = pricing(hardware);
  const sensorCost = rooms * sensorPrice;
  const investment = price.sale + sensorCost;
  const r = savings(values, investment, rooms),
    goal = target(plan, hardware.certification, hardware.eur),
    scenario = target(fund.values, hardware.certification, hardware.eur);
  const invalid = tr(
    "Doplňte platné hodnoty.",
    "Enter valid values.",
    "Bitte gültige Werte eingeben.",
    "Voer geldige waarden in.",
    "Saisissez des valeurs valides.",
  );

  const fundingRow = (label: string, value: string) => (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );

  const labels = {
    battery: tr(
      "Baterie CR1220",
      "CR1220 battery",
      "CR1220-Batterie",
      "CR1220-batterij",
      "Pile CR1220",
    ),
    board: tr(
      "Osazená deska JLCPCB",
      "Assembled JLCPCB board",
      "Bestückte Platine von JLCPCB",
      "Gemonteerde printplaat van JLCPCB",
      "Carte assemblée par JLCPCB",
    ),
    converter: tr(
      "Izolovaný měnič RECOM",
      "RECOM isolated converter",
      "Galvanisch getrennter RECOM-Wandler",
      "Geïsoleerde RECOM-omvormer",
      "Convertisseur isolé RECOM",
    ),
    connector: tr(
      "PHR-8 a 10 kontaktů",
      "PHR-8 and 10 contacts",
      "PHR-8 und 10 Kontakte",
      "PHR-8 en 10 contacten",
      "PHR-8 et 10 contacts",
    ),
    display: tr(
      "Displej Waveshare 12956 s kabelem",
      "Waveshare 12956 display and cable",
      "Waveshare 12956 mit Kabel",
      "Waveshare 12956 met kabel",
      "Écran Waveshare 12956 et câble",
    ),
    antenna: tr("Anténa", "Antenna", "Antenne", "Antenne", "Antenne"),
    printing: tr(
      "3D tisk krytu z PETG",
      "PETG enclosure printing",
      "3D-Druck des PETG-Gehäuses",
      "PETG-behuizing printen",
      "Impression du boîtier en PETG",
    ),
    wiring: tr(
      "Kabeláž a montážní materiál",
      "Wiring and mounting supplies",
      "Kabel und Montagematerial",
      "Kabels en montagemateriaal",
      "Câblage et fixations",
    ),
    pcbShipping: tr(
      "Doprava z JLCPCB",
      "Shipping from JLCPCB",
      "Versand von JLCPCB",
      "Verzending JLCPCB",
      "Livraison JLCPCB",
    ),
    partsShipping: tr(
      "Doprava ostatních dílů",
      "Other parts shipping",
      "Versand der übrigen Teile",
      "Verzending overige onderdelen",
      "Livraison des autres composants",
    ),
    importFees: tr(
      "Celní odbavení a dovozní poplatky",
      "Customs clearance and import fees",
      "Zollabfertigung und Einfuhrgebühren",
      "Inklaringskosten en invoerrechten",
      "Dédouanement et frais d’importation",
    ),
    packaging: tr(
      "Balné",
      "Packaging",
      "Verpackung",
      "Verpakking",
      "Emballage",
    ),
    delivery: tr(
      "Doručení zákazníkovi",
      "Customer delivery",
      "Lieferung",
      "Bezorging",
      "Livraison au client",
    ),
  };
  const budgetNote = (
    <p className="comparisonNote">
      {tr(
        "Cenu RC3 zatím JLCPCB nepotvrdilo. Pro pět desek vycházíme z kalkulace RC2 včetně paměti a hodin (297,13 USD). Počítáme s rezervou 5 USD na osazení pěti držáků baterií. Článek CR1220 přidáváme zvlášť do nákladů každé centrály.",
        "JLCPCB has not confirmed RC3 pricing. We use its RC2 estimate with flash and clock (USD 297.13 for five boards) plus a USD 5 allowance for five fitted battery holders. Each controller also includes a separately costed CR1220 cell.",
        "Der RC3-Preis ist noch unbestätigt. Wir rechnen mit der JLCPCB-Kalkulation für fünf RC2-Platinen mit Speicher und Uhr (297,13 USD) plus 5 USD Reserve für fünf bestückte Batteriehalter. Die CR1220 ist je Gerät separat eingerechnet.",
        "JLCPCB heeft de RC3-prijs nog niet bevestigd. We gebruiken de raming voor vijf RC2-printplaten met geheugen en klok (297,13 USD) plus 5 USD voor vijf gemonteerde batterijhouders. De CR1220 is per centrale apart meegerekend.",
        "Le prix RC3 reste à confirmer par JLCPCB. Nous partons de son estimation pour cinq cartes RC2 avec mémoire et horloge (297,13 USD), plus une provision de 5 USD pour cinq supports montés. La pile CR1220 est comptée séparément par boîtier.",
      )}{" "}
      <ExternalLink href="https://www.abaterie.cz/lithiova-knoflikova-baterie-gp-cr1220/">
        GP CR1220 ↗
      </ExternalLink>
    </p>
  );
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
              {tr(
                "Cookies pro formuláře",
                "Form cookies",
                "Cookies für Formulare",
                "Cookies voor formulieren",
                "Cookies des formulaires",
              )}
            </strong>
            <p>
              {tr(
                "Po povolení se zobrazí kontaktní formulář a přihlášení k novinkám. Při odeslání může m.veetr.com používat cookies.",
                "Allow cookies to show the contact and newsletter forms. When you submit a form, m.veetr.com may use cookies.",
                "Lassen Sie Cookies zu, um das Kontaktformular und die Newsletter-Anmeldung anzuzeigen. Beim Absenden kann m.veetr.com Cookies verwenden.",
                "Sta cookies toe om de formulieren voor contact en de nieuwsbrief te tonen. Bij verzending kan m.veetr.com cookies gebruiken.",
                "Autorisez les cookies pour afficher les formulaires de contact et d’inscription. À l’envoi, m.veetr.com peut utiliser des cookies.",
              )}{" "}
              <PrivacyLink />
            </p>
          </div>
          <div className="cookieActions">
            <button type="button" onClick={() => formConsent.consent(false)}>
              {tr("Odmítnout", "Decline", "Ablehnen", "Weigeren", "Refuser")}
            </button>
            <button type="button" onClick={() => formConsent.consent(true)}>
              {tr("Povolit", "Allow", "Zulassen", "Toestaan", "Autoriser")}
            </button>
          </div>
        </div>
      )}
      <section className="fund">
        <div>
          <div className="edition">
            {tr(
              "Další krok",
              "Next step",
              "Nächster Schritt",
              "Volgende stap",
              "Prochaine étape",
            )}
          </div>
          <h2>
            {tr(
              "Jak vzniká první série",
              "Funding the first batch",
              "Finanzierung der ersten Serie",
              "Financiering van de eerste serie",
              "Financement de la première série",
            )}
          </h2>
          <div className="goal">
            <b>{n(goal.preorders)}</b>
            {tr(
              "předobjednávek pro start první série",
              "pre-orders to launch the first batch",
              "Vorbestellungen für die erste Serie",
              "voorbestellingen voor de eerste serie",
              "précommandes pour lancer la série",
            )}
          </div>
          <p>
            {tr(
              `Téměř polovinu nákladů na laboratorní zkoušky pokryjeme z vlastních peněz. Jakmile získáme předobjednávky na ${n(goal.preorders)} centrál, investujeme do certifikace ${money(goal.fromVeetr)} a zahájíme zkoušky.`,
              `We’ll cover nearly half the cost of lab testing ourselves. Once we receive pre-orders for ${n(goal.preorders)} controllers, we’ll invest ${money(goal.fromVeetr)} in certification and start testing.`,
              `Wir übernehmen knapp die Hälfte der Laborkosten selbst. Sobald Vorbestellungen für ${n(goal.preorders)} Zentralen vorliegen, investieren wir ${money(goal.fromVeetr)} in die Zertifizierung und starten die Prüfungen.`,
              `We betalen zelf bijna de helft van de laboratoriumkosten. Zodra we voorbestellingen voor ${n(goal.preorders)} centrales hebben, investeren we ${money(goal.fromVeetr)} in certificering en starten de tests.`,
              `Nous finançons près de la moitié des frais de laboratoire. Dès que ${n(goal.preorders)} boîtiers seront précommandés, nous investirons ${money(goal.fromVeetr)} dans la certification et lancerons les essais.`,
            )}
          </p>
          <p>
            {tr(
              "První centrály odešleme po dokončení certifikace.",
              "We’ll ship the first controllers once certification is complete.",
              "Nach Abschluss der Zertifizierung versenden wir die ersten Geräte.",
              "We verzenden de eerste centrales zodra de certificering rond is.",
              "Nous expédierons les premiers boîtiers après la certification.",
            )}
          </p>
          <details>
            <summary>
              {tr(
                "Z čeho vychází odhad",
                "Basis for the estimate",
                "Grundlage der Schätzung",
                "Basis van de raming",
                "Base de l’estimation",
              )}
            </summary>
            <p>
              {tr(
                `Náklady na zkoušky odhadujeme na ${money(goal.budget)}. Z předobjednávek na ně vyčleníme ${money(goal.fromOrders)}. Při současném rozdělení ceny bychom celou částku na zkoušky vybrali po prodeji ${n(goal.units)} centrál. Pro start nám stačí polovina tohoto počtu zaokrouhlená nahoru. Počítáme s tím, že se nám vlastní vklad vrátí z dalších prodejů.`,
                `We estimate lab testing will cost ${money(goal.budget)}. We’ll allocate ${money(goal.fromOrders)} from pre-orders. At the current price breakdown, contributions from ${n(goal.units)} controllers would cover testing. We can start at half that number, rounded up. We expect to recover our investment from later sales.`,
                `Die Laborkosten schätzen wir auf ${money(goal.budget)}. Aus dem Vorverkauf fließen ${money(goal.fromOrders)} in die Prüfungen. Bei der aktuellen Kalkulation würden ${n(goal.units)} verkaufte Zentralen die Prüfkosten decken. Für den Start reicht uns die Hälfte, aufgerundet auf ganze Geräte. Wir erwarten, dass sich unser Beitrag durch spätere Verkäufe amortisiert.`,
                `De tests kosten naar schatting ${money(goal.budget)}. Hiervan komt ${money(goal.fromOrders)} uit de voorverkoop. Bij de huidige prijsverdeling dekken ${n(goal.units)} centrales alle tests. De helft naar boven afgerond volstaat voor de start. We verwachten onze investering bij latere verkopen terug te verdienen.`,
                `Les essais sont estimés à ${money(goal.budget)}, dont ${money(goal.fromOrders)} issus des précommandes. Au tarif actuel, ${n(goal.units)} boîtiers couvriraient les essais. La moitié arrondie au supérieur suffit pour démarrer. Nous comptons récupérer notre apport grâce aux ventes suivantes.`,
              )}
            </p>
            <p>
              {tr(
                "AESTECHNO uvádí u zařízení s jedním předem certifikovaným rádiovým modulem přibližně 12 000 až 15 000 € za laboratorní zkoušky. Zahrnuje rádio, elektromagnetickou kompatibilitu a odolnost, vystavení elektromagnetickému poli i zkoušky zabezpečení.",
                "AESTECHNO reports roughly €12,000 to €15,000 in lab fees for connected devices with one pre-certified radio module. This covers radio, electromagnetic compatibility and immunity, electromagnetic field exposure and security tests.",
                "AESTECHNO nennt für vernetzte Geräte mit einem vorzertifizierten Funkmodul etwa 12.000 bis 15.000 € Laborkosten. Dazu gehören Funk, elektromagnetische Verträglichkeit und Störfestigkeit, Feldexposition und Sicherheitstests.",
                "AESTECHNO noemt 12.000 tot 15.000 € aan laboratoriumkosten voor verbonden apparaten met één vooraf gecertificeerde radiomodule. Dit omvat radio, elektromagnetische compatibiliteit en immuniteit, veldblootstelling en beveiliging.",
                "AESTECHNO estime les essais à 12 000–15 000 € pour un appareil connecté avec un module radio précertifié. Cela couvre la radio, la compatibilité et l’immunité électromagnétiques, l’exposition aux champs et la sécurité.",
              )}
            </p>
            <p>
              {tr(
                `Při kurzu ${n(hardware.eur, 2)} Kč/€ je to ${money(labRangeEUR.low * hardware.eur)} až ${money(labRangeEUR.high * hardware.eur)}. Výchozí rozpočet používá střed rozpětí.`,
                `At ${n(hardware.eur, 2)} CZK/EUR this is ${money(labRangeEUR.low * hardware.eur)} to ${money(labRangeEUR.high * hardware.eur)}. The default budget uses the midpoint.`,
                `Bei ${n(hardware.eur, 2)} CZK je Euro sind das ${money(labRangeEUR.low * hardware.eur)} bis ${money(labRangeEUR.high * hardware.eur)}. Als Ausgangswert dient der Mittelwert.`,
                `Bij ${n(hardware.eur, 2)} CZK per euro is dat ${money(labRangeEUR.low * hardware.eur)} tot ${money(labRangeEUR.high * hardware.eur)}. We rekenen met het gemiddelde.`,
                `À ${n(hardware.eur, 2)} CZK par euro, cela représente entre ${money(labRangeEUR.low * hardware.eur)} et ${money(labRangeEUR.high * hardware.eur)}. Le budget initial utilise la moyenne.`,
              )}
            </p>
            <p>
              {tr(
                "Pro srovnání, nabídka DEKRA z roku 2020 začínala na 13 800 € za zkoušky IoT zařízení včetně elektrické bezpečnosti. Přesnou cenu pro Veetr Air určí laboratoř podle antény, firmwaru a rozsahu zkoušek. S úpravami prototypu ani opakováním zkoušek v odhadu nepočítáme.",
                "For comparison, DEKRA’s 2020 IoT testing package started at €13,800 including electrical safety. A lab quote for Veetr Air depends on the antenna, firmware and test scope. The estimate excludes redesigns and retests.",
                "Zum Vergleich begann das IoT-Prüfpaket von DEKRA 2020 bei 13.800 € inklusive elektrischer Sicherheit. Der genaue Preis hängt von Antenne, Firmware und Prüfumfang ab. Änderungen am Prototyp und Wiederholungsprüfungen sind nicht enthalten.",
                "Ter vergelijking begon DEKRA in 2020 bij 13.800 € voor IoT-tests inclusief elektrische veiligheid. De offerte hangt af van antenne, firmware en testomvang. Aanpassingen en hertests zijn uitgesloten.",
                "En 2020, DEKRA proposait des essais IoT dès 13 800 €, sécurité électrique incluse. Le devis dépend de l’antenne, du micrologiciel et des essais. Modifications et nouveaux essais exclus.",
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
              {tr(
                "Upravit scénář financování",
                "Edit funding assumptions",
                "Finanzierung durchrechnen",
                "Financiering aanpassen",
                "Simuler le financement",
              )}
            </summary>
            <div className="fields">
              {fund.field(
                "budgetEUR",
                tr(
                  "Rozpočet zkoušek",
                  "Testing budget",
                  "Prüfbudget",
                  "Testbudget",
                  "Budget des essais",
                ),
                currency,
                10000000,
                0,
                rate / hardware.eur,
              )}
              {fund.field(
                "pledged",
                tr(
                  "Nevratná podpora",
                  "Non-repayable support",
                  "Nicht rückzahlbare Zuschüsse",
                  "Niet-terugbetaalbare steun",
                  "Aides non remboursables",
                ),
                currency,
                10000000,
                0,
                rate,
              )}
            </div>
            <div className="scenario" aria-live="polite">
              {fund.valid ? (
                <>
                  {fundingRow(
                    tr(
                      "Počet centrál v předprodeji",
                      "Controllers on pre-order",
                      "Vorbestellte Zentralen",
                      "Voorbestelde centrales",
                      "Boîtiers précommandés",
                    ),
                    n(scenario.preorders),
                  )}
                  {fundingRow(
                    tr(
                      "Vlastní vklad Veetr",
                      "Veetr investment",
                      "Eigenanteil von Veetr",
                      "Eigen bijdrage Veetr",
                      "Apport de Veetr",
                    ),
                    money(scenario.fromVeetr),
                  )}
                  {fundingRow(
                    tr(
                      "Prodej k pokrytí zkoušek celkem",
                      "Total sales to cover testing",
                      "Stückzahl zur Deckung der Prüfkosten",
                      "Aantal voor volledige dekking",
                      "Ventes pour couvrir les essais",
                    ),
                    n(scenario.units),
                  )}
                </>
              ) : (
                invalid
              )}
            </div>
          </details>
        </div>
        <div className="subscribe" id="preorders" tabIndex={-1}>
          <div className="edition">
            <Mail />
            {tr(
              "První série",
              "First batch",
              "Erste Serie",
              "Eerste serie",
              "Première série",
            )}
          </div>
          <h2>
            {tr(
              "Máte zájem o Veetr Air?",
              "Interested in Veetr Air?",
              "Interesse an Veetr Air?",
              "Interesse in Veetr Air?",
              "Veetr Air vous intéresse ?",
            )}
          </h2>
          <p>
            {tr(
              "Přihlaste se k novinkám a dáme vám vědět, jakmile otevřeme předobjednávky. K ničemu se tím nezavazujete.",
              "Sign up for updates and we’ll email you as soon as pre-orders open. There’s no commitment to buy.",
              "Melden Sie sich für den Newsletter an. Wir informieren Sie, sobald der Vorverkauf beginnt. Die Anmeldung ist unverbindlich.",
              "Meld u aan voor de nieuwsbrief. We mailen u wanneer de voorverkoop begint. U zit nergens aan vast.",
              "Inscrivez-vous pour recevoir un e-mail dès l’ouverture des précommandes. Sans engagement.",
            )}
          </p>
          <AirForm {...formConsent} />
        </div>
      </section>
      <section className="estimate" id="savings">
        <div className="projectTitle">
          <h2>
            <Calculator />
            {tr(
              "Kolik můžete ušetřit na provozu?",
              "How much could you save on running costs?",
              "Wie viel können Sie im Betrieb sparen?",
              "Hoeveel kunt u besparen op verbruik?",
              "Quelles économies à l’usage ?",
            )}
          </h2>
          <button onClick={reset}>
            {tr(
              "Obnovit příklad",
              "Reset example",
              "Beispiel zurücksetzen",
              "Voorbeeld herstellen",
              "Réinitialiser",
            )}
          </button>
        </div>
        <p>
          {tr(
            "Porovnejte dnešní provoz s řízením podle čidel. Začněte průměrným příkonem za celý den, včetně času na vyšší výkon.",
            "Compare your current routine with sensor control. Use full-day average power, including periods at higher speeds.",
            "Vergleichen Sie den aktuellen Betrieb mit einer Sensorsteuerung. Verwenden Sie die mittlere Leistungsaufnahme über den ganzen Tag einschließlich höherer Lüftungsstufen.",
            "Vergelijk uw huidige gebruik met sensorsturing. Gebruik het gemiddelde vermogen over een hele dag inclusief hogere standen.",
            "Comparez l’usage actuel au pilotage par capteurs. Utilisez la puissance moyenne sur une journée entière, vitesses élevées comprises.",
          )}
        </p>
        <div className="estimateGrid">
          <div>
            <div className="fields">
              {field(
                "before",
                tr(
                  "Příkon dnes",
                  "Power now",
                  "Leistung heute",
                  "Vermogen nu",
                  "Puissance actuelle",
                ),
                "W",
              )}
              {field(
                "after",
                tr(
                  "Příkon po úpravě",
                  "Power after",
                  "Leistung danach",
                  "Vermogen na aanpassing",
                  "Puissance après",
                ),
                "W",
              )}
              {field(
                "flow",
                tr(
                  "Průtok dnes",
                  "Airflow now",
                  "Volumenstrom heute",
                  "Debiet nu",
                  "Débit actuel",
                ),
                "m³/h",
              )}
              {field(
                "reduced",
                tr(
                  "Průtok po úpravě",
                  "Airflow after",
                  "Volumenstrom danach",
                  "Debiet na aanpassing",
                  "Débit après",
                ),
                "m³/h",
              )}
              {field(
                "days",
                tr(
                  "Délka topné sezóny",
                  "Heating season",
                  "Heizperiode",
                  "Stookseizoen",
                  "Saison de chauffe",
                ),
                tr("dní", "days", "Tage", "dagen", "jours"),
                365,
              )}
              {field(
                "delta",
                tr(
                  "Průměrný rozdíl teplot",
                  "Mean indoor–outdoor gap",
                  "Mittlere Temperaturdifferenz",
                  "Gemiddeld temperatuurverschil",
                  "Écart moyen de température",
                ),
                "°C",
                100,
              )}
              {field(
                "electric",
                tr(
                  "Cena elektřiny",
                  "Electricity price",
                  "Strompreis",
                  "Stroomprijs",
                  "Prix de l’électricité",
                ),
                currency + "/kWh",
                undefined,
                undefined,
                rate,
              )}
              {field(
                "heat",
                tr(
                  "Cena dodaného tepla",
                  "Delivered heat price",
                  "Wärmepreis je kWh Nutzwärme",
                  "Prijs geleverde warmte",
                  "Prix de la chaleur fournie",
                ),
                currency + "/kWh",
                undefined,
                undefined,
                rate,
              )}
              {field(
                "efficiency",
                tr(
                  "Účinnost rekuperace",
                  "Heat recovery efficiency",
                  "Wärmerückgewinnungsgrad",
                  "WTW-rendement",
                  "Rendement thermique",
                ),
                "%",
                100,
              )}
              {field(
                "rooms",
                tr("Čidla", "Sensors", "Sensoren", "Sensoren", "Capteurs"),
                "",
                12,
                0,
                1,
                1,
              )}
              <div className="setupPower">
                {tr(
                  "Odhad příkonu sestavy",
                  "Estimated setup power",
                  "Geschätzte Leistungsaufnahme",
                  "Geschat vermogen",
                  "Puissance estimée",
                )}
                <output>
                  {Number.isFinite(rooms)
                    ? `${tr("Centrála", "Controller", "Zentrale", "Centrale", "Boîtier")} ${controllerWatts} W` +
                      (rooms > 0
                        ? ` + ${rooms} × ${sensorWatts} W = ${r.addedWatts} W`
                        : "")
                    : "—"}
                </output>
              </div>
            </div>
            {valid && (
              <p className="investment">
                {tr(
                  "Centrála Veetr Air",
                  "Veetr Air controller",
                  "Veetr Air Zentrale",
                  "Veetr Air-centrale",
                  "Boîtier Veetr Air",
                )}{" "}
                {money(price.sale)}
                {rooms > 0 &&
                  ` + ${rooms} × ALPSTUGA (${money(sensorCost)})`}.{" "}
                <strong>
                  {tr(
                    "Investice celkem",
                    "Total investment",
                    "Gesamtinvestition",
                    "Totale investering",
                    "Investissement total",
                  )}{" "}
                  {money(investment)}
                </strong>{" "}
                {tr(
                  "Včetně DPH a dopravy centrály.",
                  "Includes VAT and controller shipping.",
                  "Inkl. MwSt. und Versand der Zentrale.",
                  "Incl. btw en verzending van de centrale.",
                  "TVA et livraison du boîtier incluses.",
                )}
              </p>
            )}
          </div>
          <aside aria-live="polite">
            {!valid ? (
              invalid
            ) : (
              <>
                <span>
                  {tr(
                    "Roční úspora",
                    "Annual savings",
                    "Jährliche Ersparnis",
                    "Jaarlijkse besparing",
                    "Économies annuelles",
                  )}
                </span>
                <strong>{money(r.total)}</strong>
                <p>
                  {tr(
                    "Elektřina",
                    "Electricity",
                    "Strom",
                    "Elektriciteit",
                    "Électricité",
                  )}{" "}
                  · {n(r.electricity, 1)} kWh
                  <b>{money(r.powerCost)}</b>
                </p>
                <p>
                  {tr("Teplo", "Heat", "Wärme", "Warmte", "Chaleur")} ·{" "}
                  {n(r.thermal, 1)} kWh
                  <b>{money(r.heatCost)}</b>
                </p>
                <span>
                  {tr(
                    "Jednoduchá návratnost",
                    "Simple payback",
                    "Amortisationszeit",
                    "Terugverdientijd",
                    "Délai de retour",
                  )}
                </span>
                <strong>
                  {r.years === null
                    ? tr(
                        "Nevrátí se",
                        "No payback",
                        "Keine Amortisation",
                        "Geen terugverdientijd",
                        "Pas de retour",
                      )
                    : n(r.years, 1) +
                      " " +
                      tr("roku", "years", "Jahre", "jaar", "ans")}
                </strong>
                <small>
                  {tr(
                    "Modelový výpočet. Skutečný výsledek závisí na obsazenosti a nastavení větrání.",
                    "Illustrative estimate. Actual savings depend on occupancy and ventilation settings.",
                    "Modellrechnung. Die tatsächliche Ersparnis hängt von der Belegung und den Lüftungseinstellungen ab.",
                    "Rekenvoorbeeld. De besparing hangt af van de bezetting en de instellingen.",
                    "Estimation selon l’occupation et les réglages de ventilation.",
                  )}
                </small>
              </>
            )}
          </aside>
        </div>
        <details>
          <summary>
            {tr(
              "Jak počítáme úsporu",
              "How the estimate works",
              "So berechnen wir die Ersparnis",
              "Zo berekenen we de besparing",
              "Méthode de calcul",
            )}
          </summary>
          <p>
            {tr(
              `Odhadujeme průměrný příkon ${controllerWatts} W pro centrálu a ${sensorWatts} W pro každé čidlo ALPSTUGA.`,
              `We estimate ${controllerWatts} W for the controller and ${sensorWatts} W per ALPSTUGA sensor on average.`,
              `Wir rechnen mit durchschnittlich ${controllerWatts} W für die Zentrale und ${sensorWatts} W je ALPSTUGA-Sensor.`,
              `We rekenen met gemiddeld ${controllerWatts} W voor de centrale en ${sensorWatts} W per ALPSTUGA-sensor.`,
              `Nous estimons la puissance moyenne à ${controllerWatts} W pour le boîtier et ${sensorWatts} W par capteur ALPSTUGA.`,
            )}
          </p>
          <p>
            {tr(
              "Od rozdílu příkonů větrací jednotky odečteme odhadovaný příkon centrály a čidel. Počítáme s 8 760 hodinami za rok. U tepla násobíme rozdíl průměrných průtoků v topné sezóně její délkou v hodinách, rozdílem teplot, podílem nevráceného tepla a tepelnou kapacitou vzduchu přibližně 0,34 Wh/(m³·K).",
              "We subtract estimated controller and sensor power from the fan power savings and use 8,760 hours a year. For heating we multiply the seasonal airflow reduction by heating hours, temperature difference, unrecovered fraction and air heat capacity of about 0.34 Wh/(m³·K).",
              "Von der eingesparten Ventilatorleistung ziehen wir die Leistung der Zentrale und der Sensoren ab und rechnen mit 8.760 Stunden pro Jahr. Für die Wärme multiplizieren wir den eingesparten Volumenstrom mit Heizstunden, Temperaturdifferenz, dem nicht zurückgewonnenen Anteil und der Wärmekapazität der Luft von etwa 0,34 Wh/(m³·K).",
              "We trekken het vermogen van de centrale en sensoren af van de besparing op ventilatoren en rekenen met 8.760 uur per jaar. Voor warmte vermenigvuldigen we de debietverlaging met de stookuren, het temperatuurverschil, de niet-teruggewonnen fractie en de warmtecapaciteit van lucht van circa 0,34 Wh/(m³·K).",
              "Nous déduisons la puissance du boîtier et des capteurs du gain sur les ventilateurs sur 8 760 heures par an. Pour la chaleur, nous multiplions la réduction de débit par les heures de chauffe, l’écart de température, la part non récupérée et la capacité thermique de l’air, environ 0,34 Wh/(m³·K).",
            )}
          </p>
          <p>
            {tr(
              "Výchozí cena tepla odpovídá přímotopu. Cenu za 1 kWh dodaného tepla můžete upravit nezávisle na ceně elektřiny. Do příkonu větrání nezapočítejte dohřev dvakrát. Model nezohledňuje odmrazování, servis ani změny cen. Průtok nelze určit jen z příkonu.",
              "The default heat price assumes direct electric heating. You can edit the price per kWh of delivered heat independently of the electricity price. Exclude heating from fan power to avoid double counting. Defrosting, maintenance and price changes are excluded. Watts alone cannot determine airflow.",
              "Der vorgegebene Wärmepreis geht von einer Stromdirektheizung aus. Sie können den Preis je kWh Nutzwärme unabhängig vom Strompreis ändern. Rechnen Sie Heizleistung nicht zur Ventilatorleistung, um sie nur einmal zu erfassen. Abtauung, Wartung und Preisänderungen sind nicht berücksichtigt. Die Wattzahl allein gibt keinen Aufschluss über den Volumenstrom.",
              "De standaardwarmteprijs gaat uit van directe elektrische verwarming. U kunt de prijs per kWh warmte apart wijzigen. Tel verwarming niet mee bij het ventilatorvermogen. Ontdooien, onderhoud en prijswijzigingen zijn uitgesloten. Uit wattage alleen volgt geen debiet.",
              "Le prix initial suppose un chauffage électrique direct. Modifiez le prix du kWh de chaleur indépendamment de celui de l’électricité. Excluez le chauffage de la puissance des ventilateurs pour éviter les doublons. Dégivrage, entretien et variations de prix sont exclus. Les watts seuls ne déterminent pas le débit.",
            )}{" "}
            <ExternalLink href="https://vetrani.tzb-info.cz/teorie-a-vypocty-vetrani-klimatizace/2988-tepelna-ztrata-vetranim-a-zpetne-ziskavani-tepla">
              TZB-info ↗
            </ExternalLink>
          </p>
        </details>
      </section>
      <PurchaseComparison />
      <section className="priceAir">
        <details>
          <summary>
            {tr(
              "Jak skládáme cenu",
              "How we price a controller",
              "So setzt sich der Preis zusammen",
              "Hoe bepalen we de prijs?",
              "Comment fixons-nous le prix ?",
            )}
          </summary>
          <p>
            {tr(
              "Náklady na jednu centrálu bez DPH. Dopravu od dodavatelů a dovozní poplatky dělíme mezi pět kusů. Částky zaokrouhlujeme až po výpočtu, takže součet zobrazených položek se může mírně lišit.",
              "Cost per controller before VAT. Inbound freight and import fees are split five ways. We round only for display, so individual amounts may not add up exactly.",
              "Kosten je Zentrale ohne MwSt. Wir verteilen Versand und Einfuhrgebühren auf fünf Geräte und runden erst für die Anzeige. Daher können Summen leicht abweichen.",
              "Kosten per centrale excl. btw. We verdelen verzend- en invoerkosten over vijf stuks. Door afronding kunnen totalen iets afwijken.",
              "Coûts par boîtier hors TVA. Livraison des pièces et importation réparties sur cinq unités. Les arrondis peuvent entraîner un léger écart.",
            )}
          </p>
          {budgetNote}
          <dl className="costLines">
            {(
              Object.keys(price.perUnit) as Array<keyof typeof price.perUnit>
            ).map((key) => row(labels[key], price.perUnit[key]))}
            {row(
              tr(
                "Výrobní náklady na kus",
                "Build cost per unit",
                "Herstellungskosten je Stück",
                "Productiekosten per stuk",
                "Coût de fabrication unitaire",
              ),
              price.cost,
            )}
          </dl>
          <p>
            {tr(
              "Z navržené ceny odečítáme výrobní náklady a příspěvek na certifikaci. Zbytek před balením, doručením a DPH připadá na práci, testování, vývoj a podporu.",
              "After production and certification costs, the remaining controller price before packaging, delivery and VAT covers labour, testing, development and support.",
              "Nach Fertigung und Zertifizierungsbeitrag bleibt der Rest des Gerätepreises vor Verpackung, Versand und MwSt. für Arbeit, Tests, Entwicklung und Support.",
              "Na productie en de bijdrage voor certificering blijft de rest van de prijs vóór verpakking, verzending en btw over voor werk, tests, ontwikkeling en ondersteuning.",
              "Après déduction des coûts de fabrication et de la contribution à la certification, le solde hors emballage, livraison et TVA couvre le travail, les essais, le développement et l’assistance.",
            )}
          </p>
          <div className="thirds">
            {[
              tr(
                "Výrobní náklady",
                "Build cost",
                "Herstellung",
                "Productie",
                "Fabrication",
              ),
              tr(
                "Práce, vývoj",
                "Labour and development",
                "Arbeit und Entwicklung",
                "Werk en ontwikkeling",
                "Travail et développement",
              ),
              tr(
                "Fond certifikací",
                "Certification fund",
                "Zertifizierung",
                "Certificeringsfonds",
                "Fonds de certification",
              ),
            ].map((x, i) => (
              <div key={x}>
                {x}
                <strong>
                  {money([price.cost, price.labour, hardware.certification][i])}
                </strong>
              </div>
            ))}
          </div>
          <dl className="costLines">
            {row(
              tr(
                "Centrála bez DPH",
                "Controller before VAT",
                "Zentrale ohne MwSt.",
                "Centrale excl. btw",
                "Boîtier HT",
              ),
              hardware.controllerNet,
            )}
            {row(labels.packaging, hardware.packaging)}
            {row(labels.delivery, hardware.delivery)}
            {row(
              tr(
                "Celkem bez DPH",
                "Total before VAT",
                "Gesamt ohne MwSt.",
                "Totaal excl. btw",
                "Total HT",
              ),
              price.net,
            )}
            {row(
              tr("DPH", "VAT", "MwSt.", "Btw", "TVA") +
                " " +
                n(hardware.vat, 2) +
                " %",
              price.tax,
            )}
            {row(
              tr(
                "Navrhovaná cena s DPH a doručením",
                "Proposed price including VAT and delivery",
                "Geplanter Preis inkl. MwSt. und Versand",
                "Voorgestelde prijs incl. btw en bezorging",
                "Prix envisagé TTC, livraison incluse",
              ),
              price.sale,
            )}
          </dl>
          <small>
            {tr(
              "Příslušenství se kupuje zvlášť. Kalkulačka k ceně centrály přičte zvolený počet čidel.",
              "Accessories are sold separately. The calculator adds the cost of the selected sensors to the controller price.",
              "Zubehör ist separat erhältlich. Der Rechner addiert den Preis der gewählten Sensoren zum Preis der Zentrale.",
              "Accessoires zijn apart verkrijgbaar. De calculator telt de gekozen sensoren op bij de centrale.",
              "Accessoires vendus séparément. Le calcul ajoute les capteurs sélectionnés au prix du boîtier.",
            )}
          </small>
          <p>
            {tr(
              `Pokud stavíte sami a potřebujete jen jeden kus, za pět osazených desek a dokončení jedné dáte asi ${money(price.diy)}. Zůstanou vám čtyři desky bez doplňků.`,
              `If you only need one controller, buying five assembled boards and finishing one costs about ${money(price.diy)}. You keep four boards without accessories.`,
              `Wenn Sie nur eine Zentrale brauchen, kosten fünf bestückte Platinen und die Fertigstellung eines Geräts rund ${money(price.diy)}. Vier Platinen ohne Zubehör bleiben übrig.`,
              `Voor één centrale kosten vijf gemonteerde printplaten en de afwerking van één exemplaar circa ${money(price.diy)}. U houdt vier printplaten zonder accessoires over.`,
              `Pour un seul boîtier, l’achat de cinq cartes assemblées et la finition d’une unité coûtent environ ${money(price.diy)}. Il reste quatre cartes sans accessoires.`,
            )}{" "}
            {price.difference === 0
              ? tr(
                  "Obě možnosti stojí stejně.",
                  "Both options cost the same.",
                  "Beide Varianten kosten gleich viel.",
                  "Beide opties kosten evenveel.",
                  "Les deux options coûtent le même prix.",
                )
              : tr(
                  `Od Veetr by vás jeden kus vyšel o ${money(Math.abs(price.difference))} ${price.difference > 0 ? "levněji" : "dráž"}.`,
                  `One from Veetr would cost ${money(Math.abs(price.difference))} ${price.difference > 0 ? "less" : "more"}.`,
                  `Eine Zentrale von Veetr würde ${money(Math.abs(price.difference))} ${price.difference > 0 ? "weniger" : "mehr"} kosten.`,
                  `Bij Veetr kost één centrale ${money(Math.abs(price.difference))} ${price.difference > 0 ? "minder" : "meer"}.`,
                  `Chez Veetr, un boîtier coûterait ${money(Math.abs(price.difference))} de ${price.difference > 0 ? "moins" : "plus"}.`,
                )}{" "}
            {tr(
              "Koupí centrály od Veetr podpoříte další vývoj projektu a budete dostávat aktualizace zdarma.",
              "Buying a controller from Veetr supports further development of the project and gives you free updates.",
              "Mit einer Zentrale von Veetr unterstützen Sie die Weiterentwicklung und erhalten kostenlose Updates.",
              "Met een centrale van Veetr steunt u de ontwikkeling en krijgt u gratis updates.",
              "L’achat chez Veetr soutient le développement et vous donne accès aux mises à jour gratuites.",
            )}
          </p>
          <small>
            {tr(
              "Ceny jsou orientační. Konečná cena se může změnit podle cen dílů, dopravy a měnových kurzů.",
              "Prices are estimates. The final price may vary with component costs, shipping and exchange rates.",
              "Alle Preise sind Richtwerte. Bauteilpreise, Versandkosten und Wechselkurse können den Endpreis verändern.",
              "Richtprijzen. De uiteindelijke prijs hangt af van onderdelen, verzending en wisselkoersen.",
              "Prix indicatifs. Le tarif final dépend des composants, du transport et des taux de change.",
            )}
          </small>
        </details>{" "}
      </section>
      {children}
      <section className="buildAir">
        <Board />
        <div>
          <div className="edition">DIY</div>
          <h2>
            {tr(
              "Postavte si vlastní centrálu",
              "Build your own controller",
              "Zentrale selbst bauen",
              "Bouw uw eigen centrale",
              "Construisez votre boîtier",
            )}
          </h2>
          <p>
            {tr(
              "Budeme rádi, když koupí centrály přímo od nás podpoříte další vývoj. Pokud si ji raději postavíte sami, je to úplně v pořádku. Právě pro vás jsou tu podklady ke stažení.",
              "We appreciate your support if you buy a controller directly from us. If you’d rather build your own, you’re just as welcome. You’ll find the files below.",
              "Mit dem Kauf einer Zentrale direkt bei uns unterstützen Sie die Weiterentwicklung. Wer lieber selbst baut, ist genauso willkommen. Alle Unterlagen finden Sie hier.",
              "Met een aankoop bij ons steunt u de ontwikkeling. Bouwt u liever zelf? Ook dat kan. Hieronder vindt u alle bestanden.",
              "Acheter chez nous soutient le développement. Vous préférez construire votre boîtier ? Retrouvez les fichiers ci-dessous.",
            )}
          </p>
          <p>
            {tr(
              `U pěti osazených desek RC3 odhadujeme cenu na ${money(price.batch)} bez dopravy a DPH, tedy ${money(price.perUnit.board)} za desku. Při společném nákupu pro pět lidí vyjde dokončená centrála na ${money(price.shared)} včetně dílů, tisku krytu, dopravy od dodavatelů a DPH. Počítáme s osobním převzetím a vlastní prací.`,
              `We estimate five assembled RC3 boards at ${money(price.batch)} before shipping and VAT, or ${money(price.perUnit.board)} each. Split the order five ways and each complete controller costs ${money(price.shared)} including parts, enclosure printing, inbound shipping and VAT. Assumes local pickup and your own labour.`,
              `Wir schätzen fünf bestückte RC3-Platinen auf ${money(price.batch)} ohne Versand und MwSt., also ${money(price.perUnit.board)} pro Stück. Bei einer Sammelbestellung zu fünft kostet eine fertige Zentrale ${money(price.shared)} inklusive Bauteilen, Gehäusedruck, Lieferkosten und MwSt. Wir gehen von Selbstabholung und Eigenleistung aus.`,
              `We ramen vijf bestukte RC3-printplaten op ${money(price.batch)} zonder verzending en btw, dus ${money(price.perUnit.board)} per stuk. Bij een gezamenlijke bestelling met vijf personen kost een complete centrale ${money(price.shared)} inclusief onderdelen, behuizing, aanvoer en btw. Uitgaande van afhalen en eigen werk.`,
              `Nous estimons le coût de cinq cartes RC3 assemblées à ${money(price.batch)} hors livraison et TVA, soit ${money(price.perUnit.board)} chacune. À cinq, chaque boîtier complet revient à ${money(price.shared)}, composants, impression, livraison des pièces et TVA compris. Retrait sur place et montage personnel.`,
            )}
          </p>
          <p>
            {tr(
              "Pro osazení v JLCPCB nahrajte Gerbery, BOM a CPL. Deska má 111 osazovaných pozic. Měnič U6 připájejte ručně. Kryt s pantem si vytisknete z PETG. Na zkušebním dílu nejdřív ověřte záslepky, koncovky kabelů a průchodku SMA (otvor 6,6 mm).",
              "Upload Gerbers, BOM and CPL for assembly at JLCPCB. The board has 111 placements. Solder U6 by hand and print the hinged PETG enclosure. Check the knockouts, cable plugs and SMA bulkhead (6.6 mm hole) on the sample first.",
              "Laden Sie Gerber-Dateien, BOM und CPL bei JLCPCB hoch. Die Platine hat 111 Bestückungspositionen. Löten Sie U6 von Hand ein und drucken Sie das Klappgehäuse aus PETG. Prüfen Sie die Kabelöffnungen, Stecker und die SMA-Durchführung (6,6 mm) zuerst am Probedruck.",
              "Upload de Gerbers, BOM en CPL bij JLCPCB voor 111 plaatsingen. Soldeer U6 met de hand en print de scharnierende PETG-behuizing. Controleer eerst de uitbreekplaatjes, stekkers en SMA-doorvoer (6,6 mm) op het proefstuk.",
              "Envoyez les fichiers Gerber, BOM et CPL à JLCPCB pour les 111 placements. Soudez U6 à la main et imprimez le boîtier articulé en PETG. Vérifiez les caches, les fiches et le passage SMA de 6,6 mm sur l’échantillon.",
            )}
          </p>
          <div className="files">
            {[
              ["Veetr-Air.zip", "Gerber ZIP"],
              ["Veetr-Air-BOM.csv", "BOM"],
              ["Veetr-Air-CPL.csv", "CPL"],
              [
                "Air-SMA-full.stl",
                tr(
                  "Kryt SMA · STL",
                  "SMA case · STL",
                  "SMA-Gehäuse · STL",
                  "SMA-behuizing · STL",
                  "Boîtier SMA · STL",
                ),
              ],
              [
                "Air-SMA-test.stl",
                tr(
                  "Zkouška vývodů · STL",
                  "Port sample · STL",
                  "Probedruck · STL",
                  "Proefstuk · STL",
                  "Échantillon · STL",
                ),
              ],
              [
                "assembly-note.txt",
                tr(
                  "Poznámky pro JLC",
                  "JLC notes",
                  "JLC-Hinweise",
                  "JLC-instructies",
                  "Notes JLC",
                ),
              ],
            ].map(([path, label]) => (
              <a key={path} download href={"/build/" + path}>
                <Download />
                {label}
              </a>
            ))}
          </div>
          <details>
            <summary>
              {tr(
                "Rozpočet a omezení prototypu",
                "Cost basis and prototype limits",
                "Kosten und Grenzen des Prototyps",
                "Kosten en beperkingen",
                "Coûts et limites du prototype",
              )}
            </summary>
            {budgetNote}
            <p>
              {tr(
                "Před objednáním ověřte impedanci, orientaci součástek a profil přetavení. Usazení v krytu čeká na fyzickou zkoušku.",
                "Check impedance, component orientation and the reflow profile before ordering. Enclosure fit still needs a physical test.",
                "Vor der Bestellung Impedanz, Bauteilausrichtung und Reflowprofil prüfen. Der Einbau ins Gehäuse ist noch zu testen.",
                "Controleer impedantie, oriëntatie en reflowprofiel voor bestelling. De pasvorm in de behuizing moet nog worden getest.",
                "Vérifiez impédance, orientation et profil de refusion avant commande. Le montage dans le boîtier reste à tester.",
              )}{" "}
              <ExternalLink href="https://www.digikey.cz/cs/products/detail/recom-power/RS3E-1205S-H3/14308292">
                RECOM U6 ↗
              </ExternalLink>
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}
