/* ==========================================================================
   Mamute — icons.js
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
    bulb: '<path d="M9.2 18h5.6M10.4 21h3.2M12 3.4a6.4 6.4 0 0 0-3.8 11.5c.5.4.9 1 .9 1.7h5.8c0-.7.4-1.3.9-1.7A6.4 6.4 0 0 0 12 3.4z"/>',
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
    sparkles: '<path d="M12 3.2l1.8 5 5 1.8-5 1.8-1.8 5-1.8-5-5-1.8 5-1.8z"/><path d="M18.6 15.4l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/><path d="M5.2 4.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>',
    store: '<path d="M4.4 8.2h15.2l1.2 11.2a1.8 1.8 0 0 1-1.8 2H5a1.8 1.8 0 0 1-1.8-2z"/><path d="M8.4 10V6.8a3.6 3.6 0 0 1 7.2 0V10"/>',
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
    cc: '<rect x="3" y="3.2" width="18" height="7.6" rx="3.8"/><circle cx="16.2" cy="7" r="2.1" fill="currentColor" stroke="none"/><rect x="3" y="13.2" width="18" height="7.6" rx="3.8"/><circle cx="7.8" cy="17" r="2.1" fill="currentColor" stroke="none"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3M8.6 21h6.8"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2.4" fill="currentColor" stroke="none"/>',
    chat: '<path d="M4.2 5.4h15.6a1.6 1.6 0 0 1 1.6 1.6v8.2a1.6 1.6 0 0 1-1.6 1.6H10l-4.6 3.6v-3.6H4.2a1.6 1.6 0 0 1-1.6-1.6V7a1.6 1.6 0 0 1 1.6-1.6z"/><path d="M7.6 9.4h8.8M7.6 12.6h5.6"/>',
    cursor: '<path d="M5.6 3.4l12.8 7.4-5.6 1.4-2.6 5.2z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',
    windows: '<rect x="3.2" y="4.6" width="12.6" height="10.2" rx="2.2"/><path d="M8.2 18.6h10.4a2.2 2.2 0 0 0 2.2-2.2V8.2"/><path d="M6.4 8.4h6.2M6.4 11.4h4"/>',
    archive: '<rect x="3.6" y="8.2" width="16.8" height="11.4" rx="2.2"/><path d="M3.6 8.2l1.8-3.4h13.2l1.8 3.4"/><path d="M10.2 12h3.6"/>',
    code: '<path d="M8.4 7.6L3.6 12l4.8 4.4"/><path d="M15.6 7.6L20.4 12l-4.8 4.4"/><path d="M13.6 5.6l-3.2 12.8"/>',
    shieldCheck: '<path d="M12 3.2l7.4 2.8v5.4c0 4.6-3 7.8-7.4 9.4-4.4-1.6-7.4-4.8-7.4-9.4V6z"/><path d="M8.8 12l2.4 2.4 4-4.4"/>',
    compass: '<circle cx="12" cy="12" r="8.8"/><path d="M15.4 8.6l-2 4.8-4.8 2 2-4.8z"/>',
    ruler: '<rect x="2.8" y="8.4" width="18.4" height="7.2" rx="1.8"/><path d="M7 8.4v3M10.4 8.4v2M13.8 8.4v3M17.2 8.4v2"/>',
    translate: '<path d="M4 5.6h8M8 3.6v2M9.8 5.6c-.6 3.4-2.6 6-5.8 7.6"/><path d="M5.6 9.6c1.2 1.8 3 3.2 5.2 4"/><path d="M12.6 20l3.6-9 3.6 9M13.8 17h4.8"/>',
    book: '<path d="M4 5.2c2.6-.8 5.2-.6 8 1 2.8-1.6 5.4-1.8 8-1v13c-2.6-.8-5.2-.6-8 1-2.8-1.6-5.4-1.8-8-1z"/><path d="M12 6.2v13"/>',
    camera: '<path d="M4 8.2h3l1.4-2.2h7.2L17 8.2h3a1.6 1.6 0 0 1 1.6 1.6v8a1.6 1.6 0 0 1-1.6 1.6H4A1.6 1.6 0 0 1 2.4 17.8v-8A1.6 1.6 0 0 1 4 8.2z"/><circle cx="12" cy="13.4" r="3.4"/>',
    qr: '<rect x="3.6" y="3.6" width="6.4" height="6.4" rx="1"/><rect x="14" y="3.6" width="6.4" height="6.4" rx="1"/><rect x="3.6" y="14" width="6.4" height="6.4" rx="1"/><path d="M14 14h2.6v2.6H14zM17.8 17.8h2.6v2.6h-2.6zM14 20.4h2M20.4 14v2"/>',
    dice: '<rect x="4" y="4" width="16" height="16" rx="3.4"/><circle cx="8.6" cy="8.6" r="1" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    timer: '<circle cx="12" cy="13.4" r="7.4"/><path d="M12 9.8v3.6l2.4 1.6M9.6 2.8h4.8M12 2.8v3"/>',
    wave: '<path d="M3 12h2.2l1.8-5 3 10 2.6-8 2.2 5.4 1.6-2.4H21"/>',
    contact: '<rect x="3.2" y="5" width="17.6" height="14" rx="3"/><circle cx="9" cy="11" r="2.4"/><path d="M5.6 16.6c.7-1.7 1.9-2.6 3.4-2.6s2.7.9 3.4 2.6M14.8 10h3.6M14.8 13.4h3.6"/>',
    palette: '<path d="M12 3.4a8.6 8.6 0 1 0 0 17.2c1.4 0 2-1 2-2 0-1.2-.8-1.6-.8-2.6 0-1 .8-1.8 1.8-1.8h1.8a3.8 3.8 0 0 0 3.8-3.8c0-3.8-3.8-7-8.6-7z"/><circle cx="7.8" cy="11" r="1.1" fill="currentColor" stroke="none"/><circle cx="10.4" cy="7.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.6" cy="7.4" r="1.1" fill="currentColor" stroke="none"/>',
    banknote: '<rect x="2.8" y="6" width="18.4" height="12" rx="2.4"/><circle cx="12" cy="12" r="2.8"/><path d="M6.4 9v6M17.6 9v6"/>',
    note: '<path d="M5 4.4h14v15.2l-3.6-2.2-3.4 2.2-3.4-2.2L5 19.6z"/>',
    bubble: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    trunk: '<path d="M3.4 20.4h17.2"/><path d="M5.6 20.4c.4-4.2 2.6-7.4 6.4-9.6"/><path d="M18.4 20.4c-.4-4.2-2.6-7.4-6.4-9.6"/><path d="M12 10.8V7.2"/><path d="M8.9 13.6l-1-2.3M15.1 13.6l1-2.3M12 9.2l-1.4-2.1M12 9.2l1.4-2.1"/>',
    /* ---- v2.1.0 ---- */
    cart: '<path d="M3.4 4.6h2.4l2.2 10.6h9.6l2-7.6H7"/><circle cx="9.4" cy="19" r="1.5"/><circle cx="16.8" cy="19" r="1.5"/>',
    flame: '<path d="M12 3.4c2.6 3.6 6.2 6.2 6.2 11.4 0 3.6-2.8 6-6.2 6s-6.2-2.4-6.2-6c0-2.4 1.2-4 2.6-5.6.6 1.8 1.6 2.8 2.6 3.2-.4-3 .4-6 1-9z"/>',
    wallet: '<rect x="3.2" y="6.4" width="17.6" height="13" rx="3"/><path d="M3.6 10h17"/><circle cx="16.6" cy="13.8" r="1.3" fill="currentColor" stroke="none"/>',
    percent: '<path d="M6 18L18 6"/><circle cx="7.4" cy="7.4" r="2.2"/><circle cx="16.6" cy="16.6" r="2.2"/>',
    barcode: '<path d="M4 6v12M7.4 6v12M10 6v12M13.6 6v12M16.2 6v12M19.6 6v12"/>',
    keyboard: '<rect x="2.6" y="6.4" width="18.8" height="11.2" rx="2.4"/><path d="M6.4 10h.2M9.6 10h.2M12.8 10h.2M16 10h.2M6.4 13.4h.2M9.6 13.4h.2M12.8 13.4h.2M16 13.4h.2M8 15.4h8"/>',
    scan: '<path d="M4 8.6V5.6a1.6 1.6 0 0 1 1.6-1.6h3M15.4 4h3A1.6 1.6 0 0 1 20 5.6v3M20 15.4v3a1.6 1.6 0 0 1-1.6 1.6h-3M8.6 20h-3A1.6 1.6 0 0 1 4 18.4v-3M4 12h16"/>',
    share: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.4" cy="6.2" r="2.6"/><circle cx="17.4" cy="17.8" r="2.6"/><path d="M8.4 10.8l6.6-3.4M8.4 13.2l6.6 3.4"/>',
    bookmark: '<path d="M6.4 3.6h11.2v17l-5.6-4.2-5.6 4.2z"/>',
    history: '<path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6"/><path d="M4 4.4v4.2h4.2"/><path d="M12 8v4.4l3 1.8"/>',
    browser: '<rect x="3" y="4.6" width="18" height="14.8" rx="2.6"/><path d="M3.2 8.6h17.6"/><circle cx="6.2" cy="6.6" r=".7" fill="currentColor" stroke="none"/><circle cx="8.6" cy="6.6" r=".7" fill="currentColor" stroke="none"/>',
    tab: '<path d="M3 8.4a2.4 2.4 0 0 1 2.4-2.4h4l2 2.4h7.2A2.4 2.4 0 0 1 21 10.8v6.2a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 17z"/>',
    plusSquare: '<rect x="4" y="4" width="16" height="16" rx="3.4"/><path d="M12 8.4v7.2M8.4 12h7.2"/>',
    minusSquare: '<rect x="4" y="4" width="16" height="16" rx="3.4"/><path d="M8.4 12h7.2"/>',
  };

  function sym(name, cls = '', strokeWidth) {
    const body = SYM[name];
    if (!body) return '';
    const sw = strokeWidth ? ` stroke-width="${strokeWidth}"` : '';
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"${sw} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /* ------------------------------------------------------------ special glyphs */

  /* Marca Mamute: cabeça de mamute de perfil olhando para a esquerda — domo com topete,
     orelha redonda atrás, olho vazado, tromba com ponta enrolada e presa longa curvada
     para cima. Desenhada para ler bem de 16 px na barra de menus até telas grandes. */
  const MAMMOTH = `
    <path fill-rule="evenodd" d="M5 11C4.4 8.4 5.2 5.6 7.4 4.2 8.6 3.4 9.6 3.2 10.6 3.3c3 0 5.6 1.9 6.6 4.5 1.4-.6 3.6.2 3.7 2.4.1 2.2-1.9 3.4-3.7 2.8.4 1.8-.8 3.2-2.6 3.6-2.2.6-5.2.2-7.2-1zM10.4 7.85a1.05 1.05 0 1 0 0 2.1 1.05 1.05 0 1 0 0-2.1z"/>
    <path d="M7.9 4.4C8 3.2 8.4 2 8.8 1.3c.5.7.8 1.3 1.1 1.9.5-1 .9-1.8 1.4-2.3.4.9.7 1.7.9 2.4.5-.7 1-1.3 1.6-1.7 0 1-.1 2-.3 2.8z"/>
    <path d="M6.4 10.6C5.2 13 4.4 15.2 4.5 17.4c.1 2.2 1.7 3.6 3.4 3.1 1-.3 1.4-1.3.9-2" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7.6 14.2C4.6 16.2.6 15 .4 10.6c1.6 2.6 4 3.4 7.2 2.8z"/>
  `;
  function mammoth(cls = '') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${MAMMOTH}</svg>`;
  }
  /* compat: código antigo ainda chama Icons.apple() para desenhar o logo do sistema */
  const apple = mammoth;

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

  /* O mesmo desenho aparece várias vezes no DOM ao mesmo tempo (Dock, Launchpad, Finder,
     Ajustes). Ids repetidos em cópias ocultas quebram gradientes, então cada instância
     recebe um prefixo único. */
  let _uid = 0;
  function uniq(inner) {
    const p = 'i' + (++_uid) + '-';
    return inner
      .replace(/id="([^"]+)"/g, (_, id) => `id="${p}${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${p}${id})`)
      .replace(/(xlink:href|href)="#([^"]+)"/g, (_, a, id) => `${a}="#${p}${id}"`);
  }

  function wrap(inner, extra = '') {
    return `<svg class="icon" viewBox="0 0 100 100" ${extra} aria-hidden="true">${uniq(inner)}</svg>`;
  }

  function mammothShapes(color = 'currentColor') {
    return MAMMOTH.replace(/currentColor/g, color);
  }

  /* Selo de marca: cabeça de mamute em um pequeno medalhão no canto inferior direito.
     Fica dentro do recorte do squircle e acima do brilho, para aparecer em todos os
     ícones de app sem competir com o símbolo principal. */
  function brandSeal() {
    return `<g aria-hidden="true">
      <circle cx="80.2" cy="80.2" r="12.8" fill="#0E0E15" fill-opacity=".28"/>
      <circle cx="80.2" cy="80.2" r="11.8" fill="#14141C" fill-opacity=".86"/>
      <circle cx="80.2" cy="80.2" r="11.8" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1"/>
      <g transform="translate(72.3 72.0) scale(.78)" fill="#FFFFFF">${mammothShapes('#FFFFFF')}</g>
    </g>`;
  }

  /* Casca padrão dos ícones de app: squircle 100x100 com gradiente, brilho radial no topo,
     sombra interna no rodapé e aro de luz — o acabamento "Big Sur" do Dock. */
  function base(stops, content, o = {}) {
    const r = o.r == null ? 23 : o.r;
    const dir = o.dir === 'diag' ? 'x1="0" y1="0" x2="1" y2="1"' : (o.dir === 'right' ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"');
    const g = o.gloss == null ? 0.3 : o.gloss;
    return `
    <defs>
      <linearGradient id="bg" ${dir}>${stops.map(([off, c]) => `<stop offset="${off}" stop-color="${c}"/>`).join('')}</linearGradient>
      <radialGradient id="gl" cx=".5" cy="-.12" r="1.15"><stop offset="0" stop-color="#fff" stop-opacity="${g}"/><stop offset=".58" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="btm" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".17"/></linearGradient>
      <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".42" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient>
      <clipPath id="cp"><rect width="100" height="100" rx="${r}"/></clipPath>
    </defs>
    <g clip-path="url(#cp)">
      <rect width="100" height="100" fill="url(#bg)"/>
      ${content}
      <rect width="100" height="100" fill="url(#btm)"/>
      <rect width="100" height="100" fill="url(#gl)"/>
      ${o.border ? `<rect x=".5" y=".5" width="99" height="99" rx="${r - .5}" fill="none" stroke="rgba(60,60,67,.2)" stroke-width="1"/>` : ''}
      <rect x=".8" y=".8" width="98.4" height="98.4" rx="${r - .8}" fill="none" stroke="url(#rim)" stroke-width="1.5"/>
      ${o.seal === false ? '' : brandSeal()}
    </g>`;
  }

  const defs = {};

  defs.finder = base([['0', '#74CEFF'], ['.5', '#2E9BF5'], ['1', '#0A63D6']], `
    <defs><linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C9CF3"/><stop offset="1" stop-color="#0755BE"/></linearGradient></defs>
    <path d="M52.5 0H100v100H52.5c-6.4-27-6.4-73 0-100z" fill="url(#fr)"/>
    <path d="M52.5 0c-6.4 27-6.4 73 0 100" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1.4"/>
    <g fill="#0B2B60">
      <rect x="31.4" y="25.6" width="6" height="19" rx="3"/>
      <rect x="62.6" y="25.6" width="6" height="19" rx="3"/>
    </g>
    <path d="M26.2 61.2c11.6 16.2 36 16.2 47.6 0" fill="none" stroke="#0B2B60" stroke-width="6" stroke-linecap="round"/>
  `, { gloss: 0.3 });

  defs.launchpad = (() => {
    const rows = [['#FF5F57', '#FF9F0A', '#FFD60A'], ['#30D158', '#32ADE6', '#0A84FF'], ['#5E5CE6', '#AF52DE', '#FF375F']];
    let sq = '', sh = '';
    rows.forEach((row, r) => row.forEach((c, k) => {
      const x = 16.6 + k * 23.2, y = 16.6 + r * 23.2;
      sq += `<rect x="${x}" y="${y}" width="18.4" height="18.4" rx="5.6" fill="${c}"/>`;
      sh += `<rect x="${x}" y="${y}" width="18.4" height="9" rx="5.6" fill="rgba(255,255,255,.3)"/>`;
    }));
    return base([['0', '#FCFCFE'], ['.5', '#E9E9EF'], ['1', '#C2C2CC']], sq + sh, { gloss: 0.34, border: 1 });
  })();

  defs.terminal = base([['0', '#414148'], ['.32', '#202024'], ['1', '#0A0A0C']], `
    <defs>
      <linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#65656D"/><stop offset="1" stop-color="#3A3A41"/></linearGradient>
      <linearGradient id="ch" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D6D6DE"/></linearGradient>
    </defs>
    <rect width="100" height="25" fill="url(#tb)"/>
    <rect y="24.2" width="100" height="1.4" fill="rgba(0,0,0,.5)"/>
    <g>
      <circle cx="15" cy="12.5" r="3.2" fill="#FF5F57"/><circle cx="26" cy="12.5" r="3.2" fill="#FEBC2E"/><circle cx="37" cy="12.5" r="3.2" fill="#28C840"/>
    </g>
    <path d="M16 43.4l15.6 13.8L16 71" fill="none" stroke="url(#ch)" stroke-width="7.4" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="37.4" y="63.4" width="25" height="7.6" rx="3.8" fill="url(#ch)"/>
    <rect x="66" y="41" width="13.6" height="30" rx="3.2" fill="#FFFFFF" opacity=".2"/>
  `, { gloss: 0.24 });

  defs.notes = base([['0', '#FFFFFF'], ['.6', '#F5F5F8'], ['1', '#E3E3E9']], `
    <defs><linearGradient id="ny" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE55F"/><stop offset="1" stop-color="#FFC300"/></linearGradient></defs>
    <rect width="100" height="29" fill="url(#ny)"/>
    <rect y="28.3" width="100" height="1.5" fill="rgba(170,110,0,.38)"/>
    <g fill="#CDCDD7">
      <rect x="16" y="41" width="68" height="5" rx="2.5"/>
      <rect x="16" y="54" width="68" height="5" rx="2.5"/>
      <rect x="16" y="67" width="68" height="5" rx="2.5"/>
      <rect x="16" y="80" width="42" height="5" rx="2.5"/>
    </g>
  `, { gloss: 0.18, border: 1 });

  defs.calculator = (() => {
    let keys = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        keys += `<rect x="${(12 + c * 19.86).toFixed(1)}" y="${(30.4 + r * 12.6).toFixed(1)}" width="16.4" height="10.2" rx="3.8" fill="url(#${c === 3 ? 'ko' : 'kg'})"/>`;
      }
    }
    keys += `<rect x="12" y="80.8" width="36.26" height="10.2" rx="3.8" fill="url(#kg)"/>`;
    keys += `<rect x="51.7" y="80.8" width="16.4" height="10.2" rx="3.8" fill="url(#kg)"/>`;
    keys += `<rect x="71.6" y="80.8" width="16.4" height="10.2" rx="3.8" fill="url(#ko)"/>`;
    return base([['0', '#404046'], ['.4', '#26262A'], ['1', '#131315']], `
      <defs>
        <linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E6E77"/><stop offset="1" stop-color="#4C4C54"/></linearGradient>
        <linearGradient id="ko" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFBE4D"/><stop offset="1" stop-color="#FF8A00"/></linearGradient>
      </defs>
      <rect x="12" y="9" width="76" height="16.4" rx="5" fill="rgba(255,255,255,.09)"/>
      <rect x="12" y="9" width="76" height="16.4" rx="5" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="1"/>
      <text x="82.6" y="22.2" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="12.4" fill="#FFFFFF">0</text>
      ${keys}
    `, { gloss: 0.26 });
  })();

  function calendarIcon() {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    return wrap(base([['0', '#FFFFFF'], ['.6', '#F5F5F8'], ['1', '#E2E2E8']], `
      <defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6E66"/><stop offset="1" stop-color="#DC2028"/></linearGradient></defs>
      <rect width="100" height="30" fill="url(#cr)"/>
      <rect y="29.3" width="100" height="1.4" fill="rgba(120,0,0,.32)"/>
      <text x="50" y="20.8" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="13.6" letter-spacing="1.6" fill="#fff">${MESES[d.getMonth()]}</text>
      <text x="50" y="81" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="49" letter-spacing="-2.4" fill="#1D1D1F">${day}</text>
    `, { gloss: 0.2, border: 1 }));
  }

  defs.music = base([['0', '#FF6E8B'], ['.5', '#FB2C55'], ['1', '#D20B33']], `
    <defs><linearGradient id="mn" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFD7E0"/></linearGradient></defs>
    <g fill="rgba(96,0,26,.3)" transform="translate(0 2.6)">
      <path d="M40 24.6l27-6v10l-27 6z"/><rect x="37.4" y="21.8" width="5.4" height="44" rx="2.7"/><rect x="61.6" y="18.8" width="5.4" height="40" rx="2.7"/>
      <ellipse cx="31.6" cy="66.4" rx="10.6" ry="8.4" transform="rotate(-16 31.6 66.4)"/><ellipse cx="58.4" cy="60.6" rx="10.6" ry="8.4" transform="rotate(-16 58.4 60.6)"/>
    </g>
    <g fill="url(#mn)">
      <path d="M40 24.4l27-6v10l-27 6z"/><rect x="37.4" y="21.6" width="5.4" height="44" rx="2.7"/><rect x="61.6" y="18.6" width="5.4" height="40" rx="2.7"/>
      <ellipse cx="31.6" cy="66" rx="10.6" ry="8.4" transform="rotate(-16 31.6 66)"/><ellipse cx="58.4" cy="60.2" rx="10.6" ry="8.4" transform="rotate(-16 58.4 60.2)"/>
    </g>
  `, { dir: 'diag', gloss: 0.3 });

  defs.photos = (() => {
    const cs = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#00C7BE', '#32ADE6', '#007AFF', '#AF52DE'];
    return base([['0', '#FFFFFF'], ['.6', '#F5F5F8'], ['1', '#E4E4EA']], `
      ${cs.map((c, i) => `<g transform="rotate(${i * 45} 50 50)"><ellipse cx="50" cy="27.6" rx="12.4" ry="9" fill="${c}" opacity=".92"/></g>`).join('')}
      <circle cx="50" cy="50" r="7.4" fill="#FFFFFF"/>
    `, { gloss: 0.18, border: 1 });
  })();

  defs.settings = base([['0', '#A4A4AD'], ['.45', '#70707A'], ['1', '#38383F']], `
    <defs>
      <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C1C1CB"/></linearGradient>
      <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7E7E88"/><stop offset="1" stop-color="#494952"/></linearGradient>
    </defs>
    <g transform="translate(0 1.8)" fill="rgba(0,0,0,.3)">
      ${Array.from({ length: 12 }, (_, i) => `<rect x="45.4" y="10.6" width="9.2" height="17.4" rx="3.2" transform="rotate(${i * 30} 50 50)"/>`).join('')}
      <circle cx="50" cy="50" r="27.6"/>
    </g>
    <g fill="url(#sg)">
      ${Array.from({ length: 12 }, (_, i) => `<rect x="45.4" y="9.4" width="9.2" height="17.4" rx="3.2" transform="rotate(${i * 30} 50 50)"/>`).join('')}
      <circle cx="50" cy="50" r="27.6"/>
    </g>
    <circle cx="50" cy="50" r="26.7" fill="none" stroke="rgba(0,0,0,.14)" stroke-width="1.2"/>
    <circle cx="50" cy="50" r="14.8" fill="url(#sh)"/>
    <circle cx="50" cy="50" r="14.8" fill="none" stroke="rgba(0,0,0,.24)" stroke-width="1.2"/>
    <circle cx="50" cy="50" r="5.8" fill="#2C2C32"/>
  `, { gloss: 0.32 });

  defs.trash = `
    <defs>
      <linearGradient id="trb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#BEBEC8"/><stop offset=".2" stop-color="#FFFFFF"/><stop offset=".52" stop-color="#E4E4EA"/><stop offset=".82" stop-color="#ADADB8"/><stop offset="1" stop-color="#96969F"/></linearGradient>
      <linearGradient id="tl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B0B0BA"/></linearGradient>
      <linearGradient id="ts" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,.22)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient>
    </defs>
    <ellipse cx="50" cy="93" rx="30" ry="3.4" fill="rgba(0,0,0,.2)"/>
    <path d="M39.4 24.4c0-5.4 3.8-8.6 10.6-8.6s10.6 3.2 10.6 8.6" fill="none" stroke="#BEBEC8" stroke-width="4.8" stroke-linecap="round"/>
    <path d="M39.4 24.4c0-5.4 3.8-8.6 10.6-8.6s10.6 3.2 10.6 8.6" fill="none" stroke="rgba(60,60,67,.35)" stroke-width="1.3" stroke-linecap="round"/>
    <path d="M28 31.4h44l-3.2 56.4c-.2 3.4-2.9 5.8-6.3 5.8H37.5c-3.4 0-6.1-2.4-6.3-5.8z" fill="url(#trb)" stroke="rgba(60,60,67,.45)" stroke-width="1.4"/>
    <path d="M28.4 31.4h43.2l-.6 8.4H29z" fill="url(#ts)"/>
    <path d="M40 39v49M50 39v49M60 39v49" stroke="rgba(60,60,67,.3)" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="20" y="22.4" width="60" height="9" rx="4.5" fill="url(#tl)" stroke="rgba(60,60,67,.42)" stroke-width="1.3"/>
  `;

  defs.trash += brandSeal();
  defs.lixeira = defs.trash;
  defs.textedit = base([['0', '#FFFFFF'], ['.6', '#F5F5F8'], ['1', '#E4E4EA']], `
    <rect width="100" height="19" fill="#D9D9E0"/>
    <rect y="18.3" width="100" height="1.3" fill="rgba(0,0,0,.14)"/>
    <g fill="#C1C1CB">
      <rect x="14" y="31" width="72" height="4.6" rx="2.3"/>
      <rect x="14" y="42" width="72" height="4.6" rx="2.3"/>
      <rect x="14" y="53" width="72" height="4.6" rx="2.3"/>
      <rect x="14" y="64" width="44" height="4.6" rx="2.3"/>
    </g>
    <defs>
      <linearGradient id="pen" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FFB020"/><stop offset=".55" stop-color="#FFC53D"/><stop offset="1" stop-color="#FF9500"/></linearGradient>
      <linearGradient id="penr" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#FF5C7A"/><stop offset="1" stop-color="#FF2D55"/></linearGradient>
    </defs>
    <g transform="translate(59.4 84.6) rotate(-45)">
      <path d="M-6.6 3.1L0 0V6.2z" fill="#F8CF96"/>
      <path d="M-6.6 3.1L-4.3 2.06V4.14z" fill="#3A3A3C"/>
      <rect x="0" y="0" width="29.1" height="6.2" fill="url(#pen)"/>
      <rect x="0" y=".9" width="29.1" height="1.5" fill="rgba(255,255,255,.34)"/>
      <rect x="29.1" y="0" width="8" height="6.2" rx="2.5" fill="url(#penr)"/>
    </g>
  `, { gloss: 0.16, border: 1 });

  defs.about = `
    <defs>
      <linearGradient id="abs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5C9BFF"/><stop offset=".45" stop-color="#7B4DFF"/><stop offset="1" stop-color="#E0407E"/></linearGradient>
      <linearGradient id="abl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C4C55"/><stop offset="1" stop-color="#19191D"/></linearGradient>
      <linearGradient id="abb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FCFCFE"/><stop offset=".6" stop-color="#C9C9D2"/><stop offset="1" stop-color="#9A9AA4"/></linearGradient>
      <linearGradient id="abg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="abc"><rect x="15" y="12" width="70" height="46" rx="5"/></clipPath>
    </defs>
    <rect x="11" y="8" width="78" height="54" rx="9" fill="url(#abl)"/>
    <rect x="11.6" y="8.6" width="76.8" height="52.8" rx="8.4" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>
    <rect x="15" y="12" width="70" height="46" rx="5" fill="url(#abs)"/>
    <g clip-path="url(#abc)">
      <circle cx="76" cy="21" r="13" fill="#FFE27A" opacity=".5"/>
      <path d="M15 51L36 35L48 45L62 31L85 51V58H15Z" fill="#1B1035" opacity=".42"/>
      <rect x="15" y="12" width="70" height="46" fill="url(#abg)"/>
    </g>
    <g transform="translate(38.2 22.2) scale(1.1)" fill="#FFFFFF">${mammothShapes('#FFFFFF')}</g>
    <path d="M4 69h92c2.2 0 4 1.6 4 3.8v.9c0 2.2-1.8 3.8-4 3.8H4C1.8 77.5 0 75.9 0 73.7v-.9C0 70.6 1.8 69 4 69z" fill="url(#abb)"/>
    <path d="M40 69h20c0 2.7-3.6 4.1-10 4.1s-10-1.4-10-4.1z" fill="rgba(0,0,0,.22)"/>
  `;

  defs.update = base([['0', '#66B8FF'], ['.5', '#0A84FF'], ['1', '#0043BE']], `
    <defs><linearGradient id="ua" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D5EAFF"/></linearGradient></defs>
    <g transform="translate(0 2)" opacity=".26">
      <path d="M74 50a24 24 0 1 1-6.4-16.6" fill="none" stroke="#00256B" stroke-width="8.2" stroke-linecap="round"/>
      <path d="M74.3 40.5L70.9 28.9L62.9 36.4Z" fill="#00256B" stroke="#00256B" stroke-width="1.4" stroke-linejoin="round"/>
    </g>
    <path d="M74 50a24 24 0 1 1-6.4-16.6" fill="none" stroke="url(#ua)" stroke-width="8.2" stroke-linecap="round"/>
    <path d="M74.3 40.5L70.9 28.9L62.9 36.4Z" fill="url(#ua)" stroke="url(#ua)" stroke-width="1.4" stroke-linejoin="round"/>
  `, { dir: 'diag', gloss: 0.3 });

  /* files */
  defs.folder = `
    <defs>
      <linearGradient id="fdb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#74C3FB"/><stop offset="1" stop-color="#2886E3"/></linearGradient>
      <linearGradient id="fdf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CD3FE"/><stop offset="1" stop-color="#3C9BF1"/></linearGradient>
      <linearGradient id="fds" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(0,0,0,.18)"/><stop offset="1" stop-color="rgba(0,0,0,0)"/></linearGradient>
    </defs>
    <path d="M5 23a9 9 0 0 1 9-9h19.4l8.6 8.6H86a9 9 0 0 1 9 9v8H5z" fill="url(#fdb)"/>
    <path d="M5 31.6h90v43.4a9 9 0 0 1-9 9H14a9 9 0 0 1-9-9z" fill="url(#fdf)"/>
    <path d="M5 31.6h90v9H5z" fill="url(#fds)"/>
    <path d="M5.8 31.5h88.4" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>
  `;

  defs.doc = `
    <defs>
      <linearGradient id="dc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E7E7ED"/></linearGradient>
      <linearGradient id="dc-fold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D4D4DC"/><stop offset="1" stop-color="#F6F6F9"/></linearGradient>
    </defs>
    <path d="M20 8h42l22 22v56a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="url(#dc-bg)" stroke="rgba(60,60,67,.3)" stroke-width="1.6"/>
    <path d="M62 8l22 22H68a6 6 0 0 1-6-6z" fill="url(#dc-fold)" stroke="rgba(60,60,67,.25)" stroke-width="1.4"/>
    <path d="M28 48h44M28 60h44M28 72h28" stroke="#B6B6C0" stroke-width="3.6" stroke-linecap="round"/>
  `;

  defs.image = `
    <defs>
      <linearGradient id="im-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6BBDFF"/><stop offset="1" stop-color="#D9EFFF"/></linearGradient>
      <linearGradient id="im-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4CD964"/><stop offset="1" stop-color="#28A745"/></linearGradient>
    </defs>
    <rect x="6" y="12" width="88" height="76" rx="11" fill="#FFFFFF" stroke="rgba(60,60,67,.26)" stroke-width="1.6"/>
    <rect x="12" y="18" width="76" height="52" rx="6" fill="url(#im-sky)"/>
    <circle cx="67" cy="32" r="6.6" fill="#FFD60A"/>
    <circle cx="67" cy="32" r="9.6" fill="#FFD60A" opacity=".25"/>
    <path d="M12 60l19-17 14 13 12-9 31 23a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="url(#im-hill)"/>
    <path d="M14 78h60" stroke="#B6B6C0" stroke-width="3.2" stroke-linecap="round"/>
  `;

  defs.disk = `
    <defs>
      <linearGradient id="dkb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F7FA"/><stop offset=".55" stop-color="#D6D6DE"/><stop offset="1" stop-color="#A7A7B2"/></linearGradient>
      <linearGradient id="dkt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E4E4EB"/></linearGradient>
      <linearGradient id="dks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(60,60,67,.24)"/><stop offset="1" stop-color="rgba(60,60,67,.06)"/></linearGradient>
    </defs>
    <rect x="8" y="18" width="84" height="64" rx="13" fill="url(#dkb)" stroke="rgba(60,60,67,.35)" stroke-width="1.6"/>
    <path d="M8 31a13 13 0 0 1 13-13h58a13 13 0 0 1 13 13v9H8z" fill="url(#dkt)"/>
    <path d="M8 63h84v6a13 13 0 0 1-13 13H21A13 13 0 0 1 8 69z" fill="url(#dks)"/>
    <circle cx="78" cy="72" r="3.2" fill="#30D158"/>
    <g transform="translate(38.6 29.7) scale(1.06)" fill="#585862">${mammothShapes('#585862')}</g>
  `;

  defs.clock = base([['0','#8A5CFF'],['.55','#5540D9'],['1','#292078']], `<circle cx="50" cy="50" r="31" fill="rgba(255,255,255,.15)" stroke="#fff" stroke-width="5"/><path d="M50 29v23l16 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
  defs.monitor = base([['0','#57D5C1'],['.55','#168F91'],['1','#07565E']], `<rect x="19" y="22" width="62" height="48" rx="8" fill="#102C36" stroke="#D7FFF7" stroke-width="4"/><path d="M27 57l12-14 10 9 13-17 12 12" fill="none" stroke="#4DE0A6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M43 78h14M50 70v8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);
  defs.video = base([['0','#FF7A59'],['.55','#E43C46'],['1','#8F1737']], `
    <defs>
      <clipPath id="clap"><path d="M18 24h62.5a4 4 0 0 1 4 4.9l-2.1 11.2H18z"/></clipPath>
      <linearGradient id="slate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B1832"/><stop offset="1" stop-color="#120A17"/></linearGradient>
    </defs>
    <rect x="17" y="42" width="66" height="43" rx="8" fill="url(#slate)" stroke="rgba(255,255,255,.36)" stroke-width="1.6"/>
    <path d="M43 52.5v21l18-10.5z" fill="#FFF0E5"/>
    <g transform="rotate(-5 50 32)">
      <path d="M18 23.5h62.5a4 4 0 0 1 4 4.9l-2.1 11.2H18z" fill="#FFF2E6"/>
      <g clip-path="url(#clap)" fill="#B21D3C">
        <path d="M25 21h10l-4 20H21zM45 21h10l-4 20H41zM65 21h10l-4 20H61z"/>
      </g>
      <path d="M18 23.5h62.5a4 4 0 0 1 4 4.9l-2.1 11.2H18z" fill="none" stroke="rgba(120,10,30,.35)" stroke-width="1.2"/>
    </g>
    <circle cx="21.5" cy="45.2" r="3.2" fill="#FFD9C7"/>
  `, { gloss: 0.26 });
  defs.user = `
    <defs>
      <linearGradient id="us-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A3AAB8"/><stop offset="1" stop-color="#464E5E"/></linearGradient>
      <linearGradient id="us-fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCDCE4"/></linearGradient>
      <linearGradient id="us-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
    </defs>
    <rect width="100" height="100" rx="50" fill="url(#us-bg)"/>
    <circle cx="50" cy="38" r="17" fill="url(#us-fg)"/>
    <path d="M18 92c4-19 16-28 32-28s28 9 32 28z" fill="url(#us-fg)"/>
    <rect x=".7" y=".7" width="98.6" height="98.6" rx="49.3" fill="none" stroke="url(#us-rim)" stroke-width="1.4"/>
  `;

  defs.store = base([['0', '#8EA2FF'], ['.5', '#4F63F2'], ['1', '#1E2A9E']], `
    <defs><linearGradient id="stbag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE3FF"/></linearGradient></defs>
    <path d="M35 35c0-9.4 6.2-15.4 15-15.4S65 25.6 65 35" fill="none" stroke="#FFFFFF" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M23 35h54l4.6 43.6c.4 4-2.4 6.8-6.4 6.8H24.8c-4 0-6.8-2.8-6.4-6.8z" fill="url(#stbag)"/>
    <path d="M33 49.4c5.4 7.6 28.6 7.6 34 0" fill="none" stroke="#4F63F2" stroke-width="4.4" stroke-linecap="round"/>
    <circle cx="40" cy="62" r="2.6" fill="#4F63F2"/><circle cx="60" cy="62" r="2.6" fill="#4F63F2"/>
  `, { gloss: 0.3 });

  defs.freefall = base([['0', '#FFC66B'], ['.48', '#FF7A45'], ['1', '#B62A2A']], `
    <defs><linearGradient id="ffp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFE3D1"/></linearGradient></defs>
    <path d="M17 47L83 18L64 82L49 58L17 47Z" fill="url(#ffp)"/>
    <path d="M83 18L49 58L47 77L57 62" fill="rgba(120,20,10,.22)"/>
    <path d="M49 58L83 18" stroke="#C43A1E" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
    <circle cx="71" cy="72" r="3.4" fill="#FFFFFF" opacity=".9"/>
  `, { dir: 'diag', gloss: 0.32 });

  defs.browser = base([['0', '#8FD8FF'], ['.5', '#2E9BF5'], ['1', '#0A4FC4']], `
    <circle cx="50" cy="50" r="29" fill="none" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M21 50h58M50 21c-11 9-11 49 0 58M50 21c11 9 11 49 0 58" fill="none" stroke="#FFFFFF" stroke-width="3.6" opacity=".85"/>
    <circle cx="50" cy="50" r="7.4" fill="#FFFFFF"/>
  `, { gloss: 0.3 });
  /* ---- Visualizador Mamute: abre arquivos de Windows, macOS e Linux ---- */
  defs.viewer = base([['0', '#8BE9FD'], ['.45', '#3B9BFF'], ['1', '#1B4FD8']], `
    <defs><linearGradient id="vw-pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E3ECFF"/></linearGradient></defs>
    <path d="M28 15h28l18 18v47a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6z" fill="url(#vw-pg)"/>
    <path d="M56 15l18 18H61a5 5 0 0 1-5-5z" fill="#C6DAFF"/>
    <path d="M27.4 58c5-8.4 11.4-12.4 18.8-12.4S60 49.6 65 58c-5 8.4-11.4 12.4-18.8 12.4S32.4 66.4 27.4 58z" fill="none" stroke="#1B4FD8" stroke-width="4.2"/>
    <circle cx="46.2" cy="58" r="6.6" fill="#1B4FD8"/>
    <circle cx="44.2" cy="56" r="2.1" fill="#FFFFFF" opacity=".85"/>
  `, { gloss: 0.3 });
  defs.archive = base([['0', '#FFE08A'], ['.5', '#E8A33C'], ['1', '#A45F18']], `
    <defs><linearGradient id="ar-bx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD07A"/><stop offset="1" stop-color="#D98A2B"/></linearGradient></defs>
    <path d="M15 38l8-12h54l8 12z" fill="#FFE7A8"/>
    <rect x="13" y="37" width="74" height="45" rx="7" fill="url(#ar-bx)"/>
    <path d="M13 44h74" stroke="rgba(255,255,255,.55)" stroke-width="2"/>
    <rect x="44" y="30" width="12" height="60" fill="#FFFFFF" opacity=".92"/>
    <g fill="#B5651D">
      <rect x="46.4" y="34" width="7.2" height="4" rx="1.4"/><rect x="46.4" y="42" width="7.2" height="4" rx="1.4"/><rect x="46.4" y="50" width="7.2" height="4" rx="1.4"/><rect x="46.4" y="58" width="7.2" height="4" rx="1.4"/><rect x="46.4" y="66" width="7.2" height="4" rx="1.4"/><rect x="46.4" y="74" width="7.2" height="4" rx="1.4"/>
    </g>
  `, { gloss: 0.28 });
  defs.code = base([['0', '#4C5A73'], ['.5', '#2C374B'], ['1', '#161D2B']], `
    <rect x="12" y="18" width="76" height="64" rx="10" fill="rgba(0,0,0,.28)"/>
    <g fill="none" stroke="#7EE787" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M36 38L23.6 50 36 62"/><path d="M64 38L76.4 50 64 62"/>
    </g>
    <path d="M55.6 33.6L44.4 66.4" stroke="#79C0FF" stroke-width="6" stroke-linecap="round"/>
  `, { gloss: 0.26 });
  defs.exe = base([['0', '#B8C4D8'], ['.5', '#66768F'], ['1', '#2B3648']], `
    <defs><linearGradient id="ex-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D5DEEB"/></linearGradient></defs>
    <path d="M50 21l6.4 4.2 7.6-.6 2.6 7.2 6.4 4.2-2.6 7.2 2.6 7.2-6.4 4.2-2.6 7.2-7.6-.6L50 65.4l-6.4-4.2-7.6.6-2.6-7.2-6.4-4.2 2.6-7.2-2.6-7.2 6.4-4.2 2.6-7.2 7.6.6z" fill="url(#ex-g)" opacity=".95"/>
    <circle cx="50" cy="43.2" r="12.6" fill="#46566E"/>
    <circle cx="50" cy="43.2" r="5.4" fill="#E6EDF7"/>
    <path d="M50 72v10" stroke="#E6EDF7" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  `, { gloss: 0.3 });
  defs.pdf = base([['0', '#FF9A8F'], ['.5', '#E53935'], ['1', '#8E1B1B']], `
    <defs><linearGradient id="pd-pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFE9E7"/></linearGradient></defs>
    <path d="M26 14h30l18 18v48a6 6 0 0 1-6 6H26a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z" fill="url(#pd-pg)"/>
    <path d="M56 14l18 18H61a5 5 0 0 1-5-5z" fill="#FFC9C4"/>
    <text x="47" y="63" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="20" letter-spacing=".4" fill="#D32F2F">PDF</text>
  `, { gloss: 0.3 });

  /* ---- v2.2.0: ícones dos apps novos (utilitários, educação, música e acessibilidade) ---- */
  defs.voz = base([['0', '#FFB199'], ['.5', '#FF5E7E'], ['1', '#A3185A']], `
    <rect x="39" y="16" width="18" height="34" rx="9" fill="#fff"/>
    <path d="M30 42a18 18 0 0 0 36 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="M48 60v10M38 72h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="M72 26c5 5 5 15 0 20M80 20c9 9 9 27 0 36" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="4" stroke-linecap="round"/>
  `, { gloss: 0.3 });
  defs.piano = base([['0', '#4A5B82'], ['.5', '#1A2338'], ['1', '#06080F']], `
    <rect x="16" y="28" width="64" height="42" rx="7" fill="#F7FAFF"/>
    <path d="M29 28v42M42 28v42M55 28v42M68 28v42" stroke="#C9D2E3" stroke-width="2"/>
    <path d="M26 28h6v24h-6zM39 28h6v24h-6zM52 28h6v24h-6zM65 28h6v24h-6z" fill="#0E1320"/>
    <rect x="16" y="66" width="64" height="4" rx="2" fill="#9AA8C4"/>
  `, { gloss: 0.28 });
  defs.morse = base([['0', '#7DF3E1'], ['.5', '#12A594'], ['1', '#065A5A']], `
    <rect x="14" y="32" width="68" height="34" rx="11" fill="rgba(6,30,40,.35)"/>
    <circle cx="25" cy="49" r="3.6" fill="#fff"/><circle cx="34" cy="49" r="3.6" fill="#fff"/><circle cx="43" cy="49" r="3.6" fill="#fff"/>
    <rect x="50" y="45" width="12" height="8" rx="4" fill="#fff"/><rect x="64" y="45" width="12" height="8" rx="4" fill="#FFE27A"/>
  `, { gloss: 0.3 });
  defs.ceu = base([['0', '#31478A'], ['.5', '#16224C'], ['1', '#070B1E']], `
    <path d="M60 20a27 27 0 1 0 20 44 21 21 0 1 1-20-44z" fill="#FFF1B8"/>
    <circle cx="70" cy="28" r="2.6" fill="#fff"/><circle cx="78" cy="40" r="1.9" fill="#fff"/><circle cx="30" cy="24" r="1.7" fill="#fff"/><circle cx="22" cy="38" r="1.3" fill="#fff"/>
  `, { gloss: 0.26 });
  defs.respiro = base([['0', '#9BF7D2'], ['.5', '#16B48A'], ['1', '#065A4E']], `
    <circle cx="48" cy="46" r="29" fill="none" stroke="rgba(255,255,255,.32)" stroke-width="4"/>
    <circle cx="48" cy="46" r="20" fill="none" stroke="rgba(255,255,255,.62)" stroke-width="4"/>
    <circle cx="48" cy="46" r="10" fill="#fff"/>
  `, { gloss: 0.3 });
  defs.agua = base([['0', '#9BE8FF'], ['.5', '#1D9BF0'], ['1', '#0A3F8F']], `
    <path d="M48 14c10 14 20 24 20 36a20 20 0 0 1-40 0c0-12 10-22 20-36z" fill="#fff"/>
    <path d="M38 50c0 7 4 12 10 13" fill="none" stroke="#7FD3FF" stroke-width="4" stroke-linecap="round"/>
  `, { gloss: 0.32 });
  defs.flash = base([['0', '#FFE98A'], ['.5', '#FFB61A'], ['1', '#9A5A00']], `
    <rect x="24" y="24" width="36" height="46" rx="7" fill="rgba(255,255,255,.55)" transform="rotate(-10 42 47)"/>
    <rect x="34" y="24" width="38" height="48" rx="7" fill="#fff"/>
    <path d="M53 35l2.6 9.6L65 48l-9.4 2.6L53 60l-2.6-9.4L41 48l9.4-3.4z" fill="#FF9F1A"/>
  `, { gloss: 0.3 });
  defs.matematica = base([['0', '#B7A6FF'], ['.5', '#6C4DE0'], ['1', '#2A1670']], `
    <path d="M22 30h16M30 22v16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <path d="M56 23l13 13M69 23L56 36" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <path d="M22 58h16M22 69h16" stroke="#FFE27A" stroke-width="6" stroke-linecap="round"/>
    <path d="M52 62h20" stroke="#FFE27A" stroke-width="4.4" stroke-linecap="round"/>
    <circle cx="62" cy="53" r="3.4" fill="#FFE27A"/><circle cx="62" cy="71" r="3.4" fill="#FFE27A"/>
  `, { gloss: 0.3 });
  defs.bases = base([['0', '#8FD8FF'], ['.5', '#3A6FE0'], ['1', '#16206E']], `
    <rect x="14" y="24" width="72" height="24" rx="7" fill="rgba(255,255,255,.16)"/>
    <text x="50" y="42" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="17" fill="#fff">1010</text>
    <rect x="14" y="53" width="72" height="24" rx="7" fill="rgba(255,255,255,.16)"/>
    <text x="50" y="71" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="800" font-size="17" fill="#FFE27A">FF</text>
  `, { gloss: 0.3 });
  defs.xclock = base([['0', '#F0CE96'], ['.5', '#A9702F'], ['1', '#4A2A10']], `
    <circle cx="46" cy="48" r="27" fill="#FFF8EA" stroke="#6B3F14" stroke-width="5"/>
    <path d="M46 31v18l12 7" fill="none" stroke="#2A1A0C" stroke-width="5" stroke-linecap="round"/>
    <path d="M46 14v6M80 48h-6M46 82v-6M12 48h6" stroke="#FFE6B0" stroke-width="4" stroke-linecap="round"/>
  `, { gloss: 0.3 });
  defs.lanterna = base([['0', '#5B6B8C'], ['.5', '#222B44'], ['1', '#0A0E1C']], `
    <path d="M52 36l30-16v52L52 56z" fill="#FFE27A" opacity=".55"/>
    <rect x="18" y="37" width="26" height="22" rx="6" fill="#E8EEF9"/>
    <rect x="42" y="33" width="11" height="30" rx="4" fill="#FFD35C"/>
    <path d="M24 44h12" stroke="#9AA8C4" stroke-width="3" stroke-linecap="round"/>
  `, { gloss: 0.28 });
  defs.cifra = base([['0', '#7BF0C2'], ['.5', '#159C78'], ['1', '#064A3C']], `
    <rect x="13" y="29" width="74" height="38" rx="11" fill="rgba(4,40,34,.35)"/>
    <text x="29" y="55" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="22" fill="#fff">A</text>
    <path d="M41 48h14m-5-5l5 5-5 5" fill="none" stroke="#FFE27A" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="68" y="55" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="22" fill="#FFE27A">D</text>
  `, { gloss: 0.3 });
  defs.datas = base([['0', '#FF9A7A'], ['.55', '#E64A2E'], ['1', '#7A1A08']], `
    <rect x="18" y="22" width="64" height="60" rx="10" fill="#fff"/>
    <path d="M18 38h64" stroke="#E64A2E" stroke-width="6"/>
    <path d="M34 14v14M66 14v14" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <text x="50" y="70" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="800" fill="#7A1A08">31</text>
  `, { gloss: 0.26 });
  defs.palavras = base([['0', '#7ED6C8'], ['.55', '#159C8A'], ['1', '#064A42']], `
    <rect x="20" y="18" width="52" height="64" rx="9" fill="#fff"/>
    <path d="M30 34h32M30 45h32M30 56h20" stroke="#159C8A" stroke-width="5" stroke-linecap="round"/>
    <text x="66" y="80" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="800" fill="#fff">123</text>
  `, { gloss: 0.26 });
  defs.conta = base([['0', '#8CE8A0'], ['.55', '#1FAF52'], ['1', '#0B5A2A']], `
    <path d="M28 16h44v68l-7-5-7 5-8-5-7 5-8-5-7 5z" fill="#fff"/>
    <path d="M37 34h26M37 45h26" stroke="#1FAF52" stroke-width="5" stroke-linecap="round"/>
    <text x="50" y="70" text-anchor="middle" font-family="Arial,sans-serif" font-size="17" font-weight="800" fill="#0B5A2A">R$÷</text>
  `, { gloss: 0.26 });
  defs.termo = base([['0', '#8EF0A8'], ['.5', '#1E9E57'], ['1', '#0A4A2C']], `
    <rect x="15" y="28" width="12" height="12" rx="3" fill="#3BC46B"/><rect x="29" y="28" width="12" height="12" rx="3" fill="#E8B923"/><rect x="43" y="28" width="12" height="12" rx="3" fill="#8A94A6"/><rect x="57" y="28" width="12" height="12" rx="3" fill="#3BC46B"/><rect x="71" y="28" width="12" height="12" rx="3" fill="#8A94A6"/>
    <rect x="15" y="43" width="12" height="12" rx="3" fill="#8A94A6"/><rect x="29" y="43" width="12" height="12" rx="3" fill="#3BC46B"/><rect x="43" y="43" width="12" height="12" rx="3" fill="#E8B923"/><rect x="57" y="43" width="12" height="12" rx="3" fill="#8A94A6"/><rect x="71" y="43" width="12" height="12" rx="3" fill="#3BC46B"/>
    <rect x="15" y="58" width="12" height="12" rx="3" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/><rect x="29" y="58" width="12" height="12" rx="3" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/><rect x="43" y="58" width="12" height="12" rx="3" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/><rect x="57" y="58" width="12" height="12" rx="3" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/><rect x="71" y="58" width="12" height="12" rx="3" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/>
  `, { gloss: 0.28 });
  defs.genius = base([['0', '#C9A8FF'], ['.5', '#6D3FE0'], ['1', '#2A1266']], `
    <circle cx="37" cy="37" r="14" fill="#3BC46B"/><circle cx="63" cy="37" r="14" fill="#FF4B4B"/><circle cx="37" cy="63" r="14" fill="#FFC83B"/><circle cx="63" cy="63" r="14" fill="#3B9BFF"/>
    <circle cx="50" cy="50" r="8" fill="#1B1038" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/>
  `, { gloss: 0.3 });
  defs.memoria = base([['0', '#FFB3E0'], ['.5', '#E0459E'], ['1', '#6E0E52']], `
    <rect x="20" y="26" width="32" height="44" rx="7" fill="rgba(255,255,255,.55)" transform="rotate(-10 36 48)"/>
    <rect x="36" y="26" width="32" height="44" rx="7" fill="#fff"/>
    <path d="M52 42c3-4 9-3 9 2 0 5-9 10-9 10s-9-5-9-10c0-5 6-6 9-2z" fill="#E0459E"/>
  `, { gloss: 0.3 });
  defs.forca = base([['0', '#9FC3FF'], ['.5', '#3D6FD6'], ['1', '#152A70']], `
    <path d="M20 76h42M34 76V20h28v9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="62" cy="38" r="9" fill="none" stroke="#FFE27A" stroke-width="5"/>
    <path d="M62 47v17M62 52l-8 7M62 52l8 7" fill="none" stroke="#FFE27A" stroke-width="4.4" stroke-linecap="round"/>
  `, { gloss: 0.28 });
  defs.pong = base([['0', '#1E5F73'], ['.5', '#0C2C44'], ['1', '#040B18']], `
    <path d="M50 12v76" stroke="rgba(255,255,255,.22)" stroke-width="3" stroke-dasharray="6 8"/>
    <rect x="16" y="30" width="7" height="26" rx="3.5" fill="#5CE1E6"/>
    <rect x="77" y="26" width="7" height="26" rx="3.5" fill="#A78BFA"/>
    <circle cx="45" cy="44" r="6" fill="#fff"/>
  `, { gloss: 0.3 });

  const BRANDS = {
    steam: { c: [['0', '#5B8DEF'], ['.55', '#1B3C7A'], ['1', '#0B1830']], svg: `<circle cx="50" cy="50" r="26" fill="none" stroke="#fff" stroke-width="5"/><circle cx="39" cy="58" r="7" fill="#fff"/><circle cx="61" cy="40" r="8" fill="#fff"/><path d="M44 55L56 44" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` },
    discord: { c: [['0', '#9AA7FF'], ['.55', '#5865F2'], ['1', '#2B2F8F']], svg: `<path d="M28 38c7-5 15-7 22-7s15 2 22 7c4 11 5 21 2 29-6 4-12 6-18 6l-4-7-4 7c-6 0-12-2-18-6-3-8-2-18 2-29z" fill="#fff"/><circle cx="40" cy="50" r="4.4" fill="#5865F2"/><circle cx="60" cy="50" r="4.4" fill="#5865F2"/><path d="M43 61c4 2.6 10 2.6 14 0" stroke="#5865F2" stroke-width="3" stroke-linecap="round" fill="none"/>` },
    chrome: { c: [['0', '#FFFFFF'], ['.6', '#EEF3FF'], ['1', '#C9D8F5']], border: 1, svg: `<circle cx="50" cy="50" r="27" fill="#FFFFFF" stroke="rgba(0,0,0,.12)" stroke-width="1.4"/><path d="M50 23a27 27 0 0 1 23.4 13.5H50z" fill="#EA4335"/><path d="M73.4 36.5A27 27 0 0 1 50 77L61.7 56.8z" fill="#FBBC05"/><path d="M50 77A27 27 0 0 1 26.6 36.5L38.3 56.8z" fill="#34A853"/><circle cx="50" cy="50" r="12.5" fill="#4285F4"/><circle cx="50" cy="50" r="12.5" fill="none" stroke="#fff" stroke-width="2.4"/>` },
    firefox: { c: [['0', '#FFD36B'], ['.5', '#FF7A1A'], ['1', '#5B2A86']], svg: `<path d="M27 63c-3-17 7-37 26-40 13-2 24 4 26 15-8-6-17-4-22 4 12-1 18 5 19 14 1 11-9 21-24 21-15 0-24-6-25-14z" fill="#FFF3E6"/><path d="M33 55c5 9 17 12 28 8-9 2-19-2-23-10z" fill="#FFB020"/>` },
    spotify: { c: [['0', '#5CE68A'], ['.5', '#1DB954'], ['1', '#0A6B33']], svg: `<circle cx="50" cy="50" r="26" fill="#0E1B14" opacity=".2"/><path d="M34 41c12-4 24-2 34 4M36 51c10-3 20-2 28 3M38 61c8-2 16-2 24 2" fill="none" stroke="#fff" stroke-width="5.2" stroke-linecap="round"/>` },
    whatsapp: { c: [['0', '#5EF08B'], ['.5', '#25D366'], ['1', '#0C7A3E']], svg: `<path d="M28 50c0-12 10-22 22-22s22 10 22 22-10 22-22 22c-4 0-8-1-11-3l-12 3 3-11c-2-3-2-7-2-11z" fill="#fff"/><path d="M40 42c2 9 9 16 18 18l4-5-7-4-3 3c-3-1-6-4-7-7l3-3-4-7z" fill="#25D366"/>` },
    telegram: { c: [['0', '#7FD8FF'], ['.5', '#2AABEE'], ['1', '#1368A8']], svg: `<path d="M22 49L78 25 67 78 51 62 42 71 40 55 22 49Z" fill="#fff"/><path d="M40 55L78 25" stroke="#2AABEE" stroke-width="2.6" opacity=".5"/>` },
    youtube: { c: [['0', '#FF6B6B'], ['.5', '#FF0000'], ['1', '#9E0B0B']], svg: `<rect x="20" y="32" width="60" height="38" rx="12" fill="#fff"/><path d="M44 42v18l15-9z" fill="#FF0000"/>` },
    instagram: { c: [['0', '#FFD36B'], ['.35', '#FF5F6D'], ['.7', '#C13584'], ['1', '#5B2A86']], dir: 'diag', svg: `<rect x="28" y="28" width="44" height="44" rx="13" fill="none" stroke="#fff" stroke-width="5"/><circle cx="50" cy="50" r="10" fill="none" stroke="#fff" stroke-width="5"/><circle cx="64" cy="36" r="3.2" fill="#fff"/>` },
    netflix: { c: [['0', '#3A3A40'], ['.5', '#161618'], ['1', '#060607']], svg: `<path d="M36 25h11l17 50H53z" fill="#E50914"/><path d="M64 25H53v50h11z" fill="#B20710"/><path d="M36 25h11v50H36z" fill="#E50914"/>` },
    twitch: { c: [['0', '#C39BFF'], ['.5', '#9146FF'], ['1', '#4B1D99']], svg: `<path d="M28 23h44v34l-10 10H49L39 77V67H28z" fill="#fff"/><path d="M37 33h8v17h-8zM51 33h8v17h-8z" fill="#9146FF"/>` },
    gmail: { c: [['0', '#FFFFFF'], ['.6', '#F1F3F8'], ['1', '#D9DEE8']], border: 1, svg: `<path d="M22 34h56v36H22z" fill="#fff" stroke="rgba(0,0,0,.12)" stroke-width="1.6"/><path d="M22 34l28 20 28-20" fill="none" stroke="#EA4335" stroke-width="5" stroke-linejoin="round"/><path d="M22 36v34" stroke="#4285F4" stroke-width="5"/><path d="M78 36v34" stroke="#34A853" stroke-width="5"/>` },
    /* ---- v2.0.0: marcas novas da Loja Mamute 2.0 ---- */
    x: { c: [['0', '#3A3A40'], ['.5', '#141416'], ['1', '#000000']], svg: `<path d="M27 28h13l10 14 10-14h13L56 50l17 22H60L50 58 40 72H27l17-22z" fill="#fff"/>` },
    reddit: { c: [['0', '#FF9A5A'], ['.55', '#FF4500'], ['1', '#A82B00']], svg: `<ellipse cx="50" cy="55" rx="25" ry="18" fill="#fff"/><circle cx="40" cy="54" r="4.4" fill="#FF4500"/><circle cx="60" cy="54" r="4.4" fill="#FF4500"/><path d="M41 64c5 3.4 13 3.4 18 0" fill="none" stroke="#FF4500" stroke-width="3.4" stroke-linecap="round"/><circle cx="70" cy="36" r="5" fill="#fff"/><path d="M50 37V24l13 4" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><circle cx="67" cy="29" r="3.6" fill="#fff"/>` },
    github: { c: [['0', '#5B6070'], ['.55', '#24292F'], ['1', '#0B0D12']], svg: `<path d="M50 20c-16 0-29 13-29 29 0 13 8 23 20 27 1.5.3 2-1 2-1.8v-6c-8 1.8-10-3.8-10-3.8-1.4-3.4-3.4-4.4-3.4-4.4-2.7-1.8.2-1.8.2-1.8 3 .2 4.6 3 4.6 3 2.6 4.6 6.9 3.3 8.6 2.5.3-2 1-3.3 1.8-4-6.4-.8-13.2-3.3-13.2-14.5 0-3.2 1.1-5.8 3-7.9-.3-.8-1.3-3.8.3-7.9 0 0 2.5-.8 8 3a27 27 0 0 1 14.6 0c5.5-3.8 8-3 8-3 1.6 4.1.6 7.1.3 7.9 1.9 2.1 3 4.7 3 7.9 0 11.3-6.8 13.7-13.3 14.4 1 .9 2 2.7 2 5.5v8c0 .8.5 2.1 2 1.8 12-3.8 20-13.8 20-27 0-16-13-29-29-29z" fill="#fff"/>` },
    wikipedia: { c: [['0', '#FFFFFF'], ['.6', '#F2F4F7'], ['1', '#CFD5DD']], border: 1, svg: `<circle cx="50" cy="50" r="27" fill="#fff" stroke="rgba(0,0,0,.16)" stroke-width="2"/><path d="M30 38l8 24 7-15 4 9 5-18 5 18 4-9 6 15" fill="none" stroke="#111" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M25 38h9M62 38h13" stroke="#111" stroke-width="3.6" stroke-linecap="round"/>` },
    tiktok: { c: [['0', '#3A3A40'], ['.5', '#16161A'], ['1', '#000000']], svg: `<path d="M56 22c2 9 7 14 17 15v11c-7 0-12-2-17-6v19c0 11-8 18-18 18-9 0-16-7-16-16 0-10 8-17 19-16v11c-1 0-2-.2-3-.2-4 0-7 3-7 6.6 0 4 3 6.6 7 6.6 4.4 0 7-3 7-8V22z" fill="#fff"/><path d="M53 24c2 8 6 12 15 14" fill="none" stroke="#25F4EE" stroke-width="3" opacity=".8"/><path d="M59 26c2 8 6 12 14 13" fill="none" stroke="#FE2C55" stroke-width="3" opacity=".75"/>` },
    maps: { c: [['0', '#FFFFFF'], ['.6', '#EEF3F8'], ['1', '#C9D6E6']], border: 1, svg: `<path d="M20 34l20-8 20 8 20-8v40l-20 8-20-8-20 8z" fill="#E8F0E0"/><path d="M40 26v40M60 34v40" stroke="#fff" stroke-width="4"/><path d="M50 24c-8 0-14 6-14 14 0 10 14 24 14 24s14-14 14-24c0-8-6-14-14-14z" fill="#EA4335"/><circle cx="50" cy="38" r="5.4" fill="#fff"/>` },
    linkedin: { c: [['0', '#3AA6FF'], ['.55', '#0A66C2'], ['1', '#053A70']], svg: `<rect x="28" y="28" width="44" height="44" rx="10" fill="#fff"/><rect x="36" y="44" width="7" height="20" fill="#0A66C2"/><circle cx="39.5" cy="37" r="4.2" fill="#0A66C2"/><path d="M48 44h7v3c2-2.4 5-3.4 8-3.4 6 0 8 4 8 9v11h-7V54c0-3-1-4.6-3.6-4.6-3 0-5.4 2-5.4 5.6v9h-7z" fill="#0A66C2"/>` },
    amazon: { c: [['0', '#3A3A40'], ['.5', '#232F3E'], ['1', '#0F1720']], svg: `<path d="M24 44c12 10 34 10 48-2" fill="none" stroke="#FF9900" stroke-width="6" stroke-linecap="round"/><path d="M70 36l4 8-9 1" fill="none" stroke="#FF9900" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 62c6 3 14 3 20 0" fill="none" stroke="#FF9900" stroke-width="4" stroke-linecap="round" opacity=".85"/>` },
    mercadolivre: { c: [['0', '#FFE86B'], ['.55', '#FFE600'], ['1', '#D9B800']], svg: `<ellipse cx="50" cy="50" rx="29" ry="21" fill="#fff" stroke="#2D3277" stroke-width="3"/><path d="M34 50c3-6 8-8 12-4l4 4 4-4c4-4 9-2 12 4" fill="none" stroke="#2D3277" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="57" r="2.6" fill="#2D3277"/>` },
    drive: { c: [['0', '#FFFFFF'], ['.6', '#F2F5F9'], ['1', '#D2DAE4']], border: 1, svg: `<path d="M42 26h16l22 38H64z" fill="#FFCF3E"/><path d="M42 26L20 64h16l22-38z" fill="#34A853"/><path d="M36 64h44l-8-14H44z" fill="#4285F4"/>` },
    duolingo: { c: [['0', '#8EF05A'], ['.55', '#58CC02'], ['1', '#2A7A00']], svg: `<ellipse cx="50" cy="52" rx="26" ry="24" fill="#fff"/><circle cx="40" cy="46" r="7" fill="#58CC02"/><circle cx="60" cy="46" r="7" fill="#58CC02"/><circle cx="40" cy="46" r="3" fill="#fff"/><circle cx="60" cy="46" r="3" fill="#fff"/><path d="M44 60l6 7 6-7z" fill="#FFC800"/><path d="M40 26l6 6M60 26l-6 6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` },
    pinterest: { c: [['0', '#FF6B7A'], ['.55', '#E60023'], ['1', '#8A0014']], svg: `<circle cx="50" cy="50" r="27" fill="#fff"/><path d="M50 30c-9 0-15 6-15 14 0 5 2.6 9 6.6 10.6-.2-1.4 0-3 .6-4.6l3.2-12c-.8-1.6-1.2-3.4-1.2-5 0-3 1.8-5 4.6-5 2.6 0 4 1.8 4 4.4 0 3-1.6 7-2.6 10.4-.6 2.4.8 4.4 3.4 4.4 4.2 0 7.4-5.4 7.4-12.4 0-5.6-3.8-9.8-10.4-9.8-7.4 0-12 5.6-12 11.8 0 2 .6 3.6 1.6 4.8.4.4.4.8.4 1.4l-.6 2.6c-.2 1-.8 1.2-1.8.8-4.6-2-6.8-6.6-6.8-12 0-9 7.4-18.6 21.6-18.6 11.4 0 19 8 19 16.8 0 11.4-6.4 20-15.6 20-3 0-6-1.6-7-3.6l-2 7.4c-.6 2.4-2 5.4-3.2 7.4" fill="#E60023" transform="translate(0 0)"/>` },
    /* ---- v2.1.0: marcas novas da Loja Mamute ---- */
    chatgpt: { c: [['0', '#3AD6A4'], ['.5', '#10A37F'], ['1', '#075544']], svg: `<g fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M50 24l16 9v18l-16 9-16-9V33z"/><path d="M50 42L34 33M50 42l16-9M50 42v18"/></g><circle cx="50" cy="42" r="4.4" fill="#fff"/>` },
    gemini: { c: [['0', '#6AA8FF'], ['.5', '#4A7BF0'], ['.8', '#8E6BE8'], ['1', '#4B2E9E']], dir: 'diag', svg: `<path d="M50 20c3.4 15 11.6 23.2 26.6 26.6C61.6 50 53.4 58.2 50 73.2 46.6 58.2 38.4 50 23.4 46.6 38.4 43.2 46.6 35 50 20z" fill="#fff"/>` },
    claude: { c: [['0', '#F2A17E'], ['.5', '#D97757'], ['1', '#7E3A1C']], svg: `<g stroke="#fff" stroke-width="6.5" stroke-linecap="round"><path d="M50 26v48M30 34l40 32M70 34L30 66M26 50h48"/></g>` },
    copilot: { c: [['0', '#5BE3D0'], ['.35', '#3B9BFF'], ['.7', '#8E6BE8'], ['1', '#E05CA8']], dir: 'diag', svg: `<path d="M26 46c0-11 8-18 18-18h12c10 0 18 7 18 18 0 17-7 28-24 28S26 63 26 46z" fill="#fff"/><circle cx="40" cy="46" r="6" fill="#2B6BE0"/><circle cx="60" cy="46" r="6" fill="#8E4FD8"/>` },
    perplexity: { c: [['0', '#4FC7C9'], ['.5', '#20808D'], ['1', '#0B3B44']], svg: `<path d="M50 24v52M30 32l20 18-20 18M70 32L50 50l20 18M30 32h40" fill="none" stroke="#fff" stroke-width="5.6" stroke-linejoin="round" stroke-linecap="round"/>` },
    deepseek: { c: [['0', '#7C95FF'], ['.5', '#4D6BFE'], ['1', '#1E2C9E']], svg: `<path d="M22 56c0-13 11-22 24-22 15 0 26 9 26 21 0 10-9 17-22 17-11 0-20-5-28-16z" fill="#fff"/><path d="M68 40c7-2 11-6 13-13-8 2-13 6-16 11z" fill="#fff"/><circle cx="41" cy="48" r="4" fill="#4D6BFE"/>` },
    grok: { c: [['0', '#3A3A40'], ['.5', '#141416'], ['1', '#000000']], svg: `<circle cx="50" cy="50" r="26" fill="none" stroke="#fff" stroke-width="5"/><path d="M38 62L62 38" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` },
    canva: { c: [['0', '#2FD9E0'], ['.5', '#1FB8D6'], ['.8', '#7D2AE8'], ['1', '#4A1A8E']], dir: 'diag', svg: `<circle cx="50" cy="50" r="26" fill="#fff"/><path d="M61 41a15 15 0 1 0 0 18" fill="none" stroke="#7D2AE8" stroke-width="7.5" stroke-linecap="round"/>` },
    figma: { c: [['0', '#3A3A40'], ['.5', '#1E1E22'], ['1', '#0A0A0C']], svg: `<circle cx="41" cy="30" r="9" fill="#F24E1E"/><circle cx="59" cy="30" r="9" fill="#FF7262"/><circle cx="41" cy="50" r="9" fill="#A259FF"/><circle cx="59" cy="50" r="9" fill="#1ABCFE"/><circle cx="41" cy="70" r="9" fill="#0ACF83"/>` },
    capcut: { c: [['0', '#4A4A52'], ['.5', '#1E1E22'], ['1', '#08080A']], svg: `<rect x="24" y="24" width="52" height="52" rx="14" fill="#fff"/><path d="M36 36l28 28M64 36L36 64" stroke="#111" stroke-width="7" stroke-linecap="round"/>` },
    roblox: { c: [['0', '#F0564C'], ['.5', '#E2231A'], ['1', '#7A0B06']], svg: `<g transform="rotate(12 50 50)"><rect x="29" y="29" width="42" height="42" rx="8" fill="#fff"/><rect x="42" y="42" width="16" height="16" rx="3.5" fill="#E2231A"/></g>` },
    minecraft: { c: [['0', '#8FD96A'], ['.5', '#5BA83A'], ['1', '#244A16']], svg: `<rect x="25" y="25" width="50" height="50" rx="4" fill="#7CCB5A"/><g fill="#1E3A12"><rect x="34" y="37" width="12" height="12"/><rect x="54" y="37" width="12" height="12"/><rect x="44" y="49" width="12" height="12"/><rect x="38" y="60" width="8" height="10"/><rect x="54" y="60" width="8" height="10"/></g>` },
    threads: { c: [['0', '#3A3A40'], ['.5', '#141416'], ['1', '#000000']], svg: `<path d="M50 73c-15 0-23-9-23-23s9-23 23-23c11 0 20 6 21 16-8-4-17-3-22 2-6 6-3 15 6 15 8 0 13-6 14-15" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` },
    snapchat: { c: [['0', '#FFF65C'], ['.5', '#FFFC00'], ['1', '#D9C400']], svg: `<path d="M50 22c-10 0-17 7-17 17v6c-4 2-8 3-10 5 3 3 7 4 10 5-2 5-5 9-9 11 4 2 9 2 13 1 2 3 5 6 13 6s11-3 13-6c4 1 9 1 13-1-4-2-7-6-9-11 3-1 7-2 10-5-2-2-6-3-10-5v-6c0-10-7-17-17-17z" fill="#fff" stroke="#1B1B1B" stroke-width="2.6" stroke-linejoin="round"/>` },
    kwai: { c: [['0', '#FFA23A'], ['.5', '#FF7A00'], ['1', '#9E3E00']], svg: `<rect x="23" y="30" width="54" height="40" rx="11" fill="#fff"/><circle cx="50" cy="50" r="11.5" fill="#FF7A00"/><circle cx="50" cy="50" r="5" fill="#fff"/><rect x="60" y="35" width="10" height="5" rx="2.5" fill="#FF7A00"/>` },
    ifood: { c: [['0', '#FF5A63'], ['.5', '#EA1D2C'], ['1', '#8A0A12']], svg: `<path d="M37 25v19M31 25v11a6 6 0 0 0 12 0V25M37 44v31" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/><path d="M60 25c6 0 9 6 9 13 0 6-3 9-6 9v28" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/>` },
    uber: { c: [['0', '#3A3A40'], ['.5', '#141416'], ['1', '#000000']], svg: `<text x="50" y="60" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="28" letter-spacing="-.5" fill="#fff">Uber</text>` },
    shopee: { c: [['0', '#FF7A4A'], ['.5', '#EE4D2D'], ['1', '#8A2108']], svg: `<path d="M27 40h46l-4 33H31z" fill="#fff"/><path d="M39 40a11 11 0 0 1 22 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><text x="50" y="64" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="20" fill="#EE4D2D">S</text>` },
    booking: { c: [['0', '#2E6FD8'], ['.5', '#003580'], ['1', '#001A45']], svg: `<text x="50" y="64" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="36" fill="#fff">B.</text>` },
    notion: { c: [['0', '#FFFFFF'], ['.6', '#F2F2F2'], ['1', '#C9C9C9']], border: 1, svg: `<rect x="24" y="24" width="52" height="52" rx="10" fill="#141414"/><path d="M38 66V34l24 32V34" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` },
    globoplay: { c: [['0', '#4A8BFF'], ['.5', '#0F3FA8'], ['1', '#081C55']], svg: `<circle cx="50" cy="50" r="27" fill="#fff"/><path d="M43 35v30l25-15z" fill="#0F3FA8"/>` },
    bluetooth: { c: [['0', '#6FB4FF'], ['.55', '#1D6FF2'], ['1', '#0B2E7A']], svg: `<circle cx="50" cy="50" r="27" fill="rgba(255,255,255,.16)"/><path d="M40 37l20 16-10 8.5V28l10 8.5L40 63" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>` },
    /* ---- v2.2.0: novas marcas da Loja Mamute (música, educação, trabalho, leitura, saúde, finanças e jogos) ---- */
    deezer: { c: [['0', '#FF8A65'], ['.5', '#A238FF'], ['1', '#4A0E8F']], svg: `<rect x="24" y="52" width="14" height="8" rx="2" fill="#fff"/><rect x="40" y="44" width="14" height="8" rx="2" fill="#fff"/><rect x="56" y="36" width="18" height="8" rx="2" fill="#fff"/><rect x="40" y="60" width="14" height="8" rx="2" fill="#fff"/><rect x="56" y="52" width="18" height="8" rx="2" fill="#fff"/><rect x="56" y="68" width="18" height="8" rx="2" fill="#fff"/>` },
    soundcloud: { c: [['0', '#FFC46B'], ['.5', '#FF6A00'], ['1', '#A63A00']], svg: `<path d="M40 66h30a11 11 0 0 0 0-22 16 16 0 0 0-30-4 12 12 0 0 0 0 26z" fill="#fff"/><path d="M22 46v18M28 42v22M34 48v16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>` },
    ytmusic: { c: [['0', '#FF7A7A'], ['.5', '#FF0000'], ['1', '#8F0000']], svg: `<circle cx="50" cy="50" r="26" fill="#fff"/><circle cx="50" cy="50" r="19" fill="none" stroke="#FF0000" stroke-width="4"/><path d="M45 42v16l13-8z" fill="#FF0000"/>` },
    khan: { c: [['0', '#9BF5C4'], ['.5', '#14BF96'], ['1', '#075E4E']], svg: `<path d="M26 72c2-24 20-42 46-44 0 26-16 44-40 46 10-10 20-18 32-26-14 4-26 12-38 24z" fill="#fff"/>` },
    coursera: { c: [['0', '#7FB8FF'], ['.5', '#0056D2'], ['1', '#00296B']], svg: `<path d="M66 36a22 22 0 1 0 4 22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>` },
    slack: { c: [['0', '#8A5A9E'], ['.5', '#4A154B'], ['1', '#1E0A1F']], svg: `<rect x="44" y="22" width="8" height="22" rx="4" fill="#36C5F0"/><rect x="44" y="56" width="8" height="22" rx="4" fill="#2EB67D"/><rect x="22" y="44" width="22" height="8" rx="4" fill="#ECB22E"/><rect x="56" y="44" width="22" height="8" rx="4" fill="#E01E5A"/>` },
    trello: { c: [['0', '#6FB8FF'], ['.5', '#0079BF'], ['1', '#00456E']], svg: `<rect x="22" y="24" width="56" height="52" rx="9" fill="#fff"/><rect x="30" y="32" width="17" height="34" rx="3" fill="#0079BF"/><rect x="53" y="32" width="17" height="22" rx="3" fill="#0079BF"/>` },
    teams: { c: [['0', '#B9A2FF'], ['.5', '#6264A7'], ['1', '#2B2D5E']], svg: `<rect x="22" y="30" width="38" height="40" rx="7" fill="#fff"/><text x="41" y="59" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="26" fill="#6264A7">T</text><circle cx="68" cy="38" r="8" fill="#fff"/><path d="M56 56a12 12 0 0 1 24 0v10H56z" fill="#fff"/>` },
    kindle: { c: [['0', '#4A4A55'], ['.5', '#1E1E24'], ['1', '#050507']], svg: `<rect x="26" y="22" width="48" height="54" rx="5" fill="#fff"/><text x="50" y="64" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="34" fill="#232F3E">k</text><path d="M26 70h48" stroke="#FF9900" stroke-width="4"/>` },
    wattpad: { c: [['0', '#FFA45C'], ['.5', '#FF6126'], ['1', '#8F2A00']], svg: `<text x="50" y="66" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="900" font-size="40" fill="#fff">W</text>` },
    strava: { c: [['0', '#FFB05C'], ['.5', '#FC4C02'], ['1', '#8A2500']], svg: `<path d="M42 24L22 62h14l6-12 6 12h14z" fill="#fff"/><path d="M62 44l-9 18h9l3-6 3 6h9z" fill="#fff"/>` },
    nike: { c: [['0', '#4A4A52'], ['.5', '#111114'], ['1', '#000000']], svg: `<path d="M20 58c10 12 28 8 46-2 7-4 12-8 16-12-10 4-26 10-40 10-8 0-16-2-22 4z" fill="#fff"/>` },
    nubank: { c: [['0', '#B58CFF'], ['.5', '#820AD1'], ['1', '#3D0570']], svg: `<text x="50" y="64" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="34" fill="#fff">nu</text>` },
    inter: { c: [['0', '#FFB85C'], ['.5', '#FF7A00'], ['1', '#8F3F00']], svg: `<circle cx="50" cy="50" r="27" fill="#fff"/><text x="50" y="60" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-weight="800" font-size="26" fill="#FF7A00">in</text>` },
    freefire: { c: [['0', '#FF6B4A'], ['.5', '#E0261B'], ['1', '#4A0A08']], svg: `<path d="M50 22l26 28-26 28-26-28z" fill="#FFD35C"/><path d="M50 34c8 8 10 14 6 20-2 4-8 6-12 2-5-5-2-12 6-22z" fill="#E0261B"/>` },
    /* ---- úteis e leves (sem jogos) ---- */
    signal: { c: [['0', '#6FA8FF'], ['.5', '#3A76F0'], ['1', '#1A3FA0']], svg: `<path d="M50 24c14 0 26 10 26 24 0 13-11 24-26 24-4 0-8-1-11-3l-13 4 4-12c-4-4-6-8-6-13 0-14 12-24 26-24z" fill="#fff"/><path d="M38 44h24M38 54h16" stroke="#3A76F0" stroke-width="5" stroke-linecap="round"/>` },
    bitwarden: { c: [['0', '#4A8BFF'], ['.5', '#175DDC'], ['1', '#0A2F7A']], svg: `<path d="M50 20l24 9v19c0 16-10 27-24 32-14-5-24-16-24-32V29z" fill="#fff"/><path d="M50 34v32M36 46h28" stroke="#175DDC" stroke-width="6" stroke-linecap="round"/>` },
    vlc: { c: [['0', '#FFFFFF'], ['.6', '#F2F2F2'], ['1', '#C9C9C9']], border: 1, svg: `<path d="M42 22h16l14 54H28z" fill="#FF7A00"/><path d="M38 40h24l3 12H35zM33 60h34l3 12H30z" fill="#fff"/><rect x="24" y="74" width="52" height="7" rx="3" fill="#E65C00"/>` },
    obsidian: { c: [['0', '#3A3A44'], ['.5', '#1E1E26'], ['1', '#0A0A10']], svg: `<path d="M50 18l22 26-22 38L28 44z" fill="#8E6BE8"/><path d="M50 18l22 26H28z" fill="#B79CFF"/><path d="M50 44v38" stroke="#5A3FD6" stroke-width="3"/>` },
    fdroid: { c: [['0', '#9BE86B'], ['.5', '#5CB531'], ['1', '#2A6B12']], svg: `<path d="M36 30l-6-10M64 30l6-10" stroke="#fff" stroke-width="5" stroke-linecap="round"/><rect x="28" y="30" width="44" height="34" rx="12" fill="#fff"/><circle cx="41" cy="46" r="4" fill="#5CB531"/><circle cx="59" cy="46" r="4" fill="#5CB531"/><path d="M40 64v10M60 64v10" stroke="#fff" stroke-width="6" stroke-linecap="round"/>` },
    waze: { c: [['0', '#7FE3FF'], ['.5', '#33CCFF'], ['1', '#0A7AB8']], svg: `<path d="M50 20c15 0 27 11 27 26 0 18-27 34-27 34S23 64 23 46c0-15 12-26 27-26z" fill="#fff"/><circle cx="41" cy="44" r="4" fill="#1A2A3A"/><circle cx="59" cy="44" r="4" fill="#1A2A3A"/><path d="M41 56c5 5 13 5 18 0" fill="none" stroke="#1A2A3A" stroke-width="4" stroke-linecap="round"/>` },

  };
  /* Ícones reais da Loja (opcionais): img/store/<id>.png, gerados por
     tools/store-icons.py. O manifesto js/store-icons-manifest.js lista só os
     PNG que existem de verdade — sem ele, nenhum <img> é emitido, então não
     há 404 em massa nem custo extra em celular fraco. Com PNG, ele cobre o
     SVG desenhado; se falhar ao carregar, o <img> some e o SVG volta. */
  function brand(id) {
    const b = BRANDS[id];
    if (!b) return app('store');
    const svg = wrap(base(b.c, b.svg, { gloss: 0.24, border: b.border || 0, dir: b.dir || 'v', seal: false }));
    const real = window.STORE_REAL_ICONS;
    if (!Array.isArray(real) || real.indexOf(id) < 0) return svg;
    return `<span class="store-icon">${svg}<img src="img/store/${id}.png" alt="" loading="lazy" decoding="async" draggable="false" onload="this.parentNode.classList.add('loaded')" onerror="this.remove()"></span>`;
  }

  /* ---- Security Mamute: escudo com folha de tromba (1.4.0) ---- */
  defs.security = base([['0', '#8CF3B0'], ['.45', '#1FBF6B'], ['1', '#0A6B3A']], `
    <path d="M50 13l29 11v21c0 18-11.5 30-29 36-17.5-6-29-18-29-36V24z" fill="url(#sec-sh)"/>
    <defs><linearGradient id="sec-sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D9F7E4"/></linearGradient></defs>
    <path d="M50 30v38" stroke="#0F8F4C" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 36c-8 3-12 9-13 17M50 36c8 3 12 9 13 17M50 48c-5 2-8 5-9 9M50 48c5 2 8 5 9 9" fill="none" stroke="#0F8F4C" stroke-width="4" stroke-linecap="round" opacity=".9"/>
    <circle cx="50" cy="70" r="6.2" fill="#0F8F4C"/>
  `, { gloss: 0.26 });
  /* ---- v2.0.0: ícones dos novos apps Mamute ---- */
  defs.tempo = base([['0', '#FF8F6B'], ['.55', '#F0443C'], ['1', '#8E1526']], `<circle cx="50" cy="55" r="26" fill="none" stroke="#fff" stroke-width="6"/><path d="M50 39v16l11 7" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 19h20M50 19v8M72 31l6-6" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.conversor = base([['0', '#6FC3FF'], ['.55', '#1F7BF0'], ['1', '#0B2F8C']], `<path d="M22 36h54M64 24l12 12-12 12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M78 64H24M36 52L24 64l12 12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`, { gloss: 0.26 });
  defs.qr = base([['0', '#5B5FF0'], ['.55', '#2E2FA8'], ['1', '#111244']], `<g fill="#fff"><rect x="20" y="20" width="22" height="22" rx="4"/><rect x="58" y="20" width="22" height="22" rx="4"/><rect x="20" y="58" width="22" height="22" rx="4"/><rect x="58" y="58" width="9" height="9" rx="2"/><rect x="71" y="71" width="9" height="9" rx="2"/><rect x="58" y="71" width="9" height="9" rx="2" opacity=".85"/><rect x="71" y="58" width="9" height="9" rx="2" opacity=".85"/></g><g fill="#2E2FA8"><rect x="26" y="26" width="10" height="10" rx="2"/><rect x="64" y="26" width="10" height="10" rx="2"/><rect x="26" y="64" width="10" height="10" rx="2"/></g>`, { gloss: 0.24 });
  defs.camera = base([['0', '#8E9BB0'], ['.55', '#3B4658'], ['1', '#141A24']], `<rect x="16" y="34" width="68" height="42" rx="11" fill="#EEF3FA"/><path d="M36 34l5-8h18l5 8z" fill="#EEF3FA"/><circle cx="50" cy="55" r="14" fill="#1B2430"/><circle cx="50" cy="55" r="9" fill="#4FC3F7"/><circle cx="45" cy="50" r="3" fill="#fff" opacity=".8"/><circle cx="74" cy="43" r="3" fill="#FFD54F"/>`, { gloss: 0.26 });
  defs.gravador = base([['0', '#FF6E8B'], ['.5', '#FB2C55'], ['1', '#B00B2E']], `<rect x="38" y="18" width="24" height="38" rx="12" fill="#fff"/><path d="M28 46c0 12 9.6 21 22 21s22-9 22-21" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 67v12M38 80h24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.cofre = base([['0', '#FFD479'], ['.55', '#D99A1F'], ['1', '#6B4508']], `<circle cx="50" cy="42" r="17" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 59v24M50 70h12M50 78h9" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`, { gloss: 0.28 });
  defs.dicionario = base([['0', '#5EE6C8'], ['.55', '#169E8E'], ['1', '#0A4C56']], `<path d="M20 26c10-3 20-2 30 4 10-6 20-7 30-4v46c-10-3-20-2-30 4-10-6-20-7-30-4z" fill="#fff"/><path d="M50 30v46" stroke="#169E8E" stroke-width="5"/><path d="M28 38h14M28 47h14M58 38h14M58 47h14" stroke="#169E8E" stroke-width="4" stroke-linecap="round" opacity=".7"/>`, { gloss: 0.26 });
  defs.tradutor = base([['0', '#6FD8FF'], ['.55', '#1E8FE0'], ['1', '#0B3F86']], `<path d="M18 22h34a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H36l-10 9v-9h-8a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8z" fill="#fff"/><text x="35" y="44" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="700" fill="#1E8FE0">A</text><path d="M50 46h32a8 8 0 0 1 8 8v10a8 8 0 0 1-8 8h-6v9l-10-9H62a8 8 0 0 1-8-8V54a8 8 0 0 1 8-8z" fill="#fff" opacity=".92"/><text x="74" y="67" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="17" font-weight="700" fill="#1E8FE0">文</text>`, { gloss: 0.26 });
  defs.rascunho = base([['0', '#FFE27A'], ['.55', '#F5B400'], ['1', '#9A6300']], `<rect x="24" y="18" width="44" height="62" rx="8" fill="#fff"/><path d="M32 34h28M32 46h28M32 58h18" stroke="#C98A00" stroke-width="5" stroke-linecap="round"/><path d="M62 64l16-16 6 6-16 16-8 2z" fill="#3A2A00"/>`, { gloss: 0.26 });
  defs.tarefas = base([['0', '#7BE88F'], ['.55', '#1FAF52'], ['1', '#0B5A2A']], `<rect x="22" y="18" width="56" height="64" rx="10" fill="#fff"/><path d="M32 38l5 5 9-10M32 56l5 5 9-10" fill="none" stroke="#1FAF52" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 38h16M52 56h16M32 72h36" stroke="#1FAF52" stroke-width="5" stroke-linecap="round" opacity=".7"/>`, { gloss: 0.26 });
  defs.bussola = base([['0', '#7E9BFF'], ['.55', '#3346C9'], ['1', '#131A5C']], `<circle cx="50" cy="50" r="30" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="5"/><path d="M50 24l9 26-9 26-9-26z" fill="#fff"/><path d="M50 24l9 26H50z" fill="#FF5252"/><circle cx="50" cy="50" r="4.5" fill="#131A5C"/>`, { gloss: 0.26 });
  defs.nivel = base([['0', '#9BE7FF'], ['.55', '#2AA8C9'], ['1', '#0B4F66']], `<circle cx="50" cy="50" r="30" fill="rgba(255,255,255,.14)" stroke="#fff" stroke-width="5"/><circle cx="50" cy="50" r="20" fill="none" stroke="#fff" stroke-width="2.4" opacity=".55"/><circle cx="56" cy="46" r="9" fill="#FFE082" stroke="#fff" stroke-width="3"/><path d="M50 20v8M50 72v8M20 50h8M72 50h8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.clima = base([['0', '#8FD3FF'], ['.55', '#2E8DEB'], ['1', '#0F3F94']], `<circle cx="40" cy="38" r="14" fill="#FFD54F"/><path d="M34 68a14 14 0 0 1 2-27.8 19 19 0 0 1 36.4 5.4A11.6 11.6 0 0 1 70 68z" fill="#fff"/>`, { gloss: 0.26 });
  defs.contatos = base([['0', '#FFB46B'], ['.55', '#F07A1F'], ['1', '#8A3C08']], `<circle cx="50" cy="40" r="14" fill="#fff"/><path d="M24 78c2-16 12-24 26-24s24 8 26 24z" fill="#fff"/>`, { gloss: 0.26 });
  defs.desenho = base([['0', '#FF8FD6'], ['.55', '#C23CE0'], ['1', '#5A128C']], `<path d="M22 68c8-26 22-40 42-46-6 16-14 28-26 38" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="70" cy="66" r="12" fill="#FFD54F"/><path d="M24 78h52" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`, { gloss: 0.26 });
  defs.dados = base([['0', '#8A7CFF'], ['.55', '#4B3AD6'], ['1', '#1B1460']], `<rect x="22" y="22" width="56" height="56" rx="14" fill="#fff"/><g fill="#4B3AD6"><circle cx="36" cy="36" r="5.4"/><circle cx="64" cy="36" r="5.4"/><circle cx="50" cy="50" r="5.4"/><circle cx="36" cy="64" r="5.4"/><circle cx="64" cy="64" r="5.4"/></g>`, { gloss: 0.26 });
  defs.metronomo = base([['0', '#FFC27A'], ['.55', '#D97A1E'], ['1', '#6B3308']], `<path d="M28 80L44 24h12l16 56z" fill="#fff"/><path d="M50 70L68 34" stroke="#6B3308" stroke-width="6" stroke-linecap="round"/><rect x="62" y="26" width="14" height="10" rx="4" fill="#FF5252"/><path d="M36 68h28" stroke="#D97A1E" stroke-width="5" stroke-linecap="round"/>`, { gloss: 0.26 });
  /* ---- v2.1.0: ícones dos apps novos ---- */
  defs.adesivos = base([['0', '#FFE879'], ['.55', '#FFC61A'], ['1', '#B27A00']], `<path d="M24 22h52v42l-16 16H24z" fill="#FFF9D6"/><path d="M76 64L60 80v-16z" fill="#F2C230"/><path d="M33 36h34M33 46h34M33 56h20" stroke="#B27A00" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="18" r="6" fill="#FF5252"/>`, { gloss: 0.26 });
  defs.compras = base([['0', '#8CE8A0'], ['.55', '#1FAF52'], ['1', '#0B5A2A']], `<path d="M20 40h60l-7 34H27z" fill="#fff"/><path d="M34 40l16-20 16 20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M38 56l7 7 14-14" fill="none" stroke="#1FAF52" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`, { gloss: 0.26 });
  defs.habitos = base([['0', '#FFB86B'], ['.5', '#FF6A1A'], ['1', '#9E2A00']], `<path d="M50 16c8 12 20 20 20 38 0 12-9 22-20 22s-20-10-20-22c0-8 4-13 8-18 2 6 5 9 8 10-1-10 2-20 4-30z" fill="#fff"/><path d="M50 46c4 6 8 9 8 16 0 6-4 10-8 10s-8-4-8-10c0-7 4-10 8-16z" fill="#FFD54F"/>`, { gloss: 0.26 });
  defs.pomodoro = base([['0', '#FF7A6B'], ['.55', '#E5352B'], ['1', '#8E1526']], `<circle cx="50" cy="56" r="27" fill="#FF4B3E"/><circle cx="50" cy="56" r="27" fill="none" stroke="#fff" stroke-width="4" opacity=".55"/><path d="M50 32l-9-9 9 3 9-3z" fill="#3DBE5A"/><path d="M50 42v14l10 7" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.diario = base([['0', '#B98CFF'], ['.55', '#7A3FE0'], ['1', '#3A1478']], `<path d="M26 20h44a6 6 0 0 1 6 6v56H32a6 6 0 0 1-6-6z" fill="#fff"/><path d="M26 26a6 6 0 0 1 6-6h8v62h-8a6 6 0 0 1-6-6z" fill="#E6DAFF"/><path d="M52 14h12v26l-6-6-6 6z" fill="#FF5252"/><path d="M42 48h24M42 58h24M42 68h14" stroke="#7A3FE0" stroke-width="5" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.financas = base([['0', '#7BE8C8'], ['.55', '#12A07F'], ['1', '#064E42']], `<rect x="18" y="34" width="60" height="42" rx="10" fill="#fff"/><path d="M18 46h60" stroke="#12A07F" stroke-width="4" opacity=".5"/><rect x="54" y="48" width="26" height="18" rx="8" fill="#12A07F"/><circle cx="62" cy="57" r="4" fill="#fff"/><circle cx="70" cy="24" r="12" fill="#FFD54F"/><text x="70" y="29" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" font-weight="800" fill="#7A5200">R$</text>`, { gloss: 0.26 });
  defs.desconto = base([['0', '#FF9AC1'], ['.55', '#E0367E'], ['1', '#7A0F3E']], `<path d="M22 22h34l24 24-34 34-24-24z" fill="#fff"/><circle cx="34" cy="34" r="5" fill="#E0367E"/><text x="55" y="63" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="800" fill="#E0367E">%</text>`, { gloss: 0.26 });
  defs.senhas = base([['0', '#9AE6FF'], ['.55', '#2B9FE8'], ['1', '#0B3F86']], `<circle cx="36" cy="42" r="14" fill="none" stroke="#fff" stroke-width="7"/><path d="M46 52l28 28M62 68l8-8M54 60l8-8" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M66 26l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD54F"/>`, { gloss: 0.26 });
  defs.barras = base([['0', '#E6ECF7'], ['.55', '#9FB0CC'], ['1', '#3A4760']], `<rect x="14" y="30" width="72" height="40" rx="6" fill="#fff"/><g fill="#16202E"><rect x="20" y="36" width="4" height="28"/><rect x="27" y="36" width="2" height="28"/><rect x="32" y="36" width="5" height="28"/><rect x="40" y="36" width="2" height="28"/><rect x="45" y="36" width="4" height="28"/><rect x="52" y="36" width="2" height="28"/><rect x="57" y="36" width="6" height="28"/><rect x="66" y="36" width="2" height="28"/><rect x="71" y="36" width="4" height="28"/><rect x="78" y="36" width="2" height="28"/></g>`, { gloss: 0.26 });
  defs['relogio-mundial'] = base([['0', '#8FD3FF'], ['.55', '#2E8DEB'], ['1', '#0F3F94']], `<circle cx="50" cy="52" r="28" fill="none" stroke="#fff" stroke-width="5"/><ellipse cx="50" cy="52" rx="12" ry="28" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/><path d="M22 52h56M27 38h46M27 66h46" stroke="#fff" stroke-width="3.4" opacity=".7"/><circle cx="68" cy="28" r="14" fill="#FFD54F"/><path d="M68 20v8l6 4" fill="none" stroke="#7A5200" stroke-width="3.4" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.feriados = base([['0', '#FFB86B'], ['.55', '#F07A1F'], ['1', '#8A3C08']], `<rect x="18" y="24" width="64" height="58" rx="10" fill="#fff"/><path d="M18 38h64" stroke="#F07A1F" stroke-width="6"/><path d="M34 16v12M66 16v12" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 46l5 10 11 1.6-8 7.8 1.9 11-9.9-5.2-9.9 5.2 1.9-11-8-7.8 11-1.6z" fill="#FFB300"/>`, { gloss: 0.26 });
  defs.cores = base([['0', '#FFFFFF'], ['.55', '#DCE6F5'], ['1', '#8FA6C8']], `<circle cx="50" cy="50" r="27" fill="#fff"/><circle cx="50" cy="30" r="7" fill="#FF5252"/><circle cx="67" cy="40" r="7" fill="#FFB300"/><circle cx="67" cy="60" r="7" fill="#3DBE5A"/><circle cx="50" cy="70" r="7" fill="#2E9BF5"/><circle cx="33" cy="60" r="7" fill="#7A3FE0"/><circle cx="33" cy="40" r="7" fill="#E0367E"/>`, { gloss: 0.26 });
  defs.paleta = base([['0', '#FFD6F0'], ['.55', '#C26BFF'], ['1', '#4B1D99']], `<rect x="20" y="26" width="13" height="48" rx="6.5" fill="#FF5252"/><rect x="35" y="26" width="13" height="48" rx="6.5" fill="#FFB300"/><rect x="50" y="26" width="13" height="48" rx="6.5" fill="#3DBE5A"/><rect x="65" y="26" width="13" height="48" rx="6.5" fill="#2E9BF5"/><path d="M50 74v10" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.editor = base([['0', '#8FD8FF'], ['.55', '#3B7BE0'], ['1', '#152C7A']], `<rect x="16" y="18" width="68" height="44" rx="9" fill="#fff"/><path d="M21 54l13-13 11 11 8-8 14 14z" fill="#3DBE5A"/><circle cx="32" cy="32" r="5" fill="#FFD54F"/><path d="M22 76h56M34 70v12M50 70v12M66 70v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.teclado = base([['0', '#C9D4E6'], ['.55', '#7C8BA6'], ['1', '#2B3648']], `<rect x="12" y="30" width="76" height="40" rx="9" fill="#fff"/><g fill="#46566E"><rect x="19" y="37" width="8" height="7" rx="2"/><rect x="30" y="37" width="8" height="7" rx="2"/><rect x="41" y="37" width="8" height="7" rx="2"/><rect x="52" y="37" width="8" height="7" rx="2"/><rect x="63" y="37" width="8" height="7" rx="2"/><rect x="74" y="37" width="8" height="7" rx="2"/><rect x="19" y="47" width="8" height="7" rx="2"/><rect x="30" y="47" width="8" height="7" rx="2"/><rect x="41" y="47" width="8" height="7" rx="2"/><rect x="52" y="47" width="8" height="7" rx="2"/><rect x="63" y="47" width="8" height="7" rx="2"/><rect x="74" y="47" width="8" height="7" rx="2"/><rect x="26" y="57" width="48" height="7" rx="3"/></g>`, { gloss: 0.26 });
  defs.ruido = base([['0', '#9BF0D0'], ['.55', '#16A085'], ['1', '#064E42']], `<g fill="#fff"><rect x="18" y="42" width="7" height="16" rx="3.5"/><rect x="30" y="32" width="7" height="36" rx="3.5"/><rect x="42" y="24" width="7" height="52" rx="3.5"/><rect x="54" y="34" width="7" height="32" rx="3.5"/><rect x="66" y="40" width="7" height="20" rx="3.5"/><rect x="78" y="44" width="7" height="12" rx="3.5"/></g>`, { gloss: 0.26 });
  defs.livros = base([['0', '#FFC48A'], ['.55', '#E06A1A'], ['1', '#6B2A00']], `<path d="M16 28c12-4 24-3 34 4 10-7 22-8 34-4v46c-12-4-24-3-34 4-10-7-22-8-34-4z" fill="#fff"/><path d="M50 32v46" stroke="#E06A1A" stroke-width="5"/><path d="M24 42c6-1 12 0 18 3M24 52c6-1 12 0 18 3M58 45c6-3 12-4 18-3M58 55c6-3 12-4 18-3" fill="none" stroke="#E06A1A" stroke-width="4" stroke-linecap="round" opacity=".65"/>`, { gloss: 0.26 });
  defs.downloads = base([['0', '#8FD8FF'], ['.55', '#2E8DEB'], ['1', '#0F3F94']], `<path d="M16 30a8 8 0 0 1 8-8h16l8 10h28a8 8 0 0 1 8 8v30a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8z" fill="#fff"/><path d="M50 40v22M40 54l10 10 10-10" fill="none" stroke="#2E8DEB" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`, { gloss: 0.26 });
  defs.scanner = base([['0', '#B9C6DA'], ['.55', '#5C6E8C'], ['1', '#1E2A3E']], `<path d="M28 16h30l16 16v52a6 6 0 0 1-6 6H28a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z" fill="#fff"/><path d="M58 16l16 16H63a5 5 0 0 1-5-5z" fill="#D5DEEB"/><path d="M30 46h40M30 56h40" stroke="#5C6E8C" stroke-width="4" stroke-linecap="round" opacity=".5"/><rect x="20" y="48" width="60" height="7" rx="3.5" fill="#22D3EE" opacity=".9"/>`, { gloss: 0.26 });
  defs.atalhos = base([['0', '#FFFFFF'], ['.55', '#DCE6F5'], ['1', '#8FA6C8']], `<rect x="18" y="26" width="64" height="48" rx="12" fill="#fff"/><rect x="18" y="26" width="64" height="48" rx="12" fill="none" stroke="#B9C6DA" stroke-width="3"/><text x="50" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-size="19" font-weight="800" fill="#3A4760">Ctrl</text>`, { gloss: 0.26 });
  defs.velha = base([['0', '#9BC8FF'], ['.55', '#3B7BE0'], ['1', '#152C7A']], `<rect x="22" y="22" width="56" height="56" rx="10" fill="#fff"/><path d="M41 22v56M59 22v56M22 41h56M22 59h56" stroke="#3B7BE0" stroke-width="4"/><path d="M27 27l9 9M36 27l-9 9" stroke="#E5352B" stroke-width="4" stroke-linecap="round"/><circle cx="68.5" cy="68.5" r="5" fill="none" stroke="#1FAF52" stroke-width="4"/>`, { gloss: 0.26 });
  defs.campo = base([['0', '#FF9A8F'], ['.55', '#D93025'], ['1', '#6B0F0A']], `<circle cx="46" cy="54" r="22" fill="#1B1F2A"/><circle cx="38" cy="46" r="6" fill="#fff" opacity=".35"/><path d="M60 40l16-16M66 22h14v14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M70 22l-4-8M76 30l8 2" stroke="#FFD54F" stroke-width="5" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.sudoku = base([['0', '#FFE27A'], ['.55', '#E0A100'], ['1', '#7A5200']], `<rect x="18" y="18" width="64" height="64" rx="10" fill="#fff"/><path d="M39 18v64M61 18v64M18 39h64M18 61h64" stroke="#E0A100" stroke-width="3.4"/><g font-family="Arial,sans-serif" font-size="14" font-weight="800" fill="#7A5200" text-anchor="middle"><text x="28.5" y="35">5</text><text x="50" y="35">3</text><text x="71.5" y="56">7</text><text x="50" y="56">9</text><text x="28.5" y="77">6</text><text x="71.5" y="77">2</text></g>`, { gloss: 0.26 });
  defs.jogo2048 = base([['0', '#FFD479'], ['.55', '#E8A33D'], ['1', '#7A4A00']], `<rect x="16" y="32" width="68" height="36" rx="10" fill="#fff"/><text x="50" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-size="21" font-weight="800" fill="#7A4A00">2048</text>`, { gloss: 0.26 });
  defs.cobra = base([['0', '#8CE8A0'], ['.55', '#1FAF52'], ['1', '#0B5A2A']], `<path d="M24 70h26a10 10 0 0 0 0-20H38a10 10 0 0 1 0-20h22" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="72" cy="64" r="9" fill="#FF5252"/><path d="M72 55c2-5 6-7 10-6" fill="none" stroke="#3DBE5A" stroke-width="4" stroke-linecap="round"/>`, { gloss: 0.26 });
  defs.navegador = base([['0', '#7FE0FF'], ['.55', '#2A7BE8'], ['1', '#0B2F86']], `<rect x="14" y="22" width="72" height="58" rx="12" fill="#fff"/><path d="M14 36h72" stroke="#2A7BE8" stroke-width="4"/><circle cx="24" cy="29" r="2.6" fill="#FF5252"/><circle cx="33" cy="29" r="2.6" fill="#FFD54F"/><circle cx="42" cy="29" r="2.6" fill="#3DBE5A"/><circle cx="50" cy="58" r="13" fill="none" stroke="#2A7BE8" stroke-width="4"/><ellipse cx="50" cy="58" rx="22" ry="8" fill="none" stroke="#2A7BE8" stroke-width="3.4" transform="rotate(-24 50 58)"/>`, { gloss: 0.26 });
  defs.bluetooth = base([['0', '#8FD0FF'], ['.55', '#1E7BF0'], ['1', '#0A2E86']], `<circle cx="50" cy="50" r="27" fill="rgba(255,255,255,.16)"/><path d="M40 37l20 16-10 8.5V28l10 8.5L40 63" fill="none" stroke="#fff" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>`);
  /* ---- v2.2.0: Linux Mamute — pinguim (Tux) no azul do Alpine ---- */
  defs.linux = base([['0', '#7FD4FF'], ['.5', '#1E7BE0'], ['1', '#0A2A66']], `
    <ellipse cx="50" cy="58" rx="27" ry="30" fill="#10141C"/>
    <ellipse cx="50" cy="64" rx="17" ry="21" fill="#F7FAFF"/>
    <ellipse cx="36" cy="87" rx="10" ry="5" fill="#FFA726"/>
    <ellipse cx="64" cy="87" rx="10" ry="5" fill="#FFA726"/>
    <circle cx="50" cy="31" r="17" fill="#10141C"/>
    <ellipse cx="42.5" cy="28" rx="4.2" ry="5.2" fill="#fff"/>
    <ellipse cx="57.5" cy="28" rx="4.2" ry="5.2" fill="#fff"/>
    <circle cx="43.2" cy="28.6" r="2.1" fill="#0B0E14"/>
    <circle cx="56.8" cy="28.6" r="2.1" fill="#0B0E14"/>
    <path d="M43 35.5h14l-7 8.5z" fill="#FF9800"/>
    <path d="M31 52c-8 4-13 10-14 18 5 1 10-1 14-6z" fill="#10141C"/>
    <path d="M69 52c8 4 13 10 14 18-5 1-10-1-14-6z" fill="#10141C"/>
  `, { gloss: 0.26 });
  /* ---- v2.5.0: ícones dos úteis novos (chave = id do app, pois
     Launchpad/Dock chamam Icons.app(id)) ---- */
  defs['preco-justo'] = base([['0', '#8CE8A0'], ['.55', '#1FAF52'], ['1', '#0B5A2A']], `<path d="M28 20h44v52H28z" fill="#fff"/><path d="M28 34h44" stroke="#1FAF52" stroke-width="5"/><path d="M38 52l8 8 16-16" fill="none" stroke="#1FAF52" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="50" y="30" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="800" fill="#0B5A2A">R$/kg</text>`, { gloss: 0.26 });
  defs['energia-casa'] = base([['0', '#FFE27A'], ['.55', '#F5A400'], ['1', '#8A5200']], `<path d="M24 46L50 24l26 22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 42v34h36V42" fill="#fff"/><path d="M54 46L42 64h8l-4 12 14-20h-9z" fill="#F5A400"/>`, { gloss: 0.26 });
  defs.sono = base([['0', '#8A7CFF'], ['.55', '#4B3AD6'], ['1', '#1B1460']], `<path d="M66 20a34 34 0 1 0 14 44A27 27 0 0 1 66 20z" fill="#FFE27A"/><path d="M70 30l2.4 6 6 2.4-6 2.4L70 47l-2.4-6.2-6-2.4 6-2.4z" fill="#fff"/>`, { gloss: 0.26 });
  const APPS = ['finder', 'launchpad', 'terminal', 'notes', 'calculator', 'music', 'photos', 'settings', 'trash', 'textedit', 'about', 'update', 'folder', 'doc', 'image', 'disk', 'user', 'store', 'freefall', 'browser', 'viewer', 'archive', 'code', 'exe', 'pdf', 'security'];

  function app(name) {
    if (name === 'disk-utility') name = 'disk';
    if (name === 'system-monitor') name = 'monitor';
    if (name === 'video-player') name = 'video';
    /* Launchpad/Dock chamam Icons.app(id), não o icon do registro: sem estes
       apelidos, os úteis novos caíam no ícone genérico de documento. */
    if (name === 'senha-forte') name = 'senhas';
    if (name === 'combustivel') name = 'financas';
    if (name === 'sorteio') name = 'dados';
    if (name === 'calendar') return calendarIcon();
    const d = defs[name];
    if (!d) return defs.doc ? wrap(defs.doc) : '';
    return wrap(d);
  }

  return { sym, apple, mammoth, mammothShapes, pencil, battery, app, brand, defs };
})();
