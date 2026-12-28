/* ==========================================================================
   Mamute — apps/terminal.js
   Terminal.app: a real (simulated) zsh over the sandboxed filesystem.
   ANSI colours, history, tab completion, pipes and redirects via Shell.
   ========================================================================== */
(() => {
  const ANAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

  function applySgr(s, codeStr) {
    const codes = codeStr === '' ? [0] : codeStr.split(';').map((x) => Number(x || 0));
    for (let i = 0; i < codes.length; i++) {
      const c = codes[i];
      if (c === 0) { s.fg = null; s.bg = null; s.bold = s.dim = s.italic = s.ul = s.strike = s.inv = false; }
      else if (c === 1) s.bold = true;
      else if (c === 2) s.dim = true;
      else if (c === 3) s.italic = true;
      else if (c === 4) s.ul = true;
      else if (c === 7) s.inv = true;
      else if (c === 9) s.strike = true;
      else if (c === 22) { s.bold = false; s.dim = false; }
      else if (c === 23) s.italic = false;
      else if (c === 24) s.ul = false;
      else if (c === 27) s.inv = false;
      else if (c === 29) s.strike = false;
      else if (c >= 30 && c <= 37) s.fg = c - 30;
      else if (c >= 90 && c <= 97) s.fg = c - 90 + 8;
      else if (c === 39) s.fg = null;
      else if (c >= 40 && c <= 47) s.bg = c - 40;
      else if (c >= 100 && c <= 107) s.bg = c - 100 + 8;
      else if (c === 49) s.bg = null;
      else if (c === 38 || c === 48) {
        if (codes[i + 1] === 5) i += 2;
        else if (codes[i + 1] === 2) i += 4;
      }
    }
  }

  function clsFor(s) {
    const c = [];
    if (s.fg != null) c.push('a-' + (s.fg >= 8 ? 'bright-' : '') + ANAMES[s.fg % 8]);
    if (s.bg != null) c.push('a-bg-' + ANAMES[s.bg % 8]);
    if (s.bold) c.push('a-bold');
    if (s.dim) c.push('a-dim');
    if (s.italic) c.push('a-italic');
    if (s.ul) c.push('a-underline');
    if (s.strike) c.push('a-strike');
    if (s.inv) c.push('a-inv');
    return c.join(' ');
  }

  function ansiToHtml(text) {
    const s = { fg: null, bg: null, bold: false, dim: false, italic: false, ul: false, strike: false, inv: false };
    let out = '', cur = '';
    const flush = () => {
      if (!cur) return;
      const cls = clsFor(s);
      out += cls ? `<span class="${cls}">${U.esc(cur)}</span>` : U.esc(cur);
      cur = '';
    };
    let i = 0;
    const src = String(text == null ? '' : text);
    while (i < src.length) {
      const ch = src[i];
      if (ch === '\x1b') {
        const rest = src.slice(i, i + 24);
        const m = /^\x1b\[([0-9;]*)m/.exec(rest);
        if (m) { flush(); applySgr(s, m[1]); i += m[0].length; continue; }
        const other = /^\x1b\[[0-9;?]*[A-Za-z]/.exec(rest);
        if (other) { i += other[0].length; continue; }
        const osc = /^\x1b\][^\x07]*\x07/.exec(rest);
        if (osc) { i += osc[0].length; continue; }
        i++; continue;
      }
      if (ch === '\r') { i++; continue; }
      cur += ch; i++;
    }
    flush();
    return out;
  }

  const hostFromStore = () => {
    const h = String(Store.get('macName') || 'Mac').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return h || 'mac';
  };

  function prettyPath(sess) {
    const c = sess.cwd;
    if (c === sess.home) return '~';
    if (c.startsWith(sess.home + '/')) return '~' + c.slice(sess.home.length);
    return c;
  }

  function promptHtml(sess) {
    const lx = !!(window.MamuteLinux && MamuteLinux.ready);
    return `<span class="p-user">${U.esc(sess.user)}</span><span class="p-sign">@</span><span class="p-host">${U.esc(lx ? 'mamute-linux' : sess.host)}</span> <span class="p-path">${U.esc(prettyPath(sess))}</span> <span class="p-sign">${lx ? '$' : '%'}</span> `;
  }

  function mount(body, win, opts) {
    let savedHist = [];
    try { savedHist = JSON.parse(Store.get('terminalHistory', '[]')) || []; } catch (e) { savedHist = []; }

    const makeSess = (cwd) => ({
      cwd: FS.normalize(cwd || FS.home()),
      user: Store.get('username') || 'usuario',
      host: hostFromStore(),
      home: FS.home(),
      history: savedHist.slice(-300),
      env: { USER: Store.get('username') || 'usuario', HOME: FS.home(), SHELL: '/bin/zsh', TERM: 'xterm-256color', LANG: 'pt_BR.UTF-8', PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin' },
      startedAt: Date.now(),
      cols: 80,
      clipboard: '',
      vars: {},
      aliases: {},
    });
    const firstSess = makeSess(opts && opts.cwd);
    /* v2.1.0: abas — cada uma tem a própria sessão (pasta, histórico, variáveis, aliases) e a própria saída */
    const tabs = [{ sess: firstSess, out: '', draft: '', histIdx: firstSess.history.length, title: 'zsh' }];
    let cur = 0;
    let sess = firstSess;

    body.innerHTML = `
      <div class="term app-root focused">
        <div class="term-tabs">
          <div class="term-tablist" role="tablist" aria-label="Abas do terminal"></div>
          <button class="term-tabadd" type="button" title="Nova aba" aria-label="Nova aba">${Icons.sym('plus')}</button>
          <span class="term-tabspace"></span>
          <button class="term-tool" type="button" data-t="copy" title="Copiar saída" aria-label="Copiar saída">${Icons.sym('copy')}</button>
          <button class="term-tool" type="button" data-t="paste" title="Colar na linha" aria-label="Colar">${Icons.sym('doc')}</button>
          <button class="term-tool" type="button" data-t="clear" title="Limpar tela" aria-label="Limpar tela">${Icons.sym('trash')}</button>
        </div>
        <div class="term-scroll" id="term-scroll-${win.id}">
          <div class="term-out"></div>
          <div class="term-input-line"><span class="term-prompt"></span><span class="term-typed"></span><span class="term-caret"></span></div>
        </div>
        <div class="term-keys">
          <button data-k="esc" title="Limpar linha">esc</button>
          <button data-k="tab" title="Completar">tab</button>
          <button data-k="ctrlc" title="Cancelar">ctrl-c</button>
          <button data-k="bs" title="Apagar">⌫</button>
          <button data-k="up" title="Comando anterior">${Icons.sym('arrowUp')}</button>
          <button data-k="down" title="Próximo comando">${Icons.sym('arrowDown')}</button>
          <button data-k="mic" class="k-accent" title="Ditar comando" aria-label="Ditar comando">${Icons.sym('mic')}<span class="mic-label">Ditar</span></button>
          <span class="k-grow"></span>
          <button data-k="kb" class="k-accent" title="Teclado">${Icons.sym('text')}</button>
        </div>
        <textarea class="term-hidden-input" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Entrada do terminal"></textarea>
      </div>`;

    const root = body.querySelector('.term');
    const scrollEl = root.querySelector('.term-scroll');
    const outEl = root.querySelector('.term-out');
    const promptEl = root.querySelector('.term-prompt');
    const typedEl = root.querySelector('.term-typed');
    const ta = root.querySelector('.term-hidden-input');
    const tablist = root.querySelector('.term-tablist');

    let histIdx = sess.history.length;
    let draft = '';
    let lastCtrlC = 0;
    let voiceSession = null;
    let voiceCounter = 0;

    function scrollDown() { scrollEl.scrollTop = scrollEl.scrollHeight; }

    function write(html, raw) {
      const span = document.createElement('div');
      span.className = 'tline';
      span.innerHTML = html;
      outEl.appendChild(span);
      scrollDown();
    }

    function printAnsi(text) {
      if (!text) return;
      const html = ansiToHtml(text);
      // one block per call; newlines inside are preserved by pre-wrap
      const div = document.createElement('div');
      div.innerHTML = html;
      outEl.appendChild(div);
      scrollDown();
      syncTab();
    }

    function printLine(html) { write(html); }

    /* ------------------------------------------------------------ abas (v2.1.0) */
    function syncTab() { tabs[cur].out = outEl.innerHTML; tabs[cur].draft = ta.value; tabs[cur].histIdx = histIdx; }
    function renderTabs() {
      if (!tablist) return;
      tablist.innerHTML = tabs.map((t, i) => `<div class="term-tab${i === cur ? ' on' : ''}" role="tab" aria-selected="${i === cur ? 'true' : 'false'}" data-tab="${i}"><span class="tt-ico">${Icons.sym('terminal')}</span><span class="tt-name">${U.esc(t.title)}</span>${tabs.length > 1 ? `<button class="tt-x" type="button" data-tabx="${i}" aria-label="Fechar aba">${Icons.sym('xmark')}</button>` : ''}</div>`).join('');
    }
    function updateTitle() {
      try { WM.setTitle(win, tabs.length > 1 ? 'Terminal Mamute — ' + tabs[cur].title : 'Terminal Mamute'); } catch (e) {}
    }
    function switchTab(i) {
      if (i === cur || i < 0 || i >= tabs.length) return;
      syncTab();
      cur = i; sess = tabs[cur].sess; histIdx = tabs[cur].histIdx;
      outEl.innerHTML = tabs[cur].out || '';
      ta.value = tabs[cur].draft || ''; typedEl.textContent = ta.value;
      refreshPrompt(); renderTabs(); updateTitle(); scrollDown();
      try { ta.focus({ preventScroll: true }); } catch (e) {}
    }
    function newTab() {
      syncTab();
      const ns = makeSess(sess.cwd);
      ns.history = sess.history.slice(); ns.vars = Object.assign({}, sess.vars); ns.aliases = Object.assign({}, sess.aliases);
      tabs.push({ sess: ns, out: '', draft: '', histIdx: ns.history.length, title: 'zsh' });
      cur = tabs.length - 1; sess = ns; histIdx = ns.history.length; draft = '';
      outEl.innerHTML = ''; ta.value = ''; typedEl.textContent = '';
      refreshPrompt(); renderTabs(); updateTitle();
      printAnsi('\x1b[2mNova aba — mesma pasta, mesmo histórico, sessão própria.\x1b[0m\n');
      try { ta.focus({ preventScroll: true }); } catch (e) {}
    }
    function closeTab(i) {
      if (tabs.length <= 1) { WM.close(win); return; }
      const wasCur = i === cur;
      if (wasCur) syncTab();
      tabs.splice(i, 1);
      if (i < cur) cur--;
      if (cur >= tabs.length) cur = tabs.length - 1;
      if (wasCur) {
        sess = tabs[cur].sess; histIdx = tabs[cur].histIdx;
        outEl.innerHTML = tabs[cur].out || '';
        ta.value = tabs[cur].draft || ''; typedEl.textContent = ta.value;
      }
      refreshPrompt(); renderTabs(); updateTitle(); scrollDown();
    }
    function copyOut() {
      const text = (outEl.innerText || '').replace(/\u00a0/g, ' ').trimEnd();
      if (!text) { UI.toast('Nada para copiar ainda', 1300); return; }
      try {
        if (window.PlusKit && PlusKit.copy) { PlusKit.copy(text, 'Saída copiada (' + text.length + ' caracteres)'); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text);
      } catch (e) {}
      UI.toast('Saída copiada', 1300);
    }
    function pasteLine() {
      const insert = (t) => { if (t == null) return; setLine(ta.value + String(t).replace(/\r?\n/g, ' ')); try { ta.focus({ preventScroll: true }); } catch (e) {} };
      const fallback = () => UI.sheet({ title: 'Colar no terminal', message: 'Cole aqui o texto para inserir na linha de comando.', input: true, value: ta.value, confirmLabel: 'Inserir', maxlength: 2000 }).then((v) => { if (v != null) insert(String(v).slice(ta.value.length)); });
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then((t) => { if (t) insert(t); else fallback(); }).catch(fallback);
        } else fallback();
      } catch (e) { fallback(); }
    }
    if (tablist) {
      tablist.addEventListener('click', (e) => {
        const x = e.target.closest('[data-tabx]');
        if (x) { e.stopPropagation(); closeTab(Number(x.dataset.tabx)); U.haptic(6); return; }
        const t = e.target.closest('[data-tab]');
        if (t) { switchTab(Number(t.dataset.tab)); U.haptic(5); }
      });
      tablist.addEventListener('dblclick', (e) => { if (e.target.closest('[data-tab]')) newTab(); });
      root.querySelector('.term-tabadd').addEventListener('click', () => { newTab(); U.haptic(8); });
      root.querySelectorAll('.term-tool').forEach((b) => b.addEventListener('click', () => {
        U.haptic(6);
        if (b.dataset.t === 'copy') copyOut();
        else if (b.dataset.t === 'paste') pasteLine();
        else if (b.dataset.t === 'clear') { outEl.innerHTML = ''; syncTab(); scrollDown(); }
      }));
    }

    function refreshPrompt() {
      sess.user = Store.get('username') || sess.user;
      sess.host = hostFromStore();
      promptEl.innerHTML = promptHtml(sess);
      typedEl.textContent = ta.value;
    }

    function measureCols() {
      const probe = document.createElement('span');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:400 12.5px "JetBrains Mono",monospace';
      probe.textContent = 'MMMMMMMMMM';
      document.body.appendChild(probe);
      const cw = (probe.getBoundingClientRect().width || 75) / 10;
      probe.remove();
      const w = scrollEl.clientWidth - 26;
      sess.cols = Math.max(30, Math.floor(w / (cw || 7.5)));
    }

    function saveHistory() {
      try { Store.set('terminalHistory', JSON.stringify(sess.history.slice(-300))); } catch (e) {}
    }

    /* v2.2.0 — "linux <comando>": roda no Alpine Linux real (PRoot) e mostra a saída aqui; "linux" sem argumentos abre o app Linux Mamute. */
    const lxWait = {}; let lxSeq = 0;
    const offLx = Bus.on('native', (ev) => {
      if (!ev || ev.event !== 'linux' || ev.type !== 'run') return;
      const cb = lxWait[ev.id];
      if (cb) { delete lxWait[ev.id]; cb(ev.result || { ok: false, error: 'sem resposta do Linux' }); }
    });
    function runLine(line) {
      const trimmed = line.trim();
      // echo the command line
      const echo = document.createElement('div');
      echo.className = 'tline';
      echo.innerHTML = `<span class="term-prompt">${promptHtml(sess)}</span>${U.esc(line)}`;
      outEl.appendChild(echo);
      ta.value = '';
      typedEl.textContent = '';
      if (!trimmed) { scrollDown(); return; }
      if (sess.history[sess.history.length - 1] !== trimmed) { sess.history.push(trimmed); if (sess.history.length > 300) sess.history = sess.history.slice(-300); saveHistory(); }
      histIdx = sess.history.length;
      draft = '';

      const finish = (res) => {
      if (res.clear) outEl.innerHTML = '';
      if (res.output) printAnsi(res.output);
      if (res.open && res.open.length) {
        res.open.forEach((o) => {
          try {
            if (o.app) {
              const q = String(o.app).toLowerCase();
              let app = Object.values(AppRegistry).find((a) => a.id === q || a.id === 'storeapp:' + q || a.name.toLowerCase() === q || a.name.toLowerCase() === q + '.app' || a.name.toLowerCase() === q + ' mamute');
              if (!app) { const hits = Object.values(AppRegistry).filter((a) => a.name.toLowerCase().startsWith(q + ' ')); if (hits.length === 1) app = hits[0]; }
              if (app) WM.open(app.id, { path: o.path });
              else printAnsi(`\x1b[33mopen: aplicativo "${o.app}" não encontrado. Use "open -a Arquivos Mamute" ou "ls /Applications".\x1b[0m\n`);
            } else {
              openPath(o.path, null);
            }
          } catch (e) { printAnsi(`\x1b[31mopen: ${U.esc(String(e && e.message || e))}\x1b[0m\n`); }
        });
      }
      if (res.exit) { setTimeout(() => WM.close(win), 220); }
      const base = sess.cwd === sess.home ? '~' : (sess.cwd.split('/').filter(Boolean).pop() || '/');
      if (tabs[cur].title !== base) { tabs[cur].title = base; renderTabs(); updateTitle(); }
      syncTab();
      scrollDown();
      };
      const internal = () => { try { return Shell.run(line, sess); } catch (e) { return { output: `\x1b[31mzsh: erro interno: ${U.esc(String(e && e.message || e))}\x1b[0m\n`, code: 1, open: [] }; } };
      if (/^linux(\s|$)/.test(trimmed)) {
        const sub = trimmed.replace(/^linux\s*/, '').trim();
        if (!sub || sub === 'sh' || sub === 'shell' || sub === 'app') { WM.open('linux'); finish({ output: '' }); return; }
        const ping = (window.Native && typeof Native.linuxPing === 'function') ? Native.linuxPing() : null;
        if (!ping || !ping.ok || !ping.supported) { finish({ output: '\x1b[31mLinux Mamute: indisponível neste aparelho.\x1b[0m\n' }); return; }
        if (!ping.installed) { finish({ output: '\x1b[33mO Linux Mamute ainda não foi preparado. Abra o app Linux Mamute uma vez para extrair o Alpine (só na primeira vez).\x1b[0m\n' }); return; }
        const id = 'term-' + (++lxSeq) + '-' + Date.now();
        const timer = setTimeout(() => { if (lxWait[id]) { delete lxWait[id]; finish({ output: '\x1b[31mLinux Mamute: tempo esgotado.\x1b[0m\n' }); } }, 30000);
        lxWait[id] = (r) => {
          clearTimeout(timer);
          if (!r || !r.ok) { finish({ output: '\x1b[31mLinux Mamute: ' + U.esc(String((r && r.error) || 'falhou')) + '\x1b[0m\n' }); return; }
          const clean = String(r.out == null ? '' : r.out).replace(/\x1b/g, '');
          finish({ output: clean + (r.code ? '\x1b[33m[código ' + r.code + ']\x1b[0m\n' : '') });
        };
        Native.linuxRun(id, sub, '/root');
        return;
      }
      if (window.MamuteLinux && MamuteLinux.wants(line)) {
        MamuteLinux.exec(line, sess).then((r) => finish(r || internal()), () => finish(internal()));
        return;
      }
      finish(internal());
    }

    function cancelLine() {
      const echo = document.createElement('div');
      echo.className = 'tline';
      echo.innerHTML = `<span class="term-prompt">${promptHtml(sess)}</span>${U.esc(ta.value)}<span class="a-dim">^C</span>`;
      outEl.appendChild(echo);
      ta.value = ''; typedEl.textContent = ''; histIdx = sess.history.length; draft = '';
      scrollDown(); syncTab();
    }

    function setLine(v) {
      ta.value = v;
      typedEl.textContent = v;
      // put the caret at the end
      try { ta.setSelectionRange(v.length, v.length); } catch (e) {}
    }

    function completeLine() {
      const r = Shell.complete(ta.value, sess);
      if (!r.cands || !r.cands.length) { U.haptic(6); return; }
      if (r.cands.length === 1) { setLine(r.line); return; }
      if (r.line !== ta.value) { setLine(r.line); return; }
      // list candidates in columns
      const cols = Math.max(1, Math.floor(sess.cols / (Math.max(...r.cands.map((c) => c.length)) + 2)));
      let text = '';
      for (let i = 0; i < r.cands.length; i += cols) {
        text += r.cands.slice(i, i + cols).map((c) => c.padEnd(Math.max(...r.cands.map((x) => x.length)) + 2)).join('') + '\n';
      }
      printAnsi('\x1b[36m' + text + '\x1b[0m');
    }

    /* ------------------------------------------------------------ keyboard */
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runLine(ta.value);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        completeLine();
        return;
      }
      if (e.key === 'ArrowUp') { e.preventDefault(); historyUp(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); historyDown(); return; }
      if (e.key === 'c' && e.ctrlKey) { e.preventDefault(); cancelLine(); return; }
      if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); outEl.innerHTML = ''; syncTab(); scrollDown(); return; }
      if (e.key === 'C' && e.ctrlKey && e.shiftKey) { e.preventDefault(); copyOut(); return; }
      if (e.key === 'V' && e.ctrlKey && e.shiftKey) { e.preventDefault(); pasteLine(); return; }
      if (e.key === 't' && e.ctrlKey && e.shiftKey) { e.preventDefault(); newTab(); return; }
    });

    ta.addEventListener('input', () => {
      // Some Android keyboards insert a newline instead of firing Enter
      if (ta.value.includes('\n')) {
        const line = ta.value.replace(/\n/g, '');
        runLine(line);
        return;
      }
      typedEl.textContent = ta.value;
      scrollDown();
    });

    ta.addEventListener('focus', () => { root.classList.add('focused'); });
    ta.addEventListener('blur', () => { root.classList.remove('focused'); });

    function historyUp() {
      if (!sess.history.length) return;
      if (histIdx === sess.history.length) draft = ta.value;
      histIdx = Math.max(0, histIdx - 1);
      setLine(sess.history[histIdx] || '');
    }
    function historyDown() {
      if (histIdx >= sess.history.length) return;
      histIdx = Math.min(sess.history.length, histIdx + 1);
      setLine(histIdx === sess.history.length ? draft : sess.history[histIdx]);
    }

    root.querySelector('.term-keys').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-k]');
      if (!b) return;
      const k = b.dataset.k;
      U.haptic(6);
      if (k === 'kb') { ta.focus(); return; }
      if (k === 'mic') { startDictation(b); return; }
      if (k === 'esc') { setLine(''); return; }
      if (k === 'tab') { completeLine(); return; }
      if (k === 'ctrlc') { cancelLine(); return; }
      if (k === 'bs') { setLine(ta.value.slice(0, -1)); return; }
      if (k === 'up') { historyUp(); return; }
      if (k === 'down') { historyDown(); return; }
    });

    function startDictation(button) {
      const label = (b) => b.querySelector('.mic-label');
      if (!window.Native || typeof window.Native.voiceStart !== 'function' || typeof window.Native.voiceStop !== 'function') {
        alert('Ditado indisponível neste navegador. Use a digitação do teclado do aparelho.'); return;
      }
      if (voiceSession) { window.Native.voiceStop(voiceSession); voiceSession = null; label(button).textContent = 'Ditar'; button.title = 'Ditar comando'; return; }
      const accepted = window.confirm('Antes de ditar: o reconhecimento usa o serviço de voz disponível no Android e pode ser processado remotamente por esse serviço. O app não fornece serviço próprio de voz e não garante reconhecimento offline. O texto reconhecido será apenas inserido no campo; nada será executado até você confirmar com Enter. Deseja continuar?');
      if (!accepted) return;
      const session = 'terminal-' + win.id + '-' + (++voiceCounter) + '-' + Date.now();
      voiceSession = session; label(button).textContent = 'Parar'; button.title = 'Parar ditado';
      try { window.Native.voiceStart(session); } catch (e) { voiceSession = null; label(button).textContent = 'Ditar'; button.title = 'Ditar comando'; alert('O reconhecimento de voz não está disponível. Você pode digitar o comando pelo teclado.'); }
    }

    const offVoice = Bus.on('native', (event) => {
      if (!event || event.event !== 'voice' || event.session !== voiceSession) return;
      const mic = root.querySelector('[data-k="mic"]');
      if (event.status === 'listening') { mic.title = 'Ouvindo…'; mic.querySelector('.mic-label').textContent = 'Ouvindo'; return; }
      const session = voiceSession; voiceSession = null; mic.querySelector('.mic-label').textContent = 'Ditar'; mic.title = 'Ditar comando';
      if (event.status === 'result' && event.text) {
        const prefix = ta.value && !/\s$/.test(ta.value) ? ' ' : '';
        setLine(ta.value + prefix + event.text);
        try { ta.focus(); } catch (e) {}
        printAnsi('\x1b[2mTexto ditado inserido. Revise e pressione Enter para executar.\x1b[0m\n');
      } else if (event.status === 'denied') {
        alert('Permissão de microfone negada. Para ditar, permita o acesso ao microfone nas configurações do Android; você também pode digitar normalmente.');
      } else if (event.status === 'unavailable') {
        alert('Reconhecimento de voz ou serviço de fala indisponível neste aparelho. Use a digitação do teclado.');
      } else if (event.status === 'error' || event.status === 'empty') {
        alert('Não foi possível reconhecer a fala. Verifique o serviço de voz do Android ou digite o comando.');
      }
    });

    // Tapping the terminal area focuses the hidden input (opens the keyboard on phones)
    scrollEl.addEventListener('click', (e) => {
      if (window.getSelection && String(window.getSelection()).length) return;
      ta.focus({ preventScroll: true });
    });
    scrollEl.addEventListener('touchend', (e) => {
      // keep caret at end when tapping the prompt line
      if (e.target.closest('.term-input-line') && document.activeElement === ta) {
        setTimeout(() => { try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (err) {} }, 0);
      }
    });

    const offFocus = Bus.on('wm:focus', (w) => {
      root.classList.toggle('focused', w === win);
      if (w === win) refreshPrompt();
    });
    const offStore = Bus.on('store', (d) => {
      if (!d) return;
      if (d.key === 'username' || d.key === 'macName') { refreshPrompt(); }
    });

    // welcome banner
    const lastLogin = new Date(Date.now() - 1000 * 60 * 60 * 3 - 1000 * 60 * 17);
    const dl = lastLogin;
    const days = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const mon = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    printAnsi(`\x1b[2mLast login: ${days[dl.getDay()]} ${dl.getDate()} ${mon[dl.getMonth()]} ${U.pad2(dl.getHours())}:${U.pad2(dl.getMinutes())}:${U.pad2(dl.getSeconds())} on ttys000\x1b[0m\n`);
    printAnsi(`\x1b[1;36mMamute Terminal\x1b[0m \x1b[2m— shell zsh simulado, rodando só neste aparelho.\x1b[0m\n`);
    printAnsi(`\x1b[2mDigite \x1b[0m\x1b[1mhelp\x1b[0m\x1b[2m para ver os comandos, ou \x1b[0m\x1b[1mneofetch\x1b[0m\x1b[2m para o cartão do sistema.\x1b[0m\n`);
    printAnsi(`\x1b[2mUse o + no topo para abrir abas e os botões à direita para copiar, colar e limpar.\x1b[0m\n\n`);

    refreshPrompt();
    renderTabs(); updateTitle();
    requestAnimationFrame(() => { measureCols(); scrollDown(); });
    if (opts && opts.run) setTimeout(() => { (Array.isArray(opts.run) ? opts.run : [opts.run]).forEach((l) => runLine(l)); }, 60);

    return {
      onResize() { measureCols(); },
      onFocus() { refreshPrompt(); },
      onReopen(o) { if (o && o.cwd) { sess.cwd = FS.normalize(o.cwd); refreshPrompt(); } },
      onClose() { if (voiceSession && window.Native && Native.voiceStop) window.Native.voiceStop(voiceSession); voiceSession = null; offVoice(); offLx(); offFocus(); offStore(); return true; },
      onBack() { return false; },
      run: runLine,
      newTab, closeTab, copyOut, pasteLine,
      focusInput() { ta.focus(); },
    };
  }

  registerApp({
    id: 'terminal', name: 'Terminal Mamute', icon: 'terminal', w: 0.97, h: 0.74, minW: 320, minH: 280, top: 0.22,
    menus(win) {
      return [
        { title: 'Shell', items: [
          { label: 'Nova Aba', icon: 'plus', action: () => { const i = win.inst; if (i && i.newTab) i.newTab(); } },
          { label: 'Nova Janela', icon: 'plus', action: () => WM.open('terminal') },
          { label: 'Limpar Tela', icon: 'refresh', shortcut: '⌃L', action: () => { const i = win.inst; if (i && i.run) i.run('clear'); } },
          { sep: true },
          { label: 'Fechar Janela', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
        { title: 'Editar', items: [
          { label: 'Abrir Pasta Atual em Arquivos Mamute', icon: 'folder', action: () => { const i = win.inst; if (i && i.run) i.run('open .'); } },
        ] },
      ];
    },
    mount,
  });
})();
