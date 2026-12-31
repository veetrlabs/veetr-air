import { useEffect, useRef, useState } from "react";
import { ScanLine, CircleCheck } from "lucide-react";
import { useLang } from "../pwa/language";
import "./scan-preview.css";

// Decorative pattern with finder marks, never a device's pairing payload.
const dots = Array.from({ length: 441 }, (_, i) => {
  const x = i % 21,
    y = Math.floor(i / 21);
  if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) return "";
  return Math.sin(i * 78.23 + i * i) > 0 ? `M${x} ${y}h1v1h-1z` : "";
}).join("");

export function ScanPreview() {
  const { tr } = useLang();
  const figure = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!figure.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, []);
  return (
    <figure
      ref={figure}
      className={visible ? "scanPreview scanning" : "scanPreview"}
    >
      <figcaption>
        <ScanLine size={18} />
        {tr(
          "Načíst QR kód",
          "Scan QR code",
          "QR-Code scannen",
          "QR-code scannen",
          "Scanner le QR code",
        )}
        <small>{tr("Ukázka", "Demo", "Demo", "Demo", "Démo")}</small>
      </figcaption>
      <div
        className="scanview"
        role="img"
        aria-label={tr(
          "Ukázkový QR kód ze štítku čidla uprostřed rámečku kamery.",
          "A sample QR code on the sensor label centered in the camera frame.",
          "Beispiel für einen QR-Code auf dem Sensoretikett in der Mitte des Kamerabilds.",
          "Voorbeeld van een QR-code op het sensoretiket midden in het camerabeeld.",
          "Exemple de QR code sur l’étiquette du capteur au centre de l’image.",
        )}
      >
        <svg viewBox="0 0 360 204" aria-hidden="true">
          <defs>
            <linearGradient id="sensorSurface" x2="0.85" y2="1">
              <stop stopColor="#fff" />
              <stop offset=".68" stopColor="#dce4ec" />
              <stop offset="1" stopColor="#a1adbe" />
            </linearGradient>
            <linearGradient id="sensorKey" x2="0" y2="1">
              <stop stopColor="white" />
              <stop offset="1" stopColor="#cbd3dd" />
            </linearGradient>
          </defs>
          <g transform="rotate(-7 180 102)">
            <rect
              x="22"
              y="-62"
              width="370"
              height="310"
              rx="35"
              fill="url(#sensorSurface)"
              stroke="#aab4be"
              strokeWidth="5"
            />
            <rect
              x="50"
              y="-36"
              width="24"
              height="265"
              rx="12"
              fill="#b9c3cf"
              stroke="#fff"
            />
            {[122, 182, 242, 302].map((x, i) => (
              <g key={x}>
                <circle cx={x} cy="23" r="18" fill="#8894a0" />
                <circle cx={x} cy="21" r="16" fill="url(#sensorKey)" />
                <text
                  x={x}
                  y="28"
                  fontSize="21"
                  textAnchor="middle"
                  fill="#526075"
                >
                  {["○", "☼", "◷", "+"][i]}
                </text>
              </g>
            ))}
            <rect
              x="135"
              y="58"
              width="208"
              height="88"
              rx="10"
              stroke="#526075"
              strokeWidth="2"
              fill="#fafbfc"
            />
            <g transform="translate(148.5 70.5) scale(3)" fill="#152437">
              <path d={dots} />
              {[
                [0, 0],
                [14, 0],
                [0, 14],
              ].map(([x, y]) => (
                <path
                  key={x + "-" + y}
                  transform={`translate(${x} ${y})`}
                  fillRule="evenodd"
                  d="M0 0h7v7H0zM1 1h5v5H1zM2 2h3v3H2z"
                />
              ))}
            </g>
            <text x="243" y="101" fontSize="23" fontWeight="600" fill="#142437">
              matter
            </text>
            <text x="243" y="121" fontSize="12" fill="#142437">
              ••••-•••-••••
            </text>
            <path
              d="M127 166h186m-156 10h120"
              stroke="#8995a0"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        </svg>
        <i />
      </div>
      <div className="scanResult">
        <CircleCheck size={17} />
        {tr(
          "Kód Matter rozpoznán",
          "Matter code detected",
          "Matter-Code erkannt",
          "Matter-code gevonden",
          "Code Matter détecté",
        )}
      </div>
    </figure>
  );
}
