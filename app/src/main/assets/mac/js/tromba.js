/* ==========================================================================
   Mamute — js/tromba.js
   Tromba Mamute (1.4.0): menu radial próprio do Mamute OS. Ao tocar no ícone
   de tromba na barra de menus, as ações rápidas abrem em leque (como as
   folhas de uma tromba de mamute) em volta de um arco guia:
     Arquivos · Terminal · Mamute AI · Security · Janelas · Ajustes
   Fecha com Esc, tocando fora ou escolhendo uma ação. Teclado: setas + Enter.
   ========================================================================== */
(() => {
  const ITEMS = [
    { id: 'finder', label: 'Arquivos', icon: 'folder', run: () => WM.open('finder') },
    { id: 'terminal', label: 'Terminal', icon: 'terminal', run: () => WM.open('terminal') },
    { id: 'ai', label: 'Mamute AI', icon: 'sparkles', run: () => WM.open('freefall') },
    { id: 'security', label: 'Security', icon: 'shieldCheck', run: () => WM.open('security') },
    { id: 'windows', label: 'Janelas', icon: 'grid', run: () => { const b = document.getElementById('mb-windows'); if (b) b.click(); } },
    { id: 'settings', label: 'Ajustes', icon: 'gear', run: () => WM.open('settings') },
  ];
  const A0 = 98, A1 = 176; // graus: de baixo para a esquerda
  let open = false, el = null, btn = null, lastFocus = null;

  function geom() {
    const r = btn.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.bottom + 6;
    const R = Math.max(104, Math.min(210, Math.min(window.innerHeight * 0.56, cx - 34)));
    return { cx, cy, R };
  }
  function place() {
    if (!el || !open) return;
    const { cx, cy, R } = geom();
    const n = ITEMS.length;
    const pts = ITEMS.map((it, i) => {
      const a = (A0 + (A1 - A0) * (n === 1 ? 0 : i / (n - 1))) * Math.PI / 180;
      return { x: cx + R * Math.cos(a), y: cy + R * Math.sin(a), a };
    });
    const arc = el.querySelector('.tb-arc');
    if (arc) {
      const a0 = A0 * Math.PI / 180, a1 = A1 * Math.PI / 180;
      const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0), x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
      arc.setAttribute('d', `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1} Z`);
    }
    el.querySelectorAll('.tb-item').forEach((b, i) => {
      b.style.left = pts[i].x + 'px';
      b.style.top = pts[i].y + 'px';
      b.style.setProperty('--i', i);
      b.style.setProperty('--ang', (A0 + (A1 - A0) * i / (n - 1)) + 'deg');
    });
    const hub = el.querySelector('.tb-hub');
    if (hub) { hub.style.left = cx + 'px'; hub.style.top = cy + 'px'; }
  }
  function build() {
    el.innerHTML = '<svg class="tb-svg" aria-hidden="true"><path class="tb-arc" fill="none"/></svg>' +
      '<div class="tb-hub" aria-hidden="true">' + Icons.mammoth() + '</div>' +
      ITEMS.map((it) => '<button class="tb-item" role="menuitem" tabindex="-1" data-id="' + it.id + '" aria-label="' + U.esc(it.label) + '">' +
        '<span class="tb-ico">' + Icons.sym(it.icon) + '</span><span class="tb-lbl">' + U.esc(it.label) + '</span></button>').join('');
    el.addEventListener('click', (ev) => {
      const it = ev.target.closest('.tb-item');
      if (it) { const def = ITEMS.find((x) => x.id === it.dataset.id); close(); if (def) setTimeout(() => def.run(), 60); return; }
      if (ev.target === el || ev.target.classList.contains('tb-svg')) close();
    });
    el.addEventListener('keydown', (ev) => {
      const items = Array.from(el.querySelectorAll('.tb-item'));
      const cur = items.indexOf(document.activeElement);
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); (items[(cur + 1 + items.length) % items.length] || items[0]).focus(); }
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); (items[(cur - 1 + items.length) % items.length] || items[0]).focus(); }
    });
    el.addEventListener('focusin', (ev) => { const it = ev.target.closest && ev.target.closest('.tb-item'); if (it) { el.querySelectorAll('.tb-item.on').forEach((x) => x.classList.remove('on')); it.classList.add('on'); } });
  }
  function show() {
    if (open || !el) return;
    open = true; lastFocus = document.activeElement;
    el.classList.remove('hidden');
    place();
    requestAnimationFrame(() => { el.classList.add('on'); });
    const first = el.querySelector('.tb-item'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 40);
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
  function close() {
    if (!open) return;
    open = false;
    el.classList.remove('on');
    setTimeout(() => { if (!open) el.classList.add('hidden'); }, 160);
    if (btn) btn.setAttribute('aria-expanded', 'false');
    try { if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function toggle() { if (open) close(); else show(); }
  function init() {
    el = document.getElementById('tromba');
    btn = document.getElementById('mb-tromba');
    if (!el || !btn) return;
    btn.innerHTML = Icons.sym('trunk') + '<span class="sr-only">Tromba Mamute</span>';
    btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.addEventListener('click', (ev) => { ev.stopPropagation(); toggle(); });
    build();
    window.addEventListener('resize', place);
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && open) { ev.preventDefault(); ev.stopPropagation(); close(); } }, true);
    document.addEventListener('pointerdown', (ev) => { if (open && el && !el.contains(ev.target) && !btn.contains(ev.target)) close(); }, true);
    Bus.on('wm:change', () => { if (open) place(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.MamuteTromba = { open: show, close, toggle, isOpen: () => open, items: ITEMS };
})();
