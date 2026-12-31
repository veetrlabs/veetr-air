import { useLang } from "../pwa/language";
import { ExternalLink } from "../pwa/ExternalLink";
import { useCurrency } from "./currency";
import { hardware, pricing, sensorPrice } from "./economics";

// Zehnder CZ 01/2025, equipment only. Round each gross line to whole CZK.
const vat = (net: number) => Math.round(net * 1.21);
const example = {
  basic: vat(55659), // 471212215
  factory: vat(89474), // 471502110
  heater: vat(11024), // 400502007
  bridge: vat(8013), // 655011100
  option: vat(5530), // 471502143
  sensor: 4963, // IQX 655000855, VAT included
};

export function PurchaseComparison() {
  const { tr } = useLang();
  const { money } = useCurrency();
  const { basic, factory, heater, bridge, option, sensor } = example;
  const controller = Math.round(pricing(hardware).sale / 10) * 10;
  const air = controller + sensorPrice;
  const zehnder = bridge + option + sensor;
  const row = (name: string, value: number) => (
    <div>
      <span>{name}</span>
      <b>{money(value)}</b>
    </div>
  );
  return (
    <section className="purchase" id="purchase" tabIndex={-1}>
      <h2>
        {tr(
          <>
            Kolik stojí <em>chytré</em> řízení větrání?
          </>,
          <>
            What does <em>smart</em> ventilation control cost?
          </>,
          <>
            Was kostet eine <em>intelligente</em> Lüftungssteuerung?
          </>,
          <>
            Wat kost <em>slimme</em> ventilatiesturing?
          </>,
          <>
            Combien coûte le pilotage <em>intelligent</em> de la ventilation ?
          </>,
        )}
      </h2>
      <p>
        {tr(
          "I u větších jednotek se vyplatí porovnat zvlášť cenu řízení. Obě sestavy zahrnují jedno čidlo CO₂ a připojení k Home Assistantu.",
          "For larger units too, compare the cost of controls separately. Both setups include one CO₂ sensor and Home Assistant connectivity.",
          "Auch bei größeren Anlagen lohnt sich ein eigener Preisvergleich für die Steuerung. Beide Varianten umfassen einen CO₂-Sensor und die Anbindung an Home Assistant.",
          "Ook voor grotere units loont een aparte vergelijking van de regeling. Beide systemen omvatten één CO₂-sensor en een koppeling met Home Assistant.",
          "Même pour les grandes VMC, comparez séparément le coût du pilotage. Les deux solutions incluent un capteur de CO₂ et la connexion à Home Assistant.",
        )}
      </p>
      <div className="controlPrices">
        <div>
          <h3>Veetr Air</h3>
          <strong>{money(air)}</strong>
        </div>
        <div>
          <h3>Zehnder</h3>
          <strong>{money(zehnder)}</strong>
        </div>
        <div>
          <h3>
            {tr(
              "Rozdíl v ceně řízení",
              "Controls price difference",
              "Preisunterschied der Steuerungen",
              "Prijsverschil regeling",
              "Écart de prix du pilotage",
            )}
          </h3>
          <strong>{money(zehnder - air)}</strong>
        </div>
      </div>
      <p>
        {tr(
          "Porovnáváme cenu našeho chytrého řízení Veetr Air pro ComfoAir 180 V s cenou oficiálního řešení Zehnder pro Q350 TR. Jednotky mají různý výkon. Veetr Air využívá RS-232 a přímé připojení k Q350 přes ComfoNet zatím nepodporuje.",
          "We compare the cost of our Veetr Air smart controls for the ComfoAir 180 V with Zehnder’s official controls for the Q350 TR. The units have different airflow capacities. Veetr Air uses RS-232 and doesn’t yet support a direct connection to the Q350 via ComfoNet.",
          "Wir vergleichen Veetr Air für die ComfoAir 180 V mit der Originalsteuerung von Zehnder für die Q350 TR. Die Geräte haben unterschiedliche Luftleistungen. Veetr Air nutzt RS-232. Eine direkte Verbindung zur Q350 über ComfoNet unterstützen wir derzeit nicht.",
          "We vergelijken Veetr Air voor de ComfoAir 180 V met de officiële Zehnder-regeling voor de Q350 TR. De units hebben verschillende debieten. Veetr Air gebruikt RS-232 en ondersteunt nog geen directe verbinding met de Q350 via ComfoNet.",
          "Nous comparons Veetr Air pour la ComfoAir 180 V au pilotage officiel Zehnder pour la Q350 TR. Les débits diffèrent. Veetr Air utilise RS-232 et ne permet pas encore de liaison directe à la Q350 via ComfoNet.",
        )}
      </p>
      <div className="unitPrices">
        <div>
          <h3>
            ComfoAir 180 V <span>180 m³/h</span>
          </h3>
          {row(
            tr(
              "Jednotka s předehřevem",
              "Unit with preheater",
              "Gerät mit Vorheizregister",
              "Unit met voorverwarmer",
              "VMC avec préchauffage",
            ),
            basic,
          )}
          {row("Veetr Air", controller)}
          {row("IKEA ALPSTUGA", sensorPrice)}
          {row(
            tr(
              "Celá sestava",
              "Complete system",
              "Gesamtsystem",
              "Compleet systeem",
              "Système complet",
            ),
            basic + air,
          )}
        </div>
        <div>
          <h3>
            ComfoAir Q350 TR <span>350 m³/h</span>
          </h3>
          {row(
            tr(
              "Jednotka s předehřevem",
              "Unit with preheater",
              "Gerät mit Vorheizregister",
              "Unit met voorverwarmer",
              "VMC avec préchauffage",
            ),
            factory + heater,
          )}
          {row("ComfoConnect LAN C", bridge)}
          {row("Option Box V2 Lite", option)}
          {row("Zehnder CO₂ V67", sensor)}
          {row(
            tr(
              "Celá sestava",
              "Complete system",
              "Gesamtsystem",
              "Compleet systeem",
              "Système complet",
            ),
            factory + heater + zehnder,
          )}
        </div>
      </div>
      <small>
        {tr(
          "Příklad k 31. 12. 2026 podle katalogu Zehnder CZ z ledna 2025, cen čidel IQX a IKEA a navrhované ceny Veetr Air. Včetně 21 % DPH, bez montáže, kabeláže a serveru Home Assistant.",
          "Example dated 31 December 2026 using Zehnder’s January 2025 Czech catalogue, IQX and IKEA sensor prices and the proposed Veetr Air price. Includes 21% VAT. Excludes installation, wiring and the Home Assistant server.",
          "Beispiel vom 31. Dezember 2026 mit Preisen aus dem tschechischen Zehnder-Katalog vom Januar 2025, Sensorpreisen von IQX und IKEA und dem geplanten Preis für Veetr Air. Inkl. 21 % tschechischer MwSt., ohne Montage, Verkabelung und Home-Assistant-Server.",
          "Voorbeeld van 31 december 2026 op basis van de Tsjechische Zehnder-catalogus van januari 2025, sensorprijzen van IQX en IKEA en de voorgestelde prijs van Veetr Air. Incl. 21% Tsjechische btw, excl. installatie, bekabeling en Home Assistant-server.",
          "Exemple au 31 décembre 2026 basé sur le catalogue tchèque Zehnder de janvier 2025, les prix des capteurs IQX et IKEA et le tarif envisagé pour Veetr Air. TVA tchèque de 21 % incluse, hors pose, câblage et serveur Home Assistant.",
        )}{" "}
        <ExternalLink href="https://www.zehnder.cz/fileadmin/user_upload/CZ/Ke_stazeni/Katalog_Zehnder_Priklady_vetrani_01_2025_CZ.PDF">
          Zehnder CZ 01/2025 ↗
        </ExternalLink>
        {" · "}
        <ExternalLink href="https://www.iqx-rekuperace.cz/cidla/">
          IQX V67 (655000855) ↗
        </ExternalLink>
        {" · "}
        <ExternalLink href="https://www.ikea.com/cz/cs/p/alpstuga-senzor-kvality-vzduchu-chytre-50604187/">
          IKEA ALPSTUGA ↗
        </ExternalLink>
      </small>
    </section>
  );
}
