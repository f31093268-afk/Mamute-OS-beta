/* ==========================================================================
   Mamute — apps/notes.js
   Notas: estilo Notas list + editor. Saved to ~/Library/Notes/notes.json
   inside the app's private storage.
   ========================================================================== */
(() => {
  const notesPath = () => FS.join(FS.home(), 'Library', 'Notes', 'notes.json');

  function seedNotes() {
    const now = Date.now();
    return [
      { id: U.uid(), title: 'Bem-vindo ao Notas', body: 'Tudo o que você escrever aqui fica salvo apenas neste aparelho.\n\nUse o lápis para renomear a nota. O texto é salvo sozinho enquanto você digita.\n\nDica: o Terminal também enxerga este arquivo em ~/Library/Notes/notes.json.', created: now - 3600e3, updated: now - 120e3 },
      { id: U.uid(), title: 'Ideias para o projeto', body: '• Explorar o Terminal Mamute com "ls", "cd" e "grep"\n• Trocar o papel de parede em Ajustes Mamute\n• Renomear o Mamute em "Sobre o Mamute"\n• Atualizar o app pelo botão Atualizar na barra superior', created: now - 86400e3, updated: now - 86400e3 },
    ];
  }

  function loadNotes() {
    const r = FS.read(notesPath());
    if (r.ok) {
      try {
        const arr = JSON.parse(r.data || '[]');
        if (Array.isArray(arr)) return arr;
      } catch (e) {}
    }
    const seeded = seedNotes();
    FS.ensureDir(FS.dirname(notesPath()));
    FS.write(notesPath(), JSON.stringify(seeded, null, 1));
    return seeded;
  }

  function fmtListDate(ts) {
    const d = new Date(ts), now = new Date();
    if (d.toDateString() === now.toDateString()) return 'Hoje ' + U.fmtClock(d);
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Ontem ' + U.fmtClock(d);
    if (d.getFullYear() === now.getFullYear()) return `${d.getDate()} de ${U.MONTHS_S[d.getMonth()]} ${U.fmtClock(d)}`;
    return `${U.pad2(d.getDate())}/${U.pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function fmtLongDate(ts) {
    const d = new Date(ts);
    return `${d.getDate()} de ${U.MONTHS[d.getMonth()]} de ${d.getFullYear()} às ${U.fmtClock(d)}`;
  }

  function mount(body, win, opts) {
    let notes = loadNotes();
    const st = { selId: null, editing: false, q: '', saveTimer: null, dirty: false };

    body.innerHTML = `
      <div class="notes app-root">
        <aside class="nt-list-pane">
          <div class="nt-list-head">
            <div class="nt-search">${Icons.sym('search')}<input type="search" placeholder="Pesquisar" aria-label="Pesquisar notas" autocapitalize="off" autocomplete="off" spellcheck="false"></div>
            <button class="pencil-btn nt-new" aria-label="Nova nota" title="Nova nota">${Icons.sym('plus', '', 2.4)}</button>
          </div>
          <div class="nt-list"></div>
          <div class="nt-list-foot"></div>
        </aside>
        <main class="nt-editor-pane">
          <div class="nt-bar">
            <button class="icon-btn nt-back" aria-label="Voltar">${Icons.sym('chevronLeft')}</button>
            <span class="nt-date"></span>
            <button class="pencil-btn sm nt-rename" aria-label="Renomear nota" title="Renomear nota">${Icons.pencil()}</button>
            <button class="icon-btn nt-del" aria-label="Apagar nota" title="Apagar nota">${Icons.sym('trash')}</button>
          </div>
          <div class="nt-paper">
            <input class="nt-title" placeholder="Título" aria-label="Título da nota" autocomplete="off" spellcheck="false">
            <textarea class="nt-body" placeholder="Comece a escrever…" aria-label="Texto da nota" spellcheck="false"></textarea>
          </div>
          <div class="nt-empty hidden">${Icons.app('notes')}<div class="t1">Nenhuma nota selecionada</div><div class="t2">Escolha uma nota à esquerda ou toque em + para criar uma nova.</div></div>
          <div class="nt-foot"><span class="nt-meta"></span></div>
        </main>
      </div>`;

    const root = body.querySelector('.notes');
    const listEl = root.querySelector('.nt-list');
    const listFoot = root.querySelector('.nt-list-foot');
    const searchEl = root.querySelector('.nt-search input');
    const titleEl = root.querySelector('.nt-title');
    const bodyEl = root.querySelector('.nt-body');
    const dateEl = root.querySelector('.nt-date');
    const paperEl = root.querySelector('.nt-paper');
    const emptyEl = root.querySelector('.nt-empty');
    const metaEl = root.querySelector('.nt-meta');
    const footEl = root.querySelector('.nt-foot');

    const sel = () => notes.find((n) => n.id === st.selId) || null;

    function persist() {
      clearTimeout(st.saveTimer);
      st.saveTimer = null;
      st.dirty = false;
      FS.ensureDir(FS.dirname(notesPath()));
      FS.write(notesPath(), JSON.stringify(notes, null, 1));
    }

    function schedulePersist() {
      st.dirty = true;
      clearTimeout(st.saveTimer);
      st.saveTimer = setTimeout(persist, 500);
      metaEl.textContent = 'Salvando…';
    }

    function renderList() {
      const q = st.q.trim().toLowerCase();
      const items = notes
        .filter((n) => !q || (n.title + ' ' + n.body).toLowerCase().includes(q))
        .sort((a, b) => b.updated - a.updated);
      if (!items.length) {
        listEl.innerHTML = `<div class="nt-empty">${Icons.sym('search')}<div class="t1">${q ? 'Nada encontrado' : 'Sem notas'}</div><div class="t2">${q ? 'Tente outra palavra.' : 'Toque em + para criar sua primeira nota.'}</div></div>`;
      } else {
        listEl.innerHTML = items.map((n) => {
          const title = (n.title || '').trim() || 'Nova Nota';
          const preview = (n.body || '').trim().replace(/\s+/g, ' ') || 'Sem texto adicional';
          return `<button class="nt-item${n.id === st.selId ? ' sel' : ''}" data-id="${U.esc(n.id)}">
            <span class="nt-i-title">${U.esc(title)}</span>
            <span class="nt-i-sub">${U.esc(preview.slice(0, 140))}</span>
            <span class="nt-i-date">${U.esc(fmtListDate(n.updated))}</span>
          </button>`;
        }).join('');
      }
      listFoot.textContent = `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'} · salvas neste aparelho`;
    }

    function renderEditor() {
      const n = sel();
      root.classList.toggle('nt-editing', st.editing && !!n);
      if (!n) {
        paperEl.classList.add('hidden'); footEl.classList.add('hidden');
        emptyEl.classList.remove('hidden');
        dateEl.textContent = '';
        return;
      }
      paperEl.classList.remove('hidden'); footEl.classList.remove('hidden');
      emptyEl.classList.add('hidden');
      if (document.activeElement !== titleEl) titleEl.value = n.title || '';
      if (document.activeElement !== bodyEl) bodyEl.value = n.body || '';
      dateEl.textContent = fmtLongDate(n.updated);
      metaEl.textContent = 'Salvo neste aparelho';
      autoGrow();
      WM.setTitle(win, 'Notas Mamute', (n.title || '').trim() || 'Nota');
    }

    function autoGrow() {
      bodyEl.style.height = 'auto';
      bodyEl.style.height = Math.max(bodyEl.scrollHeight, 160) + 'px';
    }

    function select(id, editing) {
      st.selId = id;
      st.editing = !!editing;
      renderList();
      renderEditor();
      if (editing) {
        setTimeout(() => { const n = sel(); if (!n) return; if (!(n.title || '').trim()) titleEl.focus(); else bodyEl.focus(); }, 60);
      }
    }

    function newNote() {
      const now = Date.now();
      const n = { id: U.uid(), title: '', body: '', created: now, updated: now };
      notes.unshift(n);
      persist();
      st.q = ''; searchEl.value = '';
      select(n.id, true);
      U.haptic(10);
    }

    function deleteNote() {
      const n = sel();
      if (!n) return;
      const name = (n.title || '').trim() || 'Nova Nota';
      UI.sheet({ title: 'Apagar nota?', message: `“${name}” será apagada deste aparelho. Não dá para desfazer.`, confirmLabel: 'Apagar', danger: true }).then((ok) => {
        if (!ok) return;
        notes = notes.filter((x) => x.id !== n.id);
        persist();
        const next = notes.slice().sort((a, b) => b.updated - a.updated)[0];
        st.editing = false;
        select(next ? next.id : null, false);
        UI.toast('Nota apagada');
      });
    }

    function renameNote() {
      const n = sel();
      if (!n) { UI.toast('Crie ou selecione uma nota primeiro'); return; }
      UI.sheet({ title: 'Renomear nota', message: 'Digite um novo título.', input: true, value: n.title || '', placeholder: 'Título da nota', confirmLabel: 'Renomear' }).then((v) => {
        if (v == null) return;
        n.title = String(v).trim();
        n.updated = Date.now();
        persist();
        renderList();
        renderEditor();
      });
    }

    function onEdit() {
      const n = sel();
      if (!n) return;
      n.title = titleEl.value;
      n.body = bodyEl.value;
      n.updated = Date.now();
      schedulePersist();
      // keep the list preview in sync without stealing focus
      const item = listEl.querySelector(`.nt-item[data-id="${n.id}"]`);
      if (item) {
        item.querySelector('.nt-i-title').textContent = (n.title || '').trim() || 'Nova Nota';
        item.querySelector('.nt-i-sub').textContent = (n.body || '').trim().replace(/\s+/g, ' ').slice(0, 140) || 'Sem texto adicional';
        item.querySelector('.nt-i-date').textContent = fmtListDate(n.updated);
      }
      dateEl.textContent = fmtLongDate(n.updated);
      autoGrow();
    }

    titleEl.addEventListener('input', onEdit);
    bodyEl.addEventListener('input', onEdit);
    titleEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); bodyEl.focus(); } });
    titleEl.addEventListener('blur', () => { if (st.dirty) { persist(); renderList(); renderEditor(); } });
    bodyEl.addEventListener('blur', () => { if (st.dirty) { persist(); renderList(); renderEditor(); } });

    listEl.addEventListener('click', (e) => {
      const it = e.target.closest('.nt-item');
      if (!it) return;
      if (st.dirty) persist();
      select(it.dataset.id, true);
    });
    searchEl.addEventListener('input', () => { st.q = searchEl.value; renderList(); });
    root.querySelector('.nt-new').addEventListener('click', newNote);
    root.querySelector('.nt-rename').addEventListener('click', renameNote);
    root.querySelector('.nt-del').addEventListener('click', deleteNote);
    root.querySelector('.nt-back').addEventListener('click', () => { if (st.dirty) persist(); st.editing = false; renderEditor(); });

    const offStore = Bus.on('store', (d) => {
      if (d && d.key === 'username') { persist(); notes = loadNotes(); st.selId = null; renderList(); renderEditor(); }
    });

    // Initial selection
    const first = notes.slice().sort((a, b) => b.updated - a.updated)[0];
    st.selId = first ? first.id : null;
    st.editing = false;
    renderList();
    renderEditor();
    if (opts && opts.newNote) newNote();

    return {
      newNote, renameNote,
      onReopen(o) { if (o && o.newNote) newNote(); },
      onClose() { if (st.dirty) persist(); offStore(); return true; },
      onBack() {
        if (st.dirty) persist();
        if (st.editing) { st.editing = false; renderEditor(); return true; }
        return false;
      },
    };
  }

  registerApp({
    id: 'notes', name: 'Notas Mamute', icon: 'notes', w: 0.97, h: 0.92, minW: 320, minH: 360, top: 0.25,
    menus(win) {
      const inst = win.inst;
      return [
        { title: 'Arquivo', items: [
          { label: 'Nova Nota', icon: 'plus', shortcut: '⌘N', action: () => inst && inst.newNote() },
          { label: 'Renomear Nota', icon: 'pencil', action: () => inst && inst.renameNote() },
          { sep: true },
          { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
      ];
    },
    mount,
  });
})();
