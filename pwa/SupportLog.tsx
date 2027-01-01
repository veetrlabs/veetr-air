import { useLang } from "./language";
import type { diagnostics } from "./diagnostics";
export function SupportLog({
  journal,
}: {
  journal: ReturnType<typeof diagnostics>;
}) {
  const { tr } = useLang();
  const text = journal.text();
  function download() {
    const url = URL.createObjectURL(
      new Blob([text + "\n"], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "veetr-air-log.txt";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  return (
    <details className="supportLog">
      <summary>
        {tr(
          "Záznam pro podporu",
          "Support log",
          "Diagnoseprotokoll",
          "Supportlogboek",
          "Journal de diagnostic",
        )}
      </summary>
      <p>
        {tr(
          "Posledních 120 událostí od otevření stránky. Záznam zůstává v této kartě. Před sdílením ho zkontrolujte.",
          "Last 120 events since page load. Kept in this tab. Review before sharing.",
          "Letzte 120 Ereignisse seit dem Laden. Nur in diesem Tab. Vor dem Teilen prüfen.",
          "Laatste 120 gebeurtenissen sinds het laden. Alleen op dit tabblad. Controleer voor het delen.",
          "120 derniers événements depuis le chargement. Conservés dans cet onglet. Vérifiez avant de partager.",
        )}
      </p>
      <pre>{text || "—"}</pre>
      <button disabled={!text} onClick={download}>
        {tr(
          "Stáhnout záznam",
          "Download log",
          "Protokoll herunterladen",
          "Logboek downloaden",
          "Télécharger le journal",
        )}
      </button>
    </details>
  );
}
