function Rotor({ x, y, rpm }: { x: number; y: number; rpm: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle
        r="35"
        fill="var(--panel)"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle r="30" fill="currentColor" opacity=".09" />
      <g className="rotor" style={{ animationDuration: 2100 / rpm + "s" }}>
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle})`}
            fill="currentColor"
            d="M-3 -5 Q-16 -23 -6 -27 Q1 -30 11 -24 Q1 -20 3 -5 Z"
          />
        ))}
      </g>
      <circle r="7" stroke="var(--panel)" strokeWidth="2" fill="currentColor" />
    </g>
  );
}

export function AirFlow({ rpm, heating }: { rpm: number[]; heating: boolean }) {
  return (
    <svg className="airFlow" viewBox="0 0 600 180" aria-hidden="true">
      <defs>
        <linearGradient id="incoming">
          <stop offset=".37" stopColor="#1686dc" />
          <stop offset=".63" stopColor="#ee922f" />
        </linearGradient>
        <linearGradient id="outgoing">
          <stop offset=".37" stopColor="#429ccf" />
          <stop offset=".63" stopColor="#e96b26" />
        </linearGradient>
      </defs>
      <rect
        x="213"
        y="6"
        width="174"
        height="168"
        rx="22"
        fill="var(--panel)"
        stroke="var(--line)"
        strokeWidth="3"
      />
      {Array.from({ length: 10 }, (_, i) => (
        <rect
          key={i}
          x={226 + 16 * i}
          y="17"
          width="4"
          height="146"
          rx="2"
          fill="var(--sub)"
          opacity=".18"
        />
      ))}
      {[0, 1].map((i) => {
        const color = i ? "url(#outgoing)" : "url(#incoming)";
        const path = i
          ? "M598 135 H420 C380 135 390 111 345 111 H255 C210 111 220 135 180 135 H2"
          : "M2 45 H180 C220 45 210 69 255 69 H345 C390 69 380 45 420 45 H598";
        return (
          <g key={i} fill="none" stroke={color} strokeLinecap="round">
            <path d={path} strokeWidth="38" opacity=".15" />
            {[-10, 0, 10].map((dy) => (
              <path
                key={dy}
                d={path}
                transform={`translate(0 ${dy})`}
                className="airStream"
                strokeWidth={dy ? 2 : 3}
                opacity={dy ? 0.6 : 1}
                style={{
                  animationDuration: 1200 / rpm[i] + "s",
                  animationDelay: dy ? "-0.3s" : "0s",
                }}
              />
            ))}
            <path
              d={i ? "M40 124 L27 135 L40 146" : "M560 34 L573 45 L560 56"}
              stroke={i ? "#429ccf" : "#ee922f"}
              strokeWidth="5"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
      <g
        className="heatCoil"
        data-active={heating}
        transform="translate(110 45)"
      >
        <rect
          x="-24"
          y="-30"
          width="48"
          height="60"
          rx="10"
          fill="var(--panel)"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M-13 19 V-14 a4.5 4.5 0 0 1 9 0 V14 a4.5 4.5 0 0 0 9 0 V-14 a4.5 4.5 0 0 1 9 0 V19"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
      <g color="var(--blue)">
        <Rotor x={490} y={45} rpm={rpm[0]} />
      </g>
      <g color="var(--extract)">
        <Rotor x={110} y={135} rpm={rpm[1]} />
      </g>
    </svg>
  );
}
