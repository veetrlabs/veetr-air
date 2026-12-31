import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { useLang } from "./language";

export function ApiKeys({
  send,
  reply,
  armed,
}: {
  send: (command: string) => Promise<void>;
  reply: MutableRefObject<((line: string) => void) | null>;
  armed: boolean;
}) {
  const { tr } = useLang();
  const [state, setState] = useState<{
    mask: number;
    fingerprint: string;
    writers?: number;
  }>();
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [created, setCreated] = useState<{ slot: number; token: string }>();
  const [control, setControl] = useState(false);
  const pending = useRef("");
  const timer = useRef<number>();
  function finish(error = false) {
    clearTimeout(timer.current);
    pending.current = "";
    setBusy(false);
    setFailed(error);
  }
  function request(command: string) {
    if (pending.current) return;
    setCreated(undefined);
    setBusy(true);
    setFailed(false);
    pending.current = command;
    timer.current = window.setTimeout(() => finish(true), 6000);
    void send(command).catch(() => {
      if (pending.current === command) finish(true);
    });
  }
  useEffect(() => {
    reply.current = (line) => {
      const command = pending.current;
      if (!command) return;
      const list =
        /^api state ([0-9]|1[0-5]) ([a-f0-9]{64})(?: ([0-9]|1[0-5]))?$/.exec(
          line,
        );
      const create = /^api created ([1-4]) ([a-f0-9]{64})$/.exec(line);
      if (list && command === "api list") {
        setState({
          mask: Number(list[1]),
          fingerprint: list[2],
          writers: list[3] === undefined ? undefined : Number(list[3]),
        });
      } else if (
        create &&
        (command === "api create " + create[1] ||
          command === "api control " + create[1])
      ) {
        const slot = Number(create[1]);
        setControl(false);
        setCreated({ slot, token: create[2] });
        setState(
          (s) =>
            s && {
              ...s,
              mask: s.mask | (1 << (slot - 1)),
              writers: command.startsWith("api control ")
                ? (s.writers ?? 0) | (1 << (slot - 1))
                : s.writers,
            },
        );
      } else if (
        command.startsWith("api revoke ") &&
        line === command.replace("revoke", "revoked")
      ) {
        setState(
          (s) =>
            s && {
              ...s,
              mask: s.mask & ~(1 << (Number(line.slice(-1)) - 1)),
              writers:
                s.writers === undefined
                  ? undefined
                  : s.writers & ~(1 << (Number(line.slice(-1)) - 1)),
            },
        );
      } else {
        finish(true);
        return;
      }
      finish();
    };
    request("api list");
    return () => {
      reply.current = null;
      pending.current = "";
      clearTimeout(timer.current);
    };
  }, [send, reply]);
  useEffect(() => {
    if (!created) return;
    const hide = () => setCreated(undefined);
    const id = setTimeout(hide, 60000);
    window.addEventListener("pagehide", hide);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pagehide", hide);
    };
  }, [created]);
  function download() {
    if (!created || !state) return;
    const file = new Blob(
      [
        JSON.stringify({
          slot: created.slot,
          fingerprint: state.fingerprint,
          token: created.token,
        }),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.download = "veetr-air.json";
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <section className="apiKeys">
      <h2>
        {tr(
          "Klíče místního API",
          "Local API keys",
          "Lokale API-Schlüssel",
          "Lokale API-sleutels",
          "Clés API locales",
        )}
      </h2>
      <p>
        {tr(
          "Pro každou integraci použijte vlastní klíč. Před každou změnou podržte na sekundu tlačítko PAIR a pusťte ho.",
          "Use one key per integration. Before each change, hold PAIR for one second and release.",
          "Verwenden Sie für jede Integration einen eigenen Schlüssel. Halten Sie vor jeder Änderung PAIR eine Sekunde gedrückt und lassen Sie die Taste los.",
          "Gebruik één sleutel per integratie. Houd voor elke wijziging PAIR één seconde ingedrukt en laat los.",
          "Utilisez une clé par intégration. Avant chaque modification, maintenez PAIR une seconde puis relâchez.",
        )}
      </p>
      {failed && (
        <p role="alert">
          {tr(
            "Zkontrolujte USB a verzi firmwaru (6 nebo vyšší) a obnovte seznam.",
            "Check the USB connection and firmware (v6 or later), then refresh the list.",
            "Prüfen Sie USB-Verbindung und Firmware (ab Version 6) und aktualisieren Sie die Liste.",
            "Controleer USB en firmware (v6 of hoger) en vernieuw de lijst.",
            "Vérifiez l’USB et le micrologiciel (v6 ou plus), puis actualisez la liste.",
          )}
        </p>
      )}
      {created && (
        <div role="status">
          <strong>
            {tr(
              "Nový klíč",
              "New key",
              "Neuer Schlüssel",
              "Nieuwe sleutel",
              "Nouvelle clé",
            )}{" "}
            {created.slot}
          </strong>
          <p>
            {tr(
              "Soubor bezpečně uložte. Klíč za minutu zmizí a znovu ho nelze zobrazit.",
              "Save the file securely. The key disappears in one minute and cannot be retrieved.",
              "Speichern Sie die Datei sicher. Der Schlüssel verschwindet nach einer Minute und kann nicht erneut abgerufen werden.",
              "Bewaar het bestand veilig. De sleutel verdwijnt na één minuut en is daarna niet meer op te vragen.",
              "Conservez le fichier en sécurité. La clé disparaît au bout d’une minute et ne peut plus être récupérée.",
            )}
          </p>
          <code>{created.token}</code>
          <button className="primary" onClick={download}>
            {tr("Uložit", "Save", "Speichern", "Opslaan", "Enregistrer")}{" "}
            veetr-air.json
          </button>{" "}
          <button onClick={() => setCreated(undefined)}>
            {tr("Skrýt", "Hide", "Ausblenden", "Verbergen", "Masquer")}
          </button>
        </div>
      )}
      {state && (
        <>
          {state.writers !== undefined && state.mask !== 15 && (
            <label style={{ display: "block" }}>
              <input
                type="checkbox"
                disabled={busy || !!created}
                checked={control}
                onChange={(e) => setControl(e.target.checked)}
              />{" "}
              {tr(
                "Povolit novému klíči ovládání větrání",
                "Allow the new key to control ventilation",
                "Lüftung mit dem neuen Schlüssel steuern",
                "Ventilatie bedienen met de nieuwe sleutel",
                "Autoriser la nouvelle clé à piloter la ventilation",
              )}
            </label>
          )}
          {[1, 2, 3, 4].map((slot) => {
            const active = !!(state.mask & (1 << (slot - 1)));
            return (
              <div key={slot} className="row">
                <strong>
                  {tr("Klíč", "Key", "Schlüssel", "Sleutel", "Clé")} {slot} ·{" "}
                  {active
                    ? (state.writers ?? 0) & (1 << (slot - 1))
                      ? tr(
                          "Ovládání",
                          "Control",
                          "Steuerung",
                          "Regeling",
                          "Régulation",
                        )
                      : tr(
                          "Pouze čtení",
                          "Read only",
                          "Nur lesen",
                          "Alleen lezen",
                          "Lecture seule",
                        )
                    : tr("Volný", "Free", "Frei", "Vrij", "Libre")}
                </strong>
                <button
                  aria-label={
                    (active
                      ? tr(
                          "Odvolat klíč ",
                          "Revoke key ",
                          "Schlüssel widerrufen · ",
                          "Sleutel intrekken · ",
                          "Révoquer la clé ",
                        )
                      : tr(
                          "Vytvořit klíč ",
                          "Create key ",
                          "Schlüssel erstellen · ",
                          "Sleutel maken · ",
                          "Créer la clé ",
                        )) + slot
                  }
                  disabled={busy || failed || !armed || !!created}
                  onClick={() => {
                    if (
                      active &&
                      !confirm(
                        tr(
                          "Odvolat klíč " +
                            slot +
                            "? Integrace ztratí přístup.",
                          "Revoke key " +
                            slot +
                            "? Its integration will lose access.",
                          `Schlüssel ${slot} widerrufen? Die zugehörige Integration verliert den Zugriff.`,
                          `Sleutel ${slot} intrekken? De integratie verliest toegang.`,
                          `Révoquer la clé ${slot} ? L’intégration perdra son accès.`,
                        ),
                      )
                    )
                      return;
                    request(
                      (active
                        ? "api revoke "
                        : control && state.writers !== undefined
                          ? "api control "
                          : "api create ") + slot,
                    );
                  }}
                >
                  {active
                    ? tr(
                        "Odvolat",
                        "Revoke",
                        "Widerrufen",
                        "Intrekken",
                        "Révoquer",
                      )
                    : tr("Vytvořit", "Create", "Erstellen", "Maken", "Créer")}
                </button>
              </div>
            );
          })}
          <details>
            <summary>
              {tr(
                "Otisk certifikátu",
                "Certificate fingerprint",
                "Fingerabdruck des Zertifikats",
                "Certificaatvingerafdruk",
                "Empreinte du certificat",
              )}{" "}
              · SHA-256
            </summary>
            <code>{state.fingerprint}</code>
          </details>
        </>
      )}
      {failed && (
        <button onClick={() => request("api list")}>
          {tr(
            "Obnovit seznam",
            "Refresh list",
            "Liste aktualisieren",
            "Lijst vernieuwen",
            "Actualiser la liste",
          )}
        </button>
      )}
    </section>
  );
}
