/* ==========================================================================
   Mamute — apps/textedit.js
   TextEdit: opens any text file from the sandboxed filesystem. Read-only
   until you tap the pencil; edits autosave to the file.
   ========================================================================== */
(() => {
  function mount(body, win, opts) {
    const path = FS.normalize((opts && opts.path) || FS.join(FS.home(), 'Documentos', 'Sem título.txt'));
    const st = { editing: !!(opts && opts.edit), dirty: false, size: Store.get('teFont') || 15, missing: false, saveTimer: null };

    body.innerHTML = `
      <div class="te app-root">
        <div class="app-toolbar te-bar">
          <button class="icon-btn te-back" aria-label="Voltar" title="Fechar">${Icons.sym('chevronLeft')}</button>
          <div class="te-name"></div>
          <button class="icon-btn te-minus" aria-label="Diminuir letra" title="Diminuir letra">${Icons.sym('minus')}</button>
          <button class="icon-btn te-plus" aria-label="Aumentar letra" title="Aumentar letra">${Icons.sym('plus')}</button>
          <button class="pencil-btn te-edit" aria-label="Editar" title="Editar">${Icons.pencil()}</button>
        </div>
        <div class="te-paper"><textarea class="te-area" spellcheck="false" autocapitalize="sentences" autocomplete="off"></textarea></div>
        <div class="te-foot"><span class="te-count"></span><span class="te-state"></span></div>
      </div>`;

    const root = body.querySelector('.te');
    const nameEl = root.querySelector('.te-name');
    const area = root.querySelector('.te-area');
    const countEl = root.querySelector('.te-count');
    const stateEl = root.querySelector('.te-state');
    const btnEdit = root.querySelector('.te-edit');

    function load() {
      const r = FS.read(path);
      if (r.ok) {
        area.value = r.data || '';
        st.missing = false;
      } else {
        const s = FS.stat(path);
        if (!s.exists) { st.missing = true; area.value = ''; }
        else { area.value = ''; st.missing = true; }
      }
      st.dirty = false;
      updateMeta();
      autoGrow();
      try { Store.addRecent(path); } catch (e) {}
    }

    function autoGrow() {
      area.style.height = 'auto';
      area.style.height = Math.max(area.scrollHeight, 120) + 'px';
    }

    function words() {
      const t = area.value.trim();
      return t ? t.split(/\s+/).length : 0;
    }

    function updateMeta() {
      const w = words();
      countEl.textContent = `${w} ${w === 1 ? 'palavra' : 'palavras'} · ${area.value.length} caracteres`;
      stateEl.className = 'te-state';
      if (st.dirty) { stateEl.innerHTML = `${Icons.sym('refresh')} Salvando…`; }
      else if (st.missing) { stateEl.innerHTML = 'Arquivo novo'; }
      else { stateEl.classList.add('saved'); stateEl.innerHTML = `${Icons.sym('check')} Salvo neste aparelho`; }
    }

    function save(now) {
      clearTimeout(st.saveTimer);
      st.saveTimer = null;
      if (!st.dirty) return;
      const r = FS.write(path, area.value);
      if (!r.ok) { UI.toast(r.error || 'Não foi possível salvar'); return; }
      st.dirty = false; st.missing = false;
      updateMeta();
    }

    function scheduleSave() {
      st.dirty = true;
      updateMeta();
      clearTimeout(st.saveTimer);
      st.saveTimer = setTimeout(() => save(true), 650);
    }

    function applyEditMode() {
      area.readOnly = !st.editing;
      root.classList.toggle('editing', st.editing);
      btnEdit.classList.toggle('editing', st.editing);
      btnEdit.setAttribute('aria-label', st.editing ? 'Concluir edição' : 'Editar');
      btnEdit.title = st.editing ? 'Concluir edição' : 'Editar';
      btnEdit.innerHTML = st.editing ? Icons.sym('check', '', 2.4) : Icons.pencil();
      if (st.editing) {
        area.focus();
        const len = area.value.length;
        try { area.setSelectionRange(len, len); } catch (e) {}
      } else {
        save(true);
        area.blur();
      }
    }

    function applyFont() {
      area.style.fontSize = st.size + 'px';
      autoGrow();
    }

    area.addEventListener('input', () => { scheduleSave(); autoGrow(); });
    area.addEventListener('blur', () => { if (st.dirty) save(true); });

    btnEdit.addEventListener('click', () => {
      U.haptic(8);
      if (!st.editing) {
        // If the file vanished, (re)create on save.
        st.editing = true;
        applyEditMode();
      } else {
        st.editing = false;
        applyEditMode();
      }
    });

    root.querySelector('.te-back').addEventListener('click', () => { save(true); WM.close(win); });
    root.querySelector('.te-minus').addEventListener('click', () => { st.size = U.clamp(st.size - 1, 11, 26); Store.set('teFont', st.size); applyFont(); });
    root.querySelector('.te-plus').addEventListener('click', () => { st.size = U.clamp(st.size + 1, 11, 26); Store.set('teFont', st.size); applyFont(); });

    const offFs = Bus.on('fs', (d) => {
      if (!d || d.path !== FS.dirname(path) || st.editing || st.dirty) return;
      const s = FS.stat(path);
      if (s.exists) load();
    });

    nameEl.innerHTML = `${Icons.sym('folder')}<span>${U.esc(FS.localize(FS.basename(FS.dirname(path))))}</span>`;
    nameEl.title = path;
    WM.setTitle(win, 'TextEdit Mamute', FS.localize(FS.basename(path)));
    load();
    applyFont();
    if (st.editing) applyEditMode(); else { area.readOnly = true; btnEdit.classList.toggle('editing', false); }

    return {
      save: () => save(true),
      onClose() { save(true); offFs(); return true; },
      onBack() {
        if (st.editing) { st.editing = false; applyEditMode(); return true; }
        save(true);
        return false;
      },
    };
  }

  registerApp({
    id: 'textedit', name: 'TextEdit Mamute', icon: 'textedit', w: 0.96, h: 0.86, minW: 300, minH: 300, top: 0.24,
    menus(win) {
      return [
        { title: 'Arquivo', items: [
          { label: 'Editar Texto', icon: 'pencil', action: () => { const b = win.el.querySelector('.te-edit'); if (b) b.click(); } },
          { sep: true },
          { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
        { title: 'Formatar', items: [
          { label: 'Aumentar Letra', icon: 'plus', action: () => { const b = win.el.querySelector('.te-plus'); if (b) b.click(); } },
          { label: 'Diminuir Letra', icon: 'minus', action: () => { const b = win.el.querySelector('.te-minus'); if (b) b.click(); } },
        ] },
      ];
    },
    mount,
  });
})();
