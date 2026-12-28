/* ==========================================================================
   Mamute OS 2.0 — apps/plus.js (parte 1)
   Novos apps locais: Tempo Mamute (cronômetro, temporizador, alarmes),
   Conversor Mamute (unidades, moedas offline, calculadoras), QR Mamute,
   Câmera Mamute, Gravador Mamute, Cofre Mamute (senhas) e Clima Mamute.
   Tudo roda no aparelho; a internet só é usada quando você toca em atualizar.
   ========================================================================== */
window.PlusKit = (() => {
  const home = (...p) => FS.join(FS.home(), ...p);
  const readJSON = (path, fb) => {
    try { const r = FS.read(path); if (r && r.ok) { const v = JSON.parse(r.data || 'null'); return v == null ? fb : v; } } catch (e) {}
    return fb;
  };
  const writeJSON = (path, data) => {
    try { FS.ensureDir(FS.dirname(path)); return FS.write(path, JSON.stringify(data, null, 2)); } catch (e) { return { ok: false }; }
  };
  let actx = null;
  const audio = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  };
  const beep = (freq = 880, ms = 120, gain = 0.16, type = 'sine') => {
    try {
      const c = audio(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.value = 0; o.connect(g); g.connect(c.destination);
      const t = c.currentTime;
      g.gain.linearRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + ms / 1000);
      o.start(t); o.stop(t + ms / 1000 + 0.03);
    } catch (e) {}
  };
  const copy = async (t, msg) => {
    try { await navigator.clipboard.writeText(String(t)); UI.toast(msg || 'Copiado', 1200); return true; }
    catch (e) { UI.toast('Não foi possível copiar aqui', 1500); return false; }
  };
  const stamp = (d = new Date()) => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
  const saveBytes = (dir, name, bytes) => {
    try { FS.ensureDir(dir); const p = FS.uniquePath(dir, name); const r = FS.writeBytes(p, bytes); return r && r.ok ? p : null; } catch (e) { return null; }
  };
  const saveBlob = async (blob, dir, name) => {
    try { const buf = new Uint8Array(await blob.arrayBuffer()); return saveBytes(dir, name, buf); } catch (e) { return null; }
  };
  const bytes = (n) => {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB', 'TB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return n.toFixed(n >= 10 ? 0 : 1).replace('.', ',') + ' ' + u[i];
  };
  const tabbar = (items, cur) => '<div class="pl-tabs" role="tablist">' + items.map((t) => '<button class="pl-tab' + (t[0] === cur ? ' on' : '') + '" role="tab" aria-selected="' + (t[0] === cur) + '" data-tab="' + t[0] + '">' + (t[2] ? Icons.sym(t[2]) : '') + '<span>' + U.esc(t[1]) + '</span></button>').join('') + '</div>';
  const parseNum = (v) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  const fmtNum = (n, d = 2) => {
    if (!Number.isFinite(n)) return '—';
    const a = Math.abs(n);
    if (a !== 0 && (a < 0.001 || a >= 1e12)) return n.toExponential(4).replace('.', ',');
    return n.toLocaleString('pt-BR', { maximumFractionDigits: d });
  };
  return { home, readJSON, writeJSON, audio, beep, copy, stamp, saveBytes, saveBlob, bytes, tabbar, parseNum, fmtNum };
})();

(() => {
  const K = PlusKit;
  const q = (r, s) => r.querySelector(s);
  const qa = (r, s) => Array.from(r.querySelectorAll(s));

  /* ======================================================================
     Tempo Mamute — cronômetro, temporizador e alarmes
     ====================================================================== */
  registerApp({
    id: 'tempo', name: 'Tempo Mamute', icon: 'tempo', w: 0.9, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { tab: 'crono', run: false, start: 0, elapsed: 0, laps: [], tLeft: 0, tTotal: 0, tRun: false, tEnd: 0, alarms: Store.get('alarms') || [] };
      const pad = (n, l = 2) => String(n).padStart(l, '0');
      const swStr = (ms) => pad(Math.floor(ms / 60000)) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(Math.floor(ms % 1000 / 10));
      const tmStr = (ms) => { ms = Math.max(0, ms); const h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), s = Math.floor(ms % 60000 / 1000); return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s); };
      function render() {
        let h = '<section class="app-root pl pl-tempo" data-app="tempo">';
        h += K.tabbar([['crono', 'Cronômetro', 'timer'], ['timer', 'Temporizador', 'clock'], ['alarm', 'Alarmes', 'bell']], st.tab);
        h += '<div class="pl-body">';
        if (st.tab === 'crono') {
          h += '<div class="pl-big" data-el="sw">00:00.00</div><div class="pl-row pl-center"><button class="btn primary" data-act="sw-go">' + (st.run ? 'Pausar' : (st.elapsed ? 'Continuar' : 'Iniciar')) + '</button><button class="btn" data-act="sw-lap">Volta</button><button class="btn" data-act="sw-reset">Zerar</button></div><div class="pl-list pl-laps" data-el="laps"></div><div class="pl-note">As voltas ficam só nesta janela. O cronômetro para quando você fecha o app.</div>';
        } else if (st.tab === 'timer') {
          h += '<div class="pl-big" data-el="tm">' + tmStr(st.tLeft || st.tTotal || 0) + '</div>';
          h += '<div class="pl-chips">' + [1, 3, 5, 10, 15, 25, 60].map((m) => '<button class="chip" data-min="' + m + '">' + m + ' min</button>').join('') + '</div>';
          h += '<div class="pl-row"><label class="pl-field">Min<input class="field-input" type="number" min="0" max="999" inputmode="numeric" data-in="tmin" value="' + Math.floor((st.tTotal || 0) / 60000) + '"></label><label class="pl-field">Seg<input class="field-input" type="number" min="0" max="59" inputmode="numeric" data-in="tsec" value="' + Math.floor((st.tTotal || 0) % 60000 / 1000) + '"></label></div>';
          h += '<div class="pl-row pl-center"><button class="btn primary" data-act="tm-go">' + (st.tRun ? 'Pausar' : 'Iniciar') + '</button><button class="btn" data-act="tm-reset">Zerar</button></div>';
          h += '<div class="pl-note">Ao terminar, o Mamute avisa na tela e toca um sinal sonoro.</div>';
        } else {
          h += '<div class="pl-row"><label class="pl-field grow">Hora<input class="field-input" type="time" data-in="ahora" value="07:00"></label><label class="pl-field grow">Nome<input class="field-input" type="text" maxlength="40" placeholder="Acordar" data-in="alabel"></label><button class="btn primary" data-act="al-add">' + Icons.sym('plus') + 'Adicionar</button></div>';
          h += '<div class="pl-list">' + (st.alarms.length ? st.alarms.slice().sort((a, b) => a.time.localeCompare(b.time)).map((a) => '<div class="pl-item' + (a.on ? '' : ' off') + '"><span class="pl-item-ico">' + Icons.sym('bell') + '</span><span class="pl-item-tx"><b>' + U.esc(a.time) + '</b><small>' + U.esc(a.label || 'Alarme') + '</small></span><button class="switch' + (a.on ? ' on' : '') + '" role="switch" aria-label="Ligar ou desligar alarme" data-act="al-on" data-id="' + a.id + '"></button><button class="icon-btn" data-act="al-del" data-id="' + a.id + '" aria-label="Apagar alarme">' + Icons.sym('trash') + '</button></div>').join('') : '<div class="pl-empty">Nenhum alarme ainda. Escolha a hora e toque em Adicionar.</div>') + '</div>';
          h += '<div class="pl-note">Os alarmes ficam salvos no aparelho e só tocam enquanto o Mamute OS estiver aberto.</div>';
        }
        h += '</div></section>';
        body.innerHTML = h;
        if (st.tab === 'crono') drawLaps();
      }
      function drawLaps() {
        const el = q(body, '[data-el="laps"]'); if (!el) return;
        el.innerHTML = st.laps.map((l, i) => '<div class="pl-item"><span class="pl-item-ico">' + (st.laps.length - i) + '</span><span class="pl-item-tx"><b>' + swStr(l.lap) + '</b><small>acumulado ' + swStr(l.total) + '</small></span></div>').join('');
      }
      function tick() {
        const sw = q(body, '[data-el="sw"]');
        if (sw) sw.textContent = swStr(st.elapsed + (st.run ? Date.now() - st.start : 0));
        if (st.tRun) {
          st.tLeft = Math.max(0, st.tEnd - Date.now());
          const tm = q(body, '[data-el="tm"]'); if (tm) tm.textContent = tmStr(st.tLeft);
          if (st.tLeft <= 0) { st.tRun = false; const total = st.tTotal; st.tLeft = 0; st.tTotal = total; render(); ring(); UI.notify({ title: 'Temporizador', text: 'O tempo acabou.', icon: Icons.app('tempo'), timeout: 9000 }); }
        }
        // alarmes
        const now = new Date();
        const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
        st.alarms.forEach((a) => {
          if (a.on && a.time === hm && a.last !== hm + now.getDate()) {
            a.last = hm + now.getDate(); Store.set('alarms', st.alarms);
            ring(); UI.notify({ title: 'Alarme ' + a.time, text: a.label || 'Alarme do Tempo Mamute', icon: Icons.app('tempo'), timeout: 12000 });
          }
        });
      }
      function ring() { [0, 450, 900, 1500].forEach((d) => setTimeout(() => K.beep(988, 220, 0.2), d)); }
      function resetTimer() { st.tRun = false; st.tLeft = 0; st.tTotal = 0; }
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act],[data-tab],[data-min]'); if (!t) return;
        if (t.dataset.tab) { st.tab = t.dataset.tab; render(); return; }
        if (t.dataset.min) { st.tTotal = Number(t.dataset.min) * 60000; st.tLeft = st.tTotal; st.tRun = false; render(); return; }
        const a = t.dataset.act;
        if (a === 'sw-go') { if (st.run) { st.elapsed += Date.now() - st.start; st.run = false; } else { st.start = Date.now(); st.run = true; } render(); tick(); return; }
        if (a === 'sw-lap') { if (st.run || st.elapsed) { const total = st.elapsed + (st.run ? Date.now() - st.start : 0); const prev = st.laps.length ? st.laps[st.laps.length - 1].total : 0; st.laps.push({ total, lap: total - prev }); drawLaps(); } return; }
        if (a === 'sw-reset') { st.run = false; st.elapsed = 0; st.laps = []; render(); return; }
        if (a === 'tm-go') {
          if (st.tRun) { st.tLeft = Math.max(0, st.tEnd - Date.now()); st.tRun = false; render(); return; }
          if (!st.tLeft) { const m = Number(q(body, '[data-in="tmin"]').value) || 0, s = Number(q(body, '[data-in="tsec"]').value) || 0; st.tTotal = (m * 60 + s) * 1000; st.tLeft = st.tTotal; }
          if (st.tLeft <= 0) { UI.toast('Escolha um tempo maior que zero', 1500); return; }
          st.tEnd = Date.now() + st.tLeft; st.tRun = true; render(); return;
        }
        if (a === 'tm-reset') { resetTimer(); render(); return; }
        if (a === 'al-add') {
          const time = q(body, '[data-in="ahora"]').value || '07:00'; const label = (q(body, '[data-in="alabel"]').value || '').trim() || 'Alarme';
          if (st.alarms.some((x) => x.time === time && x.label === label)) { UI.toast('Esse alarme já existe', 1400); return; }
          st.alarms.push({ id: U.uid(), time, label, on: true }); Store.set('alarms', st.alarms); render(); UI.toast('Alarme criado para ' + time, 1400); return;
        }
        if (a === 'al-on') { const al = st.alarms.find((x) => x.id === t.dataset.id); if (al) { al.on = !al.on; Store.set('alarms', st.alarms); render(); } return; }
        if (a === 'al-del') { st.alarms = st.alarms.filter((x) => x.id !== t.dataset.id); Store.set('alarms', st.alarms); render(); return; }
      });
      render(); tick();
      const iv = setInterval(tick, 120);
      return { onClose() { clearInterval(iv); return true; } };
    },
    menus(win) { return [{ title: 'Tempo', items: [{ label: 'Cronômetro', icon: 'timer', action: () => win.el.querySelector('[data-tab="crono"]').click() }, { label: 'Temporizador', icon: 'clock', action: () => win.el.querySelector('[data-tab="timer"]').click() }, { label: 'Alarmes', icon: 'bell', action: () => win.el.querySelector('[data-tab="alarm"]').click() }, { sep: true }, { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Conversor Mamute — unidades, moedas offline e calculadoras
     ====================================================================== */
  registerApp({
    id: 'conversor', name: 'Conversor Mamute', icon: 'conversor', w: 0.92, h: 0.9, minW: 310, minH: 330, top: 0.25, singleton: true,
    mount(body, win) {
      const UNITS = {
        comprimento: { nome: 'Comprimento', u: { m: ['Metro', 1], km: ['Quilômetro', 1000], cm: ['Centímetro', 0.01], mm: ['Milímetro', 0.001], mi: ['Milha', 1609.344], 'pé': ['Pé', 0.3048], pol: ['Polegada', 0.0254] } },
        massa: { nome: 'Massa', u: { kg: ['Quilograma', 1], g: ['Grama', 0.001], mg: ['Miligrama', 0.000001], t: ['Tonelada', 1000], lb: ['Libra', 0.45359237], oz: ['Onça', 0.028349523] } },
        temperatura: { nome: 'Temperatura', u: { '°C': ['Celsius', 1], '°F': ['Fahrenheit', 1], K: ['Kelvin', 1] } },
        area: { nome: 'Área', u: { 'm²': ['Metro quadrado', 1], 'km²': ['Quilômetro quadrado', 1e6], ha: ['Hectare', 10000], acre: ['Acre', 4046.856], 'pé²': ['Pé quadrado', 0.092903] } },
        volume: { nome: 'Volume', u: { L: ['Litro', 1], mL: ['Mililitro', 0.001], 'm³': ['Metro cúbico', 1000], gal: ['Galão (EUA)', 3.785412], 'xíc': ['Xícara', 0.24] } },
        velocidade: { nome: 'Velocidade', u: { 'km/h': ['Km por hora', 1], 'm/s': ['Metro por segundo', 3.6], mph: ['Milha por hora', 1.609344], 'nó': ['Nó', 1.852] } },
        tempo: { nome: 'Tempo', u: { s: ['Segundo', 1], min: ['Minuto', 60], h: ['Hora', 3600], dia: ['Dia', 86400], sem: ['Semana', 604800] } },
        dados: { nome: 'Dados', u: { B: ['Byte', 1], KB: ['Kilobyte', 1024], MB: ['Megabyte', 1048576], GB: ['Gigabyte', 1073741824], TB: ['Terabyte', 1099511627776] } },
      };
      const FX_DEF = { BRL: 1, USD: 5.42, EUR: 5.9, GBP: 6.85, ARS: 0.0054, JPY: 0.035, CNY: 0.75, CAD: 3.95, AUD: 3.55, BTC: 520000, ETH: 18000 };
      const FX_NAME = { BRL: 'Real', USD: 'Dólar americano', EUR: 'Euro', GBP: 'Libra', ARS: 'Peso argentino', JPY: 'Iene', CNY: 'Yuan', CAD: 'Dólar canadense', AUD: 'Dólar australiano', BTC: 'Bitcoin', ETH: 'Ethereum' };
      const st = { tab: 'uni', cat: 'comprimento', from: 'm', to: 'km', val: '1', fxFrom: 'USD', fxTo: 'BRL', fxVal: '1', calc: 'imc' };
      const fx = () => Object.assign({}, FX_DEF, Store.get('fxRates') || {});
      function convTemp(v, a, b) { const c = a === '°C' ? v : (a === '°F' ? (v - 32) * 5 / 9 : v - 273.15); return b === '°C' ? c : (b === '°F' ? c * 9 / 5 + 32 : c + 273.15); }
      function unitResult() {
        const v = K.parseNum(st.val); const UT = UNITS[st.cat];
        if (!Number.isFinite(v)) return '—';
        if (st.cat === 'temperatura') return K.fmtNum(convTemp(v, st.from, st.to), 2) + ' ' + st.to;
        return K.fmtNum(v * UT.u[st.from][1] / UT.u[st.to][1], 6) + ' ' + st.to;
      }
      function fxResult() {
        const v = K.parseNum(st.fxVal); const r = fx();
        if (!Number.isFinite(v)) return '—';
        return K.fmtNum(v * (r[st.fxFrom] || 1) / (r[st.fxTo] || 1), 2) + ' ' + st.fxTo;
      }
      function render() {
        let h = '<section class="app-root pl pl-conv" data-app="conversor">';
        h += K.tabbar([['uni', 'Unidades', 'ruler'], ['fx', 'Moedas', 'banknote'], ['calc', 'Calculadoras', 'calculator']], st.tab);
        h += '<div class="pl-body">';
        if (st.tab === 'uni') {
          const UT = UNITS[st.cat];
          const opt = (sel, cur) => Object.keys(sel).map((k) => '<option value="' + U.esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + U.esc(sel[k][0]) + '</option>').join('');
          h += '<div class="pl-chips">' + Object.keys(UNITS).map((k) => '<button class="chip' + (k === st.cat ? ' on' : '') + '" data-cat="' + k + '">' + U.esc(UNITS[k].nome) + '</button>').join('') + '</div>';
          h += '<div class="pl-conv-grid"><label class="pl-field">Valor<input class="field-input" type="text" inputmode="decimal" data-in="uval" value="' + U.esc(st.val) + '"></label><label class="pl-field">De<select class="field-input" data-in="ufrom">' + opt(UT.u, st.from) + '</select></label><button class="btn pl-swap" data-act="swap" aria-label="Inverter unidades">' + Icons.sym('refresh') + '</button><label class="pl-field">Para<select class="field-input" data-in="uto">' + opt(UT.u, st.to) + '</select></label></div>';
          h += '<div class="pl-result"><small data-el="ulab">' + U.esc(st.val || '0') + ' ' + U.esc(UT.u[st.from][0]) + ' =</small><b data-el="ures">' + unitResult() + '</b></div>';
        } else if (st.tab === 'fx') {
          const r = fx();
          const opt = (cur) => Object.keys(r).map((k) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + k + ' · ' + U.esc(FX_NAME[k] || k) + '</option>').join('');
          h += '<div class="pl-conv-grid"><label class="pl-field">Valor<input class="field-input" type="text" inputmode="decimal" data-in="fval" value="' + U.esc(st.fxVal) + '"></label><label class="pl-field">De<select class="field-input" data-in="ffrom">' + opt(st.fxFrom) + '</select></label><button class="btn pl-swap" data-act="fxswap" aria-label="Inverter moedas">' + Icons.sym('refresh') + '</button><label class="pl-field">Para<select class="field-input" data-in="fto">' + opt(st.fxTo) + '</select></label></div>';
          h += '<div class="pl-result"><small data-el="fxlab">' + U.esc(st.fxVal || '0') + ' ' + st.fxFrom + ' =</small><b data-el="fxres">' + fxResult() + '</b></div>';
          h += '<div class="pl-row pl-center"><button class="btn" data-act="fxedit">' + Icons.sym('paintbrush') + 'Ajustar taxas</button></div>';
          h += '<div class="pl-note">Conversor offline: as taxas são valores de referência guardados no aparelho (base aproximada de 2026), não uma cotação ao vivo. Toque em Ajustar taxas para atualizar com o valor que você quiser.</div>';
        } else {
          h += '<div class="pl-chips">' + [['imc', 'IMC'], ['gorjeta', 'Gorjeta'], ['regra3', 'Regra de 3'], ['juros', 'Juros'], ['porcent', 'Porcentagem']].map((c) => '<button class="chip' + (c[0] === st.calc ? ' on' : '') + '" data-calc="' + c[0] + '">' + c[1] + '</button>').join('') + '</div>';
          if (st.calc === 'imc') h += '<div class="pl-row"><label class="pl-field grow">Peso (kg)<input class="field-input" type="text" inputmode="decimal" data-c="peso" value="70"></label><label class="pl-field grow">Altura (m)<input class="field-input" type="text" inputmode="decimal" data-c="alt" value="1,75"></label><button class="btn primary" data-act="calc">Calcular</button></div>';
          else if (st.calc === 'gorjeta') h += '<div class="pl-row"><label class="pl-field grow">Conta (R$)<input class="field-input" type="text" inputmode="decimal" data-c="conta" value="100"></label><label class="pl-field grow">Gorjeta (%)<input class="field-input" type="text" inputmode="decimal" data-c="pct" value="10"></label><label class="pl-field grow">Pessoas<input class="field-input" type="number" min="1" data-c="pes" value="2"></label><button class="btn primary" data-act="calc">Calcular</button></div>';
          else if (st.calc === 'regra3') h += '<div class="pl-row"><label class="pl-field grow">A<input class="field-input" type="text" inputmode="decimal" data-c="a" value="2"></label><label class="pl-field grow">B<input class="field-input" type="text" inputmode="decimal" data-c="b" value="6"></label><label class="pl-field grow">C<input class="field-input" type="text" inputmode="decimal" data-c="c" value="5"></label><button class="btn primary" data-act="calc">Calcular X</button></div><div class="pl-note">Se A está para B, então C está para X.</div>';
          else if (st.calc === 'juros') h += '<div class="pl-row"><label class="pl-field grow">Capital (R$)<input class="field-input" type="text" inputmode="decimal" data-c="cap" value="1000"></label><label class="pl-field grow">Juros (% ao mês)<input class="field-input" type="text" inputmode="decimal" data-c="tx" value="1"></label><label class="pl-field grow">Meses<input class="field-input" type="number" min="1" data-c="mes" value="12"></label><button class="btn primary" data-act="calc">Calcular</button></div>';
          else h += '<div class="pl-row"><label class="pl-field grow">Porcentagem (%)<input class="field-input" type="text" inputmode="decimal" data-c="pp" value="15"></label><label class="pl-field grow">Do valor<input class="field-input" type="text" inputmode="decimal" data-c="pv" value="200"></label><button class="btn primary" data-act="calc">Calcular</button></div>';
          h += '<div class="pl-result"><b data-el="cres">—</b><small data-el="csub"></small></div>';
        }
        h += '</div></section>';
        body.innerHTML = h;
      }
      function doCalc() {
        const g = (k) => { const el = q(body, '[data-c="' + k + '"]'); return el ? K.parseNum(el.value) : NaN; };
        let res = '—', sub = '';
        if (st.calc === 'imc') {
          const p = g('peso'), a = g('alt');
          if (p > 0 && a > 0) { const imc = p / (a * a); res = imc.toFixed(1).replace('.', ',') + ' kg/m²'; sub = imc < 18.5 ? 'Abaixo do peso' : imc < 25 ? 'Peso saudável' : imc < 30 ? 'Sobrepeso' : imc < 35 ? 'Obesidade grau I' : imc < 40 ? 'Obesidade grau II' : 'Obesidade grau III'; }
        } else if (st.calc === 'gorjeta') {
          const c = g('conta'), p = g('pct'), n = Math.max(1, g('pes') || 1);
          if (Number.isFinite(c) && Number.isFinite(p)) { const t = c * p / 100; res = 'R$ ' + K.fmtNum(c + t, 2); sub = 'Gorjeta R$ ' + K.fmtNum(t, 2) + ' · por pessoa R$ ' + K.fmtNum((c + t) / n, 2); }
        } else if (st.calc === 'regra3') {
          const a = g('a'), b = g('b'), c = g('c');
          if (a) { res = 'X = ' + K.fmtNum(b * c / a, 4); sub = a + ' → ' + b + ' e ' + c + ' → ' + K.fmtNum(b * c / a, 4); }
        } else if (st.calc === 'juros') {
          const c = g('cap'), t = g('tx'), m = g('mes');
          if (Number.isFinite(c) && Number.isFinite(t) && m > 0) { const j = c * t / 100 * m; res = 'R$ ' + K.fmtNum(c + j, 2); sub = 'Juros simples de R$ ' + K.fmtNum(j, 2) + ' em ' + m + ' mês(es)'; }
        } else {
          const p = g('pp'), v = g('pv');
          if (Number.isFinite(p) && Number.isFinite(v)) { res = K.fmtNum(v * p / 100, 2); sub = p + '% de ' + K.fmtNum(v, 2); }
        }
        const r = q(body, '[data-el="cres"]'), s = q(body, '[data-el="csub"]'); if (r) r.textContent = res; if (s) s.textContent = sub;
      }
      body.addEventListener('input', (ev) => {
        const t = ev.target; if (!t.dataset || !t.dataset.in) return;
        const k = t.dataset.in;
        if (k === 'uval') { st.val = t.value; const r = q(body, '[data-el="ures"]'); if (r) r.textContent = unitResult(); const lb = q(body, '[data-el="ulab"]'); if (lb) lb.textContent = (st.val || '0') + ' ' + UNITS[st.cat].u[st.from][0] + ' ='; }
        if (k === 'fval') { st.fxVal = t.value; const r = q(body, '[data-el="fxres"]'); if (r) r.textContent = fxResult(); const lb = q(body, '[data-el="fxlab"]'); if (lb) lb.textContent = (st.fxVal || '0') + ' ' + st.fxFrom + ' ='; }
      });
      body.addEventListener('change', (ev) => {
        const t = ev.target; if (!t.dataset || !t.dataset.in) return;
        const k = t.dataset.in;
        if (k === 'ufrom') { st.from = t.value; render(); }
        if (k === 'uto') { st.to = t.value; render(); }
        if (k === 'ffrom') { st.fxFrom = t.value; render(); }
        if (k === 'fto') { st.fxTo = t.value; render(); }
      });
      body.addEventListener('click', async (ev) => {
        const t = ev.target.closest('[data-tab],[data-cat],[data-calc],[data-act]'); if (!t) return;
        if (t.dataset.tab) { st.tab = t.dataset.tab; render(); return; }
        if (t.dataset.cat) { st.cat = t.dataset.cat; const ks = Object.keys(UNITS[st.cat].u); st.from = ks[0]; st.to = ks[1] || ks[0]; render(); return; }
        if (t.dataset.calc) { st.calc = t.dataset.calc; render(); return; }
        const a = t.dataset.act;
        if (a === 'swap') { const x = st.from; st.from = st.to; st.to = x; render(); return; }
        if (a === 'fxswap') { const x = st.fxFrom; st.fxFrom = st.fxTo; st.fxTo = x; render(); return; }
        if (a === 'calc') { doCalc(); return; }
        if (a === 'fxedit') {
          const cur = fx();
          const inputs = Object.keys(FX_DEF).map((k) => ({ name: k, label: k + ' · valor em R$', value: cur[k] }));
          const r = await UI.sheet({ title: 'Ajustar taxas (em R$)', message: 'Quanto vale 1 unidade de cada moeda em reais. O real (BRL) fica sempre 1.', inputs, confirmLabel: 'Salvar taxas' });
          if (!r) return;
          const out = { BRL: 1 };
          Object.keys(FX_DEF).forEach((k) => { if (k !== 'BRL') { const v = K.parseNum(r[k]); if (Number.isFinite(v) && v > 0) out[k] = v; } });
          Store.set('fxRates', out); render(); UI.toast('Taxas atualizadas', 1400); return;
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Conversor', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     QR Mamute — gerador local de QR Code (texto, Wi-Fi, contato)
     ====================================================================== */
  registerApp({
    id: 'qr', name: 'QR Mamute', icon: 'qr', w: 0.9, h: 0.9, minW: 300, minH: 330, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { tab: 'texto', last: '', lastLabel: '' };
      const escWifi = (s) => String(s || '').replace(/([\\;,:"])/g, '\\$1');
      function payload() {
        if (st.tab === 'wifi') {
          const s = q(body, '[data-in="ssid"]').value.trim(); if (!s) return '';
          const p = q(body, '[data-in="pass"]').value; const sec = q(body, '[data-in="sec"]').value; const hd = q(body, '[data-in="hid"]').checked;
          return 'WIFI:T:' + sec + ';S:' + escWifi(s) + ';' + (p ? 'P:' + escWifi(p) + ';' : '') + (hd ? 'H:true;' : '') + ';';
        }
        if (st.tab === 'contato') {
          const n = q(body, '[data-in="nome"]').value.trim(); if (!n) return '';
          const fone = q(body, '[data-in="fone"]').value.trim(); const mail = q(body, '[data-in="mail"]').value.trim();
          return 'BEGIN:VCARD\nVERSION:3.0\nFN:' + n + '\nN:' + n + '\n' + (fone ? 'TEL;TYPE=CELL:' + fone + '\n' : '') + (mail ? 'EMAIL:' + mail + '\n' : '') + 'END:VCARD';
        }
        return (q(body, '[data-in="txt"]').value || '').trim();
      }
      function render() {
        let h = '<section class="app-root pl pl-qr" data-app="qr">';
        h += K.tabbar([['texto', 'Texto ou link', 'text'], ['wifi', 'Wi-Fi', 'wifi'], ['contato', 'Contato', 'contact']], st.tab);
        h += '<div class="pl-body">';
        if (st.tab === 'texto') h += '<label class="pl-field">Texto ou endereço<textarea class="field-input pl-area" rows="2" data-in="txt" placeholder="Ex.: https://github.com/f31093268-afk/Mamute-OS-beta" spellcheck="false">' + U.esc(st.last && st.tab === 'texto' ? st.last : '') + '</textarea></label>';
        else if (st.tab === 'wifi') h += '<div class="pl-row"><label class="pl-field grow">Rede (SSID)<input class="field-input" type="text" data-in="ssid" autocomplete="off" spellcheck="false" placeholder="Nome do Wi-Fi"></label><label class="pl-field">Segurança<select class="field-input" data-in="sec"><option value="WPA">WPA/WPA2</option><option value="WEP">WEP</option><option value="nopass">Aberta</option></select></label></div><div class="pl-row"><label class="pl-field grow">Senha<input class="field-input" type="text" data-in="pass" autocomplete="off" spellcheck="false" placeholder="Senha do Wi-Fi"></label><label class="pl-check"><input type="checkbox" data-in="hid"> Rede oculta</label></div>';
        else h += '<div class="pl-row"><label class="pl-field grow">Nome<input class="field-input" type="text" data-in="nome" placeholder="Nome completo"></label><label class="pl-field grow">Telefone<input class="field-input" type="tel" data-in="fone" placeholder="+55 11 90000-0000"></label><label class="pl-field grow">E-mail<input class="field-input" type="email" data-in="mail" placeholder="voce@exemplo.com"></label></div>';
        h += '<div class="pl-row pl-center"><button class="btn primary" data-act="gen">' + Icons.sym('qr') + 'Gerar QR Code</button></div>';
        h += '<div class="pl-qr-out"><canvas class="qr-canvas" width="240" height="240" aria-label="QR Code gerado"></canvas><div class="pl-qr-side"><small data-el="qinfo">Digite algo e toque em Gerar.</small><div class="pl-row"><button class="btn" data-act="save">' + Icons.sym('download') + 'Salvar em Imagens</button><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar conteúdo</button></div></div></div>';
        h += '<div class="pl-note">O código é desenhado aqui mesmo, no aparelho, sem internet. Para ler, use a câmera de outro celular.</div>';
        h += '</div></section>';
        body.innerHTML = h;
      }
      function draw(text) {
        const cv = q(body, '.qr-canvas'); if (!cv) return;
        const ctx = cv.getContext('2d'); const size = 240; cv.width = size; cv.height = size;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
        if (!text) { q(body, '[data-el="qinfo"]').textContent = 'Digite algo e toque em Gerar.'; st.last = ''; return; }
        if (typeof qrcode !== 'function') { q(body, '[data-el="qinfo"]').textContent = 'Gerador de QR indisponível neste ambiente.'; return; }
        try {
          const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
          const n = qr.getModuleCount(); const quiet = 4; const cell = Math.floor(size / (n + quiet * 2)); const off = Math.floor((size - cell * n) / 2);
          ctx.fillStyle = '#0b0b12';
          for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
          st.last = text; st.lastLabel = st.tab;
          q(body, '[data-el="qinfo"]').textContent = 'QR gerado (' + n + '×' + n + ' módulos). Pronto para escanear.';
        } catch (e) { q(body, '[data-el="qinfo"]').textContent = 'Não deu para gerar: ' + (e && e.message || e); st.last = ''; }
      }
      body.addEventListener('click', async (ev) => {
        const t = ev.target.closest('[data-tab],[data-act]'); if (!t) return;
        if (t.dataset.tab) { st.tab = t.dataset.tab; render(); return; }
        const a = t.dataset.act;
        if (a === 'gen') { draw(payload()); if (st.last) U.haptic(6); return; }
        if (a === 'copy') { if (st.last) K.copy(st.last, 'Conteúdo copiado'); else UI.toast('Gere um QR primeiro', 1400); return; }
        if (a === 'save') {
          if (!st.last) { UI.toast('Gere um QR primeiro', 1400); return; }
          const cv = q(body, '.qr-canvas');
          cv.toBlob(async (blob) => {
            if (!blob) { UI.toast('Não deu para salvar', 1500); return; }
            const p = await K.saveBlob(blob, K.home('Imagens', 'QR Mamute'), 'qr-' + K.stamp() + '.png');
            UI.toast(p ? 'Salvo em Imagens/QR Mamute' : 'Não deu para salvar em Imagens', 1800);
          }, 'image/png');
          return;
        }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'QR Mamute', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Câmera Mamute — câmera ao vivo (quando o WebView permite) e câmera do
     aparelho como alternativa; as fotos ficam em ~/Imagens/Câmera Mamute.
     ====================================================================== */
  registerApp({
    id: 'camera', name: 'Câmera Mamute', icon: 'camera', w: 0.92, h: 0.92, minW: 300, minH: 330, top: 0.2, singleton: true,
    mount(body, win) {
      const DIR = K.home('Imagens', 'Câmera Mamute');
      const st = { stream: null, facing: 'environment', live: false, busy: false };
      function photos() {
        const r = FS.list(DIR); if (!r || !r.ok) return [];
        return r.entries.filter((e) => !e.dir && /\.(jpe?g|png|webp)$/i.test(e.name)).sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
      }
      function render() {
        const list = photos();
        body.innerHTML = '<section class="app-root pl pl-cam" data-app="camera">' +
          '<div class="cam-stage"><video class="cam-video" playsinline autoplay muted></video><div class="cam-msg" data-el="cammsg">Preparando a câmera…</div></div>' +
          '<div class="pl-row pl-center"><button class="btn primary" data-act="shot">' + Icons.sym('camera') + 'Tirar foto</button><button class="btn" data-act="flip">' + Icons.sym('refresh') + 'Trocar câmera</button><label class="btn cam-file">' + Icons.sym('image') + 'Câmera do aparelho<input type="file" accept="image/*" capture="environment" data-in="file"></label></div>' +
          '<div class="pl-sub">Fotos salvas em Imagens/Câmera Mamute · ' + list.length + (list.length === 1 ? ' foto' : ' fotos') + '</div>' +
          '<div class="cam-strip">' + (list.length ? list.slice(0, 24).map((e) => { const p = FS.join(DIR, e.name); const u = FS.uri(p); return '<button class="cam-thumb" data-open="' + U.esc(p) + '" title="' + U.esc(e.name) + '">' + (u ? '<img src="' + U.esc(u) + '" alt="">' : Icons.sym('image')) + '</button>'; }).join('') : '<div class="pl-empty">Nenhuma foto ainda. Toque em Tirar foto.</div>') + '</div>' +
          '<div class="pl-note">A prévia ao vivo precisa de permissão de câmera do WebView. Se ela não aparecer, use “Câmera do aparelho”: abre a câmera do Android e guarda a foto dentro da pasta Mamute OS, sem sair do app.</div>' +
          '</section>';
      }
      async function start() {
        stop();
        const msg = q(body, '[data-el="cammsg"]');
        const video = q(body, '.cam-video');
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { if (msg) msg.textContent = 'Câmera ao vivo não disponível aqui. Use “Câmera do aparelho”.'; return; }
        try {
          st.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: st.facing }, audio: false });
          video.srcObject = st.stream; st.live = true;
          if (msg) msg.textContent = '';
          body.classList.add('cam-on');
          try { await video.play(); } catch (e) {}
        } catch (e) {
          st.live = false;
          if (msg) msg.textContent = 'Sem permissão ou câmera ao vivo indisponível aqui. Use “Câmera do aparelho”.';
        }
      }
      function stop() {
        try { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
        st.stream = null; st.live = false; body.classList.remove('cam-on');
      }
      async function shot() {
        const video = q(body, '.cam-video');
        if (!st.live || !video || !video.videoWidth) { UI.toast('A câmera ao vivo não está ativa. Use “Câmera do aparelho”.', 2400); return; }
        if (st.busy) return; st.busy = true;
        try {
          const cv = document.createElement('canvas'); cv.width = video.videoWidth; cv.height = video.videoHeight;
          cv.getContext('2d').drawImage(video, 0, 0);
          cv.toBlob(async (blob) => {
            st.busy = false;
            if (!blob) { UI.toast('Não deu para tirar a foto', 1500); return; }
            const p = await K.saveBlob(blob, DIR, 'foto-' + K.stamp() + '.jpg');
            U.haptic(14);
            UI.toast(p ? 'Foto salva em Imagens/Câmera Mamute' : 'Não deu para salvar a foto', 1800);
            render(); start();
          }, 'image/jpeg', 0.9);
        } catch (e) { st.busy = false; UI.toast('Não deu para tirar a foto', 1500); }
      }
      async function importFile(file) {
        if (!file) return;
        try {
          const buf = new Uint8Array(await file.arrayBuffer());
          const ext = (file.name.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0].toLowerCase();
          const p = K.saveBytes(DIR, 'foto-' + K.stamp() + ext, buf);
          UI.toast(p ? 'Foto salva em Imagens/Câmera Mamute' : 'Não deu para salvar a foto', 1800);
          render(); start();
        } catch (e) { UI.toast('Não deu para ler a foto', 1500); }
      }
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act],[data-open]'); if (!t) return;
        if (t.dataset.open) { WM.open('photos', { path: t.dataset.open }); return; }
        if (t.dataset.act === 'shot') shot();
        if (t.dataset.act === 'flip') { st.facing = st.facing === 'environment' ? 'user' : 'environment'; start(); }
      });
      body.addEventListener('change', (ev) => { if (ev.target && ev.target.dataset && ev.target.dataset.in === 'file') importFile(ev.target.files && ev.target.files[0]); });
      render(); start();
      return { onClose() { stop(); return true; } };
    },
    menus(win) { return [{ title: 'Câmera', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Gravador Mamute — grava áudio no aparelho e guarda em ~/Músicas/Gravações
     ====================================================================== */
  registerApp({
    id: 'gravador', name: 'Gravador Mamute', icon: 'gravador', w: 0.92, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const DIR = K.home('Músicas', 'Gravações');
      const st = { rec: null, stream: null, chunks: [], recAt: 0, timer: null, playing: null, audio: new Audio() };
      const files = () => { const r = FS.list(DIR); if (!r || !r.ok) return []; return r.entries.filter((e) => !e.dir && /\.(webm|m4a|mp4|mp3|ogg|wav)$/i.test(e.name)).sort((a, b) => (b.mtime || 0) - (a.mtime || 0)); };
      const clockStr = (ms) => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
      function render() {
        const list = files();
        const rec = !!st.rec;
        body.innerHTML = '<section class="app-root pl pl-rec" data-app="gravador">' +
          '<div class="rec-hero' + (rec ? ' on' : '') + '"><span class="rec-dot"></span><div class="rec-time" data-el="rtime">' + (rec ? clockStr(Date.now() - st.recAt) : '00:00') + '</div><small>' + (rec ? 'Gravando…' : 'Pronto para gravar') + '</small></div>' +
          '<div class="pl-row pl-center"><button class="btn ' + (rec ? 'danger' : 'primary') + '" data-act="rec">' + (rec ? Icons.sym('stop') + 'Parar' : Icons.sym('mic') + 'Gravar') + '</button><label class="btn cam-file">' + Icons.sym('upload') + 'Importar áudio<input type="file" accept="audio/*" data-in="afile"></label></div>' +
          '<div class="pl-sub">Gravações em Músicas/Gravações · ' + list.length + (list.length === 1 ? ' arquivo' : ' arquivos') + '</div>' +
          '<div class="pl-list">' + (list.length ? list.map((e) => { const p = FS.join(DIR, e.name); const on = st.playing === p; return '<div class="pl-item"><span class="pl-item-ico">' + Icons.sym('music') + '</span><span class="pl-item-tx"><b>' + U.esc(e.name.replace(/\.(webm|m4a|mp4|mp3|ogg|wav)$/i, '')) + '</b><small>' + K.bytes(e.size) + ' · ' + (e.mtime ? new Date(e.mtime).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '') + '</small></span><button class="icon-btn" data-act="play" data-path="' + U.esc(p) + '" aria-label="Tocar">' + Icons.sym(on ? 'pause' : 'play') + '</button><button class="icon-btn" data-act="del" data-path="' + U.esc(p) + '" aria-label="Apagar">' + Icons.sym('trash') + '</button></div>'; }).join('') : '<div class="pl-empty">Nenhuma gravação ainda. Toque em Gravar.</div>') + '</div>' +
          '<div class="pl-note">A gravação usa o microfone do aparelho e fica só na pasta Mamute OS. O formato depende do que o WebView do Android suporta (normalmente WebM/Opus ou MP4/AAC).</div>' +
          '</section>';
      }
      async function startRec() {
        if (st.rec) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder !== 'function') { UI.toast('Este WebView não expõe microfone/MediaRecorder. Use “Importar áudio”.', 2600); return; }
        try {
          st.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
          const mime = types.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } }) || '';
          const mr = mime ? new MediaRecorder(st.stream, { mimeType: mime }) : new MediaRecorder(st.stream);
          st.chunks = []; st.rec = mr; st.recAt = Date.now();
          mr.ondataavailable = (e) => { if (e.data && e.data.size) st.chunks.push(e.data); };
          mr.onstop = async () => {
            const type = (mr.mimeType || mime || 'audio/webm').split(';')[0];
            const ext = type.indexOf('mp4') >= 0 ? '.m4a' : (type.indexOf('ogg') >= 0 ? '.ogg' : '.webm');
            const blob = new Blob(st.chunks, { type });
            const p = await K.saveBlob(blob, DIR, 'gravacao-' + K.stamp() + ext);
            st.chunks = [];
            try { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
            st.stream = null;
            UI.toast(p ? 'Gravação salva em Músicas/Gravações' : 'Não deu para salvar a gravação', 2000);
            render();
          };
          mr.start();
          U.haptic(10);
          render();
          clearInterval(st.timer);
          st.timer = setInterval(() => { const el = q(body, '[data-el="rtime"]'); if (el && st.rec) el.textContent = clockStr(Date.now() - st.recAt); }, 250);
        } catch (e) {
          UI.toast('Sem permissão de microfone ou microfone indisponível aqui', 2400);
          try { if (st.stream) st.stream.getTracks().forEach((t) => t.stop()); } catch (er) {}
          st.stream = null;
        }
      }
      function stopRec() { if (st.rec && st.rec.state !== 'inactive') { try { st.rec.stop(); } catch (e) {} } st.rec = null; clearInterval(st.timer); }
      function play(path) {
        if (st.playing === path) { try { st.audio.pause(); } catch (e) {} st.playing = null; render(); return; }
        const r = FS.readBytes(path); if (!r || !r.ok) { UI.toast('Não deu para abrir o áudio', 1500); return; }
        const ext = (path.match(/\.([a-z0-9]+)$/i) || ['', 'webm'])[1].toLowerCase();
        const type = ext === 'mp3' ? 'audio/mpeg' : ext === 'wav' ? 'audio/wav' : ext === 'ogg' ? 'audio/ogg' : (ext === 'm4a' || ext === 'mp4') ? 'audio/mp4' : 'audio/webm';
        try {
          const url = URL.createObjectURL(new Blob([r.bytes], { type }));
          st.audio.src = url; st.audio.onended = () => { st.playing = null; render(); };
          st.audio.play().then(() => { st.playing = path; render(); }).catch(() => { UI.toast('Não deu para tocar aqui', 1500); });
        } catch (e) { UI.toast('Não deu para tocar aqui', 1500); }
      }
      async function importAudio(file) {
        if (!file) return;
        try { const buf = new Uint8Array(await file.arrayBuffer()); const p = K.saveBytes(DIR, file.name || ('audio-' + K.stamp() + '.webm'), buf); UI.toast(p ? 'Áudio guardado em Músicas/Gravações' : 'Não deu para guardar', 1800); render(); } catch (e) { UI.toast('Não deu para ler o arquivo', 1500); }
      }
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        if (t.dataset.act === 'rec') { if (st.rec) stopRec(); else startRec(); return; }
        if (t.dataset.act === 'play') { play(t.dataset.path); return; }
        if (t.dataset.act === 'del') { try { st.audio.pause(); } catch (e) {} st.playing = null; FS.rm(t.dataset.path); UI.toast('Gravação apagada', 1400); render(); return; }
      });
      body.addEventListener('change', (ev) => { if (ev.target && ev.target.dataset && ev.target.dataset.in === 'afile') importAudio(ev.target.files && ev.target.files[0]); });
      render();
      return { onClose() { stopRec(); try { st.audio.pause(); st.audio.src = ''; } catch (e) {} return true; } };
    },
    menus(win) { return [{ title: 'Gravador', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Cofre Mamute — gerenciador de senhas cifrado (PBKDF2 + AES-GCM)
     ====================================================================== */
  registerApp({
    id: 'cofre', name: 'Cofre Mamute', icon: 'cofre', w: 0.92, h: 0.9, minW: 310, minH: 330, top: 0.25, singleton: true,
    mount(body, win) {
      const path = K.home('Library', 'Cofre', 'vault.json');
      const enc = new TextEncoder(), dec = new TextDecoder();
      const hasCrypto = !!(window.crypto && window.crypto.subtle);
      const b64 = (u8) => { let s = ''; u8.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
      const ub64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
      const st = { mode: 'none', vraw: null, key: null, entries: [], reveal: {}, busy: false };
      async function deriveKey(pin, salt) {
        const km = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }
      async function seal(key, entries) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(entries)));
        const out = { v: 1, app: 'Cofre Mamute', kdf: 'PBKDF2-SHA256/150000', salt: st.vraw.salt, iv: b64(iv), ct: b64(new Uint8Array(ct)) };
        K.writeJSON(path, out); st.vraw = out;
      }
      function load() { st.vraw = K.readJSON(path, null); st.mode = st.vraw ? 'locked' : 'none'; st.entries = []; st.key = null; }
      function genPass(len = 16) {
        const chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*-_=+?';
        const u = crypto.getRandomValues(new Uint32Array(len)); let s = '';
        for (let i = 0; i < len; i++) s += chars[u[i] % chars.length];
        return s;
      }
      function render() {
        let h = '<section class="app-root pl pl-cofre" data-app="cofre">';
        if (!hasCrypto) h += '<div class="pl-note warn">Este navegador não tem WebCrypto, então o cofre não pode cifrar com segurança aqui.</div>';
        if (st.mode === 'none') {
          h += '<div class="pl-empty big">' + Icons.sym('key') + '<b>Crie seu cofre</b><span>As senhas ficam cifradas (PBKDF2 + AES-GCM) em ~/Library/Cofre/vault.json, dentro da pasta Mamute OS. Só quem sabe o PIN abre.</span><button class="btn primary" data-act="create"' + (hasCrypto ? '' : ' disabled') + '>' + Icons.sym('plus') + 'Criar cofre com PIN</button></div>';
        } else if (st.mode === 'locked') {
          h += '<div class="pl-empty big">' + Icons.sym('lock') + '<b>Cofre trancado</b><span>' + U.esc(String(st.vraw.kdf || 'PBKDF2')) + ' · arquivo ~/Library/Cofre/vault.json</span><button class="btn primary" data-act="unlock">' + Icons.sym('key') + 'Desbloquear com PIN</button></div>';
        } else {
          h += '<div class="pl-row"><button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Nova senha</button><button class="btn" data-act="gen">' + Icons.sym('sparkles') + 'Gerar senha</button><button class="btn" data-act="lock">' + Icons.sym('lock') + 'Trancar</button></div>';
          h += '<div class="pl-list">' + (st.entries.length ? st.entries.map((e) => '<div class="pl-item"><span class="pl-item-ico">' + Icons.sym('key') + '</span><span class="pl-item-tx"><b>' + U.esc(e.name) + '</b><small>' + U.esc(e.user || 'sem usuário') + ' · <span class="pl-mono">' + (st.reveal[e.id] ? U.esc(e.pass) : '••••••••••') + '</span></small></span><button class="icon-btn" data-act="eye" data-id="' + e.id + '" aria-label="Mostrar ou esconder">' + Icons.sym('eye') + '</button><button class="icon-btn" data-act="copyu" data-id="' + e.id + '" aria-label="Copiar usuário">' + Icons.sym('user') + '</button><button class="icon-btn" data-act="copyp" data-id="' + e.id + '" aria-label="Copiar senha">' + Icons.sym('copy') + '</button><button class="icon-btn" data-act="del" data-id="' + e.id + '" aria-label="Apagar senha">' + Icons.sym('trash') + '</button></div>').join('') : '<div class="pl-empty">Nenhuma senha guardada. Toque em Nova senha.</div>') + '</div>';
        }
        h += '<div class="pl-note">O cofre é só seu: fica no aparelho, sem nuvem e sem conta. Se esquecer o PIN, não há como recuperar as senhas — guarde uma cópia das que forem importantes.</div>';
        h += '</section>';
        body.innerHTML = h;
      }
      async function create() {
        const pin = await UI.sheet({ title: 'Criar cofre', message: 'Escolha um PIN de 4 a 12 dígitos. Sem ele as senhas não abrem.', input: true, type: 'password', placeholder: 'PIN', confirmLabel: 'Criar cofre' });
        if (pin == null) return;
        if (String(pin).length < 4) { UI.toast('Use pelo menos 4 dígitos', 1600); return; }
        if (st.busy) return; st.busy = true;
        try {
          const salt = crypto.getRandomValues(new Uint8Array(16));
          st.vraw = { salt: b64(salt) };
          const key = await deriveKey(pin, salt);
          await seal(key, []);
          st.key = key; st.entries = []; st.mode = 'open'; st.reveal = {};
          UI.toast('Cofre criado', 1600);
        } catch (e) { UI.toast('Não deu para criar o cofre', 1600); }
        st.busy = false; render();
      }
      async function unlock() {
        if (st.busy || !st.vraw) return;
        const pin = await UI.sheet({ title: 'Desbloquear cofre', message: 'Digite o PIN do Cofre Mamute.', input: true, type: 'password', placeholder: 'PIN', confirmLabel: 'Desbloquear' });
        if (pin == null) return;
        st.busy = true;
        try {
          const key = await deriveKey(pin, ub64(st.vraw.salt));
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(st.vraw.iv) }, key, ub64(st.vraw.ct));
          st.key = key; st.entries = JSON.parse(dec.decode(pt)) || []; st.mode = 'open'; st.reveal = {};
          UI.toast('Cofre aberto', 1400);
        } catch (e) { UI.toast('PIN incorreto', 1600); }
        st.busy = false; render();
      }
      async function add() {
        const r = await UI.sheet({ title: 'Nova senha', inputs: [{ name: 'name', label: 'Nome (ex.: Banco)' }, { name: 'user', label: 'Usuário ou e-mail' }, { name: 'pass', label: 'Senha', value: genPass(16) }], confirmLabel: 'Guardar' });
        if (!r || !r.name || !r.pass) return;
        st.entries.push({ id: U.uid(), name: String(r.name), user: String(r.user || ''), pass: String(r.pass), at: Date.now() });
        try { await seal(st.key, st.entries); UI.toast('Senha guardada no cofre', 1500); } catch (e) { UI.toast('Não deu para salvar', 1500); }
        render();
      }
      body.addEventListener('click', async (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        const a = t.dataset.act;
        if (a === 'create') { create(); return; }
        if (a === 'unlock') { unlock(); return; }
        if (a === 'lock') { st.mode = 'locked'; st.key = null; st.entries = []; st.reveal = {}; render(); return; }
        if (a === 'add') { add(); return; }
        if (a === 'gen') {
          const p = genPass(18);
          const v = await UI.sheet({ title: 'Senha forte gerada', message: 'Toque em Copiar para usar. Ela não fica guardada em lugar nenhum.', input: true, value: p, confirmLabel: 'Copiar' });
          if (v != null) K.copy(v, 'Senha copiada');
          return;
        }
        if (a === 'eye') { st.reveal[t.dataset.id] = !st.reveal[t.dataset.id]; render(); return; }
        if (a === 'copyu') { const e = st.entries.find((x) => x.id === t.dataset.id); if (e) K.copy(e.user || '', 'Usuário copiado'); return; }
        if (a === 'copyp') { const e = st.entries.find((x) => x.id === t.dataset.id); if (e) K.copy(e.pass, 'Senha copiada'); return; }
        if (a === 'del') { st.entries = st.entries.filter((x) => x.id !== t.dataset.id); try { await seal(st.key, st.entries); UI.toast('Senha apagada', 1400); } catch (e) {} render(); return; }
      });
      load(); render();
      return { onClose() { st.key = null; st.entries = []; return true; } };
    },
    menus(win) { return [{ title: 'Cofre', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Clima Mamute — previsão para a cidade escolhida; internet só ao atualizar
     ====================================================================== */
  registerApp({
    id: 'clima', name: 'Clima Mamute', icon: 'clima', w: 0.9, h: 0.9, minW: 300, minH: 330, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { data: null, city: Store.get('weatherCity') || null, loading: false, err: '' };
      const label = (c) => { c = Number(c) || 0; if (c === 0) return ['Céu limpo', 'sun']; if (c <= 2) return ['Poucas nuvens', 'sun']; if (c === 3) return ['Nublado', 'cloud']; if (c === 45 || c === 48) return ['Névoa', 'cloud']; if (c <= 57) return ['Garoa', 'cloud']; if (c <= 67) return ['Chuva', 'cloud']; if (c <= 77) return ['Neve', 'cloud']; if (c <= 82) return ['Pancadas', 'cloud']; if (c <= 86) return ['Neve', 'cloud']; if (c >= 95) return ['Trovoada', 'cloud']; return ['Tempo', 'cloud']; };
      function render() {
        let h = '<section class="app-root pl pl-clima" data-app="clima">';
        h += '<div class="pl-row"><button class="btn" data-act="city">' + Icons.sym('globe') + (st.city && st.city.name ? 'Trocar cidade' : 'Escolher cidade') + '</button><button class="btn primary" data-act="refresh"' + (st.loading ? ' disabled' : '') + '>' + Icons.sym('refresh') + (st.loading ? 'Buscando…' : 'Atualizar agora') + '</button></div>';
        if (st.err) h += '<div class="pl-note warn">' + U.esc(st.err) + '</div>';
        if (st.data) {
          const d = st.data; const wl = label(d.code);
          h += '<div class="cl-now"><span class="cl-ico">' + Icons.sym(wl[1]) + '</span><div><div class="cl-temp">' + Math.round(d.temp) + '°</div><div class="cl-desc">' + U.esc(wl[0]) + ' · ' + U.esc(d.city) + '</div><div class="cl-sub">Máx ' + Math.round(d.max) + '° · Mín ' + Math.round(d.min) + '° · atualizado ' + U.esc(d.when) + '</div></div></div>';
          h += '<div class="cl-days">' + (d.days || []).map((x) => { const l = label(x.code); return '<div class="cl-day"><b>' + U.esc(x.name) + '</b>' + Icons.sym(l[1]) + '<span>' + Math.round(x.max) + '° / ' + Math.round(x.min) + '°</span><small>' + U.esc(l[0]) + '</small></div>'; }).join('') + '</div>';
        } else if (!st.loading) {
          h += '<div class="pl-empty big">' + Icons.sym('sun') + '<b>Previsão do tempo</b><span>' + (st.city && st.city.name ? 'Toque em Atualizar agora para buscar o clima de ' + U.esc(st.city.name) + '.' : 'Escolha sua cidade. O Mamute só acessa a internet quando você toca em Atualizar ou Escolher cidade.') + '</span></div>';
        }
        h += '<div class="pl-note">Fonte: Open-Meteo. Nada é consultado em segundo plano; a cidade fica guardada só neste aparelho.</div></section>';
        body.innerHTML = h;
      }
      async function pickCity() {
        const cur = st.city || {};
        const v = await UI.sheet({ title: 'Cidade do clima', message: 'Digite o nome da cidade. O Mamute só acessa a internet agora, quando você manda buscar.', input: true, value: cur.name || '', placeholder: 'Ex.: São Paulo', confirmLabel: 'Buscar agora' });
        if (v == null) return;
        const qq = String(v).trim(); if (!qq) { UI.toast('Digite o nome de uma cidade', 1600); return; }
        st.loading = true; st.err = ''; render();
        try {
          const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&format=json&name=' + encodeURIComponent(qq));
          const j = await r.json(); const hit = (j.results || [])[0];
          if (!hit) { st.loading = false; st.err = 'Não encontrei “' + qq + '”. Tente outro nome.'; render(); return; }
          st.city = { name: hit.name + (hit.admin1 ? ', ' + hit.admin1 : ''), lat: hit.latitude, lon: hit.longitude };
          Store.set('weatherCity', st.city);
          st.loading = false; await refresh();
        } catch (e) { st.loading = false; st.err = 'Sem conexão com a internet agora.'; render(); }
      }
      async function refresh() {
        if (!st.city || !st.city.name) { pickCity(); return; }
        st.loading = true; st.err = ''; render();
        try {
          const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + st.city.lat + '&longitude=' + st.city.lon + '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=6');
          const j = await r.json(); const cur = j.current || {}, dl = j.daily || {};
          const names = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
          const days = (dl.time || []).map((t, i) => { const d = new Date(t + 'T12:00:00'); return { name: i === 0 ? 'Hoje' : names[d.getDay()], code: (dl.weather_code || [])[i], max: (dl.temperature_2m_max || [])[i], min: (dl.temperature_2m_min || [])[i] }; });
          st.data = { city: st.city.name, temp: Number(cur.temperature_2m), code: Number(cur.weather_code) || 0, max: Number((dl.temperature_2m_max || [])[0]), min: Number((dl.temperature_2m_min || [])[0]), when: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), days };
          Store.set('weather', { city: st.city.name, temp: Math.round(st.data.temp), code: st.data.code, min: Math.round(st.data.min), max: Math.round(st.data.max), at: Date.now() });
          st.loading = false; render();
        } catch (e) { st.loading = false; st.err = 'Não deu para atualizar o clima agora.'; render(); }
      }
      body.addEventListener('click', (ev) => { const t = ev.target.closest('[data-act]'); if (!t) return; if (t.dataset.act === 'city') pickCity(); else if (t.dataset.act === 'refresh') refresh(); });
      render();
      const w = Store.get('weather');
      if (w && w.city && st.city && w.city === st.city.name) st.data = { city: w.city, temp: w.temp, code: w.code, max: w.max, min: w.min, when: new Date(w.at || Date.now()).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), days: [] };
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Clima', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });
})();
