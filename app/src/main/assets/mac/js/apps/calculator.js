/* ==========================================================================
   Mamute — apps/calculator.js
   Calculadora: visual da Calculadora do macOS (escura), com teclado físico
   opcional e teclas grandes para toque.
   ========================================================================== */
(() => {
  const OPS = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };

  function round(n) {
    if (!isFinite(n)) return 'Erro';
    const r = parseFloat(Number(n).toPrecision(12));
    return String(r);
  }

  function fmtDisplay(s) {
    if (s == null || s === '') return '0';
    if (s === 'Erro') return s;
    let neg = s.startsWith('-');
    let t = neg ? s.slice(1) : s;
    if (/e/i.test(t)) return (neg ? '-' : '') + t;
    let [i, f] = t.split('.');
    i = (i || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const out = i + (t.includes('.') ? ',' + (f || '') : '');
    return (neg ? '-' : '') + out;
  }

  function fact(n) {
    if (!isFinite(n) || n < 0 || Math.floor(n) !== n || n > 170) return NaN;
    let r = 1; for (let i = 2; i <= n; i++) r *= i; return r;
  }

  function mount(body, win) {
    const st = { cur: '0', acc: null, op: null, wait: false, expr: '', lastKey: null, err: false, sci: !!Store.get('calcSci'), deg: Store.get('calcDeg') !== false };

    body.innerHTML = `
      <div class="calc app-root">
        <div class="calc-display">
          <div class="calc-top"><span class="calc-mode" data-el="cmode">Básica</span><button class="calc-sci-tog" data-k="sci" aria-label="Alternar calculadora científica">ƒ(x) Científica</button></div>
          <div class="calc-expr"></div>
          <div class="calc-num">0</div>
        </div>
        <div class="calc-sci-keys" aria-label="Teclas científicas">
          <button class="ck sci" data-k="fn" data-fn="deg" data-el="cdeg">DEG</button>
          <button class="ck sci" data-k="fn" data-fn="sin">sin</button>
          <button class="ck sci" data-k="fn" data-fn="cos">cos</button>
          <button class="ck sci" data-k="fn" data-fn="tan">tan</button>
          <button class="ck sci" data-k="fn" data-fn="pi">π</button>
          <button class="ck sci" data-k="fn" data-fn="sqrt">√</button>
          <button class="ck sci" data-k="fn" data-fn="sqr">x²</button>
          <button class="ck sci" data-k="op" data-op="^">xʸ</button>
          <button class="ck sci" data-k="fn" data-fn="log">log</button>
          <button class="ck sci" data-k="fn" data-fn="ln">ln</button>
          <button class="ck sci" data-k="fn" data-fn="inv">1/x</button>
          <button class="ck sci" data-k="fn" data-fn="fact">n!</button>
          <button class="ck sci" data-k="fn" data-fn="e">e</button>
          <button class="ck sci" data-k="fn" data-fn="exp10">10ˣ</button>
          <button class="ck sci" data-k="fn" data-fn="abs">|x|</button>
        </div>
        <div class="calc-keys">
          <button class="ck fn" data-k="ac">AC</button>
          <button class="ck fn" data-k="sign">±</button>
          <button class="ck fn" data-k="pct">%</button>
          <button class="ck op" data-k="op" data-op="/">÷</button>
          <button class="ck" data-k="d" data-d="7">7</button>
          <button class="ck" data-k="d" data-d="8">8</button>
          <button class="ck" data-k="d" data-d="9">9</button>
          <button class="ck op" data-k="op" data-op="*">×</button>
          <button class="ck" data-k="d" data-d="4">4</button>
          <button class="ck" data-k="d" data-d="5">5</button>
          <button class="ck" data-k="d" data-d="6">6</button>
          <button class="ck op" data-k="op" data-op="-">−</button>
          <button class="ck" data-k="d" data-d="1">1</button>
          <button class="ck" data-k="d" data-d="2">2</button>
          <button class="ck" data-k="d" data-d="3">3</button>
          <button class="ck op" data-k="op" data-op="+">+</button>
          <button class="ck zero" data-k="d" data-d="0">0</button>
          <button class="ck" data-k="dot">,</button>
          <button class="ck op" data-k="eq">=</button>
        </div>
      </div>`;

    const root = body.querySelector('.calc');
    const numEl = root.querySelector('.calc-num');
    const exprEl = root.querySelector('.calc-expr');
    const acBtn = root.querySelector('[data-k="ac"]');

    function render() {
      const text = fmtDisplay(st.cur);
      numEl.textContent = text;
      numEl.classList.toggle('small', text.length > 9);
      exprEl.textContent = st.expr;
      acBtn.textContent = (st.cur !== '0' || st.op || st.wait) ? 'C' : 'AC';
      root.querySelectorAll('.ck.op[data-op]').forEach((b) => b.classList.toggle('active', !!st.op && b.dataset.op === st.op && st.wait));
      root.classList.toggle('sci', !!st.sci);
      const md = root.querySelector('[data-el="cmode"]'); if (md) md.textContent = st.sci ? (st.deg ? 'Científica · graus' : 'Científica · radianos') : 'Básica';
      const tg = root.querySelector('.calc-sci-tog'); if (tg) { tg.classList.toggle('on', !!st.sci); tg.setAttribute('aria-pressed', st.sci ? 'true' : 'false'); }
      const dg = root.querySelector('[data-el="cdeg"]'); if (dg) dg.textContent = st.deg ? 'DEG' : 'RAD';
    }

    function reset() { st.cur = '0'; st.acc = null; st.op = null; st.wait = false; st.expr = ''; st.err = false; }
    function clearEntry() { st.cur = '0'; st.wait = false; }

    function digit(d) {
      if (st.err) reset();
      if (st.wait) { st.cur = d; st.wait = false; }
      else if (st.cur === '0') st.cur = d;
      else if (st.cur.replace('-', '').replace('.', '').length < 12) st.cur += d;
    }
    function dot() {
      if (st.err) reset();
      if (st.wait) { st.cur = '0.'; st.wait = false; return; }
      if (!st.cur.includes('.')) st.cur += '.';
    }
    function sign() { if (st.cur !== '0') st.cur = st.cur.startsWith('-') ? st.cur.slice(1) : '-' + st.cur; }
    function pct() { st.cur = round(parseFloat(st.cur) / 100); }

    function compute() {
      const a = st.acc, b = parseFloat(st.cur);
      let r;
      if (st.op === '+') r = a + b;
      else if (st.op === '-') r = a - b;
      else if (st.op === '*') r = a * b;
      else if (st.op === '/') r = b === 0 ? NaN : a / b;
      else if (st.op === '^') r = Math.pow(a, b);
      else r = b;
      if (!isFinite(r)) { st.err = true; st.cur = 'Erro'; st.acc = null; st.op = null; st.wait = true; st.expr = ''; return; }
      st.cur = round(r);
    }

    function setOp(op) {
      if (st.err) return;
      if (st.op && !st.wait) {
        const left = st.acc;
        compute();
        st.expr = `${fmtDisplay(round(left))} ${OPS[op]}`;
      } else {
        st.expr = `${fmtDisplay(st.cur)} ${OPS[op]}`;
      }
      st.acc = parseFloat(st.cur);
      st.op = op;
      st.wait = true;
    }

    function equals() {
      if (st.err || !st.op) return;
      const a = st.acc, b = parseFloat(st.cur);
      st.expr = `${fmtDisplay(round(a))} ${OPS[st.op]} ${fmtDisplay(st.cur)} =`;
      compute();
      st.op = null; st.acc = null; st.wait = true;
    }

    /* v2.0.0 — modo científico: funções aplicadas na hora ao número atual. */
    function applyFn(fn) {
      if (fn === 'deg') { st.deg = !st.deg; Store.set('calcDeg', st.deg); return; }
      if (st.err) reset();
      const x = parseFloat(st.cur);
      const rad = (v) => st.deg ? v * Math.PI / 180 : v;
      if (fn === 'pi') { st.cur = String(Math.PI); st.wait = false; st.expr = 'π'; return; }
      if (fn === 'e') { st.cur = String(Math.E); st.wait = false; st.expr = 'e'; return; }
      let r;
      if (fn === 'sin') r = Math.sin(rad(x));
      else if (fn === 'cos') r = Math.cos(rad(x));
      else if (fn === 'tan') r = Math.tan(rad(x));
      else if (fn === 'sqrt') r = x < 0 ? NaN : Math.sqrt(x);
      else if (fn === 'sqr') r = x * x;
      else if (fn === 'log') r = x <= 0 ? NaN : Math.log10(x);
      else if (fn === 'ln') r = x <= 0 ? NaN : Math.log(x);
      else if (fn === 'inv') r = x === 0 ? NaN : 1 / x;
      else if (fn === 'fact') r = fact(x);
      else if (fn === 'exp10') r = Math.pow(10, x);
      else if (fn === 'abs') r = Math.abs(x);
      else return;
      const label = { sin: 'sin', cos: 'cos', tan: 'tan', sqrt: '√', sqr: 'sqr', log: 'log', ln: 'ln', inv: '1/', fact: '!', exp10: '10^', abs: 'abs' }[fn] || fn;
      if (!isFinite(r)) { st.err = true; st.cur = 'Erro'; st.expr = label + '(' + fmtDisplay(st.cur) + ')'; st.wait = true; return; }
      const rn = round(r);
      st.expr = label + '(' + fmtDisplay(String(rn)) + ')';
      st.cur = rn; st.wait = false;
    }

    function press(k, op, d, fn) {
      if (k === 'sci') { st.sci = !st.sci; Store.set('calcSci', st.sci); }
      else if (k === 'fn') applyFn(fn);
      else if (k === 'd') digit(d);
      else if (k === 'dot') dot();
      else if (k === 'sign') sign();
      else if (k === 'pct') pct();
      else if (k === 'op') setOp(op);
      else if (k === 'eq') equals();
      else if (k === 'ac') {
        if (st.cur !== '0' || st.op || st.wait) clearEntry(); else reset();
      }
      U.haptic(5);
      render();
    }

    root.addEventListener('click', (e) => {
      const b = e.target.closest('.ck, .calc-sci-tog');
      if (!b) return;
      press(b.dataset.k, b.dataset.op, b.dataset.d, b.dataset.fn);
    });

    function onKey(e) {
      if (WM.focused() !== win) return;
      const k = e.key;
      if (/^[0-9]$/.test(k)) { press('d', null, k); e.preventDefault(); }
      else if (k === ',' || k === '.') { press('dot'); e.preventDefault(); }
      else if (k === '+' || k === '-' || k === '*' || k === 'x' || k === 'X' || k === '/') { press('op', k === 'x' || k === 'X' ? '*' : k); e.preventDefault(); }
      else if (k === 'Enter' || k === '=') { press('eq'); e.preventDefault(); }
      else if (k === 'Escape') { reset(); render(); e.preventDefault(); }
      else if (k === 'Backspace') { if (st.cur.length > 1) st.cur = st.cur.slice(0, -1); else st.cur = '0'; render(); e.preventDefault(); }
      else if (k === '%') { press('pct'); e.preventDefault(); }
    }
    window.addEventListener('keydown', onKey);

    render();

    return {
      onClose() { window.removeEventListener('keydown', onKey); return true; },
    };
  }

  registerApp({
    id: 'calculator', name: 'Calculadora Mamute', icon: 'calculator', w: 0.9, h: 0.86, maxW: 420, maxH: 600, minW: 250, minH: 380, top: 0.22,
    menus(win) {
      return [{ title: 'Visualizar', items: [
        { label: 'Modo científico', icon: 'ruler', action: () => { const b = win.el.querySelector('[data-k="sci"]'); if (b) b.click(); } },
        { label: 'Limpar', icon: 'refresh', shortcut: 'Esc', action: () => { const b = win.el.querySelector('[data-k="ac"]'); if (b) b.click(); } },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
