import { useEffect, useState, type MutableRefObject } from "react";
import { useLang } from "./language";

export function PairingPin({
  send,
  reply,
}: {
  send: (command: string) => Promise<void>;
  reply: MutableRefObject<((pin: string) => void) | null>;
}) {
  const { tr } = useLang();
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
      reply.current = null;
      clearTimeout(timer);
      clearTimeout(deadline);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", hide);
    }
    function hide() {
      if (stopped) return;
      stop();
      setActive(false);
      setPin("");
    }
    function unavailable() {
      if (stopped) return;
      setMissing(!previous);
      hide();
    }
    // Firmware is silent outside the passkey prompt. Recheck only while
    // showing this PIN and never reveal a subsequent session automatically.
    function request() {
      timer = window.setTimeout(unavailable, 1500);
      reply.current = (code) => {
        reply.current = null;
        clearTimeout(timer);
        if (previous && code !== previous) return hide();
        previous = code;
        setPin(code);
        timer = window.setTimeout(request, 750);
      };
      void send("ble-pin").catch(unavailable);
    }
    const deadline = window.setTimeout(hide, 60000);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", hide);
    request();
    return stop;
  }, [active, reply, send]);

  return (
    <section className="pairingPin">
      <h2>
        {tr(
          "Párování přes Bluetooth bez displeje",
          "Bluetooth pairing without a display",
          "Bluetooth-Kopplung ohne Display",
          "Bluetooth-koppeling zonder scherm",
          "Association Bluetooth sans écran",
        )}
      </h2>
      <p>
        {tr(
          "Nechte USB kabel připojený. Podržte PAIR na 3 sekundy a do 2 minut vyberte na telefonu VeetrAir. Až telefon požádá o PIN, zobrazte ho tady a opište do telefonu.",
          "Keep the USB cable connected. Hold PAIR for 3 seconds, then select VeetrAir on your phone within 2 minutes. When the phone asks for a PIN, show it here and enter it on the phone.",
          "Lassen Sie das USB-Kabel angeschlossen. Halten Sie PAIR 3 Sekunden gedrückt und wählen Sie VeetrAir innerhalb von 2 Minuten am Handy aus. Sobald das Handy die PIN anfordert, zeigen Sie sie hier an und geben Sie sie am Handy ein.",
          "Laat USB aangesloten. Houd PAIR 3 seconden ingedrukt en kies binnen 2 minuten VeetrAir op uw telefoon. Toon de pincode hier zodra de telefoon erom vraagt en voer deze op de telefoon in.",
          "Gardez le câble USB branché. Maintenez PAIR 3 secondes et sélectionnez VeetrAir sur votre téléphone dans les 2 minutes. Quand le téléphone demande le code PIN, affichez-le ici et saisissez-le sur le téléphone.",
        )}
      </p>
      {pin && <code>{pin}</code>}
      {missing && (
        <p role="status">
          {tr(
            "PIN není k dispozici. Zkuste to znovu, až se na telefonu objeví výzva k zadání PINu.",
            "No PIN available. Try again when the pairing prompt appears on your phone.",
            "Keine PIN verfügbar. Versuchen Sie es erneut, sobald der Kopplungsdialog am Handy erscheint.",
            "Geen pincode beschikbaar. Probeer opnieuw zodra het koppelvenster op de telefoon verschijnt.",
            "Aucun code disponible. Réessayez dès que la demande apparaît sur le téléphone.",
          )}
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setMissing(false);
          setPin("");
          setActive(!active);
        }}
      >
        {pin
          ? tr(
              "Skrýt PIN",
              "Hide PIN",
              "PIN ausblenden",
              "Pincode verbergen",
              "Masquer le code PIN",
            )
          : active
            ? tr("Zrušit", "Cancel", "Abbrechen", "Annuleren", "Annuler")
            : tr(
                "Zobrazit párovací PIN",
                "Show pairing PIN",
                "Kopplungs-PIN anzeigen",
                "Pincode tonen",
                "Afficher le code PIN",
              )}
      </button>
    </section>
  );
}
