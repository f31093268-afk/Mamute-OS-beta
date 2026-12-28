/* ==========================================================================
   Mamute OS — apps/uteis2.js
   Senha Forte Mamute, Combustível Mamute e Sorteio Mamute.
   Leves de propósito: sem timers, sem rede, sem armazenamento; só calculam
   quando você digita/toca. Sorteio e senha usam crypto.getRandomValues com
   rejeição de viés (nada de Math.random fingindo ser seguro/justo).
   Conversor e cronômetro/temporizador já existem (Conversor/Tempo Mamute),
   por isso não são duplicados aqui.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const money = (n) => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n, d) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

  /* Inteiro uniforme em [0, n) via WebCrypto, descartando valores que
     criariam viés de módulo. Retorna -1 se não houver crypto no aparelho. */
  function randInt(n) {
    if (!window.crypto || !crypto.getRandomValues || !(n >= 1)) return -1;
    const limit = Math.floor(4294967296 / n) * n;
    const buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }
  const hasCrypto = () => !!(window.crypto && crypto.getRandomValues);

  /* ======================================================================
     Senha Forte Mamute — gerador local, sem salvar nem enviar nada
     ====================================================================== */
  registerApp({
    id: 'senha-forte', name: 'Senha Forte Mamute', icon: 'senhas', w: 0.84, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const CLASSES = [
        ['lower', 'minúsculas', 'abcdefghjkmnpqrstuvwxyz'],
        ['upper', 'MAIÚSCULAS', 'ABCDEFGHJKMNPQRSTUVWXYZ'],
        ['digits', 'números', '23456789'],
        ['symbols', 'símbolos', '!@#$%&*+-_=?.'],
      ];
      const st = { len: 16, lower: true, upper: true, digits: true, symbols: true, pass: '' };
      const picked = () => CLASSES.filter((c) => st[c[0]]);
      function generate() {
        const cls = picked();
        if (!cls.length) { UI.toast('Ligue pelo menos um tipo de caractere', 1600); return; }
        if (!hasCrypto()) { UI.toast('Sem WebCrypto neste aparelho: não gero senha fraca', 1800); return; }
        const len = Math.max(8, cls.length, Math.min(64, Math.round(Number(st.len) || 16)));
        st.len = len;
        const all = cls.map((c) => c[2]).join('');
        const chars = cls.map((c) => c[2][randInt(c[2].length)]); /* 1 de cada classe ligada */
        while (chars.length < len) chars.push(all[randInt(all.length)]);
        for (let i = chars.length - 1; i > 0; i--) { /* embaralha p/ a posição não entregar a classe */
          const j = randInt(i + 1);
          const t = chars[i]; chars[i] = chars[j]; chars[j] = t;
        }
        st.pass = chars.join('');
      }
      function strength() {
        const size = picked().reduce((s, c) => s + c[2].length, 0);
        if (!size || !st.pass) return '';
        const bits = Math.round(st.pass.length * Math.log2(size));
        const label = bits < 50 ? 'fraca' : bits < 80 ? 'boa' : bits < 110 ? 'forte' : 'excelente';
        return 'Força estimada: ' + label + ' · ~' + bits + ' bits · ' + st.pass.length + ' caracteres de um alfabeto de ' + size;
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-senha-forte" data-app="senha-forte">' +
          (hasCrypto() ? '' : '<div class="pl-note warn">Este aparelho não oferece WebCrypto, então o gerador fica desligado em vez de usar sorteio fraco.</div>') +
          '<div class="pl-sub">' + Icons.sym('key') + 'Tipos de caractere</div>' +
          '<div class="pl-chips">' + CLASSES.map((c) => '<button class="chip' + (st[c[0]] ? ' on' : '') + '" data-cls="' + c[0] + '" aria-pressed="' + (st[c[0]] ? 'true' : 'false') + '">' + esc(c[1]) + '</button>').join('') + '</div>' +
          '<div class="pl-row"><label class="pl-field grow">Tamanho (8 a 64)<input class="field-input" type="number" inputmode="numeric" min="8" max="64" step="1" data-in="slen" value="' + st.len + '"></label>' +
          '<div class="pl-chips">' + [12, 16, 20, 24].map((n) => '<button class="chip' + (st.len === n ? ' on' : '') + '" data-len="' + n + '">' + n + '</button>').join('') + '</div></div>' +
          '<label class="pl-field grow">Senha gerada<input class="field-input pl-mono" type="text" readonly data-el="spass" value="' + esc(st.pass) + '" placeholder="Toque em Gerar" autocomplete="off" spellcheck="false" aria-label="Senha gerada"></label>' +
          '<div class="pl-note" data-el="sbits">' + esc(strength() || 'Caracteres parecidos (l, I, 1, O, 0) ficam de fora para não confundir na leitura.') + '</div>' +
          '<div class="pl-row"><button class="btn primary" data-act="sgen">' + Icons.sym('sparkles') + 'Gerar nova</button>' +
          '<button class="btn" data-act="scopy">' + Icons.sym('copy') + 'Copiar</button></div>' +
          '<div class="pl-note">Gerada só no aparelho, com crypto.getRandomValues, e não fica salva em lugar nenhum. Para guardar, use o Cofre Mamute.</div></section>';
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in === 'slen') st.len = parseInt(ev.target.value, 10);
      });
      body.addEventListener('click', (ev) => {
        const clsBtn = ev.target.closest('[data-cls]');
        if (clsBtn) {
          const k = clsBtn.dataset.cls;
          if (st[k] && picked().length === 1) { UI.toast('Deixe pelo menos um tipo ligado', 1500); return; }
          st[k] = !st[k]; generate(); render(); return;
        }
        const lenBtn = ev.target.closest('[data-len]');
        if (lenBtn) { st.len = Number(lenBtn.dataset.len); generate(); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'sgen') { generate(); render(); }
        if (a.dataset.act === 'scopy') {
          if (st.pass) K.copy(st.pass, 'Senha copiada');
          else UI.toast('Gere uma senha primeiro', 1400);
        }
      });
      generate();
      render();
      return { onClose() { st.pass = ''; return true; } };
    },
    menus(win) { return [{ title: 'Senha Forte', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Combustível Mamute — consumo, custo por km e custo da viagem
     ====================================================================== */
  registerApp({
    id: 'combustivel', name: 'Combustível Mamute', icon: 'financas', w: 0.84, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const st = { km: 350, litros: 28, preco: 5.89, viagem: 120 };
      function calc() {
        const km = Number(st.km), litros = Number(st.litros), preco = Number(st.preco), viagem = Number(st.viagem);
        if (!(km > 0) || !(litros > 0)) return null;
        const kml = km / litros;
        const total = preco > 0 ? litros * preco : null;
        return {
          kml,
          total,
          porKm: total == null ? null : total / km,
          viagemLitros: viagem > 0 ? viagem / kml : null,
          viagemCusto: viagem > 0 && preco > 0 ? (viagem / kml) * preco : null,
        };
      }
      function detail() {
        const el = body.querySelector('[data-el="cdetail"]');
        const big = body.querySelector('[data-el="ckml"]');
        const c = calc();
        if (big) big.textContent = c ? num(c.kml, 1) + ' km/L' : '—';
        if (!el) return;
        const row = (label, val) => '<div class="pl-item"><span class="pl-item-tx"><b>' + val + '</b><small>' + label + '</small></span></div>';
        if (!c) { el.innerHTML = '<div class="pl-note warn">Preencha km rodados e litros abastecidos (maiores que zero).</div>'; return; }
        el.innerHTML = row('consumo médio', num(c.kml, 2) + ' km/L') +
          row('custo do abastecimento', c.total == null ? '— (informe o preço)' : money(c.total)) +
          row('custo por km', c.porKm == null ? '—' : money(c.porKm)) +
          row('viagem planejada (' + num(Number(st.viagem) || 0, 0) + ' km)', c.viagemLitros == null ? '—' : num(c.viagemLitros, 1) + ' L' + (c.viagemCusto == null ? '' : ' · ' + money(c.viagemCusto)));
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-combustivel" data-app="combustivel">' +
          '<div class="pl-row"><label class="pl-field grow">Km rodados<input class="field-input" type="text" inputmode="decimal" data-in="ckm" value="' + st.km + '"></label>' +
          '<label class="pl-field grow">Litros abastecidos<input class="field-input" type="text" inputmode="decimal" data-in="clitros" value="' + st.litros + '"></label></div>' +
          '<div class="pl-row"><label class="pl-field grow">Preço do litro (R$)<input class="field-input" type="text" inputmode="decimal" data-in="cpreco" value="' + String(st.preco).replace('.', ',') + '"></label>' +
          '<label class="pl-field grow">Viagem planejada (km)<input class="field-input" type="text" inputmode="decimal" data-in="cviagem" value="' + st.viagem + '"></label></div>' +
          '<div class="pl-big" data-el="ckml">—</div>' +
          '<div class="pl-list" data-el="cdetail"></div>' +
          '<div class="pl-note">Estimativa com os números que você digitou: nada fica salvo e o preço não é consultado na internet. Para medir certo, abasteça, zere o hodômetro parcial e compare no próximo abastecimento.</div></section>';
        detail();
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'ckm') st.km = K.parseNum(ev.target.value);
        else if (k === 'clitros') st.litros = K.parseNum(ev.target.value);
        else if (k === 'cpreco') st.preco = K.parseNum(ev.target.value);
        else if (k === 'cviagem') st.viagem = K.parseNum(ev.target.value);
        else return;
        detail();
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Combustível', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Sorteio Mamute — sortear um nome ou embaralhar a lista, sem viés
     ====================================================================== */
  registerApp({
    id: 'sorteio', name: 'Sorteio Mamute', icon: 'dados', w: 0.86, h: 0.9, minW: 290, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const st = { text: '', dedupe: true, result: '', order: [], msg: '' };
      function names() {
        const list = st.text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        if (!st.dedupe) return list;
        const seen = new Set(), out = [];
        list.forEach((n) => {
          const k = n.toLowerCase();
          if (!seen.has(k)) { seen.add(k); out.push(n); }
        });
        return out;
      }
      function render() {
        const n = names().length;
        body.innerHTML = '<section class="app-root pl pl-sorteio" data-app="sorteio">' +
          '<label class="pl-field grow">Um nome por linha<textarea class="field-input pl-area" data-in="stext" rows="6" placeholder="Ana&#10;Bruno&#10;Carla" spellcheck="false">' + esc(st.text) + '</textarea></label>' +
          '<div class="pl-chips"><button class="chip' + (st.dedupe ? ' on' : '') + '" data-act="sdedupe" aria-pressed="' + (st.dedupe ? 'true' : 'false') + '">Sem repetir nomes</button>' +
          '<span class="chip" data-el="scount">' + n + (n === 1 ? ' nome' : ' nomes') + '</span></div>' +
          (st.msg ? '<div class="pl-note warn">' + esc(st.msg) + '</div>' : '') +
          (st.result ? '<div class="pl-big">' + esc(st.result) + '</div>' : '') +
          (st.order.length ? '<div class="pl-list">' + st.order.map((name, i) => '<div class="pl-item"><span class="pl-item-tx"><b>' + (i + 1) + '. ' + esc(name) + '</b></span></div>').join('') + '</div>' : '') +
          '<div class="pl-row"><button class="btn primary" data-act="sdraw">' + Icons.sym('dice') + 'Sortear 1</button>' +
          '<button class="btn" data-act="sshuffle">' + Icons.sym('shuffle') + 'Embaralhar</button>' +
          '<button class="btn" data-act="scopyres">' + Icons.sym('copy') + 'Copiar</button>' +
          '<button class="btn" data-act="sclear">' + Icons.sym('trash') + 'Limpar</button></div>' +
          '<div class="pl-note">Sorteio no aparelho com crypto.getRandomValues e rejeição de viés: cada nome tem a mesma chance. A lista não fica salva.</div></section>';
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'stext') return;
        st.text = ev.target.value;
        const el = body.querySelector('[data-el="scount"]');
        if (el) { const n = names().length; el.textContent = n + (n === 1 ? ' nome' : ' nomes'); }
      });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act;
        if (act === 'sdedupe') { st.dedupe = !st.dedupe; st.msg = ''; render(); return; }
        if (act === 'sclear') { st.text = ''; st.result = ''; st.order = []; st.msg = ''; render(); return; }
        if (act === 'scopyres') {
          const txt = st.order.length ? st.order.map((name, i) => (i + 1) + '. ' + name).join('\n') : st.result;
          if (txt) K.copy(txt, 'Resultado copiado');
          else UI.toast('Sorteie algo primeiro', 1400);
          return;
        }
        if (act === 'sdraw' || act === 'sshuffle') {
          const list = names();
          if (!hasCrypto()) { st.msg = 'Sem WebCrypto neste aparelho: não sorteio com método fraco.'; render(); return; }
          if (list.length < (act === 'sshuffle' ? 2 : 1)) {
            st.msg = act === 'sshuffle' ? 'Escreva pelo menos 2 nomes, um por linha.' : 'Escreva pelo menos 1 nome.';
            st.result = ''; st.order = []; render(); return;
          }
          st.msg = '';
          if (act === 'sdraw') {
            st.result = list[randInt(list.length)];
            st.order = [];
          } else {
            st.order = list.slice();
            for (let i = st.order.length - 1; i > 0; i--) {
              const j = randInt(i + 1);
              const t = st.order[i]; st.order[i] = st.order[j]; st.order[j] = t;
            }
            st.result = '';
          }
          render();
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Sorteio', items: [closeItem(win)] }]; },
  });
})();
