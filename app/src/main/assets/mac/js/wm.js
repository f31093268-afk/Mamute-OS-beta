/* ==========================================================================
   Mamute — wm.js
   App registry + window manager: open, focus, drag, resize, minimize, zoom.
   ========================================================================== */

const AppRegistry = {};

function registerApp(def) {
  AppRegistry[def.id] = def;
  return def;
}
window.AppRegistry = AppRegistry;

const WM = (() => {
  const wins = [];
  let seq = 0;
  let zTop = 100;
  let active = null;
  let cascade = 0;

  const layer = () => document.getElementById('windows');
  const menubarH = () => {
    const mb = document.getElementById('menubar');
    return mb ? mb.offsetHeight : 30;
  };
  const dockReserve = () => {
    const da = document.getElementById('dock-area');
    return da ? da.offsetHeight : 80;
  };

  function viewport() {
    return { w: window.innerWidth, h: window.innerHeight };
  }

  function computeRect(def, opts = {}) {
    const v = viewport();
    const top = menubarH();
    const dock = dockReserve();
    const maxW = v.w - 12;
    const maxH = v.h - top - dock - 10;
    // Celular deitado (tela baixa e larga): a janela aproveita quase toda a área útil.
    const land = v.w > v.h * 1.15 && v.h <= 560;
    let w, h;
    if (land) {
      w = v.w - 12;
      h = v.h - top - dock - 8;
    } else {
      w = Math.round((def.w || 0.94) * v.w);
      h = Math.round((def.h || 0.84) * (v.h - top - dock));
      if (def.maxW) w = Math.min(w, def.maxW);
      if (def.maxH) h = Math.min(h, def.maxH);
      if (def.fixedW) w = def.fixedW;
      if (def.fixedH) h = def.fixedH;
    }
    w = Math.max(Math.min(def.minW || 280, maxW), Math.min(w, maxW));
    h = Math.max(Math.min(def.minH || 260, maxH), Math.min(h, maxH));
    const off = (cascade++ % 4) * 14;
    const x = Math.round(Math.max(6, Math.min(v.w - w - 6, (v.w - w) / 2 + off - 14)));
    const y = Math.round(Math.max(top + 6, Math.min(v.h - dock - h - 4, top + 8 + (v.h - top - dock - h) * (def.top == null ? 0.3 : def.top) + off - 14)));
    return { x, y, w, h };
  }

  function maximizedRect() {
    const v = viewport();
    const top = menubarH();
    const dock = dockReserve();
    return { x: 0, y: top, w: v.w, h: Math.max(200, v.h - top - dock) };
  }

  function applyRect(win) {
    const s = win.el.style;
    s.left = win.rect.x + 'px';
    s.top = win.rect.y + 'px';
    s.width = win.rect.w + 'px';
    s.height = win.rect.h + 'px';
  }

  function open(appId, opts = {}) {
    const def = AppRegistry[appId];
    if (!def) return null;
    if (def.singleton) {
      const ex = wins.find((w) => w.appId === appId);
      if (ex) {
        if (ex.minimized) restore(ex);
        else focus(ex);
        if (ex.inst && ex.inst.onReopen) { try { ex.inst.onReopen(opts); } catch (e) { console.error(e); } }
        return ex;
      }
    }
    const win = create(def, opts);
    wins.push(win);
    if (def.maximized || opts.maximized) {
      win.prevRect = null;
      win.maximized = true;
      win.el.classList.add('maximized');
      win.rect = maximizedRect();
    } else {
      win.rect = computeRect(def, opts);
    }
    applyRect(win);
    layer().appendChild(win.el);
    focus(win, true);
    try {
      win.inst = def.mount(win.bodyEl, win, opts) || {};
    } catch (e) {
      console.error('mount ' + appId, e);
      win.bodyEl.innerHTML = `<div class="empty-state"><div class="es-title">Não foi possível abrir ${U.esc(def.name)}</div><div class="es-sub">${U.esc(String(e && e.message || e))}</div></div>`;
    }
    if (win.inst.title != null) setTitle(win, win.inst.title, win.inst.subtitle);
    else if (!win.titleEl.textContent.trim()) setTitle(win, def.name);
    if (win.inst.tools) setTools(win, win.inst.tools);
    setupNarrow(win);
    Bus.emit('wm:change');
    syncBack();
    return win;
  }

  function create(def, opts) {
    const id = 'w' + (++seq);
    const el = document.createElement('div');
    el.className = 'win';
    el.dataset.app = def.id;
    el.dataset.id = id;
    el.innerHTML = `
      <div class="win-titlebar">
        <div class="traffic">
          <button class="tl close" aria-label="Fechar">${Icons.sym('xmark', '', 2.8)}</button>
          <button class="tl min" aria-label="Minimizar">${Icons.sym('minus', '', 2.8)}</button>
          <button class="tl zoom" aria-label="Zoom">${Icons.sym('expand', '', 2.4)}</button>
        </div>
        <div class="win-title"></div>
        <div class="win-tools"></div>
      </div>
      <div class="win-body"></div>
      <div class="win-resize" aria-hidden="true"></div>`;
    const win = { id, appId: def.id, def, el, rect: { x: 0, y: 0, w: 300, h: 300 }, prevRect: null, maximized: false, minimized: false, inst: null, closing: false };
    win.titleEl = el.querySelector('.win-title');
    win.toolsEl = el.querySelector('.win-tools');
    win.bodyEl = el.querySelector('.win-body');
    win.titlebarEl = el.querySelector('.win-titlebar');

    el.querySelector('.tl.close').addEventListener('click', (e) => { e.stopPropagation(); close(win); });
    el.querySelector('.tl.min').addEventListener('click', (e) => { e.stopPropagation(); minimize(win); });
    el.querySelector('.tl.zoom').addEventListener('click', (e) => { e.stopPropagation(); toggleZoom(win); });

    el.addEventListener('pointerdown', () => { if (active !== win) focus(win); }, true);

    // drag by title bar
    const tb = win.titlebarEl;
    let lastTap = 0;
    tb.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.tl') || e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
      focus(win);
      const now = Date.now();
      if (now - lastTap < 320) { lastTap = 0; toggleZoom(win); return; }
      lastTap = now;
      if (win.maximized) return;
      startDrag(win, e);
    });

    // resize handle
    const rh = el.querySelector('.win-resize');
    rh.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      focus(win);
      if (win.maximized) return;
      startResize(win, e);
    });
    return win;
  }

  function startDrag(win, e) {
    const sx = e.clientX, sy = e.clientY;
    const ox = win.rect.x, oy = win.rect.y;
    const pid = e.pointerId;
    const tb = win.titlebarEl;
    try { tb.setPointerCapture(pid); } catch (err) {}
    win.el.classList.add('dragging');
    const move = (ev) => {
      if (ev.pointerId !== pid) return;
      const v = viewport();
      const nx = U.clamp(ox + ev.clientX - sx, 70 - win.rect.w, v.w - 70);
      const ny = U.clamp(oy + ev.clientY - sy, menubarH(), v.h - 54);
      win.rect.x = Math.round(nx); win.rect.y = Math.round(ny);
      applyRect(win);
    };
    const up = (ev) => {
      if (ev.pointerId !== pid) return;
      win.el.classList.remove('dragging');
      tb.removeEventListener('pointermove', move);
      tb.removeEventListener('pointerup', up);
      tb.removeEventListener('pointercancel', up);
    };
    tb.addEventListener('pointermove', move);
    tb.addEventListener('pointerup', up);
    tb.addEventListener('pointercancel', up);
  }

  function startResize(win, e) {
    const sx = e.clientX, sy = e.clientY;
    const ow = win.rect.w, oh = win.rect.h;
    const pid = e.pointerId;
    const rh = e.currentTarget;
    try { rh.setPointerCapture(pid); } catch (err) {}
    win.el.classList.add('resizing');
    const move = (ev) => {
      if (ev.pointerId !== pid) return;
      const v = viewport();
      const def = win.def;
      win.rect.w = Math.round(U.clamp(ow + ev.clientX - sx, Math.min(def.minW || 280, v.w - 16), v.w - win.rect.x));
      win.rect.h = Math.round(U.clamp(oh + ev.clientY - sy, Math.min(def.minH || 240, v.h - 80), v.h - win.rect.y - 2));
      applyRect(win);
    };
    const up = (ev) => {
      if (ev.pointerId !== pid) return;
      win.el.classList.remove('resizing');
      rh.removeEventListener('pointermove', move);
      rh.removeEventListener('pointerup', up);
      rh.removeEventListener('pointercancel', up);
    };
    rh.addEventListener('pointermove', move);
    rh.addEventListener('pointerup', up);
    rh.addEventListener('pointercancel', up);
  }

  function focus(win, silent) {
    if (!win || win.closing) return;
    active = win;
    win.el.style.zIndex = ++zTop;
    wins.forEach((w) => w.el.classList.toggle('inactive', w !== win));
    if (!silent) Bus.emit('wm:focus', win);
    else Bus.emit('wm:focus', win);
    Bus.emit('wm:change');
    syncBack();
  }

  /* ------------------------------------------------------------ efeito gênio
     A janela é esticada e sugada em curva até o ícone dela no Dock (e o
     inverso ao restaurar). Feito com transform + clip-path em polígono
     (requestAnimationFrame), que roda liso na WebView do Android. */
  const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function dockTarget(win) {
    let el = null;
    try { el = document.querySelector(`.dock-item[data-app="${win.appId}"]`); } catch (e) { el = null; }
    if (!el) el = document.querySelector('#dock-area .dock') || document.getElementById('dock-area');
    const d = el ? el.getBoundingClientRect() : null;
    if (d && d.width > 6 && d.height > 6) {
      return { x: d.left + d.width / 2, y: d.top + d.height / 2, w: Math.max(16, d.width * 0.66), h: Math.max(10, d.height * 0.46) };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight - 14, w: 22, h: 12 };
  }
  function resetGenie(el) {
    el.classList.remove('genie', 'genie-min', 'genie-restore');
    el.style.removeProperty('transform');
    el.style.removeProperty('clip-path');
    el.style.removeProperty('-webkit-clip-path');
    el.style.removeProperty('opacity');
    el.style.removeProperty('will-change');
    el.style.removeProperty('transform-origin');
  }
  function genie(win, mode, done) {
    const el = win.el;
    if (win._genieRaf) { cancelAnimationFrame(win._genieRaf); win._genieRaf = 0; }
    if (reducedMotion()) {
      resetGenie(el);
      if (mode === 'min') el.style.display = 'none';
      if (done) done();
      return;
    }
    resetGenie(el);
    const r = el.getBoundingClientRect();
    const W = Math.max(1, r.width), H = Math.max(1, r.height);
    const t = dockTarget(win);
    const dur = (mode === 'min' ? 360 : 430) * (window.__genieSlow || 1);
    const t0 = performance.now();
    const endSX = Math.max(0.02, t.w / W);
    const endSY = Math.max(0.02, t.h / H);
    const dxEnd = t.x - (r.left + W / 2);
    const dyEnd = t.y - (r.top + H);
    const N = 10, M = 6;
    el.classList.add('genie', mode === 'min' ? 'genie-min' : 'genie-restore');
    el.style.transformOrigin = '50% 100%';
    el.style.willChange = 'transform, clip-path, opacity';
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const frame = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      const e = ease(p);
      const q = mode === 'min' ? e : 1 - e; // 0 = janela inteira, 1 = dentro do ícone
      if (mode === 'restore' && q <= 0.001) {
        resetGenie(el);
        win._genieRaf = 0;
        if (done) done();
        return;
      }
      const hwB = (W / 2) * (1 - 0.94 * q);
      const dip = H * 0.26 * q;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const v = i / N;
        const hw = (W / 2) * (1 - 0.94 * q * Math.pow(v, 1.5));
        pts.push([W / 2 - hw, v * H]);
      }
      for (let j = 1; j < M; j++) {
        const u = j / M;
        pts.push([W / 2 + (2 * u - 1) * hwB, H + dip * Math.sin(Math.PI * u)]);
      }
      for (let i = N; i >= 0; i--) {
        const v = i / N;
        const hw = (W / 2) * (1 - 0.94 * q * Math.pow(v, 1.5));
        pts.push([W / 2 + hw, v * H]);
      }
      const poly = 'polygon(' + pts.map((pt) => pt[0].toFixed(1) + 'px ' + pt[1].toFixed(1) + 'px').join(',') + ')';
      el.style.clipPath = poly;
      el.style.webkitClipPath = poly;
      el.style.transform = `translate(${(dxEnd * q).toFixed(2)}px, ${(dyEnd * q).toFixed(2)}px) scale(${(1 - (1 - endSX) * q).toFixed(4)}, ${(1 - (1 - endSY) * q).toFixed(4)})`;
      el.style.opacity = q > 0.8 ? String(Math.max(0.18, 1 - (q - 0.8) / 0.2 * 0.82)) : '1';
      if (p < 1) {
        win._genieRaf = requestAnimationFrame(frame);
      } else {
        win._genieRaf = 0;
        resetGenie(el);
        if (mode === 'min') el.style.display = 'none';
        if (done) done();
      }
    };
    win._genieRaf = requestAnimationFrame(frame);
  }

  function close(win) {
    if (!win || win.closing) return;
    if (win._genieRaf) { cancelAnimationFrame(win._genieRaf); win._genieRaf = 0; resetGenie(win.el); }
    if (win.inst && win.inst.onClose) {
      try { if (win.inst.onClose() === false) return; } catch (e) { console.error(e); }
    }
    win.closing = true;
    try { if (win.inst && win.inst.destroy) win.inst.destroy(); } catch (e) { console.error(e); }
    win.el.classList.add('closing');
    setTimeout(() => { try { win.el.remove(); } catch (e) {} }, 190);
    const i = wins.indexOf(win);
    if (i >= 0) wins.splice(i, 1);
    if (active === win) {
      const next = wins.filter((w) => !w.minimized).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
      active = null;
      if (next) focus(next);
    }
    Bus.emit('wm:change');
    syncBack();
  }

  function minimize(win) {
    if (!win || win.minimized) return;
    win.minimized = true;
    genie(win, 'min');
    if (active === win) {
      const next = wins.filter((w) => !w.minimized && w !== win).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0];
      active = null;
      if (next) focus(next); else Bus.emit('wm:focus', null);
    }
    Bus.emit('wm:change');
    syncBack();
  }

  function restore(win) {
    if (!win || !win.minimized) return;
    win.minimized = false;
    win.el.style.display = '';
    focus(win);
    genie(win, 'restore');
    Bus.emit('wm:change');
    syncBack();
  }

  function toggleZoom(win) {
    if (!win) return;
    if (win.maximized) {
      win.maximized = false;
      win.el.classList.remove('maximized');
      win.rect = win.prevRect || computeRect(win.def, {});
      win.prevRect = null;
    } else {
      win.prevRect = Object.assign({}, win.rect);
      win.maximized = true;
      win.el.classList.add('maximized');
      win.rect = maximizedRect();
    }
    applyRect(win);
    setTimeout(() => { try { if (win.inst && win.inst.onResize) win.inst.onResize(); } catch (e) {} }, 30);
    Bus.emit('wm:change');
  }

  function setTitle(win, text, sub) {
    win.titleEl.innerHTML = `${U.esc(text || '')}${sub ? ` <span class="wt-sub">${U.esc(sub)}</span>` : ''}`;
  }

  function setTools(win, html) {
    win.toolsEl.innerHTML = html || '';
  }

  function setupNarrow(win) {
    const apply = () => {
      const w = win.el.clientWidth || win.rect.w;
      const h = win.el.clientHeight || win.rect.h;
      const narrow = w < 560;
      const short = h < 344;
      if (win.narrow !== narrow) {
        win.narrow = narrow;
        win.el.classList.toggle('narrow', narrow);
      }
      if (win.short !== short) {
        win.short = short;
        win.el.classList.toggle('short', short);
      }
      if (win.inst && win.inst.onResize) { try { win.inst.onResize({ w, h, narrow, short }); } catch (e) {} }
    };
    win._applyNarrow = apply;
    if (window.ResizeObserver) {
      win._ro = new ResizeObserver(() => { apply(); });
      win._ro.observe(win.el);
    }
    apply();
  }

  function onViewportChange() {
    wins.forEach((win) => {
      if (win.minimized) return;
      if (win.maximized) {
        win.rect = maximizedRect();
      } else {
        const v = viewport();
        win.rect.x = U.clamp(win.rect.x, 70 - win.rect.w, v.w - 70);
        win.rect.y = U.clamp(win.rect.y, menubarH(), Math.max(menubarH(), v.h - 60));
        win.rect.w = Math.min(win.rect.w, v.w);
        win.rect.h = Math.min(win.rect.h, v.h - win.rect.y);
      }
      applyRect(win);
      if (win._applyNarrow) setTimeout(win._applyNarrow, 0);
    });
  }

  function list() { return wins.slice(); }
  /* Keyboard mode: when the on-screen keyboard opens on Android the visible
     area shrinks. The focused window fills what is left of the screen and is
     restored afterwards. */
  let kbdOn = false, kbdWin = null, kbdSaved = null;
  function kbdMode(on) {
    on = !!on;
    if (on === kbdOn) return;
    kbdOn = on;
    document.documentElement.classList.toggle('kbd', on);
    if (on) {
      kbdWin = active;
      kbdSaved = null;
      if (kbdWin && !kbdWin.minimized && !kbdWin.closing) {
        const v = viewport();
        kbdSaved = { rect: Object.assign({}, kbdWin.rect), maximized: kbdWin.maximized };
        kbdWin.el.classList.add('kbd-fit');
        kbdWin.rect = { x: 0, y: menubarH(), w: v.w, h: Math.max(180, v.h - menubarH() - 4) };
        applyRect(kbdWin);
        if (kbdWin._applyNarrow) setTimeout(kbdWin._applyNarrow, 0);
      }
    } else {
      const w = kbdWin, saved = kbdSaved;
      kbdWin = null; kbdSaved = null;
      if (w && saved && !w.closing) {
        w.el.classList.remove('kbd-fit');
        w.rect = w.maximized ? maximizedRect() : saved.rect;
        applyRect(w);
        if (w._applyNarrow) setTimeout(w._applyNarrow, 0);
      }
    }
  }

  function focused() { return active; }
  function byApp(appId) { return wins.filter((w) => w.appId === appId); }
  function topVisible() {
    return wins.filter((w) => !w.minimized).sort((a, b) => (+b.el.style.zIndex) - (+a.el.style.zIndex))[0] || null;
  }

  function syncBack() {
    const overlays = ['launchpad', 'spotlight', 'control-center', 'menu-layer', 'sheet-layer'];
    const anyOverlay = overlays.some((id) => { const e = document.getElementById(id); return e && !e.classList.contains('hidden'); });
    const anyWin = wins.length > 0;
    const locked = !document.getElementById('lock').classList.contains('hidden') || document.documentElement.classList.contains('booting');
    Native.setBackIntercept(anyOverlay || anyWin || locked);
  }

  return { open, focus, close, minimize, restore, toggleZoom, setTitle, setTools, list, focused, byApp, topVisible, onViewportChange, syncBack, viewport, menubarH, dockReserve, kbdMode };
})();
