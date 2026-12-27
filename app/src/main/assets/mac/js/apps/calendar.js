/* ==========================================================================
   Mamute — apps/calendar.js
   Calendário: visão mensal em português, eventos por dia salvos em
   ~/Library/Calendar/events.json (somente neste aparelho).
   ========================================================================== */
(() => {
  const evPath = () => FS.join(FS.home(), 'Library', 'Calendar', 'events.json');
  const key = (d) => `${d.getFullYear()}-${U.pad2(d.getMonth() + 1)}-${U.pad2(d.getDate())}`;
  const parseKey = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  function loadEvents() {
    const r = FS.read(evPath());
    if (r.ok) {
      try { const a = JSON.parse(r.data || '[]'); if (Array.isArray(a)) return a; } catch (e) {}
    }
    const t = new Date();
    const d1 = key(t);
    const tmr = new Date(t); tmr.setDate(t.getDate() + 1);
    const seed = [
      { id: U.uid(), date: d1, title: 'Explorar o Terminal', time: '10:00' },
      { id: U.uid(), date: key(tmr), title: 'Trocar o papel de parede', time: '15:30' },
    ];
    FS.ensureDir(FS.dirname(evPath()));
    FS.write(evPath(), JSON.stringify(seed, null, 1));
    return seed;
  }

  function mount(body, win) {
    let events = loadEvents();
    const today = new Date();
    const st = { view: new Date(today.getFullYear(), today.getMonth(), 1), sel: key(today) };

    body.innerHTML = `
      <div class="cal app-root">
        <div class="app-toolbar cal-bar">
          <button class="icon-btn cal-prev" aria-label="Mês anterior">${Icons.sym('chevronLeft')}</button>
          <div class="cal-title"></div>
          <button class="icon-btn cal-next" aria-label="Próximo mês">${Icons.sym('chevronRight')}</button>
          <button class="btn small cal-today">Hoje</button>
          <button class="btn small primary cal-add">${Icons.sym('plus')}Evento</button>
        </div>
        <div class="cal-weekdays">${U.WEEKDAYS_S.map((w) => `<span>${w}</span>`).join('')}</div>
        <div class="cal-grid"></div>
        <div class="cal-agenda">
          <div class="cal-ag-head"><span class="t1"></span><span class="t2"></span></div>
          <div class="cal-events"></div>
        </div>
      </div>`;

    const root = body.querySelector('.cal');
    const titleEl = root.querySelector('.cal-title');
    const gridEl = root.querySelector('.cal-grid');
    const agT1 = root.querySelector('.cal-ag-head .t1');
    const agT2 = root.querySelector('.cal-ag-head .t2');
    const evEl = root.querySelector('.cal-events');

    function persist() {
      FS.ensureDir(FS.dirname(evPath()));
      FS.write(evPath(), JSON.stringify(events, null, 1));
    }

    function renderGrid() {
      const y = st.view.getFullYear(), m = st.view.getMonth();
      titleEl.textContent = `${U.MONTHS[m]} de ${y}`;
      const first = new Date(y, m, 1);
      const offset = first.getDay();
      const start = new Date(y, m, 1 - offset);
      const tk = key(today);
      let html = '';
      for (let i = 0; i < 42; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const k = key(d);
        const out = d.getMonth() !== m;
        const evs = events.filter((e) => e.date === k).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
        const dots = evs.slice(0, 3).map(() => '<i></i>').join('');
        html += `<button class="cal-cell${out ? ' out' : ''}${k === tk ? ' today' : ''}${k === st.sel ? ' sel' : ''}" data-k="${k}">
          <span class="cal-day">${d.getDate()}</span>
          <span class="cal-dots">${dots}</span>
        </button>`;
        if (i === 34 && d.getMonth() !== m && new Date(start.getFullYear(), start.getMonth(), start.getDate() + 35).getMonth() !== m) break;
      }
      gridEl.innerHTML = html;
    }

    function renderAgenda() {
      const d = parseKey(st.sel);
      agT1.textContent = `${d.getDate()} de ${U.MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
      agT2.textContent = U.WEEKDAYS[d.getDay()];
      const evs = events.filter((e) => e.date === st.sel).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      if (!evs.length) {
        evEl.innerHTML = `<div class="cal-noev">Nenhum evento neste dia.<br>Toque em “+ Evento” para adicionar.</div>`;
        return;
      }
      evEl.innerHTML = evs.map((e) => `
        <div class="cal-ev" data-id="${U.esc(e.id)}">
          <span class="cal-ev-bar"></span>
          <div class="cal-ev-main">
            <div class="cal-ev-t">${U.esc(e.title)}</div>
            <div class="cal-ev-time">${e.time ? U.esc(e.time) : 'Dia inteiro'}</div>
          </div>
          <button class="icon-btn cal-ev-del" aria-label="Apagar evento">${Icons.sym('trash')}</button>
        </div>`).join('');
    }

    function render() { renderGrid(); renderAgenda(); }

    function addEvent() {
      const d = parseKey(st.sel);
      UI.sheet({
        title: 'Novo evento',
        message: `Em ${d.getDate()} de ${U.MONTHS[d.getMonth()]} de ${d.getFullYear()}.`,
        inputs: [
          { name: 'title', label: 'Evento', placeholder: 'Ex.: Reunião com a equipe', value: '', maxlength: 80 },
          { name: 'time', label: 'Horário (opcional)', placeholder: '09:00', value: '09:00', inputmode: 'numeric', maxlength: 5 },
        ],
        confirmLabel: 'Adicionar',
      }).then((v) => {
        if (!v) return;
        const title = String(v.title || '').trim();
        if (!title) { UI.toast('Digite um nome para o evento'); return; }
        let time = String(v.time || '').trim();
        if (time && !/^\d{1,2}(:\d{2})?$/.test(time)) { UI.toast('Horário inválido. Use HH:MM'); return; }
        if (/^\d{1,2}$/.test(time)) time += ':00';
        events.push({ id: U.uid(), date: st.sel, title, time });
        persist();
        render();
        UI.toast('Evento adicionado');
      });
    }

    gridEl.addEventListener('click', (e) => {
      const c = e.target.closest('.cal-cell');
      if (!c) return;
      st.sel = c.dataset.k;
      const d = parseKey(st.sel);
      if (d.getMonth() !== st.view.getMonth() || d.getFullYear() !== st.view.getFullYear()) st.view = new Date(d.getFullYear(), d.getMonth(), 1);
      U.haptic(6);
      render();
    });
    evEl.addEventListener('click', (e) => {
      const b = e.target.closest('.cal-ev-del');
      if (!b) return;
      const row = b.closest('.cal-ev');
      events = events.filter((x) => x.id !== row.dataset.id);
      persist();
      render();
      UI.toast('Evento apagado');
    });
    root.querySelector('.cal-prev').addEventListener('click', () => { st.view = new Date(st.view.getFullYear(), st.view.getMonth() - 1, 1); renderGrid(); });
    root.querySelector('.cal-next').addEventListener('click', () => { st.view = new Date(st.view.getFullYear(), st.view.getMonth() + 1, 1); renderGrid(); });
    root.querySelector('.cal-today').addEventListener('click', () => { st.view = new Date(today.getFullYear(), today.getMonth(), 1); st.sel = key(new Date()); render(); });
    root.querySelector('.cal-add').addEventListener('click', addEvent);

    render();
    WM.setTitle(win, 'Calendário Mamute');
    return {
      onReopen() { render(); },
    };
  }

  registerApp({
    id: 'calendar', name: 'Calendário Mamute', icon: 'calendar', w: 0.97, h: 0.93, minW: 320, minH: 420, top: 0.25,
    menus(win) {
      return [
        { title: 'Arquivo', items: [
          { label: 'Novo Evento', icon: 'plus', action: () => { const b = win.el.querySelector('.cal-add'); if (b) b.click(); } },
          { label: 'Ir para Hoje', icon: 'calendar', action: () => { const b = win.el.querySelector('.cal-today'); if (b) b.click(); } },
          { sep: true },
          { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
      ];
    },
    mount,
  });
})();
