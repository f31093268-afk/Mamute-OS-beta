/* ==========================================================================
   Mamute OS 2.1 — apps/plus3.js
   Adesivos Mamute, Compras Mamute, Hábitos Mamute, Pomodoro Mamute,
   Diário Mamute, Finanças Mamute, Desconto Mamute, Senhas Mamute,
   Cores Mamute, Paleta Mamute, Relógio Mundial Mamute, Feriados Mamute,
   Teclado Mamute, Ruído Mamute e Atalhos Mamute.
   Tudo funciona no aparelho e salva dentro da pasta Mamute OS.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const LIB = (...p) => K.home('Library', ...p);
  const pad2 = (n) => String(n).padStart(2, '0');
  const today = (d = new Date()) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  const dayAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return today(d); };
  const brl = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const hhmm = (d = new Date()) => pad2(d.getHours()) + ':' + pad2(d.getMinutes());

  /* ======================================================================
     Adesivos Mamute — notas adesivas coloridas na tela
     ====================================================================== */
  registerApp({
    id: 'adesivos', name: 'Adesivos Mamute', icon: 'adesivos', w: 0.94, h: 0.92, minW: 320, minH: 280, top: 0.2, singleton: true,
    mount(body, win) {
      const P = LIB('Adesivos', 'notes.json');
      const COLORS = [['amarelo', '#FFE27A', '#6B4E00'], ['rosa', '#FFB3C7', '#7A1F3D'], ['azul', '#A9D8FF', '#0B3F86'], ['verde', '#B7F0C2', '#0B5A2A'], ['lilas', '#D9C2FF', '#4B1D99']];
      let notes = K.readJSON(P, []);
      if (!Array.isArray(notes)) notes = [];
      let color = 'amarelo';
      const save = () => { K.writeJSON(P, notes); Bus.emit('adesivos'); };
      const stampNow = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      function render(focusId) {
        body.innerHTML = '<section class="app-root pl pl-adesivos" data-app="adesivos">' +
          '<div class="pl-row ad-bar"><div class="pl-chips">' + COLORS.map((c) => '<button class="chip ad-chip' + (c[0] === color ? ' on' : '') + '" data-color="' + c[0] + '" style="--c:' + c[1] + '" title="' + c[0] + '" aria-label="Cor ' + c[0] + '"></button>').join('') + '</div>' +
          '<span class="ad-count" data-el="adcount">' + notes.length + ' adesivo' + (notes.length === 1 ? '' : 's') + '</span>' +
          '<button class="btn primary" data-act="new">' + Icons.sym('plus') + 'Novo adesivo</button></div>' +
          '<div class="pl-body ad-grid">' + (notes.length ? notes.map((n, i) => {
            const c = COLORS.find((x) => x[0] === n.color) || COLORS[0];
            return '<div class="ad-card" style="--c:' + c[1] + ';--t:' + c[2] + ';--r:' + (((i % 3) - 1) * 0.9) + 'deg" data-id="' + n.id + '">' +
              '<textarea class="ad-ta" data-in="txt" placeholder="Escreva algo…" spellcheck="true" aria-label="Texto do adesivo">' + esc(n.text || '') + '</textarea>' +
              '<div class="ad-foot"><small>' + esc(n.at || '') + '</small><button class="ad-del" data-del="' + n.id + '" aria-label="Apagar adesivo">' + Icons.sym('trash') + '</button></div></div>';
          }).join('') : '<div class="pl-empty big">' + Icons.sym('note') + '<b>Nenhum adesivo ainda</b><small>Toque em “Novo adesivo” para colar uma lembrança na tela.</small></div>') + '</div>' +
          '<div class="pl-note">Os adesivos ficam salvos em Mamute OS/Library/Adesivos e aparecem também no widget Adesivos (Área de Trabalho → Editar widgets).</div></section>';
        if (focusId) { const a = body.querySelector('[data-id="' + focusId + '"] textarea'); if (a) a.focus(); }
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'txt') return;
        const card = ev.target.closest('.ad-card'); if (!card) return;
        const n = notes.find((x) => x.id === card.dataset.id); if (!n) return;
        n.text = ev.target.value; n.at = stampNow(); save();
      });
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-color]'); if (c) { color = c.dataset.color; render(); return; }
        const del = ev.target.closest('[data-del]'); if (del) { notes = notes.filter((n) => n.id !== del.dataset.del); save(); render(); UI.toast('Adesivo apagado', 1200); return; }
        const a = ev.target.closest('[data-act="new"]'); if (a) { const n = { id: U.uid(), text: '', color, at: stampNow() }; notes.unshift(n); save(); render(n.id); }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Adesivos', items: [{ label: 'Novo adesivo', icon: 'plus', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Compras Mamute — lista de compras com quantidades e preço estimado
     ====================================================================== */
  registerApp({
    id: 'compras', name: 'Compras Mamute', icon: 'compras', w: 0.9, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Compras', 'items.json');
      let items = K.readJSON(P, []);
      if (!Array.isArray(items)) items = [];
      const save = () => { K.writeJSON(P, items); Bus.emit('compras'); };
      const total = () => items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);
      const missing = () => items.filter((i) => !i.done).length;
      function render() {
        const list = items.slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0));
        body.innerHTML = '<section class="app-root pl pl-compras" data-app="compras">' +
          '<div class="pl-row"><label class="pl-field grow">Item<input class="field-input" data-in="cname" placeholder="Ex.: Arroz, leite, café…" autocomplete="off"></label>' +
          '<label class="pl-field cp-qty">Qtd<input class="field-input" data-in="cqty" type="number" min="1" step="1" value="1" inputmode="numeric"></label>' +
          '<label class="pl-field cp-price">Preço (R$)<input class="field-input" data-in="cprice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00"></label>' +
          '<button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Adicionar</button></div>' +
          '<div class="cp-sum"><div class="cp-card"><small>Itens</small><b data-el="citems">' + items.length + '</b></div><div class="cp-card"><small>Faltam</small><b data-el="cmiss">' + missing() + '</b></div><div class="cp-card"><small>Estimativa</small><b data-el="ctotal">' + brl(total()) + '</b></div><button class="btn" data-act="clear">' + Icons.sym('trash') + 'Limpar comprados</button></div>' +
          '<div class="pl-body pl-list">' + (list.length ? list.map((i) => '<div class="pl-item' + (i.done ? ' done off' : '') + '" data-id="' + i.id + '"><button class="cp-check' + (i.done ? ' on' : '') + '" data-toggle="' + i.id + '" aria-label="Marcar ' + esc(i.name) + '">' + (i.done ? Icons.sym('check') : '') + '</button><div class="pl-item-tx"><b>' + esc(i.name) + '</b><small>' + (Number(i.qty) || 1) + 'x' + (Number(i.price) ? ' · ' + brl(Number(i.price) * (Number(i.qty) || 1)) : ' · sem preço') + '</small></div><button class="icon-btn" data-del="' + i.id + '" aria-label="Remover">' + Icons.sym('xmark') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('cart') + '<b>Lista vazia</b><small>Digite o primeiro item e toque em Adicionar.</small></div>') + '</div>' +
          '<div class="pl-note">Lista local, salva em Mamute OS/Library/Compras. Some o widget Compras na Área de Trabalho para ver o que falta.</div></section>';
      }
      function add() {
        const name = (body.querySelector('[data-in="cname"]').value || '').trim();
        if (!name) { UI.toast('Digite o nome do item', 1300); return; }
        const qty = Math.max(1, parseInt(body.querySelector('[data-in="cqty"]').value, 10) || 1);
        const price = K.parseNum(body.querySelector('[data-in="cprice"]').value) || 0;
        items.unshift({ id: U.uid(), name, qty, price: price > 0 ? price : 0, done: false, at: Date.now() });
        save(); render();
        const inp = body.querySelector('[data-in="cname"]'); if (inp) inp.focus();
      }
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.in && ev.target.dataset.in.indexOf('c') === 0) { ev.preventDefault(); add(); } });
      body.addEventListener('click', (ev) => {
        const tg = ev.target.closest('[data-toggle]'); if (tg) { const i = items.find((x) => x.id === tg.dataset.toggle); if (i) { i.done = !i.done; save(); render(); } return; }
        const dl = ev.target.closest('[data-del]'); if (dl) { items = items.filter((x) => x.id !== dl.dataset.del); save(); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'add') add();
        if (a.dataset.act === 'clear') { const n = items.filter((x) => x.done).length; if (!n) { UI.toast('Nenhum item comprado ainda', 1400); return; } items = items.filter((x) => !x.done); save(); render(); UI.toast(n + ' item(ns) removido(s)', 1400); }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Compras', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Hábitos Mamute — acompanhamento diário com sequência
     ====================================================================== */
  registerApp({
    id: 'habitos', name: 'Hábitos Mamute', icon: 'habitos', w: 0.92, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Habitos', 'habits.json');
      let hs = K.readJSON(P, []);
      if (!Array.isArray(hs)) hs = [];
      const save = () => { K.writeJSON(P, hs); Bus.emit('habitos'); };
      function streak(h) {
        let n = 0;
        for (let i = 0; i < 400; i++) { if (h.days && h.days[dayAgo(i)]) n++; else if (i > 0 || !h.days[dayAgo(0)]) break; }
        return n;
      }
      function render() {
        const days = [6, 5, 4, 3, 2, 1, 0].map((n) => { const d = new Date(); d.setDate(d.getDate() - n); return { key: today(d), lbl: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][d.getDay()], num: d.getDate(), isToday: n === 0 }; });
        body.innerHTML = '<section class="app-root pl pl-habitos" data-app="habitos">' +
          '<div class="pl-row"><label class="pl-field grow">Novo hábito<input class="field-input" data-in="hname" placeholder="Ex.: Beber água, Ler 10 páginas, Caminhar…" autocomplete="off"></label><button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Criar</button></div>' +
          '<div class="pl-body">' + (hs.length ? hs.map((h) => '<div class="hb-card" data-id="' + h.id + '"><div class="hb-top"><div class="hb-name"><b>' + esc(h.name) + '</b><small>' + (streak(h) > 0 ? Icons.sym('flame') + ' ' + streak(h) + ' dia' + (streak(h) === 1 ? '' : 's') + ' seguidos' : 'Comece hoje') + '</small></div><button class="icon-btn" data-del="' + h.id + '" aria-label="Apagar hábito">' + Icons.sym('trash') + '</button></div>' +
            '<div class="hb-days">' + days.map((d) => '<button class="hb-day' + (h.days && h.days[d.key] ? ' on' : '') + (d.isToday ? ' today' : '') + '" data-h="' + h.id + '" data-day="' + d.key + '" aria-label="' + d.key + '"><i>' + d.lbl + '</i><b>' + d.num + '</b></button>').join('') + '</div></div>').join('') : '<div class="pl-empty big">' + Icons.sym('flame') + '<b>Nenhum hábito ainda</b><small>Crie um hábito e marque os dias em que cumpriu.</small></div>') + '</div>' +
          '<div class="pl-note">Toque nos dias para marcar. A sequência conta os dias seguidos até hoje. Dados em Mamute OS/Library/Habitos.</div></section>';
      }
      function add() {
        const name = (body.querySelector('[data-in="hname"]').value || '').trim();
        if (!name) { UI.toast('Digite o nome do hábito', 1300); return; }
        hs.unshift({ id: U.uid(), name, days: {}, at: Date.now() }); save(); render();
        const inp = body.querySelector('[data-in="hname"]'); if (inp) inp.focus();
      }
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.in === 'hname') { ev.preventDefault(); add(); } });
      body.addEventListener('click', (ev) => {
        const d = ev.target.closest('[data-h]'); if (d) { const h = hs.find((x) => x.id === d.dataset.h); if (!h) return; h.days = h.days || {}; if (h.days[d.dataset.day]) delete h.days[d.dataset.day]; else { h.days[d.dataset.day] = true; K.beep(880, 70, 0.08); } save(); render(); return; }
        const dl = ev.target.closest('[data-del]'); if (dl) { hs = hs.filter((x) => x.id !== dl.dataset.del); save(); render(); UI.toast('Hábito apagado', 1200); return; }
        if (ev.target.closest('[data-act="add"]')) add();
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Hábitos', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Pomodoro Mamute — foco de 25 minutos com pausas
     ====================================================================== */
  registerApp({
    id: 'pomodoro', name: 'Pomodoro Mamute', icon: 'pomodoro', w: 0.82, h: 0.86, minW: 280, minH: 260, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Pomodoro', 'stats.json');
      const MODES = { foco: [25, 'Foco', '#FF5A4E'], pausa: [5, 'Pausa curta', '#2FA85A'], longa: [15, 'Pausa longa', '#2E8DEB'] };
      const st = { mode: 'foco', left: 25 * 60, run: false, stats: K.readJSON(P, { done: 0, date: today() }) };
      if (!st.stats || st.stats.date !== today()) st.stats = { done: 0, date: today() };
      let iv = null;
      const mmss = (s) => pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
      function render() {
        const m = MODES[st.mode], tot = m[0] * 60, frac = 1 - st.left / tot, C = 2 * Math.PI * 44;
        body.innerHTML = '<section class="app-root pl pl-pomodoro" data-app="pomodoro">' +
          '<div class="pl-chips pm-modes">' + Object.keys(MODES).map((k) => '<button class="chip' + (k === st.mode ? ' on' : '') + '" data-mode="' + k + '">' + MODES[k][1] + '</button>').join('') + '</div>' +
          '<div class="pm-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="pm-bg"/><circle cx="50" cy="50" r="44" class="pm-fg" style="stroke:' + m[2] + ';stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - frac)).toFixed(1) + '"/></svg><div class="pm-time"><b data-el="ptime">' + mmss(st.left) + '</b><small data-el="pmode">' + m[1] + '</small></div></div>' +
          '<div class="pl-row pl-center"><button class="btn primary pm-go" data-act="go">' + Icons.sym(st.run ? 'pause' : 'play') + '<span>' + (st.run ? 'Pausar' : 'Iniciar') + '</span></button><button class="btn" data-act="reset">' + Icons.sym('refresh') + 'Reiniciar</button></div>' +
          '<div class="pm-stat">' + Icons.sym('checkCircle') + '<span>Pomodoros hoje: <b data-el="pdone">' + st.stats.done + '</b></span></div>' +
          '<div class="pl-note">Técnica Pomodoro: 25 minutos de foco, 5 de pausa. A cada 4 ciclos, faça uma pausa longa de 15 minutos. O contador continua enquanto a janela estiver aberta.</div></section>';
      }
      function tick() {
        if (!st.run) return;
        st.left--;
        if (st.left <= 0) {
          st.run = false;
          if (st.mode === 'foco') { st.stats.done++; st.stats.date = today(); K.writeJSON(P, st.stats); }
          K.beep(880, 160, 0.16); setTimeout(() => K.beep(1320, 260, 0.16), 220);
          UI.notify({ title: 'Pomodoro Mamute', text: st.mode === 'foco' ? 'Foco concluído! Hora de descansar.' : 'Pausa terminada. Bora focar!', icon: Icons.app('pomodoro') });
          st.mode = st.mode === 'foco' ? 'pausa' : 'foco'; st.left = MODES[st.mode][0] * 60; clearInterval(iv); iv = null; render(); return;
        }
        const el = body.querySelector('[data-el="ptime"]'); if (el) el.textContent = mmss(st.left);
        const fg = body.querySelector('.pm-fg'); if (fg) { const C = 2 * Math.PI * 44; fg.style.strokeDashoffset = (C * (st.left / (MODES[st.mode][0] * 60))).toFixed(1); }
      }
      body.addEventListener('click', (ev) => {
        const m = ev.target.closest('[data-mode]'); if (m) { st.mode = m.dataset.mode; st.left = MODES[st.mode][0] * 60; st.run = false; clearInterval(iv); iv = null; render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'go') { st.run = !st.run; if (st.run && !iv) iv = setInterval(tick, 1000); render(); }
        if (a.dataset.act === 'reset') { st.run = false; clearInterval(iv); iv = null; st.left = MODES[st.mode][0] * 60; render(); }
      });
      render();
      return { onClose() { clearInterval(iv); K.writeJSON(P, st.stats); return true; } };
    },
    menus(win) { return [{ title: 'Pomodoro', items: [{ label: 'Iniciar / pausar', icon: 'play', action: () => { const b = win.el.querySelector('[data-act="go"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Diário Mamute — entradas com humor
     ====================================================================== */
  registerApp({
    id: 'diario', name: 'Diário Mamute', icon: 'diario', w: 0.94, h: 0.92, minW: 320, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const P = LIB('Diario', 'entries.json');
      const MOODS = [['Ótimo', '#2FA85A'], ['Bom', '#2E8DEB'], ['Neutro', '#8A94A6'], ['Cansado', '#E8A33D'], ['Difícil', '#E0367E']];
      let es = K.readJSON(P, []);
      if (!Array.isArray(es)) es = [];
      const st = { cur: es.length ? es[0].id : null, timer: null };
      const cur = () => es.find((e) => e.id === st.cur) || null;
      const save = () => { K.writeJSON(P, es); Bus.emit('diario'); };
      const titleOf = (e) => (e.text || '').trim().split('\n')[0].slice(0, 42) || 'Sem título';
      const dateLbl = (k) => { const [y, m, d] = String(k || '').split('-'); return d ? d + '/' + m + '/' + y : ''; };
      function render(focus) {
        const c = cur();
        body.innerHTML = '<section class="app-root pl pl-rs pl-diario" data-app="diario">' +
          '<div class="rs-wrap"><div class="rs-side"><button class="btn primary rs-new" data-act="new">' + Icons.sym('plus') + 'Nova entrada</button><div class="rs-list">' + (es.length ? es.map((e) => '<button class="rs-item' + (e.id === st.cur ? ' on' : '') + '" data-id="' + e.id + '"><b>' + esc(titleOf(e)) + '</b><small>' + dateLbl(e.date) + ' · ' + esc(e.mood || 'Neutro') + '</small></button>').join('') : '<div class="rs-empty">Nenhuma entrada</div>') + '</div></div>' +
          '<div class="rs-main">' + (c ? '<div class="pl-chips dj-moods">' + MOODS.map((m) => '<button class="chip' + ((c.mood || 'Neutro') === m[0] ? ' on' : '') + '" data-mood="' + m[0] + '" style="--mc:' + m[1] + '">' + m[0] + '</button>').join('') + '</div>' +
            '<textarea class="field-input rs-area" data-in="djtxt" placeholder="Como foi o seu dia? Escreva à vontade — salva sozinho…" spellcheck="true">' + esc(c.text || '') + '</textarea>' +
            '<div class="rs-foot"><small data-el="djsaved">' + dateLbl(c.date) + ' · ' + es.length + ' entrada' + (es.length === 1 ? '' : 's') + '</small><button class="btn" data-act="del">' + Icons.sym('trash') + 'Apagar</button></div>' : '<div class="pl-empty big">' + Icons.sym('book') + '<b>Seu diário começa aqui</b><small>Toque em “Nova entrada”.</small></div>') + '</div></div>' +
          '<div class="pl-note">Tudo fica só neste aparelho, em Mamute OS/Library/Diario.</div></section>';
        if (focus) { const a = body.querySelector('[data-in="djtxt"]'); if (a) a.focus(); }
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'djtxt') return;
        const c = cur(); if (!c) return;
        c.text = ev.target.value; c.at = Date.now();
        clearTimeout(st.timer); st.timer = setTimeout(() => { save(); const it = body.querySelector('.rs-item.on b'); if (it) it.textContent = titleOf(c); }, 400);
      });
      body.addEventListener('click', (ev) => {
        const id = ev.target.closest('.rs-item[data-id]'); if (id) { st.cur = id.dataset.id; render(); return; }
        const md = ev.target.closest('[data-mood]'); if (md) { const c = cur(); if (c) { c.mood = md.dataset.mood; save(); render(); } return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'new') { const e = { id: U.uid(), date: today(), mood: 'Bom', text: '', at: Date.now() }; es.unshift(e); st.cur = e.id; save(); render(true); }
        if (a.dataset.act === 'del') { es = es.filter((x) => x.id !== st.cur); st.cur = es.length ? es[0].id : null; save(); render(); UI.toast('Entrada apagada', 1300); }
      });
      render();
      return { onClose() { clearTimeout(st.timer); save(); return true; } };
    },
    menus(win) { return [{ title: 'Diário', items: [{ label: 'Nova entrada', icon: 'plus', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Finanças Mamute — controle de gastos
     ====================================================================== */
  registerApp({
    id: 'financas', name: 'Finanças Mamute', icon: 'financas', w: 0.94, h: 0.92, minW: 320, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const P = LIB('Financas', 'moves.json');
      const CATS = ['Alimentação', 'Transporte', 'Casa', 'Lazer', 'Saúde', 'Estudos', 'Salário', 'Outros'];
      let ms = K.readJSON(P, []);
      if (!Array.isArray(ms)) ms = [];
      const st = { type: 'out', cat: 'Alimentação' };
      const save = () => { K.writeJSON(P, ms); Bus.emit('financas'); };
      const monthKey = () => today().slice(0, 7);
      function sum(list, t) { return list.filter((m) => m.type === t).reduce((s, m) => s + (Number(m.amount) || 0), 0); }
      function render() {
        const mo = ms.filter((m) => String(m.date || '').slice(0, 7) === monthKey());
        const inc = sum(mo, 'in'), out = sum(mo, 'out'), bal = inc - out;
        const list = ms.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.at || 0) - (a.at || 0)).slice(0, 60);
        body.innerHTML = '<section class="app-root pl pl-financas" data-app="financas">' +
          '<div class="fn-cards"><div class="fn-card in"><small>Entradas do mês</small><b>' + brl(inc) + '</b></div><div class="fn-card out"><small>Saídas do mês</small><b>' + brl(out) + '</b></div><div class="fn-card ' + (bal < 0 ? 'neg' : 'bal') + '"><small>Saldo</small><b data-el="fnbal">' + brl(bal) + '</b></div></div>' +
          '<div class="pl-row fn-form"><label class="pl-field grow">Descrição<input class="field-input" data-in="fdesc" placeholder="Ex.: Mercado, salário…" autocomplete="off"></label>' +
          '<label class="pl-field fn-val">Valor (R$)<input class="field-input" data-in="fval" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00"></label>' +
          '<label class="pl-field fn-cat">Categoria<select class="field-input" data-in="fcat">' + CATS.map((c) => '<option' + (c === st.cat ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>' +
          '<div class="pl-chips fn-type"><button class="chip fn-out' + (st.type === 'out' ? ' on' : '') + '" data-type="out">' + Icons.sym('arrowUp') + 'Saída</button><button class="chip fn-in' + (st.type === 'in' ? ' on' : '') + '" data-type="in">' + Icons.sym('arrowDown') + 'Entrada</button></div>' +
          '<button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Lançar</button></div>' +
          '<div class="pl-body pl-list">' + (list.length ? list.map((m) => '<div class="pl-item" data-id="' + m.id + '"><span class="pl-item-ico fn-ico ' + m.type + '">' + Icons.sym(m.type === 'in' ? 'arrowDown' : 'arrowUp') + '</span><div class="pl-item-tx"><b>' + esc(m.desc || 'Sem descrição') + '</b><small>' + esc(m.cat || 'Outros') + ' · ' + dateLblShort(m.date) + '</small></div><b class="fn-amt ' + m.type + '">' + (m.type === 'in' ? '+' : '−') + ' ' + brl(m.amount) + '</b><button class="icon-btn" data-del="' + m.id + '" aria-label="Apagar lançamento">' + Icons.sym('xmark') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('wallet') + '<b>Nenhum lançamento ainda</b><small>Registre uma entrada ou saída para começar.</small></div>') + '</div>' +
          '<div class="pl-note">Os lançamentos ficam em Mamute OS/Library/Financas e alimentam o widget Finanças. Os totais mostram o mês atual.</div></section>';
      }
      function dateLblShort(k) { const [y, m, d] = String(k || '').split('-'); return d ? d + '/' + m : ''; }
      function add() {
        const desc = (body.querySelector('[data-in="fdesc"]').value || '').trim();
        const val = K.parseNum(body.querySelector('[data-in="fval"]').value);
        if (!desc) { UI.toast('Digite uma descrição', 1300); return; }
        if (!(val > 0)) { UI.toast('Digite um valor maior que zero', 1400); return; }
        const cat = body.querySelector('[data-in="fcat"]').value || 'Outros';
        ms.push({ id: U.uid(), desc, amount: val, type: st.type, cat, date: today(), at: Date.now() });
        save(); render();
        const i = body.querySelector('[data-in="fdesc"]'); if (i) i.focus();
      }
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && /^f(desc|val)$/.test(ev.target.dataset.in || '')) { ev.preventDefault(); add(); } });
      body.addEventListener('change', (ev) => { if (ev.target.dataset.in === 'fcat') st.cat = ev.target.value; });
      body.addEventListener('click', (ev) => {
        const tp = ev.target.closest('[data-type]'); if (tp) { st.type = tp.dataset.type; if (st.type === 'in' && st.cat !== 'Salário') st.cat = 'Salário'; if (st.type === 'out' && st.cat === 'Salário') st.cat = 'Alimentação'; render(); return; }
        const dl = ev.target.closest('[data-del]'); if (dl) { ms = ms.filter((m) => m.id !== dl.dataset.del); save(); render(); UI.toast('Lançamento apagado', 1200); return; }
        if (ev.target.closest('[data-act="add"]')) add();
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Finanças', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Desconto Mamute — calculadora de desconto
     ====================================================================== */
  registerApp({
    id: 'desconto', name: 'Desconto Mamute', icon: 'desconto', w: 0.8, h: 0.8, minW: 280, minH: 250, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { price: '', pct: '' };
      function calc() {
        const p = K.parseNum(st.price), d = K.parseNum(st.pct);
        if (!(p > 0) || !(d >= 0)) return null;
        const off = p * Math.min(d, 100) / 100;
        return { final: p - off, off, p, d: Math.min(d, 100) };
      }
      function render() {
        const r = calc();
        body.innerHTML = '<section class="app-root pl pl-desconto" data-app="desconto">' +
          '<div class="pl-conv-grid"><label class="pl-field">Valor original (R$)<input class="field-input" data-in="dprice" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Ex.: 199,90" value="' + esc(st.price) + '"></label>' +
          '<label class="pl-field">Desconto (%)<input class="field-input" data-in="dpct" type="number" min="0" max="100" step="1" inputmode="numeric" placeholder="Ex.: 20" value="' + esc(st.pct) + '"></label></div>' +
          '<div class="pl-chips">' + [5, 10, 15, 20, 30, 40, 50, 70].map((n) => '<button class="chip' + (String(n) === String(st.pct) ? ' on' : '') + '" data-pct="' + n + '">' + n + '%</button>').join('') + '</div>' +
          '<div class="pl-result dc-out"><small>Preço com desconto</small><b data-el="dcfinal">' + (r ? brl(r.final) : '—') + '</b>' + (r ? '<em class="ok">Você economiza ' + brl(r.off) + ' (' + K.fmtNum(r.d, 1) + '%)</em>' : '<em>Preencha o valor e o desconto</em>') + '</div>' +
          '<div class="dc-rows"><div><small>Sem desconto</small><b>' + (r ? brl(r.p) : '—') + '</b></div><div><small>Desconto em reais</small><b>' + (r ? brl(r.off) : '—') + '</b></div><div><small>Valor final</small><b>' + (r ? brl(r.final) : '—') + '</b></div></div>' +
          '<div class="pl-note">Também serve para gorjeta, acréscimo ou “quanto é X% de um valor”: o desconto em reais mostra exatamente X% do valor.</div></section>';
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in; if (!k) return;
        if (k === 'dprice') st.price = ev.target.value;
        if (k === 'dpct') st.pct = ev.target.value;
        const r = calc();
        const f = body.querySelector('[data-el="dcfinal"]'); if (f) f.textContent = r ? brl(r.final) : '—';
        const em = body.querySelector('.dc-out em'); if (em) { em.className = r ? 'ok' : ''; em.textContent = r ? 'Você economiza ' + brl(r.off) + ' (' + K.fmtNum(r.d, 1) + '%)' : 'Preencha o valor e o desconto'; }
        const rows = body.querySelectorAll('.dc-rows b'); if (rows.length === 3) { rows[0].textContent = r ? brl(r.p) : '—'; rows[1].textContent = r ? brl(r.off) : '—'; rows[2].textContent = r ? brl(r.final) : '—'; }
        body.querySelectorAll('[data-pct]').forEach((b) => b.classList.toggle('on', b.dataset.pct === String(st.pct)));
      });
      body.addEventListener('click', (ev) => { const p = ev.target.closest('[data-pct]'); if (p) { st.pct = p.dataset.pct; render(); } });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Desconto', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Senhas Mamute — gerador de senhas fortes
     ====================================================================== */
  registerApp({
    id: 'senhas', name: 'Senhas Mamute', icon: 'senhas', w: 0.84, h: 0.86, minW: 280, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { len: 16, up: true, lo: true, nu: true, sy: true, out: '', hist: [] };
      function gen() {
        let pool = '';
        if (st.up) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        if (st.lo) pool += 'abcdefghijkmnopqrstuvwxyz';
        if (st.nu) pool += '23456789';
        if (st.sy) pool += '!@#$%&*?+-=';
        if (!pool) pool = 'abcdefghijkmnopqrstuvwxyz';
        const len = Math.max(6, Math.min(64, Number(st.len) || 16));
        const arr = new Uint32Array(len);
        if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr); else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 1e9);
        let s = '';
        for (let i = 0; i < len; i++) s += pool[arr[i] % pool.length];
        st.out = s;
        if (st.hist[0] !== s) { st.hist.unshift(s); st.hist = st.hist.slice(0, 5); }
        render();
      }
      function strength() {
        let pool = (st.up ? 25 : 0) + (st.lo ? 24 : 0) + (st.nu ? 8 : 0) + (st.sy ? 11 : 0);
        if (!pool) pool = 24;
        const bits = Math.round((Number(st.len) || 16) * Math.log2(pool));
        const lvl = bits < 50 ? 1 : bits < 80 ? 2 : bits < 120 ? 3 : 4;
        return { bits, lvl, lbl: ['', 'Fraca', 'Média', 'Forte', 'Muito forte'][lvl] };
      }
      function render() {
        const s = strength();
        body.innerHTML = '<section class="app-root pl pl-senhas" data-app="senhas">' +
          '<div class="sn-out"><code data-el="snout">' + esc(st.out || '—') + '</code><div class="pl-row"><button class="btn primary" data-act="gen">' + Icons.sym('refresh') + 'Gerar</button><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar</button></div></div>' +
          '<div class="sn-meter l' + s.lvl + '"><div class="sn-bars"><i></i><i></i><i></i><i></i></div><small data-el="snstr">' + (st.out ? s.lbl + ' · ~' + s.bits + ' bits de força' : 'Toque em Gerar') + '</small></div>' +
          '<label class="pl-field">Tamanho: <b data-el="snlen">' + st.len + '</b> caracteres<input type="range" min="6" max="64" step="1" value="' + st.len + '" data-in="snlen" aria-label="Tamanho da senha"></label>' +
          '<div class="pl-chips sn-chips"><button class="chip' + (st.up ? ' on' : '') + '" data-opt="up">A–Z</button><button class="chip' + (st.lo ? ' on' : '') + '" data-opt="lo">a–z</button><button class="chip' + (st.nu ? ' on' : '') + '" data-opt="nu">0–9</button><button class="chip' + (st.sy ? ' on' : '') + '" data-opt="sy">!#$%</button></div>' +
          (st.hist.length > 1 ? '<div class="sn-hist"><small>Anteriores (só nesta sessão)</small>' + st.hist.slice(1).map((h) => '<code data-copy="' + esc(h) + '">' + esc(h) + '</code>').join('') + '</div>' : '') +
          '<div class="pl-note">Gerada no próprio aparelho com números aleatórios seguros do sistema. Nada é salvo nem enviado: ao fechar a janela, a senha some. Guarde-a no Cofre Mamute se quiser.</div></section>';
      }
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'snlen') { st.len = Number(ev.target.value) || 16; const l = body.querySelector('[data-el="snlen"]'); if (l) l.textContent = st.len; gen(); } });
      body.addEventListener('click', (ev) => {
        const o = ev.target.closest('[data-opt]'); if (o) { st[o.dataset.opt] = !st[o.dataset.opt]; if (st.out) gen(); else render(); return; }
        const c = ev.target.closest('[data-copy]'); if (c) { K.copy(c.dataset.copy, 'Senha copiada'); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'gen') gen();
        if (a.dataset.act === 'copy') { if (st.out) K.copy(st.out, 'Senha copiada'); }
      });
      gen();
      return { onClose() { st.out = ''; return true; } };
    },
    menus(win) { return [{ title: 'Senhas', items: [{ label: 'Gerar nova senha', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="gen"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Cores Mamute — conversor HEX ⇄ RGB ⇄ HSL ⇄ CMYK
     ====================================================================== */
  registerApp({
    id: 'cores', name: 'Cores Mamute', icon: 'cores', w: 0.86, h: 0.88, minW: 280, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { hex: '#2E8DEB' };
      function parse(h) {
        let s = String(h || '').trim().replace('#', '');
        if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
        if (!/^[0-9a-f]{6}$/i.test(s)) return null;
        return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
      }
      function toHex(r, g, b) { return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(); }
      function toHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
        if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
        return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
      }
      function toCmyk(r, g, b) {
        r /= 255; g /= 255; b /= 255; const k = 1 - Math.max(r, g, b);
        if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
        return { c: Math.round((1 - r - k) / (1 - k) * 100), m: Math.round((1 - g - k) / (1 - k) * 100), y: Math.round((1 - b - k) / (1 - k) * 100), k: Math.round(k * 100) };
      }
      function render() {
        const c = parse(st.hex) || { r: 46, g: 141, b: 235 };
        const hex = toHex(c.r, c.g, c.b), hsl = toHsl(c.r, c.g, c.b), cmyk = toCmyk(c.r, c.g, c.b);
        const row = (lbl, val) => '<div class="cr-row"><small>' + lbl + '</small><code data-copy="' + esc(val) + '">' + esc(val) + '</code>' + Icons.sym('copy') + '</div>';
        body.innerHTML = '<section class="app-root pl pl-cores" data-app="cores">' +
          '<div class="cr-swatch" style="background:' + hex + '"><b>' + hex + '</b></div>' +
          '<div class="pl-row"><label class="pl-field grow">HEX<input class="field-input pl-mono" data-in="chex" value="' + hex + '" maxlength="7" spellcheck="false" autocomplete="off"></label><label class="pl-field">Escolher<input type="color" class="cr-pick" data-in="cpick" value="' + hex.toLowerCase() + '" aria-label="Escolher cor"></label></div>' +
          '<div class="cr-grid">' + row('RGB', 'rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')') + row('HSL', 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)') + row('CMYK', cmyk.c + '%, ' + cmyk.m + '%, ' + cmyk.y + '%, ' + cmyk.k + '%') + row('Hexadecimal', hex) + row('Inteiro', String((c.r << 16) | (c.g << 8) | c.b)) + '</div>' +
          '<div class="pl-note">Toque em qualquer valor para copiar. Use a roda de cores no campo “Escolher” para testar tons.</div></section>';
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in; if (!k) return;
        if (k === 'cpick') { st.hex = ev.target.value; render(); }
        if (k === 'chex') { const v = ev.target.value; if (parse(v)) { st.hex = v; const c = parse(v); const sw = body.querySelector('.cr-swatch'); if (sw) { const hex = toHex(c.r, c.g, c.b); sw.style.background = hex; sw.querySelector('b').textContent = hex; } } }
      });
      body.addEventListener('change', (ev) => { if (ev.target.dataset.in === 'chex') { if (parse(ev.target.value)) render(); else { UI.toast('HEX inválido. Use #RRGGBB', 1400); render(); } } });
      body.addEventListener('click', (ev) => { const c = ev.target.closest('[data-copy]'); if (c) K.copy(c.dataset.copy, 'Copiado: ' + c.dataset.copy); });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Cores', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Paleta Mamute — paletas a partir de uma cor
     ====================================================================== */
  registerApp({
    id: 'paleta', name: 'Paleta Mamute', icon: 'paleta', w: 0.9, h: 0.88, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Paleta', 'palettes.json');
      let saved = K.readJSON(P, []);
      if (!Array.isArray(saved)) saved = [];
      const st = { base: '#2E8DEB', list: [] };
      const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
      const rgb = (h) => { const s = h.replace('#', ''); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; };
      const mix = (h, to, t) => { const c = rgb(h); return '#' + c.map((v) => hex2(v + (to - v) * t)).join('').toUpperCase(); };
      const rot = (h, deg) => { const [r, g, b] = rgb(h).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0; const l = (mx + mn) / 2, d = mx - mn; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh = (hh * 60 + deg + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = l - c / 2; let rr = 0, gg = 0, bb = 0; if (hh < 60) [rr, gg, bb] = [c, x, 0]; else if (hh < 120) [rr, gg, bb] = [x, c, 0]; else if (hh < 180) [rr, gg, bb] = [0, c, x]; else if (hh < 240) [rr, gg, bb] = [0, x, c]; else if (hh < 300) [rr, gg, bb] = [x, 0, c]; else [rr, gg, bb] = [c, 0, x]; return '#' + [rr, gg, bb].map((v) => hex2((v + m) * 255)).join('').toUpperCase(); };
      function build() {
        const b = st.base;
        st.list = [
          { h: mix(b, 255, 0.8), n: 'Claro 80%' }, { h: mix(b, 255, 0.55), n: 'Claro 55%' }, { h: mix(b, 255, 0.25), n: 'Claro 25%' },
          { h: b, n: 'Base' },
          { h: mix(b, 0, 0.2), n: 'Escuro 20%' }, { h: mix(b, 0, 0.45), n: 'Escuro 45%' }, { h: mix(b, 0, 0.68), n: 'Escuro 68%' },
          { h: rot(b, 180), n: 'Complementar' }, { h: rot(b, 30), n: 'Análoga +30°' }, { h: rot(b, -30), n: 'Análoga −30°' }, { h: rot(b, 120), n: 'Triádica +120°' }, { h: rot(b, 240), n: 'Triádica +240°' },
        ];
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-paleta" data-app="paleta">' +
          '<div class="pl-row"><label class="pl-field">Cor base<input type="color" class="cr-pick" data-in="pbase" value="' + st.base.toLowerCase() + '" aria-label="Cor base"></label><label class="pl-field grow">HEX<input class="field-input pl-mono" data-in="phex" value="' + st.base.toUpperCase() + '" maxlength="7" spellcheck="false" autocomplete="off"></label><button class="btn" data-act="rand">' + Icons.sym('dice') + 'Aleatória</button><button class="btn primary" data-act="save">' + Icons.sym('bookmark') + 'Salvar</button></div>' +
          '<div class="pl-body"><div class="pa-grid">' + st.list.map((c) => '<button class="pa-sw" data-copy="' + c.h + '" title="Copiar ' + c.h + '"><i style="background:' + c.h + '"></i><b>' + c.h + '</b><small>' + c.n + '</small></button>').join('') + '</div>' +
          (saved.length ? '<div class="pl-sub">' + Icons.sym('bookmark') + 'Paletas salvas</div><div class="pa-saved">' + saved.map((p, i) => '<div class="pa-srow"><div class="pa-mini">' + p.list.slice(0, 6).map((c) => '<i style="background:' + c.h + '"></i>').join('') + '</div><small>' + esc(p.base) + '</small><button class="icon-btn" data-load="' + i + '" aria-label="Usar paleta">' + Icons.sym('restore') + '</button><button class="icon-btn" data-psave="' + i + '" aria-label="Apagar paleta">' + Icons.sym('trash') + '</button></div>').join('') + '</div>' : '') + '</div>' +
          '<div class="pl-note">Toque num tom para copiar o HEX. “Salvar” guarda a paleta em Mamute OS/Library/Paleta.</div></section>';
      }
      body.addEventListener('input', (ev) => { const k = ev.target.dataset.in; if (k === 'pbase') { st.base = ev.target.value.toUpperCase(); build(); render(); } if (k === 'phex') { const v = ev.target.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) { st.base = v.toUpperCase(); build(); render(); } } });
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-copy]'); if (c) { K.copy(c.dataset.copy, 'Copiado ' + c.dataset.copy); return; }
        const ld = ev.target.closest('[data-load]'); if (ld) { const p = saved[Number(ld.dataset.load)]; if (p) { st.base = p.base; build(); render(); UI.toast('Paleta carregada', 1200); } return; }
        const ps = ev.target.closest('[data-psave]'); if (ps) { saved.splice(Number(ps.dataset.psave), 1); K.writeJSON(P, saved); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'rand') { st.base = '#' + [0, 0, 0].map(() => hex2(Math.floor(Math.random() * 256))).join('').toUpperCase(); build(); render(); }
        if (a.dataset.act === 'save') { if (saved.some((p) => p.base === st.base)) { UI.toast('Essa paleta já está salva', 1300); return; } saved.unshift({ base: st.base, list: st.list.slice(), at: Date.now() }); saved = saved.slice(0, 12); K.writeJSON(P, saved); render(); UI.toast('Paleta salva', 1300); }
      });
      build(); render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Paleta', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Relógio Mundial Mamute — hora em várias cidades
     ====================================================================== */
  registerApp({
    id: 'relogio-mundial', name: 'Relógio Mundial Mamute', icon: 'relogio-mundial', w: 0.9, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const CITIES = [['São Paulo', 'America/Sao_Paulo'], ['Nova York', 'America/New_York'], ['Londres', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Lisboa', 'Europe/Lisbon'], ['Tóquio', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney'], ['Buenos Aires', 'America/Argentina/Buenos_Aires'], ['Cidade do México', 'America/Mexico_City'], ['Dubai', 'Asia/Dubai'], ['Pequim', 'Asia/Shanghai'], ['Los Angeles', 'America/Los_Angeles']];
      const st = { q: '' };
      const fmt = (tz, o) => { try { return new Intl.DateTimeFormat('pt-BR', Object.assign({ timeZone: tz }, o)).format(new Date()); } catch (e) { return '—'; } };
      function diff(tz) {
        try {
          const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':');
          const now = new Date(); const loc = now.getHours() * 60 + now.getMinutes(); const there = Number(p[0]) * 60 + Number(p[1]);
          let d = Math.round((there - loc) / 60); if (d > 12) d -= 24; if (d < -12) d += 24;
          return d === 0 ? 'mesmo horário' : (d > 0 ? '+' + d + ' h' : '−' + Math.abs(d) + ' h');
        } catch (e) { return ''; }
      }
      function render() {
        const q = st.q.trim().toLowerCase();
        const list = CITIES.filter((c) => !q || c[0].toLowerCase().indexOf(q) >= 0);
        body.innerHTML = '<section class="app-root pl pl-rm" data-app="relogio-mundial">' +
          '<div class="pl-search">' + Icons.sym('search') + '<input class="field-input" data-in="rmq" placeholder="Pesquisar cidade…" value="' + esc(st.q) + '" autocomplete="off" spellcheck="false"></div>' +
          '<div class="pl-body pl-list">' + (list.length ? list.map((c) => { const night = (() => { const h = Number(fmt(c[1], { hour: '2-digit', hour12: false }).slice(0, 2)); return h < 6 || h >= 19; })();
            return '<div class="pl-item rm-item" data-city="' + c[0] + '"><span class="pl-item-ico rm-ico' + (night ? ' night' : '') + '">' + Icons.sym(night ? 'moon' : 'sun') + '</span><div class="pl-item-tx"><b>' + c[0] + '</b><small data-el="rmd-' + c[0] + '">' + fmt(c[1], { weekday: 'short', day: '2-digit', month: 'short' }) + ' · ' + diff(c[1]) + '</small></div><b class="rm-time" data-el="rmt-' + c[0] + '">' + fmt(c[1], { hour: '2-digit', minute: '2-digit', hour12: false }) + '</b></div>'; }).join('') : '<div class="pl-empty big">' + Icons.sym('globe') + '<b>Nenhuma cidade encontrada</b></div>') + '</div>' +
          '<div class="pl-note">Horários calculados na hora com os fusos oficiais do seu aparelho. Funciona offline.</div></section>';
      }
      function tick() {
        CITIES.forEach((c) => { const t = body.querySelector('[data-el="rmt-' + c[0] + '"]'); if (t) t.textContent = fmt(c[1], { hour: '2-digit', minute: '2-digit', hour12: false }); });
      }
      const iv = setInterval(tick, 15000);
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'rmq') { st.q = ev.target.value; const pos = ev.target.selectionStart; render(); const i = body.querySelector('[data-in="rmq"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } } });
      render();
      return { onClose() { clearInterval(iv); return true; } };
    },
    menus(win) { return [{ title: 'Relógio Mundial', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Feriados Mamute — feriados nacionais do Brasil
     ====================================================================== */
  registerApp({
    id: 'feriados', name: 'Feriados Mamute', icon: 'feriados', w: 0.88, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { year: new Date().getFullYear() };
      function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
      function list(y) {
        const e = easter(y); const add = (d) => new Date(y, 0, 1 + d);
        const off = (n) => { const d = new Date(e); d.setDate(d.getDate() + n); return d; };
        const all = [
          [new Date(y, 0, 1), 'Confraternização Universal'], [off(-48), 'Carnaval'], [off(-47), 'Carnaval'], [off(-2), 'Sexta-feira da Paixão'], [off(0), 'Páscoa'],
          [new Date(y, 3, 21), 'Tiradentes'], [new Date(y, 4, 1), 'Dia do Trabalho'], [off(60), 'Corpus Christi'], [new Date(y, 8, 7), 'Independência do Brasil'],
          [new Date(y, 9, 12), 'Nossa Senhora Aparecida'], [new Date(y, 10, 2), 'Finados'], [new Date(y, 10, 15), 'Proclamação da República'], [new Date(y, 10, 20), 'Consciência Negra'], [new Date(y, 11, 25), 'Natal'],
        ];
        return all.map(([d, n]) => ({ d, n })).sort((a, b) => a.d - b.d);
      }
      function render() {
        const L = list(st.year); const now = new Date(); const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const nextIdx = L.findIndex((x) => x.d >= t0);
        body.innerHTML = '<section class="app-root pl pl-feriados" data-app="feriados">' +
          '<div class="pl-row"><div class="pl-chips">' + [st.year - 1, st.year, st.year + 1].map((y) => '<button class="chip' + (y === st.year ? ' on' : '') + '" data-year="' + y + '">' + y + '</button>').join('') + '</div><small class="pl-note">' + L.length + ' feriados nacionais</small></div>' +
          '<div class="pl-body pl-list">' + L.map((x, i) => {
            const dd = Math.round((new Date(x.d.getFullYear(), x.d.getMonth(), x.d.getDate()) - t0) / 86400000);
            const rel = dd === 0 ? 'hoje' : dd === 1 ? 'amanhã' : dd > 0 ? 'em ' + dd + ' dias' : 'já passou';
            return '<div class="pl-item' + (i === nextIdx ? ' fe-next' : '') + (dd < 0 ? ' off' : '') + '"><span class="pl-item-ico fe-ico"><b>' + pad2(x.d.getDate()) + '</b><small>' + ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][x.d.getMonth()] + '</small></span><div class="pl-item-tx"><b>' + x.n + '</b><small>' + ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][x.d.getDay()] + ' · ' + rel + '</small></div>' + (i === nextIdx ? '<span class="fe-badge">próximo</span>' : '') + '</div>';
          }).join('') + '</div>' +
          '<div class="pl-note">Feriados nacionais brasileiros (incluindo os móveis calculados pela Páscoa). Feriados estaduais e municipais podem variar.</div></section>';
      }
      body.addEventListener('click', (ev) => { const y = ev.target.closest('[data-year]'); if (y) { st.year = Number(y.dataset.year); render(); } });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Feriados', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Teclado Mamute — teste de teclado (mostra a tecla física pressionada)
     ====================================================================== */
  registerApp({
    id: 'teclado', name: 'Teclado Mamute', icon: 'teclado', w: 0.94, h: 0.86, minW: 320, minH: 260, top: 0.22, singleton: true,
    mount(body, win) {
      const ROWS = [
        ['Escape', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'Backspace'],
        ['Tab', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
        ['CapsLock', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'", 'Enter'],
        ['ShiftLeft', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'ShiftRight'],
        ['ControlLeft', 'AltLeft', 'MetaLeft', 'Space', 'MetaRight', 'AltRight', 'ControlRight'],
      ];
      const LBL = { Escape: 'Esc', Backspace: '⌫', Tab: 'Tab', CapsLock: 'Caps', Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', MetaLeft: '⌘', MetaRight: '⌘', Space: 'Espaço', '\\': '\\', "'": "'", ';': ';', ',': ',', '.': '.', '/': '/' };
      const st = { last: '', code: '', count: 0, typed: '', pressed: new Set() };
      const w = (k) => { const b = body.querySelector('[data-k="' + CSS.escape(k) + '"]'); return b; };
      function render() {
        body.innerHTML = '<section class="app-root pl pl-teclado" data-app="teclado">' +
          '<div class="tk-head"><div class="tk-last"><small>Última tecla</small><b data-el="tklast">' + (st.last ? esc(st.last === ' ' ? 'Espaço' : st.last) : '—') + '</b><code data-el="tkcode">' + (st.code || 'pressione uma tecla') + '</code></div><div class="tk-cnt"><small>Teclas pressionadas</small><b data-el="tkcnt">' + st.count + '</b></div></div>' +
          '<div class="tk-board">' + ROWS.map((r) => '<div class="tk-row">' + r.map((k) => '<button class="tk-key' + (k.length > 1 ? ' wide' : '') + (k === 'Space' ? ' space' : '') + '" data-k="' + k + '" tabindex="-1">' + (LBL[k] || k.toUpperCase()) + '</button>').join('') + '</div>').join('') + '</div>' +
          '<input class="field-input tk-type" data-in="tktype" placeholder="Digite aqui para testar o teclado…" autocomplete="off" spellcheck="false" value="' + esc(st.typed) + '">' +
          '<div class="pl-note">Toque no campo acima e pressione teclas no teclado físico (ou use um teclado USB/Bluetooth). As teclas acendem em tempo real. O teste não envia nada para fora do aparelho.</div></section>';
      }
      const keyOf = (e) => { const c = e.code || ''; if (c && body.querySelector('[data-k="' + CSS.escape(c) + '"]')) return c; const k = e.key || ''; const cand = k.length === 1 ? k.toLowerCase() : k; return body.querySelector('[data-k="' + CSS.escape(cand) + '"]') ? cand : (c === 'Space' || k === ' ' ? 'Space' : ''); };
      const onDown = (e) => {
        if (!document.body.contains(body)) return;
        const k = keyOf(e); st.last = e.key === ' ' ? ' ' : e.key; st.code = e.code || e.key; st.count++;
        if (k) { const b = w(k); if (b) b.classList.add('on'); }
        const a = body.querySelector('[data-el="tklast"]'); if (a) a.textContent = st.last === ' ' ? 'Espaço' : st.last;
        const c = body.querySelector('[data-el="tkcode"]'); if (c) c.textContent = st.code + ' · keyCode ' + (e.keyCode || 0) + (e.ctrlKey ? ' · Ctrl' : '') + (e.altKey ? ' · Alt' : '') + (e.shiftKey ? ' · Shift' : '') + (e.metaKey ? ' · ⌘' : '');
        const n = body.querySelector('[data-el="tkcnt"]'); if (n) n.textContent = st.count;
      };
      const onUp = (e) => { const k = keyOf(e); if (k) { const b = w(k); if (b) b.classList.remove('on'); } };
      window.addEventListener('keydown', onDown, true);
      window.addEventListener('keyup', onUp, true);
      render();
      return { onClose() { window.removeEventListener('keydown', onDown, true); window.removeEventListener('keyup', onUp, true); return true; } };
    },
    menus(win) { return [{ title: 'Teclado', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Ruído Mamute — medidor de ruído ambiente (microfone)
     ====================================================================== */
  registerApp({
    id: 'ruido', name: 'Ruído Mamute', icon: 'ruido', w: 0.86, h: 0.88, minW: 280, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { on: false, db: 0, min: 999, max: 0, sum: 0, n: 0, err: '', stream: null, ctx: null, raf: 0 };
      function level(db) { return db < 40 ? ['Silencioso', '#2FA85A'] : db < 55 ? ['Tranquilo', '#7AC943'] : db < 70 ? ['Conversa', '#E8A33D'] : db < 85 ? ['Alto', '#F07A1F'] : ['Muito alto', '#E0367E']; }
      function render() {
        const lv = level(st.db || 35);
        body.innerHTML = '<section class="app-root pl pl-ruido" data-app="ruido">' +
          '<div class="rd-hero"><b data-el="rddb">' + (st.on ? Math.round(st.db) : '--') + '</b><small>dB</small><span class="rd-lv" style="--lc:' + lv[1] + '">' + (st.on ? lv[0] : 'parado') + '</span></div>' +
          '<div class="rd-meter"><i data-el="rdbar" style="width:' + Math.max(0, Math.min(100, ((st.db || 30) - 30) / 90 * 100)) + '%;background:' + lv[1] + '"></i></div>' +
          '<div class="rd-scale"><span>30</span><span>50</span><span>70</span><span>90</span><span>120</span></div>' +
          '<div class="pl-row pl-center"><button class="btn ' + (st.on ? 'danger' : 'primary') + '" data-act="toggle">' + Icons.sym(st.on ? 'stop' : 'mic') + (st.on ? 'Parar' : 'Medir') + '</button><button class="btn" data-act="reset">' + Icons.sym('refresh') + 'Zerar</button></div>' +
          '<div class="rd-stats"><div><small>Mínimo</small><b data-el="rdmin">' + (st.n ? Math.round(st.min) + ' dB' : '—') + '</b></div><div><small>Máximo</small><b data-el="rdmax">' + (st.n ? Math.round(st.max) + ' dB' : '—') + '</b></div><div><small>Média</small><b data-el="rdavg">' + (st.n ? Math.round(st.sum / st.n) + ' dB' : '—') + '</b></div></div>' +
          (st.err ? '<div class="pl-note warn">' + esc(st.err) + '</div>' : '') +
          '<div class="pl-note">Medição aproximada (RMS do microfone, sem calibração de estúdio). O áudio é analisado na hora e não é gravado nem enviado. No Android, o Mamute pede permissão de microfone na primeira vez.</div></section>';
      }
      function paint() {
        const lv = level(st.db);
        const d = body.querySelector('[data-el="rddb"]'); if (d) d.textContent = Math.round(st.db);
        const bar = body.querySelector('[data-el="rdbar"]'); if (bar) { bar.style.width = Math.max(0, Math.min(100, (st.db - 30) / 90 * 100)) + '%'; bar.style.background = lv[1]; }
        const l = body.querySelector('.rd-lv'); if (l) { l.textContent = lv[0]; l.style.setProperty('--lc', lv[1]); }
        const mn = body.querySelector('[data-el="rdmin"]'); if (mn && st.n) mn.textContent = Math.round(st.min) + ' dB';
        const mx = body.querySelector('[data-el="rdmax"]'); if (mx && st.n) mx.textContent = Math.round(st.max) + ' dB';
        const av = body.querySelector('[data-el="rdavg"]'); if (av && st.n) av.textContent = Math.round(st.sum / st.n) + ' dB';
      }
      function stop() {
        st.on = false; cancelAnimationFrame(st.raf);
        try { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
        try { if (st.ctx && st.ctx.state !== 'closed') st.ctx.close(); } catch (e) {}
        st.stream = null; st.ctx = null; render();
      }
      async function start() {
        st.err = '';
        try {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('sem suporte');
          const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
          const AC = window.AudioContext || window.webkitAudioContext;
          const ctx = new AC(); const src = ctx.createMediaStreamSource(stream); const an = ctx.createAnalyser(); an.fftSize = 2048; src.connect(an);
          const buf = new Float32Array(an.fftSize);
          st.stream = stream; st.ctx = ctx; st.on = true; render();
          const loop = () => {
            if (!st.on) return;
            an.getFloatTimeDomainData(buf);
            let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
            const rms = Math.sqrt(sum / buf.length);
            const db = Math.max(30, Math.min(120, 20 * Math.log10(rms + 1e-9) + 94));
            st.db = st.db ? st.db * 0.75 + db * 0.25 : db;
            st.min = Math.min(st.min, st.db); st.max = Math.max(st.max, st.db); st.sum += st.db; st.n++;
            paint();
            st.raf = requestAnimationFrame(loop);
          };
          loop();
        } catch (e) {
          st.err = 'Não foi possível acessar o microfone: ' + ((e && e.name) || 'permissão negada') + '. No Android, permita o microfone quando o Mamute pedir; na pré-visualização, abra em uma aba do navegador.';
          st.on = false; render();
        }
      }
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'toggle') { if (st.on) stop(); else start(); }
        if (a.dataset.act === 'reset') { st.min = 999; st.max = 0; st.sum = 0; st.n = 0; st.db = 0; render(); }
      });
      render();
      return { onClose() { stop(); return true; } };
    },
    menus(win) { return [{ title: 'Ruído', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Atalhos Mamute — referência e teste de atalhos de teclado
     ====================================================================== */
  registerApp({
    id: 'atalhos', name: 'Atalhos Mamute', icon: 'atalhos', w: 0.9, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const GROUPS = [
        ['Sistema', [
          [['⌘', 'Espaço'], 'Abrir o Spotlight (pesquisa rápida)'], [['⌘', 'K'], 'Abrir o Spotlight'], [['⌘', 'L'], 'Abrir o Launchpad'],
          [['⌘', 'W'], 'Fechar a janela em foco'], [['Alt', 'Tab'], 'Alternar entre janelas abertas'], [['⌘', 'D'], 'Alternar tema escuro / claro'],
          [['⌘', '⇧', 'F'], 'Ligar ou desligar o Modo Foco'], [['⌘', '⇧', 'L'], 'Bloquear a tela'], [['⌘', ','], 'Abrir os Ajustes'],
          [['F3'], 'Missão Control (todas as janelas)'], [['Esc'], 'Fechar menus, janelas em tela cheia e sobreposições'], [['?'], 'Abrir o Atalhos Mamute'],
        ]],
        ['Terminal Mamute', [
          [['Tab'], 'Completar comando ou caminho'], [['↑', '↓'], 'Navegar pelo histórico'], [['Ctrl', 'L'], 'Limpar a tela'], [['Ctrl', 'C'], 'Cancelar a linha atual'],
        ]],
        ['Jogos e navegador', [
          [['←', '→', '↑', '↓'], '2048 e Cobra Mamute: mover'], [['Espaço'], 'Cobra Mamute: pausar / continuar'], [['Enter'], 'Navegador: ir ao endereço digitado'], [['⌘', 'T'], 'Navegador: nova aba'],
        ]],
      ];
      const st = { last: '', combo: '' };
      const mods = (e) => (e.ctrlKey || e.metaKey ? '⌘ ' : '') + (e.altKey ? 'Alt ' : '') + (e.shiftKey && e.key.length === 1 && e.key !== '?' ? '⇧ ' : '');
      function render() {
        body.innerHTML = '<section class="app-root pl pl-atalhos" data-app="atalhos">' +
          '<div class="at-live"><small>Teste aqui — pressione uma combinação</small><b data-el="atcombo">' + (st.combo ? esc(st.combo) : '—') + '</b><code data-el="atcode">' + (st.last || 'aguardando teclado físico') + '</code></div>' +
          '<div class="pl-body">' + GROUPS.map(([g, items]) => '<div class="pl-sub">' + Icons.sym('keyboard') + g + '</div><div class="at-list">' + items.map(([keys, desc]) => '<div class="at-row"><span class="at-keys">' + keys.map((k) => '<kbd>' + k + '</kbd>').join('') + '</span><span class="at-desc">' + desc + '</span></div>').join('') + '</div>').join('') + '</div>' +
          '<div class="pl-note">No Android, ⌘ é a tecla Meta/Windows ou Ctrl (os dois funcionam). Em teclados sem F3, use ⌘+Tab para ver as janelas.</div></section>';
      }
      const onKey = (e) => {
        if (!document.body.contains(body)) return;
        const k = e.key === ' ' ? 'Espaço' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
        st.combo = mods(e) + k; st.last = 'key: ' + e.key + ' · code: ' + (e.code || '—');
        const c = body.querySelector('[data-el="atcombo"]'); if (c) c.textContent = st.combo;
        const d = body.querySelector('[data-el="atcode"]'); if (d) d.textContent = st.last;
      };
      window.addEventListener('keydown', onKey, true);
      render();
      return { onClose() { window.removeEventListener('keydown', onKey, true); return true; } };
    },
    menus(win) { return [{ title: 'Atalhos', items: [closeItem(win)] }]; },
  });
  /* ======================================================================
     Bluetooth Mamute — Bluetooth e Wi‑Fi de verdade (app Android)
     ====================================================================== */
  registerApp({
    id: 'bluetooth', name: 'Bluetooth Mamute', icon: 'bluetooth', w: 0.88, h: 0.9, minW: 300, minH: 280, top: 0.2, singleton: true,
    mount(body, win) {
      const st = { status: null, wifi: null, paired: [], scan: [], scanning: false, msg: '' };
      let and = false; try { and = !!(Native.isAndroid && Native.isAndroid()); } catch (e) {}
      const typeName = (t) => (Number(t) === 1 ? 'Clássico' : Number(t) === 2 ? 'BLE' : Number(t) === 3 ? 'Dual' : 'Bluetooth');
      function read() {
        try { st.status = Native.bluetoothStatus ? Native.bluetoothStatus() : null; } catch (e) { st.status = null; }
        try { st.wifi = Native.wifiInfo ? Native.wifiInfo() : null; } catch (e) { st.wifi = null; }
      }
      function readPaired() {
        try { const p = Native.bluetoothPaired ? Native.bluetoothPaired() : []; st.paired = Array.isArray(p) ? p : []; } catch (e) { st.paired = []; }
      }
      function rows(arr, kind) {
        if (!arr.length) return '';
        return arr.map((d) => '<div class="pl-item"><div class="pl-item-tx"><b>' + esc(d.name || 'Sem nome') + '</b><small>' + esc(d.address || '') + (d.rssi != null && kind === 'scan' ? ' · ' + esc(String(d.rssi)) + ' dBm' : '') + (kind === 'paired' ? ' · ' + esc(typeName(d.type)) : '') + '</small></div></div>').join('');
      }
      function render() {
        const s = st.status, w = st.wifi;
        const btLine = !and ? 'No app Android esta tela mostra e controla o Bluetooth de verdade do aparelho.'
          : (!s ? 'Sem resposta do Android' : (s.supported === false ? 'Este aparelho não tem Bluetooth' : (s.enabled ? 'Ligado' + (s.name ? ' · ' + s.name : '') : 'Desligado')));
        const wifiLine = !and ? 'No app Android mostra o Wi‑Fi real do aparelho.'
          : (!w ? 'Sem resposta do Android' : (w.supported === false ? 'Este aparelho não tem Wi‑Fi' : (w.connected ? 'Conectado' + (w.ssid ? ' · ' + w.ssid : '') : (w.enabled ? 'Wi‑Fi ligado, sem conexão' : 'Wi‑Fi desligado'))));
        const btOn = !!(s && s.enabled);
        body.innerHTML = '<section class="app-root pl pl-bt" data-app="bluetooth">' +
          '<div class="pl-sub">' + Icons.sym('bluetooth') + 'Bluetooth</div>' +
          '<div class="pl-item"><div class="pl-item-tx"><b data-el="btstat">' + esc(btLine) + '</b><small>' + (and ? 'Estado lido agora do Android' : 'Prévia no navegador') + '</small></div></div>' +
          '<div class="pl-row"><button class="btn ' + (btOn ? '' : 'primary') + '" data-act="enable">' + Icons.sym('power') + (btOn ? 'Ligar/desligar' : 'Ligar Bluetooth') + '</button><button class="btn" data-act="scan">' + Icons.sym('refresh') + (st.scanning ? 'Procurando…' : 'Escanear') + '</button><button class="btn" data-act="paired">' + Icons.sym('link') + 'Pareados</button><button class="btn" data-act="settings">' + Icons.sym('gear') + 'Ajustes</button></div>' +
          (st.msg ? '<div class="pl-note">' + esc(st.msg) + '</div>' : '') +
          (st.scan.length ? '<div class="pl-sub">' + Icons.sym('bluetooth') + 'Encontrados por perto</div><div class="pl-body pl-list">' + rows(st.scan, 'scan') + '</div>' : '') +
          (st.paired.length ? '<div class="pl-sub">' + Icons.sym('link') + 'Aparelhos pareados</div><div class="pl-body pl-list">' + rows(st.paired, 'paired') + '</div>' : '') +
          '<div class="pl-sub">' + Icons.sym('wifi') + 'Wi‑Fi</div>' +
          '<div class="pl-item"><div class="pl-item-tx"><b data-el="wifistat">' + esc(wifiLine) + '</b><small>' + (and ? 'Estado lido agora do Android' : 'Prévia no navegador') + '</small></div></div>' +
          '<div class="pl-row"><button class="btn" data-act="wifisettings">' + Icons.sym('wifi') + 'Abrir Wi‑Fi do Android</button><button class="btn" data-act="refresh">' + Icons.sym('refresh') + 'Atualizar</button></div>' +
          '<div class="pl-note">O Bluetooth é usado só para listar aparelhos pareados e procurar dispositivos BLE por perto. Nada é enviado para a internet e o Mamute não guarda histórico de dispositivos.</div></section>';
      }
      const onNative = (d) => {
        if (!d || d.event !== 'bluetooth' || d.type !== 'scan') return;
        st.scanning = false;
        if (d.ok) { st.scan = Array.isArray(d.devices) ? d.devices : []; st.msg = st.scan.length ? st.scan.length + ' dispositivo' + (st.scan.length === 1 ? '' : 's') + ' encontrado' + (st.scan.length === 1 ? '' : 's') + '.' : 'Nenhum dispositivo por perto. Ligue o Bluetooth de quem está perto e tente de novo.'; }
        else { st.scan = []; st.msg = d.error || 'Não foi possível escanear agora.'; }
        read(); render();
      };
      const onResume = () => { read(); readPaired(); render(); };
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const k = a.dataset.act;
        if (k === 'enable') { if (Native.bluetoothEnable) Native.bluetoothEnable(); else UI.toast('Disponível no app Android', 1400); setTimeout(() => { read(); render(); }, 900); return; }
        if (k === 'scan') { if (!Native.bluetoothScan) { UI.toast('Disponível no app Android', 1400); return; } st.scanning = true; st.msg = 'Procurando dispositivos por perto…'; render(); Native.bluetoothScan(); return; }
        if (k === 'paired') { readPaired(); st.msg = st.paired.length ? '' : 'Nenhum aparelho pareado ainda.'; render(); return; }
        if (k === 'settings') { if (Native.openBluetoothSettings) Native.openBluetoothSettings(); return; }
        if (k === 'wifisettings') { if (Native.openWifiSettings) Native.openWifiSettings(); return; }
        if (k === 'refresh') { read(); readPaired(); render(); return; }
      });
      const offN = Bus.on('native', onNative);
      const offR = Bus.on('resume', onResume);
      read(); readPaired(); render();
      return { onClose() { try { offN && offN(); } catch (e) {} try { offR && offR(); } catch (e) {} return true; } };
    },
    menus(win) { return [{ title: 'Bluetooth', items: [closeItem(win)] }]; },
  });
})();
