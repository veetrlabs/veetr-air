import { ModelPicker, unitModel } from "./UnitImage";
import { useState } from "react";
import { Pencil, Plus, Tag, X } from "lucide-react";
import { useLang } from "./language";
import { cleanTags, encodeProfile, type Profile } from "./catalog";

export function TagEditor({
  initial,
  choices,
  storage,
  save,
}: {
  initial: Profile;
  choices: string[];
  storage: "local" | "demo" | "hub";
  save: (value: Profile) => Promise<void>;
}) {
  const { tr } = useLang();
  const [name, N] = useState(initial.name),
    [model, setModel] = useState(initial.model),
    [tags, T] = useState(initial.tags),
    [draft, D] = useState(""),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const add = () => {
    T(cleanTags([...tags, ...draft.split(",")]));
    D("");
  };
  return (
    <form
      className="tagEditor"
      onSubmit={async (e) => {
        e.preventDefault();
        const next = {
          name: name.trim(),
          model,
          tags: cleanTags([...tags, ...draft.split(",")]),
        };
        try {
          encodeProfile(next);
        } catch {
          E(
            tr(
              "Zkrať název nebo tagy.",
              "Shorten the name or tags.",
              "Namen oder Tags kürzen.",
              "Verkort de naam of tags.",
              "Raccourcissez le nom ou les tags.",
            ),
          );
          return;
        }
        B(true);
        E("");
        try {
          await save(next);
        } catch {
          E(
            tr(
              "Centrála nepotvrdila uložení.",
              "Save not confirmed by the controller.",
              "Speichern nicht bestätigt.",
              "Opslaan niet bevestigd.",
              "Enregistrement non confirmé.",
            ),
          );
        } finally {
          B(false);
        }
      }}
    >
      {model !== undefined && (
        <ModelPicker
          model={model}
          change={(id) => {
            if (name === (unitModel(model)?.name ?? "Zehnder ComfoAir"))
              N(unitModel(id)?.name ?? "Zehnder ComfoAir");
            setModel(id);
          }}
        />
      )}
      <label>
        {tr(
          "Název zařízení",
          "Device name",
          "Gerätename",
          "Apparaatnaam",
          "Nom de l’appareil",
        )}
        <input
          value={name}
          onChange={(e) => N(e.target.value)}
          required
          maxLength={72}
        />
      </label>
      <label>
        {tr("Tagy", "Tags", "Tags", "Tags", "Tags")}
        <span className="tagInput">
          <input
            value={draft}
            placeholder={tr(
              "Např. Chata, Ložnice",
              "e.g. Cottage, Bedroom",
              "z. B. Ferienhaus, Schlafzimmer",
              "Bijv. Huis, Slaapkamer",
              "Ex. Maison, Chambre",
            )}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                add();
              }
            }}
            onChange={(e) => D(e.target.value)}
          />
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={add}
            aria-label={tr(
              "Přidat tag",
              "Add tag",
              "Tag hinzufügen",
              "Tag toevoegen",
              "Ajouter un tag",
            )}
          >
            <Plus />
          </button>
        </span>
      </label>
      <div className="tagStrip">
        {cleanTags([...tags, ...choices]).map((tag) => (
          <button
            type="button"
            aria-pressed={tags.includes(tag)}
            key={tag}
            onClick={() =>
              T(
                tags.includes(tag)
                  ? tags.filter((v) => v !== tag)
                  : [...tags, tag],
              )
            }
          >
            {tag}
            {tags.includes(tag) ? <X size={14} /> : <Plus size={14} />}
          </button>
        ))}
      </div>
      <small>
        {storage === "hub"
          ? tr(
              "Změny se uloží do centrály.",
              "Changes are saved on the controller.",
              "Änderungen werden in der Zentrale gespeichert.",
              "Wijzigingen worden op de centrale opgeslagen.",
              "Modifications enregistrées sur le boîtier.",
            )
          : storage === "demo"
            ? tr(
                "Změny platí jen v této ukázce.",
                "Changes last for this demo only.",
                "Nur für diese Demo.",
                "Alleen voor deze demo.",
                "Pour cette démo uniquement.",
              )
            : tr(
                "Centrála neohlásila podporu ukládání tagů. Zkontrolujte připojení a verzi firmwaru.",
                "Tag storage unavailable. Check your connection and firmware.",
                "Tagspeicher nicht verfügbar. Verbindung und Firmware prüfen.",
                "Tagopslag niet beschikbaar. Controleer de verbinding en firmware.",
                "Enregistrement indisponible. Vérifiez la connexion et le micrologiciel.",
              )}
      </small>
      {error && <p role="alert">{error}</p>}
      <button
        disabled={storage === "local" || busy || !name.trim()}
        className="primary"
      >
        {tr("Uložit", "Save", "Speichern", "Opslaan", "Enregistrer")}
      </button>
    </form>
  );
}
export function DeviceTitle({
  profile,
  edit,
  select,
}: {
  profile: Profile;
  edit: () => void;
  select: (tag: string) => void;
}) {
  const { tr } = useLang();
  return (
    <div className="deviceTitle">
      <h3>{profile.name}</h3>
      <button
        className="editDevice"
        onClick={edit}
        aria-label={
          tr("Upravit", "Edit", "Bearbeiten", "Bewerken", "Modifier") +
          " " +
          profile.name
        }
      >
        <Pencil size={17} />
      </button>
      {profile.tags.length > 0 && (
        <div className="tagStrip">
          {profile.tags.map((tag) => (
            <button key={tag} onClick={() => select(tag)}>
              <Tag size={13} />
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function MiniTrend({
  history,
  id,
}: {
  history: import("./history").Point[];
  id: number;
}) {
  const tail = history.slice(-60);
  const values = tail.map((p) => p.rooms[id]?.co2);
  const valid = values.filter((v): v is number => v != null);
  if (valid.length < 3 || values.at(-1) == null) return null;
  const min = Math.min(...valid),
    max = Math.max(...valid);
  const y = (v: number) =>
    20 - (32 * (v - (min + max) / 2)) / Math.max(max - min, 60);
  const path = values
    .map((v, i) =>
      v == null
        ? ""
        : (values[i - 1] == null || tail[i].time - tail[i - 1].time > 90000
            ? "M"
            : "L") +
          (i * 114) / (tail.length - 1) +
          " " +
          y(v),
    )
    .join(" ");
  return (
    <svg className="miniTrend" viewBox="0 0 120 40" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="114" cy={y(valid.at(-1)!)} r="3.6" fill="currentColor" />
    </svg>
  );
}
