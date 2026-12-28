/* ==========================================================================
   Mamute OS 2.2 — js/linux.js
   Modo Linux (ISO ao vivo): quando o Mamute roda no desktop Linux (file:// ou
   ?linux=1) e existe a ponte local "mamute-shd" em 127.0.0.1:8770, o Terminal
   usa um bash de verdade. Sem a ponte, tudo continua no terminal interno.
   A ponte só escuta em 127.0.0.1 e só aceita pedidos de file:// ou localhost.
   ========================================================================== */
window.MamuteLinux = (() => {
  const BASE = (typeof window !== 'undefined' && window.MAMUTE_SHD_BASE) || 'http://127.0.0.1:8770';
  const isAndroid = /Android/i.test(navigator.userAgent) || !!(window.Native && window.Native.isNative && window.Native.isNative());
  const enabled = !isAndroid && (location.protocol === 'file:' || /[?&]linux=1(&|$)/.test(location.search || ''));
  const st = { enabled, ready: false, info: null, tries: 0 };
  // Comandos que continuam sendo do Mamute (não vão para o bash).
  const INTERNAL = { clear: 1, exit: 1, pkg: 1, sysinfo: 1, open: 1, neofetch: 1, about: 1, help: 1, theme: 1, install: 1, uninstall: 1, mamute: 1 };
  const strip = (s) => String(s || '')
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '')
    .replace(/\x1b\[[0-9;?]*[ -\/]*[@-~]/g, '')
    .replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  function probe() {
    if (!enabled || st.ready || st.tries > 6) return Promise.resolve(false);
    st.tries++;
    return fetch(BASE + '/ping', { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      if (j && j.ok) {
        st.ready = true; st.info = j;
        document.documentElement.classList.add('linux-mode');
        try { window.dispatchEvent(new CustomEvent('mamute-linux', { detail: j })); } catch (e) {}
      }
      return st.ready;
    }).catch(() => false);
  }
  function wants(line) {
    if (!st.ready) return false;
    const first = String(line || '').trim().split(/\s+/)[0];
    return !!first && !INTERNAL[first];
  }
  function exec(line, sess) {
    if (!st.ready) return Promise.resolve(null);
    return fetch(BASE + '/sh', {
      method: 'POST', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Mamute-Bridge': '1' },
      body: JSON.stringify({ cmd: line, cwd: (sess && sess.cwd) || '', timeout: 20 }),
    }).then((r) => r.json()).then((j) => {
      if (!j || !j.ok) return null;
      if (j.cwd && sess) sess.cwd = j.cwd;
      return { output: strip(j.out || ''), code: j.code | 0, open: [], clear: false, exit: false };
    }).catch(() => null);
  }
  if (enabled) { probe(); setInterval(() => { if (!st.ready) probe(); }, 4000); }
  return { enabled, get ready() { return st.ready; }, get info() { return st.info; }, probe, wants, exec, BASE };
})();
