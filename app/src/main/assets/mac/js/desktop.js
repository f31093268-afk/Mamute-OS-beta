/* ==========================================================================
   Mamute — desktop.js
   UI helpers (toast, sheet, menu, notifications), wallpaper/theme, boot,
   lock screen, menu bar, dock, desktop icons, Launchpad, Spotlight and
   Control Center. Everything runs locally in the WebView.
   ========================================================================== */

const WALLPAPERS = {
  mar: { name: 'Mar', src: 'img/wall-mar.jpg' },
  sequoia: { name: 'Sequoia', src: 'img/wall-sequoia.jpg' },
  sonoma: { name: 'Sonoma', src: 'img/wall-sonoma.jpg' },
  ventura: { name: 'Ventura', src: 'img/wall-ventura.jpg' },
};
window.WALLPAPERS = WALLPAPERS;

const AVATARS = [
  'linear-gradient(135deg,#5ac8fa,#0a84ff)',
  'linear-gradient(135deg,#bf5af2,#5e5ce6)',
  'linear-gradient(135deg,#ff6482,#ff2d55)',
  'linear-gradient(135deg,#ffb340,#ff6b00)',
  'linear-gradient(135deg,#5cdc7b,#1f9d3f)',
  'linear-gradient(135deg,#98989d,#48484a)',
];
window.AVATARS = AVATARS;

/* ==========================================================================
   UI: toast, sheet (dialog/prompt), context menu, notifications
   ========================================================================== */
const UI = (() => {
  let sheetResolve = null;

  /* ---------------------------------------------------------------- toast */
  function toast(msg, ms = 2000) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    layer.appendChild(el);
    while (layer.children.length > 3) layer.firstElementChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 240); }, ms);
  }

  /* ---------------------------------------------------------------- sheet */
  function closeSheet(val) {
    const layer = document.getElementById('sheet-layer');
    if (!layer || layer.classList.contains('hidden')) return false;
    layer.classList.add('hidden');
    layer.innerHTML = '';
    const r = sheetResolve;
    sheetResolve = null;
    if (window.WM) WM.syncBack();
    if (r) r(val);
    return true;
  }

  function sheet(opts = {}) {
    if (sheetResolve) closeSheet(null);
    const layer = document.getElementById('sheet-layer');
    if (!layer) return Promise.resolve(null);
    return new Promise((resolve) => {
      sheetResolve = resolve;
      const inputs = opts.inputs || null;
      const single = !inputs && opts.input;
      let fields = '';
      if (inputs) {
        fields = inputs.map((f, i) => `<label class="sheet-field"><span class="sf-label">${U.esc(f.label || '')}</span><input class="field-input" data-f="${i}" type="${f.type || 'text'}" ${f.inputmode ? `inputmode="${U.esc(f.inputmode)}"` : ''} ${f.maxlength ? `maxlength="${Number(f.maxlength)}"` : ''} placeholder="${U.esc(f.placeholder || '')}" value="${U.esc(f.value == null ? '' : f.value)}" autocomplete="off" spellcheck="false"></label>`).join('');
      } else if (single) {
        fields = `<div class="sheet-input"><input class="field-input" data-f="0" type="${opts.type || 'text'}" ${opts.maxlength ? `maxlength="${Number(opts.maxlength)}"` : ''} placeholder="${U.esc(opts.placeholder || '')}" value="${U.esc(opts.value == null ? '' : opts.value)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`;
      }
      layer.innerHTML = `
        <div class="sheet-backdrop"></div>
        <div class="sheet" role="dialog" aria-modal="true">
          ${opts.title ? `<h3>${U.esc(opts.title)}</h3>` : ''}
          ${opts.message ? `<p>${U.esc(opts.message)}</p>` : ''}
          ${opts.html ? `<div class="sheet-html">${opts.html}</div>` : ''}
          ${fields}
          <div class="sheet-actions">
            <button class="btn plain" data-act="cancel">${U.esc(opts.cancelLabel || 'Cancelar')}</button>
            <button class="btn ${opts.danger ? 'danger' : 'primary'}" data-act="ok">${U.esc(opts.confirmLabel || 'OK')}</button>
          </div>
        </div>`;
      layer.classList.remove('hidden');
      const sheetEl = layer.querySelector('.sheet');
      const ok = () => {
        if (inputs) {
          const out = {};
          inputs.forEach((f, i) => { const el = layer.querySelector(`[data-f="${i}"]`); out[f.name] = el ? el.value : ''; });
          closeSheet(out);
        } else if (single) {
          const el = layer.querySelector('[data-f="0"]');
          closeSheet(el ? el.value : '');
        } else closeSheet(true);
      };
      const cancel = () => closeSheet(null);
      layer.querySelector('.sheet-backdrop').addEventListener('click', cancel);
      layer.querySelector('[data-act="cancel"]').addEventListener('click', cancel);
      layer.querySelector('[data-act="ok"]').addEventListener('click', ok);
      sheetEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (!inputs || (e.target && e.target.matches && e.target.matches('input'))) { e.preventDefault(); ok(); }
        } else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
      });
      const first = layer.querySelector('input');
      if (first) {
        setTimeout(() => {
          try {
            first.focus();
            if (opts.selectBase && first.setSelectionRange) {
              const v = first.value; const dot = v.lastIndexOf('.');
              first.setSelectionRange(0, dot > 0 ? dot : v.length);
            } else if (opts.selectAll) first.select();
            else if (first.setSelectionRange) first.setSelectionRange(v0(first), v0(first));
          } catch (e) {}
        }, 70);
      }
      if (window.WM) WM.syncBack();
    });
  }
  function v0(el) { return el.value.length; }

  /* ---------------------------------------------------------------- menu */
  function closeMenu() {
    const layer = document.getElementById('menu-layer');
    if (!layer || layer.classList.contains('hidden')) return false;
    layer.classList.add('hidden');
    layer.innerHTML = '';
    document.querySelectorAll('.mb-item.open').forEach((e) => e.classList.remove('open'));
    if (window.WM) WM.syncBack();
    return true;
  }

  function menu(x, y, items) {
    closeMenu();
    const layer = document.getElementById('menu-layer');
    if (!layer) return;
    const list = (items || []).filter(Boolean);
    const scrim = document.createElement('div');
    scrim.className = 'menu-scrim';
    const panel = document.createElement('div');
    panel.className = 'menu-panel';
    panel.setAttribute('role', 'menu');
    panel.innerHTML = list.map((it, i) => {
      if (it.sep) return '<div class="menu-sep"></div>';
      const dis = typeof it.disabled === 'function' ? it.disabled() : it.disabled;
      let ico = '';
      if (it.icon === 'pencil') ico = Icons.pencil();
      else if (it.appIcon) ico = Icons.app(it.appIcon);
      else if (it.icon) ico = Icons.sym(it.icon) || '';
      else if (it.checked) ico = Icons.sym('check');
      return `<button class="menu-item${it.danger ? ' danger' : ''}${it.checked ? ' checked' : ''}" role="menuitem" data-i="${i}" ${dis ? 'disabled' : ''}>
        <span class="mi-icon">${ico}</span><span>${U.esc(it.label || '')}</span>${it.shortcut ? `<span class="mi-shortcut">${U.esc(it.shortcut)}</span>` : ''}</button>`;
    }).join('');
    layer.innerHTML = '';
    layer.appendChild(scrim);
    layer.appendChild(panel);
    layer.classList.remove('hidden');
    const vw = window.innerWidth, vh = window.innerHeight;
    panel.style.left = '0px'; panel.style.top = '0px';
    const r = panel.getBoundingClientRect();
    let px = U.clamp(x == null ? 12 : x, 6, Math.max(6, vw - r.width - 6));
    let py = y == null ? 36 : y;
    if (py + r.height > vh - 8) py = Math.max(8, py - r.height - 30);
    py = U.clamp(py, 6, Math.max(6, vh - r.height - 6));
    panel.style.left = Math.round(px) + 'px';
    panel.style.top = Math.round(py) + 'px';
    scrim.addEventListener('click', () => closeMenu());
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('.menu-item');
      if (!b || b.disabled) return;
      const it = list[Number(b.dataset.i)];
      closeMenu();
      if (it && it.action) { try { it.action(); } catch (err) { console.error('menu action', err); } }
    });
    if (window.WM) WM.syncBack();
  }

  /* ---------------------------------------------------------------- notify */
  function notify(o = {}) {
    const stack = document.getElementById('notif-stack');
    if (!stack) return () => {};
    const el = document.createElement('div');
    el.className = 'notif';
    const acts = [];
    if (o.actionLabel) acts.push(`<button class="btn primary small" data-act="main">${U.esc(o.actionLabel)}</button>`);
    (o.actions || []).forEach((a, i) => acts.push(`<button class="btn small${a.primary ? ' primary' : ''}" data-act="x${i}">${U.esc(a.label || '')}</button>`));
    el.innerHTML = `
      <div class="notif-ico">${o.icon || Icons.app('about')}</div>
      <div class="notif-body">
        <div class="notif-title">${U.esc(o.title || '')}</div>
        ${o.text ? `<div class="notif-text">${U.esc(o.text)}</div>` : ''}
        ${acts.length ? `<div class="notif-actions">${acts.join('')}</div>` : ''}
      </div>
      <button class="notif-close" aria-label="Fechar">${Icons.sym('xmark', '', 2.6)}</button>`;
    stack.appendChild(el);
    while (stack.children.length > 4) stack.firstElementChild.remove();
    let timer = null;
    const dismiss = () => {
      if (!el.parentNode) return;
      if (timer) clearTimeout(timer);
      el.classList.add('out');
      setTimeout(() => el.remove(), 280);
    };
    el.querySelector('.notif-close').addEventListener('click', dismiss);
    if (o.actionLabel) {
      const b = el.querySelector('[data-act="main"]');
      if (b) b.addEventListener('click', () => { dismiss(); if (o.onAction) o.onAction(); });
    }
    (o.actions || []).forEach((a, i) => {
      const b = el.querySelector(`[data-act="x${i}"]`);
      if (b) b.addEventListener('click', () => { dismiss(); if (a.onClick) a.onClick(); });
    });
    const ms = o.timeout == null ? 6500 : o.timeout;
    if (ms > 0) timer = setTimeout(dismiss, ms);
    return dismiss;
  }

  return {
    toast, sheet, closeSheet, menu, closeMenu, notify,
    haptic: U.haptic,
    lock: () => { if (window.Desktop) Desktop.lock(); },
    menubarH: () => (window.WM ? WM.menubarH() : 30),
  };
})();
window.UI = UI;

/* ==========================================================================
   openPath: the one place that decides which app opens a file or folder
   ========================================================================== */
function openPath(path, appId) {
  if (!path) return;
  if (appId) { WM.open(appId, { path }); return; }
  const st = FS.stat(path);
  if (!st.exists) { UI.toast('Item não encontrado'); return; }
  if (st.dir) { WM.open('finder', { path }); return; }
  const k = FS.kindOf(FS.basename(path));
  if (k === 'text') WM.open('textedit', { path });
  else if (k === 'image') WM.open('photos', { path });
  else if (k === 'audio') WM.open('music', { path });
  else if (k === 'video') WM.open('video-player', { path });
  else UI.toast('Não há nenhum app para abrir este tipo de arquivo');
}
window.openPath = openPath;

/* ==========================================================================
   Desktop
   ========================================================================== */
const Desktop = (() => {
  const ICON_CC = Icons.sym('cc');

  const DOCK_APPS = ['finder', 'launchpad', 'store', 'terminal', 'notes', 'music', 'freefall', 'settings'];
  const LP_ORDER = ['finder', 'launchpad', 'store', 'freefall', 'terminal', 'notes', 'textedit', 'calculator', 'calendar', 'clock', 'system-monitor', 'disk-utility', 'video-player', 'music', 'photos', 'settings', 'about', 'update'];
  /* Apps do sistema + apps instalados pela Loja Mamute (storeapp:<id>) */
  function lpApps() {
    const ids = LP_ORDER.concat(Object.keys(AppRegistry).filter((id) => id.indexOf('storeapp:') === 0));
    return ids.map((id) => AppRegistry[id]).filter(Boolean);
  }

  const state = { booted: false, locked: false, overlay: null, dockSize: 40, booting: false, menus: [] };
  const qs = (id) => document.getElementById(id);

  /* ---------------------------------------------------------------- theme */
  function applyTheme() {
    const dark = !!Store.get('dark');
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const a = ACCENTS[Store.get('accent')] || ACCENTS.blue;
    document.documentElement.style.setProperty('--accent', a.hex);
    document.documentElement.style.setProperty('--accent-hi', a.hi);
  }
  function applyWallpaper() {
    const w = WALLPAPERS[Store.get('wallpaper')] || WALLPAPERS.mar;
    qs('wall').style.backgroundImage = `url("${w.src}")`;
  }
  function applyBrightness() {
    let d = document.getElementById('screen-dim');
    if (!d) { d = document.createElement('div'); d.id = 'screen-dim'; qs('screen').appendChild(d); }
    const b = U.clamp(Number(Store.get('brightness')) || 85, 10, 100);
    d.style.opacity = String((((100 - b) / 100) * 0.5).toFixed(3));
  }

  /* ---------------------------------------------------------------- boot */
  function runBoot(opts) {
    opts = opts || {};
    const boot = qs('boot'), fill = qs('boot-fill'), logo = qs('boot-logo');
    logo.innerHTML = Icons.mammoth();
    qs('po-logo').innerHTML = Icons.mammoth();
    boot.classList.remove('hidden', 'fade');
    fill.style.width = '0%';
    state.booted = false;
    state.booting = true;
    document.documentElement.classList.add('booting');
    if (window.WM) WM.syncBack();
    let p = 0, skip = false, done = false;
    const finish = () => {
      if (done) return;
      done = true;
      fill.style.width = '100%';
      setTimeout(() => {
        boot.classList.add('fade');
        setTimeout(() => {
          boot.classList.add('hidden');
          boot.classList.remove('fade');
          state.booting = false;
          document.documentElement.classList.remove('booting');
          afterBoot(opts);
        }, 560);
      }, 240);
    };
    const tick = () => {
      if (done) return;
      p += skip ? 20 : (p < 50 ? 6.5 : p < 82 ? 3.4 : 1.7) + Math.random() * 2.2;
      if (p >= 100) { finish(); return; }
      fill.style.width = Math.min(100, p).toFixed(1) + '%';
      setTimeout(tick, skip ? 35 : 130 + Math.random() * 110);
    };
    const onTap = () => { skip = true; };
    boot.addEventListener('click', onTap);
    setTimeout(tick, 280);
    setTimeout(() => { if (!done) finish(); }, 5600);
  }

  function afterBoot(opts) {
    if (opts && opts.unlock) {
      showDesktop();
      if (Store.get('firstBoot')) Store.set('firstBoot', false);
    } else if (opts && opts.lock) {
      lock();
    } else if (!Store.get('setupDone') && window.Setup) {
      // Primeira vez: a configuração inicial é obrigatória e aparece sobre o desktop.
      showDesktop();
      Setup.open({ first: true, onDone: () => enterDesktop() });
    } else if (!Store.get('passwordEnabled')) {
      // Sem senha configurada, o Mamute OS abre direto na Área de Trabalho.
      enterDesktop();
    } else {
      lock();
    }
  }

  /* ---------------------------------------------------------------- lock */
  function renderLock() {
    const d = new Date();
    qs('lock-date').textContent = U.fmtLockDate(d);
    qs('lock-time').textContent = U.fmtClock(d);
    const nm = Store.get('fullName') || 'Usuário';
    const av = qs('lock-avatar');
    av.textContent = U.initials(nm);
    av.style.background = AVATARS[Store.get('avatar') || 0] || AVATARS[0];
    qs('lock-name').textContent = nm;
    const enabled = !!Store.get('passwordEnabled');
    const input = qs('lock-pass');
    const go = qs('lock-go');
    input.disabled = !enabled;
    input.placeholder = enabled ? 'Digite a senha' : '';
    input.closest('.lock-field').classList.toggle('no-password', !enabled);
    qs('lock-hint').textContent = enabled ? 'Digite sua senha para desbloquear' : '';
    go.innerHTML = enabled ? Icons.sym('chevronRight', '', 2.8) : 'Entrar';
    go.setAttribute('aria-label', 'Entrar');
    qs('lock-sleep').innerHTML = Icons.sym('moon');
    const ll = qs('lock-logo'); if (ll) ll.innerHTML = Icons.mammoth();
  }

  function lock() {
    closeOverlays();
    UI.closeMenu();
    state.locked = true;
    const lockEl = qs('lock');
    qs('desktop').classList.add('hidden');
    qs('wall').classList.add('blurred');
    renderLock();
    qs('lock-pass').value = '';
    lockEl.classList.remove('hidden', 'leaving');
    lockEl.classList.remove('entering'); void lockEl.offsetWidth; lockEl.classList.add('entering');
    setTimeout(() => lockEl.classList.remove('entering'), 520);
    if (window.WM) WM.syncBack();
  }

  function tryUnlock() {
    const input = qs('lock-pass');
    if (!Store.get('passwordEnabled')) { unlock(); return; }
    const pass = String(Store.get('password') || '');
    if (input.value === pass) { unlock(); return; }
    const field = input.closest('.lock-field');
    field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
    qs('lock-hint').textContent = input.value ? 'Senha incorreta. Tente novamente.' : 'Digite a senha para desbloquear';
    input.value = '';
    U.haptic(30);
    setTimeout(() => field.classList.remove('shake'), 470);
  }

  function unlock() {
    const lockEl = qs('lock');
    lockEl.classList.add('leaving');
    qs('wall').classList.remove('blurred');
    state.locked = false;
    setTimeout(() => { lockEl.classList.add('hidden'); lockEl.classList.remove('leaving'); }, 480);
    enterDesktop();
  }

  function enterDesktop() {
    showDesktop();
    if (Store.get('firstBoot')) {
      Store.set('firstBoot', false);
      setTimeout(() => UI.notify({
        title: 'Bem-vindo ao Mamute OS',
        text: 'Tudo fica só no seu aparelho, dentro da pasta Mamute OS. A Loja instala e desinstala apps de verdade e o Freefall vê a tela para ajudar.',
        icon: Icons.app('about'), timeout: 8500,
      }), 950);
    }
  }

  function showDesktop() {
    const d = qs('desktop');
    d.classList.remove('hidden');
    d.classList.remove('entering'); void d.offsetWidth; d.classList.add('entering');
    setTimeout(() => d.classList.remove('entering'), 700);
    renderMenubar();
    syncDock();
    renderWidgets();
    if (window.WM) WM.syncBack();
  }

  /* ---------------------------------------------------------------- menubar */
  const FINDER_MENUS = [
    { title: 'Arquivo', items: [
      { label: 'Nova Janela de Arquivos', icon: 'plus', action: () => WM.open('finder', { path: FS.home() }) },
      { label: 'Nova Pasta na Área de Trabalho', icon: 'folder', action: () => newDesktopFolder() },
    ] },
    { title: 'Visualizar', items: [
      { label: 'Abrir Launchpad', icon: 'grid', action: () => openLaunchpad() },
      { label: 'Abrir Spotlight', icon: 'search', action: () => openSpotlight() },
    ] },
    { title: 'Ajuda', items: [
      { label: 'Sobre o Mamute', icon: 'info', action: () => WM.open('about') },
      { label: 'Abrir Terminal Mamute', icon: 'terminal', action: () => WM.open('terminal') },
    ] },
  ];

  function renderMenubar() {
    const win = WM.focused();
    const def = win ? win.def : null;
    qs('mb-appname').textContent = def ? def.name : 'Arquivos Mamute';
    const menus = def && def.menus ? def.menus(win) : FINDER_MENUS;
    state.menus = menus;
    const nav = qs('mb-menus');
    nav.innerHTML = '';
    menus.forEach((m) => {
      const b = document.createElement('button');
      b.className = 'mb-item';
      b.textContent = m.title;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.classList.contains('open')) { UI.closeMenu(); return; }
        const r = b.getBoundingClientRect();
        b.classList.add('open');
        UI.menu(Math.round(r.left), Math.round(r.bottom + 4), m.items);
      });
      nav.appendChild(b);
    });
  }

  function openAppleMenu(btn) {
    if (btn.classList.contains('open')) { UI.closeMenu(); return; }
    btn.classList.add('open');
    const r = btn.getBoundingClientRect();
    UI.menu(Math.round(r.left), Math.round(r.bottom + 4), [
      { label: 'Sobre o Mamute', icon: 'info', action: () => WM.open('about') },
      { sep: true },
      { label: 'Ajustes Mamute…', icon: 'gear', action: () => WM.open('settings') },
      { label: 'Loja Mamute', appIcon: 'store', action: () => WM.open('store') },
      { label: 'Freefall Mamute', appIcon: 'freefall', action: () => WM.open('freefall') },
      { label: 'Atualizações Mamute…', icon: 'downloadCircle', action: () => { WM.open('update'); maybeCheck(); } },
      { sep: true },
      { label: 'Configuração Inicial…', icon: 'sparkles', action: () => { if (window.Setup) Setup.open({ reopen: true, onDone: () => {} }); } },
      { label: 'Bloquear Tela', icon: 'lock', action: () => lock() },
      { label: 'Reiniciar…', icon: 'restart', action: () => confirmRestart() },
      { label: 'Desligar…', icon: 'power', danger: true, action: () => confirmShutdown() },
    ]);
  }

  function confirmRestart() {
    UI.sheet({ title: 'Reiniciar o Mamute?', message: 'As janelas abertas serão fechadas. Seus arquivos e ajustes continuam salvos neste aparelho.', confirmLabel: 'Reiniciar' }).then((ok) => { if (ok) restart(); });
  }
  function confirmShutdown() {
    UI.sheet({ title: 'Desligar?', message: 'O Mamute será desligado. Toque na tela para ligar de novo.', confirmLabel: 'Desligar', danger: true }).then((ok) => { if (ok) shutdown(); });
  }
  function closeWindows() {
    closeOverlays(); UI.closeMenu(); UI.closeSheet(null);
    WM.list().forEach((w) => WM.close(w));
  }
  function restart() {
    closeWindows();
    qs('desktop').classList.add('hidden');
    setTimeout(() => runBoot({}), 280);
  }
  function shutdown() {
    closeWindows();
    qs('desktop').classList.add('hidden');
    qs('poweroff').classList.remove('hidden');
    if (window.WM) WM.syncBack();
  }

  function maybeCheck() {
    const s = UpdateManager.state;
    if (s.checking || s.downloading) return;
    if (!s.lastCheck || Date.now() - s.lastCheck > 60000) UpdateManager.check(true);
  }

  /* ---------------------------------------------------------------- dock */
  function buildDock() {
    const dock = qs('dock');
    dock.innerHTML = '';
    DOCK_APPS.forEach((id) => dock.appendChild(dockItem(id)));
    const sep = document.createElement('div');
    sep.className = 'dock-sep';
    dock.appendChild(sep);
    dock.appendChild(dockItem('trash'));
    // Propriedades (não addEventListener) para poder reconstruir o Dock sem duplicar eventos.
    dock.onclick = onDockClick;
    dock.onpointermove = onDockMove;
    dock.onpointerdown = onDockMove;
    ['pointerleave', 'pointerup', 'pointercancel'].forEach((ev) => { dock['on' + ev] = resetDockMag; });
    if (!dock._lpBound) {
      dock._lpBound = true;
      U.longPress(dock, (e) => {
        const it = e.target.closest('.dock-item');
        if (it) { showTip(it); }
      }, { delay: 360 });
    }
  }
  function rebuildDock() {
    buildDock();
    layoutDock();
    syncDock();
    resetDockMag();
  }

  /* ---------------------------------------------------------------- widgets */
  function renderWidgets() {
    const host = qs('widgets');
    if (!host) return;
    const show = Store.get('widgets') !== false && !state.locked;
    host.classList.toggle('hidden', !show);
    if (!show) return;
    const d = new Date();
    const info = (() => { try { return Native.deviceInfo() || {}; } catch (e) { return {}; } })();
    const gb = (n) => { n = Number(n) || 0; if (n <= 0) return '—'; return (n / 1073741824).toFixed(n >= 10 * 1073741824 ? 0 : 1).replace('.', ',') + ' GB'; };
    const mb = (n) => { n = Number(n) || 0; if (n <= 0) return '—'; return n >= 1073741824 ? gb(n) : Math.round(n / 1048576) + ' MB'; };
    const total = Number(info.deviceTotal) || 0, free = Number(info.deviceFree) || 0;
    const usedPct = total > 0 ? Math.max(0, Math.min(100, Math.round((1 - free / total) * 100))) : 0;
    const name = Store.get('fullName') || Store.get('username') || '';
    const batt = Number(info.batteryLevel);
    const model = info.model || 'Android';
    const hello = name ? 'Olá, ' + name.split(' ')[0] : 'Bem-vindo';
    host.innerHTML = `
      <button class="wg wg-clock" data-open="clock" aria-label="Abrir Relógio">
        <span class="wg-time">${U.fmtClock(d)}</span>
        <span class="wg-date">${U.esc(U.fmtLockDate(d))}</span>
        <span class="wg-hi">${U.esc(hello)}</span>
      </button>
      <button class="wg wg-disk" data-open="disk-utility" aria-label="Abrir Utilitário de Disco">
        <span class="wg-k">${Icons.sym('harddrive')} Armazenamento</span>
        <b>${free > 0 ? gb(free) + ' livres' : 'Dados do aparelho'}</b>
        <span class="wg-bar"><i style="width:${usedPct}%"></i></span>
        <small>${total > 0 ? 'de ' + gb(total) : 'Consulte o Utilitário de Disco'}${info.mamuteSize ? ' · Mamute OS: ' + mb(info.mamuteSize) : ''}</small>
      </button>
      <button class="wg wg-dev" data-open="settings:device" aria-label="Ver dados do aparelho">
        <span class="wg-k">${Icons.sym('cpu')} Aparelho</span>
        <b>${U.esc(String(model))}</b>
        <small>${info.android ? 'Android ' + U.esc(String(info.android)) : 'Android'}${info.cores ? ' · ' + info.cores + ' núcleos' : ''}${Number.isFinite(batt) && batt >= 0 ? ' · ' + Math.round(batt) + '%' : ''}</small>
      </button>`;
    host.querySelectorAll('.wg').forEach((b) => b.addEventListener('click', () => {
      U.haptic(6);
      const t = b.dataset.open;
      if (t.indexOf('settings:') === 0) WM.open('settings', { pane: t.split(':')[1] });
      else WM.open(t);
    }));
  }

  function dockItem(id) {
    const def = id === 'trash' ? { name: 'Lixeira' } : id === 'launchpad' ? { name: 'Launchpad Mamute' } : (AppRegistry[id] || { name: id });
    const b = document.createElement('button');
    b.className = 'dock-item';
    b.dataset.app = id;
    b.setAttribute('aria-label', def.name);
    b.innerHTML = `${Icons.app(id)}<span class="dock-tip">${U.esc(def.name)}</span><i class="dot"></i>`;
    return b;
  }

  function dockMaxSize() {
    const dock = qs('dock');
    const n = Math.max(1, dock.children.length);
    const avail = window.innerWidth - 12 - 22;
    const want = dockWant();
    const gap = Math.max(4, Math.round(want * 0.14));
    return Math.max(28, Math.floor((avail - gap * (n - 1)) / n));
  }

  /* Tamanho desejado do Dock; em paisagem de celular (tela baixa) fica mais enxuto
     para sobrar altura útil às janelas. */
  /* Escala automática: usa 844×390 como referência e cresce/encolhe de leve
     conforme a tela, para nada ficar espremido nem sobrando. */
  function uiScale() {
    const w = window.innerWidth, h = window.innerHeight;
    if (!w || !h) return 1;
    const k = Math.pow(Math.min(w / 844, h / 390), 0.85);
    return Math.max(0.94, Math.min(1.12, Math.round(k * 1000) / 1000));
  }
  function applyScale() {
    const k = uiScale();
    const root = document.documentElement;
    if (root.style.getPropertyValue('--ui') !== String(k)) root.style.setProperty('--ui', String(k));
    root.dataset.ui = k < 0.98 ? 'sm' : (k > 1.08 ? 'lg' : 'md');
  }
  function dockWant() {
    const want = Number(Store.get('dockSize')) || 50;
    const land = window.innerWidth > window.innerHeight && window.innerHeight <= 520;
    return (land ? Math.min(want, 38) : want) * uiScale();
  }

  function layoutDock() {
    applyScale();
    const dock = qs('dock');
    if (!dock || !dock.children.length) return;
    const want = dockWant();
    const size = Math.round(Math.max(26, Math.min(want, dockMaxSize())));
    const gap = Math.max(3, Math.min(Math.round(want * 0.16), Math.round(size * 0.18)));
    state.dockSize = size;
    dock.style.setProperty('--dock-size', size + 'px');
    dock.style.setProperty('--dock-gap', gap + 'px');
    const sep = dock.querySelector('.dock-sep');
    if (sep) sep.style.height = Math.round(size * 0.84) + 'px';
  }

  function bounce(it) {
    if (!it) return;
    it.classList.remove('bounce'); void it.offsetWidth; it.classList.add('bounce');
    setTimeout(() => it.classList.remove('bounce'), 660);
  }
  function showTip(it) {
    document.querySelectorAll('.dock-item.tip').forEach((x) => x.classList.remove('tip'));
    it.classList.add('tip');
    U.haptic(8);
    setTimeout(() => it.classList.remove('tip'), 1500);
  }

  function onDockClick(e) {
    const it = e.target.closest('.dock-item');
    if (!it) return;
    const id = it.dataset.app;
    U.haptic(8);
    if (id === 'launchpad') { bounce(it); openLaunchpad(); return; }
    bounce(it);
    if (id === 'trash') { WM.open('finder', { path: FS.join(FS.home(), '.Trash') }); return; }
    const ws = WM.byApp(id);
    if (!ws.length) { WM.open(id); return; }
    const min = ws.filter((w) => w.minimized);
    if (min.length) { WM.restore(min[min.length - 1]); return; }
    const top = ws.slice().sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
    WM.focus(top);
  }

  function syncDock() {
    document.querySelectorAll('.dock-item').forEach((it) => {
      const id = it.dataset.app;
      const running = id !== 'launchpad' && WM.byApp(id).length > 0;
      it.classList.toggle('running', running);
    });
  }

  function onDockMove(e) {
    if (!Store.get('dockMag')) return;
    const dock = qs('dock');
    const size = state.dockSize || 40;
    const cx = e.clientX;
    dock.querySelectorAll('.dock-item').forEach((it) => {
      const r = it.getBoundingClientRect();
      const c = r.left + r.width / 2;
      const d = Math.abs(cx - c) / (size * 1.85);
      const s = 1 + 0.4 * Math.exp(-d * d);
      it.style.transform = `translateY(${(-(s - 1) * size * 0.42).toFixed(2)}px) scale(${s.toFixed(3)})`;
    });
  }
  function resetDockMag() {
    document.querySelectorAll('.dock-item').forEach((it) => { it.style.transform = ''; });
  }

  /* ---------------------------------------------------------------- desktop icons */
  function renderDesktopIcons() {
    const host = qs('desktop-icons');
    const dir = FS.join(FS.home(), 'Área de Trabalho');
    const r = FS.list(dir);
    host.innerHTML = '';
    if (!r || !r.ok) return;
    r.entries.filter((e) => !e.hidden).forEach((e) => {
      const p = FS.join(dir, e.name);
      const b = document.createElement('button');
      b.className = 'dicon';
      b.dataset.name = e.name;
      const label = FS.localize(e.name).replace(/\.(txt|md|json|csv|log)$/i, '');
      b.innerHTML = `<div class="dicon-img">${FS.iconFor(e)}</div><span>${U.esc(label)}</span>`;
      b.addEventListener('click', () => { U.haptic(6); openPath(p); });
      U.longPress(b, (ev) => { desktopIconMenu(e, p, ev); }, { delay: 460 });
      host.appendChild(b);
    });
  }

  function desktopIconMenu(e, p, ev) {
    const dir = FS.join(FS.home(), 'Área de Trabalho');
    const x = ev.clientX || (window.innerWidth - 210);
    const y = ev.clientY || 120;
    UI.menu(x, y, [
      { label: 'Abrir', icon: 'arrowUpRight', action: () => openPath(p) },
      { sep: true },
      { label: 'Renomear…', icon: 'pencil', action: () => renameItem(dir, e.name) },
      { label: 'Duplicar', icon: 'copy', action: () => { const dest = FS.uniquePath(dir, e.name); FS.cp(p, dest); UI.toast('Cópia criada'); } },
      { sep: true },
      { label: 'Mover para a Lixeira', icon: 'trash', danger: true, action: () => { FS.moveToTrash(p); UI.toast('Movido para a Lixeira'); } },
    ]);
  }

  function renameItem(dir, name) {
    UI.sheet({ title: 'Renomear', message: 'Digite o novo nome para “' + name + '”.', input: true, value: name, confirmLabel: 'Renomear', selectBase: true, maxlength: 80 }).then((v) => {
      if (v == null) return;
      const nn = String(v).trim();
      if (!nn || nn === name) return;
      if (nn.includes('/')) { UI.toast('O nome não pode conter “/”'); return; }
      const r = FS.mv(FS.join(dir, name), FS.join(dir, nn));
      if (r && r.ok) UI.toast('Renomeado'); else UI.toast('Já existe um item com esse nome');
    });
  }

  function newDesktopFolder() {
    const dir = FS.join(FS.home(), 'Área de Trabalho');
    const p = FS.uniquePath(dir, 'Nova Pasta');
    FS.mkdir(p);
    UI.toast('Pasta criada na Área de Trabalho');
  }

  /* ---------------------------------------------------------------- overlays */
  function closeOverlays() {
    const lp = qs('launchpad'), sp = qs('spotlight'), cc = qs('control-center');
    if (lp) { lp.classList.add('hidden'); lp.innerHTML = ''; }
    if (sp) { sp.classList.add('hidden'); sp.innerHTML = ''; }
    if (cc) { cc.classList.add('hidden'); }
    const ccBtn = qs('mb-cc'); if (ccBtn) ccBtn.classList.remove('open');
    state.overlay = null;
  }

  /* ---- Launchpad ---- */
  function openLaunchpad() {
    const el = qs('launchpad');
    if (state.overlay === 'launchpad') { closeLaunchpad(); return; }
    closeOverlays();
    state.overlay = 'launchpad';
    const apps = lpApps();
    el.innerHTML = `
      <div class="lp-search">${Icons.sym('search')}<input type="search" placeholder="Pesquisar" autocomplete="off" spellcheck="false" aria-label="Pesquisar apps"></div>
      <div class="lp-grid">${apps.map((a, i) => `<button class="lp-app" data-app="${a.id}" style="animation-delay:${i * 22}ms">${Icons.app(a.id)}<span>${U.esc(a.name)}</span></button>`).join('')}</div>`;
    el.classList.remove('hidden', 'leaving');
    const input = el.querySelector('input');
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      el.querySelectorAll('.lp-app').forEach((b) => {
        const a = AppRegistry[b.dataset.app];
        b.classList.toggle('hidden', !!q && !(a.name.toLowerCase().includes(q) || a.id.includes(q)));
      });
    });
    if (window.WM) WM.syncBack();
  }
  function closeLaunchpad(after) {
    const el = qs('launchpad');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('leaving');
    state.overlay = null;
    setTimeout(() => { el.classList.add('hidden'); el.classList.remove('leaving'); el.innerHTML = ''; if (after) after(); }, 190);
    if (window.WM) WM.syncBack();
  }

  /* ---- Spotlight ---- */
  let spItems = [], spSel = 0, spRun = null;

  function spotlightSearch(q) {
    const out = [];
    const ql = q.toLowerCase();
    const apps = lpApps();
    const pushApp = (a) => out.push({ kind: 'app', title: a.name, sub: 'Aplicativo', ico: Icons.app(a.id), run: () => WM.open(a.id) });
    if (!ql) {
      apps.slice(0, 5).forEach(pushApp);
      out.push({ kind: 'sys', title: 'Abrir Ajustes Mamute', sub: 'Sistema', ico: Icons.sym('gear', 'sys'), run: () => WM.open('settings') });
      out.push({ kind: 'sys', title: 'Verificar Atualizações', sub: 'Sistema', ico: Icons.sym('downloadCircle', 'sys'), run: () => { WM.open('update'); UpdateManager.check(false); } });
      out.push({ kind: 'sys', title: 'Abrir o Terminal Mamute', sub: 'Sistema', ico: Icons.sym('terminal', 'sys'), run: () => WM.open('terminal') });
      return out.slice(0, 8);
    }
    apps.filter((a) => a.name.toLowerCase().includes(ql) || a.id.includes(ql)).slice(0, 4).forEach(pushApp);
    const home = FS.home();
    const walk = (dir, depth) => {
      if (depth > 4 || out.length > 20) return;
      const r = FS.list(dir);
      if (!r || !r.ok) return;
      for (const e of r.entries) {
        if (e.hidden || e.virtual) continue;
        const p = FS.join(dir, e.name);
        if (e.name.toLowerCase().includes(ql)) {
          out.push({ kind: 'file', title: FS.localize(e.name), sub: p.replace(home, '~'), ico: FS.iconFor(e), run: () => openPath(p) });
        }
        if (e.dir && e.name !== 'Library' && e.name !== 'Applications' && e.name !== '.Trash') walk(p, depth + 1);
      }
    };
    walk(home, 0);
    // Sem buscador próprio: o texto livre vira pesquisa no Chrome/Firefox padrão do aparelho.
    out.push({ kind: 'web', title: `Pesquisar “${q}” no navegador`, sub: `Abre no ${(Native.defaultBrowser && Native.defaultBrowser()) || 'Chrome ou Firefox'}`, ico: Icons.sym('globe', 'sys'), run: () => Native.openUrl('https://www.google.com/search?q=' + encodeURIComponent(q)) });
    return out.slice(0, 15);
  }

  function renderSpotlightResults() {
    const res = qs('spotlight').querySelector('.sp-results');
    if (!res) return;
    if (!spItems.length) { res.innerHTML = ''; return; }
    const kindLabel = { app: 'App', file: 'Arquivo', sys: 'Sistema', web: 'Navegador' };
    res.innerHTML = spItems.map((it, i) => `<button class="sp-item${i === spSel ? ' sel' : ''}" data-i="${i}">
      <span class="sp-ico${it.kind === 'sys' ? ' sys' : ''}">${it.ico}</span>
      <span class="sp-txt"><span class="sp-title">${U.esc(it.title)}</span><span class="sp-sub">${U.esc(it.sub)}</span></span>
      <span class="sp-kind">${kindLabel[it.kind] || ''}</span></button>`).join('');
    const sel = res.querySelector('.sp-item.sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
  }

  function runSpotlight(i) {
    const it = spItems[i];
    if (!it) return;
    closeSpotlight();
    setTimeout(() => { try { it.run(); } catch (e) { console.error(e); } }, 60);
  }

  function openSpotlight() {
    const el = qs('spotlight');
    if (state.overlay === 'spotlight') { closeSpotlight(); return; }
    closeOverlays();
    state.overlay = 'spotlight';
    el.innerHTML = `<div class="sp-box"><div class="sp-input-row">${Icons.sym('search')}<input id="sp-input" type="text" placeholder="Buscar apps e arquivos — ou pesquisar no navegador" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Buscar"></div><div class="sp-results"></div></div>`;
    el.classList.remove('hidden');
    const input = el.querySelector('#sp-input');
    const res = el.querySelector('.sp-results');
    const run = () => { spItems = spotlightSearch(input.value.trim()); spSel = 0; renderSpotlightResults(); };
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); spSel = Math.min(spItems.length - 1, spSel + 1); renderSpotlightResults(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); spSel = Math.max(0, spSel - 1); renderSpotlightResults(); }
      else if (e.key === 'Enter') { e.preventDefault(); runSpotlight(spSel); }
    });
    res.addEventListener('click', (e) => {
      const b = e.target.closest('.sp-item');
      if (b) runSpotlight(Number(b.dataset.i));
    });
    run();
    setTimeout(() => { try { input.focus(); } catch (e) {} }, 90);
    if (window.WM) WM.syncBack();
  }
  function closeSpotlight() {
    const el = qs('spotlight');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden'); el.innerHTML = '';
    state.overlay = null;
    if (window.WM) WM.syncBack();
  }

  /* ---- Control Center ---- */
  function renderCC() {
    const el = qs('control-center');
    if (!el) return;
    const s = UpdateManager.snapshot();
    const upd = s.hasUpdate ? `Nova versão ${s.latestVersion} disponível` : (s.checking ? 'Verificando…' : (s.lastCheck ? 'Atualizado ' + U.timeAgo(s.lastCheck) : 'Toque para verificar'));
    const br = Number(Store.get('brightness')) || 85;
    const vo = Number(Store.get('volume')) || 65;
    el.innerHTML = `
      <div class="cc-card cc-connect">
        <div class="cc-row"><button class="cc-toggle${Store.get('wifi') ? ' on' : ''}" data-t="wifi" aria-label="Wi-Fi">${Icons.sym('wifi')}</button><div><div class="cc-label">Wi-Fi</div><div class="cc-sub">${Store.get('wifi') ? 'Mamute-Net (simulado)' : 'Desligado'}</div></div></div>
        <div class="cc-row"><button class="cc-toggle${Store.get('bluetooth') ? ' on' : ''}" data-t="bluetooth" aria-label="Bluetooth">${Icons.sym('bluetooth')}</button><div><div class="cc-label">Bluetooth</div><div class="cc-sub">${Store.get('bluetooth') ? 'Ligado' : 'Desligado'}</div></div></div>
        <div class="cc-row"><button class="cc-toggle${Store.get('airdrop') ? ' on' : ''}" data-t="airdrop" aria-label="AirDrop">${Icons.sym('airdrop')}</button><div><div class="cc-label">AirDrop</div><div class="cc-sub">${Store.get('airdrop') ? 'Só contatos' : 'Desligado'}</div></div></div>
      </div>
      <div class="cc-card cc-tela">
        <div class="cc-title">${Icons.sym('sun')}Tela</div>
        <div class="cc-mini">
          <button data-a="dark" class="${Store.get('dark') ? 'on' : ''}">${Icons.sym('moon')}Escuro</button>
          <button data-a="lock">${Icons.sym('lock')}Bloquear</button>
          <button data-a="widgets" class="${Store.get('widgets') !== false ? 'on' : ''}">${Icons.sym('grid')}Widgets</button>
        </div>
      </div>
      <div class="cc-card wide cc-brilho">
        <div class="cc-title">${Icons.sym('sun')}Brilho</div>
        <input class="cc-slider" type="range" min="15" max="100" step="1" value="${br}" data-s="brightness" style="--p:${br}%" aria-label="Brilho">
      </div>
      <div class="cc-card wide cc-vol">
        <div class="cc-title">${Icons.sym('volume')}Volume</div>
        <input class="cc-slider" type="range" min="0" max="100" step="1" value="${vo}" data-s="volume" style="--p:${vo}%" aria-label="Volume">
      </div>
      <button class="cc-card wide cc-upd" data-a="update">
        <span class="cc-upd-ico">${Icons.sym('downloadCircle')}</span>
        <span class="cc-upd-txt"><span class="cc-label">Atualizações Mamute</span><span class="cc-sub">${U.esc(upd)}</span></span>
        <span class="chev">${Icons.sym('chevronRight')}</span>
      </button>`;
  }

  function openCC() {
    if (state.overlay === 'cc') { closeCC(); return; }
    closeOverlays();
    state.overlay = 'cc';
    renderCC();
    qs('control-center').classList.remove('hidden');
    qs('mb-cc').classList.add('open');
    if (window.WM) WM.syncBack();
  }
  function closeCC() {
    const el = qs('control-center');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden');
    qs('mb-cc').classList.remove('open');
    state.overlay = null;
    if (window.WM) WM.syncBack();
  }

  function closeTopOverlay() {
    if (state.overlay === 'spotlight') { closeSpotlight(); return true; }
    if (state.overlay === 'launchpad') { closeLaunchpad(); return true; }
    if (state.overlay === 'cc') { closeCC(); return true; }
    return false;
  }

  /* ---------------------------------------------------------------- update badge */
  function syncUpdate(st) {
    const b = qs('mb-update');
    if (!b) return;
    b.classList.toggle('has-update', !!st.hasUpdate);
    b.classList.toggle('checking', !!st.checking);
    b.title = st.hasUpdate ? `Atualização ${st.latestVersion} disponível` : 'Verificar atualizações';
    if (state.overlay === 'cc') renderCC();
  }

  /* ---------------------------------------------------------------- clocks + battery */
  function tickClock() {
    const d = new Date();
    const c = qs('mb-clock');
    if (c) c.textContent = window.innerWidth <= 520 ? U.fmtClock(d) : U.fmtMenubarClock(d);
    if (state.locked) {
      const t = qs('lock-time'), dt = qs('lock-date');
      if (t) t.textContent = U.fmtClock(d);
      if (dt) dt.textContent = U.fmtLockDate(d);
    }
  }
  function updateBattery() {
    const el = qs('mb-battery');
    if (!el) return;
    const set = (lvl, chg) => { el.innerHTML = `${Icons.battery(lvl, chg)}<span>${Math.round(lvl * 100)}%</span>`; };
    if (navigator.getBattery) {
      navigator.getBattery().then((b) => {
        set(b.level, b.charging);
        b.addEventListener('levelchange', () => set(b.level, b.charging));
        b.addEventListener('chargingchange', () => set(b.level, b.charging));
      }).catch(() => set(0.86, false));
    } else set(0.86, false);
  }

  /* ---------------------------------------------------------------- events */
  function bindEvents() {
    qs('mb-apple').addEventListener('click', (e) => { e.stopPropagation(); openAppleMenu(qs('mb-apple')); });
    qs('mb-appname').addEventListener('click', (e) => {
      e.stopPropagation();
      const r = qs('mb-appname').getBoundingClientRect();
      UI.menu(Math.round(r.left), Math.round(r.bottom + 4), [
        { label: 'Sobre o Mamute', icon: 'info', action: () => WM.open('about') },
        { label: 'Ajustes Mamute…', icon: 'gear', action: () => WM.open('settings') },
        { sep: true },
        { label: 'Atualizações Mamute…', icon: 'downloadCircle', action: () => { WM.open('update'); maybeCheck(); } },
      ]);
    });
    qs('mb-update').addEventListener('click', () => { WM.open('update'); maybeCheck(); });
    qs('mb-search').addEventListener('click', () => openSpotlight());
    qs('mb-cc').addEventListener('click', (e) => { e.stopPropagation(); openCC(); });
    qs('mb-wifi').addEventListener('click', (e) => { e.stopPropagation(); openCC(); });

    // Lock screen
    qs('lock-form').addEventListener('submit', (e) => { e.preventDefault(); tryUnlock(); });
    qs('lock-sleep').addEventListener('click', () => { U.haptic(8); qs('lock-pass').blur(); });

    // Power off screen
    qs('poweroff').addEventListener('click', () => {
      qs('poweroff').classList.add('hidden');
      runBoot({});
    });

    // Launchpad: app taps + backdrop
    qs('launchpad').addEventListener('click', (e) => {
      const b = e.target.closest('.lp-app');
      if (b) {
        U.haptic(8);
        const id = b.dataset.app;
        closeLaunchpad(() => {
          WM.open(id);
          const di = document.querySelector(`.dock-item[data-app="${id}"]`);
          if (di) bounce(di);
        });
        return;
      }
      if (e.target === qs('launchpad') || e.target.classList.contains('lp-grid')) closeLaunchpad();
    });

    // Spotlight backdrop
    qs('spotlight').addEventListener('click', (e) => { if (e.target === qs('spotlight')) closeSpotlight(); });

    // Control Center interactions
    qs('control-center').addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]');
      if (t) {
        const k = t.dataset.t;
        const v = !Store.get(k);
        Store.set(k, v);
        U.haptic(8);
        renderCC();
        UI.toast(k === 'wifi' ? (v ? 'Wi-Fi ligado (simulado)' : 'Wi-Fi desligado') : k === 'bluetooth' ? (v ? 'Bluetooth ligado' : 'Bluetooth desligado') : (v ? 'AirDrop ligado' : 'AirDrop desligado'), 1300);
        return;
      }
      const a = e.target.closest('[data-a]');
      if (a) {
        const k = a.dataset.a;
        if (k === 'dark') { Store.set('dark', !Store.get('dark')); renderCC(); }
        else if (k === 'widgets') { Store.set('widgets', Store.get('widgets') === false); renderCC(); UI.toast(Store.get('widgets') !== false ? 'Widgets da Área de Trabalho ligados' : 'Widgets escondidos', 1400); }
        else if (k === 'lock') { closeCC(); lock(); }
        else if (k === 'update') { closeCC(); WM.open('update'); maybeCheck(); }
      }
    });
    qs('control-center').addEventListener('input', (e) => {
      const s = e.target.closest('input[data-s]');
      if (!s) return;
      const k = s.dataset.s;
      const v = Number(s.value);
      s.style.setProperty('--p', v + '%');
      Store.set(k, v);
    });

    // Click outside the Control Center closes it
    document.addEventListener('pointerdown', (e) => {
      if (state.overlay !== 'cc') return;
      if (e.target.closest && (e.target.closest('#control-center') || e.target.closest('#mb-cc'))) return;
      closeCC();
    }, true);

    // Desktop background long-press / right-click
    U.longPress(qs('desktop'), (ev) => {
      const t = ev.target;
      if (t.closest('.win') || t.closest('#menubar') || t.closest('#dock-area') || t.closest('.dicon')) return;
      if (state.overlay) return;
      UI.menu(ev.clientX || 60, ev.clientY || 140, [
        { label: 'Nova Pasta', icon: 'folder', action: () => newDesktopFolder() },
        { label: 'Mudar Papel de Parede…', icon: 'image', action: () => WM.open('settings', { pane: 'wallpaper' }) },
        { label: 'Ajustes Mamute…', icon: 'gear', action: () => WM.open('settings') },
        { sep: true },
        { label: 'Abrir Launchpad', icon: 'grid', action: () => openLaunchpad() },
        { label: 'Atualizar Área de Trabalho', icon: 'refresh', action: () => { renderDesktopIcons(); UI.toast('Área de Trabalho atualizada'); } },
      ]);
    }, { delay: 560 });

    // Escape closes topmost overlay/menu
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (UI.closeMenu()) { e.preventDefault(); return; }
      if (closeTopOverlay()) { e.preventDefault(); }
    });

    // Bus wiring
    Bus.on('wm:focus', () => { renderMenubar(); syncDock(); });
    Bus.on('wm:change', () => { syncDock(); });
    Bus.on('update', (st) => { syncUpdate(st || UpdateManager.snapshot()); });
    Bus.on('store', (d) => {
      if (!d) return;
      const k = d.key;
      if (k === 'dark' || k === 'accent') applyTheme();
      else if (k === 'wallpaper') applyWallpaper();
      else if (k === 'brightness') applyBrightness();
      else if (k === 'dockSize' || k === 'dockMag') { layoutDock(); resetDockMag(); }
      else if (k === 'wifi' || k === 'bluetooth' || k === 'airdrop') { if (state.overlay === 'cc') renderCC(); }
      else if (k === 'fullName' || k === 'avatar' || k === 'password') { if (state.locked) renderLock(); renderWidgets(); }
      else if (k === 'widgets') { renderWidgets(); if (state.overlay === 'cc') renderCC(); }
    });
    Bus.on('apps', () => {
      rebuildDock();
      renderWidgets();
      if (state.overlay === 'launchpad') { closeLaunchpad(); setTimeout(openLaunchpad, 220); }
      if (state.overlay === 'spotlight') { const i = qs('spotlight').querySelector('#sp-input'); if (i) { spItems = spotlightSearch(i.value.trim()); renderSpotlightResults(); } }
    });
    const refreshIcons = U.debounce(() => renderDesktopIcons(), 120);
    Bus.on('fs', (d) => { if (d && d.path === FS.join(FS.home(), 'Área de Trabalho')) refreshIcons(); });

    window.addEventListener('resize', () => { layoutDock(); resetDockMag(); });
  }

  /* ---------------------------------------------------------------- init */
  function init(opts = {}) {
    applyTheme();
    applyWallpaper();
    applyBrightness();

    qs('mb-apple').innerHTML = Icons.mammoth();
    qs('mb-search').innerHTML = Icons.sym('search');
    qs('mb-cc').innerHTML = ICON_CC;
    qs('mb-wifi').innerHTML = Icons.sym('wifi');
    const ui = qs('mb-update').querySelector('.mb-upd-ico');
    if (ui) ui.innerHTML = Icons.sym('downloadCircle');

    buildDock();
    layoutDock();
    renderDesktopIcons();
    bindEvents();
    tickClock();
    setInterval(tickClock, 1000);
    updateBattery();
    setInterval(updateBattery, 30000);
    syncUpdate(UpdateManager.snapshot());

    if (opts.skipBoot) {
      qs('boot').classList.add('hidden');
      afterBoot(opts);
    } else {
      runBoot(opts);
    }
  }

  return {
    init, lock, unlock, showDesktop, renderMenubar, renderDesktopIcons, renderWidgets, layoutDock, dockMaxSize,
    openLaunchpad, openSpotlight, openCC, closeOverlays, closeTopOverlay, state,
  };
})();
window.Desktop = Desktop;
