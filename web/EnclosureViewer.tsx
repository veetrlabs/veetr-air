import { useEffect, useRef, useState } from "react";
import {
  Box,
  BoxSelect,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Move3d,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { useLang } from "../pwa/language";
import type { Part, View, createScene } from "./airScene";
import "./viewer.css";

export function EnclosureViewer() {
  const { tr } = useLang();
  const canvas = useRef<HTMLCanvasElement>(null),
    root = useRef<HTMLDivElement>(null);
  const api = useRef<Awaited<ReturnType<typeof createScene>>>();
  const [state, setState] = useState<"loading" | "ready" | "fallback">(
    "loading",
  );
  const [view, setView] = useState<View>("closed");
  const [seated, setSeated] = useState(false);
  const [large, expand] = useState(false);
  const labels: Record<View | Part, string> = {
    closed: tr("Složit", "Assemble", "Zusammenbauen", "Monteren", "Assembler"),
    open: tr("Otevřít", "Open", "Öffnen", "Openen", "Ouvrir"),
    exploded: tr("Rozložit", "Explode", "Zerlegen", "Uit elkaar", "Éclater"),
    base: tr("Základna", "Base", "Basis", "Basis", "Socle"),
    board: tr(
      "Řídicí deska",
      "Circuit board",
      "Platine",
      "Printplaat",
      "Carte électronique",
    ),
    magnets: tr("Magnety", "Magnets", "Magnete", "Magneten", "Aimants"),
    rails: tr("Lišty", "Rails", "Schienen", "Rails", "Rails"),
    display: tr("Displej", "Display", "Display", "Scherm", "Écran"),
    antenna: tr("Anténa", "Antenna", "Antenne", "Antenne", "Antenne"),
    lid: tr("Víko", "Lid", "Deckel", "Deksel", "Couvercle"),
  };
  const modes = ["closed", "open", "exploded"] as const;
  const parts = [
    "base",
    "magnets",
    "board",
    "rails",
    "display",
    "lid",
    "antenna",
  ] as const;
  const [hidden, setHidden] = useState(new Set<Part>());
  const update = (next: Set<Part>) => {
    setHidden(next);
    api.current?.setHidden(next);
  };
  const hint = tr(
    "Tažením otáčejte",
    "Drag to rotate",
    "Zum Drehen ziehen",
    "Sleep om te draaien",
    "Faites glisser pour tourner",
  );
  const close = tr("Zavřít", "Close", "Schließen", "Sluiten", "Fermer");
  const full = tr("Zvětšit", "Expand", "Vergrößern", "Vergroten", "Agrandir");
  const detail = view === "rails" || view === "magnets" || view === "antenna";
  const change = (v: View) => {
    if (view !== v) setSeated(false);
    if (v === "rails") update(new Set<Part>(["lid", "display", "magnets"]));
    if (v === "magnets")
      update(new Set<Part>(["lid", "display", "board", "rails"]));
    if (v === "antenna")
      update(new Set<Part>(["lid", "display", "board", "rails", "magnets"]));
    if (
      view === "antenna" &&
      v !== "antenna" &&
      v !== "magnets" &&
      v !== "rails"
    )
      update(new Set<Part>());
    setView(v);
    api.current?.select(v);
  };
  useEffect(() => {
    const el = canvas.current!,
      controller = new AbortController(),
      { signal } = controller;
    const fallback = () => {
      if (!signal.aborted) {
        setState("fallback");
        controller.abort();
      }
    };
    el.addEventListener("webglcontextlost", fallback, { signal });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || signal.aborted) return;
        observer.disconnect();
        import("./airScene")
          .then(({ createScene }) => createScene(el, signal))
          .then((scene) => {
            if (signal.aborted || !scene) return;
            api.current = scene;
            const initial = new URLSearchParams(location.search).get("view");
            if (
              initial === "open" ||
              initial === "rails" ||
              initial === "magnets" ||
              initial === "antenna"
            )
              change(initial);
            else scene.select("closed", true);
            setState("ready");
          })
          .catch((err) => {
            console.error(err);
            fallback();
          });
      },
      { rootMargin: "350px" },
    );
    observer.observe(root.current!);
    if (location.hash === "#model")
      root.current?.closest("#model")?.scrollIntoView();
    return () => {
      observer.disconnect();
      controller.abort();
      api.current = undefined;
    };
  }, []);
  useEffect(() => {
    if (!large) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", exit);
    return () => {
      window.removeEventListener("keydown", exit);
      document.body.style.overflow = prev;
    };
  }, [large]);
  const ready = state === "ready";
  return (
    <div
      className={"airViewer" + (large ? " expanded" : "")}
      ref={root}
      data-state={state}
      data-view={view}
    >
      {state !== "fallback" && (
        <div className="viewerModes">
          {modes.map((v, i) => {
            const Icon = [Box, BoxSelect, Layers][i];
            return (
              <button
                key={v}
                disabled={!ready}
                aria-pressed={view === v}
                onClick={() => change(v)}
              >
                <Icon size={17} />
                {labels[v]}
              </button>
            );
          })}
        </div>
      )}
      <div className="viewerStage">
        {ready && hidden.size === parts.length && (
          <button
            className="viewerEmpty"
            onClick={() => {
              update(new Set());
              if (detail) change("closed");
            }}
          >
            {tr(
              "Zobrazit vše",
              "Show all",
              "Alle anzeigen",
              "Alles tonen",
              "Tout afficher",
            )}
          </button>
        )}
        <canvas
          ref={canvas}
          hidden={!ready}
          tabIndex={0}
          aria-label={"Veetr Air · " + labels[view] + " · " + hint}
        />
        {!ready && (
          <img src="/build/air-closed.webp" loading="lazy" alt="Veetr Air" />
        )}
        {ready && (
          <div className="viewerTools">
            <button
              aria-label={tr(
                "Přiblížit",
                "Zoom in",
                "Vergrößern",
                "Inzoomen",
                "Zoom avant",
              )}
              onClick={() => api.current?.magnify(1.2)}
            >
              <Plus />
            </button>
            <button
              aria-label={tr(
                "Oddálit",
                "Zoom out",
                "Verkleinern",
                "Uitzoomen",
                "Zoom arrière",
              )}
              onClick={() => api.current?.magnify(1 / 1.2)}
            >
              <Minus />
            </button>
            <button
              aria-label={tr(
                "Obnovit pohled",
                "Reset view",
                "Ansicht zurücksetzen",
                "Herstellen",
                "Réinitialiser",
              )}
              onClick={() => api.current?.select(view, true)}
            >
              <RotateCcw />
            </button>
          </div>
        )}
        <button
          className="viewerExpand"
          aria-label={large ? close : full}
          onClick={() => expand(!large)}
        >
          {large ? <Minimize2 /> : <Maximize2 />}
        </button>
        {ready && (
          <span className="viewerHint">
            <Move3d size={18} />
            {hint}
          </span>
        )}
      </div>
      {ready && detail && (
        <div className="viewerAssembly">
          <span>
            {view === "antenna"
              ? tr(
                  "Průchodku SMA zasuňte ze strany desky do otvoru Ø 6,6 mm. Z druhé strany ji zajistěte maticí a na vyčnívající závit našroubujte anténu.",
                  "Insert the SMA connector through the 6.6 mm hole from the board side. Secure it with the nut on the other side and screw the antenna onto the exposed thread.",
                  "Die SMA-Buchse von der Platinenseite durch die 6,6-mm-Bohrung stecken. Auf der Gegenseite mit der Mutter sichern und die Antenne auf das freie Gewinde schrauben.",
                  "Steek de SMA-connector vanaf de printplaatzijde door het gat van 6,6 mm. Zet hem aan de andere kant vast met de moer en schroef de antenne op het uitstekende schroefdraad.",
                  "Insérez le connecteur SMA dans le trou de 6,6 mm côté carte. Serrez l’écrou de l’autre côté et vissez l’antenne sur le filetage qui dépasse.",
                )
              : view === "rails"
                ? tr(
                    "Patky lišt položte na desku. Čtyři zlatě vyznačené vruty procházejí patkami i deskou do sloupků základny. Displej zacvakněte nakonec.",
                    "Place the rail feet on the board. The four screws shown in gold pass through both into the base posts. Clip in the display last.",
                    "Schienenfüße auf die Platine setzen. Die vier gold markierten Schrauben verbinden beide mit den Sockeln. Display zuletzt einclipsen.",
                    "Leg de railvoeten op de printplaat. De vier goudkleurige schroeven gaan door beide delen in de steunen. Klik het scherm als laatste vast.",
                    "Posez les pieds des rails sur la carte. Les quatre vis en doré traversent les pieds et la carte pour se fixer dans les plots. Clipsez ensuite l’écran.",
                  )
                : tr(
                    "Magnety vložte zevnitř. Do drážky nad každým zacvakněte modře označený pojistný kroužek.",
                    "Insert magnets from inside. Snap the blue retaining rings into the grooves above them.",
                    "Magnete von innen einsetzen und blaue Sicherungsringe in die Nuten einrasten.",
                    "Plaats de magneten van binnenuit en klik de blauwe borgringen in de groeven.",
                    "Insérez les aimants par l’intérieur puis clipsez les anneaux bleus dans les rainures.",
                  )}
          </span>
          <button
            onClick={() => {
              api.current?.setSeated(!seated);
              setSeated(!seated);
            }}
          >
            {seated && view === "antenna"
              ? labels.exploded
              : seated
                ? tr("Nadzvednout", "Lift", "Anheben", "Optillen", "Soulever")
                : tr("Usadit", "Fit", "Einsetzen", "Plaatsen", "Emboîter")}
          </button>
        </div>
      )}
      {ready && (
        <>
          <div
            className="viewerParts"
            role="group"
            aria-label={tr(
              "Viditelné díly",
              "Visible parts",
              "Sichtbare Teile",
              "Zichtbare onderdelen",
              "Pièces visibles",
            )}
          >
            {parts.map((v) => (
              <label key={v}>
                <input
                  type="checkbox"
                  checked={!hidden.has(v)}
                  onChange={(e) => {
                    const next = new Set(hidden);
                    if (e.target.checked) next.delete(v);
                    else next.add(v);
                    update(next);
                  }}
                />
                {labels[v]}
              </label>
            ))}
          </div>
          <div className="viewerPresets">
            <button
              disabled={!hidden.size && !detail}
              onClick={() => {
                update(new Set());
                if (detail) change("closed");
              }}
            >
              {tr(
                "Zobrazit vše",
                "Show all",
                "Alle anzeigen",
                "Alles tonen",
                "Tout afficher",
              )}
            </button>
            <button onClick={() => change("rails")}>
              {tr(
                "Uchycení lišt",
                "Rail mounting",
                "Schienenmontage",
                "Railmontage",
                "Fixation des rails",
              )}
            </button>
            <button onClick={() => change("magnets")}>
              {tr(
                "Uchycení magnetů",
                "Magnet mounting",
                "Magnetmontage",
                "Magneetmontage",
                "Fixation des aimants",
              )}
            </button>
            <button onClick={() => change("antenna")}>
              {tr(
                "Uchycení antény",
                "Antenna mounting",
                "Antennenmontage",
                "Antennemontage",
                "Fixation de l’antenne",
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
