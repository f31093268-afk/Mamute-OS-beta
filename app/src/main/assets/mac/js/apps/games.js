/* ==========================================================================
   Mamute OS 2.1 — apps/games.js
   Jogo da Velha Mamute, Campo Minado Mamute, Sudoku Mamute,
   2048 Mamute e Cobra Mamute. Todos rodam no aparelho, sem internet.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const LIB = (...p) => K.home('Library', ...p);
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const focused = (win) => !WM.focused || WM.focused() === win;

  /* ======================================================================
     Jogo da Velha Mamute — você contra o Mamute (ou 2 jogadores)
     ====================================================================== */
  registerApp({
    id: 'velha', name: 'Jogo da Velha Mamute', icon: 'velha', w: 0.72, h: 0.9, minW: 260, minH: 280, top: 0.2, singleton: true,
    mount(body, win) {
      const P = LIB('Jogos', 'velha.json');
      const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      const st = Object.assign({ mode: 'cpu', sc: { x: 0, o: 0, e: 0 } }, K.readJSON(P, {}));
      st.b = ['', '', '', '', '', '', '', '', '']; st.turn = 'X'; st.over = null;
      const save = () => K.writeJSON(P, { mode: st.mode, sc: st.sc });
      function winner(b) { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; return b.every((x) => x) ? { p: 'E', line: [] } : null; }
      function minimax(b, turn, depth) {
        const w = winner(b);
        if (w) return w.p === 'O' ? 10 - depth : w.p === 'X' ? depth - 10 : 0;
        if (turn === 'O') { let best = -99; for (let i = 0; i < 9; i++) { if (b[i]) continue; b[i] = 'O'; best = Math.max(best, minimax(b, 'X', depth + 1)); b[i] = ''; } return best; }
        let best = 99; for (let i = 0; i < 9; i++) { if (b[i]) continue; b[i] = 'X'; best = Math.min(best, minimax(b, 'O', depth + 1)); b[i] = ''; } return best;
      }
      function cpu() {
        const b = st.b.slice(); let best = -99, bi = -1;
        for (let i = 0; i < 9; i++) { if (b[i]) continue; b[i] = 'O'; const s = minimax(b, 'X', 0); b[i] = ''; if (s > best) { best = s; bi = i; } }
        return bi;
      }
      function finish() {
        const w = winner(st.b);
        if (!w) return false;
        st.over = w;
        if (w.p === 'X') st.sc.x++; else if (w.p === 'O') st.sc.o++; else st.sc.e++;
        save();
        if (w.p === 'X') UI.toast('Você venceu! 🎉', 1600); else if (w.p === 'O') UI.toast('O Mamute venceu! Tente de novo', 1600); else UI.toast('Empate!', 1500);
        return true;
      }
      function play(i) {
        if (st.over || st.b[i]) return;
        st.b[i] = st.turn; K.beep(st.turn === 'X' ? 720 : 520, 60, 0.07);
        if (finish()) { render(); return; }
        st.turn = st.turn === 'X' ? 'O' : 'X';
        if (st.mode === 'cpu' && st.turn === 'O') { const m = cpu(); if (m >= 0) { st.b[m] = 'O'; K.beep(520, 60, 0.07); if (finish()) { render(); return; } st.turn = 'X'; } }
        render();
      }
      function render() {
        const wl = st.over && st.over.line ? st.over.line : [];
        const msg = st.over ? (st.over.p === 'X' ? 'Você venceu!' : st.over.p === 'O' ? (st.mode === 'cpu' ? 'O Mamute venceu' : 'O venceu!') : 'Empate!') : (st.mode === 'cpu' ? (st.turn === 'X' ? 'Sua vez (X)' : 'Mamute pensando…') : 'Vez do ' + st.turn);
        body.innerHTML = '<section class="app-root pl jh" data-app="velha">' +
          '<div class="pl-chips jh-modes"><button class="chip' + (st.mode === 'cpu' ? ' on' : '') + '" data-mode="cpu">Vs Mamute</button><button class="chip' + (st.mode === 'two' ? ' on' : '') + '" data-mode="two">2 jogadores</button></div>' +
          '<div class="jh-score"><span class="x">X <b>' + st.sc.x + '</b></span><span class="e">Empates <b>' + st.sc.e + '</b></span><span class="o">' + (st.mode === 'cpu' ? 'Mamute' : 'O') + ' <b>' + st.sc.o + '</b></span></div>' +
          '<div class="jh-grid" role="grid">' + st.b.map((v, i) => '<button class="jh-cell' + (v ? ' ' + v.toLowerCase() : '') + (wl.indexOf(i) >= 0 ? ' win' : '') + '" data-i="' + i + '" ' + (v || st.over ? 'disabled' : '') + ' aria-label="Casa ' + (i + 1) + '">' + (v === 'X' ? Icons.sym('xmark', 'jh-x', 2.8) : v === 'O' ? '<i class="jh-o"></i>' : '') + '</button>').join('') + '</div>' +
          '<div class="jh-foot"><b data-el="jhmsg">' + msg + '</b><button class="btn primary" data-act="new">' + Icons.sym('refresh') + 'Nova partida</button></div></section>';
      }
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-i]'); if (c) { play(Number(c.dataset.i)); return; }
        const m = ev.target.closest('[data-mode]'); if (m) { st.mode = m.dataset.mode; save(); st.b = ['', '', '', '', '', '', '', '', '']; st.turn = 'X'; st.over = null; render(); return; }
        if (ev.target.closest('[data-act="new"]')) { st.b = ['', '', '', '', '', '', '', '', '']; st.turn = 'X'; st.over = null; render(); }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Jogo da Velha', items: [{ label: 'Nova partida', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Campo Minado Mamute — níveis, bandeiras e cronômetro
     ====================================================================== */
  registerApp({
    id: 'campo', name: 'Campo Minado Mamute', icon: 'campo', w: 0.84, h: 0.94, minW: 280, minH: 300, top: 0.16, singleton: true,
    mount(body, win) {
      const LEVELS = { facil: [8, 8, 8, 'Fácil'], medio: [10, 10, 16, 'Médio'], dificil: [12, 12, 26, 'Difícil'] };
      const P = LIB('Jogos', 'campo.json');
      const sv = K.readJSON(P, { level: 'facil', best: {} });
      const st = { level: sv.level || 'facil', best: sv.best || {}, g: null, time: 0, timer: 0, flagMode: false };
      const save = () => K.writeJSON(P, { level: st.level, best: st.best });
      const idx = (x, y) => y * st.g.c + x;
      function fresh() {
        const [c, r, m] = LEVELS[st.level]; st.g = { c, r, m, cells: [], first: true, over: false, won: false, flags: 0, open: 0 };
        for (let i = 0; i < c * r; i++) st.g.cells.push({ m: false, o: false, f: false, n: 0 });
        st.time = 0; clearInterval(st.timer); st.timer = 0; render();
      }
      function plant(safe) {
        const g = st.g, total = g.c * g.r, banned = new Set([safe]);
        const sx = safe % g.c, sy = Math.floor(safe / g.c);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = sx + dx, ny = sy + dy; if (nx >= 0 && ny >= 0 && nx < g.c && ny < g.r) banned.add(ny * g.c + nx); }
        let placed = 0;
        while (placed < g.m) { const i = Math.floor(Math.random() * total); if (banned.has(i) || g.cells[i].m) continue; g.cells[i].m = true; placed++; }
        for (let y = 0; y < g.r; y++) for (let x = 0; x < g.c; x++) { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < g.c && ny < g.r && g.cells[ny * g.c + nx].m) n++; } g.cells[y * g.c + x].n = n; }
        g.first = false;
        st.timer = setInterval(() => { st.time++; const t = body.querySelector('[data-el="cmtime"]'); if (t) t.textContent = String(st.time).padStart(3, '0'); }, 1000);
      }
      function open(i) {
        const g = st.g, c = g.cells[i]; if (g.over || c.o || c.f) return;
        if (g.first) plant(i);
        if (c.m) { g.over = true; clearInterval(st.timer); c.o = true; g.cells.forEach((x) => { if (x.m) x.o = true; }); K.beep(160, 260, 0.14, 'sawtooth'); UI.toast('Boom! Fim de jogo', 1500); render(); return; }
        const stack = [i];
        while (stack.length) { const k = stack.pop(); const cc = g.cells[k]; if (cc.o || cc.f) continue; cc.o = true; g.open++; if (cc.n === 0) { const x = k % g.c, y = Math.floor(k / g.c); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && ny >= 0 && nx < g.c && ny < g.r) stack.push(ny * g.c + nx); } } }
        if (g.open === g.c * g.r - g.m) { g.over = true; g.won = true; clearInterval(st.timer); const b = st.best[st.level]; if (!b || st.time < b) st.best[st.level] = st.time; save(); K.beep(880, 120, 0.12); setTimeout(() => K.beep(1320, 180, 0.12), 140); UI.notify({ title: 'Campo Minado Mamute', text: 'Você limpou o campo em ' + st.time + ' s!', icon: Icons.app('campo') }); }
        render();
      }
      function flag(i) {
        const g = st.g, c = g.cells[i]; if (g.over || c.o) return;
        c.f = !c.f; g.flags += c.f ? 1 : -1; K.beep(600, 40, 0.05); render();
      }
      function render() {
        const g = st.g, lv = LEVELS[st.level];
        const left = g.m - g.flags;
        body.innerHTML = '<section class="app-root pl cm" data-app="campo">' +
          '<div class="pl-row cm-bar"><div class="pl-chips">' + Object.keys(LEVELS).map((k) => '<button class="chip' + (k === st.level ? ' on' : '') + '" data-level="' + k + '">' + LEVELS[k][3] + '</button>').join('') + '</div>' +
          '<div class="cm-hud"><span>' + Icons.sym('tag') + '<b data-el="cmleft">' + left + '</b></span><span>' + Icons.sym('timer') + '<b data-el="cmtime">' + String(st.time).padStart(3, '0') + '</b></span><button class="chip cm-flag' + (st.flagMode ? ' on' : '') + '" data-act="flagmode">' + Icons.sym('flag') + 'Bandeira</button><button class="btn primary" data-act="new">' + Icons.sym('refresh') + 'Novo</button></div></div>' +
          '<div class="cm-grid" style="--cols:' + g.c + '" role="grid">' + g.cells.map((c, i) => {
            let cls = 'cm-cell', inner = '';
            if (c.o) { cls += c.m ? ' mine' : ' open'; if (!c.m && c.n) { cls += ' n' + c.n; inner = String(c.n); } else if (c.m) inner = '<i class="cm-bomb"></i>'; }
            else if (c.f) { cls += ' flag'; inner = Icons.sym('flag'); }
            else cls += ' hidden';
            return '<button class="' + cls + '" data-c="' + i + '" ' + (g.over ? 'disabled' : '') + ' aria-label="Casa ' + (i + 1) + '">' + inner + '</button>';
          }).join('') + '</div>' +
          '<div class="pl-note">' + (g.over ? (g.won ? 'Campo limpo em ' + st.time + ' s!' : 'Você abriu uma mina. Toque em Novo para jogar de novo.') : 'Toque para abrir uma casa. Ative “Bandeira” para marcar minas (ou toque com o botão direito). ' + (st.best[st.level] ? 'Recorde ' + lv[3] + ': ' + st.best[st.level] + ' s.' : '')) + '</div></section>';
      }
      body.addEventListener('contextmenu', (ev) => { const c = ev.target.closest('[data-c]'); if (c) { ev.preventDefault(); flag(Number(c.dataset.c)); } });
      body.addEventListener('click', (ev) => {
        const c = ev.target.closest('[data-c]'); if (c) { const i = Number(c.dataset.c); if (st.flagMode) flag(i); else if (st.g.cells[i].f) UI.toast('Casa com bandeira. Desative o modo Bandeira para abrir.', 1400); else open(i); return; }
        const l = ev.target.closest('[data-level]'); if (l) { st.level = l.dataset.level; save(); fresh(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'new') fresh();
        if (a.dataset.act === 'flagmode') { st.flagMode = !st.flagMode; render(); }
      });
      fresh();
      return { onClose() { clearInterval(st.timer); save(); return true; } };
    },
    menus(win) { return [{ title: 'Campo Minado', items: [{ label: 'Novo jogo', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Sudoku Mamute — gerado no aparelho, 3 níveis
     ====================================================================== */
  registerApp({
    id: 'sudoku', name: 'Sudoku Mamute', icon: 'sudoku', w: 0.9, h: 0.94, minW: 300, minH: 300, top: 0.16, singleton: true,
    mount(body, win) {
      const CLUES = { facil: 42, medio: 34, dificil: 27 };
      const P = LIB('Jogos', 'sudoku.json');
      const sv = K.readJSON(P, { level: 'medio', wins: 0 });
      const st = { level: sv.level || 'medio', wins: sv.wins || 0, sol: [], puz: [], grid: [], sel: -1, done: false };
      const save = () => K.writeJSON(P, { level: st.level, wins: st.wins });
      const ok = (g, i, v) => { const r = Math.floor(i / 9), c = i % 9, br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3; for (let k = 0; k < 9; k++) { if (g[r * 9 + k] === v && r * 9 + k !== i) return false; if (g[k * 9 + c] === v && k * 9 + c !== i) return false; } for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const k = (br + y) * 9 + bc + x; if (g[k] === v && k !== i) return false; } return true; };
      function solve(g, pos) {
        if (pos === 81) return true;
        if (g[pos]) return solve(g, pos + 1);
        const order = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (const v of order) { if (ok(g, pos, v)) { g[pos] = v; if (solve(g, pos + 1)) return true; g[pos] = 0; } }
        return false;
      }
      function gen() {
        const g = new Array(81).fill(0); solve(g, 0); st.sol = g.slice();
        const p = g.slice(); const idx = [...Array(81).keys()].sort(() => Math.random() - 0.5);
        let removed = 0; const target = 81 - CLUES[st.level];
        for (const i of idx) { if (removed >= target) break; p[i] = 0; removed++; }
        st.puz = p.slice(); st.grid = p.slice(); st.sel = -1; st.done = false;
      }
      function conflicts() { const bad = new Set(); for (let i = 0; i < 81; i++) { const v = st.grid[i]; if (!v) continue; const r = Math.floor(i / 9), c = i % 9; for (let k = 0; k < 9; k++) { const a = r * 9 + k, b = k * 9 + c; if (a !== i && st.grid[a] === v) { bad.add(i); bad.add(a); } if (b !== i && st.grid[b] === v) { bad.add(i); bad.add(b); } } const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const k = (br + y) * 9 + bc + x; if (k !== i && st.grid[k] === v) { bad.add(i); bad.add(k); } } } return bad; }
      function put(v) {
        if (st.sel < 0 || st.done || st.puz[st.sel]) return;
        st.grid[st.sel] = v; K.beep(v ? 660 : 380, 45, 0.06);
        if (v && st.grid.every((x) => x) && !conflicts().size) { st.done = true; st.wins++; save(); K.beep(880, 120, 0.12); setTimeout(() => K.beep(1320, 180, 0.12), 140); UI.toast('Sudoku resolvido! 🎉', 1800); UI.notify({ title: 'Sudoku Mamute', text: 'Você resolveu o sudoku no nível ' + st.level + '!', icon: Icons.app('sudoku') }); }
        render();
      }
      function render() {
        const bad = conflicts(); const left = st.grid.filter((x) => !x).length;
        body.innerHTML = '<section class="app-root pl sd" data-app="sudoku">' +
          '<div class="pl-row sd-bar"><div class="pl-chips">' + Object.keys(CLUES).map((k) => '<button class="chip' + (k === st.level ? ' on' : '') + '" data-level="' + k + '">' + k[0].toUpperCase() + k.slice(1) + '</button>').join('') + '</div><span class="sd-info">Faltam <b>' + left + '</b> · Vitórias <b>' + st.wins + '</b></span><button class="btn primary" data-act="new">' + Icons.sym('refresh') + 'Novo</button></div>' +
          '<div class="sd-wrap"><div class="sd-grid" role="grid">' + st.grid.map((v, i) => { const r = Math.floor(i / 9), c = i % 9; const brd = c % 3 === 2 && c !== 8 ? ' br' : '', bbd = r % 3 === 2 && r !== 8 ? ' bb' : ''; const cls = 'sd-cell' + (st.puz[i] ? ' fix' : '') + (i === st.sel ? ' sel' : '') + (bad.has(i) ? ' bad' : '') + brd + bbd; return '<button class="' + cls + '" data-s="' + i + '">' + (v || '') + '</button>'; }).join('') + '</div>' +
          '<div class="sd-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<button class="sd-num" data-n="' + n + '">' + n + '</button>').join('') + '<button class="sd-num sd-del" data-n="0" aria-label="Apagar">' + Icons.sym('xmark') + '</button></div></div>' +
          '<div class="pl-note">' + (st.done ? 'Resolvido! Toque em Novo para outro desafio.' : 'Toque numa casa vazia e depois no número. Números repetidos na linha, coluna ou bloco ficam marcados em vermelho. O tabuleiro é gerado no aparelho.') + '</div></section>';
      }
      body.addEventListener('click', (ev) => {
        const s = ev.target.closest('[data-s]'); if (s) { st.sel = Number(s.dataset.s); render(); return; }
        const n = ev.target.closest('[data-n]'); if (n) { put(Number(n.dataset.n)); return; }
        const l = ev.target.closest('[data-level]'); if (l) { st.level = l.dataset.level; save(); gen(); render(); return; }
        if (ev.target.closest('[data-act="new"]')) { gen(); render(); }
      });
      gen(); render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Sudoku', items: [{ label: 'Novo jogo', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     2048 Mamute — deslize para juntar os números
     ====================================================================== */
  registerApp({
    id: 'jogo2048', name: '2048 Mamute', icon: 'jogo2048', w: 0.8, h: 0.94, minW: 270, minH: 300, top: 0.16, singleton: true,
    mount(body, win) {
      const P = LIB('Jogos', '2048.json');
      const sv = K.readJSON(P, { best: 0 });
      const st = { b: new Array(16).fill(0), score: 0, best: sv.best || 0, over: false, won: false };
      const save = () => K.writeJSON(P, { best: st.best });
      function add() { const empty = st.b.map((v, i) => v ? -1 : i).filter((i) => i >= 0); if (!empty.length) return; const i = empty[Math.floor(Math.random() * empty.length)]; st.b[i] = Math.random() < 0.9 ? 2 : 4; }
      function fresh() { st.b = new Array(16).fill(0); st.score = 0; st.over = false; st.won = false; add(); add(); render(); }
      function slide(row) { const a = row.filter((v) => v); const out = []; let gain = 0; for (let i = 0; i < a.length; i++) { if (a[i] === a[i + 1]) { out.push(a[i] * 2); gain += a[i] * 2; i++; } else out.push(a[i]); } while (out.length < 4) out.push(0); return { out, gain }; }
      function move(dir) {
        if (st.over) return;
        const b = st.b.slice(); let moved = false, gain = 0;
        for (let i = 0; i < 4; i++) {
          let line;
          if (dir === 'left') line = [b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3]];
          else if (dir === 'right') line = [b[i * 4 + 3], b[i * 4 + 2], b[i * 4 + 1], b[i * 4]];
          else if (dir === 'up') line = [b[i], b[4 + i], b[8 + i], b[12 + i]];
          else line = [b[12 + i], b[8 + i], b[4 + i], b[i]];
          const r = slide(line); gain += r.gain;
          if (r.out.join() !== line.join()) moved = true;
          if (dir === 'left') r.out.forEach((v, k) => { b[i * 4 + k] = v; });
          else if (dir === 'right') r.out.forEach((v, k) => { b[i * 4 + 3 - k] = v; });
          else if (dir === 'up') r.out.forEach((v, k) => { b[k * 4 + i] = v; });
          else r.out.forEach((v, k) => { b[(3 - k) * 4 + i] = v; });
        }
        if (!moved) return;
        st.b = b; st.score += gain; if (st.score > st.best) { st.best = st.score; save(); }
        add();
        if (st.b.indexOf(2048) >= 0 && !st.won) { st.won = true; UI.toast('2048! Você chegou lá 🎉', 2000); UI.notify({ title: '2048 Mamute', text: 'Você juntou o bloco 2048!', icon: Icons.app('jogo2048') }); }
        if (!canMove()) { st.over = true; UI.toast('Sem jogadas. Fim de jogo!', 1700); }
        K.beep(520 + Math.min(400, gain * 2), 45, 0.05);
        render();
      }
      function canMove() { if (st.b.indexOf(0) >= 0) return true; for (let i = 0; i < 16; i++) { if (i % 4 < 3 && st.b[i] === st.b[i + 1]) return true; if (i < 12 && st.b[i] === st.b[i + 4]) return true; } return false; }
      function render() {
        body.innerHTML = '<section class="app-root pl g2" data-app="jogo2048">' +
          '<div class="g2-head"><div class="g2-sc"><small>Pontos</small><b data-el="g2score">' + st.score + '</b></div><div class="g2-sc best"><small>Recorde</small><b>' + st.best + '</b></div><button class="btn primary" data-act="new">' + Icons.sym('refresh') + 'Novo</button></div>' +
          '<div class="g2-grid">' + st.b.map((v) => '<div class="g2-tile' + (v ? ' t' + Math.min(v, 4096) : ' empty') + (v >= 128 ? ' big' : '') + '">' + (v || '') + '</div>').join('') + (st.over ? '<div class="g2-over"><b>Fim de jogo</b><small>' + st.score + ' pontos</small><button class="btn primary" data-act="new">Jogar de novo</button></div>' : '') + '</div>' +
          '<div class="g2-pad"><button class="g2-d" data-dir="up" aria-label="Cima">' + Icons.sym('chevronUp') + '</button><div><button class="g2-d" data-dir="left" aria-label="Esquerda">' + Icons.sym('chevronLeft') + '</button><button class="g2-d" data-dir="down" aria-label="Baixo">' + Icons.sym('chevronDown') + '</button><button class="g2-d" data-dir="right" aria-label="Direita">' + Icons.sym('chevronRight') + '</button></div></div>' +
          '<div class="pl-note">Use as setas do teclado, deslize o dedo na grade ou toque nas setas. Cada número dobrado soma pontos.</div></section>';
      }
      const onKey = (e) => { if (!focused(win)) return; const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key]; if (!k) return; e.preventDefault(); move(k); };
      window.addEventListener('keydown', onKey);
      let tx = 0, ty = 0;
      body.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
      body.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; const dx = t.clientX - tx, dy = t.clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }, { passive: true });
      body.addEventListener('click', (ev) => { const d = ev.target.closest('[data-dir]'); if (d) { move(d.dataset.dir); return; } if (ev.target.closest('[data-act="new"]')) fresh(); });
      fresh();
      return { onClose() { window.removeEventListener('keydown', onKey); save(); return true; } };
    },
    menus(win) { return [{ title: '2048', items: [{ label: 'Novo jogo', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Cobra Mamute — snake em canvas com toque, setas e pausa
     ====================================================================== */
  registerApp({
    id: 'cobra', name: 'Cobra Mamute', icon: 'cobra', w: 0.82, h: 0.94, minW: 280, minH: 300, top: 0.16, singleton: true,
    mount(body, win) {
      const P = LIB('Jogos', 'cobra.json');
      const sv = K.readJSON(P, { best: 0 });
      const COLS = 20, ROWS = 14, CELL = 20;
      const st = { snake: [], dir: { x: 1, y: 0 }, next: [], food: { x: 10, y: 7 }, score: 0, best: sv.best || 0, over: false, paused: false, iv: 0, speed: 170, grow: 0 };
      const save = () => K.writeJSON(P, { best: st.best });
      function placeFood() { const free = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!st.snake.some((s) => s.x === x && s.y === y)) free.push({ x, y }); st.food = free[Math.floor(Math.random() * free.length)] || { x: 0, y: 0 }; }
      function fresh() {
        st.snake = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }]; st.dir = { x: 1, y: 0 }; st.next = []; st.score = 0; st.over = false; st.paused = false; st.grow = 0; st.speed = 170;
        placeFood(); start(); render();
      }
      function start() { clearInterval(st.iv); st.iv = setInterval(tick, st.speed); }
      function tick() {
        if (st.over || st.paused) return;
        if (st.next.length) { const d = st.next.shift(); if (d.x !== -st.dir.x || d.y !== -st.dir.y) st.dir = d; }
        const h = { x: st.snake[0].x + st.dir.x, y: st.snake[0].y + st.dir.y };
        if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || st.snake.some((s, i) => i < st.snake.length - (st.grow ? 0 : 1) && s.x === h.x && s.y === h.y)) {
          st.over = true; clearInterval(st.iv); if (st.score > st.best) { st.best = st.score; save(); }
          K.beep(180, 260, 0.14, 'sawtooth'); UI.toast('Fim de jogo! ' + st.score + ' pontos', 1700); render(); return;
        }
        st.snake.unshift(h);
        if (h.x === st.food.x && h.y === st.food.y) { st.score += 10; st.grow += 1; K.beep(880, 70, 0.09); placeFood(); if (st.speed > 90) { st.speed -= 6; start(); } if (st.score > st.best) { st.best = st.score; save(); } } else st.snake.pop();
        draw();
      }
      function draw() {
        const cv = body.querySelector('canvas'); if (!cv) return;
        const ctx = cv.getContext('2d'); const W = COLS * CELL, H = ROWS * CELL;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(10,16,30,0.55)'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(120,160,255,0.08)'; ctx.lineWidth = 1;
        for (let x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke(); }
        for (let y = 1; y < ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke(); }
        ctx.fillStyle = '#FF5252'; ctx.beginPath(); ctx.arc(st.food.x * CELL + CELL / 2, st.food.y * CELL + CELL / 2, CELL * 0.36, 0, Math.PI * 2); ctx.fill();
        st.snake.forEach((s, i) => { ctx.fillStyle = i === 0 ? '#7BE8A0' : i % 2 ? '#2FA85A' : '#27A04F'; const r = 5; const x = s.x * CELL + 1, y = s.y * CELL + 1, w = CELL - 2, h = CELL - 2; ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill(); });
        if (st.paused || st.over) { ctx.fillStyle = 'rgba(6,10,20,0.6)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(st.over ? 'Fim de jogo' : 'Pausado', W / 2, H / 2 - 4); ctx.font = '12px system-ui, sans-serif'; ctx.fillText(st.over ? 'Toque em Novo para jogar de novo' : 'Toque em Continuar ou pressione Espaço', W / 2, H / 2 + 18); }
      }
      function render() {
        body.innerHTML = '<section class="app-root pl cb" data-app="cobra">' +
          '<div class="cb-head"><span>' + Icons.sym('cobra') + 'Pontos <b data-el="cbscore">' + st.score + '</b></span><span>Recorde <b>' + st.best + '</b></span><button class="btn" data-act="pause">' + Icons.sym(st.paused ? 'play' : 'pause') + (st.paused ? 'Continuar' : 'Pausar') + '</button><button class="btn primary" data-act="new">' + Icons.sym('refresh') + 'Novo</button></div>' +
          '<div class="cb-stage"><canvas width="' + (COLS * CELL) + '" height="' + (ROWS * CELL) + '" aria-label="Jogo da cobra"></canvas></div>' +
          '<div class="cb-pad"><button class="cb-d up" data-dir="up" aria-label="Cima">' + Icons.sym('chevronUp') + '</button><button class="cb-d left" data-dir="left" aria-label="Esquerda">' + Icons.sym('chevronLeft') + '</button><button class="cb-d down" data-dir="down" aria-label="Baixo">' + Icons.sym('chevronDown') + '</button><button class="cb-d right" data-dir="right" aria-label="Direita">' + Icons.sym('chevronRight') + '</button></div>' +
          '<div class="pl-note">Setas ou WASD no teclado, deslize o dedo na tela ou use os botões. Espaço pausa. Cada fruta vale 10 pontos e a cobra fica um pouquinho mais rápida.</div></section>';
        draw();
      }
      function turn(d) { const v = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d]; if (!v) return; const last = st.next.length ? st.next[st.next.length - 1] : st.dir; if (v.x === -last.x && v.y === -last.y) return; if (v.x === last.x && v.y === last.y) return; st.next.push(v); if (st.next.length > 3) st.next.shift(); }
      const onKey = (e) => {
        if (!focused(win)) return;
        const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key];
        if (k) { e.preventDefault(); turn(k); return; }
        if (e.key === ' ' || e.key === 'p') { e.preventDefault(); st.paused = !st.paused; render(); }
      };
      window.addEventListener('keydown', onKey);
      let tx = 0, ty = 0;
      body.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
      body.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; const dx = t.clientX - tx, dy = t.clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return; turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }, { passive: true });
      body.addEventListener('click', (ev) => {
        const d = ev.target.closest('[data-dir]'); if (d) { turn(d.dataset.dir); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'new') fresh();
        if (a.dataset.act === 'pause') { if (st.over) return; st.paused = !st.paused; render(); }
      });
      fresh();
      return { onClose() { clearInterval(st.iv); save(); return true; } };
    },
    menus(win) { return [{ title: 'Cobra Mamute', items: [{ label: 'Novo jogo', icon: 'refresh', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, closeItem(win)] }]; },
  });
})();
