import { useLang } from "../pwa/language";
import { useCurrency } from "./currency";
import { hardware, pricing } from "./economics";

export function ControllerTerms({ shipping = false }: { shipping?: boolean }) {
  const { tr, lang } = useLang();
  const { code, rate } = useCurrency();
  const net = new Intl.NumberFormat(lang, {
    style: "currency",
    currency: code,
  }).format(pricing(hardware).net / rate);
  return (
    <span className="controllerTerms">
      {tr(
        "Včetně české DPH",
        "Incl. Czech VAT",
        "Inkl. tschechischer MwSt.",
        "Incl. Tsjechische btw",
        "TVA tchèque incluse",
      )}{" "}
      ({hardware.vat} %) ·{" "}
      <span>
        {net} {tr("bez DPH", "excl. VAT", "ohne MwSt.", "excl. btw", "HT")}
      </span>
      {shipping && (
        <span className="deliveryTerms">
          {tr(
            "Doprava centrály do podporovaných zemí EU zdarma",
            "Free controller shipping to supported EU countries",
            "Kostenloser Versand der Zentrale in unterstützte EU-Länder",
            "Gratis verzending van de centrale naar ondersteunde EU-landen",
            "Livraison gratuite du boîtier dans les pays de l’UE desservis",
          )}
        </span>
      )}
    </span>
  );
}
