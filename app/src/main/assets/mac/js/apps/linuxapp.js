/* ==========================================================================
   Mamute OS 2.2 — apps/linuxapp.js
   Linux Mamute: um Linux de verdade (Alpine Linux minirootfs) rodando dentro
   do app Android com o PRoot, sem root. O Terminal aqui executa comandos no
   /bin/sh real do Alpine (busybox, apk, coreutils…), não no shell simulado.
   O sistema fica em "Mamute OS/Linux" (armazenamento interno do app, apagado
   ao desinstalar) e a pasta visível "Mamute OS/Linux" aparece dentro do
   Linux em /home/mamute. Sem internet: nada sai do aparelho.
   ========================================================================== */
(() => {
  const esc = U.esc;
  const CHIPS = [
    ['Sistema', 'cat /etc/os-release'],
    ['uname', 'uname -a'],
    ['Raiz', 'ls /'],
    ['apk', 'apk --version'],
    ['Disco', 'df -h'],
    ['Memória', 'free'],
    ['Pasta', 'ls -la /home/mamute'],
  ];
  const fmt = (n) => {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    const u = ['KB', 'MB', 'GB']; let i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
    return n.toFixed(n >= 10 ? 0 : 1).replace('.', ',') + ' ' + u[i];
  };
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });

  registerApp({
    id: 'linux', name: 'Linux Mamute', icon: 'linux', w: 0.95, h: 0.9, minW: 320, minH: 250, top: 0.18, singleton: true,
    mount(body, win) {
      let ping = null, installed = false, busy = false, cwd = '/root', seq = 0, booted = false;
      let hist = [], hi = 0;
      body.innerHTML =
        '<section class="app-root lx" data-app="linux">' +
          '<div class="lx-top">' +
            '<span class="lx-logo" data-el="lx-logo"></span>' +
            '<div class="lx-info"><b>Linux Mamute</b><span data-el="lx-sub">verificando o Linux embutido…</span></div>' +
            '<span class="lx-state" data-el="lx-state">…</span>' +
            '<button class="btn small" data-act="clear" title="Limpar a tela">' + Icons.sym('refresh') + 'Limpar</button>' +
            '<button class="btn small" data-act="kb" title="Abrir o teclado">' + Icons.sym('keyboard') + 'Teclado</button>' +
          '</div>' +
          '<div class="lx-out" data-el="lx-out" tabindex="0"></div>' +
          '<div class="lx-chips">' + CHIPS.map((c) => '<button class="lx-chip" data-chip="' + esc(c[1]) + '">' + esc(c[0]) + '</button>').join('') + '</div>' +
          '<div class="lx-row">' +
            '<span class="lx-ps" data-el="lx-ps">root@alpine:~#</span>' +
            '<input class="lx-in" data-in="lx-cmd" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="digite um comando do Alpine (ls, cat, apk, uname…) e Enter">' +
            '<button class="btn primary small lx-go" data-act="run">Enter</button>' +
          '</div>' +
          '<div class="lx-note" data-el="lx-note">Alpine Linux real com PRoot, sem root. O kernel é o do Android e os arquivos ficam em “Mamute OS/Linux” (apagada ao desinstalar). Funciona offline.</div>' +
        '</section>';

      const outEl = body.querySelector('[data-el="lx-out"]');
      const subEl = body.querySelector('[data-el="lx-sub"]');
      const stEl = body.querySelector('[data-el="lx-state"]');
      const psEl = body.querySelector('[data-el="lx-ps"]');
      const inEl = body.querySelector('[data-in="lx-cmd"]');
      const noteEl = body.querySelector('[data-el="lx-note"]');
      body.querySelector('[data-el="lx-logo"]').innerHTML = Icons.app('linux');

      const setState = (t, cls) => { stEl.textContent = t; stEl.className = 'lx-state ' + (cls || ''); };
      const scroll = () => { outEl.scrollTop = outEl.scrollHeight; };
      function line(text, cls) {
        const d = document.createElement('div');
        d.className = 'lx-line ' + (cls || '');
        d.textContent = text;
        outEl.appendChild(d);
        scroll();
      }
      function clearScreen() { outEl.innerHTML = ''; }
      function promptStr() {
        const p = cwd === '/root' ? '~' : (cwd === '/home/mamute' ? '~/mamute' : cwd);
        return 'root@alpine:' + p + '#';
      }
      function refreshPs() { psEl.textContent = promptStr(); }

      function boot() {
        ping = (window.Native && typeof Native.linuxPing === 'function') ? Native.linuxPing() : null;
        if (!ping || !ping.ok) {
          setState('Indisponível', 'err');
          subEl.textContent = 'sem resposta do Android';
          line('Não foi possível falar com o Linux embutido neste aparelho.', 'err');
          return;
        }
        subEl.textContent = (ping.os || 'Alpine Linux') + ' · ' + (ping.arch || '?') + (ping.android ? ' · PRoot sem root' : ' · prévia');
        if (!ping.supported) {
          setState('Sem suporte', 'err');
          line('O Linux embutido precisa de um processador arm64, armv7 ou x86_64. Este aparelho não é compatível.', 'err');
          return;
        }
        if (ping.installed) { installed = true; ready(); return; }
        setup();
      }

      function setup() {
        if (busy) return;
        busy = true;
        setState('Preparando…', 'busy');
        line('Preparando o Linux pela primeira vez…', 'dim');
        line('Extraindo o Alpine Linux ' + (String(ping.os || '').replace(/^Alpine Linux\s*/, '') || '3.25') + ' para “Mamute OS/Linux”. Leva alguns segundos e só acontece uma vez.', 'dim');
        const id = 'setup-' + (++seq);
        try { Native.linuxSetup(id); } catch (e) { busy = false; setState('Erro', 'err'); line('Não foi possível iniciar a preparação: ' + e, 'err'); }
      }

      function ready() {
        if (booted) return;
        booted = true;
        setState('Pronto', 'ok');
        line('Linux Mamute — Alpine Linux real rodando com PRoot, sem root.', 'title');
        line('Comandos rodam no /bin/sh de verdade do Alpine (busybox, apk, coreutils).', 'dim');
        line('A pasta “Mamute OS/Linux” do Arquivos aparece aqui como /home/mamute.', 'dim');
        line('');
        run('cat /etc/os-release | head -2; uname -a; apk --version');
      }

      function run(cmd) {
        cmd = String(cmd == null ? '' : cmd).trim();
        if (!cmd) return;
        if (!installed) { UI.toast(installed === false && ping && ping.supported ? 'O Linux ainda está sendo preparado…' : 'Linux indisponível neste aparelho', 1600); return; }
        if (cmd === 'clear') { clearScreen(); return; }
        if (busy) { UI.toast('Aguarde o comando anterior terminar', 1200); return; }
        if (cmd === 'exit') { WM.close(win); return; }
        if (hist[hist.length - 1] !== cmd) hist.push(cmd);
        hi = hist.length;
        const echo = document.createElement('div');
        echo.className = 'lx-line lx-echo';
        echo.innerHTML = '<span class="lx-ps">' + esc(promptStr()) + '</span> ' + esc(cmd);
        outEl.appendChild(echo);
        scroll();
        busy = true;
        const id = 'run-' + (++seq);
        try { Native.linuxRun(id, cmd, cwd); }
        catch (e) { busy = false; line('Falha ao chamar o Linux: ' + e, 'err'); }
      }

      function onResult(r) {
        busy = false;
        if (!r || !r.ok) { line((r && r.error) || 'O comando falhou.', 'err'); return; }
        const out = String(r.out == null ? '' : r.out);
        if (out) out.split('\n').forEach((l) => line(l, ''));
        if (r.code) line('[código ' + r.code + ']', 'dim');
        if (r.timedOut && r.error) line(r.error, 'err');
        if (r.cwd && r.cwd !== cwd) { cwd = r.cwd; refreshPs(); }
      }

      const offNative = Bus.on('native', (ev) => {
        if (!ev || ev.event !== 'linux') return;
        const r = ev.result || {};
        if (ev.type === 'setup') {
          busy = false;
          if (!r.ok) { setState('Erro', 'err'); line(r.error || 'Não foi possível preparar o Linux.', 'err'); return; }
          installed = true;
          line('Pronto: ' + (r.files || 0) + ' arquivos extraídos em ' + ((r.ms || 0) / 1000).toFixed(1).replace('.', ',') + ' s (' + fmt(r.bytes) + ').', 'ok');
          line('');
          ready();
        } else if (ev.type === 'run') {
          onResult(r);
        }
      });

      inEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); const v = inEl.value; inEl.value = ''; run(v); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); if (hist.length) { hi = Math.max(0, hi - 1); inEl.value = hist[hi] || ''; } return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length) { hi = Math.min(hist.length, hi + 1); inEl.value = hi >= hist.length ? '' : (hist[hi] || ''); } return; }
        if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); clearScreen(); return; }
      });
      inEl.addEventListener('input', () => { if (inEl.value.includes('\n')) { const v = inEl.value.replace(/\n/g, ''); inEl.value = ''; run(v); } });

      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]');
        if (a) {
          if (a.dataset.act === 'run') { const v = inEl.value; inEl.value = ''; run(v); inEl.focus(); }
          if (a.dataset.act === 'clear') clearScreen();
          if (a.dataset.act === 'kb') inEl.focus();
          return;
        }
        const c = ev.target.closest('[data-chip]');
        if (c) { run(c.dataset.chip); inEl.focus(); }
      });
      outEl.addEventListener('click', () => { try { inEl.focus({ preventScroll: true }); } catch (e) {} });

      refreshPs();
      boot();
      return {
        onClose() { offNative(); return true; },
        run(cmd) { run(cmd); },
      };
    },
    menus(win) {
      return [{ title: 'Linux Mamute', items: [closeItem(win)] }];
    },
  });
})();
