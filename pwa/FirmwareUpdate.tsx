import { useEffect, useRef, useState } from "react";
import { useLang } from "./language";
import type { Link } from "./link";
import type { State } from "./protocol";
import { fetchImage, manifest, type Release } from "./release";

export function FirmwareUpdate({
  info,
  update,
  lan,
  onRestart,
}: {
  info: NonNullable<State["info"]>;
  update?: Link["update"];
  lan: boolean;
  onRestart: (version: number) => void;
}) {
  const { tr } = useLang();
  const [record, setRecord] = useState<Release | null>(),
    [failure, setFailure] = useState(false),
    [counter, reload] = useState(0),
    [progress, setProgress] = useState<number>(),
    [rejected, reject] = useState(false);
  const abort = useRef<AbortController>();
  const profile = info.profile!;
  useEffect(() => {
    const c = new AbortController();
    setFailure(false);
    setRecord(undefined);
    fetch("/firmware/latest.json", {
      cache: "no-store",
      signal: AbortSignal.any([c.signal, AbortSignal.timeout(10000)]),
      redirect: "error",
    })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((json) => {
        if (!c.signal.aborted) setRecord(manifest(json, profile));
      })
      .catch(() => {
        if (!c.signal.aborted) setFailure(true);
      });
    return () => c.abort();
  }, [profile, counter]);
  useEffect(() => () => abort.current?.abort(), []);
  async function install(r: Release) {
    if (
      !update ||
      info.flags ||
      progress !== undefined ||
      !window.confirm(
        tr(
          "Nainstalovat firmware a restartovat centrálu? Neodpojujte kabel.",
          "Install and restart? Leave USB connected.",
          "Installieren und neu starten? USB angeschlossen lassen.",
          "Installeren en herstarten? Laat USB aangesloten.",
          "Installer et redémarrer ? Laissez le câble branché.",
        ),
      )
    )
      return;
    const c = new AbortController();
    abort.current = c;
    reject(false);
    setProgress(0);
    try {
      const bytes = await fetchImage(
        r,
        AbortSignal.any([c.signal, AbortSignal.timeout(60000)]),
      );
      if (c.signal.aborted) return;
      await update(r, bytes, setProgress);
      onRestart(r.version);
    } catch {
      reject(true);
      setProgress(undefined);
    }
  }
  const retry = (
    <button onClick={() => reload((v) => v + 1)}>
      {tr(
        "Zkontrolovat znovu",
        "Check again",
        "Erneut prüfen",
        "Opnieuw controleren",
        "Vérifier à nouveau",
      )}
    </button>
  );
  return (
    <div role="status" className="releaseStatus">
      {progress !== undefined ? (
        <>
          <progress max="100" value={progress} /> {progress}% ·{" "}
          {tr(
            "Neodpojujte USB",
            "Keep USB connected",
            "USB angeschlossen lassen",
            "Laat USB aangesloten",
            "Laissez le câble branché",
          )}
        </>
      ) : failure ? (
        <>
          {tr(
            "Verzi se nepodařilo ověřit.",
            "Version check failed.",
            "Versionsprüfung fehlgeschlagen.",
            "Versiecontrole mislukt.",
            "Vérification impossible.",
          )}{" "}
          {retry}
        </>
      ) : record === undefined ? (
        tr(
          "Kontroluji verzi…",
          "Checking version…",
          "Suche Updates…",
          "Versie controleren…",
          "Vérification…",
        )
      ) : !record || record.version <= info.version ? (
        <>
          {tr(
            "Novější verze není dostupná.",
            "No newer version available.",
            "Keine neuere Version verfügbar.",
            "Geen nieuwere versie beschikbaar.",
            "Aucune version plus récente.",
          )}{" "}
          {retry}
        </>
      ) : (
        <>
          <a
            href={`https://github.com/veetrlabs/veetr-air/releases/tag/fw-v${record.version}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {tr(
              "Nový firmware",
              "New firmware",
              "Neue Firmware",
              "Nieuwe firmware",
              "Nouveau firmware",
            )}{" "}
            v{record.version} ↗
          </a>
          {update ? (
            <button
              className="primary"
              disabled={!!info.flags}
              onClick={() => install(record)}
            >
              {tr(
                "Aktualizovat přes USB",
                "Update via USB",
                "Über USB aktualisieren",
                "Bijwerken via USB",
                "Mettre à jour par USB",
              )}
            </button>
          ) : (
            <span>
              {tr(
                "Připojte aplikaci přes USB nebo použijte Ethernet.",
                "Connect the app via USB or use Ethernet.",
                "App über USB verbinden oder Ethernet nutzen.",
                "Verbind via USB of gebruik ethernet.",
                "Connectez l’application par USB ou utilisez Ethernet.",
              )}
            </span>
          )}
          {lan && info.ip && !info.flags && (
            <details>
              <summary>
                {tr(
                  "Aktualizace přes Ethernet",
                  "Ethernet update",
                  "Ethernet-Update",
                  "Update via ethernet",
                  "Mise à jour Ethernet",
                )}
              </summary>
              <p>
                {tr(
                  "Na tomto počítači spusťte místní nástroj se souborem API klíče z USB.",
                  "Start the local tool with your USB-provisioned API key file.",
                  "Lokales Tool mit der API-Schlüsseldatei von USB starten.",
                  "Start het lokale programma met het API-sleutelbestand van USB.",
                  "Lancez l’outil local avec le fichier de clé API obtenu par USB.",
                )}
              </p>
              <code>
                python3 ota.py --web {info.ip} --release {profile} --config
                veetr-air.json
              </code>
              <p>
                <a
                  href={`http://127.0.0.1:8765/check/${info.ip}/${info.version}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {tr(
                    "Potvrdit v aktualizátoru",
                    "Confirm in updater",
                    "Im Updater bestätigen",
                    "Bevestigen in updater",
                    "Confirmer dans l’outil",
                  )}{" "}
                  ↗
                </a>
              </p>
            </details>
          )}
          {rejected && (
            <span role="alert">
              {tr(
                "Instalace nebyla potvrzena. Zkontrolujte připojení a verzi.",
                "Installation not confirmed. Check connection and version.",
                "Installation nicht bestätigt. Verbindung und Version prüfen.",
                "Installatie niet bevestigd. Controleer verbinding en versie.",
                "Installation non confirmée. Vérifiez la connexion et la version.",
              )}
            </span>
          )}
        </>
      )}
    </div>
  );
}
