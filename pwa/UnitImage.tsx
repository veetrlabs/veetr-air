import { useState } from "react";
import { Fan } from "lucide-react";
import { useLang } from "./language";

// Only local art. Choosing a model never changes the SERV protocol.
const models: { id: string; name: string }[] = [
  { id: "ca180", name: "Zehnder ComfoAir 180" },
  ...[160, 200, 350, 500, 550].map((n) => ({
    id: "ca" + n,
    name: "Zehnder ComfoAir " + n,
  })),
  ...[300, 350, 450, 550].map((n) => ({
    id: "cd" + n,
    name: "Zehnder ComfoD " + n,
  })),
  ...[930, 950].map((n) => ({ id: "whr" + n, name: "WHR " + n })),
  { id: "g90-380-l-luxe", name: "Wernig G90-380 L Luxe" },
  { id: "santos-370-dc", name: "Paul Santos 370 DC" },
];
export const unitModel = (id?: string) =>
  models.find((model) => model.id === id);
export function UnitImage({ model }: { model?: string }) {
  const id = unitModel(model)?.id;
  const [failed, setFailed] = useState<string>();
  return id && failed !== id ? (
    <span className="devicePhoto modelPhoto">
      <img
        data-model={id}
        src={`/units/${id}.webp`}
        alt=""
        onError={() => setFailed(id)}
      />
    </span>
  ) : (
    <div className="servFan">
      <Fan aria-hidden="true" />
    </div>
  );
}
export function ModelPicker({
  model,
  change,
}: {
  model: string;
  change: (id: string) => void;
}) {
  const { tr } = useLang();
  return (
    <div className="modelPicker">
      <label>
        {tr(
          "Model jednotky",
          "Unit model",
          "Gerätemodell",
          "Model unit",
          "Modèle de la centrale",
        )}
        <select value={model} onChange={(e) => change(e.target.value)}>
          <option value="">
            {tr(
              "Jiný nebo neznámý model",
              "Other or unknown model",
              "Anderes oder unbekanntes Modell",
              "Ander of onbekend model",
              "Autre modèle ou modèle inconnu",
            )}
          </option>
          <optgroup
            label={tr(
              "Vývojový model",
              "Development model",
              "Entwicklungsmodell",
              "Ontwikkelmodel",
              "Modèle de développement",
            )}
          >
            <option value="ca180">{unitModel("ca180")!.name}</option>
          </optgroup>
          <optgroup
            label={tr(
              "K ověření · RS-232",
              "To verify · RS-232",
              "Zu prüfen · RS-232",
              "Nog te testen · RS-232",
              "À vérifier · RS-232",
            )}
          >
            {models
              .filter((m) => m.id !== "ca180")
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </optgroup>
        </select>
      </label>
      <UnitImage model={model} />
      {model && model !== "ca180" && (
        <small>
          {tr(
            "Kompatibilitu této jednotky zatím ověřujeme. Výběr mění jen zobrazení.",
            "Compatibility is unverified. This choice only changes the display.",
            "Kompatibilität noch ungeprüft. Die Auswahl ändert nur die Anzeige.",
            "Compatibiliteit nog niet bevestigd. Deze keuze wijzigt alleen de weergave.",
            "Compatibilité à vérifier. Ce choix modifie uniquement l’affichage.",
          )}
        </small>
      )}
    </div>
  );
}
