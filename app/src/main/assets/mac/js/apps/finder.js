/* ==========================================================================
   Mamute — apps/finder.js
   Finder: sidebar, grid/list views, open files, rename with pencil, trash,
   Quick Look preview.
   ========================================================================== */
(() => {
  const uiState = { view: Store.get('finderView') || 'grid' };

  const SIDE = [
    { sec: 'Favoritos', items: [
      { path: () => FS.join(FS.home(), 'Área de Trabalho'), label: 'Área de Trabalho', icon: 'desktop' },
      { path: () => FS.join(FS.home(), 'Documentos'), label: 'Documentos', icon: 'doc' },
      { path: () => FS.join(FS.home(), 'Downloads'), label: 'Downloads', icon: 'downloadCircle' },
      { path: () => FS.join(FS.home(), 'Imagens'), label: 'Imagens', icon: 'image' },
      { path: () => FS.join(FS.home(), 'Música'), label: 'Música', icon: 'music' },
      { path: () => FS.join(FS.home(), 'Filmes'), label: 'Filmes', icon: 'play' },
    ] },
    { sec: 'Locais', items: [
      { path: () => '/', label: 'Macintosh HD', icon: 'disk' },
      { path: () => '/Applications', label: 'Aplicativos', icon: 'grid' },
      { path: () => '/Users', label: 'Usuários', icon: 'user' },
      { path: () => FS.join(FS.home(), '.Trash'), label: 'Lixeira', icon: 'trash' },
    ] },
  ];

  function fileIcon(entry) {
    if (entry.virtual && entry.appId) return Icons.app(entry.appId);
    if (entry.dir) {
      if (entry.name === '.Trash') return Icons.app('trash');
      if (entry.name === 'Applications') return Icons.app('launchpad');
      return Icons.app('folder');
    }
    return FS.iconFor(entry);
  }

  function mount(body, win, opts) {
    const st = {
      path: FS.normalize((opts && opts.path) || FS.join(FS.home(), 'Área de Trabalho')),
      hist: [], hi: -1, sel: null, entries: [], ql: null, sideOpen: false, q: '', sort: 'nome',
    };

    body.innerHTML = `
      <div class="finder app-root">
        <aside class="fd-side"></aside>
        <div class="fd-side-scrim"></div>
        <main class="fd-main">
          <div class="app-toolbar fd-toolbar">
            <button class="icon-btn fd-side-toggle" aria-label="Barra lateral">${Icons.sym('sidebar')}</button>
            <div class="fd-nav">
              <button class="icon-btn fd-back" aria-label="Voltar">${Icons.sym('chevronLeft')}</button>
              <button class="icon-btn fd-fwd" aria-label="Avançar">${Icons.sym('chevronRight')}</button>
            </div>
            <div class="fd-crumb"></div>
            <button class="icon-btn fd-empty hidden" aria-label="Esvaziar Lixeira" title="Esvaziar Lixeira">${Icons.sym('trash')}</button>
            <label class="fd-search"><span class="fd-search-ico">${Icons.sym('search')}</span><input class="fd-search-in" data-in="fdq" placeholder="Buscar nesta pasta" autocomplete="off" spellcheck="false" aria-label="Buscar nesta pasta"></label>
            <button class="icon-btn fd-sort" aria-label="Ordenar" title="Ordenar por: nome">${Icons.sym('sort')}</button>
            <button class="icon-btn fd-new" aria-label="Nova Pasta" title="Nova Pasta">${Icons.sym('plus')}</button>
            <button class="icon-btn fd-view" aria-label="Alternar visualização" title="Visualização"></button>
          </div>
          <div class="fd-content"></div>
          <div class="fd-action hidden"></div>
          <div class="fd-foot"></div>
        </main>
      </div>`;

    const root = body.querySelector('.finder');
    const sideEl = root.querySelector('.fd-side');
    const scrim = root.querySelector('.fd-side-scrim');
    const contentEl = root.querySelector('.fd-content');
    const actionEl = root.querySelector('.fd-action');
    const footEl = root.querySelector('.fd-foot');
    const crumbEl = root.querySelector('.fd-crumb');
    const btnBack = root.querySelector('.fd-back');
    const btnFwd = root.querySelector('.fd-fwd');
    const btnNew = root.querySelector('.fd-new');
    const btnView = root.querySelector('.fd-view');
    const btnEmpty = root.querySelector('.fd-empty');
    const btnSort = root.querySelector('.fd-sort');
    const searchIn = root.querySelector('.fd-search-in');

    const trashPath = () => FS.join(FS.home(), '.Trash');
    const isTrash = () => st.path === trashPath();

    function renderSide() {
      let h = '';
      SIDE.forEach((g) => {
        h += `<div class="fd-side-sec">${U.esc(g.sec)}</div>`;
        g.items.forEach((it) => {
          const p = it.path();
          h += `<button class="fd-side-item${p === st.path ? ' on' : ''}" data-path="${U.esc(p)}">${Icons.sym(it.icon)}<span>${U.esc(it.label)}</span></button>`;
        });
      });
      // Recentes (histórico de arquivos abertos no Visualizador, TextEdit, Fotos e Música)
      const rec = (Store.get('recent') || []).filter((p) => p && FS.exists(p)).slice(0, 5);
      if (rec.length) {
        h += `<div class="fd-side-sec">Recentes</div>`;
        rec.forEach((p) => {
          const nm = FS.basename(p);
          const k = /\.(zip|tar|gz|tgz|rar|7z)$/i.test(nm) ? 'archive' : (/\.(exe|dll|msi|bat|dmg|pkg|app|dylib|deb|rpm|sh|so|appimage)$/i.test(nm) ? 'exe' : (/\.(pdf)$/i.test(nm) ? 'doc' : (/\.(js|json|html|css|py|java|sh)$/i.test(nm) ? 'code' : 'doc')));
          h += `<button class="fd-side-item fd-side-rec" data-recent="${U.esc(p)}" title="${U.esc(p)}">${Icons.sym(k)}<span>${U.esc(nm)}</span></button>`;
        });
      }
      sideEl.innerHTML = h;
    }

    function renderCrumb() {
      crumbEl.innerHTML = `${Icons.sym('folder', 'fd-cr-ico')}<span class="fd-cr-name">${U.esc(FS.displayName(st.path))}</span>`;
    }

    function render() {
      const scroll = contentEl.scrollTop;
      renderSide();
      renderCrumb();
      const r = FS.list(st.path);
      const all = r.ok ? r.entries : [];
      if (st.sel && !all.some((e) => e.name === st.sel)) st.sel = null;
      const qq = st.q.trim().toLowerCase();
      let list = qq ? all.filter((e) => e.name.toLowerCase().indexOf(qq) >= 0) : all.slice();
      const sm = st.sort;
      list.sort((a, b) => {
        if (a.dir !== b.dir) return a.dir ? -1 : 1;
        if (sm === 'tam') return (b.size || 0) - (a.size || 0);
        if (sm === 'data') return (b.mtime || 0) - (a.mtime || 0);
        return a.name.localeCompare(b.name, 'pt-BR');
      });
      st.entries = list;

      if (!r.ok) {
        contentEl.innerHTML = `<div class="empty-state">${Icons.sym('folder')}<div class="es-title">Não foi possível abrir esta pasta</div><div class="es-sub">${U.esc(r.error || '')}</div></div>`;
      } else if (!all.length) {
        contentEl.innerHTML = `<div class="empty-state">${Icons.sym('folder')}<div class="es-title">${isTrash() ? 'A Lixeira está vazia' : 'Pasta vazia'}</div><div class="es-sub">${isTrash() ? 'Os itens que você mover para a Lixeira aparecem aqui.' : 'Toque em + para criar uma pasta ou abra o Terminal e crie arquivos com "touch".'}</div></div>`;
      } else if (!st.entries.length) {
        contentEl.innerHTML = `<div class="empty-state">${Icons.sym('search')}<div class="es-title">Nada encontrado</div><div class="es-sub">Nenhum item desta pasta combina com "${U.esc(st.q.trim())}".</div></div>`;
      } else if (uiState.view === 'grid') {
        contentEl.innerHTML = `<div class="fd-grid">${st.entries.map((e) => `
          <button class="fd-item${st.sel === e.name ? ' sel' : ''}" data-name="${U.esc(e.name)}">
            <span class="fd-ico">${fileIcon(e)}</span>
            <span class="fd-name">${U.esc(e.virtual ? e.name.replace(/\.app$/, '') : FS.localize(e.name).replace(/\.(txt|md|json|csv|log)$/i, ''))}</span>
          </button>`).join('')}</div>`;
      } else {
        contentEl.innerHTML = `<div class="fd-list">
          <div class="fd-head"><span style="flex:1">Nome</span><span class="fd-rdate">Data de Modificação</span><span class="fd-rsize">Tamanho</span><span class="fd-rkind">Tipo</span></div>
          ${st.entries.map((e) => `
          <div class="fd-row${st.sel === e.name ? ' sel' : ''}" data-name="${U.esc(e.name)}">
            <span class="fd-ico">${fileIcon(e)}</span>
            <span class="fd-rname">${U.esc(e.virtual ? e.name.replace(/\.app$/, '') : FS.localize(e.name))}</span>
            <span class="fd-rdate">${e.virtual ? '—' : U.fmtFinderDate(e.mtime)}</span>
            <span class="fd-rsize">${e.dir ? '--' : U.fmtBytes(e.size, 0)}</span>
            <span class="fd-rkind">${FS.describe(e)}</span>
          </div>`).join('')}
        </div>`;
      }
      contentEl.scrollTop = scroll;

      btnBack.disabled = st.hi <= 0;
      btnFwd.disabled = st.hi >= st.hist.length - 1;
      btnView.innerHTML = uiState.view === 'grid' ? Icons.sym('list') : Icons.sym('grid');
      btnNew.classList.toggle('hidden', isTrash());
      btnEmpty.classList.toggle('hidden', !isTrash() || !st.entries.length);
      btnEmpty.disabled = !st.entries.length;
      if (btnSort) { const lbl = { nome: 'nome', tam: 'tamanho', data: 'data' }[st.sort]; btnSort.title = 'Ordenar por: ' + lbl; btnSort.classList.toggle('on', st.sort !== 'nome'); btnSort.setAttribute('aria-label', 'Ordenar por ' + lbl); }

      const n = st.entries.length;
      let foot = `${n} ${n === 1 ? 'item' : 'itens'}`;
      if (qq) foot = `${n} de ${all.length} · busca "${st.q.trim()}"`;
      if (st.sel) foot += ' · 1 selecionado';
      if (isTrash() && n) foot += ' · toque em 🗑 para esvaziar';
      footEl.textContent = foot;

      renderAction();
      WM.setTitle(win, 'Arquivos Mamute', FS.displayName(st.path));
      root.classList.toggle('side-open', st.sideOpen);
      renderQl();
    }

    function renderAction() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || st.ql) { actionEl.classList.add('hidden'); return; }
      actionEl.classList.remove('hidden');
      actionEl.innerHTML = `
        <span class="fd-a-name">${U.esc(e.virtual ? e.name.replace(/\.app$/, '') : FS.localize(e.name))}</span>
        <button class="icon-btn" data-act="open" aria-label="Abrir" title="Abrir">${Icons.sym('arrowUpRight')}</button>
        <button class="pencil-btn" data-act="rename" aria-label="Renomear" title="Renomear">${Icons.pencil()}</button>
        <button class="icon-btn" data-act="dup" aria-label="Duplicar" title="Duplicar">${Icons.sym('copy')}</button>
        <button class="icon-btn del" data-act="trash" aria-label="Mover para a Lixeira" title="Mover para a Lixeira">${Icons.sym('trash')}</button>
        <button class="icon-btn" data-act="close" aria-label="Fechar" title="Fechar">${Icons.sym('xmark')}</button>`;
    }

    /* ------------------------------------------------------------ Quick Look */
    function renderQl() {
      const old = root.querySelector('.fd-ql');
      if (!st.ql) { if (old) old.remove(); if (st.qlUrl) { try { URL.revokeObjectURL(st.qlUrl); } catch (e) {} st.qlUrl = null; } return; }
      const html = `
        <div class="fd-ql">
          <div class="fd-ql-card">
            <div class="fd-ql-head">
              <span class="t">${U.esc(FS.localize(FS.basename(st.ql.path)))}</span>
              <button class="pencil-btn sm" data-ql="rename" aria-label="Renomear">${Icons.pencil()}</button>
              <button class="icon-btn" data-ql="close" aria-label="Fechar">${Icons.sym('xmark')}</button>
            </div>
            <div class="fd-ql-body">${st.ql.html}</div>
            <div class="fd-ql-meta"><span>${U.esc(st.ql.meta)}</span>${st.ql.viewer ? `<button class="fd-ql-open" data-ql="viewer">${Icons.sym('eye', '', 2)}Abrir no Visualizador</button>` : ''}</div>
          </div>
        </div>`;
      if (old) old.outerHTML = html;
      else contentEl.insertAdjacentHTML('beforeend', html);
    }

    function quickLook(entry) {
      const p = FS.join(st.path, entry.name);
      if (entry.dir) { navigate(p); return; }
      const k = FS.kindOf(entry.name);
      if (k === 'text' || k === 'code') {
        const r = FS.read(p);
        if (!r.ok) { UI.toast(r.error || 'Não foi possível abrir'); return; }
        st.ql = { path: p, html: `<pre>${U.esc((r.data || '(arquivo vazio)').slice(0, 40000))}</pre>`, meta: `${FS.describe(entry)} · ${U.fmtBytes(r.size || 0)} · modificado ${U.fmtFinderDate(entry.mtime)}`, viewer: true };
      } else if (k === 'image') {
        const rb = FS.readBytes(p, 12 * 1024 * 1024);
        if (rb && rb.ok) {
          const ext = (entry.name.split('.').pop() || '').toLowerCase();
          const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : ext === 'bmp' ? 'image/bmp' : 'image/jpeg';
          if (st.qlUrl) { try { URL.revokeObjectURL(st.qlUrl); } catch (e) {} }
          st.qlUrl = URL.createObjectURL(new Blob([rb.bytes], { type: mime }));
          st.ql = { path: p, html: `<div class="fd-ql-img"><img alt="${U.esc(entry.name)}" src="${st.qlUrl}"></div>`, meta: `${FS.describe(entry)} · ${U.fmtBytes(entry.size)}`, viewer: true };
        } else {
          st.ql = { path: p, html: `<div class="empty-state">${Icons.sym('image')}<div class="es-title">Imagem</div><div class="es-sub">${U.esc(entry.name)} — ${U.fmtBytes(entry.size)}</div></div>`, meta: `${FS.describe(entry)} · ${U.fmtBytes(entry.size)}`, viewer: true };
        }
      } else {
        const rb = FS.readBytes(p, 8 * 1024 * 1024);
        const info = rb && rb.ok && window.MamuteFiles ? MamuteFiles.detect(entry.name, rb.bytes) : null;
        st.ql = info
          ? { path: p, html: `<div class="fd-ql-insp"><div class="fd-ql-insp-ico">${fileIcon(entry)}</div><div class="fd-ql-insp-t">${U.esc(info.label)}</div><div class="fd-ql-insp-s"><span class="vw-chip plat-${info.color}"><i></i>${U.esc(info.platform)}</span><span class="vw-chip">${U.esc(info.sizeText)}</span>${info.extractable ? '<span class="vw-chip">Pode extrair</span>' : ''}</div>${info.warning ? `<div class="fd-ql-insp-w">${U.esc(info.warning)}</div>` : ''}</div>`, meta: `${info.label} · ${info.platform} · ${info.signature}`, viewer: true }
          : { path: p, html: `<div class="empty-state">${Icons.sym('doc')}<div class="es-title">Pré-visualização indisponível</div><div class="es-sub">${U.esc(entry.name)} · ${U.fmtBytes(entry.size)}</div></div>`, meta: `${FS.describe(entry)} · ${U.fmtBytes(entry.size)}`, viewer: true };
      }
      render();
    }

    /* ------------------------------------------------------------ actions */
    function navigate(p, push = true) {
      const np = FS.normalize(p);
      if (push) { st.hist = st.hist.slice(0, st.hi + 1); st.hist.push(np); st.hi = st.hist.length - 1; }
      st.path = np; st.sel = null; st.ql = null; st.sideOpen = false; st.q = '';
      if (searchIn) searchIn.value = '';
      render();
    }

    function openEntry(name) {
      const e = st.entries.find((x) => x.name === name);
      if (!e) return;
      if (e.virtual && e.appId) { WM.open(e.appId); st.sel = null; render(); return; }
      const p = FS.join(st.path, e.name);
      if (e.dir) { navigate(p); return; }
      const k = FS.kindOf(e.name);
      if (k === 'text') { WM.open('textedit', { path: p }); st.sel = null; render(); return; }
      if (k === 'image') { WM.open('photos', { path: p }); st.sel = null; render(); return; }
      if (k === 'video') { WM.open('video-player', { path: p }); st.sel = null; render(); return; }
      WM.open('viewer', { path: p }); st.sel = null; render();
    }

    /* ------------------------------------------------------------ compactar / extrair */
    function compressSelected() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || e.virtual) { UI.toast('Selecione um arquivo ou pasta'); return; }
      const src = FS.join(st.path, e.name);
      const dot = e.name.lastIndexOf('.');
      const base = (dot > 0 && !e.dir ? e.name.slice(0, dot) : e.name) || 'arquivo';
      const dest = FS.uniquePath(st.path, base + '.zip');
      try {
        const r = MamuteArchive.compress([src], dest, 'zip');
        if (!r || !r.ok) throw new Error((r && r.error) || 'falhou');
        st.sel = FS.basename(dest);
        render();
        UI.toast('Compactado em ' + FS.basename(dest) + ' (' + MamuteFiles.fmtBytes(r.size || 0) + ')', 2000);
      } catch (err) { UI.toast('Não foi possível compactar: ' + (err.message || err), 2400); }
    }
    function extractSelected() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || e.virtual || e.dir) { UI.toast('Selecione um arquivo compactado'); return; }
      const p = FS.join(st.path, e.name);
      const rb = FS.readBytes(p, 24 * 1024 * 1024);
      if (!rb || !rb.ok) { UI.toast('Não foi possível ler o arquivo'); return; }
      try {
        const r = MamuteArchive.extractTo(rb.bytes, e.name, st.path);
        st.sel = FS.basename(r.target);
        render();
        UI.toast('Extraído: ' + r.files + (r.files === 1 ? ' arquivo' : ' arquivos') + ' em “' + FS.basename(r.target) + '”', 2200);
        U.haptic(10);
      } catch (err) { UI.toast('Não foi possível extrair: ' + (err.message || err), 2400); }
    }
    function canExtract(entry) {
      if (!entry || entry.dir || entry.virtual) return false;
      const k = FS.kindOf(entry.name);
      if (k !== 'archive') return false;
      return /\.(zip|tar|tgz|gz|tar\.gz)$/i.test(entry.name);
    }

    function renameSelected() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || e.virtual) { UI.toast('Este item não pode ser renomeado'); return; }
      UI.sheet({
        title: 'Renomear',
        message: 'Digite o novo nome para “' + FS.localize(e.name) + '”.',
        input: true, value: e.name, confirmLabel: 'Renomear', selectBase: true,
      }).then((v) => {
        if (v == null) return;
        const nn = String(v).trim();
        if (!nn || nn === e.name) return;
        if (/[\/\\]/.test(nn)) { UI.toast('O nome não pode conter “/”'); return; }
        const dest = FS.join(st.path, nn);
        if (FS.exists(dest)) { UI.toast('Já existe um item com esse nome'); return; }
        const r = FS.mv(FS.join(st.path, e.name), dest);
        if (!r.ok) { UI.toast(r.error || 'Não foi possível renomear'); return; }
        st.sel = nn;
        if (st.ql && st.ql.path === FS.join(st.path, e.name)) st.ql.path = dest;
        render();
        UI.toast('Renomeado para “' + nn + '”');
      });
    }

    function duplicateSelected() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || e.virtual) return;
      const src = FS.join(st.path, e.name);
      const dot = e.name.lastIndexOf('.');
      const base = dot > 0 ? e.name.slice(0, dot) : e.name;
      const ext = dot > 0 ? e.name.slice(dot) : '';
      const dest = FS.uniquePath(st.path, `${base} cópia${ext}`);
      const r = FS.cp(src, dest);
      if (r.ok) { st.sel = FS.basename(dest); render(); UI.toast('Cópia criada'); } else UI.toast(r.error || 'Não foi possível duplicar');
    }

    function trashSelected() {
      const e = st.entries.find((x) => x.name === st.sel);
      if (!e || e.virtual) return;
      if (isTrash()) { UI.toast('Este item já está na Lixeira'); return; }
      const r = FS.moveToTrash(FS.join(st.path, e.name));
      if (!r.ok) { UI.toast(r.error || 'Não foi possível mover'); return; }
      st.sel = null;
      render();
      UI.toast('Movido para a Lixeira');
    }

    function newFolder() {
      if (isTrash()) return;
      const p = FS.uniquePath(st.path, 'Nova Pasta');
      const r = FS.mkdir(p);
      if (!r.ok) { UI.toast(r.error || 'Não foi possível criar a pasta'); return; }
      st.sel = FS.basename(p);
      render();
      UI.toast('Pasta criada');
      UI.haptic(10);
    }

    function emptyTrash() {
      UI.sheet({
        title: 'Esvaziar Lixeira?',
        message: `Os ${st.entries.length} itens da Lixeira serão apagados deste aparelho. Esta ação não pode ser desfeita.`,
        confirmLabel: 'Esvaziar', danger: true,
      }).then((ok) => {
        if (!ok) return;
        FS.emptyTrash();
        st.sel = null;
        render();
        UI.toast('Lixeira esvaziada');
      });
    }

    function itemMenu(e, name, x, y) {
      const entry = st.entries.find((v) => v.name === name);
      if (!entry) return;
      const items = [];
      const k = FS.kindOf(entry.name);
      items.push({ label: entry.dir || entry.virtual ? 'Abrir' : (k === 'text' || k === 'image' || k === 'code' ? 'Abrir' : 'Abrir no Visualizador Mamute'), icon: 'arrowUpRight', action: () => { st.sel = name; openEntry(name); } });
      if (!entry.dir && !entry.virtual && k !== 'text' && k !== 'image' && k !== 'code') items.push({ label: 'Visualização Rápida', icon: 'eye', action: () => { st.sel = name; quickLook(entry); } });
      if (!entry.dir && !entry.virtual && (k === 'code' || k === 'text')) items.push({ label: 'Abrir no TextEdit', icon: 'text', action: () => { WM.open('textedit', { path: FS.join(st.path, entry.name) }); } });
      if (canExtract(entry)) items.push({ label: 'Extrair aqui', icon: 'archive', action: () => { st.sel = name; render(); extractSelected(); } });
      if (!entry.virtual && !entry.name.endsWith('.zip')) items.push({ label: 'Comprimir em ZIP', icon: 'archive', action: () => { st.sel = name; render(); compressSelected(); } });
      if (!entry.virtual) {
        items.push({ sep: true });
        items.push({ label: 'Renomear', icon: 'pencil', action: () => { st.sel = name; render(); renameSelected(); } });
        items.push({ label: 'Duplicar', icon: 'copy', action: () => { st.sel = name; render(); duplicateSelected(); } });
        items.push({ sep: true });
        items.push({ label: 'Mover para a Lixeira', icon: 'trash', danger: true, action: () => { st.sel = name; render(); trashSelected(); } });
      }
      UI.menu(x, y, items);
    }

    /* ------------------------------------------------------------ events */
    contentEl.addEventListener('click', (ev) => {
      const ql = ev.target.closest('[data-ql]');
      if (ql) {
        if (ql.dataset.ql === 'close') { st.ql = null; render(); }
        else if (ql.dataset.ql === 'viewer') { const p = st.ql.path; st.ql = null; render(); WM.open('viewer', { path: p }); }
        else if (ql.dataset.ql === 'rename') { const name = FS.basename(st.ql.path); st.ql = null; st.sel = name; render(); renameSelected(); }
        return;
      }
      if (ev.target.closest('.fd-ql')) { st.ql = null; render(); return; }
      const it = ev.target.closest('.fd-item, .fd-row');
      if (!it) { if (st.sel) { st.sel = null; render(); } return; }
      const name = it.dataset.name;
      if (st.sel === name) openEntry(name);
      else { st.sel = name; render(); U.haptic(6); }
    });

    contentEl.addEventListener('contextmenu', (ev) => {
      const it = ev.target.closest('.fd-item, .fd-row');
      if (!it) return;
      ev.preventDefault();
      st.sel = it.dataset.name; render();
      itemMenu(null, it.dataset.name, ev.clientX, ev.clientY);
    });

    U.longPress(contentEl, (ev) => {
      const it = ev.target.closest('.fd-item, .fd-row');
      if (!it) return;
      st.sel = it.dataset.name; render();
      itemMenu(null, it.dataset.name, ev.clientX, ev.clientY);
    });

    actionEl.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]');
      if (!b) return;
      const a = b.dataset.act;
      if (a === 'open') openEntry(st.sel);
      else if (a === 'rename') renameSelected();
      else if (a === 'dup') duplicateSelected();
      else if (a === 'trash') trashSelected();
      else if (a === 'close') { st.sel = null; render(); }
    });

    sideEl.addEventListener('click', (ev) => {
      const rc = ev.target.closest('[data-recent]');
      if (rc) { const p = rc.dataset.recent; st.sideOpen = false; root.classList.remove('side-open'); if (window.openPath) openPath(p); else navigate(FS.dirname(p)); return; }
      const b = ev.target.closest('.fd-side-item');
      if (!b) return;
      navigate(b.dataset.path);
    });
    scrim.addEventListener('click', () => { st.sideOpen = false; root.classList.remove('side-open'); });

    root.querySelector('.fd-side-toggle').addEventListener('click', () => { st.sideOpen = !st.sideOpen; root.classList.toggle('side-open', st.sideOpen); });
    btnBack.addEventListener('click', () => { if (st.hi > 0) { st.hi--; st.path = st.hist[st.hi]; st.sel = null; st.ql = null; render(); } });
    btnFwd.addEventListener('click', () => { if (st.hi < st.hist.length - 1) { st.hi++; st.path = st.hist[st.hi]; st.sel = null; st.ql = null; render(); } });
    btnNew.addEventListener('click', newFolder);
    if (btnSort) btnSort.addEventListener('click', () => { const ord = ['nome', 'tam', 'data']; st.sort = ord[(ord.indexOf(st.sort) + 1) % ord.length]; render(); });
    if (searchIn) {
      searchIn.addEventListener('input', () => { st.q = searchIn.value; render(); });
      searchIn.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { searchIn.value = ''; st.q = ''; render(); searchIn.blur(); } });
    }
    btnEmpty.addEventListener('click', emptyTrash);
    btnView.addEventListener('click', () => {
      uiState.view = uiState.view === 'grid' ? 'list' : 'grid';
      Store.set('finderView', uiState.view);
      render();
    });

    const onFs = U.debounce((d) => {
      if (!d || d.path === st.path || FS.dirname(st.path) === d.path || true) render();
    }, 120);
    const offFs = Bus.on('fs', onFs);
    const onStore = (d) => {
      if (!d) return;
      if (d.key === 'username') { st.path = FS.normalize(st.path); render(); }
      else if (d.key === 'recent') renderSide();
    };
    const offStore = Bus.on('store', onStore);

    // initial history
    navigate(st.path, true);

    return {
      state: st,
      newFolder, renameSelected, duplicateSelected, trashSelected, compressSelected, extractSelected, navigate, refresh: render,
      onReopen(o) { if (o && o.path) navigate(o.path); },
      onClose() { offFs(); offStore(); if (st.qlUrl) { try { URL.revokeObjectURL(st.qlUrl); } catch (e) {} } return true; },
      onBack() {
        if (st.ql) { st.ql = null; render(); return true; }
        if (st.sideOpen) { st.sideOpen = false; root.classList.remove('side-open'); return true; }
        if (st.sel) { st.sel = null; render(); return true; }
        if (st.hi > 0) { btnBack.click(); return true; }
        return false;
      },
    };
  }

  registerApp({
    id: 'finder', name: 'Arquivos Mamute', icon: 'finder', w: 0.96, h: 0.92, minW: 320, minH: 360, top: 0.3,
    menus(win) {
      const inst = win.inst;
      return [
        { title: 'Arquivo', items: [
          { label: 'Nova Janela de Arquivos', icon: 'plus', action: () => WM.open('finder', { path: FS.home() }) },
          { label: 'Nova Pasta', icon: 'folder', action: () => inst && inst.newFolder() },
          { label: 'Comprimir em ZIP', icon: 'archive', action: () => inst && inst.compressSelected(), disabled: () => !(inst && inst.state.sel) },
          { label: 'Extrair aqui', icon: 'archive', action: () => inst && inst.extractSelected(), disabled: () => !(inst && inst.state.sel) },
          { sep: true },
          { label: 'Fechar Janela', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
        { title: 'Editar', items: [
          { label: 'Renomear', icon: 'pencil', action: () => inst && inst.renameSelected(), disabled: () => !(inst && inst.state.sel) },
          { label: 'Duplicar', icon: 'copy', action: () => inst && inst.duplicateSelected(), disabled: () => !(inst && inst.state.sel) },
          { label: 'Mover para a Lixeira', icon: 'trash', danger: true, action: () => inst && inst.trashSelected(), disabled: () => !(inst && inst.state.sel) },
        ] },
        { title: 'Visualizar', items: [
          { label: 'Como Ícones', icon: 'grid', action: () => { uiState.view = 'grid'; Store.set('finderView', 'grid'); inst && inst.refresh(); } },
          { label: 'Como Lista', icon: 'list', action: () => { uiState.view = 'list'; Store.set('finderView', 'list'); inst && inst.refresh(); } },
        ] },
      ];
    },
    mount,
  });
})();
