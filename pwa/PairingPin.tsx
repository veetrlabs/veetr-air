import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useLang } from "./language";

import { BleSetupError, type BlePhase } from "./link";

export function PairingPin({
  known,
  phase,
  switchToBle,
  send,
  reply,
}: {
  known: boolean;
  phase?: BlePhase;
  switchToBle: (
    reconnect: boolean,
    controller: AbortController,
    beforeRead?: () => Promise<boolean>,
  ) => Promise<void>;
  send: (command: string) => Promise<void>;
  reply: MutableRefObject<((pin: string) => void) | null>;
}) {
  const { tr } = useLang();
  const [ready, setReady] = useState(false);
  const paired = useRef(false);
  const prompting = useRef(false);
  const [detail, setDetail] = useState("");
  const pending = useRef<AbortController>();
  const [connecting, setConnecting] = useState(false);
  function cancelConnection() {
    pending.current?.abort();
    pending.current = undefined;
    setConnecting(false);
  }
  useEffect(
    () => () => {
      pending.current?.abort();
    },
    [],
  );
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(false);
  const [pin, setPin] = useState("");
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let timer: number;
    let previous = "";
    function stop() {
      if (stopped) return;
      stopped = true;
      prompting.current = false;
      void send("ble-cancel").catch(() => {});
      reply.current = null;
      clearTimeout(timer);
      clearTimeout(deadline);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", hide);
    }
    function hide() {
      if (stopped) return;
      stop();
      setReady(false);
      setActive(false);
      setPin("");
    }
    function unavailable() {
      if (stopped) return;
      setMissing(!previous && !pending.current);
      hide();
    }
    // Firmware is silent outside the passkey prompt. Recheck only while
    // showing this PIN and never reveal a subsequent session automatically.
    function request() {
      timer = window.setTimeout(unavailable, 1500);
      reply.current = (code) => {
        reply.current = null;
        clearTimeout(timer);
        if (code === "paired") {
          paired.current = true;
          return hide();
        }
        if (previous && code !== previous) return hide();
        if (code === "waiting") {
          setReady(true);
          timer = window.setTimeout(request, 750);
          return;
        }
        prompting.current = true;
        previous = code;
        setPin(code);
        timer = window.setTimeout(request, 750);
      };
      void send("ble-pin").catch(unavailable);
    }
    const deadline = window.setTimeout(() => {
      cancelConnection();
      hide();
    }, 120000);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", hide);
    void send("ble-pair")
      .then(() => {
        if (!stopped) request();
      })
      .catch(() => {
        if (!stopped) unavailable();
      });
    return stop;
  }, [active, reply, send]);

  return (
    <div className="pairingPin" data-pending={active || connecting}>
      {pin ? (
        <div role="status">
          <p>
            {tr(
              "Zadejte tento PIN v okně Bluetooth.",
              "Enter this PIN in the Bluetooth prompt.",
              "Geben Sie diese PIN im Bluetooth-Fenster ein.",
              "Voer deze pincode in het Bluetooth-venster in.",
              "Saisissez ce code PIN dans la fenêtre Bluetooth.",
            )}
          </p>
          <code>{pin}</code>
        </div>
      ) : connecting ? (
        <div role="status">
          <p>
            <strong>
              {phase === "choose"
                ? tr(
                    "V okně Bluetooth vyberte VeetrAir.",
                    "Select VeetrAir in the Bluetooth window.",
                    "Wählen Sie VeetrAir im Bluetooth-Fenster.",
                    "Kies VeetrAir in het Bluetooth-venster.",
                    "Sélectionnez VeetrAir dans la fenêtre Bluetooth.",
                  )
                : phase === "reconnect"
                  ? tr(
                      "Spárováno. Obnovuji spojení přes Bluetooth…",
                      "Paired. Reconnecting via Bluetooth…",
                      "Gekoppelt. Bluetooth-Verbindung wird wiederhergestellt…",
                      "Gekoppeld. Opnieuw verbinden via Bluetooth…",
                      "Association réussie. Reconnexion Bluetooth en cours…",
                    )
                  : phase === "verify"
                    ? tr(
                        "Ověřuji spojení přes Bluetooth…",
                        "Verifying Bluetooth connection…",
                        "Bluetooth-Verbindung wird geprüft…",
                        "Bluetooth-verbinding controleren…",
                        "Vérification de la connexion Bluetooth…",
                      )
                    : phase === "read"
                      ? tr(
                          "Čekám na první data přes Bluetooth…",
                          "Waiting for the first Bluetooth data…",
                          "Warten auf erste Bluetooth-Daten…",
                          "Wachten op de eerste Bluetooth-gegevens…",
                          "En attente des premières données Bluetooth…",
                        )
                      : tr(
                          "Připojuji přes Bluetooth…",
                          "Connecting via Bluetooth…",
                          "Bluetooth-Verbindung wird hergestellt…",
                          "Verbinden via Bluetooth…",
                          "Connexion Bluetooth…",
                        )}
            </strong>
          </p>
          <p>
            {tr(
              "Nechte kabel připojený. Jakmile dorazí data, aplikace se přepne z USB na Bluetooth.",
              "Keep the cable connected. The app switches from USB to Bluetooth when data arrives.",
              "Lassen Sie das Kabel angeschlossen. Sobald Daten eintreffen, wechselt die App von USB zu Bluetooth.",
              "Laat de kabel aangesloten. Zodra er gegevens zijn, schakelt de app van USB naar Bluetooth.",
              "Laissez le câble branché. Dès réception des données, l’application passe de l’USB au Bluetooth.",
            )}
          </p>
        </div>
      ) : (
        active && (
          <p role="status">
            {ready
              ? tr(
                  "Na druhém zařízení vyberte do 2 minut VeetrAir. PIN se zobrazí zde.",
                  "Select VeetrAir on the other device within 2 minutes. The PIN will appear here.",
                  "Wählen Sie innerhalb von 2 Minuten VeetrAir auf dem anderen Gerät. Die PIN erscheint hier.",
                  "Kies binnen 2 minuten VeetrAir op het andere apparaat. De pincode verschijnt hier.",
                  "Sélectionnez VeetrAir sur l’autre appareil dans les 2 minutes. Le code PIN s’affichera ici.",
                )
              : tr(
                  "Spouštím párování…",
                  "Starting pairing…",
                  "Kopplung wird gestartet…",
                  "Koppeling starten…",
                  "Démarrage de l’association…",
                )}
          </p>
        )
      )}
      <div className="pairActions">
        {!connecting && !active && navigator.bluetooth && (
          <button
            type="button"
            className="primary"
            onClick={async () => {
              setFailed(false);
              paired.current = false;
              const reconnect = known && !failed;
              // Start USB polling alongside the chooser. Web Bluetooth needs
              // the original click to open the system device picker.
              if (!reconnect) setActive(true);
              const controller = new AbortController();
              pending.current = controller;
              setConnecting(true);
              try {
                setMissing(false);
                // The firmware starts pairing on connect. Avoid a concurrent
                // encrypted GATT read while macOS is still showing its PIN dialog.
                async function waitForPin() {
                  const start = performance.now();
                  while (
                    !paired.current &&
                    (prompting.current || performance.now() - start < 2300)
                  ) {
                    controller.signal.throwIfAborted();
                    await new Promise((resolve) =>
                      window.setTimeout(resolve, 100),
                    );
                  }
                  return paired.current;
                }
                await switchToBle(
                  reconnect,
                  controller,
                  reconnect ? undefined : waitForPin,
                );
              } catch (error) {
                if (controller.signal.aborted) return;
                setActive(false);
                setPin("");
                setReady(false);
                setMissing(false);
                if (
                  error instanceof BleSetupError ||
                  (error as Error).name !== "NotFoundError"
                ) {
                  setDetail(
                    error instanceof BleSetupError ? error.diagnostic : "",
                  );
                  setFailed(true);
                }
              } finally {
                if (pending.current === controller) {
                  pending.current = undefined;
                  setConnecting(false);
                }
              }
            }}
          >
            {tr(
              "Přepnout na Bluetooth",
              "Switch to Bluetooth",
              "Zu Bluetooth wechseln",
              "Overschakelen naar Bluetooth",
              "Passer au Bluetooth",
            )}
          </button>
        )}
        {(active || connecting || !navigator.bluetooth) && (
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setReady(false);
              setMissing(false);
              setPin("");
              cancelConnection();
              setActive(!active && !connecting);
            }}
          >
            {pin && !connecting
              ? tr(
                  "Skrýt PIN",
                  "Hide PIN",
                  "PIN ausblenden",
                  "Pincode verbergen",
                  "Masquer le code PIN",
                )
              : active || connecting
                ? tr("Zrušit", "Cancel", "Abbrechen", "Annuleren", "Annuler")
                : tr(
                    "Spustit párování",
                    "Start pairing",
                    "Kopplung starten",
                    "Koppelen starten",
                    "Lancer l’association",
                  )}
          </button>
        )}
      </div>
      {failed && (
        <p role="alert">
          {tr(
            "Bluetooth se nepodařilo připojit. USB zůstává připojené.",
            "Bluetooth connection failed. USB is still connected.",
            "Bluetooth-Verbindung fehlgeschlagen. USB bleibt verbunden.",
            "Bluetooth-verbinding mislukt. USB blijft verbonden.",
            "Échec de la connexion Bluetooth. La connexion USB reste active.",
          )}{" "}
          {detail && <small>({detail})</small>}
        </p>
      )}
      {missing && (
        <p role="status">
          {tr(
            "Centrála nepotvrdila párování. Zkontrolujte, jestli už není připojená k jinému zařízení přes Bluetooth.",
            "Pairing was not confirmed. Check whether another Bluetooth device is already connected.",
            "Kopplung nicht bestätigt. Prüfen Sie, ob bereits ein anderes Gerät per Bluetooth verbunden ist.",
            "Koppeling niet bevestigd. Controleer of al een ander apparaat via Bluetooth is verbonden.",
            "Association non confirmée. Vérifiez si un autre appareil est déjà connecté en Bluetooth.",
          )}
        </p>
      )}
    </div>
  );
}
