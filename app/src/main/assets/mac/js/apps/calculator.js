/* ==========================================================================
   Mamute — apps/calculator.js
   Calculadora: visual da Calculadora do macOS (escura), com teclado físico
   opcional e teclas grandes para toque.
   ========================================================================== */
(() => {
  const OPS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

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

  function mount(body, win) {
    const st = { cur: '0', acc: null, op: null, wait: false, expr: '', lastKey: null, err: false };

    body.innerHTML = `
      <div class="calc app-root">
        <div class="calc-display">
          <div class="calc-expr"></div>
          <div class="calc-num">0</div>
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

    function press(k, op, d) {
      if (k === 'd') digit(d);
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

    root.querySelector('.calc-keys').addEventListener('click', (e) => {
      const b = e.target.closest('.ck');
      if (!b) return;
      press(b.dataset.k, b.dataset.op, b.dataset.d);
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
    id: 'calculator', name: 'Calculadora Mamute', icon: 'calculator', w: 0.82, h: 0.66, maxW: 340, maxH: 540, minW: 250, minH: 380, top: 0.3,
    menus(win) {
      return [{ title: 'Visualizar', items: [
        { label: 'Limpar', icon: 'refresh', shortcut: 'Esc', action: () => { const b = win.el.querySelector('[data-k="ac"]'); if (b) b.click(); } },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
