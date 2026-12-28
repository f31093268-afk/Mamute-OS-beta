/* ==========================================================================
   Mamute OS v2.5.0 — apps/uteis3.js
   Preço Justo Mamute, Energia Casa Mamute e Sono Mamute.
   Leves de propósito: sem timers, sem rede; só calculam ao digitar/tocar.
   (Lista de Compras, IMC e Pomodoro já existem — Compras Mamute, aba IMC do
   Conversor e Pomodoro Mamute — por isso não são duplicados aqui.)
   Só a tarifa de energia fica salva, local, em Library/EnergiaCasa.

   ATALHOS UNIFICADOS PC + MOBILE (teclado físico no Android/ISO e no PC):
   Ctrl (PC/Linux) e ⌘/Meta (Mac/teclado Android) são equivalentes em tudo.
   Já existiam em js/desktop.js: Ctrl/⌘+Espaço ou +K Spotlight, +L Launchpad,
   +⇧L bloquear, +W fechar janela, +D tema, +⇧F Modo Foco, +⇧M Não Perturbe,
   +⇧T Terminal, +⇧N Notas, +, Ajustes, Alt+Tab alternar janelas, F3 Missão,
   Esc fechar menu/sobreposição.
   Novos aqui (o app Atalhos já prometia "?" e ⌘+Tab, mas nada os executava):
     ?                    abre Atalhos Mamute (fora de campo de texto)
     Ctrl/⌘+Tab, +⇧Tab    alterna janelas (no navegador do PC o Ctrl+Tab pode
                          ser do próprio navegador; Alt+Tab continua valendo)
     Ctrl/⌘+M             minimiza a janela em foco
     Ctrl/⌘+Enter         maximiza / restaura a janela em foco
     Ctrl/⌘+← / →         encaixa a janela à esquerda / direita
     Ctrl/⌘+↑ / ↓         maximiza / desencaixa a janela
   Nenhum atalho novo dispara digitando em input/textarea/select/contentEditable
   (Ctrl+seta continua pulando palavra, "?" continua sendo texto), nem com a
   tela bloqueada/bootando. Sem janela em foco, a tecla não é consumida.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const money = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n, d) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const row = (label, val) => '<div class="pl-item"><span class="pl-item-tx"><b>' + val + '</b><small>' + label + '</small></span></div>';

  /* ---- atalhos novos (ver tabela no cabeçalho) ---- */
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
    if (typing || e.defaultPrevented) return;
    const lock = document.getElementById('lock');
    const desk = document.getElementById('desktop');
    if (!desk || desk.classList.contains('hidden') || (lock && !lock.classList.contains('hidden'))) return;
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault(); WM.open('atalhos'); return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    const win = WM.focused();
    if (e.key === 'Tab') {
      const vis = WM.visible();
      if (vis.length < 2) return;
      e.preventDefault();
      vis.sort((a, b) => (+a.el.style.zIndex) - (+b.el.style.zIndex));
      const i = vis.indexOf(win);
      WM.focus(vis[(i + (e.shiftKey ? -1 : 1) + vis.length) % vis.length]);
      return;
    }
    if (!win) return;
    const k = String(e.key || '').toLowerCase();
    if (k === 'm' && !e.shiftKey) { e.preventDefault(); WM.minimize(win); }
    else if (e.key === 'Enter') { e.preventDefault(); WM.toggleZoom(win); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); WM.snap(win, 'left'); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); WM.snap(win, 'right'); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); WM.snap(win, 'max'); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); WM.unsnap(win); }
  });

  /* ======================================================================
     Preço Justo Mamute — qual embalagem sai mais barata por kg/L/unidade
     ====================================================================== */
  registerApp({
    id: 'preco-justo', name: 'Preço Justo Mamute', icon: 'preco-justo', w: 0.86, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      /* fator p/ a unidade-base do grupo (kg, L ou unidade) */
      const UNITS = { g: ['massa', 0.001, 'kg'], kg: ['massa', 1, 'kg'], ml: ['volume', 0.001, 'L'], l: ['volume', 1, 'L'], un: ['unidade', 1, 'un'] };
      const st = { pa: 12.9, qa: 500, ua: 'g', pb: 21.9, qb: 1, ub: 'kg' };
      function calc() {
        const a = UNITS[st.ua], b = UNITS[st.ub];
        const va = Number(st.pa), vb = Number(st.pb), qa = Number(st.qa), qb = Number(st.qb);
        if (!(va > 0) || !(vb > 0) || !(qa > 0) || !(qb > 0)) return { err: 'Preencha preço e quantidade dos dois (maiores que zero).' };
        if (a[0] !== b[0]) return { err: 'Compare coisas do mesmo tipo: peso com peso, volume com volume, unidade com unidade.' };
        const perA = va / (qa * a[1]), perB = vb / (qb * b[1]);
        const diff = Math.abs(perA - perB) / Math.max(perA, perB) * 100;
        return { perA, perB, base: a[2], diff, win: perA === perB ? 0 : (perA < perB ? 1 : 2) };
      }
      function side(id, title, p, q, u) {
        return '<div class="pl-field grow"><span>' + title + '</span>' +
          '<label class="pl-field">Preço (R$)<input class="field-input" type="text" inputmode="decimal" data-in="p' + id + '" value="' + String(p).replace('.', ',') + '"></label>' +
          '<div class="pl-row"><label class="pl-field grow">Quantidade<input class="field-input" type="text" inputmode="decimal" data-in="q' + id + '" value="' + String(q).replace('.', ',') + '"></label>' +
          '<label class="pl-field">Unidade<select class="field-input" data-in="u' + id + '" aria-label="Unidade ' + title + '">' +
          Object.keys(UNITS).map((k) => '<option value="' + k + '"' + (u === k ? ' selected' : '') + '>' + (k === 'l' ? 'L' : k) + '</option>').join('') +
          '</select></label></div></div>';
      }
      function detail() {
        const el = body.querySelector('[data-el="pjout"]');
        if (!el) return;
        const c = calc();
        if (c.err) { el.innerHTML = '<div class="pl-note warn">' + esc(c.err) + '</div>'; return; }
        const big = c.win === 0 ? 'Empate' : 'Produto ' + (c.win === 1 ? 'A' : 'B') + ' vence';
        el.innerHTML = '<div class="pl-big">' + big + '</div><div class="pl-list">' +
          row('produto A, por ' + c.base, money(c.perA) + '/' + c.base) +
          row('produto B, por ' + c.base, money(c.perB) + '/' + c.base) +
          row('diferença no preço por ' + c.base, num(c.diff, 1) + '%') + '</div>';
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-preco-justo" data-app="preco-justo">' +
          '<div class="pl-row">' + side('a', 'Produto A', st.pa, st.qa, st.ua) + side('b', 'Produto B', st.pb, st.qb, st.ub) + '</div>' +
          '<div data-el="pjout"></div>' +
          '<div class="pl-row"><button class="btn" data-act="pjcopy">' + Icons.sym('copy') + 'Copiar resultado</button>' +
          '<button class="btn" data-act="pjswap">' + Icons.sym('shuffle') + 'Trocar A ↔ B</button></div>' +
          '<div class="pl-note">Ex.: 500 g por R$ 12,90 contra 1 kg por R$ 21,90. Só a conta, no aparelho: nada fica salvo e não usa internet.</div></section>';
        detail();
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (!k) return;
        if (k[0] === 'u') st[k] = ev.target.value;
        else st[k] = K.parseNum(ev.target.value);
        detail(); /* só o resultado: reconstruir tiraria o foco do campo */
      });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'pjswap') {
          const t = { p: st.pa, q: st.qa, u: st.ua };
          st.pa = st.pb; st.qa = st.qb; st.ua = st.ub; st.pb = t.p; st.qb = t.q; st.ub = t.u;
          render();
        }
        if (a.dataset.act === 'pjcopy') {
          const c = calc();
          if (c.err) { UI.toast(c.err, 1600); return; }
          K.copy('A: ' + money(c.perA) + '/' + c.base + ' · B: ' + money(c.perB) + '/' + c.base +
            (c.win ? ' · ' + (c.win === 1 ? 'A' : 'B') + ' é ' + num(c.diff, 1) + '% mais barato' : ' · empate'), 'Resultado copiado');
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Preço Justo', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Energia Casa Mamute — kWh e custo de um aparelho; tarifa salva local
     ====================================================================== */
  registerApp({
    id: 'energia-casa', name: 'Energia Casa Mamute', icon: 'energia-casa', w: 0.86, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const P = K.home('Library', 'EnergiaCasa', 'config.json');
      const saved = K.readJSON(P, {});
      const tarifaSalva = Number(saved && saved.tarifa);
      const st = { watts: 5500, horas: 0.5, dias: 30, tarifa: tarifaSalva > 0 && tarifaSalva <= 10 ? tarifaSalva : 0.85, nome: 'Chuveiro' };
      const PRESETS = [['Chuveiro', 5500], ['Ar-condicionado', 1200], ['Geladeira', 150], ['TV', 100], ['Ventilador', 60], ['Lâmpada LED', 9]];
      function calc() {
        const w = Number(st.watts), h = Number(st.horas), d = Number(st.dias), t = Number(st.tarifa);
        if (!(w > 0) || !(h > 0) || h > 24 || !(d > 0) || d > 31) return null;
        const kwhDia = w / 1000 * h, kwhMes = kwhDia * d;
        return { kwhDia, kwhMes, kwhAno: kwhMes * 12, custoMes: t > 0 ? kwhMes * t : null, custoAno: t > 0 ? kwhMes * 12 * t : null };
      }
      function detail() {
        const el = body.querySelector('[data-el="ecout"]');
        const big = body.querySelector('[data-el="ecbig"]');
        const c = calc();
        if (big) big.textContent = c && c.custoMes != null ? money(c.custoMes) + '/mês' : '—';
        if (!el) return;
        if (!c) { el.innerHTML = '<div class="pl-note warn">Preencha potência, horas por dia (até 24) e dias por mês (até 31).</div>'; return; }
        el.innerHTML = row('consumo por dia', num(c.kwhDia, 2) + ' kWh') +
          row('consumo por mês (' + num(Number(st.dias) || 0, 0) + ' dias)', num(c.kwhMes, 1) + ' kWh') +
          row('custo por mês', c.custoMes == null ? '— (informe a tarifa)' : money(c.custoMes)) +
          row('custo por ano', c.custoAno == null ? '—' : money(c.custoAno) + ' · ' + num(c.kwhAno, 0) + ' kWh');
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-energia-casa" data-app="energia-casa">' +
          '<div class="pl-sub">' + Icons.sym('bulb') + 'Aparelho</div>' +
          '<div class="pl-chips">' + PRESETS.map((p) => '<button class="chip' + (st.nome === p[0] ? ' on' : '') + '" data-preset="' + esc(p[0]) + '" data-w="' + p[1] + '" aria-pressed="' + (st.nome === p[0]) + '">' + esc(p[0]) + ' · ' + p[1] + ' W</button>').join('') + '</div>' +
          '<div class="pl-row"><label class="pl-field grow">Potência (W)<input class="field-input" type="text" inputmode="decimal" data-in="ew" value="' + st.watts + '"></label>' +
          '<label class="pl-field grow">Horas por dia<input class="field-input" type="text" inputmode="decimal" data-in="eh" value="' + String(st.horas).replace('.', ',') + '"></label>' +
          '<label class="pl-field grow">Dias por mês<input class="field-input" type="text" inputmode="numeric" data-in="ed" value="' + st.dias + '"></label></div>' +
          '<div class="pl-row"><label class="pl-field grow">Tarifa (R$/kWh, da sua conta de luz)<input class="field-input" type="text" inputmode="decimal" data-in="et" value="' + String(st.tarifa).replace('.', ',') + '"></label>' +
          '<button class="btn" data-act="esave">' + Icons.sym('check') + 'Salvar tarifa</button></div>' +
          '<div class="pl-big" data-el="ecbig">—</div><div class="pl-list" data-el="ecout"></div>' +
          '<div class="pl-note">Estimativa: potência × horas. Geladeira e ar ligam e desligam sozinhos, então o real costuma ser menor. A tarifa salva fica só neste aparelho (Library/EnergiaCasa); sem internet.</div></section>';
        detail();
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'ew') { st.watts = K.parseNum(ev.target.value); st.nome = ''; }
        else if (k === 'eh') st.horas = K.parseNum(ev.target.value);
        else if (k === 'ed') st.dias = K.parseNum(ev.target.value);
        else if (k === 'et') st.tarifa = K.parseNum(ev.target.value);
        else return;
        detail();
      });
      body.addEventListener('click', (ev) => {
        const p = ev.target.closest('[data-preset]');
        if (p) { st.nome = p.dataset.preset; st.watts = Number(p.dataset.w); render(); return; }
        if (ev.target.closest('[data-act="esave"]')) {
          const t = Number(st.tarifa);
          if (!(t > 0) || t > 10) { UI.toast('Tarifa inválida: use o valor R$/kWh da conta', 1700); return; }
          const r = K.writeJSON(P, { tarifa: t });
          UI.toast(r && r.ok ? 'Tarifa salva neste aparelho' : 'Não consegui salvar a tarifa', 1500);
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Energia Casa', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Sono Mamute — hora de dormir/acordar por ciclos de ~90 min, sem timer
     ====================================================================== */
  registerApp({
    id: 'sono', name: 'Sono Mamute', icon: 'sono', w: 0.84, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const pad2 = (n) => String(n).padStart(2, '0');
      const st = { mode: 'acordar', time: '07:00' };
      const parse = (v) => {
        const m = String(v || '').match(/^(\d{1,2}):(\d{2})$/);
        if (!m || +m[1] > 23 || +m[2] > 59) return null;
        return +m[1] * 60 + +m[2];
      };
      const fmt = (min) => pad2(Math.floor(((min % 1440) + 1440) % 1440 / 60)) + ':' + pad2(((min % 60) + 60) % 60);
      function detail() {
        const el = body.querySelector('[data-el="snout"]');
        if (!el) return;
        const base = parse(st.time);
        if (base == null) { el.innerHTML = '<div class="pl-note warn">Informe um horário válido (HH:MM).</div>'; return; }
        /* 14 min p/ pegar no sono + ciclos de 90 min; 6..3 ciclos = 9h..4h30 */
        el.innerHTML = [6, 5, 4, 3].map((c) => {
          const total = 14 + c * 90;
          const t = st.mode === 'acordar' ? base - total : base + total;
          return row(c + ' ciclos · ' + num(c * 1.5, 1) + ' h de sono' + (c === 5 || c === 6 ? ' · recomendado p/ adulto' : ''),
            (st.mode === 'acordar' ? 'dormir às ' : 'acordar às ') + fmt(t));
        }).join('');
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-sono" data-app="sono">' +
          '<div class="pl-chips">' +
          '<button class="chip' + (st.mode === 'acordar' ? ' on' : '') + '" data-mode="acordar" aria-pressed="' + (st.mode === 'acordar') + '">Quero acordar às…</button>' +
          '<button class="chip' + (st.mode === 'dormir' ? ' on' : '') + '" data-mode="dormir" aria-pressed="' + (st.mode === 'dormir') + '">Vou dormir às…</button></div>' +
          '<div class="pl-row"><label class="pl-field grow">' + (st.mode === 'acordar' ? 'Hora de acordar' : 'Hora de deitar') +
          '<input class="field-input" type="time" data-in="stime" value="' + esc(st.time) + '"></label>' +
          (st.mode === 'dormir' ? '<button class="btn" data-act="snow">' + Icons.sym('moon') + 'Dormir agora</button>' : '') + '</div>' +
          '<div class="pl-list" data-el="snout"></div>' +
          '<div class="pl-note">Conta ciclos de ~90 min + ~14 min para pegar no sono. É uma estimativa para planejar, não é diagnóstico: se o sono anda ruim, procure um profissional de saúde. Nada fica salvo.</div></section>';
        detail();
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in === 'stime') { st.time = ev.target.value; detail(); }
      });
      body.addEventListener('click', (ev) => {
        const m = ev.target.closest('[data-mode]');
        if (m) { st.mode = m.dataset.mode; render(); return; }
        if (ev.target.closest('[data-act="snow"]')) {
          const d = new Date();
          st.time = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
          render();
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Sono', items: [closeItem(win)] }]; },
  });
})();
