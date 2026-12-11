const paths = {
  user: <><circle cx="12" cy="8" r="3" /><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-14 5h2m4 0h2m-8 3h2" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  list: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8 12 3 3 5-6" /></>,
  left: <path d="m15 6-6 6 6 6" />,
  right: <path d="m9 6 6 6-6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  diagonal: <path d="M7 17 17 7M7 7h10v10" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  sliders: <><path d="M4 7h4m4 0h8M4 17h8m4 0h4" /><circle cx="10" cy="7" r="2" /><circle cx="14" cy="17" r="2" /></>,
  refresh: <><path d="M19 11a7 7 0 1 0-1.6 5.2M19 6v5h-5" /></>,
  sparkle: <path d="M12 2c1.4 6.7 3.3 8.6 10 10-6.7 1.4-8.6 3.3-10 10C10.6 15.3 8.7 13.4 2 12c6.7-1.4 8.6-3.3 10-10Z" />,
  moon: <path d="M20 15.1A8.4 8.4 0 0 1 8.9 4a8.6 8.6 0 1 0 11.1 11.1Z" />,
  upvote: <><path d="M7 10v10H4V10zm0 0 4-6a1.7 1.7 0 0 1 3.1 1l-.5 4H19a1.5 1.5 0 0 1 1.5 1.8l-1.3 7a2.6 2.6 0 0 1-2.6 2.2H7" /></>,
  downvote: <path d="M7 14V4H4v10zm0 0 4 6a1.7 1.7 0 0 0 3.1-1l-.5-4H19a1.5 1.5 0 0 0 1.5-1.8l-1.3-7A2.6 2.6 0 0 0 16.6 4H7" />,
  news: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 8h8m-8 4h8m-8 4h5" /></>,
  dice: <><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M8 8h.01M16 16h.01M12 12h.01" strokeWidth="3" /></>,
};

export function Icon({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function Brand() {
  return <a className="brand" href="#home">
    <img src="/favicon.svg" width="34" height="34" alt="" />
    <span>День</span>
  </a>;
}

export function SectionLabel({ children }) {
  return <div className="eyebrow">{children}</div>;
}

export function HeroArt() {
  return <svg className="hero-art" viewBox="0 0 680 520" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="hero-halo">
        <stop stopColor="#828bff" stopOpacity=".5" /><stop offset="1" stopColor="#bcc7ff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="hero-shadow">
        <stop stopColor="#1f2e9b" stopOpacity=".3" /><stop offset="1" stopColor="#5467d2" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ribbon-face" x1="176" y1="65" x2="525" y2="467" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff" /><stop offset=".22" stopColor="#cff3ff" />
        <stop offset=".44" stopColor="#72a9ff" /><stop offset=".62" stopColor="#645edb" />
        <stop offset=".81" stopColor="#a49cff" /><stop offset="1" stopColor="#eae8ff" />
      </linearGradient>
      <linearGradient id="ribbon-depth" x1="202" y1="460" x2="476" y2="82" gradientUnits="userSpaceOnUse">
        <stop stopColor="#a7b3ff" /><stop offset=".35" stopColor="#3738b0" />
        <stop offset=".6" stopColor="#6d9cff" /><stop offset="1" stopColor="#e8ffff" />
      </linearGradient>
      <linearGradient id="ribbon-light" x1="180" y1="66" x2="555" y2="449" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff" stopOpacity=".94" /><stop offset=".51" stopColor="#f5fbff" stopOpacity=".7" />
        <stop offset="1" stopColor="#c9bcff" stopOpacity=".5" />
      </linearGradient>
    </defs>
    <ellipse cx="361" cy="249" rx="308" ry="241" fill="url(#hero-halo)" />
    <ellipse cx="372" cy="443" rx="244" ry="71" fill="url(#hero-shadow)" />
    <path d="M112 233C127 127 280 60 428 65c108 4 192 53 198 127 12 128-115 253-272 273-143 18-249-49-246-151 1-29 12-55 27-75l45 44c-11 38 25 79 90 91 103 20 223-43 267-120 38-65-5-109-86-115-115-8-222 47-258 116Z"
      fill="url(#ribbon-depth)" />
    <path d="M110 245c27-107 173-195 321-188 112 6 191 52 192 127 4 110-123 222-275 249-136 24-244-42-237-136 2-23 11-43 24-61l48 35c-11 39 22 75 84 85 105 18 219-49 256-116 32-59-5-95-74-97-101-4-208 51-252 123Z"
      fill="url(#ribbon-face)" stroke="url(#ribbon-light)" strokeWidth="1.6" />
    <path d="M167 276c13-41 65-85 122-111 58-26 113-35 161-30 55 5 88 25 91 59M136 284c-15 58 31 109 106 124 117 23 244-25 328-121"
      stroke="url(#ribbon-light)" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M179 86c76-42 156-59 214-48 61 12 87 49 69 88-19 46-90 91-177 116-89 25-181 20-204-30-18-36 24-88 98-126Zm15 31c-48 27-73 59-62 78 14 25 73 26 135 9 66-19 126-56 140-84 12-24-9-44-48-47-51-4-112 14-165 44Z"
      fill="url(#ribbon-face)" fillRule="evenodd" stroke="url(#ribbon-light)" strokeWidth="1.2" opacity=".84" />
  </svg>;
}
