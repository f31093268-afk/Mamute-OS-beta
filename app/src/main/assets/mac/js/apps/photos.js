/* ==========================================================================
   Mamute — apps/photos.js
   Fotos: biblioteca com miniaturas e visualizador em tela cheia (setas,
   deslizar e teclado).
   ========================================================================== */
(() => {
  const LIB = [
    { src: 'img/photo-1.jpg', name: 'Pôr do sol na serra', day: 'Hoje' },
    { src: 'img/photo-2.jpg', name: 'Lago espelhado', day: 'Hoje' },
    { src: 'img/photo-3.jpg', name: 'Trilha na floresta', day: 'Hoje' },
    { src: 'img/photo-4.jpg', name: 'Cidade à noite', day: 'Ontem' },
    { src: 'img/album-cover.jpg', name: 'Capa do álbum Sequoia', day: 'Ontem' },
    { src: 'img/wall-sequoia.jpg', name: 'Papel de parede Sequoia', day: 'Ontem' },
    { src: 'img/wall-sonoma.jpg', name: 'Papel de parede Sonoma', day: 'Ontem' },
    { src: 'img/wall-ventura.jpg', name: 'Papel de parede Ventura', day: 'Ontem' },
  ];

  function mount(body, win, opts) {
    const st = { idx: -1 };

    body.innerHTML = `
      <div class="ph app-root">
        <div class="app-toolbar ph-bar">
          <div class="tb-title">Biblioteca</div>
          <span class="ph-count"></span>
        </div>
        <div class="ph-scroll"></div>
        <div class="ph-light hidden">
          <div class="ph-lb-top">
            <span class="ph-lb-name"></span>
            <button class="icon-btn ph-lb-close" aria-label="Fechar">${Icons.sym('xmark')}</button>
          </div>
          <div class="ph-lb-stage">
            <img alt="" draggable="false">
            <button class="ph-lb-nav prev" aria-label="Anterior">${Icons.sym('chevronLeft')}</button>
            <button class="ph-lb-nav next" aria-label="Próxima">${Icons.sym('chevronRight')}</button>
          </div>
          <div class="ph-lb-foot"></div>
        </div>
      </div>`;

    const root = body.querySelector('.ph');
    const scrollEl = root.querySelector('.ph-scroll');
    const light = root.querySelector('.ph-light');
    const lbImg = light.querySelector('img');
    const lbName = light.querySelector('.ph-lb-name');
    const lbFoot = light.querySelector('.ph-lb-foot');

    root.querySelector('.ph-count').textContent = `${LIB.length} fotos`;

    function renderGrid() {
      const days = [];
      LIB.forEach((p, i) => {
        let g = days.find((d) => d.day === p.day);
        if (!g) { g = { day: p.day, items: [] }; days.push(g); }
        g.items.push({ p, i });
      });
      scrollEl.innerHTML = days.map((g) => `
        <div class="ph-day">${U.esc(g.day)}</div>
        <div class="ph-grid">${g.items.map(({ p, i }) => `<button class="ph-cell" data-i="${i}" aria-label="${U.esc(p.name)}"><img src="${p.src}" alt="${U.esc(p.name)}" loading="lazy" draggable="false"></button>`).join('')}</div>`).join('');
    }

    function show(i) {
      st.idx = (i + LIB.length) % LIB.length;
      const p = LIB[st.idx];
      lbImg.src = p.src;
      lbImg.alt = p.name;
      lbImg.style.animation = 'none';
      void lbImg.offsetWidth;
      lbImg.style.animation = '';
      lbName.textContent = p.name;
      lbFoot.textContent = `${st.idx + 1} de ${LIB.length} · ${p.day}`;
      light.classList.remove('hidden');
    }
    function closeLight() { st.idx = -1; light.classList.add('hidden'); }

    scrollEl.addEventListener('click', (e) => {
      const c = e.target.closest('.ph-cell');
      if (c) show(Number(c.dataset.i));
    });
    light.querySelector('.ph-lb-close').addEventListener('click', closeLight);
    light.querySelector('.ph-lb-nav.prev').addEventListener('click', (e) => { e.stopPropagation(); show(st.idx - 1); });
    light.querySelector('.ph-lb-nav.next').addEventListener('click', (e) => { e.stopPropagation(); show(st.idx + 1); });

    // swipe on the stage
    const stage = light.querySelector('.ph-lb-stage');
    let sx = 0, sy = 0, tracking = false;
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tracking = true; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', (e) => {
      if (!tracking) return; tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) { show(st.idx + (dx < 0 ? 1 : -1)); U.haptic(6); }
    });
    stage.addEventListener('pointercancel', () => { tracking = false; });

    function onKey(e) {
      if (WM.focused() !== win || st.idx < 0) return;
      if (e.key === 'ArrowLeft') { show(st.idx - 1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { show(st.idx + 1); e.preventDefault(); }
      else if (e.key === 'Escape') { closeLight(); e.preventDefault(); }
    }
    window.addEventListener('keydown', onKey);

    renderGrid();

    if (opts && opts.path) {
      const bn = FS.basename(opts.path);
      const i = LIB.findIndex((p) => FS.basename(p.src) === bn);
      if (i >= 0) show(i);
    }

    return {
      onClose() { window.removeEventListener('keydown', onKey); return true; },
      onBack() { if (st.idx >= 0) { closeLight(); return true; } return false; },
    };
  }

  registerApp({
    id: 'photos', name: 'Fotos Mamute', icon: 'photos', w: 0.97, h: 0.93, minW: 300, minH: 360, top: 0.25,
    menus(win) {
      return [{ title: 'Visualizar', items: [
        { label: 'Fechar Visualizador', shortcut: 'Esc', action: () => { const b = win.el.querySelector('.ph-lb-close'); if (b) b.click(); } },
        { sep: true },
        { label: 'Fechar Janela', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
