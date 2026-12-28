/* ==========================================================================
   Mamute OS — apps/uteis.js
   Datas Mamute, Palavras Mamute e Dividir Conta Mamute.
   Leves de propósito: sem timers, sem rede, sem armazenamento; só calculam
   quando você digita/toca. APIs antigas (Date, RegExp) com fallback manual
   para campo de data em texto (DD/MM/AAAA) onde type="date" não existir.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const pad2 = (n) => String(n).padStart(2, '0');
  const money = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ======================================================================
     Datas Mamute — diferença entre datas, idade e somar dias
     ====================================================================== */
  registerApp({
    id: 'datas', name: 'Datas Mamute', icon: 'datas', w: 0.84, h: 0.9, minW: 290, minH: 290, top: 0.2, singleton: true,
    mount(body, win) {
      const DAY = 86400000;
      const iso = (d) => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      const today = new Date();
      const st = { a: iso(today), b: iso(new Date(today.getTime() + 30 * DAY)), plus: 30 };
      /* Aceita AAAA-MM-DD (type=date) e DD/MM/AAAA (fallback em texto).
         Usa UTC ao meio-dia para fuso/horário de verão não mudarem o dia. */
      function parse(v) {
        const s = String(v || '').trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        let y, mo, d;
        if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
        else {
          m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
          if (!m) return null;
          d = +m[1]; mo = +m[2]; y = +m[3];
        }
        /* setUTCFullYear: Date.UTC mapeia anos 0–99 para 1900–1999. */
        const dt = new Date(0);
        dt.setUTCHours(12, 0, 0, 0);
        dt.setUTCFullYear(y, mo - 1, d);
        if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
        return dt.getTime();
      }
      const fmt = (t) => { const d = new Date(t); return pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); };
      function ageText(from, to) {
        if (to < from) return null;
        const a = new Date(from), b = new Date(to);
        let y = b.getUTCFullYear() - a.getUTCFullYear();
        let mo = b.getUTCMonth() - a.getUTCMonth();
        let d = b.getUTCDate() - a.getUTCDate();
        if (d < 0) { mo--; d += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)).getUTCDate(); }
        if (mo < 0) { y--; mo += 12; }
        const parts = [];
        if (y) parts.push(y + (y === 1 ? ' ano' : ' anos'));
        if (mo) parts.push(mo + (mo === 1 ? ' mês' : ' meses'));
        if (d || !parts.length) parts.push(d + (d === 1 ? ' dia' : ' dias'));
        return parts.join(', ');
      }
      function resultHtml() {
        const ta = parse(st.a), tb = parse(st.b);
        if (ta == null || tb == null) return '<div class="pl-note warn">Data inválida. Use o seletor ou digite DD/MM/AAAA.</div>';
        const days = Math.round((tb - ta) / DAY);
        const abs = Math.abs(days);
        return '<div class="pl-big" data-el="ddias">' + abs.toLocaleString('pt-BR') + (abs === 1 ? ' dia' : ' dias') + '</div>' +
          '<div class="pl-list">' +
          '<div class="pl-item"><span class="pl-item-tx"><b>' + (days >= 0 ? 'Da inicial para a final' : 'A final é antes da inicial') + '</b><small>' + fmt(ta) + ' → ' + fmt(tb) + ' · ' + (abs / 7).toFixed(1).replace('.', ',') + ' semanas</small></span></div>' +
          (ageText(ta, tb) ? '<div class="pl-item"><span class="pl-item-tx"><b>Idade / tempo decorrido</b><small>' + ageText(ta, tb) + '</small></span></div>' : '') +
          '<div class="pl-item"><span class="pl-item-tx"><b>Dia da semana</b><small>Inicial: ' + U.WEEKDAYS[new Date(ta).getUTCDay()] + ' · Final: ' + U.WEEKDAYS[new Date(tb).getUTCDay()] + '</small></span></div>' +
          '</div>';
      }
      function plusText() {
        const ta = parse(st.a);
        const t = ta == null || !Number.isFinite(st.plus) ? NaN : ta + st.plus * DAY;
        return Number.isFinite(t) && Math.abs(t) <= 8.64e15 ? fmt(t) : '—';
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-datas" data-app="datas">' +
          '<div class="pl-row"><label class="pl-field grow">Data inicial<input class="field-input" type="date" data-in="da" value="' + esc(st.a) + '"></label>' +
          '<label class="pl-field grow">Data final<input class="field-input" type="date" data-in="db" value="' + esc(st.b) + '"></label></div>' +
          '<div data-el="dout">' + resultHtml() + '</div>' +
          '<div class="pl-sub">' + Icons.sym('calendar') + 'Somar dias à data inicial</div>' +
          '<div class="pl-row"><label class="pl-field">Dias (pode ser negativo)<input class="field-input" type="number" inputmode="numeric" data-in="dplus" value="' + st.plus + '"></label>' +
          '<div class="pl-field grow"><span>Resultado</span><b data-el="dres">' + plusText() + '</b></div></div>' +
          '<div class="pl-note">Calculado no aparelho, sem internet. A contagem é de dias corridos (inclui fins de semana e feriados).</div></section>';
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'da') st.a = ev.target.value;
        else if (k === 'db') st.b = ev.target.value;
        else if (k === 'dplus') st.plus = parseInt(ev.target.value, 10);
        else return;
        /* Só o resultado muda: reconstruir o corpo a cada tecla tirava o foco
           do campo (no fallback em texto, nem dava para terminar a data). */
        const out = body.querySelector('[data-el="dout"]');
        if (out) out.innerHTML = resultHtml();
        const el = body.querySelector('[data-el="dres"]');
        if (el) el.textContent = plusText();
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Datas Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Palavras Mamute — contador de palavras/caracteres e tempo de leitura
     ====================================================================== */
  registerApp({
    id: 'palavras', name: 'Palavras Mamute', icon: 'palavras', w: 0.86, h: 0.9, minW: 290, minH: 290, top: 0.2, singleton: true,
    mount(body, win) {
      function stats(t) {
        const words = (t.match(/\S+/g) || []).length;
        const chars = t.length;
        const noSpace = t.replace(/\s/g, '').length;
        const sentences = (t.match(/[^.!?…]+[.!?…]+/g) || []).length;
        const paras = t.split(/\n\s*\n/).filter((p) => p.trim()).length;
        const readMin = words / 200, speakMin = words / 150;
        const time = (m) => m < 1 ? Math.max(0, Math.round(m * 60)) + ' s' : m.toFixed(1).replace('.', ',') + ' min';
        return { words, chars, noSpace, sentences, paras, read: time(readMin), speak: time(speakMin) };
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-palavras" data-app="palavras">' +
          '<label class="pl-field grow">Cole ou escreva o texto<textarea class="field-input pl-area" data-in="ptxt" rows="6" placeholder="Escreva aqui…" spellcheck="true"></textarea></label>' +
          '<div class="pl-list" data-el="pstats"></div>' +
          '<div class="pl-row"><button class="btn" data-act="pcopy">' + Icons.sym('copy') + 'Copiar resumo</button><button class="btn" data-act="pclear">' + Icons.sym('trash') + 'Limpar</button></div>' +
          '<div class="pl-note">Tempo estimado: leitura silenciosa a 200 palavras/min e leitura em voz alta a 150/min. O texto não sai do aparelho e não fica salvo.</div></section>';
        update('');
      }
      function update(t) {
        const s = stats(t);
        const el = body.querySelector('[data-el="pstats"]');
        if (!el) return;
        const row = (label, val) => '<div class="pl-item"><span class="pl-item-tx"><b>' + val + '</b><small>' + label + '</small></span></div>';
        el.innerHTML = row('palavras', s.words.toLocaleString('pt-BR')) +
          row('caracteres (com espaços)', s.chars.toLocaleString('pt-BR')) +
          row('caracteres (sem espaços)', s.noSpace.toLocaleString('pt-BR')) +
          row('frases · parágrafos', s.sentences + ' · ' + s.paras) +
          row('tempo de leitura · em voz alta', s.read + ' · ' + s.speak);
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in === 'ptxt') update(ev.target.value);
      });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const ta = body.querySelector('[data-in="ptxt"]');
        if (a.dataset.act === 'pclear') { ta.value = ''; update(''); ta.focus(); }
        if (a.dataset.act === 'pcopy') {
          const s = stats(ta.value);
          K.copy(s.words + ' palavras · ' + s.chars + ' caracteres · leitura ' + s.read + ' · voz alta ' + s.speak, 'Resumo copiado');
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Palavras Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Dividir Conta Mamute — total, gorjeta e valor por pessoa
     ====================================================================== */
  registerApp({
    id: 'conta', name: 'Dividir Conta Mamute', icon: 'conta', w: 0.8, h: 0.88, minW: 280, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { total: 120, people: 4, tip: 10, roundUp: false };
      function calc() {
        const total = Math.max(0, Number(st.total) || 0);
        const people = Math.max(1, Math.min(999, Math.round(Number(st.people) || 1)));
        const tipVal = total * (Math.max(0, Number(st.tip) || 0) / 100);
        const grand = total + tipVal;
        let each = grand / people;
        if (st.roundUp) each = Math.ceil(each);
        return { total, people, tipVal, grand, each, collected: each * people };
      }
      function render() {
        const c = calc();
        body.innerHTML = '<section class="app-root pl pl-conta" data-app="conta">' +
          '<div class="pl-row"><label class="pl-field grow">Total da conta (R$)<input class="field-input" type="number" inputmode="decimal" min="0" step="0.01" data-in="ctotal" value="' + st.total + '"></label>' +
          '<label class="pl-field grow">Pessoas<input class="field-input" type="number" inputmode="numeric" min="1" max="999" step="1" data-in="cpeople" value="' + st.people + '"></label></div>' +
          '<div class="pl-sub">' + Icons.sym('banknote') + 'Gorjeta</div>' +
          '<div class="pl-chips">' + [0, 10, 15, 20].map((p) => '<button class="chip' + (st.tip === p ? ' on' : '') + '" data-tip="' + p + '">' + p + '%</button>').join('') +
          '<button class="chip' + (st.roundUp ? ' on' : '') + '" data-act="cround">Arredondar p/ cima</button></div>' +
          '<div class="pl-big" data-el="ceach">' + money(c.each) + '</div>' +
          '<div class="pl-list" data-el="cdetail"></div>' +
          '<div class="pl-note">Só a conta: nada fica salvo e não usa internet. Com arredondamento, cada um paga o próximo real inteiro e sobra um troco para a gorjeta.</div></section>';
        detail(c);
      }
      function detail(c) {
        const el = body.querySelector('[data-el="cdetail"]');
        const big = body.querySelector('[data-el="ceach"]');
        if (big) big.textContent = money(c.each);
        if (!el) return;
        const row = (label, val) => '<div class="pl-item"><span class="pl-item-tx"><b>' + val + '</b><small>' + label + '</small></span></div>';
        el.innerHTML = row('por pessoa (' + c.people + (c.people === 1 ? ' pessoa' : ' pessoas') + ')', money(c.each)) +
          row('gorjeta (' + st.tip + '%)', money(c.tipVal)) +
          row('total com gorjeta', money(c.grand)) +
          (st.roundUp ? row('total arrecadado (sobra ' + money(Math.max(0, c.collected - c.grand)) + ')', money(c.collected)) : '');
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'ctotal') st.total = K.parseNum(ev.target.value);
        else if (k === 'cpeople') st.people = parseInt(ev.target.value, 10);
        else return;
        detail(calc());
      });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-tip]');
        if (t) { st.tip = Number(t.dataset.tip); render(); return; }
        if (ev.target.closest('[data-act="cround"]')) { st.roundUp = !st.roundUp; render(); }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Dividir Conta', items: [closeItem(win)] }]; },
  });
})();
