/* ==========================================================================
   Mamute OS 2.2 — apps/plus5.js
   Voz Mamute (ler em voz alta), Piano Mamute, Morse Mamute, Céu Mamute (fases
   da lua), Respiro Mamute, Água Mamute, Flashcards Mamute, Matemática Mamute,
   Bases Mamute, Relógio de Xadrez Mamute, Lanterna Mamute e Cifra Mamute.
   Tudo roda no aparelho, sem internet.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const LIB = (...p) => K.home('Library', ...p);
  const pad2 = (n) => String(n).padStart(2, '0');
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /* ======================================================================
     Voz Mamute — lê em voz alta (TextToSpeech no Android, voz do navegador na prévia)
     ====================================================================== */
  registerApp({
    id: 'voz', name: 'Voz Mamute', icon: 'voz', w: 0.82, h: 0.86, minW: 280, minH: 260, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Voz', 'texto.json');
      const st = Object.assign({ texto: '', rate: 1 }, K.readJSON(P, {}));
      const EX = ['Olá! Eu sou o Mamute OS e estou lendo este texto em voz alta.', 'A reunião começa às nove horas.', 'Feito no Brasil, rodando no seu aparelho.'];
      let exi = 0;
      const stat = (t) => { const el = body.querySelector('[data-el="vstat"]'); if (el) el.textContent = t; };
      const save = () => K.writeJSON(P, { texto: st.texto, rate: st.rate });
      function render() {
        body.innerHTML = '<section class="app-root pl pl-voz" data-app="voz">' +
          '<label class="pl-field grow">Texto para ler em voz alta<textarea class="field-input pl-area vo-ta" data-in="vtexto" rows="3" placeholder="Escreva ou cole aqui o que o Mamute deve falar…" spellcheck="true">' + esc(st.texto) + '</textarea></label>' +
          '<div class="pl-row vo-row"><label class="pl-field grow">Velocidade <b data-el="vrate">' + st.rate.toFixed(1).replace('.', ',') + '×</b><input type="range" min="0.5" max="2" step="0.1" value="' + st.rate + '" data-rng="vrate" aria-label="Velocidade da voz"></label></div>' +
          '<div class="pl-row"><button class="btn primary" data-act="falar">' + Icons.sym('volume') + 'Falar</button><button class="btn" data-act="parar">' + Icons.sym('stop') + 'Parar</button><button class="btn" data-act="exemplo">' + Icons.sym('sparkles') + 'Exemplo</button></div>' +
          '<div class="vo-stat" data-el="vstat">Pronto</div>' +
          '<div class="pl-note">No app Android a voz é a do sistema (TextToSpeech), que fala sem internet quando o aparelho tem a voz em português instalada. Na prévia do computador, usa a voz do navegador. O texto fica só no aparelho.</div></section>';
      }
      function falar() {
        const ta = body.querySelector('[data-in="vtexto"]'); const t = (ta.value || '').trim(); st.texto = ta.value; save();
        if (!t) { UI.toast('Escreva um texto primeiro', 1400); return; }
        const synth = window.speechSynthesis; const voices = synth && synth.getVoices ? synth.getVoices() : [];
        if (Native.isAndroid()) { Native.speak(t, st.rate); stat('Falando… (voz do Android)'); return; }
        if (synth && voices && voices.length) {
          try { synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = st.rate; u.onend = () => stat('Pronto'); synth.speak(u); stat('Falando…'); return; } catch (e) {}
        }
        Native.speak(t, st.rate); stat('Falando… (prévia — a voz real sai no app Android)');
      }
      function parar() {
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
        if (Native.stopSpeak) Native.stopSpeak();
        stat('Parado');
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in || ev.target.dataset.rng;
        if (k === 'vtexto') { st.texto = ev.target.value; save(); }
        if (k === 'vrate') { st.rate = Math.max(0.5, Math.min(2, Number(ev.target.value) || 1)); const l = body.querySelector('[data-el="vrate"]'); if (l) l.textContent = st.rate.toFixed(1).replace('.', ',') + '×'; save(); }
      });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'falar') falar();
        if (a.dataset.act === 'parar') parar();
        if (a.dataset.act === 'exemplo') { const ta = body.querySelector('[data-in="vtexto"]'); ta.value = EX[exi++ % EX.length]; st.texto = ta.value; save(); }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Voz Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Piano Mamute — teclado de 2 oitavas com gravação
     ====================================================================== */
  registerApp({
    id: 'piano', name: 'Piano Mamute', icon: 'piano', w: 0.96, h: 0.82, minW: 320, minH: 250, top: 0.2, singleton: true,
    mount(body, win) {
      const NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
      const SHORT = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const WHITE = [0, 2, 4, 5, 7, 9, 11];
      const keys = []; for (let m = 60; m <= 84; m++) keys.push(m);
      const whites = keys.filter((m) => WHITE.indexOf(m % 12) >= 0);
      const wW = 100 / whites.length, bW = wW * 0.62;
      let rec = null, recT0 = 0, playTimers = [];
      const label = (m) => NAMES[m % 12] + ' (' + SHORT[m % 12] + (Math.floor(m / 12) - 1) + ')';
      function tone(m, ms) {
        const c = K.audio(); if (!c) return;
        try {
          const t = c.currentTime, f = 440 * Math.pow(2, (m - 69) / 12);
          const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
          o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; o2.detune.value = 4;
          const g2 = c.createGain(); g2.gain.value = 0.18; o2.connect(g2); g2.connect(g); o.connect(g); g.connect(c.destination);
          const dur = (ms || 900) / 1000;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
          o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
        } catch (e) {}
      }
      function build() {
        let hi = 0, hb = 0, html = '';
        keys.forEach((m) => {
          const isW = WHITE.indexOf(m % 12) >= 0;
          if (isW) { html += '<button class="pn-w" data-midi="' + m + '" style="width:' + wW.toFixed(3) + '%" aria-label="' + label(m) + '">' + (m % 12 === 0 ? '<small>' + SHORT[m % 12] + (Math.floor(m / 12) - 1) + '</small>' : '') + '</button>'; hi++; }
          else { html += '<button class="pn-b" data-midi="' + m + '" style="left:calc(' + (hi * wW).toFixed(3) + '% - ' + (bW / 2).toFixed(3) + '%);width:' + bW.toFixed(3) + '%" aria-label="' + label(m) + '"></button>'; hb++; }
        });
        return html;
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-piano" data-app="piano">' +
          '<div class="pl-row pn-top"><b class="pn-last" data-el="pn-last">Toque nas teclas para tocar</b><span class="pn-sp"></span>' +
          '<button class="btn" data-act="rec">' + Icons.sym('mic') + (rec ? 'Parar gravação' : 'Gravar') + '</button>' +
          '<button class="btn" data-act="play"' + (rec && rec.length ? '' : ' disabled') + '>' + Icons.sym('play') + 'Tocar</button>' +
          '<button class="btn" data-act="clear"' + (rec && rec.length ? '' : ' disabled') + '>' + Icons.sym('trash') + 'Limpar</button>' +
          '<span class="pn-cnt" data-el="pn-cnt">' + (rec ? rec.length + ' nota' + (rec.length === 1 ? '' : 's') : 'sem gravação') + '</span></div>' +
          '<div class="pn-keys" role="group" aria-label="Teclado do piano">' + build() + '</div>' +
          '<div class="pl-note">Duas oitavas (Dó 4 a Dó 6). Toque em Gravar, toque as notas e depois em Tocar para ouvir de novo. O som sai do próprio aparelho.</div></section>';
      }
      function stopPlay() { playTimers.forEach(clearTimeout); playTimers = []; }
      function hit(m) {
        tone(m); const l = body.querySelector('[data-el="pn-last"]'); if (l) l.textContent = label(m);
        if (rec) { rec.push({ m: m, t: Date.now() - recT0 }); const c = body.querySelector('[data-el="pn-cnt"]'); if (c) c.textContent = rec.length + ' nota' + (rec.length === 1 ? '' : 's'); }
      }
      body.addEventListener('pointerdown', (ev) => { const k = ev.target.closest('[data-midi]'); if (!k) return; ev.preventDefault(); k.classList.add('on'); hit(Number(k.dataset.midi)); setTimeout(() => k.classList.remove('on'), 160); });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'rec') { if (rec) { rec = null; stopPlay(); } else { rec = []; recT0 = Date.now(); } render(); }
        if (a.dataset.act === 'play' && rec && rec.length) {
          stopPlay(); const list = rec.slice(); const t0 = Date.now();
          list.forEach((n) => playTimers.push(setTimeout(() => hitPlay(n.m), n.t)));
        }
        if (a.dataset.act === 'clear') { rec = null; stopPlay(); render(); }
      });
      function hitPlay(m) { tone(m); const l = body.querySelector('[data-el="pn-last"]'); if (l) l.textContent = label(m); }
      render();
      return { onClose() { stopPlay(); return true; } };
    },
    menus(win) { return [{ title: 'Piano Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Morse Mamute — texto ↔ código Morse com som
     ====================================================================== */
  registerApp({
    id: 'morse', name: 'Morse Mamute', icon: 'morse', w: 0.84, h: 0.86, minW: 290, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const MAP = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', '/': '-..-.', '-': '-....-', '@': '.--.-.', '+': '.-.-.' };
      const REV = {}; Object.keys(MAP).forEach((k) => { REV[MAP[k]] = k; });
      const st = { txt: 'SOS MAMUTE', mor: '' };
      let timers = [], playing = false;
      function encode(t) { return String(t || '').toUpperCase().split(/\s+/).filter(Boolean).map((w) => w.split('').map((ch) => MAP[ch] || '').filter(Boolean).join(' ')).filter(Boolean).join(' / '); }
      function decode(m) { return String(m || '').trim().split(/\s*\/\s*|\s{3,}/).map((w) => w.trim().split(/\s+/).map((c) => REV[c] || '?').join('')).join(' '); }
      function render() {
        if (!st.mor) st.mor = encode(st.txt);
        body.innerHTML = '<section class="app-root pl pl-morse" data-app="morse">' +
          '<div class="pl-sub">' + Icons.sym('chat') + 'Texto → Morse</div>' +
          '<label class="pl-field grow"><textarea class="field-input pl-area mo-ta" data-in="mtexto" rows="2" placeholder="Escreva uma palavra ou frase…" spellcheck="false">' + esc(st.txt) + '</textarea></label>' +
          '<div class="mo-out" data-el="mout">' + esc(st.mor || '—') + '</div>' +
          '<div class="pl-row"><button class="btn primary" data-act="play">' + Icons.sym('volume') + 'Tocar</button><button class="btn" data-act="stop">' + Icons.sym('stop') + 'Parar</button><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar Morse</button></div>' +
          '<div class="pl-sub">' + Icons.sym('translate') + 'Morse → Texto</div>' +
          '<label class="pl-field grow"><input class="field-input pl-mono" data-in="mmorse" value="' + esc(decode(st.mor) === st.txt.toUpperCase() ? '' : '') + '" placeholder="... --- ... / -- .- -- ..- - ." autocomplete="off" spellcheck="false"></label>' +
          '<div class="mo-out" data-el="mout2">—</div>' +
          '<div class="pl-note">Código Morse internacional: ponto = toque curto, traço = toque longo, espaço entre letras e barra ( / ) entre palavras. O som usa o alto-falante do aparelho.</div></section>';
      }
      function stop() { timers.forEach(clearTimeout); timers = []; playing = false; }
      function play() {
        stop(); const seq = st.mor; if (!seq) return;
        let t = 0; playing = true;
        for (let i = 0; i < seq.length; i++) {
          const ch = seq[i];
          if (ch === '.' || ch === '-') {
            const d = ch === '.' ? 70 : 210;
            timers.push(setTimeout(() => K.beep(700, d, 0.18, 'sine'), t)); t += d + 70;
          } else if (ch === ' ') { t += 140; } else if (ch === '/') { t += 260; }
        }
        timers.push(setTimeout(() => { playing = false; }, t + 50));
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'mtexto') { st.txt = ev.target.value; st.mor = encode(st.txt); const o = body.querySelector('[data-el="mout"]'); if (o) o.textContent = st.mor || '—'; }
        if (k === 'mmorse') { const o = body.querySelector('[data-el="mout2"]'); if (o) o.textContent = decode(ev.target.value) || '—'; }
      });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'play') play();
        if (a.dataset.act === 'stop') stop();
        if (a.dataset.act === 'copy') K.copy(st.mor, 'Morse copiado');
      });
      render();
      return { onClose() { stop(); return true; } };
    },
    menus(win) { return [{ title: 'Morse Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Céu Mamute — fases da lua calculadas de verdade (sem internet)
     ====================================================================== */
  registerApp({
    id: 'ceu', name: 'Céu Mamute', icon: 'ceu', w: 0.88, h: 0.9, minW: 300, minH: 280, top: 0.2, singleton: true,
    mount(body, win) {
      const SYN = 29.530588853, REF = Date.UTC(2000, 0, 6, 18, 14);
      const dayMs = 86400000;
      let offset = 0;
      const ageOf = (ms) => { let a = ((ms - REF) / dayMs) % SYN; if (a < 0) a += SYN; return a; };
      const illum = (a) => (1 - Math.cos(2 * Math.PI * a / SYN)) / 2;
      function phaseName(a) {
        const p = a / SYN;
        if (p < 0.0338 || p >= 0.9662) return 'Lua Nova';
        if (p < 0.2166) return 'Lua Crescente';
        if (p < 0.2834) return 'Quarto Crescente';
        if (p < 0.4662) return 'Gibosa Crescente';
        if (p < 0.5338) return 'Lua Cheia';
        if (p < 0.7166) return 'Gibosa Minguante';
        if (p < 0.7834) return 'Quarto Minguante';
        return 'Lua Minguante';
      }
      function moonSvg(a) {
        const p = a / SYN, r = 40, k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r;
        let d;
        if (p < 0.5) d = 'M0,' + (-r) + ' A' + r + ',' + r + ' 0 0 1 0,' + r + ' A' + rx.toFixed(2) + ',' + r + ' 0 0 ' + (k > 0 ? 0 : 1) + ' 0,' + (-r) + ' Z';
        else d = 'M0,' + (-r) + ' A' + r + ',' + r + ' 0 0 0 0,' + r + ' A' + rx.toFixed(2) + ',' + r + ' 0 0 ' + (k > 0 ? 1 : 0) + ' 0,' + (-r) + ' Z';
        return '<svg viewBox="-50 -50 100 100" class="ce-moon" role="img" aria-label="' + phaseName(a) + '"><defs><radialGradient id="cel" cx=".38" cy=".34" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#DCE6FA"/><stop offset="1" stop-color="#A9B9DA"/></radialGradient></defs><circle r="41" fill="#141B2A" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/><path d="' + d + '" fill="url(#cel)"/><circle r="40" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1"/></svg>';
      }
      function nextPhases(p) {
        const targets = [['Quarto Crescente', 0.25], ['Lua Cheia', 0.5], ['Quarto Minguante', 0.75], ['Lua Nova', 1.0]];
        return targets.map(([n, t]) => { const days = ((t - p + 1) % 1) * SYN; return { name: n, days: days, date: new Date(Date.now() + days * dayMs) }; });
      }
      const fmtD = (d) => pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
      function render() {
        const now = Date.now() + offset * dayMs;
        const a = ageOf(now), p = a / SYN, il = Math.round(illum(a) * 100);
        const d = new Date(now);
        body.innerHTML = '<section class="app-root pl pl-ceu" data-app="ceu">' +
          '<div class="ce-top"><div class="ce-art">' + moonSvg(a) + '</div><div class="ce-info">' +
          '<div class="ce-date">' + (offset === 0 ? 'Hoje · ' : '') + fmtD(d) + '</div>' +
          '<b class="ce-fase" data-el="ceufase">' + phaseName(a) + '</b>' +
          '<div class="ce-stats"><div class="ce-card"><small>Iluminação</small><b data-el="ceuillum">' + il + '%</b></div><div class="ce-card"><small>Idade da lua</small><b data-el="ceuage">' + a.toFixed(1).replace('.', ',') + ' dias</b></div></div>' +
          '<div class="pl-chips"><button class="chip" data-off="-1">−1 dia</button><button class="chip' + (offset === 0 ? ' on' : '') + '" data-off="0">Hoje</button><button class="chip" data-off="1">+1 dia</button></div>' +
          '</div></div>' +
          '<div class="pl-sub">' + Icons.sym('moon') + 'Próximas fases</div>' +
          '<div class="ce-next">' + nextPhases(p).map((x) => '<div class="ce-n"><small>' + x.name + '</small><b>' + fmtD(x.date) + '</b><span>em ' + (x.days < 1 ? 'menos de 1 dia' : Math.round(x.days) + ' dias') + '</span></div>').join('') + '</div>' +
          '<div class="pl-note">Calculado no aparelho a partir do ciclo sinódico da Lua (29,53 dias) e da Lua Nova de 6 de janeiro de 2000. A iluminação é aproximada (a órbita real varia alguns pontos percentuais).</div></section>';
      }
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-off]'); if (c) { offset = offset + Number(c.dataset.off) === 0 ? 0 : (c.dataset.off === '0' ? 0 : offset + Number(c.dataset.off)); render(); }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Céu Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Respiro Mamute — exercício de respiração guiada
     ====================================================================== */
  registerApp({
    id: 'respiro', name: 'Respiro Mamute', icon: 'respiro', w: 0.8, h: 0.9, minW: 270, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const MODES = [['caixa', 'Caixa 4·4·4·4', [4, 4, 4, 4]], ['relaxar', 'Relaxar 4·7·8', [4, 7, 8, 0]], ['calma', 'Calma 4·0·6', [4, 0, 6, 0]]];
      const NAMES = ['Inspire', 'Segure', 'Expire', 'Descanse'];
      const st = { mode: 'caixa', run: false, ph: 0, left: 4, cycles: 0, sound: true };
      let timer = 0, last = 0;
      const mode = () => MODES.find((m) => m[0] === st.mode) || MODES[0];
      const durs = () => mode()[2].filter((x) => x > 0);
      function phases() { return mode()[2].map((s, i) => ({ name: NAMES[i], s: s })).filter((x) => x.s > 0); }
      function scaleFor() {
        const ph = phases()[st.ph]; const s = ph ? ph.s : 4; const k = Math.max(0, Math.min(1, 1 - (st.left / s)));
        if (ph.name === 'Inspire') return 0.55 + 0.45 * k;
        if (ph.name === 'Expire') return 1 - 0.45 * k;
        return ph.name === 'Segure' ? 1 : 0.55;
      }
      function draw() {
        const ph = phases()[st.ph] || { name: 'Pronto', s: 0 };
        const c = body.querySelector('[data-el="rp-circle"]'); if (c) c.style.transform = 'scale(' + scaleFor().toFixed(3) + ')';
        const f = body.querySelector('[data-el="rp-fase"]'); if (f) f.textContent = st.run ? ph.name : 'Pronto';
        const n = body.querySelector('[data-el="rp-count"]'); if (n) n.textContent = st.run ? Math.max(1, Math.ceil(st.left)) : '';
        const cy = body.querySelector('[data-el="rp-ciclos"]'); if (cy) cy.textContent = st.cycles;
        const g = body.querySelector('[data-act="rp-go"]'); if (g) g.innerHTML = Icons.sym(st.run ? 'pause' : 'play') + (st.run ? 'Pausar' : 'Começar');
      }
      function tick() {
        if (!st.run) return;
        const now = Date.now(); const dt = Math.min(0.5, (now - last) / 1000); last = now;
        st.left -= dt;
        if (st.left <= 0) {
          const list = phases(); st.ph++;
          if (st.ph >= list.length) { st.ph = 0; st.cycles++; if (st.sound) K.beep(523, 160, 0.1); }
          else if (st.sound) K.beep(st.ph === 1 ? 587 : 440, 140, 0.1);
          st.left = (phases()[st.ph] || { s: 4 }).s;
        }
        draw();
      }
      function toggle() {
        st.run = !st.run;
        if (st.run) { last = Date.now(); st.left = (phases()[st.ph] || { s: 4 }).s; clearInterval(timer); timer = setInterval(tick, 100); }
        else clearInterval(timer);
        draw();
      }
      function reset() { st.run = false; clearInterval(timer); st.ph = 0; st.cycles = 0; st.left = phases()[0].s; draw(); }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-respiro" data-app="respiro">' +
          '<div class="pl-chips rp-modes">' + MODES.map((m) => '<button class="chip' + (m[0] === st.mode ? ' on' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
          '<div class="rp-stage"><div class="rp-ring"><div class="rp-circle" data-el="rp-circle"><b data-el="rp-fase">Pronto</b><span data-el="rp-count"></span></div></div></div>' +
          '<div class="rp-foot"><span class="rp-cyc">Ciclos: <b data-el="rp-ciclos">0</b></span><button class="btn primary" data-act="rp-go">' + Icons.sym('play') + 'Começar</button><button class="btn" data-act="rp-reset">' + Icons.sym('restore') + 'Zerar</button><button class="chip' + (st.sound ? ' on' : '') + '" data-act="rp-sound">' + Icons.sym('volume') + 'Som</button></div>' +
          '<div class="pl-note">Siga o círculo: ele cresce ao inspirar, fica parado ao segurar e diminui ao expirar. Caixa (4-4-4-4) para foco, Relaxar (4-7-8) para dormir e Calma (4-6) para acalmar. Respire pelo nariz e solte pela boca.</div></section>';
        draw();
      }
      body.addEventListener('click', (ev) => {
        const m = ev.target.closest('[data-mode]'); if (m) { st.mode = m.dataset.mode; reset(); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'rp-go') toggle();
        if (a.dataset.act === 'rp-reset') reset();
        if (a.dataset.act === 'rp-sound') { st.sound = !st.sound; a.classList.toggle('on', st.sound); }
      });
      render();
      return { onClose() { clearInterval(timer); return true; } };
    },
    menus(win) { return [{ title: 'Respiro Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Água Mamute — controle de copos de água por dia
     ====================================================================== */
  registerApp({
    id: 'agua', name: 'Água Mamute', icon: 'agua', w: 0.78, h: 0.86, minW: 280, minH: 270, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Agua', 'agua.json');
      const ML = 250;
      let st = Object.assign({ meta: 8, dias: {} }, K.readJSON(P, {}));
      if (!st.dias || typeof st.dias !== 'object') st.dias = {};
      const key = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
      const today = key();
      const save = () => K.writeJSON(P, st);
      const got = () => Number(st.dias[today]) || 0;
      function render() {
        const n = got(), meta = Math.max(1, Number(st.meta) || 8), pct = Math.min(100, Math.round(n / meta * 100));
        const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000); days.push({ k: key(d), lbl: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][d.getDay()], n: Number(st.dias[key(d)]) || 0, today: i === 0 }); }
        body.innerHTML = '<section class="app-root pl pl-agua" data-app="agua">' +
          '<div class="ag-hero"><div class="ag-drop">' + Icons.sym('wave') + '</div><div class="ag-info"><b data-el="agcount">' + n + ' de ' + meta + ' copos</b><small data-el="agml">' + (n * ML) + ' ml de ' + (meta * ML) + ' ml · ' + pct + '%</small><div class="ag-bar"><i style="width:' + pct + '%"></i></div></div></div>' +
          '<div class="ag-glasses">' + Array.from({ length: meta }, (_, i) => '<span class="ag-g' + (i < n ? ' on' : '') + '">' + Icons.sym('wave') + '</span>').join('') + '</div>' +
          '<div class="pl-row"><button class="btn primary" data-act="ag-plus">' + Icons.sym('plus') + 'Beber 1 copo</button><button class="btn" data-act="ag-minus">' + Icons.sym('minus') + 'Tirar 1</button><button class="btn" data-act="ag-zero">' + Icons.sym('restore') + 'Zerar hoje</button></div>' +
          '<div class="pl-row"><label class="pl-field">Meta de copos por dia<input class="field-input" type="number" min="1" max="20" step="1" value="' + meta + '" data-in="agmeta" inputmode="numeric"></label><span class="ag-hint">1 copo = ' + ML + ' ml</span></div>' +
          '<div class="pl-sub">' + Icons.sym('calendar') + 'Últimos 7 dias</div>' +
          '<div class="ag-hist">' + days.map((d) => '<div class="ag-day' + (d.today ? ' today' : '') + '" title="' + d.k + '"><i style="height:' + Math.min(100, Math.round(d.n / meta * 100)) + '%"></i><b>' + d.n + '</b><small>' + d.lbl + '</small></div>').join('') + '</div>' +
          '<div class="pl-note">Os registros ficam em Mamute OS/Library/Agua/agua.json. Beba água ao longo do dia — o app não manda notificações nem usa a internet.</div></section>';
      }
      function add(d) { const n = Math.max(0, Math.min(40, got() + d)); if (n) st.dias[today] = n; else delete st.dias[today]; save(); render(); if (d > 0) K.beep(660, 70, 0.08); }
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'ag-plus') add(1);
        if (a.dataset.act === 'ag-minus') add(-1);
        if (a.dataset.act === 'ag-zero') { delete st.dias[today]; save(); render(); }
      });
      body.addEventListener('change', (ev) => {
        if (ev.target.dataset.in === 'agmeta') { st.meta = Math.max(1, Math.min(20, parseInt(ev.target.value, 10) || 8)); save(); render(); }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Água Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Flashcards Mamute — cartões de estudo (frente/verso)
     ====================================================================== */
  registerApp({
    id: 'flash', name: 'Flashcards Mamute', icon: 'flash', w: 0.82, h: 0.9, minW: 290, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const P = LIB('Flashcards', 'cartoes.json');
      let cards = K.readJSON(P, []); if (!Array.isArray(cards)) cards = [];
      let study = null;
      const save = () => K.writeJSON(P, cards);
      const EX = [['Qual é o maior planeta do Sistema Solar?', 'Júpiter'], ['Quanto é 7 × 8?', '56'], ['Qual a capital do Brasil?', 'Brasília'], ['Em que ano o Brasil proclamou a República?', '1889']];
      function render() {
        if (study) {
          const c = study.q[study.i];
          if (!c) {
            const total = study.ok + study.no;
            body.innerHTML = '<section class="app-root pl pl-flash" data-app="flash"><div class="pl-empty big">' + Icons.sym('sparkles') + '<b>Sessão concluída!</b><small>' + study.ok + ' de ' + total + ' certos (' + (total ? Math.round(study.ok / total * 100) : 0) + '%).</small></div><div class="pl-row pl-center"><button class="btn primary" data-act="fc-again">' + Icons.sym('restore') + 'Estudar de novo</button><button class="btn" data-act="fc-exit">' + Icons.sym('xmark') + 'Voltar aos cartões</button></div></section>';
            return;
          }
          body.innerHTML = '<section class="app-root pl pl-flash" data-app="flash">' +
            '<div class="fc-bar"><span>' + (study.i + 1) + ' de ' + study.q.length + '</span><span class="fc-ok">' + Icons.sym('check') + ' ' + study.ok + '</span><span class="fc-no">' + Icons.sym('xmark') + ' ' + study.no + '</span></div>' +
            '<div class="fc-card2' + (study.back ? ' back' : '') + '" data-el="fc-card"><small>' + (study.back ? 'Verso' : 'Frente') + '</small><b>' + esc(study.back ? c.v : c.f) + '</b></div>' +
            (study.back ? '<div class="pl-row pl-center"><button class="btn primary" data-act="fc-ok">' + Icons.sym('check') + 'Acertei</button><button class="btn" data-act="fc-no">' + Icons.sym('xmark') + 'Errei</button></div>' : '<div class="pl-row pl-center"><button class="btn primary" data-act="fc-show">' + Icons.sym('refresh') + 'Mostrar verso</button></div>') +
            '<div class="pl-row pl-center"><button class="btn" data-act="fc-exit">' + Icons.sym('xmark') + 'Sair da sessão</button></div></section>';
          return;
        }
        body.innerHTML = '<section class="app-root pl pl-flash" data-app="flash">' +
          '<div class="pl-row"><label class="pl-field grow">Frente (pergunta)<input class="field-input" data-in="fcf" placeholder="Ex.: Quanto é 6 × 7?" autocomplete="off"></label><label class="pl-field grow">Verso (resposta)<input class="field-input" data-in="fcv" placeholder="Ex.: 42" autocomplete="off"></label><button class="btn primary" data-act="fc-add">' + Icons.sym('plus') + 'Adicionar</button></div>' +
          '<div class="pl-row"><button class="btn" data-act="fc-study"' + (cards.length ? '' : ' disabled') + '>' + Icons.sym('play') + 'Estudar (' + cards.length + ')</button><button class="btn" data-act="fc-ex">' + Icons.sym('sparkles') + 'Cartões de exemplo</button></div>' +
          (cards.length ? '<div class="pl-list">' + cards.map((c, i) => '<div class="pl-item"><span class="pl-item-ico">' + (i + 1) + '</span><span class="pl-item-tx"><b>' + esc(c.f) + '</b><small>' + esc(c.v) + '</small></span><button class="icon-btn" data-del="' + i + '" aria-label="Apagar cartão">' + Icons.sym('trash') + '</button></div>').join('') + '</div>' : '<div class="pl-empty big">' + Icons.sym('note') + '<b>Nenhum cartão ainda</b><small>Crie um cartão acima ou toque em "Cartões de exemplo".</small></div>') +
          '<div class="pl-note">Frente e verso ficam em Mamute OS/Library/Flashcards/cartoes.json. Na sessão, os cartões errados voltam para o fim da fila até você acertar.</div></section>';
      }
      function start() { if (!cards.length) return; study = { q: cards.slice(), i: 0, ok: 0, no: 0, back: false }; render(); }
      body.addEventListener('click', (ev) => {
        const d = ev.target.closest('[data-del]'); if (d) { cards.splice(Number(d.dataset.del), 1); save(); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const act = a.dataset.act;
        if (act === 'fc-add') {
          const f = body.querySelector('[data-in="fcf"]'), v = body.querySelector('[data-in="fcv"]');
          if (!f.value.trim() || !v.value.trim()) { UI.toast('Preencha a frente e o verso', 1400); return; }
          cards.unshift({ id: U.uid(), f: f.value.trim(), v: v.value.trim() }); save(); render();
          const nf = body.querySelector('[data-in="fcf"]'); if (nf) nf.focus();
        }
        if (act === 'fc-ex') { EX.forEach((e) => { if (!cards.some((c) => c.f === e[0])) cards.push({ id: U.uid(), f: e[0], v: e[1] }); }); save(); render(); }
        if (act === 'fc-study') start();
        if (act === 'fc-show') { study.back = true; render(); }
        if (act === 'fc-ok') { study.ok++; study.i++; study.back = false; K.beep(740, 60, 0.06); render(); }
        if (act === 'fc-no') { study.no++; const c = study.q.splice(study.i, 1)[0]; if (c) study.q.push(c); study.back = false; K.beep(300, 80, 0.06); render(); }
        if (act === 'fc-again') { study = null; start(); }
        if (act === 'fc-exit') { study = null; render(); }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Flashcards Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Matemática Mamute — tabuada e treino com placar
     ====================================================================== */
  registerApp({
    id: 'matematica', name: 'Matemática Mamute', icon: 'matematica', w: 0.8, h: 0.9, minW: 280, minH: 290, top: 0.22, singleton: true,
    mount(body, win) {
      const st = { tab: 'treino', table: 2, level: 'facil', q: null, score: 0, total: 0, fb: '', fbOk: null };
      const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
      function newQ() {
        let a, b, op, ans;
        if (st.level === 'facil') { if (Math.random() < 0.5) { a = rnd(2, 18); b = rnd(2, 20 - a); op = '+'; ans = a + b; } else { a = rnd(5, 20); b = rnd(1, a); op = '−'; ans = a - b; } }
        else if (st.level === 'medio') { a = rnd(2, 10); b = rnd(2, 10); op = '×'; ans = a * b; }
        else { if (Math.random() < 0.5) { a = rnd(3, 12); b = rnd(3, 12); op = '×'; ans = a * b; } else { b = rnd(2, 12); ans = rnd(2, 12); a = b * ans; op = '÷'; } }
        st.q = { a: a, b: b, op: op, ans: ans }; st.fb = ''; st.fbOk = null;
      }
      function render() {
        let html = '<section class="app-root pl pl-mat" data-app="matematica"><div class="pl-tabs">' +
          '<button class="pl-tab' + (st.tab === 'treino' ? ' on' : '') + '" data-tab="treino">' + Icons.sym('sparkles') + '<span>Treino</span></button>' +
          '<button class="pl-tab' + (st.tab === 'tabuada' ? ' on' : '') + '" data-tab="tabuada">' + Icons.sym('grid') + '<span>Tabuada</span></button></div>';
        if (st.tab === 'tabuada') {
          html += '<div class="pl-chips">' + Array.from({ length: 10 }, (_, i) => '<button class="chip' + (st.table === i + 1 ? ' on' : '') + '" data-tb="' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>' +
            '<div class="mt-table">' + Array.from({ length: 10 }, (_, i) => '<div class="mt-row"><span>' + st.table + ' × ' + (i + 1) + '</span><b>' + (st.table * (i + 1)) + '</b></div>').join('') + '</div>' +
            '<div class="pl-note">Escolha um número para ver a tabuada dele até 10. A tabuada não usa internet nem guarda nada.</div>';
        } else {
          if (!st.q) newQ();
          const q = st.q;
          html += '<div class="pl-chips">' + [['facil', 'Fácil (+ e −)'], ['medio', 'Médio (×)'], ['dificil', 'Difícil (× e ÷)']].map((l) => '<button class="chip' + (st.level === l[0] ? ' on' : '') + '" data-lv="' + l[0] + '">' + l[1] + '</button>').join('') + '</div>' +
            '<div class="mt-stage"><div class="mt-q" data-el="mt-q">' + q.a + ' ' + q.op + ' ' + q.b + ' = ?</div>' +
            '<div class="pl-row pl-center"><input class="field-input mt-inp" data-in="mtresp" type="number" inputmode="numeric" placeholder="Resposta" aria-label="Sua resposta" autocomplete="off"><button class="btn primary" data-act="mt-ok">' + Icons.sym('check') + 'Responder</button></div>' +
            '<div class="mt-fb' + (st.fbOk === true ? ' ok' : st.fbOk === false ? ' no' : '') + '" data-el="mt-fb">' + esc(st.fb || 'Digite o resultado e toque em Responder') + '</div>' +
            '<div class="mt-sc">Acertos: <b data-el="mt-sc">' + st.score + '</b> de ' + st.total + '</div></div>' +
            '<div class="pl-row pl-center"><button class="btn" data-act="mt-skip">' + Icons.sym('next') + 'Pular</button></div>' +
            '<div class="pl-note">As contas são sorteadas na hora, no aparelho. Errou? A resposta certa aparece e você pode tentar de novo.</div>';
        }
        body.innerHTML = html + '</section>';
      }
      function answer() {
        const inp = body.querySelector('[data-in="mtresp"]'); const v = inp ? inp.value.trim() : '';
        if (v === '') { UI.toast('Digite a resposta', 1200); return; }
        const ok = Number(v) === st.q.ans; st.total++;
        if (ok) { st.score++; const msg = 'Certo! Muito bem.'; newQ(); st.fb = msg; st.fbOk = true; K.beep(760, 70, 0.07); }
        else { st.fb = 'Quase! A resposta é ' + st.q.ans + '.'; st.fbOk = false; K.beep(280, 90, 0.07); }
        render();
        const inp2 = body.querySelector('[data-in="mtresp"]'); if (inp2) inp2.focus();
      }
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; render(); return; }
        const tb = ev.target.closest('[data-tb]'); if (tb) { st.table = Number(tb.dataset.tb); render(); return; }
        const lv = ev.target.closest('[data-lv]'); if (lv) { st.level = lv.dataset.lv; st.q = null; st.fb = ''; st.fbOk = null; newQ(); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'mt-ok') answer();
        if (a.dataset.act === 'mt-skip') { newQ(); st.fb = ''; st.fbOk = null; render(); }
      });
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.in === 'mtresp') { ev.preventDefault(); answer(); } });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Matemática Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Bases Mamute — conversor decimal, binário, hexadecimal e octal
     ====================================================================== */
  registerApp({
    id: 'bases', name: 'Bases Mamute', icon: 'bases', w: 0.78, h: 0.84, minW: 280, minH: 260, top: 0.22, singleton: true,
    mount(body, win) {
      const BASES = [['dec', 'Decimal', 10, 'Ex.: 255'], ['bin', 'Binário', 2, 'Ex.: 11111111'], ['hex', 'Hexadecimal', 16, 'Ex.: FF'], ['oct', 'Octal', 8, 'Ex.: 377']];
      const st = { base: 'dec', val: '255' };
      function parse() {
        const b = BASES.find((x) => x[0] === st.base) || BASES[0];
        const s = String(st.val || '').trim().replace(/^0x/i, '');
        if (!s) return { ok: false };
        if (b[2] === 10 && !/^-?\d+$/.test(s)) return { ok: false };
        if (b[2] === 2 && !/^[01]+$/.test(s)) return { ok: false };
        if (b[2] === 8 && !/^[0-7]+$/.test(s)) return { ok: false };
        if (b[2] === 16 && !/^[0-9a-fA-F]+$/.test(s)) return { ok: false };
        const n = parseInt(s, b[2]);
        if (!Number.isSafeInteger(n)) return { ok: false };
        return { ok: true, n: n };
      }
      function render() {
        const r = parse();
        const n = r.ok ? r.n : 0;
        const out = [['dec', 'Decimal', r.ok ? String(n) : '—'], ['bin', 'Binário', r.ok ? (n >>> 0).toString(2) : '—'], ['hex', 'Hexadecimal', r.ok ? (n >>> 0).toString(16).toUpperCase() : '—'], ['oct', 'Octal', r.ok ? (n >>> 0).toString(8) : '—']];
        const cur = BASES.find((x) => x[0] === st.base);
        body.innerHTML = '<section class="app-root pl pl-bases" data-app="bases">' +
          '<div class="pl-chips">' + BASES.map((b) => '<button class="chip' + (b[0] === st.base ? ' on' : '') + '" data-base="' + b[0] + '">' + b[1] + '</button>').join('') + '</div>' +
          '<label class="pl-field grow">Número em ' + cur[1] + '<input class="field-input pl-mono bs-in" data-in="bsval" value="' + esc(st.val) + '" placeholder="' + cur[3] + '" autocomplete="off" spellcheck="false" inputmode="' + (st.base === 'hex' ? 'text' : 'numeric') + '"></label>' +
          (r.ok ? '' : '<div class="pl-note warn">Valor inválido para ' + cur[1] + '. ' + (st.base === 'hex' ? 'Use 0-9 e A-F.' : st.base === 'bin' ? 'Use só 0 e 1.' : st.base === 'oct' ? 'Use 0 a 7.' : 'Use números inteiros.') + '</div>') +
          '<div class="bs-grid">' + out.map((o) => '<div class="bs-card' + (o[0] === st.base ? ' cur' : '') + '"><small>' + o[1] + '</small><b class="pl-mono" data-el="bs-' + o[0] + '">' + esc(o[2]) + '</b><button class="icon-btn" data-copy="' + o[0] + '" aria-label="Copiar ' + o[1] + '">' + Icons.sym('copy') + '</button></div>').join('') + '</div>' +
          '<div class="pl-note">Conversão instantânea entre as quatro bases, feita no aparelho. Copie qualquer resultado com o botão de copiar.</div></section>';
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'bsval') return;
        st.val = ev.target.value;
        const r = parse(); const n = r.ok ? r.n : 0;
        const set = (k, v) => { const el = body.querySelector('[data-el="bs-' + k + '"]'); if (el) el.textContent = r.ok ? v : '—'; };
        set('dec', String(n)); set('bin', (n >>> 0).toString(2)); set('hex', (n >>> 0).toString(16).toUpperCase()); set('oct', (n >>> 0).toString(8));
        const w = body.querySelector('.pl-note.warn'); if (w && r.ok) w.remove();
      });
      body.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-base]'); if (b) {
          const r = parse(); const old = st.base; st.base = b.dataset.base;
          if (r.ok) { const n = r.n; st.val = st.base === 'dec' ? String(n) : st.base === 'bin' ? n.toString(2) : st.base === 'hex' ? n.toString(16).toUpperCase() : n.toString(8); }
          else if (old === st.base) st.val = '';
          render(); return;
        }
        const c = ev.target.closest('[data-copy]'); if (c) { const el = body.querySelector('[data-el="bs-' + c.dataset.copy + '"]'); if (el) K.copy(el.textContent, 'Copiado: ' + el.textContent); }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Bases Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Relógio de Xadrez Mamute — dois relógios com tempos clássicos
     ====================================================================== */
  registerApp({
    id: 'xclock', name: 'Relógio de Xadrez Mamute', icon: 'xclock', w: 0.8, h: 0.86, minW: 280, minH: 270, top: 0.22, singleton: true,
    mount(body, win) {
      const PRESETS = [1, 3, 5, 10, 15];
      const st = { base: 300, left: [300, 300], turn: 0, run: false, over: null };
      let timer = 0, last = 0;
      const fmt = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return s < 10 ? '0' + m + ':' + r.toFixed(1).padStart(4, '0') : pad2(m) + ':' + pad2(Math.ceil(r)); };
      function render() {
        body.innerHTML = '<section class="app-root pl pl-xclock" data-app="xclock">' +
          '<div class="pl-chips">' + PRESETS.map((p) => '<button class="chip' + (st.base === p * 60 ? ' on' : '') + '" data-preset="' + p + '">' + p + ' min</button>').join('') + '</div>' +
          '<div class="xc-clocks">' +
          '<button class="xc-clock' + (st.turn === 0 && st.run ? ' act' : '') + (st.left[0] < 20 ? ' low' : '') + '" data-p="0"><small>Jogador 1 (brancas)</small><b data-el="xc0">' + fmt(st.left[0]) + '</b></button>' +
          '<button class="xc-clock' + (st.turn === 1 && st.run ? ' act' : '') + (st.left[1] < 20 ? ' low' : '') + '" data-p="1"><small>Jogador 2 (pretas)</small><b data-el="xc1">' + fmt(st.left[1]) + '</b></button></div>' +
          '<div class="xc-msg" data-el="xcmsg">' + (st.over != null ? (st.over === 0 ? 'O tempo do Jogador 1 acabou — Jogador 2 venceu!' : 'O tempo do Jogador 2 acabou — Jogador 1 venceu!') : st.run ? 'Vez do Jogador ' + (st.turn + 1) + ' — toque no relógio do adversário depois de jogar' : 'Escolha o tempo e toque em Iniciar') + '</div>' +
          '<div class="pl-row pl-center"><button class="btn primary" data-act="xc-go">' + Icons.sym(st.run ? 'pause' : 'play') + (st.run ? 'Pausar' : 'Iniciar') + '</button><button class="btn" data-act="xc-reset">' + Icons.sym('restore') + 'Reiniciar</button></div>' +
          '<div class="pl-note">Relógio de xadrez para dois jogadores: cada um toca no próprio relógio ao terminar a jogada, e o tempo do outro começa a correr. Quando um zera, o outro ganha.</div></section>';
      }
      function tick() {
        if (!st.run || st.over != null) return;
        const now = Date.now(), dt = (now - last) / 1000; last = now;
        st.left[st.turn] -= dt;
        if (st.left[st.turn] <= 0) { st.left[st.turn] = 0; st.over = st.turn; st.run = false; clearInterval(timer); K.beep(300, 400, 0.16); UI.toast('Tempo esgotado!', 1500); }
        const a = body.querySelector('[data-el="xc0"]'), b = body.querySelector('[data-el="xc1"]'); if (a) a.textContent = fmt(st.left[0]); if (b) b.textContent = fmt(st.left[1]);
        const cl = body.querySelectorAll('.xc-clock'); if (cl.length === 2) { cl[0].classList.toggle('act', st.turn === 0 && st.run); cl[1].classList.toggle('act', st.turn === 1 && st.run); }
      }
      body.addEventListener('click', (ev) => {
        const p = ev.target.closest('[data-p]'); if (p) { if (st.over != null) return; st.turn = Number(p.dataset.p); last = Date.now(); render(); return; }
        const pr = ev.target.closest('[data-preset]'); if (pr) { st.base = Number(pr.dataset.preset) * 60; st.left = [st.base, st.base]; st.run = false; st.over = null; clearInterval(timer); render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'xc-go') {
          if (st.over != null) return;
          st.run = !st.run;
          if (st.run) { last = Date.now(); clearInterval(timer); timer = setInterval(tick, 100); }
          else clearInterval(timer);
          render();
        }
        if (a.dataset.act === 'xc-reset') { st.run = false; clearInterval(timer); st.left = [st.base, st.base]; st.over = null; st.turn = 0; render(); }
      });
      render();
      return { onClose() { clearInterval(timer); return true; } };
    },
    menus(win) { return [{ title: 'Relógio de Xadrez', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Lanterna Mamute — lanterna do aparelho + SOS (no Android acende de verdade)
     ====================================================================== */
  registerApp({
    id: 'lanterna', name: 'Lanterna Mamute', icon: 'lanterna', w: 0.72, h: 0.84, minW: 260, minH: 260, top: 0.22, singleton: true,
    mount(body, win) {
      let on = false, sos = false, timers = [];
      const st = (t) => { const el = body.querySelector('[data-el="lnstat"]'); if (el) el.textContent = t; };
      function setTorch(v) {
        const r = Native.torch(v);
        if (!r || r.ok === false) { on = false; UI.toast((r && r.error) || 'Lanterna indisponível neste aparelho', 1800); st('Indisponível'); draw(); return false; }
        on = !!r.on; draw(); return true;
      }
      function stopSos() { timers.forEach(clearTimeout); timers = []; sos = false; setTorch(false); }
      function startSos() {
        stopSos(); sos = true;
        const code = '...---...';
        let t = 0; const seq = [];
        for (let rep = 0; rep < 2; rep++) {
          for (let i = 0; i < code.length; i++) { const d = code[i] === '.' ? 180 : 520; seq.push([t, true]); seq.push([t + d, false]); t += d + 180; if (i === 2 || i === 5) t += 260; }
          t += 800;
        }
        seq.forEach(([at, v]) => timers.push(setTimeout(() => { Native.torch(v); on = v; draw(); }, at)));
        timers.push(setTimeout(() => { sos = false; Native.torch(false); on = false; draw(); }, t + 200));
        st('SOS enviando…');
      }
      function draw() {
        const b = body.querySelector('.ln-btn'); if (!b) return;
        b.classList.toggle('on', on);
        const s = body.querySelector('[data-el="lnstat"]'); if (s) s.textContent = sos ? 'SOS enviando…' : on ? 'Ligada' : 'Desligada';
        const l = body.querySelector('.ln-light'); if (l) l.classList.toggle('on', on);
      }
      function render() {
        const native = Native.isAndroid();
        body.innerHTML = '<section class="app-root pl pl-lanterna" data-app="lanterna">' +
          '<div class="ln-light' + (on ? ' on' : '') + '"></div>' +
          '<div class="ln-stage"><button class="ln-btn' + (on ? ' on' : '') + '" data-act="torch" aria-label="Ligar ou desligar a lanterna">' + Icons.sym('sun') + '</button></div>' +
          '<div class="ln-stat">Lanterna: <b data-el="lnstat">' + (on ? 'Ligada' : 'Desligada') + '</b></div>' +
          '<div class="pl-row pl-center"><button class="btn" data-act="sos">' + Icons.sym('sparkles') + 'SOS (··· ——— ···)</button><button class="btn" data-act="stop">' + Icons.sym('stop') + 'Parar</button></div>' +
          '<div class="pl-note">' + (native ? 'No app Android o botão acende a lanterna de verdade (LED da câmera traseira) quando o aparelho tem uma. O SOS pisca o código de socorro duas vezes.' : 'Na prévia do computador a tela fica branca no lugar da lanterna. No app Android isto acende o LED da câmera de verdade.') + '</div></section>';
      }
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'torch') { const want = !on; if (sos) { timers.forEach(clearTimeout); timers = []; sos = false; } setTorch(want); }
        if (a.dataset.act === 'sos') startSos();
        if (a.dataset.act === 'stop') { stopSos(); draw(); }
      });
      render();
      return { onClose() { timers.forEach(clearTimeout); if (on) Native.torch(false); return true; } };
    },
    menus(win) { return [{ title: 'Lanterna Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Cifra Mamute — César, ROT13, Atbash, Base64 e inverter
     ====================================================================== */
  registerApp({
    id: 'cifra', name: 'Cifra Mamute', icon: 'cifra', w: 0.84, h: 0.88, minW: 290, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const MODES = [['cesar', 'César'], ['rot13', 'ROT13'], ['atbash', 'Atbash'], ['b64', 'Base64'], ['inv', 'Inverter']];
      const st = { mode: 'cesar', shift: 3, input: 'MAMUTE', out: '' };
      const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const caesar = (t, k) => String(t).replace(/[a-zA-Z]/g, (ch) => { const up = ch === ch.toUpperCase(); const i = A.indexOf(ch.toUpperCase()); const j = ((i + k) % 26 + 26) % 26; return up ? A[j] : A[j].toLowerCase(); });
      const atbash = (t) => String(t).replace(/[a-zA-Z]/g, (ch) => { const up = ch === ch.toUpperCase(); const i = A.indexOf(ch.toUpperCase()); return up ? A[25 - i] : A[25 - i].toLowerCase(); });
      const b64enc = (t) => { try { return btoa(unescape(encodeURIComponent(String(t)))); } catch (e) { return ''; } };
      const b64dec = (t) => { try { return decodeURIComponent(escape(atob(String(t).trim()))); } catch (e) { return null; } };
      function apply(dir) {
        const t = st.input; let r = '';
        if (st.mode === 'cesar') r = caesar(t, dir === 'enc' ? st.shift : -st.shift);
        else if (st.mode === 'rot13') r = caesar(t, 13);
        else if (st.mode === 'atbash') r = atbash(t);
        else if (st.mode === 'inv') r = Array.from(t).reverse().join('');
        else if (st.mode === 'b64') { if (dir === 'enc') r = b64enc(t); else { const d = b64dec(t); if (d == null) { st.out = ''; render(); UI.toast('Isto não é Base64 válido', 1500); return; } r = d; } }
        st.out = r; render();
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-cifra" data-app="cifra">' +
          '<div class="pl-chips">' + MODES.map((m) => '<button class="chip' + (m[0] === st.mode ? ' on' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>').join('') + '</div>' +
          (st.mode === 'cesar' ? '<div class="pl-row"><label class="pl-field">Deslocamento (1 a 25)<input class="field-input cf-shift" type="number" min="1" max="25" value="' + st.shift + '" data-in="cfshift" inputmode="numeric"></label><span class="cf-hint">César soma o deslocamento em cada letra; para ler de volta, use Decodificar.</span></div>' : '') +
          '<label class="pl-field grow">Texto<textarea class="field-input pl-area cf-ta" data-in="cfin" rows="2" placeholder="Escreva o texto…" spellcheck="false">' + esc(st.input) + '</textarea></label>' +
          '<div class="pl-row"><button class="btn primary" data-act="enc">' + Icons.sym('lock') + 'Codificar</button><button class="btn" data-act="dec">' + Icons.sym('key') + 'Decodificar</button><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar resultado</button></div>' +
          '<div class="cf-out" data-el="cfout">' + esc(st.out || '—') + '</div>' +
          '<div class="pl-note">Cifra de César, ROT13 e Atbash giram as letras do alfabeto; Base64 e Inverter mexem no texto inteiro. É diversão e estudo — para guardar senhas de verdade, use o Cofre Mamute (AES).</div></section>';
      }
      body.addEventListener('input', (ev) => {
        const k = ev.target.dataset.in;
        if (k === 'cfin') { st.input = ev.target.value; }
        if (k === 'cfshift') { st.shift = Math.max(1, Math.min(25, parseInt(ev.target.value, 10) || 1)); }
      });
      body.addEventListener('click', (ev) => {
        const m = ev.target.closest('[data-mode]'); if (m) { st.mode = m.dataset.mode; st.out = ''; render(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'enc') apply('enc');
        if (a.dataset.act === 'dec') apply('dec');
        if (a.dataset.act === 'copy') K.copy(st.out, 'Resultado copiado');
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Cifra Mamute', items: [closeItem(win)] }]; },
  });
})();
