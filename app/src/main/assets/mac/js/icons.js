/* ==========================================================================
   ABC macOS — icons.js
   Hand-drawn SVG icon set: macOS-style app icons, files and system glyphs.
   ========================================================================== */
const Icons = (() => {
  const MESES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

  /* ------------------------------------------------------------ glyphs */

  const SYM = {
    search: '<circle cx="10.5" cy="10.5" r="6.6"/><path d="M15.6 15.6L21 21"/>',
    xmark: '<path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/>',
    plus: '<path d="M12 5.2v13.6M5.2 12h13.6"/>',
    minus: '<path d="M5.2 12h13.6"/>',
    check: '<path d="M5 12.8l4.6 4.6L19.2 7.2"/>',
    chevronLeft: '<path d="M14.8 5.4L8.2 12l6.6 6.6"/>',
    chevronRight: '<path d="M9.2 5.4L15.8 12l-6.6 6.6"/>',
    chevronUp: '<path d="M5.4 14.8L12 8.2l6.6 6.6"/>',
    chevronDown: '<path d="M5.4 9.2L12 15.8l6.6-6.6"/>',
    arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    arrowUpRight: '<path d="M7 17L17 7M8.5 7H17v8.5"/>',
    refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.48-6.01"/><path d="M18.6 2.4v4.3h-4.3"/>',
    download: '<path d="M12 3.5v11.5M7 10.5l5 5 5-5M4.5 19.5h15"/>',
    upload: '<path d="M12 20.5V9M7 13.5l5-5 5 5M4.5 4.5h15"/>',
    trash: '<path d="M4 6.8h16M9.2 6.8V4.6h5.6v2.2M6.6 6.8l.9 13.1h9l.9-13.1M10.2 10.8v5.6M13.8 10.8v5.6"/>',
    folder: '<path d="M3 7.2a2 2 0 0 1 2-2h4.8l2.1 2.5H19a2 2 0 0 1 2 2v7.6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    doc: '<path d="M6.5 3.2h7.6l4 4v13.6h-11.6z"/><path d="M14 3.4v4h3.9"/>',
    image: '<rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.4"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="M3.8 17l4.8-4.6 3.6 3.4 3-2.6 4.8 4.2"/>',
    music: '<path d="M9.2 18.2V6.2l9-1.8v11.8"/><circle cx="6.6" cy="18.4" r="2.6"/><circle cx="15.6" cy="16.4" r="2.6"/>',
    calendar: '<rect x="3.4" y="5" width="17.2" height="15.6" rx="2.6"/><path d="M3.6 9.6h16.8M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.3 14.2a1.6 1.6 0 0 0 .32 1.76l.06.06a1.94 1.94 0 1 1-2.74 2.74l-.06-.06a1.6 1.6 0 0 0-1.76-.32 1.6 1.6 0 0 0-.97 1.46V20a1.94 1.94 0 1 1-3.88 0v-.1a1.6 1.6 0 0 0-1.05-1.46 1.6 1.6 0 0 0-1.76.32l-.06.06a1.94 1.94 0 1 1-2.74-2.74l.06-.06a1.6 1.6 0 0 0 .32-1.76 1.6 1.6 0 0 0-1.46-.97H4a1.94 1.94 0 1 1 0-3.88h.1a1.6 1.6 0 0 0 1.46-1.05 1.6 1.6 0 0 0-.32-1.76l-.06-.06A1.94 1.94 0 1 1 7.92 4.7l.06.06a1.6 1.6 0 0 0 1.76.32h.08a1.6 1.6 0 0 0 .97-1.46V3.5a1.94 1.94 0 1 1 3.88 0v.1a1.6 1.6 0 0 0 .97 1.46 1.6 1.6 0 0 0 1.76-.32l.06-.06a1.94 1.94 0 1 1 2.74 2.74l-.06.06a1.6 1.6 0 0 0-.32 1.76v.08a1.6 1.6 0 0 0 1.46.97h.1a1.94 1.94 0 1 1 0 3.88h-.1a1.6 1.6 0 0 0-1.46.97z"/>',
    user: '<circle cx="12" cy="8.2" r="4"/><path d="M4.5 20.2c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/>',
    lock: '<rect x="5" y="10.4" width="14" height="10.4" rx="2.6"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8"/>',
    key: '<circle cx="8" cy="15.6" r="4.2"/><path d="M11 12.8L19.6 4.2M16 7.8l2.6 2.6M13.6 10.2l2 2"/>',
    info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.6"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/>',
    shield: '<path d="M12 3.2l7.6 2.9v5.4c0 4.6-3.1 8.1-7.6 9.4-4.5-1.3-7.6-4.8-7.6-9.4V6.1z"/><path d="M8.8 12.1l2.3 2.3 4.2-4.4"/>',
    copy: '<rect x="8.4" y="8.4" width="11.4" height="11.4" rx="2.4"/><path d="M15.6 8.4V6.6a2.4 2.4 0 0 0-2.4-2.4H6.6a2.4 2.4 0 0 0-2.4 2.4v6.6a2.4 2.4 0 0 0 2.4 2.4h1.8"/>',
    ellipsis: '<circle cx="5.4" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18.6" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    sidebar: '<rect x="3.2" y="4.4" width="17.6" height="15.2" rx="2.6"/><path d="M9.2 4.6v14.8"/>',
    grid: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.6"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.6"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.6"/>',
    list: '<path d="M8.4 6.4h11.6M8.4 12h11.6M8.4 17.6h11.6"/><circle cx="4.4" cy="6.4" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.4" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="4.4" cy="17.6" r="1.2" fill="currentColor" stroke="none"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5.4 5.4L7 7M17 17l1.6 1.6M18.6 5.4L17 7M7 17l-1.6 1.6"/>',
    moon: '<path d="M20 14.2A8.4 8.4 0 0 1 9.8 4a8.6 8.6 0 1 0 10.2 10.2z"/>',
    display: '<rect x="2.8" y="4.4" width="18.4" height="12.6" rx="2.2"/><path d="M8.6 20h6.8M12 17.2V20"/>',
    volume: '<path d="M4 9.6h3.4L12 5.6v12.8l-4.6-4H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/>',
    brightness: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6"/>',
    wifi: '<path d="M2.8 9.2a13.6 13.6 0 0 1 18.4 0"/><path d="M6 12.6a9.1 9.1 0 0 1 12 0"/><path d="M9.2 16a4.4 4.4 0 0 1 5.6 0"/><circle cx="12" cy="19.2" r="1.4" fill="currentColor" stroke="none"/>',
    wifiOff: '<path d="M2.8 9.2a13.6 13.6 0 0 1 4.4-2.6M11 6.2a13.6 13.6 0 0 1 10.2 3M6 12.6a9.1 9.1 0 0 1 2.8-1.9M13.4 11a9 9 0 0 1 4.6 1.6M9.2 16a4.4 4.4 0 0 1 5.6 0M3 3l18 18"/><circle cx="12" cy="19.2" r="1.4" fill="currentColor" stroke="none"/>',
    bluetooth: '<path d="M7.4 7.6L16.6 16.4 12 21V3l4.6 4.6L7.4 16.4"/>',
    airdrop: '<path d="M12 3.2a9 9 0 0 0-9 9"/><path d="M12 7a5.2 5.2 0 0 0-5.2 5.2"/><circle cx="12" cy="16.4" r="2.2"/><path d="M21 12.2a9 9 0 0 0-9-9"/><path d="M17.2 12.2A5.2 5.2 0 0 0 12 7"/>',
    airplane: '<path d="M10.4 3.6a1.6 1.6 0 0 1 3.2 0v5.8l7 4.2v2.2l-7-2.2v4l2.4 1.8v1.6L12 19.8l-4 1.2v-1.6l2.4-1.8v-4l-7 2.2v-2.2l7-4.2z"/>',
    hotspot: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 5.4a9.4 9.4 0 0 0 0 13.2M18.6 5.4a9.4 9.4 0 0 1 0 13.2"/>',
    power: '<path d="M12 3.4v8.2"/><path d="M7.2 6.4a7.6 7.6 0 1 0 9.6 0"/>',
    restart: '<path d="M20.4 12a8.4 8.4 0 1 1-2.46-5.94"/><path d="M18.4 2.6v4.2h-4.2"/>',
    sleep: '<path d="M19.4 14.6A8 8 0 0 1 9.4 4.6a8.2 8.2 0 1 0 10 10z"/>',
    logout: '<path d="M10 4.6H6.4a2 2 0 0 0-2 2v10.8a2 2 0 0 0 2 2H10"/><path d="M15 8.2L18.8 12 15 15.8M9 12h9.6"/>',
    disk: '<rect x="3.4" y="5.6" width="17.2" height="12.8" rx="3"/><circle cx="17" cy="14.4" r="1.2" fill="currentColor" stroke="none"/><path d="M3.8 11.2h16.4"/>',
    cpu: '<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2.2"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="1"/><path d="M9.4 3.2v3.2M14.6 3.2v3.2M9.4 17.6v3.2M14.6 17.6v3.2M3.2 9.4h3.2M3.2 14.6h3.2M17.6 9.4h3.2M17.6 14.6h3.2"/>',
    memory: '<rect x="2.8" y="7.2" width="18.4" height="9.6" rx="1.8"/><path d="M6.4 10v4M9.6 10v4M12.8 10v4M16 10v4M6 16.8V20M10 16.8V20M14 16.8V20M18 16.8V20"/>',
    harddrive: '<rect x="3" y="4.6" width="18" height="14.8" rx="3"/><circle cx="16.6" cy="16.2" r="1.1" fill="currentColor" stroke="none"/><path d="M6.4 9.4h6"/>',
    globe: '<circle cx="12" cy="12" r="8.8"/><path d="M3.4 12h17.2M12 3.2c2.6 2.6 3.8 5.6 3.8 8.8s-1.2 6.2-3.8 8.8c-2.6-2.6-3.8-5.6-3.8-8.8s1.2-6.2 3.8-8.8z"/>',
    link: '<path d="M10 14a4.4 4.4 0 0 0 6.2 0l2.8-2.8a4.4 4.4 0 0 0-6.2-6.2L11.4 6.4"/><path d="M14 10a4.4 4.4 0 0 0-6.2 0L5 12.8a4.4 4.4 0 0 0 6.2 6.2l1.4-1.4"/>',
    bell: '<path d="M6.2 17.2V11a5.8 5.8 0 0 1 11.6 0v6.2l1.6 1.6H4.6z"/><path d="M10 20.4a2.2 2.2 0 0 0 4 0"/>',
    tag: '<path d="M3.6 11.2V4.6a1 1 0 0 1 1-1h6.6l9.2 9.2a1.4 1.4 0 0 1 0 2l-6.6 6.6a1.4 1.4 0 0 1-2 0z"/><circle cx="7.8" cy="7.8" r="1.4" fill="currentColor" stroke="none"/>',
    star: '<path d="M12 3.4l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.8l6.1-.9z"/>',
    heart: '<path d="M12 20.2S4 15.4 4 9.8a4.4 4.4 0 0 1 8-2.6 4.4 4.4 0 0 1 8 2.6c0 5.6-8 10.4-8 10.4z"/>',
    eye: '<path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="2.8"/>',
    text: '<path d="M5 6.4h14M12 6.4v12M8.6 18.4h6.8"/>',
    terminal: '<path d="M4.6 7l4.8 5-4.8 5M11.4 17.4h8"/>',
    sort: '<path d="M7 4.6v14.8M3.6 8L7 4.6 10.4 8M17 19.4V4.6M13.6 16L17 19.4 20.4 16"/>',
    home: '<path d="M3.6 11.2L12 4l8.4 7.2"/><path d="M5.8 9.8v9.6h12.4V9.8"/>',
    desktop: '<rect x="2.8" y="4.6" width="18.4" height="12" rx="2.2"/><path d="M8.6 20h6.8M12 16.8V20"/>',
    downloadCircle: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.4v8M8.4 12l3.6 3.6L15.6 12"/>',
    restore: '<path d="M3.6 12a8.4 8.4 0 1 0 2.46-5.94"/><path d="M5.6 2.6v4.2h4.2"/>',
    paintbrush: '<path d="M18.6 3.6l1.8 1.8-8.8 8.8-1.8-1.8z"/><path d="M9.2 12.8c-1.8 0-3.4 1.4-3.4 3.6 0 1.6-1.4 2.6-2.6 2.8 1 1 2.4 1.6 3.8 1.6 2.8 0 4.6-1.8 4.6-4.2"/>',
    scissors: '<circle cx="6.4" cy="6.6" r="2.6"/><circle cx="6.4" cy="17.4" r="2.6"/><path d="M8.6 8.2L20 17M8.6 15.8L20 7"/>',
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-6.6 6.6M4 20l6.6-6.6"/>',
    checkCircle: '<circle cx="12" cy="12" r="8.8"/><path d="M8.2 12.2l2.6 2.6 5-5.2"/>',
    infoCircle: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.4"/><circle cx="12" cy="7.9" r=".9" fill="currentColor" stroke="none"/>',
    xCircle: '<circle cx="12" cy="12" r="8.8"/><path d="M9 9l6 6M15 9l-6 6"/>',
    play: '<path d="M7.5 4.8v14.4L19.4 12z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6.4" y="4.8" width="4" height="14.4" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.6" y="4.8" width="4" height="14.4" rx="1.2" fill="currentColor" stroke="none"/>',
    prev: '<path d="M6.4 5.2v13.6"/><path d="M19 5.4v13.2L8.6 12z" fill="currentColor" stroke="none"/>',
    next: '<path d="M17.6 5.2v13.6"/><path d="M5 5.4v13.2L15.4 12z" fill="currentColor" stroke="none"/>',
    loop: '<path d="M4.4 11.4V9.6a2.8 2.8 0 0 1 2.8-2.8h10.2"/><path d="M14.8 3.8l3 3-3 3"/><path d="M19.6 12.6v1.8a2.8 2.8 0 0 1-2.8 2.8H6.6"/><path d="M9.2 20.2l-3-3 3-3"/>',
    shuffle: '<path d="M3.6 7h3.2c4.6 0 6.4 10 10.6 10h3"/><path d="M17.4 14l3 3-3 3"/><path d="M3.6 17h3.2c1.6 0 2.8-1.2 3.8-2.8"/><path d="M13.6 8.4c.8-.9 1.9-1.4 3.2-1.4h1.6"/><path d="M17.4 4l3 3-3 3"/>',
    external: '<path d="M13.4 5.2h5.4v5.4"/><path d="M18.8 5.2L11 13"/><path d="M10 6.6H6.4a1.8 1.8 0 0 0-1.8 1.8v9.2a1.8 1.8 0 0 0 1.8 1.8h9.2a1.8 1.8 0 0 0 1.8-1.8V14"/>',
  };

  function sym(name, cls = '', strokeWidth) {
    const body = SYM[name];
    if (!body) return '';
    const sw = strokeWidth ? ` stroke-width="${strokeWidth}"` : '';
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"${sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------------------------------------------ special glyphs */

  const APPLE_PATH = 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701';

  function apple(cls = '') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${APPLE_PATH}"/></svg>`;
  }

  let _pn = 0;
  function pencil(cls = '') {
    /* unique gradient ids: duplicate ids inside hidden panes (display:none) break the paint server */
    const k = 'pn' + (++_pn);
    return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="${k}b" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFB020"/><stop offset=".55" stop-color="#FFC53D"/><stop offset="1" stop-color="#FF9500"/></linearGradient>
        <linearGradient id="${k}e" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF5C7A"/><stop offset="1" stop-color="#FF2D55"/></linearGradient>
        <linearGradient id="${k}t" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFE7C2"/><stop offset="1" stop-color="#F7C98B"/></linearGradient>
      </defs>
      <path d="M3 21l.9-4.4 3.5 3.5z" fill="#3A3A3C"/>
      <path d="M3.9 16.6l1.1-1.1 3.5 3.5-1.1 1.1-3.5-3.5z" fill="url(#${k}t)"/>
      <path d="M5 15.5L15.6 4.9l3.5 3.5L8.5 19z" fill="url(#${k}b)"/>
      <path d="M15.6 4.9l1.9-1.9a1.2 1.2 0 0 1 1.7 0l1.8 1.8a1.2 1.2 0 0 1 0 1.7l-1.9 1.9z" fill="url(#${k}e)"/>
      <path d="M5 15.5L15.6 4.9l.9.9L5.9 16.4z" fill="rgba(255,255,255,.38)"/>
      <path d="M16.4 5.7l1.9 1.9" stroke="rgba(0,0,0,.18)" stroke-width=".8"/>
    </svg>`;
  }
  function battery(level, charging) {
    const w = Math.max(0.8, Math.min(1, level) * 17.4);
    const low = level <= 0.2 && !charging;
    return `<svg class="bat" viewBox="0 0 27 13" aria-hidden="true">
      <rect x=".7" y=".7" width="22.6" height="11.6" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1.1"/>
      <rect x="2.4" y="2.4" width="${w.toFixed(2)}" height="8.2" rx="2" fill="${low ? '#ff453a' : 'currentColor'}"/>
      <path d="M24.8 4.4v4.2c.9-.3 1.4-1.1 1.4-2.1s-.5-1.8-1.4-2.1z" fill="currentColor" fill-opacity=".5"/>
      ${charging ? '<path class="bat-bolt" d="M12.6 1.8l-3.4 5.2h2.6l-1 4.2 3.6-5.4h-2.7z" fill="#0b0b0d" stroke="#fff" stroke-width=".7" stroke-linejoin="round"/>' : ''}
    </svg>`;
  }

  /* ------------------------------------------------------------ app icons (100x100) */

  function wrap(inner, extra = '') {
    return `<svg class="icon" viewBox="0 0 100 100" ${extra} aria-hidden="true">${inner}</svg>`;
  }

  const defs = {};

  defs.finder = `
    <defs>
      <linearGradient id="fi-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#57C7F8"/><stop offset="1" stop-color="#1E8FE8"/></linearGradient>
      <linearGradient id="fi-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B9BF2"/><stop offset="1" stop-color="#0B5FC4"/></linearGradient>
      <clipPath id="fi-c"><rect width="100" height="100" rx="23"/></clipPath>
    </defs>
    <g clip-path="url(#fi-c)">
      <rect width="100" height="100" fill="url(#fi-l)"/>
      <path d="M53 0 H100 V100 H53 C47 72 47 28 53 0 Z" fill="url(#fi-r)"/>
      <rect x="29" y="27" width="5.4" height="17" rx="2.7" fill="#fff"/>
      <rect x="65.6" y="27" width="5.4" height="17" rx="2.7" fill="#fff"/>
      <path d="M27 60 C39 76 61 76 73 60" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/>
    </g>`;

  defs.launchpad = `
    <defs><linearGradient id="lp-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F4F7"/><stop offset="1" stop-color="#C9C9D0"/></linearGradient></defs>
    <rect width="100" height="100" rx="23" fill="url(#lp-bg)"/>
    ${[['#FF5F57', '#FF9F0A', '#FFD60A'], ['#30D158', '#32ADE6', '#0A84FF'], ['#5856D6', '#AF52DE', '#FF375F']].map((row, r) => row.map((c, k) => `<rect x="${18.5 + k * 23}" y="${18.5 + r * 23}" width="17" height="17" rx="4.8" fill="${c}"/>`).join('')).join('')}`;

  defs.terminal = `
    <defs>
      <linearGradient id="tm-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3A3E"/><stop offset=".3" stop-color="#1E1E21"/><stop offset="1" stop-color="#0E0E10"/></linearGradient>
      <linearGradient id="tm-tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5A60"/><stop offset="1" stop-color="#3C3C41"/></linearGradient>
      <clipPath id="tm-c"><rect width="100" height="100" rx="23"/></clipPath>
    </defs>
    <g clip-path="url(#tm-c)">
      <rect width="100" height="100" fill="url(#tm-bg)"/>
      <rect width="100" height="23" fill="url(#tm-tb)"/>
      <circle cx="14" cy="11.5" r="3.1" fill="#FF5F57"/><circle cx="25" cy="11.5" r="3.1" fill="#FEBC2E"/><circle cx="36" cy="11.5" r="3.1" fill="#28C840"/>
      <text x="13" y="76" font-family="JetBrains Mono, monospace" font-weight="700" font-size="44" fill="#F5F5F7">&gt;_</text>
      <rect x="70" y="46" width="9" height="30" rx="2" fill="#F5F5F7" opacity=".9"/>
    </g>`;

  defs.notes = `
    <defs>
      <linearGradient id="nt-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#ECECEF"/></linearGradient>
      <linearGradient id="nt-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE14D"/><stop offset="1" stop-color="#FFC400"/></linearGradient>
      <clipPath id="nt-c"><rect width="100" height="100" rx="23"/></clipPath>
    </defs>
    <g clip-path="url(#nt-c)">
      <rect width="100" height="100" fill="url(#nt-bg)"/>
      <rect width="100" height="27" fill="url(#nt-top)"/>
      <rect x="16" y="40" width="68" height="4.6" rx="2.3" fill="#D4D4D9"/>
      <rect x="16" y="53" width="68" height="4.6" rx="2.3" fill="#D4D4D9"/>
      <rect x="16" y="66" width="68" height="4.6" rx="2.3" fill="#D4D4D9"/>
      <rect x="16" y="79" width="42" height="4.6" rx="2.3" fill="#D4D4D9"/>
    </g>`;

  defs.calculator = `
    <defs>
      <linearGradient id="cl-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3A3D"/><stop offset="1" stop-color="#1F1F21"/></linearGradient>
      <linearGradient id="cl-or" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB340"/><stop offset="1" stop-color="#FF9500"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="23" fill="url(#cl-bg)"/>
    <rect x="13" y="11" width="74" height="17" rx="4" fill="rgba(255,255,255,.10)"/>
    <text x="81" y="24.5" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="12" fill="#fff">0</text>
    ${[0, 1, 2].map(r => [0, 1, 2].map(k => `<rect x="${13 + k * 19}" y="${33 + r * 14.5}" width="15.5" height="11.5" rx="3.4" fill="#5B5B60"/>`).join('')).join('')}
    <rect x="13" y="76.5" width="34.5" height="11.5" rx="3.4" fill="#5B5B60"/>
    <rect x="51" y="76.5" width="15.5" height="11.5" rx="3.4" fill="#5B5B60"/>
    ${[0, 1, 2].map(r => `<rect x="70" y="${33 + r * 14.5}" width="15.5" height="11.5" rx="3.4" fill="url(#cl-or)"/>`).join('')}
    <rect x="70" y="76.5" width="15.5" height="11.5" rx="3.4" fill="url(#cl-or)"/>`;

  function calendarIcon() {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    return wrap(`
      <defs>
        <linearGradient id="ca-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDEDF0"/></linearGradient>
        <linearGradient id="ca-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF5B5B"/><stop offset="1" stop-color="#E8282E"/></linearGradient>
        <clipPath id="ca-c"><rect width="100" height="100" rx="23"/></clipPath>
      </defs>
      <g clip-path="url(#ca-c)">
        <rect width="100" height="100" fill="url(#ca-bg)"/>
        <rect width="100" height="27" fill="url(#ca-red)"/>
        <text x="50" y="19.5" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="15" letter-spacing="1.2" fill="#fff">${MESES[d.getMonth()]}</text>
        <text x="50" y="79" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="46" letter-spacing="-2" fill="#1D1D1F">${day}</text>
      </g>`);
  }

  defs.music = `
    <defs>
      <linearGradient id="mu-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5E7A"/><stop offset=".55" stop-color="#FA2A55"/><stop offset="1" stop-color="#E0153C"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="23" fill="url(#mu-bg)"/>
    <path d="M39 67V25l27-5.4v42" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M39 34l27-5.4" stroke="#fff" stroke-width="6.4" stroke-linecap="round"/>
    <ellipse cx="31.6" cy="68" rx="10.6" ry="8.4" transform="rotate(-14 31.6 68)" fill="#fff"/>
    <ellipse cx="58.6" cy="62.6" rx="10.6" ry="8.4" transform="rotate(-14 58.6 62.6)" fill="#fff"/>`;

  defs.photos = `
    <defs>
      <linearGradient id="ph-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDEDF0"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="23" fill="url(#ph-bg)"/>
    ${['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#32ADE6', '#007AFF', '#AF52DE'].map((c, i) => `<g transform="rotate(${i * 45} 50 50)"><ellipse cx="50" cy="27.5" rx="12.5" ry="9" fill="${c}" opacity=".86"/></g>`).join('')}
    <circle cx="50" cy="50" r="7" fill="#fff" opacity=".92"/>`;

  defs.settings = `
    <defs>
      <linearGradient id="st-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E8E96"/><stop offset="1" stop-color="#4A4A52"/></linearGradient>
      <linearGradient id="st-gear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C4C4CC"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="23" fill="url(#st-bg)"/>
    <g fill="url(#st-gear)">
      ${Array.from({ length: 12 }, (_, i) => `<rect x="45.6" y="11" width="8.8" height="17" rx="3" transform="rotate(${i * 30} 50 50)"/>`).join('')}
      <circle cx="50" cy="50" r="28"/>
    </g>
    <circle cx="50" cy="50" r="27.4" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>
    <circle cx="50" cy="50" r="12.4" fill="#6A6A72"/>
    <circle cx="50" cy="50" r="12.4" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/>`;

  defs.trash = `
    <defs>
      <linearGradient id="tr-bg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E7E7EC"/><stop offset=".35" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#D2D2D9"/><stop offset="1" stop-color="#B4B4BC"/></linearGradient>
      <linearGradient id="tr-lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B9B9C1"/></linearGradient>
    </defs>
    <path d="M30 32 H70 L67 88 Q66.6 93 61.4 93 H38.6 Q33.4 93 33 88 Z" fill="url(#tr-bg)" stroke="rgba(60,60,67,.45)" stroke-width="1.6"/>
    <path d="M41 38 V86 M50 38 V86 M59 38 V86" stroke="rgba(60,60,67,.28)" stroke-width="2" stroke-linecap="round"/>
    <rect x="22" y="24" width="56" height="8" rx="4" fill="url(#tr-lid)" stroke="rgba(60,60,67,.4)" stroke-width="1.4"/>
    <path d="M41 23c0-5 3.6-8 9-8s9 3 9 8" fill="none" stroke="#C7C7CE" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M41 23c0-5 3.6-8 9-8s9 3 9 8" fill="none" stroke="rgba(60,60,67,.3)" stroke-width="1.2" stroke-linecap="round"/>`;

  defs.textedit = `
    <defs>
      <linearGradient id="te-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E9EE"/></linearGradient>
      <clipPath id="te-c"><rect width="100" height="100" rx="23"/></clipPath>
    </defs>
    <g clip-path="url(#te-c)">
      <rect width="100" height="100" fill="url(#te-bg)"/>
      <rect x="0" y="0" width="100" height="20" fill="#D8D8DE"/>
      <rect x="14" y="32" width="72" height="4.4" rx="2.2" fill="#B9B9C1"/>
      <rect x="14" y="44" width="72" height="4.4" rx="2.2" fill="#C9C9D0"/>
      <rect x="14" y="56" width="72" height="4.4" rx="2.2" fill="#C9C9D0"/>
      <rect x="14" y="68" width="46" height="4.4" rx="2.2" fill="#C9C9D0"/>
      <path d="M70 82l14-14 5 5-14 14-6.4 1.4z" fill="#FFB020"/>
    </g>`;

  defs.about = `
    <defs>
      <linearGradient id="ab-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4F8CFF"/><stop offset=".5" stop-color="#7B4DFF"/><stop offset="1" stop-color="#E0407E"/></linearGradient>
      <linearGradient id="ab-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F4F7"/><stop offset="1" stop-color="#B9B9C2"/></linearGradient>
    </defs>
    <rect x="15" y="14" width="70" height="48" rx="7" fill="#2A2A2E"/>
    <rect x="19.5" y="18.5" width="61" height="39" rx="4" fill="url(#ab-screen)"/>
    <path d="M6 66h88a4 4 0 0 1 4 4v2a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-2a4 4 0 0 1 4-4z" fill="url(#ab-base)"/>
    <rect x="40" y="66" width="20" height="3.4" rx="1.7" fill="rgba(0,0,0,.22)"/>`;

  defs.update = `
    <defs>
      <linearGradient id="up-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4FA8FF"/><stop offset=".55" stop-color="#0A84FF"/><stop offset="1" stop-color="#0052D4"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="23" fill="url(#up-bg)"/>
    <path d="M75 50a25 25 0 1 1-7.3-17.7" fill="none" stroke="#fff" stroke-width="7.6" stroke-linecap="round"/>
    <path d="M69 21v14H55" fill="none" stroke="#fff" stroke-width="7.6" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* files */
  defs.folder = `
    <defs>
      <linearGradient id="fd-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#63B8F7"/><stop offset="1" stop-color="#2E8FE6"/></linearGradient>
      <linearGradient id="fd-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7BC8FB"/><stop offset="1" stop-color="#3B9BEF"/></linearGradient>
    </defs>
    <path d="M5 24a9 9 0 0 1 9-9h20.5l8.5 8.5H86a9 9 0 0 1 9 9v7H5z" fill="url(#fd-back)"/>
    <path d="M5 31h90v43a9 9 0 0 1-9 9H14a9 9 0 0 1-9-9z" fill="url(#fd-front)"/>
    <path d="M5 31h90" stroke="rgba(255,255,255,.45)" stroke-width="1.6"/>`;

  defs.doc = `
    <defs>
      <linearGradient id="dc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9E9EE"/></linearGradient>
      <linearGradient id="dc-fold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D9D9E0"/><stop offset="1" stop-color="#F4F4F7"/></linearGradient>
    </defs>
    <path d="M20 8h42l22 22v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="url(#dc-bg)" stroke="rgba(60,60,67,.3)" stroke-width="1.6"/>
    <path d="M62 8l22 22H68a6 6 0 0 1-6-6z" fill="url(#dc-fold)" stroke="rgba(60,60,67,.25)" stroke-width="1.4"/>
    <path d="M28 48h44M28 60h44M28 72h28" stroke="#B9B9C1" stroke-width="3.4" stroke-linecap="round"/>`;

  defs.image = `
    <defs>
      <linearGradient id="im-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC6FF"/><stop offset="1" stop-color="#D7EEFF"/></linearGradient>
    </defs>
    <rect x="6" y="12" width="88" height="76" rx="10" fill="#fff" stroke="rgba(60,60,67,.28)" stroke-width="1.6"/>
    <rect x="12" y="18" width="76" height="52" rx="6" fill="url(#im-sky)"/>
    <circle cx="68" cy="32" r="6.4" fill="#FFD60A"/>
    <path d="M12 60l20-18 14 13 12-9 30 24v0a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#34C759" opacity=".92"/>
    <path d="M14 78h60" stroke="#B9B9C1" stroke-width="3.2" stroke-linecap="round"/>`;

  defs.disk = `
    <defs>
      <linearGradient id="dk-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F1F5"/><stop offset="1" stop-color="#B6B6BF"/></linearGradient>
      <linearGradient id="dk-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E2E2E8"/></linearGradient>
    </defs>
    <rect x="8" y="20" width="84" height="60" rx="12" fill="url(#dk-bg)" stroke="rgba(60,60,67,.35)" stroke-width="1.6"/>
    <rect x="8" y="20" width="84" height="20" rx="12" fill="url(#dk-top)"/>
    <rect x="8" y="58" width="84" height="22" rx="12" fill="rgba(60,60,67,.16)"/>
    <circle cx="77" cy="69" r="3.2" fill="#30D158"/>
    <path d="M42 41c1.3-3.4 4.6-5.4 8.6-5.4 1.4 0 2.9.3 4.2.8 1.3-.5 2.8-.8 4.2-.8 4 0 7.3 2 8.6 5.4-3.4.8-5.6 3.2-5.6 6.4 0 3.6 2.8 5.6 4.4 6.2-1.4 3.4-3.8 6.6-6.8 6.6-1.8 0-2.6-1-4.6-1s-2.8 1-4.6 1c-3 0-5.4-3.2-6.8-6.6 1.6-.6 4.4-2.6 4.4-6.2 0-3.2-2.2-5.6-5.6-6.4z" fill="#4A4A52" opacity=".75" transform="translate(-1 -9) scale(.62)"/>`;

  defs.user = `
    <defs><linearGradient id="us-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9CA3AF"/><stop offset="1" stop-color="#4B5563"/></linearGradient></defs>
    <rect width="100" height="100" rx="50" fill="url(#us-bg)"/>
    <circle cx="50" cy="38" r="17" fill="#fff"/>
    <path d="M18 92c4-19 16-28 32-28s28 9 32 28z" fill="#fff"/>`;

  const APPS = ['finder', 'launchpad', 'terminal', 'notes', 'calculator', 'music', 'photos', 'settings', 'trash', 'textedit', 'about', 'update', 'folder', 'doc', 'image', 'disk', 'user'];

  function app(name) {
    if (name === 'calendar') return calendarIcon();
    const d = defs[name];
    if (!d) return defs.doc ? wrap(defs.doc) : '';
    return wrap(d);
  }

  return { sym, apple, pencil, battery, app, defs };
})();
