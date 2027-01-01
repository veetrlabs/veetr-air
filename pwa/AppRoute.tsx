import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bluetooth, Usb, ChevronDown, UserRound } from "lucide-react";
import { useLang } from "./language";

export function AppRoute({
  demo,
  usb,
  pairing,
  toUSB,
}: {
  demo: boolean;
  usb: boolean;
  pairing: ReactNode;
  toUSB: () => Promise<void>;
}) {
  const { tr } = useLang();
  const [open, setOpen] = useState(false);
  const [demoUsb, setDemoUsb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const route = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cable = demo ? demoUsb : usb;
  const canChange = demo || (usb ? !!pairing : "serial" in navigator);
  const value = (
    <>
      {cable ? (
        <Usb aria-hidden size={18} />
      ) : (
        <Bluetooth aria-hidden size={18} />
      )}
      {cable ? "USB" : "Bluetooth"}
    </>
  );
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!route.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="deviceRoute" ref={route}>
      <span className="routePerson">
        <UserRound size={22} aria-hidden />
        {tr("Vy", "You", "Sie", "Jij", "Vous")}
      </span>
      <div className="routeLine">
        {canChange ? (
          <button
            className="routeChip"
            type="button"
            ref={trigger}
            disabled={busy}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {value}
            <ChevronDown size={15} aria-hidden />
          </button>
        ) : (
          <span className="routeChip">{value}</span>
        )}
        <div
          className="routeOptions"
          data-open={open}
          onClick={(e) => {
            if ((e.target as Element).closest("button")) setOpen(false);
          }}
        >
          {demo || !usb ? (
            <button
              type="button"
              hidden={!open}
              onClick={async () => {
                if (demo) {
                  setDemoUsb(!demoUsb);
                  return;
                }
                setBusy(true);
                setFailed(false);
                try {
                  await toUSB();
                } catch (e) {
                  if ((e as Error).name !== "NotFoundError") setFailed(true);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {cable
                ? tr(
                    "Přepnout na Bluetooth",
                    "Switch to Bluetooth",
                    "Zu Bluetooth wechseln",
                    "Overschakelen naar Bluetooth",
                    "Passer au Bluetooth",
                  )
                : tr(
                    "Přepnout na USB",
                    "Switch to USB",
                    "Zu USB wechseln",
                    "Overschakelen naar USB",
                    "Passer en USB",
                  )}
            </button>
          ) : (
            pairing
          )}
          {busy && (
            <p role="status">
              {tr(
                "Čekám na USB…",
                "Waiting for USB…",
                "Warte auf USB…",
                "Wachten op USB…",
                "Attente USB…",
              )}
            </p>
          )}
          {failed && (
            <p role="alert">
              {tr(
                "USB neodpovídá. Bluetooth zůstává připojené.",
                "USB unavailable. Bluetooth is still connected.",
                "USB nicht verfügbar. Bluetooth bleibt verbunden.",
                "USB niet beschikbaar. Bluetooth blijft verbonden.",
                "USB indisponible. Bluetooth reste connecté.",
              )}
            </p>
          )}
        </div>
      </div>
      <span className="servRoute">
        <span>SERV</span>
      </span>
    </div>
  );
}
