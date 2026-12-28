/* ==========================================================================
   Mamute OS — js/linux-apps.js  (SÓ na cópia do ISO ao vivo)
   "Linux Mamute": mostra os programas do Linux de verdade que vêm no ISO
   (Firefox, LibreOffice, Thunderbird, GIMP, VLC, Nemo, Xed, Xreader, Pix,
   Calculadora, Monitor do sistema, Terminal, Timeshift…) e abre cada um pela
   ponte local mamute-shd (127.0.0.1:8770). O app Android não é alterado.
   ========================================================================== */
(() => {
  if (typeof registerApp !== 'function' || !window.AppRegistry || AppRegistry.linux) return;
  const BASE = 'http://127.0.0.1:8770';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `
  .lx-root{padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px;overflow:auto;height:100%;box-sizing:border-box;
    color:#e8eefc;background:radial-gradient(1200px 500px at 15% -10%,rgba(79,52,201,.35),transparent 60%),radial-gradient(900px 420px at 100% 0%,rgba(181,63,158,.22),transparent 55%),#0b1630}
  .lx-head{display:flex;align-items:center;gap:12px}
  .lx-logo{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(145deg,#3b6cff,#7a3cff 60%,#b53f9e);box-shadow:0 6px 18px rgba(59,108,255,.35)}
  .lx-h1{font-size:19px;font-weight:800;letter-spacing:.2px}
  .lx-sub{font-size:12.5px;opacity:.8}
  .lx-info{display:flex;flex-wrap:wrap;gap:8px}
  .lx-chip{font-size:12px;padding:5px 10px;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);white-space:nowrap}
  .lx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  .lx-card{display:flex;align-items:center;gap:10px;text-align:left;padding:10px 12px;border-radius:14px;cursor:pointer;
    background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);color:#e8eefc;transition:transform .12s ease,background .12s ease,border-color .12s ease}
  .lx-card:hover{background:rgba(59,108,255,.22);border-color:rgba(120,150,255,.55);transform:translateY(-1px)}
  .lx-card:active{transform:scale(.98)}
  .lx-card[disabled]{opacity:.42;cursor:default;transform:none}
  .lx-ico{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;flex:none;background:linear-gradient(145deg,rgba(59,108,255,.55),rgba(122,60,255,.45))}
  .lx-nm{font-size:13px;font-weight:700;line-height:1.15}
  .lx-ds{font-size:11px;opacity:.72;line-height:1.2;margin-top:2px}
  .lx-note{font-size:12px;opacity:.78;line-height:1.45;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:10px 12px}
  .lx-note code{background:rgba(255,255,255,.12);padding:1px 5px;border-radius:5px;font-family:ui-monospace,Menlo,Consolas,monospace}
  .lx-off{color:#ffd166;font-size:12px}
  `;
  const ICONS = { firefox: 'firefox', nemo: 'folder', terminal: 'terminal', gterm: 'terminal', lo: 'doc', calc: 'calculator', monitor: 'cpu', gimp: 'paintbrush', vlc: 'play', mail: 'bubble', text: 'text', pdf: 'book', photo: 'image', arch: 'archive', backup: 'restore', music: 'music' };
  const FALLBACK = [
    { id: 'firefox', name: 'Firefox', desc: 'Navegador de internet', icon: 'firefox' },
    { id: 'nemo', name: 'Nemo', desc: 'Arquivos e pastas', icon: 'folder' },
    { id: 'lo-writer', name: 'LibreOffice Writer', desc: 'Documentos de texto', icon: 'doc' },
    { id: 'lo-calc', name: 'LibreOffice Calc', desc: 'Planilhas', icon: 'doc' },
    { id: 'lo-impress', name: 'LibreOffice Impress', desc: 'Apresentações', icon: 'doc' },
    { id: 'thunderbird', name: 'Thunderbird', desc: 'E-mails', icon: 'bubble' },
    { id: 'gimp', name: 'GIMP', desc: 'Editar imagens', icon: 'paintbrush' },
    { id: 'vlc', name: 'VLC', desc: 'Vídeos e música', icon: 'play' },
    { id: 'pluma', name: 'Pluma', desc: 'Editor de texto', icon: 'text' },
    { id: 'mousepad', name: 'Mousepad', desc: 'Editor leve', icon: 'text' },
    { id: 'atril', name: 'Atril', desc: 'Ler PDFs', icon: 'book' },
    { id: 'eog', name: 'Olho de Gato (Eog)', desc: 'Visualizador de fotos', icon: 'image' },
    { id: 'ristretto', name: 'Ristretto', desc: 'Fotos (leve)', icon: 'image' },
    { id: 'calc', name: 'Calculadora', desc: 'Galculator', icon: 'calculator' },
    { id: 'monitor', name: 'Monitor do sistema', desc: 'Processos, CPU, memória', icon: 'cpu' },
    { id: 'taskman', name: 'Monitor Xfce', desc: 'Processos (leve)', icon: 'cpu' },
    { id: 'terminal', name: 'Terminal (xterm)', desc: 'Terminal Linux de verdade', icon: 'terminal' },
    { id: 'gterm', name: 'Terminal GNOME', desc: 'Terminal completo', icon: 'terminal' },
    { id: 'xfterm', name: 'Terminal Xfce', desc: 'Terminal leve', icon: 'terminal' },
    { id: 'archiver', name: 'Compactados', desc: 'ZIP, RAR, 7z, tar', icon: 'archive' },
    { id: 'xarchiver', name: 'Xarchiver', desc: 'Compactados (leve)', icon: 'archive' },
    { id: 'timeshift', name: 'Timeshift', desc: 'Backup e restauração', icon: 'restore' },
    { id: 'scanner', name: 'Simple Scan', desc: 'Digitalizar documentos', icon: 'image' },
    { id: 'drawing', name: 'Drawing', desc: 'Desenhar e editar imagens', icon: 'paintbrush' },
    { id: 'xfburn', name: 'Xfburn', desc: 'Gravar CD, DVD e ISO', icon: 'disc' },
  ];
  registerApp({
    id: 'linux', name: 'Linux Mamute', icon: 'cpu', w: 0.88, h: 0.88, minW: 300, minH: 320, top: 0.16, singleton: true,
    mount(body, win) {
      const st = { apps: FALLBACK, info: null, ready: false };
      const style = document.createElement('style'); style.textContent = css; body.appendChild(style);
      function render() {
        const I = st.info || {};
        const chips = st.ready
          ? '<span class="lx-chip">' + esc(I.pretty || I.os || 'Debian GNU/Linux') + '</span>' +
            '<span class="lx-chip">Kernel ' + esc(I.kernel || '—') + '</span>' +
            '<span class="lx-chip">' + esc(I.arch || 'x86_64') + '</span>' +
            '<span class="lx-chip">bash real · ' + esc(I.user || 'mamute') + '@' + esc(I.host || 'mamute-os') + '</span>'
          : '<span class="lx-chip">Debian GNU/Linux (Linux de verdade)</span>';
        const cards = st.apps.map((a) => {
          const ok = st.ready ? a.installed !== false : false;
          return '<button class="lx-card" data-app="' + esc(a.id) + '"' + (ok ? '' : ' disabled') + ' title="' + esc(a.desc || a.name) + '">' +
            '<span class="lx-ico">' + Icons.sym(a.icon || 'windows') + '</span>' +
            '<span><span class="lx-nm">' + esc(a.name) + '</span><span class="lx-ds">' + esc(a.desc || '') + '</span></span></button>';
        }).join('');
        body.querySelectorAll('.lx-root').forEach((n) => n.remove());
        const root = document.createElement('section');
        root.className = 'lx-root app-root';
        root.innerHTML =
          '<div class="lx-head"><div class="lx-logo">' + Icons.sym('cpu') + '</div>' +
          '<div><div class="lx-h1">Linux Mamute</div><div class="lx-sub">Os programas do Linux de verdade que vêm no ISO — abertos direto do Mamute OS</div></div></div>' +
          '<div class="lx-info">' + chips + '</div>' +
          (st.ready ? '' : '<div class="lx-off">A ponte com o Linux (mamute-shd) não respondeu. Ela só existe dentro do ISO ao vivo, em 127.0.0.1:8770.</div>') +
          '<div class="lx-grid">' + cards + '</div>' +
          '<div class="lx-note">No <b>Terminal Mamute</b> os comandos também rodam neste Linux de verdade: <code>ls</code>, <code>cd</code>, <code>apt</code>, <code>ip a</code>, <code>nmcli device wifi list</code>, <code>sudo …</code>. ' +
          'Programas de terminal como <code>nano</code>, <code>htop</code>, <code>top</code>, <code>vim</code>, <code>man</code> abrem numa janela <b>xterm</b> com pty de verdade. ' +
          'Nada aqui usa internet: os programas estão dentro do ISO.</div>';
        body.appendChild(root);
      }
      function probe() {
        fetch(BASE + '/apps', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
          if (!j || !j.ok) return;
          st.info = j.info || null; st.ready = true;
          if (Array.isArray(j.apps) && j.apps.length) st.apps = j.apps;
          render();
        }).catch(() => {});
      }
      function launch(id) {
        return fetch(BASE + '/launch', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Mamute-Bridge': '1' }, body: JSON.stringify({ id }) })
          .then((r) => r.json()).then((j) => {
            if (j && j.ok) { if (window.UI && UI.toast) UI.toast('Abrindo ' + (j.name || id) + '…', 1500); }
            else if (window.UI && UI.toast) UI.toast('Não foi possível abrir: ' + ((j && j.error) || 'erro'), 2200);
          }).catch(() => { if (window.UI && UI.toast) UI.toast('Ponte Linux indisponível', 1800); });
      }
      body.addEventListener('click', (ev) => {
        const b = ev.target.closest('.lx-card'); if (!b || b.disabled) return;
        launch(b.dataset.app);
      });
      render();
      probe();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Linux Mamute', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });
})();
