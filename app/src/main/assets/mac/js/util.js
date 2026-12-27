/* ==========================================================================
   ABC macOS — util.js
   Tiny DOM helpers, pt-BR formatting and an event bus.
   ========================================================================== */
const U = (() => {
  const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const WEEKDAYS_S = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const MONTHS_S = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  const pad2 = (n) => String(n).padStart(2, '0');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

  function num(n, dec = 1) {
    return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  function fmtBytes(b, dec) {
    if (b == null || isNaN(b)) return '—';
    if (b < 1024) return `${Math.round(b)} bytes`;
    const units = ['KB', 'MB', 'GB', 'TB'];
    let v = b / 1024, i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    const d = dec == null ? (v >= 100 ? 0 : v >= 10 ? 1 : 2) : dec;
    return `${num(v, d)} ${units[i]}`;
  }

  function fmtGB(bytes) {
    return num(bytes / (1024 ** 3), 0) + ' GB';
  }

  function fmtClock(d = new Date()) {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function fmtMenubarClock(d = new Date()) {
    return `${WEEKDAYS_S[d.getDay()]} ${d.getDate()} ${cap(MONTHS_S[d.getMonth()])} ${fmtClock(d)}`;
  }

  function fmtLockDate(d = new Date()) {
    return `${cap(WEEKDAYS[d.getDay()])}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  }

  function fmtDayLong(d) {
    return `${cap(WEEKDAYS[d.getDay()])}, ${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
  }

  function fmtShortDate(ts) {
    const d = new Date(ts);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function fmtFinderDate(ts) {
    const d = new Date(ts), now = new Date();
    if (d.toDateString() === now.toDateString()) return `Hoje, ${fmtClock(d)}`;
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return `Ontem, ${fmtClock(d)}`;
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${fmtClock(d)}`;
  }

  function timeAgo(ts) {
    if (!ts) return 'nunca';
    const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 45) return 'agora mesmo';
    if (s < 3600) return `há ${Math.round(s / 60)} min`;
    if (s < 86400) return `há ${Math.round(s / 3600)} h`;
    return `há ${Math.round(s / 86400)} d`;
  }

  function debounce(fn, ms = 250) {
    let t = null;
    const wrapped = (...a) => { clearTimeout(t); t = setTimeout(() => { t = null; fn(...a); }, ms); };
    wrapped.cancel = () => clearTimeout(t);
    wrapped.flush = (...a) => { clearTimeout(t); t = null; fn(...a); };
    return wrapped;
  }

  function haptic(ms = 8) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /** Long-press (right click) helper for touch + mouse. */
  function longPress(target, handler, opts = {}) {
    const delay = opts.delay || 520;
    let timer = null, startX = 0, startY = 0, fired = false;
    const onDown = (e) => {
      if (e.button != null && e.button !== 0) return;
      fired = false;
      startX = e.clientX; startY = e.clientY;
      timer = setTimeout(() => {
        timer = null; fired = true;
        haptic(12);
        handler(e);
      }, delay);
    };
    const cancel = (e) => {
      if (timer) { clearTimeout(timer); timer = null; }
    };
    const onMove = (e) => {
      if (!timer) return;
      if (Math.abs(e.clientX - startX) > 9 || Math.abs(e.clientY - startY) > 9) cancel();
    };
    const onUp = (e) => {
      cancel();
    };
    target.addEventListener('pointerdown', onDown, { passive: true });
    target.addEventListener('pointermove', onMove, { passive: true });
    target.addEventListener('pointerup', onUp, { passive: true });
    target.addEventListener('pointercancel', onUp, { passive: true });
    target.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!fired) { fired = true; handler(e); } });
    return () => {
      target.removeEventListener('pointerdown', onDown);
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onUp);
      target.removeEventListener('pointercancel', onUp);
    };
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function colorFromString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return `linear-gradient(135deg, hsl(${h} 82% 62%), hsl(${(h + 48) % 360} 78% 46%))`;
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  return { $, $$, esc, el, pad2, cap, clamp, uid, num, fmtBytes, fmtGB, fmtClock, fmtMenubarClock, fmtLockDate, fmtDayLong, fmtShortDate, fmtFinderDate, timeAgo, debounce, haptic, longPress, sleep, colorFromString, initials, WEEKDAYS, WEEKDAYS_S, MONTHS, MONTHS_S };
})();

/* Simple event bus */
const Bus = (() => {
  const map = new Map();
  return {
    on(evt, fn) { if (!map.has(evt)) map.set(evt, new Set()); map.get(evt).add(fn); return () => map.get(evt).delete(fn); },
    off(evt, fn) { map.get(evt)?.delete(fn); },
    emit(evt, data) { (map.get(evt) || []).forEach((fn) => { try { fn(data); } catch (e) { console.error('Bus', evt, e); } }); },
  };
})();
