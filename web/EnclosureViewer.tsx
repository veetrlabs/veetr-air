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
import type { View, createScene } from "./airScene";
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
  const [large, expand] = useState(false);
  const labels: Record<View, string> = {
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
    rails: tr("Lišty", "Rails", "Schienen", "Rails", "Rails"),
    display: tr("Displej", "Display", "Display", "Scherm", "Écran"),
    lid: tr("Víko", "Lid", "Deckel", "Deksel", "Couvercle"),
  };
  const modes = ["closed", "open", "exploded"] as const;
  const parts = ["base", "board", "rails", "display", "lid"] as const;
  const hint = tr(
    "Tažením otáčejte",
    "Drag to rotate",
    "Zum Drehen ziehen",
    "Sleep om te draaien",
    "Faites glisser pour tourner",
  );
  const close = tr("Zavřít", "Close", "Schließen", "Sluiten", "Fermer");
  const full = tr("Zvětšit", "Expand", "Vergrößern", "Vergroten", "Agrandir");
  const change = (v: View) => {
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
            scene.select("closed", true);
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
      {ready && (
        <div className="viewerParts">
          {parts.map((v, i) => (
            <button key={v} aria-pressed={view === v} onClick={() => change(v)}>
              <span>0{i + 1}</span>
              {labels[v]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
