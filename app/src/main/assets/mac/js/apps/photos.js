/* ==========================================================================
   Mamute — apps/photos.js
   Fotos: biblioteca com miniaturas e visualizador em tela cheia (setas,
   deslizar e teclado). Mostra também as imagens reais guardadas em
   ~/Imagens (dentro da pasta Mamute OS) e importa fotos do aparelho pelo
   seletor do Android (SAF), copiando-as para dentro da pasta Mamute OS.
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
  const IMG_DIR = () => FS.home() + '/Imagens';
  const isPreview = () => { try { return !!(Native.raw && typeof Native.raw._emit === 'function'); } catch (e) { return false; } };
  const stripExt = (n) => String(n || 'Foto').replace(/\.[^.]+$/, '');

  function mount(body, win, opts) {
    const st = { idx: -1 };
    let real = [];
    let local = [];

    body.innerHTML = `
      <div class="ph app-root">
        <div class="app-toolbar ph-bar">
          <div class="tb-title">Biblioteca</div>
          <span class="ph-count"></span>
          <span class="tb-grow"></span>
          <span class="ph-note" aria-live="polite"></span>
          <button class="btn ph-import" type="button">${Icons.sym('plus')}<span>Importar fotos</span></button>
          <input class="ph-file" type="file" accept="image/*" multiple hidden aria-hidden="true" tabindex="-1">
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
    const countEl = root.querySelector('.ph-count');
    const noteEl = root.querySelector('.ph-note');
    const fileInput = root.querySelector('.ph-file');

    const items = () => real.concat(local, LIB);

    function loadReal() {
      real = [];
      const dir = IMG_DIR();
      const r = FS.list(dir);
      if (r && r.ok) {
        r.entries.forEach((e) => {
          if (e.dir || FS.kindOf(e.name) !== 'image') return;
          const p = FS.join(dir, e.name);
          const u = FS.uri(p);
          if (!u) return;
          real.push({ src: u, name: stripExt(e.name), day: 'No aparelho', path: p });
        });
      }
    }

    function renderGrid() {
      const list = items();
      countEl.textContent = `${list.length} ${list.length === 1 ? 'foto' : 'fotos'}`;
      const days = [];
      list.forEach((p, i) => {
        let g = days.find((d) => d.day === p.day);
        if (!g) { g = { day: p.day, items: [] }; days.push(g); }
        g.items.push({ p, i });
      });
      scrollEl.innerHTML = days.map((g) => `
        <div class="ph-day">${U.esc(g.day)}</div>
        <div class="ph-grid">${g.items.map(({ p, i }) => `<button class="ph-cell" data-i="${i}" aria-label="${U.esc(p.name)}"><img src="${p.src}" alt="${U.esc(p.name)}" loading="lazy" draggable="false"></button>`).join('')}</div>`).join('');
    }

    function refresh() {
      const open = st.idx >= 0 ? items()[st.idx] : null;
      loadReal();
      renderGrid();
      if (st.idx >= 0) {
        const list = items();
        const idx = open ? list.findIndex((p) => p.src === open.src) : -1;
        if (idx >= 0) show(idx); else closeLight();
      }
    }

    function show(i) {
      const list = items();
      if (!list.length) return;
      st.idx = (i + list.length) % list.length;
      const p = list[st.idx];
      lbImg.src = p.src;
      lbImg.alt = p.name;
      lbImg.style.animation = 'none';
      void lbImg.offsetWidth;
      lbImg.style.animation = '';
      lbName.textContent = p.name;
      lbFoot.textContent = `${st.idx + 1} de ${list.length} · ${p.day}`;
      light.classList.remove('hidden');
    }
    function closeLight() { st.idx = -1; light.classList.add('hidden'); }

    function doImport() {
      U.haptic(6);
      if (!isPreview() && window.Native && typeof Native.importFile === 'function') {
        noteEl.textContent = 'Escolha as fotos no seletor do aparelho…';
        try { Native.importFile('image/*', IMG_DIR(), 'image'); }
        catch (e) { noteEl.textContent = 'Não foi possível abrir o seletor de fotos.'; }
      } else {
        fileInput.click();
      }
    }

    root.querySelector('.ph-import').addEventListener('click', doImport);
    fileInput.addEventListener('change', () => {
      const files = Array.from(fileInput.files || []);
      fileInput.value = '';
      if (!files.length) return;
      let done = 0;
      files.forEach((f) => {
        const rd = new FileReader();
        rd.onload = () => {
          local.unshift({ src: String(rd.result || ''), name: stripExt(f.name), day: 'Importada agora' });
          done++;
          if (done === files.length) {
            refresh();
            noteEl.textContent = files.length === 1 ? 'Foto adicionada à biblioteca.' : `${files.length} fotos adicionadas à biblioteca.`;
          }
        };
        rd.onerror = () => { noteEl.textContent = 'Não foi possível ler a foto escolhida.'; };
        rd.readAsDataURL(f);
      });
    });

    const offNative = Bus.on('native', (ev) => {
      if (!ev || ev.event !== 'import' || ev.kind !== 'image') return;
      if (ev.ok) {
        noteEl.textContent = `Foto importada: ${ev.name || 'imagem'}`;
        refresh();
        try { UI.toast('Foto guardada na pasta Mamute OS'); } catch (e) {}
      } else if (ev.error) {
        noteEl.textContent = ev.error;
      }
    });
    const offFs = Bus.on('fs', (ev) => { if (ev && ev.path === IMG_DIR()) refresh(); });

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

    loadReal();
    renderGrid();

    if (opts && opts.path) {
      const bn = FS.basename(opts.path);
      const i = items().findIndex((p) => (p.path && FS.basename(p.path) === bn) || FS.basename(p.src) === bn);
      if (i >= 0) show(i);
    }

    return {
      refresh,
      onClose() {
        window.removeEventListener('keydown', onKey);
        offNative(); offFs();
        return true;
      },
      onBack() { if (st.idx >= 0) { closeLight(); return true; } return false; },
    };
  }

  registerApp({
    id: 'photos', name: 'Fotos Mamute', icon: 'photos', w: 0.97, h: 0.93, minW: 300, minH: 360, top: 0.25,
    menus(win) {
      return [{ title: 'Visualizar', items: [
        { label: 'Importar Fotos…', icon: 'plus', action: () => { const b = win.el.querySelector('.ph-import'); if (b) b.click(); } },
        { label: 'Fechar Visualizador', shortcut: 'Esc', action: () => { const b = win.el.querySelector('.ph-lb-close'); if (b) b.click(); } },
        { sep: true },
        { label: 'Fechar Janela', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
