/* ==========================================================================
   Mamute OS 2.2 — apps/games2.js
   Termo Mamute (palavra de 5 letras), Genius Mamute (sequência de cores),
   Memória Mamute (pares), Forca Mamute e Pong Mamute (canvas).
   Todos rodam no aparelho, sem internet.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const LIB = (...p) => K.home('Library', ...p);
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const focused = (win) => !WM.focused || WM.focused() === win;

  /* ======================================================================
     Termo Mamute — adivinhe a palavra de 5 letras em 6 tentativas
     ====================================================================== */
  registerApp({
    id: 'termo', name: 'Termo Mamute', icon: 'termo', w: 0.92, h: 0.92, minW: 320, minH: 300, top: 0.18, singleton: true,
    mount(body, win) {
      const WORDS = ('AMIGO AMORA ANDAR AREIA AUTOR AVIAO BAILE BARCO BOLSA BANCO BANHO BARRO BEIJO BICHO BLOCO BOLHA BOMBA BRACO BRASA BRIGA BURRO CABRA CACAU CAIXA CALMA CAMPO CANAL CANTO CARNE CARRO CARTA CASCA CASAL CAUSA CERCA CHAVE CHUVA CINCO CINZA CLARO COBRA COISA COLAR CONTA COROA COURO CRAVO CULPA CURSO DANCA DEDOS DENTE DEVER DISCO DOBRA DORSO DRAMA DUPLA ERVAS ESTAR FALAR FAROL FAVOR FEIRA FERRO FESTA FIBRA FILHO FINAL FOLHA FONTE FORCA FORNO FORTE FRACO FRASE FRUTA FUGIR FUSCA GANSO GARRA GENTE GLOBO GOLPE GRAMA GRUPO HORAS HORTA IDEIA IGUAL ILHAS IRMAO JOGAR JOGOS JOVEM LANCE LAPIS LARGO LEITE LENTO LEVAR LIVRO LOBOS LOUSA LUGAR LUTAR MACIO MAIOR MANGA MANHA MARCA MARES MASSA MENOR METAL METRO MILHO MOLHO MONTE MORRO MOTOR MUNDO MUSGO NAIPE NAVIO NINHO NOITE NOMES NORTE NUVEM OBRAS OLHAR ONDAS OSSOS OUVIR PALCO PANOS PAPEL PARAR PARTE PASTA PAUSA PEDRA PEIXE PELOS PERNA PESCA PIANO PILHA PINHA PISTA PLANO PLUMA PODER POEMA PONTE PORTA POSTE PRAIA PRATO PRESO PRETO PRIMA PRIMO PULAR QUASE RAMOS RAPAZ RASGO RATOS REGRA REMOS RENDA ROCHA RODAS ROSTO ROUPA RUMOS SABER SALTO SECAR SELVA SINAL SONHO SOPRO SORTE SUBIR TARDE TECLA TEMPO TENIS TERMO TERRA TESTA TIGRE TINTA TOMAR TONEL TORRE TRAJE TRIGO TURMA URUBU VAPOR VASOS VAZIO VEADO VELHO VENDA VENTO VERDE VERSO VINHO VIRAR VIVER VOLTA ZEBRA').split(' ');
      const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
      const P = LIB('Jogos', 'termo.json');
      const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
      const num = Math.floor((Date.now() - Date.UTC(2024, 0, 1)) / 86400000);
      let stats = Object.assign({ jogos: 0, vitorias: 0, seq: 0, max: 0 }, K.readJSON(P, {}));
      const st = { ans: WORDS[Math.abs(num) % WORDS.length], guesses: [], cur: '', over: null, msg: 'Tente uma palavra de 5 letras. Verde = letra certa no lugar; amarela = letra certa no lugar errado.', ks: {} };
      function evaluate(g, a) {
        const res = ['miss', 'miss', 'miss', 'miss', 'miss']; const cnt = {};
        for (let i = 0; i < 5; i++) { if (g[i] === a[i]) res[i] = 'hit'; else cnt[a[i]] = (cnt[a[i]] || 0) + 1; }
        for (let i = 0; i < 5; i++) if (res[i] !== 'hit' && cnt[g[i]] > 0) { res[i] = 'near'; cnt[g[i]]--; }
        return res;
      }
      function render() {
        const rows = [];
        for (let r = 0; r < 6; r++) {
          const g = st.guesses[r];
          let cells = '';
          for (let c = 0; c < 5; c++) {
            if (g) cells += '<div class="tm-c ' + g.res[c] + '">' + g.w[c] + '</div>';
            else if (r === st.guesses.length) cells += '<div class="tm-c' + (st.cur[c] ? ' cur' : '') + '">' + (st.cur[c] || '') + '</div>';
            else cells += '<div class="tm-c"></div>';
          }
          rows.push('<div class="tm-row' + (r === st.guesses.length && st.cur.length === 5 && !st.over ? ' ready' : '') + '">' + cells + '</div>');
        }
        const kb = ROWS.map((row) => '<div class="tm-kr">' + row.split('').map((ch) => '<button class="tm-k ' + (st.ks[ch] || '') + '" data-k="' + ch + '">' + ch + '</button>').join('') + '</div>').join('') +
          '<div class="tm-kr"><button class="tm-k wide" data-k="ENTER">' + Icons.sym('check') + 'Enviar</button><button class="tm-k wide" data-k="DEL" aria-label="Apagar">' + Icons.sym('xmark') + '</button></div>';
        body.innerHTML = '<section class="app-root pl pl-termo" data-app="termo" data-answer="' + st.ans + '" data-over="' + (st.over || '') + '">' +
          '<div class="tm-head"><span class="tm-n">Palavra nº ' + (Math.abs(num) % WORDS.length + 1) + ' de ' + WORDS.length + '</span><span class="tm-st">' + Icons.sym('star') + ' ' + stats.vitorias + ' vitórias · sequência ' + stats.seq + '</span><button class="btn" data-act="tm-again">' + Icons.sym('refresh') + 'Outra palavra</button></div>' +
          '<div class="tm-wrap"><div class="tm-grid">' + rows.join('') + '</div><div class="tm-side"><div class="tm-msg' + (st.over === 'win' ? ' ok' : st.over === 'lose' ? ' no' : '') + '" data-el="tm-msg">' + esc(st.msg) + '</div><div class="tm-kb">' + kb + '</div></div></div>' +
          '<div class="pl-note">Sem acentos: digite AVIAO, IRMAO, CORACAO vira CORACAO (6 letras, não vale). Uma palavra nova por dia, ou toque em "Outra palavra" para sortear.</div></section>';
      }
      function press(k) {
        if (st.over) return;
        if (k === 'ENTER') return submit();
        if (k === 'DEL') { st.cur = st.cur.slice(0, -1); render(); return; }
        if (!/^[A-Z]$/.test(k) || st.cur.length >= 5) return;
        st.cur += k; render();
      }
      function submit() {
        if (st.cur.length < 5) { st.msg = 'Faltam letras: a palavra tem 5.'; K.beep(260, 80, 0.06); render(); return; }
        if (WORDS.indexOf(st.cur) < 0) { st.msg = 'Essa palavra não está na lista. Tente outra.'; K.beep(260, 80, 0.06); render(); return; }
        const w = st.cur, res = evaluate(w, st.ans);
        st.guesses.push({ w: w, res: res });
        for (let i = 0; i < 5; i++) { const ch = w[i], old = st.ks[ch], now = res[i]; const rank = { hit: 3, near: 2, miss: 1 }; if (!old || rank[now] > rank[old]) st.ks[ch] = now; }
        st.cur = '';
        if (w === st.ans) { st.over = 'win'; st.msg = 'Você acertou em ' + st.guesses.length + (st.guesses.length === 1 ? ' tentativa!' : ' tentativas!'); stats.jogos++; stats.vitorias++; stats.seq++; stats.max = Math.max(st.max || 0, stats.seq); K.writeJSON(P, stats); K.beep(880, 140, 0.1); }
        else if (st.guesses.length >= 6) { st.over = 'lose'; st.msg = 'Não foi dessa vez. A palavra era ' + st.ans + '.'; stats.jogos++; stats.seq = 0; K.writeJSON(P, stats); K.beep(220, 220, 0.1); }
        else st.msg = st.guesses.length === 1 ? 'Boa! Continue tentando.' : 'Continue — ' + (6 - st.guesses.length) + ' tentativas restantes.';
        render();
      }
      function again() { let a = st.ans; while (a === st.ans) a = WORDS[Math.floor(Math.random() * WORDS.length)]; st.ans = a; st.guesses = []; st.cur = ''; st.over = null; st.ks = {}; st.msg = 'Nova palavra sorteada. Boa sorte!'; render(); }
      const onKey = (e) => {
        if (!focused(win) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'Enter') { e.preventDefault(); press('ENTER'); return; }
        if (e.key === 'Backspace') { e.preventDefault(); press('DEL'); return; }
        if (/^[a-zA-Z]$/.test(e.key)) { press(e.key.toUpperCase()); }
      };
      window.addEventListener('keydown', onKey);
      body.addEventListener('click', (ev) => {
        const k = ev.target.closest('[data-k]'); if (k) { press(k.dataset.k); return; }
        if (ev.target.closest('[data-act="tm-again"]')) again();
      });
      render();
      return { onClose() { window.removeEventListener('keydown', onKey); return true; } };
    },
    menus(win) { return [{ title: 'Termo Mamute', items: [{ label: 'Outra palavra', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="tm-again"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Genius Mamute — repita a sequência de cores e sons
     ====================================================================== */
  registerApp({
    id: 'genius', name: 'Genius Mamute', icon: 'genius', w: 0.82, h: 0.9, minW: 280, minH: 290, top: 0.2, singleton: true,
    mount(body, win) {
      const PAD = [['verde', 392, 0], ['vermelho', 330, 1], ['amarelo', 523, 2], ['azul', 262, 3]];
      const P = LIB('Jogos', 'genius.json');
      let stats = Object.assign({ recorde: 0, partidas: 0 }, K.readJSON(P, {}));
      const st = { seq: [], show: false, input: false, idx: 0, over: false, status: 'idle' };
      let timers = [], lit = -1;
      const msg = () => st.status === 'idle' ? 'Toque em Começar para ver a sequência.' : st.status === 'show' ? 'Observe a sequência…' : st.status === 'input' ? 'Sua vez! Repita as ' + st.seq.length + ' cores.' : 'Fim de jogo — você fez ' + (st.seq.length - 1) + ' ponto' + (st.seq.length - 1 === 1 ? '' : 's') + '.';
      function render() {
        body.innerHTML = '<section class="app-root pl pl-genius" data-app="genius" data-seq="' + st.seq.join(',') + '">' +
          '<div class="gn-head"><span class="gn-lvl">Nível <b data-el="gn-lvl">' + Math.max(1, st.seq.length) + '</b></span><span class="gn-rec">' + Icons.sym('star') + ' Recorde <b>' + stats.recorde + '</b></span><span class="gn-msg" data-el="gn-status">' + msg() + '</span></div>' +
          '<div class="gn-board">' + PAD.map((p) => '<button class="gn-pad ' + p[0] + (lit === p[2] ? ' lit' : '') + '" data-pad="' + p[2] + '" aria-label="' + p[0] + '"></button>').join('') + '<div class="gn-core">' + Icons.sym('sparkles') + '</div></div>' +
          '<div class="pl-row pl-center"><button class="btn primary" data-act="gn-go">' + Icons.sym('play') + 'Começar</button><button class="btn" data-act="gn-stop">' + Icons.sym('stop') + 'Parar</button></div>' +
          '<div class="pl-note">O tabuleiro pisca e toca uma sequência de cores; repita na mesma ordem. A cada rodada entra mais uma cor. O recorde fica guardado no aparelho.</div></section>';
      }
      function flash(i, ms) {
        lit = i; const b = body.querySelector('[data-pad="' + i + '"]'); if (b) b.classList.add('lit');
        const f = PAD[i][1]; K.beep(f, (ms || 380) * 0.8, 0.16, 'triangle');
        return new Promise((res) => timers.push(setTimeout(() => { lit = -1; const b2 = body.querySelector('[data-pad="' + i + '"]'); if (b2) b2.classList.remove('lit'); res(); }, ms || 380)));
      }
      function showSeq() {
        st.status = 'show'; st.input = false; st.idx = 0; update(); let t = 500;
        st.seq.forEach((v, k) => { timers.push(setTimeout(() => { flash(v, 380); }, t)); t += 620; });
        timers.push(setTimeout(() => { st.status = 'input'; st.input = true; st.idx = 0; update(); }, t + 80));
      }
      function update() { const s = body.querySelector('[data-el="gn-status"]'); if (s) s.textContent = msg(); const l = body.querySelector('[data-el="gn-lvl"]'); if (l) l.textContent = Math.max(1, st.seq.length); }
      function stopAll() { timers.forEach(clearTimeout); timers = []; lit = -1; st.show = false; st.input = false; st.status = 'idle'; render(); }
      function start() {
        stopAll(); st.over = false; st.seq = [Math.floor(Math.random() * 4)]; stats.partidas++; K.writeJSON(P, stats);
        render(); showSeq();
      }
      function next() { st.seq.push(Math.floor(Math.random() * 4)); render(); showSeq(); }
      function tap(i) {
        if (!st.input) { if (st.status === 'show') return; return; }
        flash(i, 220);
        if (i === st.seq[st.idx]) {
          st.idx++;
          if (st.idx >= st.seq.length) { st.input = false; st.status = 'show'; const sc = st.seq.length; if (sc > stats.recorde) { stats.recorde = sc; K.writeJSON(P, stats); } update(); timers.push(setTimeout(() => { next(); }, 700)); }
        } else {
          st.input = false; st.status = 'over'; stats.partidas++; if (st.seq.length - 1 > stats.recorde) { stats.recorde = st.seq.length - 1; } K.writeJSON(P, stats); K.beep(160, 420, 0.16, 'sawtooth'); render();
        }
      }
      body.addEventListener('click', (ev) => {
        const p = ev.target.closest('[data-pad]'); if (p) { tap(Number(p.dataset.pad)); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'gn-go') start();
        if (a.dataset.act === 'gn-stop') stopAll();
      });
      render();
      return { onClose() { timers.forEach(clearTimeout); return true; } };
    },
    menus(win) { return [{ title: 'Genius Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Memória Mamute — encontre os 8 pares
     ====================================================================== */
  registerApp({
    id: 'memoria', name: 'Memória Mamute', icon: 'memoria', w: 0.8, h: 0.92, minW: 280, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const SYMS = ['star', 'heart', 'music', 'sun', 'moon', 'key', 'bell', 'flame'];
      const P = LIB('Jogos', 'memoria.json');
      let best = K.readJSON(P, { jogadas: 0 }).jogadas || 0;
      const st = { deck: [], open: [], moves: 0, pairs: 0, done: false, lock: false };
      let timers = [];
      function deal() {
        const d = SYMS.concat(SYMS).map((s, i) => ({ id: i, s: s, open: false, done: false }));
        for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = d[i]; d[i] = d[j]; d[j] = t; }
        st.deck = d; st.open = []; st.moves = 0; st.pairs = 0; st.done = false; st.lock = false;
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-memoria" data-app="memoria">' +
          '<div class="mm-head"><span>Jogadas: <b data-el="mm-moves">' + st.moves + '</b></span><span>Pares: <b data-el="mm-pairs">' + st.pairs + '/8</b></span><span>' + Icons.sym('star') + ' Melhor: <b>' + (best || '—') + '</b></span><button class="btn" data-act="mm-new">' + Icons.sym('refresh') + 'Novo jogo</button></div>' +
          '<div class="mm-grid">' + st.deck.map((c, i) => '<button class="mm-card' + (c.open || c.done ? ' open' : '') + (c.done ? ' done' : '') + '" data-i="' + i + '" aria-label="Carta ' + (i + 1) + '">' + (c.open || c.done ? Icons.sym(c.s) : '') + '</button>').join('') + '</div>' +
          (st.done ? '<div class="mm-win" data-el="mm-win">' + Icons.sym('sparkles') + ' Você encontrou todos os pares em ' + st.moves + ' jogadas!</div>' : '') +
          '<div class="pl-note">Toque em duas cartas para virar. Se os desenhos forem iguais, o par fica aberto. Tente terminar com o menor número de jogadas.</div></section>';
      }
      function flip(i) {
        const c = st.deck[i]; if (!c || c.open || c.done || st.lock) return;
        c.open = true; st.open.push(i); K.beep(520 + st.open.length * 90, 60, 0.07);
        if (st.open.length === 2) {
          st.moves++; const [a, b] = st.open;
          if (st.deck[a].s === st.deck[b].s) { st.deck[a].done = true; st.deck[b].done = true; st.deck[a].open = false; st.deck[b].open = false; st.open = []; st.pairs++; K.beep(880, 120, 0.09); if (st.pairs === 8) { st.done = true; if (!best || st.moves < best) { best = st.moves; K.writeJSON(P, { jogadas: best }); } UI.toast('Parabéns! ' + st.moves + ' jogadas', 1800); } render(); return; }
          st.lock = true; render();
          timers.push(setTimeout(() => { st.deck[a].open = false; st.deck[b].open = false; st.open = []; st.lock = false; render(); }, 750));
          return;
        }
        render();
      }
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-i]'); if (c) { flip(Number(c.dataset.i)); return; }
        if (ev.target.closest('[data-act="mm-new"]')) { timers.forEach(clearTimeout); deal(); render(); }
      });
      deal(); render();
      return { onClose() { timers.forEach(clearTimeout); return true; } };
    },
    menus(win) { return [{ title: 'Memória Mamute', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Forca Mamute — adivinhe a palavra com dica
     ====================================================================== */
  registerApp({
    id: 'forca', name: 'Forca Mamute', icon: 'forca', w: 0.84, h: 0.92, minW: 300, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const LIST = [['MAMUTE', 'Animal peludo e de presas curvas, símbolo do sistema'], ['TERMINAL', 'Lugar onde se digitam comandos'], ['LANTERNA', 'Acende no escuro'], ['TECLADO', 'Onde os dedos digitam'], ['BIBLIOTECA', 'Lugar cheio de livros'], ['GALAXIA', 'Conjunto gigante de estrelas'], ['CHOCOLATE', 'Doce feito de cacau'], ['PIANO', 'Instrumento de teclas pretas e brancas'], ['GUITARRA', 'Instrumento de seis cordas'], ['COMPUTADOR', 'Máquina que processa dados'], ['JANELA', 'Abre para ver a rua'], ['MONTANHA', 'Grande elevação de terra'], ['OCEANO', 'Maior tipo de massa de água'], ['PLANETA', 'Corpo que gira em volta do Sol'], ['FOGUETE', 'Veículo que vai ao espaço'], ['CAFE', 'Bebida quente feita de grãos torrados'], ['PIPOCA', 'Milho estourado'], ['FUTEBOL', 'Esporte mais popular do Brasil'], ['ESCOLA', 'Lugar onde se aprende'], ['AMIZADE', 'Relação entre amigos'], ['FAMILIA', 'Pai, mãe e filhos juntos'], ['CHUVA', 'Água que cai das nuvens'], ['ESTRELA', 'Brilha no céu à noite'], ['MUSICA', 'Arte dos sons'], ['LIVRO', 'Tem capa e páginas'], ['CACHORRO', 'Melhor amigo do homem'], ['GIRAFA', 'Animal alto de pescoço comprido'], ['PINGUIM', 'Ave que não voa e vive no gelo'], ['BICICLETA', 'Tem duas rodas e pedais'], ['ASTRONAUTA', 'Viaja para o espaço'], ['BANANA', 'Fruta amarela e alongada'], ['ABACAXI', 'Fruta com coroa de folhas'], ['ELEFANTE', 'Maior animal terrestre'], ['TARTARUGA', 'Animal lento de casco'], ['RELOGIO', 'Marca as horas'], ['ESPELHO', 'Mostra o seu reflexo'], ['TRAVESSEIRO', 'Fica na cabeceira da cama'], ['CADERNO', 'Folhas para escrever'], ['BORBOLETA', 'Inseto colorido que voa'], ['VULCAO', 'Montanha que cospe lava']];
      const P = LIB('Jogos', 'forca.json');
      let stats = Object.assign({ jogos: 0, vitorias: 0 }, K.readJSON(P, {}));
      const st = { w: '', hint: '', used: {}, wrong: 0, over: null, win: false };
      const MAXW = 6;
      function pick() { const it = LIST[Math.floor(Math.random() * LIST.length)]; st.w = it[0]; st.hint = it[1]; st.used = {}; st.wrong = 0; st.over = null; st.win = false; }
      function gallows(n) {
        return '<svg viewBox="0 0 120 130" class="fq-svg" aria-hidden="true">' +
          '<line x1="10" y1="122" x2="84" y2="122"/><line x1="30" y1="122" x2="30" y2="10"/><line x1="30" y1="10" x2="80" y2="10"/><line x1="80" y1="10" x2="80" y2="24"/>' +
          (n > 0 ? '<circle cx="80" cy="38" r="13"/>' : '') +
          (n > 1 ? '<line x1="80" y1="51" x2="80" y2="86"/>' : '') +
          (n > 2 ? '<line x1="80" y1="60" x2="64" y2="74"/>' : '') +
          (n > 3 ? '<line x1="80" y1="60" x2="96" y2="74"/>' : '') +
          (n > 4 ? '<line x1="80" y1="86" x2="66" y2="106"/>' : '') +
          (n > 5 ? '<line x1="80" y1="86" x2="94" y2="106"/>' : '') + '</svg>';
      }
      function render() {
        const word = st.w.split('').map((ch) => '<span class="fq-l' + (st.used[ch] || st.over === 'lose' ? ' on' : '') + (st.over === 'lose' && !st.used[ch] ? ' miss' : '') + '">' + (st.used[ch] || st.over === 'lose' ? ch : '_') + '</span>').join('');
        const kb = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => '<button class="fq-k' + (st.used[ch] ? (st.w.indexOf(ch) >= 0 ? ' ok' : ' no') : '') + '" data-l="' + ch + '"' + (st.used[ch] || st.over ? ' disabled' : '') + '>' + ch + '</button>').join('');
        body.innerHTML = '<section class="app-root pl pl-forca" data-app="forca" data-word="' + st.w + '">' +
          '<div class="fq-head"><div class="fq-art">' + gallows(st.wrong) + '</div><div class="fq-main"><div class="fq-hint">' + Icons.sym('bulb') + ' Dica: ' + esc(st.hint) + '</div><div class="fq-word" data-el="fq-word">' + word + '</div>' +
          '<div class="fq-st"><span>Erros: <b data-el="fq-err">' + st.wrong + '</b>/' + MAXW + '</span><span>Letras: <b>' + st.w.length + '</b></span><span>Vitórias: <b>' + stats.vitorias + '</b></span><button class="btn" data-act="fq-new">' + Icons.sym('refresh') + 'Nova palavra</button></div>' +
          (st.over ? '<div class="fq-msg ' + (st.win ? 'ok' : 'no') + '" data-el="fq-msg">' + (st.win ? 'Parabéns! Você acertou: ' + st.w : 'Não foi dessa vez — a palavra era ' + st.w + '.') + '</div>' : '') +
          '</div></div>' +
          '<div class="fq-kb">' + kb + '</div>' +
          '<div class="pl-note">Toque nas letras (ou use o teclado do aparelho). Você pode errar até ' + MAXW + ' letras antes de completar o boneco.</div></section>';
      }
      function guess(ch) {
        if (st.over || st.used[ch]) return; st.used[ch] = true;
        if (st.w.indexOf(ch) >= 0) {
          K.beep(660, 70, 0.08);
          if (st.w.split('').every((c) => st.used[c])) { st.over = 'win'; st.win = true; stats.jogos++; stats.vitorias++; K.writeJSON(P, stats); K.beep(880, 160, 0.1); }
        } else {
          st.wrong++; K.beep(240, 110, 0.09);
          if (st.wrong >= MAXW) { st.over = 'lose'; st.win = false; stats.jogos++; K.writeJSON(P, stats); K.beep(180, 300, 0.1); }
        }
        render();
      }
      const onKey = (e) => { if (!focused(win) || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); guess(e.key.toUpperCase()); } };
      window.addEventListener('keydown', onKey);
      body.addEventListener('click', (ev) => {
        const k = ev.target.closest('[data-l]'); if (k) { guess(k.dataset.l); return; }
        if (ev.target.closest('[data-act="fq-new"]')) { pick(); render(); }
      });
      pick(); render();
      return { onClose() { window.removeEventListener('keydown', onKey); return true; } };
    },
    menus(win) { return [{ title: 'Forca Mamute', items: [{ label: 'Nova palavra', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="fq-new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Pong Mamute — raquete na esquerda, Mamute na direita (canvas)
     ====================================================================== */
  registerApp({
    id: 'pong', name: 'Pong Mamute', icon: 'pong', w: 0.94, h: 0.88, minW: 340, minH: 280, top: 0.18, singleton: true,
    mount(body, win) {
      const W = 480, H = 270, PW = 8, PH = 52, R = 6, WIN = 7;
      const LEVELS = { facil: 2.3, medio: 3.4, dificil: 4.8 };
      const st = { run: false, level: 'medio', py: H / 2, cy: H / 2, ball: { x: W / 2, y: H / 2, vx: 3.4, vy: 1.6 }, ps: 0, cs: 0, over: null };
      let raf = 0, last = 0, ctx = null;
      function serve(dir) { st.ball.x = W / 2; st.ball.y = H / 2 + (Math.random() * 60 - 30); const sp = 3.3 + Math.min(1.8, (st.ps + st.cs) * 0.12); st.ball.vx = dir * sp; st.ball.vy = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.2); }
      function reset() { st.ps = 0; st.cs = 0; st.over = null; st.py = H / 2; st.cy = H / 2; serve(Math.random() < 0.5 ? 1 : -1); }
      function draw() {
        if (!ctx) return;
        const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#070B14'); g.addColorStop(1, '#101B33');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(120,170,255,.22)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.moveTo(W / 2, 8); ctx.lineTo(W / 2, H - 8); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#5CE1E6'; ctx.shadowColor = '#5CE1E6'; ctx.shadowBlur = 14; roundRect(12, st.py - PH / 2, PW, PH, 4); ctx.fill();
        ctx.fillStyle = '#A78BFA'; ctx.shadowColor = '#A78BFA'; roundRect(W - 12 - PW, st.cy - PH / 2, PW, PH, 4); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = '#9BD4FF'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(st.ball.x, st.ball.y, R, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.font = '700 44px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(st.ps), W / 2 - 44, 52); ctx.fillText(String(st.cs), W / 2 + 44, 52);
        ctx.font = '600 10px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillText('VOCÊ', 34, 22); ctx.fillText('MAMUTE', W - 34, 22);
      }
      function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
      function step(ts) {
        if (!st.run) return;
        const dt = Math.min(2.2, (ts - last) / 16.67) || 1; last = ts;
        const b = st.ball;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < R) { b.y = R; b.vy = Math.abs(b.vy); K.beep(420, 30, 0.05); }
        if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy); K.beep(420, 30, 0.05); }
        if (b.vx < 0 && b.x - R < 12 + PW && b.x > 12 && Math.abs(b.y - st.py) < PH / 2 + R) { b.x = 12 + PW + R; b.vx = Math.abs(b.vx) * 1.05; b.vy += (b.y - st.py) / 22; K.beep(660, 40, 0.06); }
        if (b.vx > 0 && b.x + R > W - 12 - PW && b.x < W - 12 && Math.abs(b.y - st.cy) < PH / 2 + R) { b.x = W - 12 - PW - R; b.vx = -Math.abs(b.vx) * 1.05; b.vy += (b.y - st.cy) / 26; K.beep(520, 40, 0.06); }
        const maxVy = 5.2; b.vy = Math.max(-maxVy, Math.min(maxVy, b.vy));
        const csp = LEVELS[st.level] * dt;
        if (st.cy + 8 < b.y) st.cy = Math.min(H - PH / 2, st.cy + csp); else if (st.cy - 8 > b.y) st.cy = Math.max(PH / 2, st.cy - csp);
        if (b.x < -R) { st.cs++; serve(-1); score(); }
        if (b.x > W + R) { st.ps++; serve(1); score(); }
        draw();
        if (st.run) raf = requestAnimationFrame(step);
      }
      function score() {
        const s = body.querySelector('[data-el="pg-score"]'); if (s) s.textContent = st.ps + ' × ' + st.cs;
        K.beep(st.ps > st.cs ? 740 : 300, 90, 0.08);
        if (st.ps >= WIN || st.cs >= WIN) { st.run = false; st.over = st.ps >= WIN ? 'win' : 'lose'; const t = body.querySelector('[data-el="pg-stat"]'); if (t) t.textContent = st.over === 'win' ? 'Você venceu! ' + st.ps + ' × ' + st.cs : 'O Mamute venceu — ' + st.ps + ' × ' + st.cs; const g = body.querySelector('[data-act="pg-go"]'); if (g) g.innerHTML = Icons.sym('refresh') + 'Jogar de novo'; }
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-pong" data-app="pong">' +
          '<div class="pg-head"><span class="pg-score" data-el="pg-score">' + st.ps + ' × ' + st.cs + '</span><span class="pg-stat" data-el="pg-stat">' + (st.run ? 'Jogando' : st.over ? (st.over === 'win' ? 'Você venceu!' : 'O Mamute venceu') : 'Parado') + '</span>' +
          '<div class="pl-chips">' + [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']].map((l) => '<button class="chip' + (st.level === l[0] ? ' on' : '') + '" data-lv="' + l[0] + '">' + l[1] + '</button>').join('') + '</div>' +
          '<button class="btn primary" data-act="pg-go">' + Icons.sym(st.run ? 'pause' : st.over ? 'refresh' : 'play') + (st.run ? 'Pausar' : st.over ? 'Jogar de novo' : 'Iniciar') + '</button><button class="btn" data-act="pg-reset">' + Icons.sym('restore') + 'Zerar</button></div>' +
          '<div class="pg-stage"><canvas class="pg-canvas" data-el="pg-canvas" width="' + W + '" height="' + H + '"></canvas></div>' +
          '<div class="pl-note">Arraste o dedo (ou o mouse) na quadra para mover a raquete azul, ou use as setas ↑ ↓. Primeiro a ' + WIN + ' pontos vence. O Mamute joga sozinho do outro lado.</div></section>';
        const cv = body.querySelector('[data-el="pg-canvas"]'); ctx = cv ? cv.getContext('2d') : null; draw();
      }
      function toggle() {
        if (st.over) { st.over = null; reset(); }
        st.run = !st.run; last = performance.now();
        const b = body.querySelector('[data-act="pg-go"]'); if (b) b.innerHTML = Icons.sym(st.run ? 'pause' : 'play') + (st.run ? 'Pausar' : 'Iniciar');
        const s = body.querySelector('[data-el="pg-stat"]'); if (s) s.textContent = st.run ? 'Jogando' : 'Parado';
        if (st.run) { cancelAnimationFrame(raf); raf = requestAnimationFrame(step); } else cancelAnimationFrame(raf);
      }
      function movePaddle(ev) {
        const cv = body.querySelector('[data-el="pg-canvas"]'); if (!cv) return;
        const r = cv.getBoundingClientRect(); const y = (ev.clientY - r.top) / r.height * H;
        st.py = Math.max(PH / 2, Math.min(H - PH / 2, y));
      }
      const onKey = (e) => { if (!focused(win)) return; if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); st.py = Math.max(PH / 2, Math.min(H - PH / 2, st.py + (e.key === 'ArrowUp' ? -16 : 16))); } if (e.key === ' ') { e.preventDefault(); toggle(); } };
      window.addEventListener('keydown', onKey);
      body.addEventListener('pointermove', (ev) => { if (ev.target.closest('[data-el="pg-canvas"]')) movePaddle(ev); });
      body.addEventListener('touchmove', (ev) => { if (ev.target.closest('[data-el="pg-canvas"]')) { ev.preventDefault(); movePaddle(ev.touches[0]); } }, { passive: false });
      body.addEventListener('click', (ev) => {
        const l = ev.target.closest('[data-lv]'); if (l) { st.level = l.dataset.lv; const cl = body.querySelectorAll('[data-lv]'); cl.forEach((x) => x.classList.toggle('on', x.dataset.lv === st.level)); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'pg-go') toggle();
        if (a.dataset.act === 'pg-reset') { st.run = false; cancelAnimationFrame(raf); reset(); render(); }
      });
      reset(); render();
      return { onClose() { st.run = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); return true; } };
    },
    menus(win) { return [{ title: 'Pong Mamute', items: [closeItem(win)] }]; },
  });
})();
