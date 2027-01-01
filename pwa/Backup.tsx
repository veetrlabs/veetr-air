import { useState } from "react";
import { useLang } from "./language";
import {
  exportSettings,
  parseSettings,
  sameType,
  buttonBase,
  unit,
  hub,
  type Catalog,
  type Profile,
} from "./catalog";
import { unitModel } from "./UnitImage";

export function Backup({
  ids,
  profile,
  restore,
}: {
  ids: number[];
  profile: (id: number) => Profile;
  restore: (items: Catalog) => Promise<void>;
}) {
  const { tr } = useLang();
  const [preview, set] = useState<Catalog>(),
    [map, choose] = useState<Record<number, string>>({}),
    [status, mark] = useState("");
  const busy = status === "busy";
  function backup() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([exportSettings(ids, profile)], { type: "application/json" }),
    );
    a.download = "veetr-air-settings.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  async function load(file: File) {
    set(undefined);
    mark("busy");
    try {
      if (file.size > 131072) throw Error();
      const items = parseSettings(await file.text());
      if (items[unit]?.model && !unitModel(items[unit].model)) throw Error();
      choose(
        Object.fromEntries(
          Object.keys(items)
            .map(Number)
            .map((id) => [id, ids.includes(id) ? String(id) : ""]),
        ),
      );
      set(items);
      mark("");
    } catch {
      mark("invalid");
    }
  }
  const selected = Object.values(map).filter(Boolean);
  const duplicate = new Set(selected).size !== selected.length;
  const kind = (id: number) =>
    id === hub
      ? "Veetr Air"
      : id === unit
        ? tr(
            "Rekuperace",
            "Ventilation",
            "Lüftung",
            "Ventilatie",
            "Ventilation",
          )
        : (id >= buttonBase
            ? tr("Tlačítko", "Button", "Taster", "Knop", "Bouton")
            : tr("Čidlo", "Sensor", "Sensor", "Sensor", "Capteur")) +
          " " +
          ((id % buttonBase) + 1);
  return (
    <details className="settingsBackup">
      <summary>
        {tr(
          "Záloha a obnova nastavení",
          "Back up and restore settings",
          "Einstellungen sichern und wiederherstellen",
          "Instellingen opslaan en herstellen",
          "Sauvegarder et restaurer",
        )}
      </summary>
      <p>
        {tr(
          "Soubor obsahuje názvy, tagy a model rekuperace. Čidla a tlačítka nejdřív spárujte. Klíče a připojení se nepřenášejí.",
          "Includes names, tags and ventilation model. Pair devices first. Keys and connections are excluded.",
          "Enthält Namen, Tags und Lüftungsmodell. Geräte zuerst koppeln. Ohne Schlüssel und Verbindungen.",
          "Bevat namen, tags en ventilatiemodel. Koppel apparaten eerst. Zonder sleutels of verbindingen.",
          "Noms, étiquettes et modèle de ventilation. Appairez les appareils au préalable. Sans clés ni connexions.",
        )}
      </p>
      <button disabled={busy} onClick={backup}>
        {tr(
          "Stáhnout zálohu",
          "Download backup",
          "Sicherung herunterladen",
          "Back-up downloaden",
          "Télécharger la sauvegarde",
        )}
      </button>
      <label>
        {tr(
          "Obnovit ze souboru",
          "Restore from file",
          "Aus Datei wiederherstellen",
          "Herstellen uit bestand",
          "Restaurer depuis un fichier",
        )}
        <input
          type="file"
          accept=".json,application/json"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void load(f);
          }}
        />
      </label>
      {preview && (
        <>
          <p>
            {tr(
              "Zkontrolujte přiřazení. Vybraným zařízením přepíšete nastavení.",
              "Check assignments. Selected device settings will be overwritten.",
              "Zuordnung prüfen. Ausgewählte Einstellungen werden überschrieben.",
              "Controleer de toewijzing. Gekozen instellingen worden overschreven.",
              "Vérifiez les affectations. Les réglages sélectionnés seront remplacés.",
            )}
          </p>
          {Object.keys(preview)
            .map(Number)
            .map((id) => (
              <label key={id}>
                {kind(id)} · {preview[id].name}{" "}
                {preview[id].tags.map((x) => "#" + x).join(" ")}{" "}
                {unitModel(preview[id].model)?.name}
                <select
                  disabled={busy}
                  value={map[id]}
                  onChange={(e) => choose({ ...map, [id]: e.target.value })}
                >
                  <option value="">
                    {tr(
                      "Přeskočit",
                      "Skip",
                      "Überspringen",
                      "Overslaan",
                      "Ignorer",
                    )}
                  </option>
                  {ids
                    .filter((i) => sameType(id, i))
                    .map((i) => (
                      <option key={i} value={i}>
                        {kind(i)} · {profile(i).name}
                      </option>
                    ))}
                </select>
              </label>
            ))}
          {duplicate && (
            <p role="alert">
              {tr(
                "Každé zařízení vyberte jen jednou.",
                "Select each device once.",
                "Jedes Gerät nur einmal wählen.",
                "Kies elk apparaat één keer.",
                "Sélectionnez chaque appareil une fois.",
              )}
            </p>
          )}
          <button
            className="primary"
            disabled={busy || duplicate || !selected.length}
            onClick={async () => {
              mark("busy");
              try {
                await restore(
                  Object.fromEntries(
                    Object.entries(map)
                      .filter(([, to]) => to !== "")
                      .map(([from, to]) => [to, preview[+from]]),
                  ),
                );
                set(undefined);
                mark("done");
              } catch {
                mark("failed");
              }
            }}
          >
            {tr(
              "Obnovit vybrané",
              "Restore selected",
              "Auswahl wiederherstellen",
              "Selectie herstellen",
              "Restaurer la sélection",
            )}{" "}
            ({selected.length})
          </button>{" "}
          <button
            disabled={busy}
            onClick={() => {
              set(undefined);
              mark("");
            }}
          >
            {tr("Zrušit", "Cancel", "Abbrechen", "Annuleren", "Annuler")}
          </button>
        </>
      )}
      {status && (
        <p role="status">
          {status === "invalid"
            ? tr(
                "Neplatná záloha.",
                "Invalid backup.",
                "Ungültige Sicherung.",
                "Ongeldige back-up.",
                "Sauvegarde non valide.",
              )
            : status === "failed"
              ? tr(
                  "Obnova není potvrzená. Některé změny už mohou být uložené.",
                  "Restore unconfirmed. Some changes may have been saved.",
                  "Nicht bestätigt. Änderungen eventuell teilweise gespeichert.",
                  "Niet bevestigd. Sommige wijzigingen zijn mogelijk opgeslagen.",
                  "Restauration non confirmée. Certains réglages peuvent avoir changé.",
                )
              : busy
                ? tr("Pracuji…", "Working…", "Läuft…", "Bezig…", "En cours…")
                : tr(
                    "Nastavení obnoveno.",
                    "Settings restored.",
                    "Einstellungen wiederhergestellt.",
                    "Instellingen hersteld.",
                    "Paramètres restaurés.",
                  )}
        </p>
      )}
    </details>
  );
}
