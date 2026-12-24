import { useTheme } from "./ThemeToggle";
import { useState } from "react";

const chips = [
  { angle: -52, tone: "#2fc7b6", icon: <path d="M0-11C1.7-3 3-1.7 11 0 3 1.7 1.7 3 0 11-1.7 3-3 1.7-11 0-3-1.7-1.7-3 0-11Z" /> },
  { angle: 38, tone: "#45a9bd", icon: <><rect x="-12" y="-8" width="16" height="16" rx="4" /><path d="m4-2 8-5V7L4 2Z" /></> },
  { angle: 128, tone: "#e58a6b", icon: <path d="M0 10C-16 0-10-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 10-11 16 0 0 10Z" /> },
  { angle: 218, tone: "#5cc98f", icon: <><rect x="-12" y="-6" width="24" height="17" rx="4" /><path d="M-5-6v-2a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2M-12 1Q0 6 12 1" /></> },
];
const sparks = [[92, 96, 1], [520, 150, .75], [66, 402, .7], [488, 500, 1], [300, 26, .6]];

/** The app installing on a phone: the arrow drops in, the ring fills and the logo lights up.
    Without animation it rests on the finished frame. */
export function DownloadArt() {
  const lavender = useTheme() === "lavender";
  const [paused, setPaused] = useState(false);
  return (
    <div className={paused ? "dl-art is-paused" : "dl-art"}>
      <div className="dl-stage" aria-hidden="true">
        <svg viewBox="0 0 600 600">
          <defs>
            <linearGradient id="dl-pastel">
              <stop stopColor="#ffd0a2" /><stop offset=".333" stopColor="#f8a1bc" />
              <stop offset=".667" stopColor="#f5b0d9" /><stop offset="1" stopColor="#c3a8f0" />
            </linearGradient>
            <radialGradient id="dl-glow"><stop offset="0" stopColor="var(--walk-glow)" /><stop offset="1" stopColor="var(--walk-glow)" stopOpacity="0" /></radialGradient>
            <linearGradient id="dl-screen" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor={lavender ? "#67479b" : "#13665c"} /><stop offset=".6" stopColor={lavender ? "#392453" : "#082522"} /><stop offset="1" stopColor={lavender ? "#281e3d" : "#061412"} /></linearGradient>
            <linearGradient id="dl-frame" x1="0" x2="1" y2="1"><stop offset="0" stopColor={lavender ? "#e2d9f3" : "#a9cfc6"} /><stop offset=".5" stopColor={lavender ? "#625775" : "#3f665e"} /><stop offset="1" stopColor={lavender ? "#a492c3" : "#93bdb3"} /></linearGradient>
            <clipPath id="dl-clip"><rect x="207" y="87" width="186" height="406" rx="32" /></clipPath>
          </defs>
          <circle cx="300" cy="300" r="290" fill="url(#dl-glow)" opacity=".75" />
          <circle className="dl-orbit" cx="300" cy="300" r="250" />
          <circle className="dl-orbit is-inner" cx="300" cy="300" r="190" />
          {sparks.map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path className="dl-spark" style={{ animationDelay: `${i * -.7}s` }} d="M0-15C2-4 4-2 15 0 4 2 2 4 0 15-2 4-4 2-15 0-4-2-2-4 0-15Z" />
            </g>
          ))}

          <g className="dl-phone">
            <rect x="198" y="78" width="204" height="424" rx="41" fill="url(#dl-frame)" />
            <rect x="203" y="83" width="194" height="414" rx="36" fill="#030908" />
            <rect x="207" y="87" width="186" height="406" rx="32" fill="url(#dl-screen)" />
            <rect x="270" y="98" width="60" height="16" rx="8" fill="#030908" />
            <g clipPath="url(#dl-clip)">
              <circle className="dl-wave" cx="300" cy="245" r="74" />
              <path className="dl-drop" d="M300 128v34m-14-13 14 14 14-14" />
            </g>
            <circle className="dl-track" cx="300" cy="245" r="70" />
            <circle className="dl-ring" cx="300" cy="245" r="70" pathLength="1" transform="rotate(-90 300 245)" />
            <text className="dl-name" x="300" y="357">CollabSkool</text>
            <text className="dl-wait" x="300" y="381">Installing…</text>
            <text className="dl-ready" x="300" y="381">Ready to collab</text>
            <g className="dl-open">
              <rect x="240" y="408" width="120" height="42" rx="21" fill={lavender ? "#d5c2ff" : "#6fe3d1"} />
              <text x="300" y="434">Open</text>
            </g>
          </g>

          <g className="dl-spin">
            {chips.map(({ angle, tone, icon }) => (
              <g key={angle} transform={`rotate(${angle} 300 300) translate(550 300) rotate(${-angle})`}>
                <g className="dl-upright">
                  <rect className="dl-chip" x="-31" y="-31" width="62" height="62" rx="19" fill={lavender ? "url(#dl-pastel)" : tone} />
                  <g className="dl-icon">{icon}</g>
                </g>
              </g>
            ))}
          </g>

          <g transform="translate(-22 -26)"><g className="dl-card dl-chat">
            <rect x="80" y="196" width="168" height="66" rx="20" />
            <circle cx="112" cy="229" r="14" fill={lavender ? "#f5b0d9" : "#2fc7b6"} />
            <path className="dl-tick" d="m106 229 4 5 8-9" />
            <text x="136" y="225">Brief accepted</text>
            <rect className="dl-line" x="136" y="235" width="62" height="7" rx="3.5" />
          </g></g>
          <g transform="translate(20 38)"><g className="dl-card dl-reel">
            <rect x="366" y="318" width="112" height="140" rx="20" />
            <image href="/editorial/fashion.webp" x="374" y="326" width="96" height="124" preserveAspectRatio="xMidYMin slice" clipPath="inset(0 round 14px)" />
            <circle cx="422" cy="388" r="20" fill="#fff" />
            <path d="m416 378 16 10-16 10Z" fill={lavender ? "#67479b" : "#0b6b61"} />
          </g></g>
          <g className="dl-card dl-coin">
            <circle cx="404" cy="150" r="31" />
            <circle className="dl-rim" cx="404" cy="150" r="23" />
            <text x="404" y="160">₹</text>
          </g>
        </svg>
        <div className="dl-logo"><img src={lavender ? "/brand/logo-mark-lavender.svg" : "/brand/logo-mark.svg"} alt="" width="220" height="110" /></div>
      </div>
      <button type="button" className="reel-pause dl-pause" onClick={() => setPaused(p => !p)}
        aria-label={paused ? "Play the animation" : "Pause the animation"}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
          {paused ? <path d="M8 5v14l11-7Z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
        </svg>
      </button>
    </div>
  );
}
