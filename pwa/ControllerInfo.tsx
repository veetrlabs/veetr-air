import { reporting, type monitor } from "./availability";
import { FirmwareUpdate } from "./FirmwareUpdate";
import { useState, type ReactNode } from "react";
import { useLang } from "./language";
import { supports, type State } from "./protocol";
import type { Link } from "./link";

function utcOffset(date: Date) {
  const offset = -date.getTimezoneOffset();
  if (!offset) return "UTC";
  const minutes = Math.abs(offset) % 60;
  return (
    "UTC" +
    (offset > 0 ? "+" : "−") +
    Math.floor(Math.abs(offset) / 60) +
    (minutes ? ":" + String(minutes).padStart(2, "0") : "")
  );
}

function duration(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function ControllerInfo({
  s,
  sample,
  receivedAt,
  buttons,
  observed,
  backup,
  updateLink,
  onRestart,
  log,
  restart,
  reset,
  children,
}: {
  s: State;
  sample: boolean;
  receivedAt: number;
  buttons: number;
  observed: ReturnType<ReturnType<typeof monitor>["summary"]>;
  backup: ReactNode;
  updateLink?: Link["update"];
  onRestart: (v: number) => void;
  log: ReactNode;
  restart?: Link["restart"];
  reset: (text: string) => void;
  children: ReactNode;
}) {
  const { t, tr, lang } = useLang();
  const [demoStart] = useState(() => Date.now() - 9380000);
  const [checking, check] = useState(false),
    [installed, install] = useState(0),
    [pending, wait] = useState(false),
    [error, fail] = useState(false);
  const info = sample
    ? {
        model: "C28",
        version: installed ? 8 : 7,
        uptime: Math.max(
          0,
          Math.floor((Date.now() - (installed || demoStart)) / 1000),
        ),
        ip: "192.0.2.24",
        heap: 129040,
        total: 262144,
        flags: 0,
        reason: installed ? 3 : 1,
      }
    : s.info;
  const lastBoot = sample
    ? new Date(installed || demoStart)
    : info && receivedAt
      ? new Date(receivedAt - info.uptime * 1000)
      : undefined;
  const count = reporting(s),
    total = s.rooms.length;
  const stats = s.health;
  const { percent, seconds, drops, minHeap } = sample
    ? {
        percent: installed ? undefined : 99.6,
        seconds: info?.uptime ?? 0,
        drops: installed ? 0 : 1,
        minHeap: installed ? 129040 : 98560,
      }
    : stats
      ? {
          percent: stats.samples
            ? (stats.good * 100) / stats.samples
            : undefined,
          seconds: stats.samples * 5,
          drops: stats.drops,
          minHeap: stats.minHeap,
        }
      : observed;
  const lan = supports(s, "ethernet");
  const online = (value: number) => (value ? t("připojeno") : t("odpojeno"));
  const restartReason = (n: number) => {
    switch (n) {
      case 1:
        return tr(
          "Zapnutí napájení",
          "Power on",
          "Einschalten",
          "Ingeschakeld",
          "Mise sous tension",
        );
      case 2:
        return tr(
          "Externí reset",
          "External reset",
          "Externer Reset",
          "Externe reset",
          "Réinitialisation externe",
        );
      case 3:
        return tr(
          "Restart softwarem",
          "Software restart",
          "Software-Neustart",
          "Softwareherstart",
          "Redémarrage logiciel",
        );
      case 4:
        return tr(
          "Pád firmwaru",
          "Firmware crash",
          "Firmware-Absturz",
          "Firmwarecrash",
          "Plantage du firmware",
        );
      case 5:
      case 6:
      case 7:
        return tr(
          "Časový limit programu",
          "Watchdog timeout",
          "Watchdog-Zeitlimit",
          "Watchdog-time-out",
          "Délai de surveillance dépassé",
        );
      case 8:
        return tr(
          "Probuzení",
          "Wake from sleep",
          "Aufwachen",
          "Ontwaken",
          "Réveil",
        );
      case 9:
        return tr(
          "Pokles napětí",
          "Voltage drop",
          "Spannungsabfall",
          "Spanningsval",
          "Chute de tension",
        );
      case 10:
        return "SDIO";
      case 11:
        return tr(
          "Restart přes USB",
          "USB restart",
          "Neustart über USB",
          "Herstart via USB",
          "Redémarrage par USB",
        );
      case 12:
        return "JTAG";
      case 13:
        return tr(
          "Chyba eFuse",
          "eFuse error",
          "eFuse-Fehler",
          "eFuse-fout",
          "Erreur eFuse",
        );
      case 14:
        return tr(
          "Výkyv napájení",
          "Power glitch",
          "Stromschwankung",
          "Stroomstoring",
          "Perturbation électrique",
        );
      case 15:
        return tr(
          "Zablokovaný procesor",
          "CPU lockup",
          "CPU blockiert",
          "CPU vastgelopen",
          "Processeur bloqué",
        );
      default:
        return tr("Neznámá", "Unknown", "Unbekannt", "Onbekend", "Inconnue");
    }
  };
  const busy = !!info?.flags;
  const update = tr(
    "Zkontrolovat aktualizace",
    "Check for updates",
    "Nach Updates suchen",
    "Updates controleren",
    "Vérifier les mises à jour",
  );
  async function reboot() {
    if (
      !restart ||
      pending ||
      !window.confirm(
        tr(
          "Restartovat centrálu? Měření se přeruší a Bluetooth může vyžadovat nový PIN.",
          "Restart the controller? Readings will pause and Bluetooth may require a new PIN.",
          "Zentrale neu starten? Messungen werden unterbrochen und Bluetooth benötigt ggf. eine neue PIN.",
          "Centrale herstarten? Metingen pauzeren en Bluetooth kan om een nieuwe pincode vragen.",
          "Redémarrer la centrale ? Les mesures seront interrompues et Bluetooth pourra demander un nouveau code.",
        ),
      )
    )
      return;
    wait(true);
    fail(false);
    try {
      await restart();
      reset(
        tr(
          "Restart potvrzen. Po spuštění centrálu znovu připojte.",
          "Restart accepted. Reconnect after startup.",
          "Neustart bestätigt. Danach erneut verbinden.",
          "Herstart bevestigd. Maak daarna opnieuw verbinding.",
          "Redémarrage confirmé. Reconnectez-vous ensuite.",
        ),
      );
    } catch {
      fail(true);
      wait(false);
    }
  }
  return (
    <div className="controllerInfo" onClick={(e) => e.stopPropagation()}>
      <dl>
        <div>
          <dt>Firmware</dt>
          <dd>
            {info
              ? [info.model, info.version ? "v" + info.version : "—"].join(" ")
              : "—"}{" "}
            {info &&
              !!(info.flags & 1) &&
              tr(
                "· zkušební provoz",
                "· trial",
                "· Testbetrieb",
                "· proef",
                "· essai",
              )}
          </dd>
        </div>
        <div>
          <dt>
            {tr(
              "Od restartu",
              "Uptime",
              "Laufzeit",
              "Bedrijfstijd",
              "Depuis le démarrage",
            )}
          </dt>
          <dd>{info ? duration(info.uptime) : "—"}</dd>
        </div>
        {lan && (
          <div>
            <dt>Ethernet</dt>
            <dd>{s.lan && info?.ip ? info.ip : online(s.lan)}</dd>
          </div>
        )}
      </dl>
      <p
        role="status"
        className={
          "measurementHealth " +
          (!total ? "empty" : count === total ? "ok" : "missing")
        }
      >
        {!total
          ? tr(
              "Bez čidel CO₂",
              "No CO₂ sensors",
              "Keine CO₂-Sensoren",
              "Geen CO₂-sensoren",
              "Aucun capteur CO₂",
            )
          : count === total
            ? tr(
                "Všechna čidla měří",
                "All sensors reporting",
                "Alle Sensoren melden Werte",
                "Alle sensoren meten",
                "Tous les capteurs mesurent",
              )
            : tr(
                "Chybí měření CO₂",
                "CO₂ readings missing",
                "CO₂-Messwerte fehlen",
                "CO₂-metingen ontbreken",
                "Mesures de CO₂ manquantes",
              )}
        {total > 0 && (
          <span>
            {count} / {total}
          </span>
        )}
      </p>
      {s.info?.profile && !sample ? (
        <FirmwareUpdate
          info={s.info}
          update={updateLink}
          lan={!!s.lan}
          onRestart={onRestart}
        />
      ) : (
        <>
          <div className="hubActions">
            {lan && (
              <button
                className="secondary"
                aria-expanded={checking}
                onClick={() => check(!checking)}
              >
                {update}
              </button>
            )}
            {info?.model === "Thumbtroller" && (
              <small>
                {tr(
                  "Thumbtroller se aktualizuje kabelem přes USB.",
                  "Update Thumbtroller by USB cable.",
                  "Thumbtroller per USB-Kabel aktualisieren.",
                  "Werk Thumbtroller bij via USB.",
                  "Mettez à jour le Thumbtroller par câble USB.",
                )}
              </small>
            )}
          </div>
          {checking && lan && (
            <div className="hubUpdate" role="status">
              {sample ? (
                installed ? (
                  tr(
                    "Ukázka · Firmware v8 je nainstalovaný.",
                    "Demo · Firmware v8 installed.",
                    "Demo · Firmware v8 installiert.",
                    "Demo · Firmware v8 geïnstalleerd.",
                    "Démo · Firmware v8 installé.",
                  )
                ) : (
                  <>
                    <p>
                      {tr(
                        "Ukázka · Dostupná verze",
                        "Demo · Available version",
                        "Demo · Verfügbare Version",
                        "Demo · Beschikbare versie",
                        "Démo · Version disponible",
                      )}{" "}
                      v8
                    </p>
                    <button
                      className="primary"
                      onClick={() => install(Date.now())}
                    >
                      {tr(
                        "Simulovat aktualizaci",
                        "Simulate update",
                        "Update simulieren",
                        "Update simuleren",
                        "Simuler la mise à jour",
                      )}
                    </button>
                  </>
                )
              ) : !info?.version ||
                !info.ip ||
                !s.lan ||
                busy ||
                !s.thread ||
                info.model !== "C28" ? (
                tr(
                  "Kontrola vyžaduje verzi firmwaru, IP adresu a aktivní Thread. Během párování a aktualizace není dostupná.",
                  "Requires a firmware version, IP address and Thread. Unavailable during pairing or updates.",
                  "Firmwareversion, IP-Adresse und Thread erforderlich. Während Kopplung oder Update nicht verfügbar.",
                  "Firmwareversie, IP-adres en Thread vereist. Niet beschikbaar tijdens koppelen of bijwerken.",
                  "Version, adresse IP et Thread requis. Indisponible pendant l’appairage ou la mise à jour.",
                )
              ) : (
                <>
                  <p>
                    {tr(
                      "Spusťte na tomto počítači místní aktualizátor s novým souborem. Porovná verze a po potvrzení odešle podepsaný firmware přes Ethernet. Centrála se restartuje.",
                      "Start the local updater on this computer with the new file. It compares versions and after confirmation sends signed firmware over Ethernet. The controller restarts.",
                      "Lokalen Updater mit neuer Datei starten. Nach Versionsvergleich und Bestätigung wird die signierte Firmware per Ethernet übertragen. Die Zentrale startet neu.",
                      "Start de lokale updater met het nieuwe bestand. Na versiecontrole en bevestiging wordt de ondertekende firmware via ethernet verzonden. De centrale herstart.",
                      "Lancez l’outil local avec le nouveau fichier. Après comparaison et confirmation, le firmware signé sera envoyé via Ethernet. La centrale redémarrera.",
                    )}
                  </p>
                  <code>
                    python3 ota.py --web {info.ip} out/veetr_c28.bin --config
                    veetr-air.json
                  </code>
                  <p>
                    <a
                      href={`http://127.0.0.1:8765/check/${info.ip}/${info.version}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {tr(
                        "Otevřít místní aktualizátor",
                        "Open local updater",
                        "Lokalen Updater öffnen",
                        "Lokale updater openen",
                        "Ouvrir l’outil local",
                      )}{" "}
                      ↗
                    </a>
                  </p>
                </>
              )}
            </div>
          )}
        </>
      )}
      {(children || (!sample && supports(s, "apiKeys"))) && (
        <details className="apiPanel">
          <summary>
            {tr(
              "Klíč místního API",
              "Local API key",
              "Lokaler API-Schlüssel",
              "Lokale API-sleutel",
              "Clé API locale",
            )}
          </summary>
          {children || (
            <p className="apiKeys">
              {tr(
                "Pro správu klíče připojte centrálu přes USB.",
                "Connect the controller via USB to manage the key.",
                "Verbinden Sie die Zentrale zur Schlüsselverwaltung über USB.",
                "Verbind de centrale via USB om de sleutel te beheren.",
                "Connectez le boîtier en USB pour gérer la clé.",
              )}
            </p>
          )}
        </details>
      )}
      <details>
        <summary>
          {tr(
            "Diagnostika a správa",
            "Diagnostics and management",
            "Diagnose und Verwaltung",
            "Diagnose en beheer",
            "Diagnostic et gestion",
          )}
        </summary>
        <dl>
          <div>
            <dt>
              {tr(
                "Volná RAM",
                "Free memory",
                "Freier Speicher",
                "Vrij geheugen",
                "Mémoire libre",
              )}
            </dt>
            <dd>
              {info
                ? Math.round(info.heap / 1024) +
                  (info.total ? " / " + Math.round(info.total / 1024) : "") +
                  " KiB"
                : "—"}
            </dd>
          </div>
          <div>
            <dt>
              {stats || sample
                ? tr(
                    "Minimum volné RAM od startu",
                    "Lowest free RAM since startup",
                    "Min. freier RAM seit Start",
                    "Minimaal vrij RAM sinds opstarten",
                    "RAM libre minimale depuis le démarrage",
                  )
                : tr(
                    "Minimum volné RAM při připojení",
                    "Lowest free RAM this session",
                    "Min. freier RAM dieser Sitzung",
                    "Minimaal vrij RAM deze sessie",
                    "RAM libre minimale de la session",
                  )}
            </dt>
            <dd>
              {minHeap == null ? "—" : Math.floor(minHeap / 1024) + " KiB"}
            </dd>
          </div>
          <div>
            <dt>
              {tr(
                "Příčina restartu",
                "Restart reason",
                "Neustartgrund",
                "Reden herstart",
                "Cause du redémarrage",
              )}
            </dt>
            <dd>{info ? restartReason(info.reason) : "—"}</dd>
          </div>
          <div>
            <dt>
              {tr(
                "Poslední restart",
                "Last restart",
                "Letzter Neustart",
                "Laatste herstart",
                "Dernier redémarrage",
              )}
            </dt>
            <dd>
              {lastBoot ? (
                <time dateTime={lastBoot.toISOString()}>
                  {tr("cca", "about", "ca.", "rond", "vers")}{" "}
                  {lastBoot.toLocaleString(lang, {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}{" "}
                  <small
                    title={Intl.DateTimeFormat().resolvedOptions().timeZone}
                  >
                    {utcOffset(lastBoot)}
                  </small>
                </time>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt>
              {tr(
                "Čidla / tlačítka",
                "Sensors / buttons",
                "Sensoren / Taster",
                "Sensoren / knoppen",
                "Capteurs / boutons",
              )}
            </dt>
            <dd>
              {s.rooms.length} / {s.buttons ?? buttons}
            </dd>
          </div>
        </dl>
        {!sample && info?.model === "Thumbtroller" && (
          <section className="availability">
            <h4>
              {tr(
                "Baterie Thumbtrolleru",
                "Thumbtroller battery",
                "Thumbtroller-Akku",
                "Thumbtroller-accu",
                "Batterie du Thumbtroller",
              )}
            </h4>
            <p>
              {tr(
                "V poloze ON běží zařízení z baterie i s připojeným USB. Nabíjí se pouze v poloze OFF, kdy se měření zastaví. Zbývající výdrž nelze spolehlivě určit.",
                "In ON, the device runs on battery even with USB connected. It only charges in OFF, when measurements stop. Remaining runtime cannot be estimated reliably.",
                "In Stellung ON läuft das Gerät auch bei angeschlossenem USB im Akkubetrieb. Es lädt nur in Stellung OFF. Dabei pausiert die Messung. Die Restlaufzeit lässt sich nicht zuverlässig bestimmen.",
                "In de stand ON werkt het apparaat op de accu, ook met USB aangesloten. Het laadt alleen op in de stand OFF. Dan stopt de meting. De resterende gebruiksduur is onbekend.",
                "En position ON, l’appareil fonctionne sur batterie même si le câble USB est branché. Il se recharge uniquement en position OFF, ce qui interrompt les mesures. L’autonomie restante est incertaine.",
              )}
            </p>
          </section>
        )}
        <section className="availability">
          <h4>
            {tr(
              "Dostupnost měření CO₂",
              "CO₂ data availability",
              "Verfügbarkeit der CO₂-Messwerte",
              "Beschikbaarheid CO₂-metingen",
              "Disponibilité des mesures de CO₂",
            )}
          </h4>
          <p>
            {stats || sample
              ? tr(
                  "Od restartu centrály, nejvýše za posledních 24 hodin",
                  "Since restart, up to 24 hours",
                  "Letzte 24 Stunden seit dem Start",
                  "Laatste 24 uur sinds het opstarten",
                  "Dernières 24 h depuis le démarrage",
                )
              : tr(
                  "Jen během tohoto připojení, nejvýše 24 hodin",
                  "This connection only, up to 24 h",
                  "Nur diese Verbindung, max. 24 Std.",
                  "Alleen deze verbinding, max. 24 uur",
                  "Cette connexion uniquement, 24 h maximum",
                )}
          </p>
          <dl>
            <div>
              <dt>
                {tr(
                  "Všechna čidla měří",
                  "All sensors reporting",
                  "Alle Sensoren melden Werte",
                  "Alle sensoren meten",
                  "Tous les capteurs mesurent",
                )}
              </dt>
              <dd>
                {percent == null
                  ? "—"
                  : percent.toLocaleString(lang, { maximumFractionDigits: 2 }) +
                    " %"}
              </dd>
            </div>
            <div>
              <dt>
                {tr("Výpadky", "Outages", "Ausfälle", "Uitval", "Coupures")}
              </dt>
              <dd>{seconds ? drops : "—"}</dd>
            </div>
            <div>
              <dt>
                {tr(
                  "Sledovaná doba",
                  "Time monitored",
                  "Beobachtungszeit",
                  "Gemeten tijd",
                  "Durée observée",
                )}
              </dt>
              <dd>{duration(seconds)}</dd>
            </div>
          </dl>
        </section>
        {backup}
        {!sample &&
          (restart && info ? (
            <button
              className="secondary"
              disabled={busy || pending}
              onClick={reboot}
            >
              {tr(
                "Restartovat centrálu",
                "Restart controller",
                "Zentrale neu starten",
                "Centrale herstarten",
                "Redémarrer la centrale",
              )}
            </button>
          ) : (
            <p>
              {tr(
                "Restart vyžaduje USB a firmware s podporou diagnostiky.",
                "Restart requires USB and firmware with diagnostics.",
                "Neustart erfordert USB und Diagnosefirmware.",
                "Herstart vereist USB en firmware met diagnose.",
                "Le redémarrage nécessite USB et un firmware avec diagnostic.",
              )}
            </p>
          ))}
        {error && (
          <p role="alert">
            {tr(
              "Centrála restart nepotvrdila.",
              "Restart not confirmed.",
              "Neustart nicht bestätigt.",
              "Herstart niet bevestigd.",
              "Redémarrage non confirmé.",
            )}
          </p>
        )}
        {log}
      </details>
    </div>
  );
}
