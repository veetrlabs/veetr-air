import { useEffect, useState } from "react";
import { useLang } from "./language";

type Props = {
  current: number;
  writable: boolean;
  write: (temperature: number) => Promise<void>;
};

export function Comfort({ current, writable, write }: Props) {
  const { tr, lang } = useLang();
  const [draft, setDraft] = useState(current);
  const [pending, setPending] = useState<number>();
  const [result, setResult] = useState<number | "failed">();
  const format = (v: number) => v.toLocaleString(lang) + " °C";
  const name = tr(
    "Komfortní teplota",
    "Comfort temperature",
    "Komforttemperatur",
    "Comforttemperatuur",
    "Température de confort",
  );
  useEffect(() => {
    if (pending === undefined) {
      setDraft(current);
      return;
    }
    if (current === pending) {
      setPending(undefined);
      setResult(current);
      return;
    }
    const timer = window.setTimeout(() => {
      setPending(undefined);
      setDraft(current);
      setResult("failed");
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [pending, current]);
  async function apply() {
    if (!writable || pending !== undefined || draft === current) return;
    setResult(undefined);
    setPending(draft);
    try {
      await write(draft);
    } catch {
      setPending(undefined);
      setDraft(current);
      setResult("failed");
    }
  }
  return (
    <div className="comfort">
      <div>
        <strong>{name}</strong> · {format(current)}
      </div>
      {(writable || pending !== undefined) && (
        <div className="comfortActions">
          <select
            aria-label={name}
            disabled={pending !== undefined}
            value={draft}
            onChange={(e) => {
              setDraft(+e.target.value);
              setResult(undefined);
            }}
          >
            {Array.from({ length: 33 }, (_, i) => 12 + i / 2).map((v) => (
              <option key={v} value={v}>
                {format(v)}
              </option>
            ))}
          </select>
          <button
            className="primary"
            disabled={!writable || draft === current || pending !== undefined}
            onClick={apply}
          >
            {tr("Nastavit", "Apply", "Übernehmen", "Instellen", "Appliquer")}
          </button>
        </div>
      )}
      <small>
        {tr(
          "Tato hodnota ovlivňuje, kdy se v létě otevře bypass pro noční chlazení.",
          "This setting affects when the summer bypass opens for night cooling.",
          "Dieser Wert beeinflusst, wann sich der Sommerbypass zur Nachtkühlung öffnet.",
          "Deze waarde beïnvloedt wanneer de zomerbypass opent voor nachtkoeling.",
          "Ce réglage influence l’ouverture du bypass en été pour le rafraîchissement nocturne.",
        )}
      </small>
      <small role="status">
        {pending !== undefined
          ? tr(
              "Čekám na potvrzení jednotky…",
              "Waiting for the unit…",
              "Warte auf Bestätigung…",
              "Wachten op bevestiging…",
              "En attente de confirmation…",
            )
          : result === "failed"
            ? tr(
                "Změnu se nepodařilo potvrdit. Zkontrolujte hodnotu na jednotce.",
                "Change not confirmed. Check the setting on the unit.",
                "Änderung nicht bestätigt. Bitte am Gerät prüfen.",
                "Niet bevestigd. Controleer de instelling op het toestel.",
                "Modification non confirmée. Vérifiez le réglage sur la VMC.",
              )
            : result === current
              ? tr(
                  "Nastaveno",
                  "Applied",
                  "Übernommen",
                  "Ingesteld",
                  "Réglage appliqué",
                ) +
                " · " +
                format(current)
              : null}
      </small>
    </div>
  );
}
