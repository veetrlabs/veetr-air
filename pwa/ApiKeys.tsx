import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { useLang } from "./language";

// Keep simulated replies separate from USB and never export usable credentials.
export function DemoApiKeys() {
  const reply = useRef<((line: string) => void) | null>(null);
  const send = useCallback(async (command: string) => {
    const [, action, slot] = command.split(" ");
    if (action === "list")
      reply.current?.("api state 0 " + "0".repeat(64) + " 0 rotate");
    else if (action === "revoke") reply.current?.("api revoked " + slot);
    else reply.current?.("api created " + slot + " " + slot.repeat(64));
  }, []);
  return <ApiKeys demo send={send} reply={reply} armed />;
}

export function ApiKeys({
  send,
  reply,
  armed,
  demo = false,
}: {
  send: (command: string) => Promise<void>;
  reply: MutableRefObject<((line: string) => void) | null>;
  armed: boolean;
  demo?: boolean;
}) {
  const { tr } = useLang();
  const [state, setState] = useState<{
    mask: number;
    fingerprint: string;
    writers?: number;
    rotate: boolean;
  }>();
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [created, setCreated] = useState<{ slot: number; token: string }>();
  const [control, setControl] = useState(false);
  const demoSequence = useRef(0);
  const activeSlots = [1, 2, 3, 4].filter(
    (i) => state && state.mask & (1 << (i - 1)),
  );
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
        /^api state ([0-9]|1[0-5]) ([a-f0-9]{64})(?: ([0-9]|1[0-5]))?( rotate)?$/.exec(
          line,
        );
      const create = /^api created ([1-4]) ([a-f0-9]{64})$/.exec(line);
      if (list && command === "api list") {
        setState({
          mask: Number(list[1]),
          rotate: !!list[4],
          fingerprint: list[2],
          writers: list[3] === undefined ? undefined : Number(list[3]),
        });
      } else if (
        create &&
        (command === "api create " + create[1] ||
          command === "api control " + create[1] ||
          command === "api rotate " + create[1])
      ) {
        const slot = Number(create[1]);
        setCreated({
          slot,
          token: demo ? "DEMO-VEETR-AIR-" + ++demoSequence.current : create[2],
        });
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

      setControl(false);
      finish();
    };
    request("api list");
    return () => {
      reply.current = null;
      pending.current = "";
      clearTimeout(timer.current);
    };
  }, [send, reply, demo]);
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
          fingerprint: demo ? "DEMO" : state.fingerprint,
          token: created.token,
        }),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.download = demo ? "veetr-air-demo.json" : "veetr-air.json";
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <div className="apiKeys">
      <p>
        {demo
          ? tr(
              "Ukázkový klíč slouží jen k vyzkoušení. K centrále přístup nedává.",
              "Demo keys cannot access a controller.",
              "Demo-Schlüssel gewähren keinen Zugriff auf die Zentrale.",
              "Demosleutels geven geen toegang tot de centrale.",
              "Les clés de démonstration ne donnent pas accès au contrôleur.",
            )
          : tr(
              "Před každou změnou podržte na sekundu tlačítko PAIR a pusťte ho.",
              "Before each change, hold PAIR for one second and release.",
              "Halten Sie vor jeder Änderung PAIR eine Sekunde gedrückt und lassen Sie die Taste los.",
              "Houd voor elke wijziging PAIR één seconde ingedrukt en laat los.",
              "Avant chaque modification, maintenez PAIR une seconde puis relâchez.",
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
            )}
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
            {demo ? "veetr-air-demo.json" : "veetr-air.json"}
          </button>{" "}
          <button onClick={() => setCreated(undefined)}>
            {tr("Skrýt", "Hide", "Ausblenden", "Verbergen", "Masquer")}
          </button>
        </div>
      )}
      {state && (
        <>
          {state.writers !== undefined && !state.mask && (
            <label>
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
          {!state.mask && (
            <button
              className="primary"
              disabled={busy || failed || !armed}
              onClick={() =>
                request(
                  control && state.writers !== undefined
                    ? "api control 1"
                    : "api create 1",
                )
              }
            >
              {tr(
                "Vytvořit klíč",
                "Create key",
                "Schlüssel erstellen",
                "Sleutel maken",
                "Créer la clé",
              )}
            </button>
          )}
          {activeSlots.map((slot) => (
            <div key={slot} className="keyActions">
              <strong>
                {activeSlots.length > 1 &&
                  tr("Klíč", "Key", "Schlüssel", "Sleutel", "Clé") +
                    " " +
                    slot +
                    " · "}
                {(state.writers ?? 0) & (1 << (slot - 1))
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
                    )}
              </strong>
              {state.rotate && activeSlots.length === 1 && (
                <button
                  disabled={busy || failed || !armed || !!created}
                  onClick={() => {
                    if (
                      confirm(
                        tr(
                          "Vygenerovat nový klíč? Původní přestane platit. Nový klíč pak vložte do Home Assistantu i dalších integrací.",
                          "Generate a new key? The old key will stop working. Update Home Assistant and any other integrations.",
                          "Neuen Schlüssel erzeugen? Der alte wird ungültig. Aktualisieren Sie Home Assistant und weitere Integrationen.",
                          "Nieuwe sleutel genereren? De oude vervalt. Werk Home Assistant en andere integraties bij.",
                          "Générer une nouvelle clé ? L’ancienne sera invalidée. Mettez à jour Home Assistant et vos autres intégrations.",
                        ),
                      )
                    )
                      request("api rotate " + slot);
                  }}
                >
                  {tr(
                    "Vygenerovat nový klíč",
                    "Generate new key",
                    "Neuen Schlüssel erzeugen",
                    "Nieuwe sleutel genereren",
                    "Générer une nouvelle clé",
                  )}
                </button>
              )}
              <button
                disabled={busy || failed || !armed || !!created}
                onClick={() => {
                  if (
                    confirm(
                      tr(
                        "Odvolat klíč? Integrace ztratí přístup.",
                        "Revoke key? Integrations will lose access.",
                        "Schlüssel widerrufen? Integrationen verlieren den Zugriff.",
                        "Sleutel intrekken? Integraties verliezen toegang.",
                        "Révoquer la clé ? Les intégrations perdront leur accès.",
                      ),
                    )
                  )
                    request("api revoke " + slot);
                }}
              >
                {tr("Odvolat", "Revoke", "Widerrufen", "Intrekken", "Révoquer")}
              </button>
            </div>
          ))}
          {!demo && (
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
          )}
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
    </div>
  );
}
