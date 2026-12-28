/* ==========================================================================
   Mamute — desktop.js
   UI helpers (toast, sheet, menu, notifications), wallpaper/theme, boot,
   lock screen, menu bar, dock, desktop icons, Launchpad, Spotlight and
   Control Center. Everything runs locally in the WebView.
   ========================================================================== */

const WALLPAPERS = {
  futuro: { name: 'Futuro Mamute', src: 'img/wall-futuro.svg', live: true },
  neon: { name: 'Neon', src: 'img/wall-neon.svg', live: true },
  mar: { name: 'Mar', src: 'img/wall-mar.jpg' },
  sequoia: { name: 'Sequoia', src: 'img/wall-sequoia.jpg' },
  sonoma: { name: 'Sonoma', src: 'img/wall-sonoma.jpg' },
  ventura: { name: 'Ventura', src: 'img/wall-ventura.jpg' },
  aurora: { name: 'Aurora animada', src: 'img/wall-aurora.svg', live: true },
  pulso: { name: 'Pulso', src: 'img/wall-pulso.svg', live: true },
  estrelas: { name: 'Estrelas', src: 'img/wall-estrelas.svg', live: true },
  /* v2.2.0 — papéis de parede dos temas inspirados no Linux */
  mint: { name: 'Mint Mamute', src: 'img/wall-mint.svg' },
  zorin: { name: 'Zorin Mamute', src: 'img/wall-zorin.svg' },
  cutefish: { name: 'Cutefish Mamute', src: 'img/wall-cutefish.svg' },
};
window.WALLPAPERS = WALLPAPERS;
/* v2.0.0 — widgets da Área de Trabalho. O relógio fica visível; os demais vêm
   desligados por padrão para a tela inicial ficar limpa e podem ser ligados
   em Ajustes Mamute › Área de Trabalho (ou no menu de contexto dos widgets). */
const WIDGET_META = [
  { id: 'clock', name: 'Relógio', desc: 'Hora, data e saudação, em vidro discreto.' },
  { id: 'pulse', name: 'Pulso do Mamute', desc: 'Anéis de RAM, armazenamento e bateria.' },
  { id: 'weather', name: 'Clima', desc: 'Previsão da cidade escolhida (só busca quando você pede).' },
  { id: 'agenda', name: 'Agenda', desc: 'Próximo evento do Calendário Mamute.' },
  { id: 'disk', name: 'Armazenamento', desc: 'Espaço usado e livre no aparelho.' },
  { id: 'dev', name: 'Aparelho', desc: 'Modelo, Android, núcleos e bateria.' },
  { id: 'financas', name: 'Finanças', desc: 'Saldo do mês e últimas movimentações do Finanças Mamute.' },
  { id: 'habitos', name: 'Hábitos', desc: 'Quantos hábitos você já marcou hoje.' },
  { id: 'adesivos', name: 'Adesivos', desc: 'O adesivo mais recente, direto na tela.' },
];
const WG_HIDDEN_DEFAULT = ['pulse', 'weather', 'agenda', 'disk', 'dev', 'financas', 'habitos', 'adesivos'];
window.WIDGET_META = WIDGET_META;
window.WG_HIDDEN_DEFAULT = WG_HIDDEN_DEFAULT;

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

  /* ---------------------------------------------------------------- notify
     Repetidas iguais em até 8 s agrupam (histórico e pilha viram "título (N×)",
     sem inflar o contador de não lidas); a pilha visível tem teto de 4 e o
     Não Perturbe continua guardando no histórico sem mostrar na tela. */
  const NOTIF_GROUP_MS = 8000, NOTIF_STACK_MAX = 4;
  function pushNotifHistory(o) {
    try {
      const now = Date.now();
      const title = o.title || 'Notificação', text = o.text || '';
      const hist = Array.isArray(Store.data.notifHistory) ? Store.data.notifHistory.slice() : [];
      const top = hist[0];
      const grouped = !!(top && top.title === title && (top.text || '') === text && now - (top.time || top.at || 0) < NOTIF_GROUP_MS);
      if (grouped) { top.time = now; top.count = (Number(top.count) || 1) + 1; }
      else hist.unshift({ title, text, time: now, icon: o.histIcon || '', count: 1 });
      Store.data.notifHistory = hist.slice(0, 30);
      Store._scheduleSave();
      if (!grouped) {
        const ds = window.Desktop && window.Desktop.state;
        if (ds) ds.notifUnread = (ds.notifUnread || 0) + 1;
      }
      const b = document.getElementById('mb-cc');
      if (b) b.classList.toggle('has-notif', true);
    } catch (e) {}
  }
  function notify(o = {}) {
    pushNotifHistory(o);
    if (Store.get('dnd')) return () => {};
    const stack = document.getElementById('notif-stack');
    if (!stack) return () => {};
    if (!stack.getAttribute('aria-live')) {
      stack.setAttribute('aria-live', 'polite');
      stack.setAttribute('aria-atomic', 'false');
      stack.setAttribute('aria-label', 'Notificações');
    }
    const acts = [];
    if (o.actionLabel) acts.push(`<button class="btn primary small" data-act="main">${U.esc(o.actionLabel)}</button>`);
    (o.actions || []).forEach((a, i) => acts.push(`<button class="btn small${a.primary ? ' primary' : ''}" data-act="x${i}">${U.esc(a.label || '')}</button>`));
    /* Agrupa na pilha só sem botões de ação: com ação, cada aviso é próprio. */
    const now = Date.now();
    const key = String(o.title || '').length + ':' + String(o.title || '') + String(o.text || '');
    if (!acts.length) {
      for (const child of Array.from(stack.children)) {
        if (child.dataset.notifKey !== key || child.classList.contains('out')) continue;
        if (now - (Number(child.dataset.notifAt) || 0) >= NOTIF_GROUP_MS) continue;
        const n = (Number(child.dataset.notifCount) || 1) + 1;
        child.dataset.notifCount = String(n);
        child.dataset.notifAt = String(now);
        const t = child.querySelector('.notif-title');
        if (t) t.textContent = String(o.title || '') + ' (' + n + '×)';
        if (child._notifBump) child._notifBump();
        return child._notifDismiss || (() => {});
      }
    }
    const el = document.createElement('div');
    el.className = 'notif';
    el.dataset.notifKey = key;
    el.dataset.notifAt = String(now);
    el.dataset.notifCount = '1';
    el.innerHTML = `
      <div class="notif-ico">${o.icon || Icons.app('about')}</div>
      <div class="notif-body">
        <div class="notif-title">${U.esc(o.title || '')}</div>
        ${o.text ? `<div class="notif-text">${U.esc(o.text)}</div>` : ''}
        ${acts.length ? `<div class="notif-actions">${acts.join('')}</div>` : ''}
      </div>
      <button class="notif-close" aria-label="Fechar">${Icons.sym('xmark', '', 2.6)}</button>`;
    let timer = null;
    const ms = o.timeout == null ? 6500 : o.timeout;
    const dismiss = () => {
      if (!el.parentNode || el.classList.contains('out')) return;
      if (timer) clearTimeout(timer);
      el.classList.add('out');
      setTimeout(() => el.remove(), 280);
    };
    el._notifDismiss = dismiss;
    el._notifKill = () => { if (timer) clearTimeout(timer); el.remove(); };
    el._notifBump = () => {
      if (timer) clearTimeout(timer);
      if (ms > 0) timer = setTimeout(dismiss, ms);
    };
    stack.appendChild(el);
    while (stack.children.length > NOTIF_STACK_MAX) {
      const old = stack.firstElementChild;
      if (old._notifKill) old._notifKill(); else old.remove();
    }
    el.querySelector('.notif-close').addEventListener('click', dismiss);
    if (o.actionLabel) {
      const b = el.querySelector('[data-act="main"]');
      if (b) b.addEventListener('click', () => { dismiss(); if (o.onAction) o.onAction(); });
    }
    (o.actions || []).forEach((a, i) => {
      const b = el.querySelector(`[data-act="x${i}"]`);
      if (b) b.addEventListener('click', () => { dismiss(); if (a.onClick) a.onClick(); });
    });
    if (ms > 0) timer = setTimeout(dismiss, ms);
    return dismiss;
  }

  /* ---------------------------------------------------------------- share (v2.1.0)
     Folha "Compartilhar": manda texto ou link para outro app do Mamute OS. */
  function pushToApp(appId, rel, item) {
    const path = FS.join(FS.home(), ...rel);
    const write = () => {
      let arr = [];
      try { const r = FS.read(path); if (r && r.ok) arr = JSON.parse(r.data || '[]') || []; } catch (e) {}
      if (!Array.isArray(arr)) arr = [];
      arr.unshift(item);
      try { FS.write(path, JSON.stringify(arr)); } catch (e) { console.error('share write', e); }
    };
    const ex = window.WM ? WM.list().find((w) => w.appId === appId) : null;
    if (ex) { try { WM.close(ex); } catch (e) {} }
    write();
    try { WM.open(appId); } catch (e) {}
  }
  function share(opts = {}) {
    const text = String(opts.text || '');
    const url = String(opts.url || '');
    const body = [text, url].filter(Boolean).join('\n') || String(opts.title || '');
    const dests = [
      { id: 'navegador', label: 'Navegador', app: 'navegador' },
      { id: 'notas', label: 'Notas', app: 'notes' },
      { id: 'rascunho', label: 'Rascunho', app: 'rascunho' },
      { id: 'tarefas', label: 'Tarefas', app: 'tarefas' },
      { id: 'adesivos', label: 'Adesivos', app: 'adesivos' },
      { id: 'copiar', label: 'Copiar', sym: 'copy' },
    ];
    const html = `<div class="sh-prev" data-el="shprev">${U.esc(body) || 'Nada para compartilhar'}</div>
      <div class="sh-grid">${dests.map((d) => `<button class="sh-dest" data-sh="${d.id}">${d.app ? Icons.app(d.app) : Icons.sym(d.sym, 'sym')}<span>${U.esc(d.label)}</span></button>`).join('')}</div>`;
    const layer = document.getElementById('sheet-layer');
    if (!layer) return Promise.resolve(null);
    const p = sheet({ title: opts.title && !text && !url ? 'Compartilhar' : 'Compartilhar', html, confirmLabel: 'Fechar', cancelLabel: 'Cancelar' });
    layer.querySelectorAll('.sh-dest').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.sh;
      const now = Date.now();
      U.haptic(8);
      if (id === 'copiar') {
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(body); } catch (e) {}
        try {
          const ta = document.createElement('textarea'); ta.value = body; ta.style.position = 'fixed'; ta.style.opacity = '0';
          document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
        } catch (e) {}
        closeSheet(true); toast('Texto copiado', 1400);
        return;
      }
      closeSheet(true);
      if (id === 'navegador') {
        setTimeout(() => {
          if (url) WM.open('navegador', { url });
          else WM.open('navegador', { url: 'https://www.google.com/search?q=' + encodeURIComponent(body) });
        }, 90);
        return;
      }
      if (id === 'rascunho') { pushToApp('rascunho', ['Library', 'Rascunhos', 'notes.json'], { id: U.uid(), text: body, at: now }); toast('Salvo no Rascunho Mamute', 1400); return; }
      if (id === 'tarefas') { pushToApp('tarefas', ['Library', 'Tarefas', 'tasks.json'], { id: U.uid(), text: (body.split('\n')[0] || 'Tarefa').slice(0, 140), done: false, at: now }); toast('Virou tarefa no Tarefas Mamute', 1400); return; }
      if (id === 'adesivos') { pushToApp('adesivos', ['Library', 'Adesivos', 'notes.json'], { id: U.uid(), text: body.slice(0, 300), color: 'amarelo', at: new Date().toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) }); toast('Adesivo criado no Adesivos Mamute', 1400); return; }
      if (id === 'notas') {
        const first = (body.split('\n').find((l) => l.trim()) || 'Compartilhado').trim().slice(0, 48);
        pushToApp('notes', ['Library', 'Notes', 'notes.json'], { id: U.uid(), title: opts.title || first || 'Compartilhado', body, created: now, updated: now });
        toast('Nota criada no Notas Mamute', 1400);
      }
    }));
    return p;
  }

  return {
    toast, sheet, closeSheet, menu, closeMenu, notify, share,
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
  else if (window.AppRegistry && AppRegistry.viewer) WM.open('viewer', { path });
  else UI.toast('Não há nenhum app para abrir este tipo de arquivo');
}
window.openPath = openPath;

/* ==========================================================================
   Desktop
   ========================================================================== */
const Desktop = (() => {
  const ICON_CC = Icons.sym('cc');

  /* v2.0.0 — Dock enxuto (o essencial) e Launchpad com TODOS os apps. */
  const DOCK_APPS = ['finder', 'launchpad', 'store', 'terminal', 'notes', 'calculator', 'settings'];
  const LP_ORDER = ['finder', 'launchpad', 'navegador', 'store', 'security', 'freefall', 'terminal', 'linux', 'notes', 'textedit', 'calculator', 'calendar', 'clock', 'system-monitor', 'disk-utility', 'video-player', 'music', 'photos', 'tempo', 'conversor', 'qr', 'camera', 'gravador', 'cofre', 'clima', 'dicionario', 'tradutor', 'rascunho', 'tarefas', 'contatos', 'desenho', 'dados', 'metronomo', 'bussola', 'nivel', 'viewer', 'settings', 'about', 'update',
    /* v2.1.0 */
    'adesivos', 'compras', 'habitos', 'pomodoro', 'diario', 'financas', 'desconto', 'senhas', 'cores', 'paleta', 'relogio-mundial', 'feriados', 'teclado', 'ruido', 'atalhos', 'barras', 'editor', 'scanner', 'livros', 'downloads', 'lixeira', 'bluetooth',
    /* v2.2.0 */
    'voz', 'piano', 'morse', 'ceu', 'respiro', 'agua', 'flash', 'matematica', 'bases', 'xclock', 'lanterna', 'cifra', 'datas', 'palavras', 'conta'];
  /* Apps do sistema + apps instalados pela Loja Mamute (storeapp:<id>) */
  function lpApps() {
    const rest = Object.keys(AppRegistry).filter((id) => LP_ORDER.indexOf(id) < 0);
    return LP_ORDER.concat(rest).map((id) => AppRegistry[id]).filter(Boolean);
  }
  /* v2.0.0 — colunas do Launchpad: 'auto' ou 4, 5, 6, 7 */
  function lpCols() {
    const v = Store.get('lpCols');
    return [4, 5, 6, 7].indexOf(Number(v)) >= 0 ? Number(v) : 'auto';
  }
  function applyLpCols(el) {
    const c = lpCols();
    if (c === 'auto') el.style.removeProperty('--lp-cols');
    else el.style.setProperty('--lp-cols', c);
    const b = el.querySelector('[data-lpc]');
    if (b) b.innerHTML = Icons.sym('grid') + '<span>' + (c === 'auto' ? 'Grade automática' : 'Grade: ' + c + ' colunas') + '</span>';
    /* v2.0.0 — quantas linhas a grade está ocupando (para encolher os ícones quando são 4 ou mais) */
    const g = el.querySelector('.lp-grid');
    if (g) requestAnimationFrame(() => {
      const items = Array.from(g.querySelectorAll('.lp-app:not(.hidden)'));
      const tops = new Set(items.map((x) => Math.round(x.getBoundingClientRect().top)));
      el.dataset.rows = String(Math.max(1, tops.size));
    });
  }

  const state = { booted: false, locked: false, overlay: null, dockSize: 40, booting: false, menus: [], notifUnread: 0 };
  const qs = (id) => document.getElementById(id);

  /* ---------------------------------------------------------------- theme */
  function mixWhite(hex, t) {
    const n = parseInt(String(hex).slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const m = (c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0');
    return '#' + m(r) + m(g) + m(b);
  }
  function applyTheme() {
    const dark = !!Store.get('dark');
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    // Tema (skin) embutido: 'classic' (claro/escuro) ou 'mamute' (identidade própria: marfim, tinta verde-água e presa âmbar).
    const sk = Store.get('skin');
    document.documentElement.dataset.skin = ['mamute', 'futuro', 'mint', 'zorin', 'cutefish'].indexOf(sk) >= 0 ? sk : 'classic';
    let a = ACCENTS[Store.get('accent')] || ACCENTS.blue;
    if (Store.get('accent') === 'custom') {
      const hex = String(Store.get('accentCustom') || '').trim();
      if (/^#[0-9a-fA-F]{6}$/.test(hex)) a = { name: 'Personalizada', hex: hex, hi: mixWhite(hex, 0.24) };
    }
    // No tema Mamute, o destaque padrão (azul) vira âmbar; uma cor escolhida por você continua valendo.
    if (Store.get('skin') === 'mamute' && (!Store.get('accent') || Store.get('accent') === 'blue')) a = { name: 'Âmbar Mamute', hex: '#c26a24', hi: '#e08a3c' };
    // No tema Futuro, o azul padrão vira ciano elétrico; outra cor escolhida por você continua valendo.
    if (Store.get('skin') === 'futuro' && (!Store.get('accent') || Store.get('accent') === 'blue')) a = { name: 'Ciano Futuro', hex: '#1fa9e6', hi: '#67d8ff' };
    /* v2.2.0 — temas inspirados no Linux: cada um tem a sua cor padrão (o azul vira a cor do tema). */
    if (sk === 'mint' && (!Store.get('accent') || Store.get('accent') === 'blue')) a = { name: 'Verde Menta', hex: '#2f9e6a', hi: '#5cc48f' };
    if (sk === 'zorin' && (!Store.get('accent') || Store.get('accent') === 'blue')) a = { name: 'Azul Zorin', hex: '#3b82f6', hi: '#7fb6ff' };
    if (sk === 'cutefish' && (!Store.get('accent') || Store.get('accent') === 'blue')) a = { name: 'Azul Cutefish', hex: '#2f8bfd', hi: '#6fb0ff' };
    document.documentElement.style.setProperty('--accent', a.hex);
    document.documentElement.style.setProperty('--accent-hi', a.hi);
  }
  /* Aparência 1.4.0: densidade, tamanho de fontes/ícones, acessibilidade,
     economia de energia, Dock automático e zoom por aplicativo. */
  function applyLook() {
    const root = document.documentElement;
    const dens = Store.get('uiDensity') || 'comfortable';
    const fs = U.clamp((Number(Store.get('fontScale')) || 100) / 100, 0.7, 1.8);
    const ic = U.clamp((Number(Store.get('iconScale')) || 100) / 100, 0.7, 1.5);
    root.style.setProperty('--fs', fs.toFixed(3));
    root.style.setProperty('--ic', ic.toFixed(3));
    root.dataset.density = dens;
    root.classList.toggle('hc', !!Store.get('highContrast'));
    root.classList.toggle('rm', !!Store.get('reduceMotion'));
    root.classList.toggle('eco', !!Store.get('eco'));
    root.classList.toggle('dock-auto', !!Store.get('dockAutoHide'));
    root.dataset.dockico = Store.get('dockIco') === 'mamute' ? 'mamute' : 'color';
    applyOrientation();
    const z = Store.get('appZoom') || {};
    if (window.WM && WM.list) {
      WM.list().forEach((w) => {
        const v = Number(z[w.appId]);
        w.el.style.setProperty('--azoom', v > 0 ? String(U.clamp(v, 0.6, 1.6)) : '1');
      });
    }
    const da = qs('dock-area');
    if (da && !Store.get('dockAutoHide')) da.classList.remove('peek');
  }
  /* Orientação (1.4.0): paisagem por padrão; "Permitir retrato" nos Ajustes solta a tela
     para o sensor e a interface ganha regras próprias para retrato. */
  function applyOrientation() {
    const allow = !!Store.get('allowPortrait');
    const mode = allow ? 'sensor' : 'landscape';
    try { if (Native.setOrientation && state._orientSent !== mode) { state._orientSent = mode; Native.setOrientation(mode); } } catch (e) {}
    document.documentElement.dataset.orient = window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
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
    if (window.MamutePin) MamutePin.forgetAll();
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

  /* ---------------------------------------------------------------- dock
     Barra de tarefas: apps fixos + TODO app aberto (mesmo minimizado, em
     segundo plano) até fechar de verdade. Toque alterna focar/minimizar;
     toque longo abre menu com "Fechar de verdade". Sem timers/polling:
     só reage a wm:focus/wm:change e só mexe no DOM se algo mudou. */
  let dockSig = null;
  let dockSuppressUntil = 0;
  let dockCenters = null;
  let dockMagRaf = 0;
  function buildDock() {
    const dock = qs('dock');
    dockSig = null;
    dockCenters = null;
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
        if (!it) return;
        if (dockAppMenu(it)) dockSuppressUntil = Date.now() + 700;
        else showTip(it);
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
  /* Widgets 1.4.0: relógio, Pulso do Mamute (RAM, disco e bateria num só anel),
     Agenda (eventos reais do Calendário), Clima (só busca na internet quando
     você toca em atualizar, com a cidade que você escolher), Armazenamento e Aparelho. */
  function nextEvent() {
    try {
      const r = FS.read(FS.join(FS.home(), 'Library', 'Calendar', 'events.json'));
      if (!r || !r.ok) return null;
      const arr = JSON.parse(r.data || '[]');
      const now = new Date();
      const p2 = (n) => String(n).padStart(2, '0');
      const key = (d) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
      const today = key(now), tomorrow = key(new Date(now.getTime() + 86400000));
      const hm = p2(now.getHours()) + ':' + p2(now.getMinutes());
      const list = (Array.isArray(arr) ? arr : []).filter((e) => e && e.date && e.date >= today)
        .sort((a, b) => (a.date + ' ' + (a.time || '23:59')).localeCompare(b.date + ' ' + (b.time || '23:59')));
      const hit = list.find((e) => e.date > today || (e.time || '23:59') >= hm);
      if (!hit) return null;
      const when = hit.date === today ? 'Hoje' : (hit.date === tomorrow ? 'Amanhã' : hit.date.slice(8, 10) + '/' + hit.date.slice(5, 7));
      return { title: hit.title || 'Evento', time: hit.time || '', when };
    } catch (e) { return null; }
  }
  function weatherLabel(code) {
    code = Number(code) || 0;
    if (code === 0) return ['Céu limpo', 'sun'];
    if (code <= 2) return ['Poucas nuvens', 'sun'];
    if (code === 3) return ['Nublado', 'cloud'];
    if (code === 45 || code === 48) return ['Névoa', 'cloud'];
    if (code >= 51 && code <= 57) return ['Garoa', 'cloud'];
    if (code >= 61 && code <= 67) return ['Chuva', 'cloud'];
    if (code >= 71 && code <= 77) return ['Neve', 'cloud'];
    if (code >= 80 && code <= 82) return ['Pancadas', 'cloud'];
    if (code >= 85 && code <= 86) return ['Neve', 'cloud'];
    if (code >= 95) return ['Trovoada', 'cloud'];
    return ['Tempo', 'cloud'];
  }
  async function chooseCity() {
    const cur = Store.get('weatherCity') || {};
    const v = await UI.sheet({ title: 'Cidade do clima', message: 'Digite a cidade. O Mamute só acessa a internet para buscar o clima quando você toca em atualizar — nada é consultado sozinho.', input: true, value: cur.name || '', placeholder: 'Ex.: São Paulo', confirmLabel: 'Buscar agora' });
    if (v == null) return null;
    const q = String(v).trim();
    if (!q) { UI.toast('Digite o nome de uma cidade', 1800); return null; }
    try {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&format=json&name=' + encodeURIComponent(q));
      const j = await r.json();
      const hit = (j.results || [])[0];
      if (!hit) { UI.toast('Não encontrei “' + q + '”. Tente outro nome.', 2400); return null; }
      Store.set('weatherCity', { name: hit.name + (hit.admin1 ? ', ' + hit.admin1 : ''), lat: hit.latitude, lon: hit.longitude });
      return await refreshWeather(true);
    } catch (e) { UI.toast('Sem conexão com a internet agora', 2200); return null; }
  }
  async function refreshWeather(quiet) {
    const c = Store.get('weatherCity');
    if (!c || !c.name) return chooseCity();
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1');
      const j = await r.json();
      const cur = j.current || {}, dl = j.daily || {};
      Store.set('weather', { city: c.name, temp: Math.round(Number(cur.temperature_2m)), code: Number(cur.weather_code) || 0, min: Math.round(Number((dl.temperature_2m_min || [])[0])), max: Math.round(Number((dl.temperature_2m_max || [])[0])), at: Date.now() });
      if (!quiet) UI.toast('Clima atualizado', 1400);
      return Store.get('weather');
    } catch (e) { UI.toast('Não deu para atualizar o clima agora', 2200); return null; }
  }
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
    const hasBatt = Number.isFinite(batt) && batt >= 0;
    const ramT = Number(info.ramTotal) || 0, ramA = Number(info.ramAvail) || 0;
    const ramPct = ramT > 0 ? Math.max(0, Math.min(100, Math.round((1 - ramA / ramT) * 100))) : null;
    const diskPct = total > 0 ? usedPct : null;
    const battPct = hasBatt ? Math.max(0, Math.min(100, Math.round(batt))) : null;
    const levels = [ramPct, diskPct, battPct].filter((x) => x != null);
    const top = levels.length ? Math.max.apply(null, levels) : 0;
    const mood = !levels.length ? 'Sem leitura' : (top < 70 ? 'Tranquilo' : (top < 90 ? 'Atenção' : 'No limite'));
    const ring = (r, pct, color, label) => {
      const c = 2 * Math.PI * r;
      const v = pct == null ? 0 : pct;
      return `<circle cx="24" cy="24" r="${r}" fill="none" stroke="rgba(120,140,160,.22)" stroke-width="3.4"/><circle cx="24" cy="24" r="${r}" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="${(c * v / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 24 24)" opacity="${pct == null ? 0.25 : 1}"><title>${label}</title></circle>`;
    };
    const ev = nextEvent();
    const w = Store.get('weather') || null;
    const wCity = Store.get('weatherCity') || null;
    const wl = w ? weatherLabel(w.code) : ['', 'cloud'];
    const wWhen = w && w.at ? new Date(w.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    const model = info.model || 'Android';
    const hello = name ? 'Olá, ' + name.split(' ')[0] : 'Bem-vindo';
    const pulseLine = [ramPct != null ? 'RAM ' + ramPct + '%' : null, battPct != null ? 'Bateria ' + battPct + '%' : null].filter(Boolean).join(' · ');
    /* v2.1.0 — dados dos widgets novos (ocultos por padrão) */
    const wj = (rel) => { try { const r = FS.read(FS.join(FS.home(), 'Library', ...rel)); if (r && r.ok) { const v = JSON.parse(r.data || '[]'); return Array.isArray(v) ? v : []; } } catch (e) {} return []; };
    const moKey = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    const finMo = wj(['Financas', 'moves.json']).filter((m) => String(m.date || '').slice(0, 7) === moKey);
    const finBal = finMo.reduce((s, m) => s + (m.type === 'in' ? 1 : -1) * (Number(m.amount) || 0), 0);
    const finFmt = (n) => (n < 0 ? '-' : '') + 'R$ ' + Math.abs(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const hbList = wj(['Habitos', 'habits.json']);
    const todayKey = moKey + '-' + String(d.getDate()).padStart(2, '0');
    const hbDone = hbList.filter((h) => h && h.days && h.days[todayKey]).length;
    const adList = wj(['Adesivos', 'notes.json']);
    const adLast = adList.find((n) => n && String(n.text || '').trim());
    host.innerHTML = `
      <button class="wg wg-clock" data-wg="clock" data-open="clock" aria-label="Abrir Relógio">
        <span class="wg-time">${U.fmtClock(d)}</span>
        <span class="wg-date">${U.esc(U.fmtLockDate(d))}</span>
        <span class="wg-hi">${U.esc(hello)}</span>
      </button>
      <button class="wg wg-pulse" data-wg="pulse" data-open="system-monitor" aria-label="Pulso do Mamute: ${mood}. Abrir o Monitor do Sistema">
        <span class="pl-ring"><svg viewBox="0 0 48 48" aria-hidden="true">${ring(20, ramPct, 'var(--accent)', 'Memória RAM')}${ring(15, diskPct, '#ff9f0a', 'Armazenamento')}${ring(10, battPct, '#30d158', 'Bateria')}</svg></span>
        <span class="pl-txt"><span class="wg-k">${Icons.sym('cpu')} Pulso</span><b>${mood}</b><small>${pulseLine || 'Toque para ver o Monitor'}</small></span>
      </button>
      <div class="wg wg-weather" data-wg="weather" role="group" aria-label="Clima">
        ${w && wCity ? `
          <button class="wg-w-main" data-wx="city" aria-label="Trocar a cidade do clima">
            <span class="wg-k">${Icons.sym(wl[1])} Clima</span>
            <b>${Math.round(Number(w.temp))}° ${U.esc(wl[0])}</b>
            <small>${U.esc(w.city)}${wWhen ? ' · ' + wWhen : ''}</small>
          </button>
          <button class="wg-w-refresh" data-wx="refresh" aria-label="Atualizar o clima agora">${Icons.sym('refresh')}</button>
        ` : `
          <button class="wg-w-main" data-wx="city" aria-label="Escolher a cidade do clima">
            <span class="wg-k">${Icons.sym('sun')} Clima</span>
            <b>Escolher cidade</b>
            <small>Internet só quando você atualizar</small>
          </button>
        `}
      </div>
      <button class="wg wg-agenda" data-wg="agenda" data-open="calendar" aria-label="Abrir o Calendário">
        <span class="wg-k">${Icons.sym('calendar')} Agenda</span>
        ${ev ? `<b>${U.esc(ev.title)}</b><small>${U.esc(ev.when)}${ev.time ? ' · ' + U.esc(ev.time) : ''}</small>` : `<b>Nada marcado</b><small>Toque para abrir o Calendário</small>`}
      </button>
      <button class="wg wg-disk" data-wg="disk" data-open="disk-utility" aria-label="Abrir Utilitário de Disco">
        <span class="wg-k">${Icons.sym('harddrive')} Armazenamento</span>
        <b>${free > 0 ? gb(free) + ' livres' : 'Dados do aparelho'}</b>
        <span class="wg-bar"><i style="width:${usedPct}%"></i></span>
        <small>${total > 0 ? 'de ' + gb(total) : 'Consulte o Utilitário de Disco'}${info.mamuteSize ? ' · Mamute OS: ' + mb(info.mamuteSize) : ''}</small>
      </button>
      <button class="wg wg-dev" data-wg="dev" data-open="settings:device" aria-label="Ver dados do aparelho">
        <span class="wg-k">${Icons.sym('cpu')} Aparelho</span>
        <b>${U.esc(String(model))}</b>
        <small>${info.android ? 'Android ' + U.esc(String(info.android)) : 'Android'}${info.cores ? ' · ' + info.cores + ' núcleos' : ''}${hasBatt ? ' · ' + Math.round(batt) + '%' : ''}</small>
      </button>
      <button class="wg wg-fin" data-wg="financas" data-open="financas" aria-label="Abrir o Finanças Mamute">
        <span class="wg-k">${Icons.sym('wallet')} Finanças</span>
        <b>${finFmt(finBal)}</b>
        <small>${finMo.length ? 'Saldo deste mês · ' + finMo.length + (finMo.length === 1 ? ' movimento' : ' movimentos') : 'Toque para lançar gastos e entradas'}</small>
      </button>
      <button class="wg wg-hab" data-wg="habitos" data-open="habitos" aria-label="Abrir o Hábitos Mamute">
        <span class="wg-k">${Icons.sym('flame')} Hábitos</span>
        <b>${hbList.length ? hbDone + ' de ' + hbList.length + ' hoje' : 'Nenhum hábito'}</b>
        <small>${hbList.length ? (hbDone === hbList.length ? 'Todos cumpridos. Muito bem!' : 'Marque os que você cumpriu') : 'Toque para criar um hábito'}</small>
      </button>
      <button class="wg wg-ad" data-wg="adesivos" data-open="adesivos" aria-label="Abrir os Adesivos Mamute">
        <span class="wg-k">${Icons.sym('note')} Adesivo</span>
        <b>${adLast ? U.esc(String(adLast.text).split('\n')[0].slice(0, 40)) : 'Sem adesivos'}</b>
        <small>${adList.length ? adList.length + (adList.length === 1 ? ' adesivo' : ' adesivos') + ' · toque para abrir' : 'Toque para criar um adesivo'}</small>
      </button>`;
    const hiddenWg = Store.get('wgHidden');
    const hideList = Array.isArray(hiddenWg) ? hiddenWg : WG_HIDDEN_DEFAULT;
    host.querySelectorAll('.wg[data-wg]').forEach((el) => {
      el.classList.toggle('wg-off', hideList.indexOf(el.dataset.wg) >= 0);
      el.setAttribute('aria-hidden', hideList.indexOf(el.dataset.wg) >= 0 ? 'true' : 'false');
    });
    host.querySelectorAll('.wg[data-open]').forEach((b) => b.addEventListener('click', () => {
      U.haptic(6);
      const t = b.dataset.open;
      if (t.indexOf('settings:') === 0) WM.open('settings', { pane: t.split(':')[1] });
      else WM.open(t);
    }));
    host.querySelectorAll('[data-wx]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); U.haptic(6);
      if (b.dataset.wx === 'refresh') refreshWeather(false);
      else chooseCity();
    }));
    applyWgSizes(host);
    bindWgResize(host);
  }
  /* v1.5.0 — widgets redimensionáveis: arraste o canto para mudar o tamanho; fica salvo.
     Toque duplo no canto devolve o widget ao tamanho original. */
  function applyWgSizes(host) {
    const sizes = Store.get('wgSize') || {};
    host.querySelectorAll('.wg[data-wg]').forEach((el) => {
      const s = sizes[el.dataset.wg];
      if (s && Number(s.w)) el.style.width = Math.round(Number(s.w)) + 'px';
      if (s && Number(s.h)) el.style.height = Math.round(Number(s.h)) + 'px';
      el.classList.toggle('wg-custom', !!(s && (Number(s.w) || Number(s.h))));
      if (!el.querySelector('.wg-resize')) {
        const h = document.createElement('span');
        h.className = 'wg-resize'; h.setAttribute('aria-hidden', 'true');
        el.appendChild(h);
      }
    });
  }
  function bindWgResize(host) {
    if (host._wgResizeBound) return;
    host._wgResizeBound = true;
    let drag = null;
    const saveSize = (id, w, h) => {
      const all = Object.assign({}, Store.get('wgSize') || {});
      if (w && h) all[id] = { w: Math.round(w), h: Math.round(h) };
      else delete all[id];
      Store.set('wgSize', all);
    };
    host.addEventListener('pointerdown', (e) => {
      const h = e.target && e.target.closest ? e.target.closest('.wg-resize') : null;
      if (!h) return;
      const el = h.closest('.wg');
      if (!el || !el.dataset.wg) return;
      e.preventDefault(); e.stopPropagation();
      const r = el.getBoundingClientRect();
      drag = { el, id: el.dataset.wg, pid: e.pointerId, x0: e.clientX, y0: e.clientY, w0: r.width, h0: r.height, w: 0, h: 0 };
      el.classList.add('wg-resizing');
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
      U.haptic(5);
    }, true);
    host.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      if (!drag.el.isConnected) { drag = null; return; }
      e.preventDefault();
      const maxW = Math.round(Math.min(window.innerWidth * 0.86, 560));
      const maxH = Math.round(Math.min(window.innerHeight * 0.62, 360));
      const w = Math.max(136, Math.min(maxW, Math.round(drag.w0 + (e.clientX - drag.x0))));
      const h = Math.max(40, Math.min(maxH, Math.round(drag.h0 + (e.clientY - drag.y0))));
      drag.el.style.width = w + 'px'; drag.el.style.height = h + 'px';
      drag.el.classList.add('wg-custom');
      drag.w = w; drag.h = h;
    }, true);
    const end = (e) => {
      if (!drag || (e && e.pointerId !== drag.pid)) return;
      const d = drag; drag = null;
      d.el.classList.remove('wg-resizing');
      if (d.w && d.h && d.el.isConnected) { saveSize(d.id, d.w, d.h); U.haptic(8); }
    };
    host.addEventListener('pointerup', end, true);
    host.addEventListener('pointercancel', end, true);
    host.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.wg-resize')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    host.addEventListener('dblclick', (e) => {
      const h = e.target && e.target.closest ? e.target.closest('.wg-resize') : null;
      if (!h) return;
      const el = h.closest('.wg'); if (!el || !el.dataset.wg) return;
      e.preventDefault(); e.stopPropagation();
      el.style.width = ''; el.style.height = ''; el.classList.remove('wg-custom');
      saveSize(el.dataset.wg, 0, 0);
      UI.toast('Widget no tamanho original', 1400);
    }, true);
  }

  /* Ícone do app: 'brand:<id>' (Loja) vira Icons.brand; senão o ícone
     declarado no def (ex.: senha-forte -> 'senhas') ou o próprio id. */
  function appIcon(def, id) {
    const ic = def && def.icon;
    return ic && ic.indexOf('brand:') === 0 ? Icons.brand(ic.slice(6)) : Icons.app(ic || id);
  }

  function dockItem(id) {
    const def = id === 'trash' ? { name: 'Lixeira' } : id === 'launchpad' ? { name: 'Launchpad Mamute' } : (AppRegistry[id] || { name: id });
    const b = document.createElement('button');
    b.className = 'dock-item';
    b.dataset.app = id;
    b.setAttribute('aria-label', def.name);
    const ico = appIcon(def, id);
    b.innerHTML = `${ico}<span class="dock-tip">${U.esc(def.name)}</span><span class="dock-count hidden"></span><i class="dot"></i>`;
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
    const k = Math.round(uiScale() * U.clamp((Number(Store.get('uiScale')) || 100) / 100, 0.5, 1.5) * densityFactor() * 1000) / 1000;
    const root = document.documentElement;
    if (root.style.getPropertyValue('--ui') !== String(k)) root.style.setProperty('--ui', String(k));
    root.dataset.ui = k < 0.9 ? 'xs' : (k < 0.98 ? 'sm' : (k > 1.08 ? 'lg' : 'md'));
  }
  function densityFactor() {
    const d = Store.get('uiDensity') || 'comfortable';
    return d === 'compact' ? 0.9 : (d === 'expanded' ? 1.12 : 1);
  }
  function dockWant() {
    const want = Number(Store.get('dockSize')) || 50;
    const land = window.innerWidth > window.innerHeight && window.innerHeight <= 520;
    const k = Math.round(uiScale() * U.clamp((Number(Store.get('uiScale')) || 100) / 100, 0.5, 1.5) * densityFactor() * 1000) / 1000;
    return (land ? Math.min(want, 38) : want) * k;
  }

  function layoutDock() {
    applyScale();
    const dock = qs('dock');
    if (!dock || !dock.children.length) return;
    const want = dockWant();
    const size = Math.round(Math.max(26, Math.min(want, dockMaxSize())));
    const extra = Math.max(0, Math.min(18, Number(Store.get('dockGap')) || 0));
    const gap = Math.max(2, Math.min(Math.round(want * 0.16) + extra, Math.round(size * 0.45)));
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

  /* Menu do toque longo num app aberto. Retorna false se não há janela
     (aí o toque longo só mostra a dica, como antes). */
  function dockAppMenu(it) {
    const id = it.dataset.app === 'trash' ? 'lixeira' : it.dataset.app;
    const ws = WM.byApp(id).filter((w) => !w.closing);
    if (!ws.length) return false;
    const name = (AppRegistry[id] && AppRegistry[id].name) || id;
    const allMin = ws.every((w) => w.minimized);
    const r = it.getBoundingClientRect();
    UI.menu(Math.round(r.left), Math.round(r.top - 8), [
      { label: (allMin ? 'Restaurar ' : 'Trazer para frente: ') + name, icon: 'expand', action: () => {
          const min = ws.filter((w) => w.minimized);
          if (min.length) WM.restore(min[min.length - 1]);
          else WM.focus(ws.slice().sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0]);
        } },
      { label: 'Minimizar (segundo plano)', icon: 'minus', disabled: allMin, action: () => ws.filter((w) => !w.minimized).forEach((w) => WM.minimize(w)) },
      { sep: true },
      { label: ws.length > 1 ? 'Fechar de verdade (' + ws.length + ' janelas)' : 'Fechar de verdade', icon: 'xmark', danger: true,
        action: () => ws.slice().forEach((w) => WM.close(w)) },
    ]);
    return true;
  }

  function onDockClick(e) {
    if (Date.now() < dockSuppressUntil) return;
    const it = e.target.closest('.dock-item');
    if (!it) return;
    const id = it.dataset.app;
    U.haptic(8);
    const da = qs('dock-area');
    if (da && Store.get('dockAutoHide')) { clearTimeout(dockPeekTimer); da.classList.remove('peek'); }
    if (id === 'launchpad') { bounce(it); openLaunchpad(); return; }
    bounce(it);
    const appId = id === 'trash' ? 'lixeira' : id;
    const ws = WM.byApp(appId).filter((w) => !w.closing);
    if (!ws.length) { WM.open(appId); return; }
    const min = ws.filter((w) => w.minimized);
    if (min.length === ws.length) { WM.restore(min[min.length - 1]); return; }
    const top = ws.filter((w) => !w.minimized).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
    /* Barra de tarefas: tocar no app já em foco manda para segundo plano
       (minimiza, sem fechar); tocar de novo restaura. */
    if (top && WM.focused() === top) WM.minimize(top);
    else if (top) WM.focus(top);
    else if (min.length) WM.restore(min[min.length - 1]);
  }

  function syncDock() {
    const dock = qs('dock');
    if (!dock || !dock.children.length) return;
    const byApp = new Map();
    WM.list().forEach((w) => {
      if (w.closing) return;
      if (!byApp.has(w.appId)) byApp.set(w.appId, []);
      byApp.get(w.appId).push(w);
    });
    const foc = WM.focused();
    let sig = '';
    byApp.forEach((ws, id) => {
      sig += id + ':' + ws.length + ':' + (ws.every((w) => w.minimized) ? 1 : 0) + ':' + (foc && foc.appId === id ? 1 : 0) + '|';
    });
    if (sig === dockSig) return; // wm:focus+wm:change disparam juntos: 2ª vez é grátis
    dockSig = sig;
    dockCenters = null;
    /* Apps abertos fora dos fixos entram na barra (antes do separador) e
       só saem quando a última janela fecha de verdade. */
    const anchor = dock.querySelector('.dock-sep');
    const wanted = [];
    byApp.forEach((ws, id) => { if (DOCK_APPS.indexOf(id) < 0 && id !== 'lixeira') wanted.push(id); });
    let countChanged = false;
    dock.querySelectorAll('.dock-item.dock-task').forEach((it) => {
      if (wanted.indexOf(it.dataset.app) < 0) { it.remove(); countChanged = true; }
    });
    const present = new Set(Array.from(dock.querySelectorAll('.dock-item')).map((it) => it.dataset.app));
    wanted.forEach((id) => {
      if (!present.has(id)) {
        const it = dockItem(id);
        it.classList.add('dock-task');
        dock.insertBefore(it, anchor);
        countChanged = true;
      }
    });
    dock.querySelectorAll('.dock-item').forEach((it) => {
      const id = it.dataset.app === 'trash' ? 'lixeira' : it.dataset.app;
      const ws = byApp.get(id) || [];
      const running = id !== 'launchpad' && ws.length > 0;
      const allMin = running && ws.every((w) => w.minimized);
      it.classList.toggle('running', running);
      it.classList.toggle('minimized', allMin);
      it.classList.toggle('active', running && !!foc && foc.appId === id);
      const badge = it.querySelector('.dock-count');
      if (badge) {
        const n = ws.length > 1 ? String(ws.length) : '';
        if (badge.textContent !== n) badge.textContent = n;
        badge.classList.toggle('hidden', !n);
      }
      const base = (id === 'lixeira' ? 'Lixeira' : (AppRegistry[id] && AppRegistry[id].name) || it.dataset.app);
      const label = running ? base + (allMin ? ' (aberto, em segundo plano)' : ' (aberto)') : base;
      if (it.getAttribute('aria-label') !== label) it.setAttribute('aria-label', label);
      const tip = it.querySelector('.dock-tip');
      if (tip && tip.textContent !== label) tip.textContent = label;
    });
    if (countChanged) layoutDock();
  }

  /* Ampliação do Dock: centros em cache (offsetLeft não muda com transform)
     e no máximo 1 atualização por frame — antes era getBoundingClientRect
     de cada ícone a cada pointermove (layout thrash em celular fraco). */
  function onDockMove(e) {
    if (!Store.get('dockMag')) return;
    const cx = e.clientX;
    if (dockMagRaf) return;
    dockMagRaf = requestAnimationFrame(() => {
      dockMagRaf = 0;
      const dock = qs('dock');
      if (!dock) return;
      const size = state.dockSize || 40;
      if (!dockCenters) {
        const dl = dock.getBoundingClientRect().left;
        dockCenters = Array.from(dock.querySelectorAll('.dock-item')).map((it) => ({
          it, c: dl + (it.offsetLeft - dock.offsetLeft) + it.offsetWidth / 2,
        }));
      }
      dockCenters.forEach(({ it, c }) => {
        const d = Math.abs(cx - c) / (size * 1.85);
        const s = 1 + 0.4 * Math.exp(-d * d);
        it.style.transform = `translateY(${(-(s - 1) * size * 0.42).toFixed(2)}px) scale(${s.toFixed(3)})`;
      });
    });
  }
  function resetDockMag() {
    if (dockMagRaf) { cancelAnimationFrame(dockMagRaf); dockMagRaf = 0; }
    dockCenters = null;
    document.querySelectorAll('.dock-item').forEach((it) => { it.style.transform = ''; });
  }
  let dockPeekTimer = null;
  function peekDock(ms) {
    const da = qs('dock-area');
    if (!da) return;
    da.classList.add('peek');
    clearTimeout(dockPeekTimer);
    dockPeekTimer = setTimeout(() => da.classList.remove('peek'), ms || 4200);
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
    if (spRun && spRun.cancel) spRun.cancel(); /* closeOverlays só roda pós-init: spRun já declarado */
    const lp = qs('launchpad'), sp = qs('spotlight'), cc = qs('control-center'), mc = qs('mission');
    if (lp) { lp.classList.add('hidden'); lp.innerHTML = ''; }
    if (sp) { sp.classList.add('hidden'); sp.innerHTML = ''; }
    if (cc) { cc.classList.add('hidden'); }
    if (mc) { mc.classList.add('hidden'); mc.innerHTML = ''; }
    const nc = qs('notif-center');
    if (nc) { nc.classList.add('hidden'); nc.innerHTML = ''; }
    const nBtn = qs('mb-notif'); if (nBtn) nBtn.classList.remove('open');
    const ccBtn = qs('mb-cc'); if (ccBtn) ccBtn.classList.remove('open');
    const wBtn = qs('mb-windows'); if (wBtn) wBtn.classList.remove('open');
    state.overlay = null;
  }

  /* ---- Visão de Janelas (Mission Control) ---- */
  function winStateText(w) {
    if (w.minimized) return 'Minimizada';
    if (w.snap === 'left') return 'Metade esquerda';
    if (w.snap === 'right') return 'Metade direita';
    if (w.maximized) return 'Tela inteira';
    if (w.snap === 'tile') return 'Lado a lado';
    return 'Aberta';
  }
  function renderMission() {
    const el = qs('mission');
    if (!el) return;
    const all = WM.list().filter((w) => !w.closing);
    const vis = all.filter((w) => !w.minimized).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex));
    const min = all.filter((w) => w.minimized);
    const cards = vis.concat(min).map((w, i) => {
      const name = (w.def && w.def.name) || w.appId;
      const title = (w.titleEl && w.titleEl.textContent || '').trim() || name;
      const ico = appIcon(w.def, w.appId);
      return `<div class="mc-card${w.minimized ? ' min' : ''}${w === WM.focused() ? ' act' : ''}" data-win="${w.id}" style="animation-delay:${Math.min(i * 24, 200)}ms">
        <button class="mc-main" data-mc-act="focus" data-win="${w.id}">
          <span class="mc-ico">${ico}</span>
          <span class="mc-txt"><span class="mc-app">${U.esc(name)}</span><span class="mc-title">${U.esc(title)}</span></span>
          <span class="mc-state">${winStateText(w)}</span>
        </button>
        <div class="mc-btns">
          <button data-mc-act="focus" data-win="${w.id}">${Icons.sym('expand', '', 2.2)}Focar</button>
          <button data-mc-act="min" data-win="${w.id}">${Icons.sym('minus', '', 2.4)}Minimizar</button>
          <button data-mc-act="close" data-win="${w.id}" class="danger">${Icons.sym('xmark', '', 2.4)}Fechar</button>
        </div>
      </div>`;
    }).join('');
    const body = all.length ? `<div class="mc-grid">${cards}</div>` : `<div class="mc-empty"><div class="mc-empty-ico">${Icons.sym('windows', '', 1.6)}</div><div class="mc-empty-t">Nenhuma janela aberta</div><div class="mc-empty-s">Abra apps pelo Launchpad ou pelo Dock — eles aparecem aqui para você organizar.</div><button class="mc-btn primary" data-mc-act="launchpad">${Icons.sym('grid')}Abrir Launchpad</button></div>`;
    el.innerHTML = `
      <div class="mc-head">
        <div class="mc-h-title"><span class="mc-h-ico">${Icons.sym('windows', '', 1.8)}</span><div><div class="mc-h-name">Visão de Janelas</div><div class="mc-h-sub">${all.length ? all.length + (all.length === 1 ? ' janela aberta' : ' janelas abertas') + ' · toque para focar, arraste para mover' : 'Sua área de trabalho está limpa'}</div></div></div>
        <div class="mc-actions">
          <button class="mc-btn" data-mc-act="arrange" data-mode="side" ${all.length < 1 ? 'disabled' : ''}>${Icons.sym('windows', '', 2)}Lado a lado</button>
          <button class="mc-btn" data-mc-act="arrange" data-mode="grid" ${all.length < 1 ? 'disabled' : ''}>${Icons.sym('grid', '', 2)}Grade</button>
          <button class="mc-btn" data-mc-act="arrange" data-mode="cascade" ${all.length < 1 ? 'disabled' : ''}>${Icons.sym('copy', '', 2)}Cascata</button>
          <button class="mc-btn" data-mc-act="arrange" data-mode="stack" ${all.length < 1 ? 'disabled' : ''}>${Icons.sym('expand', '', 2.2)}Empilhar</button>
          <button class="mc-btn" data-mc-act="minall" ${all.length < 1 ? 'disabled' : ''}>${Icons.sym('minus', '', 2.4)}Minimizar todas</button>
          <button class="mc-btn primary" data-mc-act="close-all-mission">${Icons.sym('check', '', 2.4)}Concluir</button>
        </div>
      </div>
      ${body}`;
  }
  function openMission() {
    const el = qs('mission');
    if (!el) return;
    if (state.overlay === 'mission') { closeMission(); return; }
    closeOverlays();
    state.overlay = 'mission';
    renderMission();
    el.classList.remove('hidden');
    const b = qs('mb-windows'); if (b) b.classList.add('open');
    if (window.WM) WM.syncBack();
  }
  function closeMission() {
    const el = qs('mission');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden'); el.innerHTML = '';
    state.overlay = null;
    const b = qs('mb-windows'); if (b) b.classList.remove('open');
    if (window.WM) WM.syncBack();
  }
  function syncNotifDot() {
    const b = qs('mb-cc');
    if (b) b.classList.toggle('has-notif', (state.notifUnread || 0) > 0);
  }
  function syncWindowsBadge() {
    const b = qs('mb-windows');
    if (!b) return;
    const n = WM.list().filter((w) => !w.closing).length;
    b.classList.toggle('has-wins', n > 0);
    b.setAttribute('aria-label', n ? `Janelas abertas: ${n}` : 'Nenhuma janela aberta');
    const c = b.querySelector('.mb-win-count');
    if (c) c.textContent = String(n);
    if (state.overlay === 'mission') renderMission();
  }

  /* ---- v2.1.0: links (Navegador Mamute), Modo Foco, Modo Criança e protetor de tela ---- */
  function linkMode() { return Store.get('linkMode') === 'externo' ? 'externo' : 'integrado'; }
  function normalizeUrl(raw) {
    let u = String(raw == null ? '' : raw).trim();
    if (!u) return '';
    if (/^(https?|mamute):\/\//i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(u)) return 'https://' + u;
    return 'https://www.google.com/search?q=' + encodeURIComponent(u);
  }
  /* Abre um link do jeito que o usuário escolheu: dentro do Mamute OS (padrão) ou no navegador externo. */
  function openLink(raw, opts = {}) {
    const u = normalizeUrl(raw);
    if (!u) return '';
    if (u.indexOf('mamute://') === 0) { WM.open('navegador', { url: u }); return u; }
    const external = opts.external || (!opts.window && linkMode() === 'externo');
    if (external) { try { Native.openUrl(u); } catch (e) {} return u; }
    let and = false; try { and = !!(Native.isAndroid && Native.isAndroid()); } catch (e) {}
    if (and && !opts.window && Native.openInAppBrowser) { try { Native.openInAppBrowser(u); return u; } catch (e) {} }
    WM.open('navegador', { url: u });
    return u;
  }
  function applyFocus() {
    const on = !!Store.get('focusMode');
    document.documentElement.classList.toggle('focus-on', on);
    let pill = qs('focus-pill');
    if (on && !pill) {
      pill = document.createElement('button');
      pill.id = 'focus-pill';
      pill.innerHTML = Icons.sym('moon') + '<span>Modo Foco</span><small>· toque para sair</small>';
      pill.addEventListener('click', () => { Store.set('focusMode', false); UI.toast('Modo Foco desligado', 1300); });
      document.body.appendChild(pill);
    } else if (!on && pill) pill.remove();
  }
  const KID_APPS = ['desenho', 'adesivos', 'photos', 'camera', 'music', 'calculator', 'clock', 'piano', 'matematica'];
  function renderKid() {
    const el = qs('kidmode');
    if (!el) return;
    const apps = KID_APPS.map((id) => AppRegistry[id]).filter(Boolean);
    el.innerHTML = `<div class="kid-head"><b>${Icons.mammoth()}<span>Modo Criança</span></b><small>Apps escolhidos a dedo para brincar sem sustos</small></div>
      <div class="kid-grid">${apps.map((a) => `<button class="kid-app" data-kid="${a.id}">${Icons.app(a.id)}<span>${U.esc(a.name)}</span></button>`).join('')}</div>
      <button class="kid-exit" data-kid-exit>${Icons.sym('lock')}Sair do Modo Criança</button>`;
  }
  function kidShow() {
    const el = qs('kidmode');
    if (!el) return;
    state.kidHidden = false;
    renderKid();
    el.classList.remove('hidden');
  }
  function applyKid() {
    const on = !!Store.get('kidMode');
    let el = qs('kidmode');
    if (!on) { if (el) el.remove(); state.kidHidden = false; return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'kidmode';
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-kid]');
        if (b) {
          U.haptic(8);
          state.kidHidden = true;
          el.classList.add('hidden');
          WM.open(b.dataset.kid);
          return;
        }
        if (e.target.closest('[data-kid-exit]')) { U.haptic(8); kidStop(); }
      });
      document.body.appendChild(el);
    }
    kidShow();
  }
  function kidStop() {
    const pin = String(Store.get('kidPin') || '');
    if (pin) {
      UI.sheet({ title: 'Sair do Modo Criança', message: 'Digite o PIN de saída para voltar ao Mamute OS.', input: true, type: 'password', placeholder: 'PIN de saída', confirmLabel: 'Sair' }).then((v) => {
        if (v == null) return;
        if (String(v) === pin) { Store.set('kidMode', false); UI.toast('Modo Criança desligado', 1400); }
        else UI.toast('PIN incorreto', 1600);
      });
    } else {
      UI.sheet({ title: 'Sair do Modo Criança?', message: 'Dica: defina um PIN de saída em Ajustes Mamute › Modos.', confirmLabel: 'Sair', cancelLabel: 'Continuar brincando' }).then((ok) => { if (ok) Store.set('kidMode', false); });
    }
  }
  let lastAct = Date.now();
  function ssShow() {
    if (state.locked || state.overlay || state.booting) return;
    let el = qs('screensaver');
    if (!el) {
      el = document.createElement('div');
      el.id = 'screensaver';
      el.innerHTML = `<div class="ss-logo">${Icons.mammoth()}</div><div class="ss-time"></div><div class="ss-date"></div><div class="ss-hint">Toque para voltar</div>`;
      document.body.appendChild(el);
      const upd = () => { const d = new Date(); const t = el.querySelector('.ss-time'); if (t) t.textContent = U.fmtClock(d); const dd = el.querySelector('.ss-date'); if (dd) dd.textContent = U.fmtLockDate(d); };
      upd();
      el._tick = setInterval(upd, 1000);
      const wake = (e) => { e.preventDefault(); e.stopPropagation(); ssHide(); };
      el.addEventListener('pointerdown', wake, true);
      el.addEventListener('keydown', wake, true);
    }
    lastAct = Date.now();
    el.classList.remove('hidden');
  }
  function ssHide() {
    const el = qs('screensaver');
    if (!el) return;
    if (el._tick) { clearInterval(el._tick); el._tick = null; }
    el.remove();
    lastAct = Date.now();
  }
  function ssTick() {
    const m = Number(Store.get('screensaver')) || 0;
    if (!m || state.locked || state.booting || qs('screensaver')) return;
    if (Date.now() - lastAct >= m * 60000) ssShow();
  }
  function cycleWindows(dir) {
    const vis = WM.visible();
    if (vis.length < 2) return;
    vis.sort((a, b) => (+a.el.style.zIndex) - (+b.el.style.zIndex));
    const cur = WM.focused();
    let i = vis.indexOf(cur);
    i = (i + (dir || 1) + vis.length) % vis.length;
    WM.focus(vis[i]);
  }

  /* ---- Launchpad ---- */
  function openLaunchpad() {
    const el = qs('launchpad');
    if (state.overlay === 'launchpad') { closeLaunchpad(); return; }
    closeOverlays();
    state.overlay = 'launchpad';
    const apps = lpApps();
    el.innerHTML = `
      <div class="lp-top"><div class="lp-search">${Icons.sym('search')}<input type="search" placeholder="Pesquisar entre ${apps.length} apps" autocomplete="off" spellcheck="false" aria-label="Pesquisar apps"></div><button class="lp-cols" data-lpc title="Mudar o número de colunas do Launchpad"></button></div>
      <div class="lp-grid">${apps.map((a, i) => `<button class="lp-app" data-app="${a.id}" style="animation-delay:${i * 22}ms">${appIcon(a, a.id)}<span>${U.esc(a.name)}</span></button>`).join('')}</div>`;
    el.classList.remove('hidden', 'leaving');
    applyLpCols(el);
    const colsBtn = el.querySelector('[data-lpc]');
    if (colsBtn) colsBtn.addEventListener('click', () => {
      const seq = ['auto', 4, 5, 6, 7];
      const cur = lpCols();
      Store.set('lpCols', seq[(seq.indexOf(cur) + 1) % seq.length]);
      applyLpCols(el);
      U.haptic(6);
    });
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

  /* ---- Spotlight ----
     Busca sem acento (NFD) e com ranking: igual > começa com > começo de
     palavra > contém (mais cedo, melhor). Ações rápidas do sistema entram
     no mesmo ranking; a pesquisa na web fica sempre por último. */
  let spItems = [], spSel = 0, spRun = null;

  function spNorm(s) {
    const v = String(s == null ? '' : s).toLowerCase();
    try { return v.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return v; }
  }
  /* -1 = não casa; maior = melhor. qn já vem normalizado. */
  function spScore(hay, qn) {
    const h = spNorm(hay);
    if (!qn || !h) return -1;
    if (h === qn) return 100;
    if (h.startsWith(qn)) return 80;
    if (h.split(/[^a-z0-9]+/).some((w) => w.startsWith(qn))) return 60;
    const i = h.indexOf(qn);
    return i >= 0 ? Math.max(10, 40 - i) : -1;
  }
  function spSysActions() {
    const dark = !!Store.get('dark'), dnd = !!Store.get('dnd');
    return [
      { title: dark ? 'Mudar para tema claro' : 'Mudar para tema escuro', sub: 'Sistema · Aparência', ico: Icons.sym(dark ? 'sun' : 'moon', 'sys'), kw: 'tema claro escuro dark light aparencia modo noturno',
        run: () => { Store.set('dark', !Store.get('dark')); applyTheme(); UI.toast(Store.get('dark') ? 'Tema escuro' : 'Tema claro', 1200); } },
      { title: dnd ? 'Desligar Não Perturbe' : 'Ligar Não Perturbe', sub: 'Sistema · Silêncio', ico: Icons.sym('moon', 'sys'), kw: 'nao perturbe silencio dnd notificacoes avisos',
        run: () => { Store.set('dnd', !Store.get('dnd')); UI.toast(Store.get('dnd') ? 'Não Perturbe ligado: avisos silenciados' : 'Não Perturbe desligado', 1400); } },
      { title: 'Abrir Central de Notificações', sub: 'Sistema · Avisos', ico: Icons.sym('bell', 'sys'), kw: 'central notificacoes avisos historico sino',
        run: () => openNotifCenter() },
      { title: 'Bloquear tela', sub: 'Sistema', ico: Icons.sym('lock', 'sys'), kw: 'bloquear tela lock sair trancar',
        run: () => lock() },
    ];
  }

  function spotlightSearch(q) {
    const out = [];
    const qn = spNorm(q);
    const apps = lpApps();
    const pushApp = (a, score) => out.push({ kind: 'app', title: a.name, sub: 'Aplicativo', ico: appIcon(a, a.id), run: () => WM.open(a.id), _s: score || 0 });
    if (!qn) {
      apps.slice(0, 5).forEach((a) => pushApp(a));
      out.push({ kind: 'sys', title: 'Abrir Ajustes Mamute', sub: 'Sistema', ico: Icons.sym('gear', 'sys'), run: () => WM.open('settings') });
      out.push({ kind: 'sys', title: 'Verificar Atualizações', sub: 'Sistema', ico: Icons.sym('downloadCircle', 'sys'), run: () => { WM.open('update'); UpdateManager.check(false); } });
      out.push({ kind: 'sys', title: 'Abrir o Terminal Mamute', sub: 'Sistema', ico: Icons.sym('terminal', 'sys'), run: () => WM.open('terminal') });
      return out.slice(0, 8);
    }
    /* Apps e ações rápidas: teto por categoria, ranking global no fim. */
    apps.map((a) => ({ a, s: Math.max(spScore(a.name, qn), spScore(a.id, qn)) }))
      .filter((x) => x.s >= 0).sort((x, y) => y.s - x.s).slice(0, 5)
      .forEach((x) => pushApp(x.a, x.s + 6));
    spSysActions().forEach((a) => {
      const s = Math.max(spScore(a.title, qn), spScore(a.kw, qn) - 5);
      if (s >= 0) out.push({ kind: 'sys', title: a.title, sub: a.sub, ico: a.ico, run: a.run, _s: s + 4 });
    });
    const home = FS.home();
    let fileCount = 0;
    const walk = (dir, depth) => {
      if (depth > 4 || fileCount >= 24) return;
      const r = FS.list(dir);
      if (!r || !r.ok) return;
      for (const e of r.entries) {
        if (e.hidden || e.virtual) continue;
        const p = FS.join(dir, e.name);
        const s = Math.max(spScore(e.name, qn), spScore(FS.localize(e.name), qn));
        if (s >= 0 && fileCount < 24) {
          fileCount++;
          out.push({ kind: 'file', title: FS.localize(e.name), sub: p.replace(home, '~'), ico: FS.iconFor(e), run: () => openPath(p), _s: s });
        }
        if (e.dir && e.name !== 'Library' && e.name !== 'Applications' && e.name !== '.Trash') walk(p, depth + 1);
      }
    };
    walk(home, 0);
    // Notas (título e conteúdo) e eventos do calendário também entram na busca.
    try {
      const nr = FS.read(FS.join(home, 'Library', 'Notes', 'notes.json'));
      if (nr && nr.ok) {
        let nCount = 0;
        (JSON.parse(nr.data || '[]') || []).forEach((n) => {
          if (!n || nCount >= 8) return;
          let s = spScore(n.title, qn);
          if (s < 0 && spNorm(n.body).includes(qn)) s = 15; /* achou no conteúdo: abaixo do título */
          if (s >= 0) {
            nCount++;
            out.push({ kind: 'note', title: n.title || 'Nota', sub: 'Nota · Notas Mamute', ico: Icons.app('notes'), run: () => WM.open('notes'), _s: s });
          }
        });
      }
      const er = FS.read(FS.join(home, 'Library', 'Calendar', 'events.json'));
      if (er && er.ok) {
        let eCount = 0;
        (JSON.parse(er.data || '[]') || []).forEach((e) => {
          if (!e || eCount >= 8) return;
          const s = spScore(e.title, qn);
          if (s >= 0) {
            eCount++;
            out.push({ kind: 'event', title: e.title, sub: 'Evento · ' + e.date + (e.time ? ' ' + e.time : ''), ico: Icons.app('calendar'), run: () => WM.open('calendar'), _s: s });
          }
        });
      }
      // v2.0.0 — contatos locais do Contatos Mamute (nome, telefone ou e-mail)
      const cr = FS.read(FS.join(home, 'Library', 'Contatos', 'contacts.json'));
      if (cr && cr.ok) {
        let cCount = 0;
        (JSON.parse(cr.data || '[]') || []).forEach((c) => {
          if (!c || cCount >= 8) return;
          const s = Math.max(spScore(c.name, qn), spNorm([c.phone, c.email].filter(Boolean).join(' ')).includes(qn) ? 15 : -1);
          if (s >= 0) {
            cCount++;
            out.push({ kind: 'contact', title: c.name || 'Contato', sub: 'Contato' + (c.phone ? ' · ' + c.phone : (c.email ? ' · ' + c.email : '')), ico: Icons.app('contatos'), run: () => WM.open('contatos'), _s: s });
          }
        });
      }
    } catch (e) {}
    /* Ranking global (sort estável: empate mantém apps/ações antes de arquivos). */
    out.sort((a, b) => (b._s || 0) - (a._s || 0));
    const ranked = out.slice(0, 13);
    // v2.1.0 — o texto livre abre no Navegador Mamute (ou no navegador externo, se você escolher nos Ajustes).
    const lmode = linkMode();
    ranked.push({ kind: 'web', title: `Pesquisar “${q}” no Navegador Mamute`, sub: lmode === 'externo' ? 'Abre no navegador externo (Ajustes › Navegador)' : 'Abre dentro do Mamute OS', ico: Icons.sym('globe', 'sys'), run: () => openLink('https://www.google.com/search?q=' + encodeURIComponent(q)) });
    if (/^(https?:\/\/|www\.)/i.test(q) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q)) {
      ranked.push({ kind: 'web', title: `Abrir ${q} no Navegador Mamute`, sub: 'Endereço', ico: Icons.app('navegador'), run: () => openLink(q) });
    }
    return ranked.slice(0, 15);
  }

  function renderSpotlightResults() {
    const res = qs('spotlight').querySelector('.sp-results');
    if (!res) return;
    if (!spItems.length) { res.innerHTML = ''; return; }
    const kindLabel = { app: 'App', file: 'Arquivo', sys: 'Sistema', web: 'Navegador', contact: 'Contato', note: 'Nota', event: 'Evento' };
    res.setAttribute('role', 'listbox');
    res.setAttribute('aria-label', 'Resultados da busca');
    res.innerHTML = spItems.map((it, i) => `<button class="sp-item${i === spSel ? ' sel' : ''}" data-i="${i}" role="option" aria-selected="${i === spSel ? 'true' : 'false'}">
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
    let lastQ = null;
    const run = () => { lastQ = input.value.trim(); spItems = spotlightSearch(lastQ); spSel = 0; renderSpotlightResults(); };
    /* Debounce leve: digitar rápido não varre arquivos a cada tecla;
       Enter/setas dão flush só se o texto mudou, para nunca agir sobre
       resultado velho nem resetar a seleção à toa. */
    spRun = U.debounce(run, 90);
    const flushIfStale = () => { if (spRun && input.value.trim() !== lastQ) spRun.flush(); };
    input.addEventListener('input', spRun);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); flushIfStale(); spSel = Math.min(spItems.length - 1, spSel + 1); renderSpotlightResults(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); flushIfStale(); spSel = Math.max(0, spSel - 1); renderSpotlightResults(); }
      else if (e.key === 'Enter') { e.preventDefault(); flushIfStale(); runSpotlight(spSel); }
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
    if (spRun && spRun.cancel) spRun.cancel();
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
    /* v2.1.0 — estado real de Wi-Fi e Bluetooth quando o Android informa (Native.wifiInfo / bluetoothStatus). */
    let wi = null, bs = null;
    try { wi = Native.wifiInfo ? Native.wifiInfo() : null; } catch (e) {}
    try { bs = Native.bluetoothStatus ? Native.bluetoothStatus() : null; } catch (e) {}
    const wifiOn = wi && typeof wi.enabled === 'boolean' ? wi.enabled : !!Store.get('wifi');
    const wifiSub = wi ? (wi.enabled ? (wi.connected && wi.ssid ? wi.ssid : 'Ligado, sem rede') : 'Desligado') : (Store.get('wifi') ? 'Mamute-Net (simulado)' : 'Desligado');
    const btOn = bs && typeof bs.enabled === 'boolean' ? bs.enabled : !!Store.get('bluetooth');
    const btSub = bs ? (bs.supported === false ? 'Sem Bluetooth neste aparelho' : (bs.enabled ? (bs.name ? bs.name : 'Ligado') : 'Desligado')) : (Store.get('bluetooth') ? 'Ligado' : 'Desligado');
    el.innerHTML = `
      <div class="cc-card cc-connect">
        <div class="cc-row"><button class="cc-toggle${wifiOn ? ' on' : ''}" data-t="wifi" aria-label="Wi-Fi">${Icons.sym('wifi')}</button><div><div class="cc-label">Wi-Fi</div><div class="cc-sub">${U.esc(wifiSub)}</div></div></div>
        <div class="cc-row"><button class="cc-toggle${btOn ? ' on' : ''}" data-t="bluetooth" aria-label="Bluetooth">${Icons.sym('bluetooth')}</button><div><div class="cc-label">Bluetooth</div><div class="cc-sub">${U.esc(btSub)}</div></div></div>
        <div class="cc-row"><button class="cc-toggle${Store.get('airdrop') ? ' on' : ''}" data-t="airdrop" aria-label="AirDrop">${Icons.sym('airdrop')}</button><div><div class="cc-label">AirDrop</div><div class="cc-sub">${Store.get('airdrop') ? 'Só contatos' : 'Desligado'}</div></div></div>
      </div>
      <div class="cc-card cc-tela">
        <div class="cc-title">${Icons.sym('sun')}Tela</div>
        <div class="cc-mini">
          <button data-a="dark" class="${Store.get('dark') ? 'on' : ''}">${Icons.sym('moon')}Escuro</button>
          <button data-a="lock">${Icons.sym('lock')}Bloquear</button>
          <button data-a="widgets" class="${Store.get('widgets') !== false ? 'on' : ''}">${Icons.sym('grid')}Widgets</button>
          <button data-a="dnd" class="${Store.get('dnd') ? 'on' : ''}" aria-pressed="${Store.get('dnd') ? 'true' : 'false'}" aria-label="Não Perturbe" title="Não Perturbe">${Icons.sym('moon')}Silêncio</button>
          <button data-a="eco" class="${Store.get('eco') ? 'on' : ''}" aria-pressed="${Store.get('eco') ? 'true' : 'false'}" aria-label="Economia de energia" title="Economia de energia">${Icons.sym('cpu')}Eco</button>
          <button data-a="notif" aria-label="Central de Notificações" title="Central de Notificações">${Icons.sym('bell')}Avisos${(Store.data.notifHistory || []).length ? `<b class="cc-nbadge">${Math.min(99, (Store.data.notifHistory || []).length)}</b>` : ''}</button>
          <button data-a="focus" class="${Store.get('focusMode') ? 'on' : ''}" aria-pressed="${Store.get('focusMode') ? 'true' : 'false'}" aria-label="Modo Foco" title="Modo Foco">${Icons.sym('moon')}Foco</button>
          <button data-a="kid" class="${Store.get('kidMode') ? 'on' : ''}" aria-pressed="${Store.get('kidMode') ? 'true' : 'false'}" aria-label="Modo Criança" title="Modo Criança">${Icons.sym('sparkles')}Criança</button>
          <button data-a="screensaver" class="${Number(Store.get('screensaver')) ? 'on' : ''}" aria-pressed="${Number(Store.get('screensaver')) ? 'true' : 'false'}" aria-label="Protetor de tela" title="Protetor de tela">${Icons.sym('image')}Protetor</button>
        </div>
        ${Object.keys(Store.get('wgSize') || {}).length ? `<button class="cc-wgreset" data-a="wgreset" aria-label="Redefinir o tamanho dos widgets">${Icons.sym('restore')}Redefinir widgets</button>` : ''}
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

  /* ---- Central de Notificações (histórico) ---- */
  /* Notificações do Android (1.4.0, opcional): lidas pelo NotificationListenerService e
     mostradas aqui, na Central. Nada sai do aparelho. */
  function androidNotifs() {
    try { const r = Native.androidNotifs(); return { enabled: !!(r && r.enabled), list: (r && r.list) || [] }; } catch (e) { return { enabled: false, list: [] }; }
  }
  function androidNotifHtml() {
    const a = androidNotifs();
    if (!a.enabled) {
      return `<div class="nc-and"><div class="nc-and-head"><span class="nc-and-ico">${Icons.sym('bell', '', 1.8)}</span><div><b>Notificações dos apps</b><small>Opcional: mostre aqui as notificações do WhatsApp, Gmail e outros. Elas são lidas no próprio aparelho.</small></div><button class="nc-btn primary" data-nc="and-on">Ativar</button></div></div>`;
    }
    return `<div class="nc-and"><div class="nc-and-head"><span class="nc-and-ico on">${Icons.sym('bell', '', 1.8)}</span><div><b>Notificações dos apps</b><small>${a.list.length ? a.list.length + ' lida(s) do Android · só neste aparelho' : 'Ligado. Quando um app notificar, aparece aqui.'}</small></div><button class="nc-btn" data-nc="and-clear" ${a.list.length ? '' : 'disabled'}>Limpar</button></div></div>`;
  }
  function renderNotifCenter() {
    const el = qs('notif-center');
    if (!el) return;
    const hist = Array.isArray(Store.data.notifHistory) ? Store.data.notifHistory : [];
    const and = androidNotifs();
    const andRows = and.enabled ? and.list.slice(0, 20).map((n) => `<div class="nc-row"><span class="nc-ico">${Icons.sym('bell', '', 2)}</span><span class="nc-body"><span class="nc-t">${U.esc(n.app || n.pkg || '')}${n.title ? ' · ' + U.esc(n.title) : ''}</span>${n.text ? `<span class="nc-s">${U.esc(n.text)}</span>` : ''}</span><span class="nc-time">Android</span></div>`).join('') : '';
    const rows = hist.map((h) => `<div class="nc-row"><span class="nc-ico">${Icons.sym(h.icon || 'bell', '', 2)}</span><span class="nc-body"><span class="nc-t">${U.esc(h.title || '')}${Number(h.count) > 1 ? ' (' + Number(h.count) + '×)' : ''}</span>${h.text ? `<span class="nc-s">${U.esc(h.text)}</span>` : ''}</span><span class="nc-time">${U.esc(U.timeAgo(h.time || h.at))}</span></div>`).join('');
    const total = hist.length + (and.enabled ? and.list.length : 0);
    el.innerHTML = `
      <div class="nc-card">
        <div class="nc-head">
          <span class="nc-h-ico">${Icons.sym('bell', '', 1.9)}</span>
          <div class="nc-h-txt"><div class="nc-title">Central de Notificações</div><div class="nc-sub">${total ? total + (total === 1 ? ' aviso' : ' avisos') + ' neste aparelho' : 'Nada por aqui'}</div></div>
          <button class="nc-btn" data-nc="clear" ${hist.length ? '' : 'disabled'}>Limpar</button>
          <button class="nc-btn primary" data-nc="close">Fechar</button>
        </div>
        ${androidNotifHtml()}
        ${total ? `<div class="nc-list">${andRows}${rows}</div>` : `<div class="nc-empty"><div class="nc-empty-ico">${Icons.sym('bell', '', 1.6)}</div><div class="nc-empty-t">Sem notificações</div><div class="nc-empty-s">Atualizações, downloads e avisos do sistema ficam guardados aqui. O histórico fica só no aparelho.</div></div>`}
        <div class="nc-foot">${Store.get('dnd') ? 'Não Perturbe está ligado: os avisos continuam guardados aqui, sem aparecer na tela.' : 'Toque em Não Perturbe na Central de Controle para silenciar os avisos na tela.'}</div>
      </div>`;
  }
  function openNotifCenter() {
    const el = qs('notif-center');
    if (!el) return;
    if (state.overlay === 'notif') { closeNotifCenter(); return; }
    closeOverlays();
    state.overlay = 'notif';
    state.notifUnread = 0;
    syncNotifDot();
    renderNotifCenter();
    el.classList.remove('hidden');
    if (window.WM) WM.syncBack();
  }
  function closeNotifCenter() {
    const el = qs('notif-center');
    if (!el || el.classList.contains('hidden')) return;
    el.classList.add('hidden'); el.innerHTML = '';
    state.overlay = null;
    if (window.WM) WM.syncBack();
  }

  function closeTopOverlay() {
    if (state.overlay === 'spotlight') { closeSpotlight(); return true; }
    if (state.overlay === 'launchpad') { closeLaunchpad(); return true; }
    if (state.overlay === 'cc') { closeCC(); return true; }
    if (state.overlay === 'notif') { closeNotifCenter(); return true; }
    if (state.overlay === 'mission') { closeMission(); return true; }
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
    const aiBtn = qs('mb-ai');
    if (aiBtn) aiBtn.addEventListener('click', (e) => { e.stopPropagation(); U.haptic(8); WM.open('freefall'); });
    const wb = qs('mb-windows');
    if (wb) wb.addEventListener('click', (e) => { e.stopPropagation(); U.haptic(8); openMission(); });

    // Dock com ocultação automática: um toque perto da borda inferior mostra o Dock
    document.addEventListener('pointerdown', (e) => {
      if (!Store.get('dockAutoHide') || state.overlay) return;
      if (e.clientY >= window.innerHeight - 28) peekDock();
    }, true);

    // Visão de Janelas: ações
    const mc = qs('mission');
    if (mc) {
      mc.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-mc-act]');
        if (btn) {
          const act = btn.dataset.mcAct;
          U.haptic(8);
          if (act === 'close-all-mission') { closeMission(); return; }
          if (act === 'launchpad') { closeMission(); openLaunchpad(); return; }
          if (act === 'arrange') {
            const n = WM.arrange(btn.dataset.mode);
            closeMission();
            const msg = btn.dataset.mode === 'side' ? 'Janelas lado a lado' : btn.dataset.mode === 'grid' ? 'Janelas em grade' : btn.dataset.mode === 'cascade' ? 'Janelas em cascata' : 'Janelas empilhadas';
            UI.toast(n ? msg : 'Nenhuma janela para organizar', 1500);
            return;
          }
          if (act === 'minall') {
            WM.visible().forEach((w) => WM.minimize(w));
            closeMission();
            UI.toast('Todas as janelas minimizadas', 1400);
            return;
          }
          const w = WM.list().find((x) => x.id === btn.dataset.win);
          if (!w) { renderMission(); return; }
          if (act === 'focus') { closeMission(); if (w.minimized) WM.restore(w); else WM.focus(w); }
          else if (act === 'min') { WM.minimize(w); renderMission(); }
          else if (act === 'close') { WM.close(w); renderMission(); }
          return;
        }
        if (e.target === mc) closeMission();
      });
    }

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
        /* v2.1.0 — no Android, Wi-Fi e Bluetooth usam os controles de verdade do aparelho. */
        if (k === 'wifi') {
          let wi2 = null; try { wi2 = Native.wifiInfo ? Native.wifiInfo() : null; } catch (err) {}
          if (wi2 && Native.openWifiSettings) { U.haptic(8); Native.openWifiSettings(); return; }
        }
        if (k === 'bluetooth') {
          let bs2 = null; try { bs2 = Native.bluetoothStatus ? Native.bluetoothStatus() : null; } catch (err) {}
          if (bs2) {
            U.haptic(8);
            if (bs2.supported === false) { UI.toast('Este aparelho não tem Bluetooth', 1700); return; }
            if (!bs2.enabled && Native.bluetoothEnable) { Native.bluetoothEnable(); return; }
            if (Native.openBluetoothSettings) { Native.openBluetoothSettings(); return; }
            return;
          }
        }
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
        else if (k === 'wgreset') { Store.set('wgSize', {}); renderWidgets(); renderCC(); UI.toast('Widgets no tamanho original', 1400); }
        else if (k === 'dnd') { Store.set('dnd', !Store.get('dnd')); renderCC(); UI.toast(Store.get('dnd') ? 'Não Perturbe ligado: avisos silenciados' : 'Não Perturbe desligado', 1400); }
        else if (k === 'eco') { Store.set('eco', !Store.get('eco')); renderCC(); UI.toast(Store.get('eco') ? 'Economia de energia ligada' : 'Economia de energia desligada', 1400); }
        else if (k === 'notif') { closeCC(); openNotifCenter(); }
        else if (k === 'lock') { closeCC(); lock(); }
        else if (k === 'update') { closeCC(); WM.open('update'); maybeCheck(); }
        else if (k === 'focus') { Store.set('focusMode', !Store.get('focusMode')); renderCC(); UI.toast(Store.get('focusMode') ? 'Modo Foco ligado: só o que importa na tela' : 'Modo Foco desligado', 1500); }
        else if (k === 'kid') { closeCC(); if (Store.get('kidMode')) kidStop(); else Store.set('kidMode', true); }
        else if (k === 'screensaver') {
          const seq = [0, 1, 5, 10, 30];
          const cur = Number(Store.get('screensaver')) || 0;
          const nv = seq[(seq.indexOf(cur) + 1) % seq.length];
          Store.set('screensaver', nv);
          renderCC();
          UI.toast(nv ? 'Protetor de tela depois de ' + nv + ' min sem tocar' : 'Protetor de tela desligado', 1600);
        }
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

    // Central de Notificações
    Bus.on('native', (e) => {
      if (!e) return;
      if (e.event === 'androidNotifAccess' && state.overlay === 'notif') renderNotifCenter();
      if (e.event === 'androidNotif' && e.notif) {
        const n = e.notif;
        const line = (n.app || 'App') + (n.title ? ' · ' + n.title : '') + (n.text ? ': ' + n.text : '');
        if (!Store.get('dnd')) { setTimeout(() => UI.notify({ title: 'Notificação do Android', text: line, icon: 'bell', app: 'settings' }), 0); }
        const hist = Array.isArray(Store.data.notifHistory) ? Store.data.notifHistory : [];
        hist.unshift({ title: 'Notificação do Android', text: line, icon: 'bell', at: Date.now() });
        Store.data.notifHistory = hist.slice(0, 60);
        Store._scheduleSave();
        if (state.overlay === 'notif') renderNotifCenter();
      }
    });
    const ncEl = qs('notif-center');
    if (ncEl) ncEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nc]');
      if (!b) { if (e.target === ncEl) closeNotifCenter(); return; }
      if (b.dataset.nc === 'close') { closeNotifCenter(); return; }
      if (b.dataset.nc === 'and-on') { Native.openNotifAccess(); UI.toast('Ligue o Mamute OS em Acesso às notificações', 'bell'); return; }
      if (b.dataset.nc === 'and-clear') { Native.androidNotifsClear(); renderNotifCenter(); UI.toast('Notificações do Android limpas', 'trash'); return; }
      if (b.dataset.nc === 'clear') {
        Store.data.notifHistory = [];
        Store._scheduleSave();
        state.notifUnread = 0; syncNotifDot();
        renderNotifCenter();
        UI.toast('Histórico de notificações limpo');
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (state.overlay !== 'notif') return;
      if (e.target.closest && (e.target.closest('#notif-center') || e.target.closest('#mb-cc'))) return;
      closeNotifCenter();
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

    // v2.1.0 — atividade do usuário (para o protetor de tela)
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { lastAct = Date.now(); }, true));

    // Escape closes topmost overlay/menu; atalhos globais (teclado físico)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (UI.closeMenu()) { e.preventDefault(); return; }
        if (closeTopOverlay()) { e.preventDefault(); }
        return;
      }
      if (state.locked || state.booting) return;
      if (e.altKey && e.key === 'Tab') { e.preventDefault(); cycleWindows(e.shiftKey ? -1 : 1); return; }
      if (e.key === 'F3') { e.preventDefault(); openMission(); return; }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;
      const k = String(e.key || '').toLowerCase();
      const isSpace = e.code === 'Space' || k === ' ';
      if (isSpace || k === 'k') { e.preventDefault(); openSpotlight(); }
      else if (k === 'l' && e.shiftKey) { e.preventDefault(); lock(); }
      else if (k === 'l') { e.preventDefault(); openLaunchpad(); }
      else if (k === 'w') { const w = WM.focused(); if (w) { e.preventDefault(); WM.close(w); } }
      else if (k === 'd') { e.preventDefault(); Store.set('dark', !Store.get('dark')); UI.toast(Store.get('dark') ? 'Tema escuro' : 'Tema claro', 1200); }
      else if (k === 'f' && e.shiftKey) { e.preventDefault(); Store.set('focusMode', !Store.get('focusMode')); UI.toast(Store.get('focusMode') ? 'Modo Foco ligado' : 'Modo Foco desligado', 1300); }
      else if (k === ',') { e.preventDefault(); WM.open('settings'); }
      else if (k === 'm' && e.shiftKey) { e.preventDefault(); Store.set('dnd', !Store.get('dnd')); UI.toast(Store.get('dnd') ? 'Não Perturbe ligado' : 'Não Perturbe desligado', 1300); }
      else if (k === 't' && e.shiftKey) { e.preventDefault(); WM.open('terminal'); }
      else if (k === 'n' && e.shiftKey) { e.preventDefault(); WM.open('notes'); }
    });

    // Bus wiring
    Bus.on('wm:focus', () => { renderMenubar(); syncDock(); syncWindowsBadge(); });
    Bus.on('wm:change', () => {
      syncDock(); syncWindowsBadge();
      if (Store.get('kidMode') && state.kidHidden && WM.visible().length === 0) kidShow();
    });
    Bus.on('financas', () => renderWidgets());
    Bus.on('habitos', () => renderWidgets());
    Bus.on('adesivos', () => renderWidgets());
    Bus.on('update', (st) => { syncUpdate(st || UpdateManager.snapshot()); });
    Bus.on('store', (d) => {
      if (!d) return;
      const k = d.key;
      if (k === 'dark' || k === 'accent' || k === 'accentCustom' || k === 'skin') applyTheme();
      else if (k === 'allowPortrait') applyOrientation();
      else if (k === 'dockIco') applyLook();
      else if (k === 'weather' || k === 'weatherCity') renderWidgets();
      else if (k === 'wallpaper') applyWallpaper();
      else if (k === 'brightness') applyBrightness();
      else if (k === 'dockSize' || k === 'dockMag' || k === 'dockGap') { layoutDock(); resetDockMag(); }
      else if (k === 'uiScale') { layoutDock(); resetDockMag(); applyLook(); }
      else if (k === 'dockAutoHide') { applyLook(); layoutDock(); }
      else if (k === 'uiDensity' || k === 'fontScale' || k === 'iconScale' || k === 'highContrast' || k === 'reduceMotion' || k === 'eco' || k === 'appZoom') { applyLook(); if (k === 'eco') resetDockMag(); }
      else if (k === 'dnd' || k === 'wifi' || k === 'bluetooth' || k === 'airdrop') { if (state.overlay === 'cc') renderCC(); }
      else if (k === 'fullName' || k === 'avatar' || k === 'password') { if (state.locked) renderLock(); renderWidgets(); }
      else if (k === 'widgets') { renderWidgets(); if (state.overlay === 'cc') renderCC(); }
      else if (k === 'wgHidden') { renderWidgets(); }
      else if (k === 'lpCols') { const lp = qs('launchpad'); if (lp && !lp.classList.contains('hidden')) applyLpCols(lp); }
      else if (k === 'focusMode') { applyFocus(); if (state.overlay === 'cc') renderCC(); }
      else if (k === 'kidMode') applyKid();
      else if (k === 'screensaver') { lastAct = Date.now(); if (state.overlay === 'cc') renderCC(); }
    });
    Bus.on('apps', () => {
      rebuildDock();
      renderWidgets();
      if (state.overlay === 'launchpad') { closeLaunchpad(); setTimeout(openLaunchpad, 220); }
      if (state.overlay === 'spotlight') { const i = qs('spotlight').querySelector('#sp-input'); if (i) { spItems = spotlightSearch(i.value.trim()); renderSpotlightResults(); } }
    });
    const refreshIcons = U.debounce(() => renderDesktopIcons(), 120);
    Bus.on('fs', (d) => { if (d && d.path === FS.join(FS.home(), 'Área de Trabalho')) refreshIcons(); });

    window.addEventListener('resize', () => { layoutDock(); resetDockMag(); applyOrientation(); });
  }

  /* ---------------------------------------------------------------- init */
  function init(opts = {}) {
    applyTheme();
    applyLook();
    applyWallpaper();
    applyBrightness();
    applyFocus();
    if (Store.get('kidMode')) applyKid();
    setInterval(ssTick, 15000);

    qs('mb-apple').innerHTML = Icons.mammoth();
    qs('mb-search').innerHTML = Icons.sym('search');
    const aiBtn = qs('mb-ai'); if (aiBtn) aiBtn.innerHTML = Icons.sym('sparkles');
    qs('mb-cc').innerHTML = ICON_CC;
    qs('mb-wifi').innerHTML = Icons.sym('wifi');
    const wb = qs('mb-windows');
    if (wb) wb.innerHTML = `${Icons.sym('windows', '', 2)}<span class="mb-win-count">0</span>`;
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
    syncWindowsBadge();

    if (opts.skipBoot) {
      qs('boot').classList.add('hidden');
      afterBoot(opts);
    } else {
      runBoot(opts);
    }
  }

  return {
    init, lock, unlock, showDesktop, renderMenubar, renderDesktopIcons, renderWidgets, layoutDock, dockMaxSize,
    openLaunchpad, openSpotlight, openCC, openNotifCenter, closeNotifCenter, openMission, closeMission, closeOverlays, closeTopOverlay, state,
    applyTheme, applyLook, applyOrientation, chooseCity, refreshWeather, nextEvent,
    openLink, linkMode, normalizeUrl, applyFocus, applyKid, kidShow, kidStop, ssShow, ssHide, cycleWindows,
  };
})();
window.Desktop = Desktop;
