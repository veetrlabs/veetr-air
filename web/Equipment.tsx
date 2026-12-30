import { ExternalLink } from "../pwa/ExternalLink";
import { useCurrency } from "./currency";
import { ArrowUpRight, MonitorSmartphone } from "lucide-react";
import { useLang } from "../pwa/language";
import "./equipment.css";

import { sensorPrice, buttonPrice } from "./economics";

export const initialCounts = { rooms: 1, buttons: 0 };
export type Counts = {
  rooms: number;
  buttons: number;
  setButtons: (n: number) => void;
  setRooms: (n: number) => void;
};
export function AccessoryCounts({
  rooms,
  buttons,
  setRooms,
  setButtons,
}: Counts) {
  const { en } = useLang();
  return (
    <>
      {(
        [
          [en ? "Sensors" : "Čidla", rooms, setRooms],
          [en ? "Buttons" : "Tlačítka", buttons, setButtons],
        ] as const
      ).map(([label, count, update]) => (
        <label key={label}>
          {label}
          <select
            aria-label={label}
            value={count}
            onChange={(e) => update(+e.target.value)}
          >
            {Array.from({ length: 13 }, (_, i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
      ))}
    </>
  );
}
export function Equipment({ docs }: { docs: () => void }) {
  const { en } = useLang();
  const { money: cost } = useCurrency();
  return (
    <section className="equipment">
      <div className="edition">IKEA · Matter over Thread</div>
      <h2>
        {en
          ? "Air quality sensors and wireless buttons"
          : "Čidla kvality vzduchu a bezdrátová tlačítka"}
      </h2>
      <div className="gearGrid">
        <div>
          <img
            width="360"
            height="180"
            src="/alpstuga.svg"
            alt={
              en
                ? "White ALPSTUGA sensor with CO₂ display"
                : "Bílé čidlo ALPSTUGA s displejem CO₂"
            }
          />
          <h3>IKEA ALPSTUGA</h3>
          <p>
            {en
              ? "One sensor measures CO₂, temperature, humidity and fine particles (PM2.5). Our prototype uses CO₂ to decide when to ventilate. The other three readings are available in the dashboard."
              : "Jedno čidlo měří CO₂, teplotu, vlhkost i jemné částice PM2,5. Podle CO₂ prototyp řídí větrání. Zbývající tři hodnoty uvidíte v přehledu měření."}
          </p>
          <ExternalLink href="https://www.ikea.com/cz/cs/p/alpstuga-senzor-kvality-vzduchu-chytre-50604187/">
            {en ? "Sensor at IKEA CZ" : "Čidlo v IKEA"} · {cost(sensorPrice)}{" "}
            <ArrowUpRight />
          </ExternalLink>
        </div>
        <div>
          <img
            width="360"
            height="180"
            src="/bilresa.svg"
            alt={
              en
                ? "White BILRESA dual-button remote"
                : "Bílý ovladač BILRESA se dvěma tlačítky"
            }
          />
          <h3>IKEA BILRESA</h3>
          <p>
            {en
              ? "A button in the bathroom can request extra ventilation without a phone. Our Matter button profile supports 15, 30 and 60 minutes and early cancellation. We still need to verify the two-button BILRESA in person."
              : "V koupelně můžete požádat o silnější odtah bez telefonu. Firmware podporuje tlačítka Matter pro 15, 30 nebo 60 minut větrání i předčasné zrušení. Dvoutlačítkovou BILRESA ještě musíme fyzicky ověřit."}
          </p>
          <ExternalLink href="https://www.ikea.com/cz/cs/p/bilresa-dalkove-ovladani-bila-chytre-dualni-tlacitko-70617872/">
            {en ? "Remote at IKEA CZ" : "Ovladač v IKEA"} · {cost(buttonPrice)}{" "}
            <ArrowUpRight />
          </ExternalLink>
        </div>
      </div>
      <small>
        {en
          ? "Indicative IKEA Czech Republic prices including VAT. Allow for USB-C cables, chargers, batteries and the controller separately."
          : "Orientační ceny IKEA ČR včetně DPH. USB-C kabely, nabíječky, baterie a centrálu počítejte zvlášť."}
      </small>
      <p>
        {en
          ? "Already have other sensors? Support for more Matter models can be added in firmware. Each model needs a compatibility test."
          : "Máte doma jiná čidla? Do firmwaru lze doplnit podporu dalších modelů Matter. Kompatibilitu ověřujeme pro každý model zvlášť."}
      </p>
      <div className="localPwa">
        <MonitorSmartphone />
        <div>
          <h3>{en ? "Control from your browser" : "Ovládání v prohlížeči"}</h3>
          <p>
            {en
              ? "Check room readings and boost ventilation for 15, 30 or 60 minutes over Bluetooth in a compatible browser. End the boost early with a tap. Use USB to pair sensors and name rooms."
              : "Přes Bluetooth si v kompatibilním prohlížeči prohlédnete měření z pokojů a zesílíte větrání na 15, 30 nebo 60 minut. Jedním klepnutím ho můžete vrátit do automatiky i dřív. Čidla spárujete a místnosti pojmenujete přes USB."}
          </p>
          <button onClick={docs}>
            {en ? "Connection guide" : "Jak připojit centrálu"}
          </button>
        </div>
      </div>
    </section>
  );
}
