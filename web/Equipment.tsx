import { ExternalLink } from "../pwa/ExternalLink";
import { useCurrency } from "./currency";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "../pwa/language";
import "./equipment.css";

import { sensorPrice, buttonPrice } from "./economics";

export function Equipment() {
  const { tr } = useLang();
  const { money: cost } = useCurrency();
  return (
    <section className="equipment">
      <div className="edition">IKEA · Matter over Thread</div>
      <h2>
        {tr(
          "Čidla kvality vzduchu a bezdrátová tlačítka",
          "Air quality sensors and wireless buttons",
          "Luftqualitätssensoren und Funktaster",
          "Luchtkwaliteitssensoren en draadloze knoppen",
          "Capteurs de qualité de l’air et boutons sans fil",
        )}
      </h2>
      <p>
        {tr(
          "Kompatibilní čidla a tlačítka spárujete přímo s Veetr Air přes Thread. Bránu IKEA DIRIGERA nepotřebujete. Zvažovali jsme vývoj vlastního čidla, ale cenou bychom čidlu ALPSTUGA od IKEA nedokázali konkurovat.",
          "Veetr Air pairs directly with compatible sensors and buttons over Thread. You don’t need an IKEA DIRIGERA hub. We considered developing our own sensor, but we couldn’t match the price of IKEA’s ALPSTUGA.",
          "Kompatible Sensoren und Taster koppeln Sie über Thread direkt mit Veetr Air. Eine IKEA DIRIGERA brauchen Sie dafür nicht. Wir haben einen eigenen Sensor erwogen, konnten aber mit dem Preis von IKEA ALPSTUGA nicht mithalten.",
          "Koppel compatibele sensoren en knoppen rechtstreeks via Thread. Een IKEA DIRIGERA-hub is niet nodig. We overwogen een eigen sensor, maar konden niet concurreren met de prijs van IKEA ALPSTUGA.",
          "Veetr Air se connecte directement aux capteurs et boutons compatibles par Thread, sans passerelle IKEA DIRIGERA. Nous avons envisagé notre propre capteur, mais le prix d’ALPSTUGA chez IKEA était imbattable.",
        )}
      </p>
      <div className="gearGrid">
        <div>
          <img
            width="360"
            height="180"
            src="/alpstuga.svg"
            alt={tr(
              "Bílé čidlo ALPSTUGA s displejem CO₂",
              "White ALPSTUGA sensor with CO₂ display",
              "Weißer ALPSTUGA-Sensor mit CO₂-Anzeige",
              "Witte ALPSTUGA-sensor met CO₂-scherm",
              "Capteur ALPSTUGA blanc avec affichage du CO₂",
            )}
          />
          <h3>IKEA ALPSTUGA</h3>
          <p>
            {tr(
              "Jedno čidlo měří CO₂, teplotu, vlhkost i jemné částice PM2,5. Podle CO₂ prototyp řídí větrání. Zbývající tři hodnoty uvidíte v přehledu měření.",
              "One sensor measures CO₂, temperature, humidity and fine particles (PM2.5). Our prototype uses CO₂ to decide when to ventilate. The other three readings are available in the dashboard.",
              "Ein Sensor misst CO₂, Temperatur, Luftfeuchtigkeit und Feinstaub (PM2,5). Unser Prototyp steuert die Lüftung anhand des CO₂-Werts. Die übrigen Messwerte sehen Sie in der Übersicht.",
              "Eén sensor meet CO₂, temperatuur, luchtvochtigheid en fijnstof (PM2,5). Ons prototype regelt de ventilatie op CO₂. De overige waarden staan in het overzicht.",
              "Un capteur mesure le CO₂, la température, l’humidité et les particules fines PM2,5. Le prototype pilote la ventilation selon le CO₂. Les autres mesures figurent dans l’aperçu.",
            )}
          </p>
          <ExternalLink href="https://www.ikea.com/cz/cs/p/alpstuga-senzor-kvality-vzduchu-chytre-50604187/">
            {tr(
              "Čidlo v IKEA",
              "Sensor at IKEA CZ",
              "Sensor bei IKEA CZ",
              "Sensor bij IKEA CZ",
              "Capteur chez IKEA CZ",
            )}{" "}
            · {cost(sensorPrice)} <ArrowUpRight />
          </ExternalLink>
        </div>
        <div>
          <img
            width="360"
            height="180"
            src="/bilresa.svg"
            alt={tr(
              "Bílý ovladač BILRESA se dvěma tlačítky",
              "White BILRESA dual-button remote",
              "Weiße BILRESA-Fernbedienung mit zwei Tasten",
              "Witte BILRESA met twee knoppen",
              "Télécommande BILRESA blanche à deux boutons",
            )}
          />
          <h3>IKEA BILRESA</h3>
          <p>
            {tr(
              "V koupelně můžete požádat o silnější odtah bez telefonu. Firmware podporuje tlačítka Matter pro 15, 30 nebo 60 minut větrání i předčasné zrušení. Dvoutlačítkovou BILRESA ještě musíme fyzicky ověřit.",
              "A button in the bathroom can request extra ventilation without a phone. Our Matter button profile supports 15, 30 and 60 minutes and early cancellation. We still need to verify the two-button BILRESA in person.",
              "Mit einem Taster im Bad können Sie ohne Handy intensiver lüften. Die Firmware unterstützt Matter-Taster für 15, 30 oder 60 Minuten sowie das vorzeitige Beenden. Der Praxistest mit der BILRESA mit zwei Tasten steht noch aus.",
              "Ventileer de badkamer extra zonder telefoon. De firmware ondersteunt Matter-knoppen voor 15, 30 of 60 minuten en vroegtijdig stoppen. De BILRESA met twee knoppen moeten we nog fysiek testen.",
              "Intensifiez la ventilation de la salle de bains sans téléphone. Le micrologiciel gère les boutons Matter pour 15, 30 ou 60 minutes et l’arrêt anticipé. La BILRESA à deux boutons reste à tester sur place.",
            )}
          </p>
          <ExternalLink href="https://www.ikea.com/cz/cs/p/bilresa-dalkove-ovladani-bila-chytre-dualni-tlacitko-70617872/">
            {tr(
              "Ovladač v IKEA",
              "Remote at IKEA CZ",
              "Fernbedienung bei IKEA CZ",
              "Afstandsbediening bij IKEA CZ",
              "Télécommande chez IKEA CZ",
            )}{" "}
            · {cost(buttonPrice)} <ArrowUpRight />
          </ExternalLink>
        </div>
      </div>
      <small>
        {tr(
          "Orientační ceny IKEA ČR včetně DPH. USB-C kabely, nabíječky, baterie do ovladače a centrálu počítejte zvlášť.",
          "Indicative IKEA Czech Republic prices including VAT. Allow for USB-C cables, chargers, remote batteries and the controller separately.",
          "Richtpreise von IKEA Tschechien inkl. MwSt. USB-C-Kabel, Ladegeräte, Batterien für die Fernbedienung und die Zentrale sind separat erhältlich.",
          "Richtprijzen van IKEA Tsjechië incl. btw. Reken USB-C-kabels, laders, batterijen voor de afstandsbediening en de centrale apart.",
          "Prix indicatifs IKEA Tchéquie TTC. Prévoyez séparément les câbles USB-C, les chargeurs, les piles de la télécommande et le boîtier.",
        )}
      </small>
      <p>
        {tr(
          "Máte doma jiná čidla? Do firmwaru lze doplnit podporu dalších modelů Matter. Kompatibilitu ověřujeme pro každý model zvlášť.",
          "Already have other sensors? Support for more Matter models can be added in firmware. Each model needs a compatibility test.",
          "Sie haben andere Sensoren? Wir können die Firmware um weitere Matter-Modelle ergänzen. Wir prüfen die Kompatibilität für jedes Modell einzeln.",
          "Heeft u andere sensoren? We kunnen andere Matter-modellen toevoegen via firmware. We testen elk model apart.",
          "Vous avez d’autres capteurs ? Nous pouvons ajouter des modèles Matter au micrologiciel. Nous vérifions chaque modèle séparément.",
        )}
      </p>
    </section>
  );
}
