import { hardware, plan, target } from "./economics";
import {
  FlaskConical,
  CheckCircle2,
  CircleDashed,
  Clock3,
  Wrench,
  X,
} from "lucide-react";
import { useLang } from "../pwa/language";
import { ExternalLink } from "../pwa/ExternalLink";
import "./trust.css";

const repo = "https://github.com/veetrlabs/veetr-air";
export function Email() {
  return <a href="mailto:hello@veetr.org">hello@veetr.org</a>;
}

export function ProjectStory() {
  const { tr, lang } = useLang();
  const { preorders } = target(plan, hardware.certification, hardware.eur);
  const stages = [
    [
      CheckCircle2,
      tr(
        "Návrh a demo",
        "Design and demo",
        "Entwurf und Demo",
        "Ontwerp en demo",
        "Conception et démo",
      ),
      tr(
        "Navrhli jsme desku RC3 i kryt a připravili interaktivní demo. Firmware a aplikaci zatím testujeme bez fyzické jednotky.",
        "The RC3 board and enclosure designs and the interactive demo are ready. We’re testing the firmware and app without a physical ventilation unit.",
        "Die Entwürfe für Platine RC3 und Gehäuse sowie die interaktive Demo sind fertig. Firmware und App testen wir bislang ohne Lüftungsgerät.",
        "De ontwerpen voor de RC3-printplaat en de behuizing zijn klaar, net als de interactieve demo. We testen de firmware en de app nog zonder fysieke ventilatie-unit.",
        "Les plans de la carte RC3 et du boîtier ainsi que la démo interactive sont prêts. Pour l’instant, nous testons le micrologiciel et l’application sans VMC physique.",
      ),
    ],
    [
      Wrench,
      tr(
        "Stavba prototypu",
        "Prototype assembly",
        "Bau des Prototyps",
        "Bouw van het prototype",
        "Montage du prototype",
      ),
      tr(
        "Teď nás čeká výroba a osazení desky. Poté ji zabudujeme do krytu a nahrajeme firmware.",
        "Next, we’ll have the board made and populated, fit it into the enclosure and install the firmware.",
        "Als Nächstes lassen wir die Platine fertigen und bestücken. Dann bauen wir sie ins Gehäuse ein und installieren die Firmware.",
        "We laten de printplaat maken en de onderdelen erop monteren. Daarna bouwen we de printplaat in en installeren we de firmware.",
        "Nous ferons fabriquer la carte et monter ses composants. Ensuite, nous l’intégrerons au boîtier et installerons le micrologiciel.",
      ),
    ],
    [
      CircleDashed,
      tr(
        "Zkoušky v provozu",
        "Field tests",
        "Praxistests",
        "Praktijktests",
        "Essais en conditions réelles",
      ),
      tr(
        "Na jednotce ComfoAir 180 nejprve ověříme napájení a řízení přes rozhraní SERV. Pak prototyp vyzkoušíme v domácnostech.",
        "We’ll verify power and control through the SERV port on a ComfoAir 180 before testing the prototype in homes.",
        "An einer ComfoAir 180 prüfen wir zuerst Stromversorgung und Steuerung über den SERV-Anschluss. Danach testen wir den Prototyp in Haushalten.",
        "Eerst controleren we de voeding en aansturing via de SERV-aansluiting op een ComfoAir 180. Daarna testen we het prototype bij mensen thuis.",
        "Nous vérifierons d’abord l’alimentation et la commande via le port SERV d’une ComfoAir 180. Nous testerons ensuite le prototype dans des logements.",
      ),
    ],
    [
      FlaskConical,
      tr(
        "Certifikace",
        "Certification",
        "Zertifizierung",
        "Certificering",
        "Certification",
      ),
      tr(
        `Jakmile získáme předobjednávky na ${preorders} centrál, zahájíme laboratorní zkoušky potřebné pro certifikaci.`,
        `Once we have pre-orders for ${preorders} controllers, we’ll begin the lab tests required for certification.`,
        `Sobald Vorbestellungen für ${preorders} Zentralen vorliegen, beginnen wir mit den Laborprüfungen für die Zertifizierung.`,
        `Zodra er ${preorders} centrales zijn voorbesteld, starten we de laboratoriumtests voor de certificering.`,
        `Dès que ${preorders} boîtiers seront précommandés, nous lancerons les essais en laboratoire nécessaires à la certification.`,
      ),
    ],
    [
      Clock3,
      tr(
        "První série",
        "First batch",
        "Erste Serie",
        "Eerste serie",
        "Première série",
      ),
      tr(
        "První centrály odešleme po dokončení certifikace. Zatím evidujeme jen nezávazný zájem a nepřijímáme platby.",
        "We’ll ship the first controllers after certification. For now, you can register your interest without commitment. We’re not taking payments.",
        "Nach der Zertifizierung versenden wir die ersten Zentralen. Derzeit können Sie unverbindlich Ihr Interesse anmelden. Wir nehmen noch keine Zahlungen an.",
        "Na certificering versturen we de eerste centrales. U kunt nu vrijblijvend uw interesse tonen. We nemen nog geen betalingen aan.",
        "Nous expédierons les premiers boîtiers après la certification. Pour le moment, vous pouvez signaler votre intérêt sans engagement. Nous n’acceptons aucun paiement.",
      ),
    ],
  ] as const;
  return (
    <section className="storyAir" id="progress" tabIndex={-1}>
      <div className="stageTitle">
        <h2>
          {tr(
            "Kde jsme s vývojem",
            "Development progress",
            "Entwicklungsstand",
            "Voortgang van de ontwikkeling",
            "Où en est le projet ?",
          )}
        </h2>
        <time dateTime="2026-12-31">
          {tr("Stav k", "As of", "Stand", "Stand op", "Au")}{" "}
          {new Date(2026, 11, 31).toLocaleDateString(lang, {
            dateStyle: "medium",
          })}
        </time>
      </div>
      <ol>
        {stages.map(([Icon, title, body]) => (
          <li key={title}>
            <Icon aria-hidden="true" />
            <strong>{title}</strong>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <div className="airLinks">
        <ExternalLink href={repo + "/commits/main/"}>
          {tr(
            "Historie změn",
            "Change history",
            "Änderungsverlauf",
            "Wijzigingen",
            "Historique des modifications",
          )}{" "}
          ↗
        </ExternalLink>
        <ExternalLink href={repo + "/tree/main/pcb"}>
          {tr(
            "Deska a výsledky kontrol",
            "Board and checks",
            "Platine und Prüfberichte",
            "Printplaat en controles",
            "Carte et contrôles",
          )}{" "}
          ↗
        </ExternalLink>
      </div>
    </section>
  );
}

export function FounderStory() {
  const { tr } = useLang();
  return (
    <section className="founderAir">
      <img
        src="/jan-steering.jpg"
        alt="Jan Linhart"
        width="2225"
        height="1232"
        loading="lazy"
      />
      <div>
        <span className="edition">Jan Linhart · Veetr</span>
        <h2>
          {tr(
            "Začalo to na chatě",
            "It started at my cottage",
            "Alles begann im Ferienhaus",
            "Het begon in mijn vakantiehuisje",
            "Tout a commencé dans ma maison de campagne",
          )}
        </h2>
        <p>
          {tr(
            "Až při instalaci rekuperace Zehnder na chatě jsem zjistil, že k mému modelu nejde přímo připojit ani jedno čidlo CO₂. Na GitHubu jsem našel popis komunikačního protokolu a pustil se do vývoje Veetr Air.",
            "When my Zehnder unit was being installed at the cottage, I learned I couldn’t connect even one CO₂ sensor directly to it. I found the communication protocol on GitHub and started building Veetr Air.",
            "Erst beim Einbau der Zehnder-Lüftung im Ferienhaus erfuhr ich, dass sich an mein Modell kein CO₂-Sensor direkt anschließen lässt. Auf GitHub fand ich das Kommunikationsprotokoll und begann, Veetr Air zu entwickeln.",
            "Pas bij de installatie van de Zehnder-unit in mijn vakantiehuisje hoorde ik dat ik er geen CO₂-sensor rechtstreeks op kon aansluiten. Ik vond het communicatieprotocol op GitHub en begon Veetr Air te ontwikkelen.",
            "C’est en faisant installer ma VMC Zehnder à la campagne que j’ai appris que mon modèle ne permettait pas de brancher directement un capteur de CO₂. J’ai trouvé le protocole de communication sur GitHub et commencé à développer Veetr Air.",
          )}
        </p>
        <p>
          {tr(
            "Vývoj a údržba open source projektů jsou už přes deset let můj denní chleba.",
            "Building and maintaining open-source projects has been my daily work for over a decade.",
            "Seit über zehn Jahren ist die Entwicklung und Pflege von Open-Source-Projekten mein tägliches Brot.",
            "Al meer dan tien jaar is het ontwikkelen en onderhouden van opensourceprojecten mijn dagelijks werk.",
            "Depuis plus de dix ans, je développe et maintiens des projets open source au quotidien.",
          )}
        </p>
        <div className="airLinks">
          <ExternalLink href="https://github.com/escopecz">
            {tr(
              "Moje práce na GitHubu",
              "My work on GitHub",
              "Meine Arbeit auf GitHub",
              "Mijn werk op GitHub",
              "Mon travail sur GitHub",
            )}{" "}
            ↗
          </ExternalLink>
          <ExternalLink href="https://www.linkedin.com/in/jan-linhart-80aa0352/">
            LinkedIn ↗
          </ExternalLink>
          <ExternalLink href="https://veetr.org/about/">Veetr ↗</ExternalLink>
        </div>
      </div>
    </section>
  );
}

export function Independence() {
  const { tr } = useLang();
  return (
    <section className="independentAir">
      <h2>
        {tr(
          "Co když Veetr jednou skončí?",
          "What if Veetr shuts down?",
          "Was passiert, wenn es Veetr nicht mehr gibt?",
          "Wat als Veetr ermee stopt?",
          "Et si Veetr s’arrêtait ?",
        )}
      </h2>
      <p>
        {tr(
          "Větrání řídí firmware přímo v centrále. K provozu nepotřebuje naše servery, účet ani předplatné. Zdrojový kód aplikace si můžete stáhnout a provozovat ji na vlastní doméně. Pro opravy a vlastní výrobu zveřejňujeme schéma, seznam součástek i model krytu.",
          "The controller runs ventilation locally without our servers, an account or a subscription. You can download the app’s source code and host it on your own domain. We publish the schematic, parts list and enclosure model for repairs and DIY builds.",
          "Die Zentrale steuert die Lüftung vor Ort ohne unsere Server, Konto oder Abo. Sie können den Quellcode der App herunterladen und die App selbst hosten. Schaltplan, Stückliste und Gehäusemodell sind für Reparaturen und Eigenbau verfügbar.",
          "De centrale regelt de ventilatie lokaal zonder onze servers, account of abonnement. U kunt de broncode downloaden en de app zelf hosten. Voor reparaties en zelfbouw publiceren we het schema, de onderdelenlijst en het model van de behuizing.",
          "Le boîtier pilote la ventilation en local sans nos serveurs, compte ni abonnement. Vous pouvez télécharger le code source et héberger l’application sur votre domaine. Nous publions le schéma, la liste des composants et le modèle du boîtier pour les réparations et la fabrication maison.",
        )}
      </p>
      <p>
        {tr(
          "Díky otevřenému kódu může komunita pokračovat ve vývoji Veetr Air i bez nás. S pomocí AI agenta si i bez znalosti programování můžete do aplikace přidat třeba graf nočních hodnot CO₂ v ložnici. Popište mu vlastními slovy, co chcete vidět, a změnu si vyzkoušejte ve vlastní kopii aplikace s ukázkovými daty.",
          "Because the code is open, the community can keep developing Veetr Air without us. Even if you’ve never programmed, an AI coding agent can help you add a feature like a chart of overnight CO₂ levels in your bedroom. Describe what you want to see in your own words and try it with sample data in your own copy of the app.",
          "Dank des offenen Quellcodes kann die Community Veetr Air auch ohne uns weiterentwickeln. Selbst ohne Programmierkenntnisse können Sie mit einem KI-Agenten zum Beispiel ein Diagramm der nächtlichen CO₂-Werte im Schlafzimmer ergänzen. Beschreiben Sie in eigenen Worten, was Sie sehen möchten, und testen Sie das Ergebnis mit Beispieldaten in Ihrer eigenen Kopie der App.",
          "Dankzij de open broncode kan de community Veetr Air ook zonder ons verder ontwikkelen. Zelfs zonder programmeerervaring kunt u met hulp van een AI-agent bijvoorbeeld een grafiek toevoegen van de CO₂-waarden in uw slaapkamer tijdens de nacht. Beschrijf in uw eigen woorden wat u wilt zien en probeer het resultaat met voorbeeldgegevens uit in uw eigen kopie van de app.",
          "Grâce au code ouvert, la communauté peut continuer à développer Veetr Air sans nous. Même sans savoir programmer, vous pouvez demander à un agent IA de vous aider à ajouter, par exemple, un graphique des niveaux de CO₂ dans votre chambre la nuit. Décrivez ce que vous souhaitez voir avec vos propres mots et testez le résultat avec des données simulées dans votre propre copie de l’application.",
        )}
      </p>
      <div className="airLinks">
        <ExternalLink href={repo + "/archive/refs/heads/main.zip"}>
          {tr(
            "Stáhnout projekt",
            "Download project",
            "Projekt herunterladen",
            "Project downloaden",
            "Télécharger le projet",
          )}{" "}
          · ZIP
        </ExternalLink>
        <ExternalLink href={repo + "/blob/main/pcb/review/SERVICE.md"}>
          {tr(
            "Servisní příručka",
            "Service guide",
            "Serviceanleitung",
            "Onderhoudshandleiding",
            "Guide de maintenance",
          )}{" "}
          ↗
        </ExternalLink>
      </div>
    </section>
  );
}

export function PrivacyLink() {
  const { tr } = useLang();
  return (
    <button
      type="button"
      className="airPrivacyLink"
      aria-haspopup="dialog"
      onClick={() =>
        document.querySelector<HTMLDialogElement>("#privacyAir")?.showModal()
      }
    >
      {tr("Soukromí", "Privacy", "Datenschutz", "Privacy", "Confidentialité")}
    </button>
  );
}

export function AirIdentity() {
  const { tr, lang } = useLang();
  const city = tr(
    "Praha 6 – Ruzyně",
    "Prague 6",
    "Prag 6",
    "Praag 6",
    "Prague 6",
  );
  const registration = tr(
    "IČO",
    "Business ID",
    "Registernummer",
    "Registratienummer",
    "N° d’enregistrement",
  );
  return (
    <>
      <div className="airIdentity">
        <div>
          <strong>
            {tr(
              "Provozovatel",
              "Operator",
              "Betreiber",
              "Beheerder",
              "Responsable",
            )}{" "}
            · Jan Linhart
          </strong>
          <br />
          {city}, CZ ·{" "}
          <ExternalLink href="https://ares.gov.cz/ekonomicke-subjekty?ico=75412551">
            {registration} 75412551 ↗
          </ExternalLink>
        </div>
        <div className="airLinks">
          <Email />
          <PrivacyLink />
          <ExternalLink href={repo}>GitHub ↗</ExternalLink>
        </div>
      </div>
      <dialog id="privacyAir" aria-labelledby="privacyAirTitle">
        <header>
          <h2 id="privacyAirTitle">
            {tr(
              "Soukromí ve Veetr Air",
              "Veetr Air privacy",
              "Datenschutz bei Veetr Air",
              "Privacy bij Veetr Air",
              "Confidentialité de Veetr Air",
            )}
          </h2>
          <button
            type="button"
            aria-label={tr("Zavřít", "Close", "Schließen", "Sluiten", "Fermer")}
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
          >
            <X />
          </button>
        </header>
        <p>
          Jan Linhart · {registration} 75412551 · {city}, CZ
          <br />
          <Email />
        </p>
        <p>
          {tr(
            "Měření, názvy pokojů a párovací kódy aplikace neposílá na servery Veetr. Centrála RC3 ukládá historii do vlastní paměti. Prohlížeč si pamatuje jazyk, vzhled, měnu, volbu cookies a soubory aplikace pro použití offline.",
            "The app does not send readings, room names or pairing codes to Veetr servers. RC3 stores history locally. Your browser saves language, theme, currency, cookie choice and app files for offline use.",
            "Die App sendet keine Messwerte, Raumnamen oder Kopplungscodes an Veetr. RC3 speichert den Verlauf lokal. Der Browser speichert Sprache, Design, Währung, Cookie-Auswahl und Dateien für den Offlinebetrieb.",
            "De app stuurt geen metingen, kamernamen of koppelcodes naar Veetr. RC3 bewaart de historie lokaal. Uw browser onthoudt taal, thema, valuta, cookiekeuze en bestanden voor offline gebruik.",
            "L’application n’envoie à Veetr ni mesures, ni noms de pièces, ni codes d’association. RC3 conserve l’historique en local. Le navigateur mémorise langue, thème, devise, choix de cookies et fichiers hors ligne.",
          )}
        </p>
        <p>
          {tr(
            "Formuláře na air.veetr.org používají naši službu Mautic na m.veetr.com. Až po odeslání tam předáme váš e-mail a případnou zprávu. Výsledek se otevře v nové kartě. Služba může použít cookies. Napsat nám můžete i přímo e-mailem bez povolení cookies.",
            "Forms on air.veetr.org use our Mautic service at m.veetr.com. Only when you submit do we send it your email address and any message. The result opens in a new tab. The service may use cookies. You can email us directly without accepting cookies.",
            "Die Formulare auf air.veetr.org nutzen unseren Mautic-Dienst auf m.veetr.com. Erst beim Absenden werden Ihre E-Mail-Adresse und ggf. Ihre Nachricht übermittelt. Das Ergebnis öffnet sich in einem neuen Tab. Der Dienst kann Cookies verwenden. Sie können uns auch ohne Cookies per E-Mail erreichen.",
            "De formulieren op air.veetr.org gebruiken onze Mautic-dienst op m.veetr.com. Pas bij verzending geven we uw e-mailadres en eventueel bericht door. Het resultaat opent in een nieuw tabblad. De dienst kan cookies gebruiken. Rechtstreeks mailen kan zonder cookies.",
            "Les formulaires d’air.veetr.org utilisent notre service Mautic sur m.veetr.com. Votre adresse e-mail et votre éventuel message ne lui sont transmis qu’à l’envoi. Le résultat s’ouvre dans un nouvel onglet. Ce service peut utiliser des cookies. Vous pouvez nous écrire directement sans les accepter.",
          )}
        </p>
        <p>
          {tr(
            "Na dotazy odpovídáme e-mailem. Novinky zasíláme jen po přihlášení. Odmítnutím cookies se z odběru neodhlásíte. Pro odhlášení, přístup k údajům nebo jejich výmaz nám napište.",
            "We answer questions by email and send news only if you subscribe. Refusing cookies does not unsubscribe you. Email us to unsubscribe, access your data or request deletion.",
            "Wir antworten per E-Mail und senden Neuigkeiten nur nach Anmeldung. Cookies abzulehnen beendet kein Abo. Schreiben Sie uns zur Abmeldung, Auskunft oder Löschung.",
            "We beantwoorden vragen per e-mail en sturen alleen nieuws na aanmelding. Cookies weigeren beëindigt uw abonnement niet. Mail ons voor afmelding, inzage of verwijdering.",
            "Nous répondons par e-mail et envoyons des nouvelles uniquement sur inscription. Refuser les cookies ne vous désabonne pas. Écrivez-nous pour vous désabonner, consulter ou effacer vos données.",
          )}
        </p>
        <ExternalLink
          href={
            lang === "cs"
              ? "https://veetr.org/cs/legal/privacy/"
              : "https://veetr.org/legal/privacy/"
          }
        >
          {tr(
            "Obecné zásady Veetr",
            "General Veetr privacy policy",
            "Datenschutzerklärung von Veetr",
            "Privacybeleid van Veetr",
            "Politique de confidentialité de Veetr",
          )}{" "}
          · veetr.org ↗
        </ExternalLink>
      </dialog>
    </>
  );
}
