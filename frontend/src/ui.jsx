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
    <span>ДЕНЬ<span className="brand-dot">.</span><small>ПЕРСОНАЛЬНЫЙ КАБИНЕТ</small></span>
  </a>;
}

export function SectionLabel({ number, children }) {
  return <div className="eyebrow"><span className="index">{number}</span><span className="slash">/</span>{children}</div>;
}

export function OrbitArt() {
  return <svg className="orbit" viewBox="0 0 560 390" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="orbit-halo"><stop stopColor="#b7e651" stopOpacity=".28" /><stop offset="1" stopColor="#8fad36" stopOpacity="0" /></radialGradient>
      <linearGradient id="orbit-wire" x1="100" y1="300" x2="412" y2="55" gradientUnits="userSpaceOnUse">
        <stop stopColor="#789039" stopOpacity=".22" /><stop offset=".52" stopColor="#a4c848" /><stop offset="1" stopColor="#e9ffad" />
      </linearGradient>
      <pattern id="orbit-grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M28 0H0V28" stroke="#dcffa7" strokeOpacity=".13" />
      </pattern>
      <radialGradient id="grid-fade"><stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" /></radialGradient>
      <mask id="orbit-mask"><rect width="560" height="390" fill="url(#grid-fade)" /></mask>
    </defs>
    <ellipse cx="288" cy="184" rx="254" ry="176" fill="url(#orbit-halo)" />
    <rect width="560" height="390" fill="url(#orbit-grid)" mask="url(#orbit-mask)" />
    <g stroke="#cbe994" strokeOpacity=".22" strokeDasharray="3 7">
      <circle cx="278" cy="187" r="145" /><circle cx="278" cy="187" r="171" />
      <path d="M81 187h396M278 12v350" />
    </g>
    <g stroke="url(#orbit-wire)" strokeWidth="1.05" transform="rotate(-24 278 187)">
      {Array.from({ length: 28 }, (_, i) =>
        <ellipse key={i} cx={278 + Math.sin(i * Math.PI / 14) * 55} cy={187 + Math.cos(i * Math.PI / 14) * 49}
          rx={103 + 25 * Math.cos(i * Math.PI / 14)} ry={58 + 28 * Math.sin(i * Math.PI / 14)}
          transform={`rotate(${i * 13} 278 187)`} />)}
    </g>
    <g stroke="#e8ffaf" strokeWidth="1.1"><path d="M92 124h16m-8-8v16M387 63h22m-11-11v22M411 297h14m-7-7v14M177 317h10m-5-5v10" /></g>
    <circle cx="147" cy="201" r="3" fill="#e1ff9d" /><circle cx="454" cy="134" r="2" fill="#e1ff9d" />
  </svg>;
}
