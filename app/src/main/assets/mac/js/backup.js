/* ==========================================================================
   Mamute — backup.js (1.4.0)
   Backup local dos dados (ajustes, perfis, notas, calendário e arquivos de
   texto) em um arquivo .json dentro de ~/Documentos/Backups Mamute.
   "Mamute Cloud" é só uma pasta local (~/Mamute Cloud): nada vai para a rede.
   ========================================================================== */
window.MamuteBackup = (() => {
  const MAX_FILE = 400 * 1024;
  const MAX_FILES = 400;
  const backupDir = () => FS.join(FS.home(), 'Documentos', 'Backups Mamute');
  const cloudDir = () => FS.join(FS.home(), 'Mamute Cloud');
  const SKIP_DIRS = { 'Backups Mamute': 1, 'Mamute Cloud': 1, '.Trash': 1, 'node_modules': 1 };

  function pad(n) { return String(n).padStart(2, '0'); }
  function stamp(d) {
    d = d || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  }

  function walk(dir, out) {
    if (out.length >= MAX_FILES) return;
    const r = FS.list(dir);
    if (!r || !r.ok) return;
    r.entries.forEach((e) => {
      if (out.length >= MAX_FILES) return;
      if (e.hidden) return;
      const p = FS.join(dir, e.name);
      if (e.dir) {
        if (SKIP_DIRS[e.name]) return;
        walk(p, out);
        return;
      }
      if (e.size > MAX_FILE) return;
      let rd = null;
      try { rd = FS.read(p); } catch (err) { rd = null; }
      if (!rd || !rd.ok || typeof rd.data !== 'string') return; // binários ficam de fora
      out.push({ path: p, data: rd.data, mtime: e.mtime || 0 });
    });
  }

  function collect() {
    const out = [];
    const h = FS.home();
    ['Área de Trabalho', 'Documentos', 'Library/Notes', 'Library/Calendar'].forEach((d) => {
      const dir = FS.join(h, d);
      if (FS.exists(dir)) walk(dir, out);
    });
    return out;
  }

  function exportData(opts) {
    opts = opts || {};
    const files = collect();
    const info = (window.Native && Native.appInfo) ? (Native.appInfo() || {}) : {};
    const payload = {
      app: 'Mamute OS', kind: 'mamute-backup', version: 1,
      appVersion: info.versionName || '', date: new Date().toISOString(), user: FS.home(),
      store: Store.data, files: files,
    };
    const dir = opts.dir || backupDir();
    try { FS.ensureDir(dir); } catch (e) {}
    const path = FS.join(dir, opts.name || ('backup-' + stamp() + '.json'));
    let json = '';
    try { json = JSON.stringify(payload); } catch (e) { return { ok: false, error: 'Não foi possível montar o backup' }; }
    const r = FS.write(path, json);
    if (!r || !r.ok) return { ok: false, error: (r && r.error) || 'Não foi possível gravar o backup' };
    try { Store.set('lastBackup', Date.now()); } catch (e) {}
    return { ok: true, path: path, files: files.length, size: json.length };
  }

  function list() {
    const out = [];
    [backupDir(), FS.join(FS.home(), 'Documentos')].forEach((dir) => {
      const r = FS.list(dir);
      if (!r || !r.ok) return;
      r.entries.filter((e) => !e.dir && /\.(json|zip)$/i.test(e.name) && !out.some((o) => o.name === e.name))
        .forEach((e) => out.push({ name: e.name, path: FS.join(dir, e.name), size: e.size, mtime: e.mtime }));
    });
    return out.sort((a, b) => String(b.name).localeCompare(String(a.name)));
  }

  /* ---------------------------------------------------------------- ZIP (1.4.0)
     Exporta a pasta Mamute OS inteira num .zip de verdade (com ajustes no
     mamute-backup.json) e restaura um .zip de volta para a pasta. */
  function collectAll() {
    const out = [];
    const home = FS.home();
    function walk(dir) {
      if (out.length >= 1200) return;
      const r = FS.list(dir);
      if (!r || !r.ok) return;
      r.entries.forEach((e) => {
        if (e.hidden || out.length >= 1200) return;
        const p = FS.join(dir, e.name);
        if (e.dir) { if (SKIP_DIRS[e.name]) return; walk(p); return; }
        if (e.size > 2 * 1024 * 1024) return;
        let rd = null;
        try { rd = FS.readBytes(p); } catch (err) { rd = null; }
        if (!rd || !rd.ok) return;
        out.push({ name: p.slice(home.length + 1), dir: false, bytes: rd.bytes, mtime: e.mtime || 0 });
      });
    }
    walk(home);
    return out;
  }

  function exportZip(opts) {
    opts = opts || {};
    if (!window.MamuteArchive) return { ok: false, error: 'Compactador indisponível' };
    const files = collectAll();
    const info = (window.Native && Native.appInfo) ? (Native.appInfo() || {}) : {};
    const meta = { app: 'Mamute OS', kind: 'mamute-backup', version: 1, appVersion: info.versionName || '', date: new Date().toISOString(), user: FS.home(), store: Store.data };
    let metaBytes;
    try { metaBytes = new TextEncoder().encode(JSON.stringify(meta)); } catch (e) { return { ok: false, error: 'Não foi possível montar o backup' }; }
    const entries = files.concat([{ name: 'mamute-backup.json', dir: false, bytes: metaBytes, mtime: Date.now() }]);
    let bytes;
    try { bytes = MamuteArchive.zip(entries); } catch (e) { return { ok: false, error: 'Não foi possível compactar o backup' }; }
    const dir = opts.dir || backupDir();
    try { FS.ensureDir(dir); } catch (e) {}
    const path = FS.join(dir, opts.name || ('mamute-os-' + stamp() + '.zip'));
    const w = FS.writeBytes(path, bytes);
    if (!w || !w.ok) return { ok: false, error: (w && w.error) || 'Não foi possível gravar o ZIP' };
    try { Store.set('lastBackup', Date.now()); } catch (e) {}
    return { ok: true, path: path, files: files.length, size: bytes.length, zip: true };
  }

  function importZip(path) {
    if (!window.MamuteArchive) return { ok: false, error: 'Compactador indisponível' };
    const rb = FS.readBytes(path);
    if (!rb || !rb.ok) return { ok: false, error: 'Não foi possível ler o ZIP' };
    let entries = [];
    try { entries = MamuteArchive.extract(rb.bytes, path); } catch (e) { return { ok: false, error: 'ZIP inválido ou protegido por senha' }; }
    const home = FS.home();
    let files = 0, store = null;
    entries.forEach((en) => {
      if (!en || en.dir) return;
      let rel = MamuteArchive.safeName ? MamuteArchive.safeName(en.name) : String(en.name || '');
      rel = rel.replace(/^(Mamute OS|mamute os)\//, '');
      if (!rel || rel.indexOf('..') >= 0) return;
      if (/^mamute-backup\.json$/i.test(rel)) {
        try {
          const j = JSON.parse(new TextDecoder().decode(en.data));
          if (j && j.kind === 'mamute-backup' && j.store) store = j.store;
        } catch (e) {}
        return;
      }
      const full = FS.join(home, rel);
      const parent = FS.dirname(full);
      if (!FS.exists(parent)) { try { FS.mkdir(parent); } catch (e) {} }
      const w = FS.writeBytes(full, en.data || new Uint8Array(0));
      if (w && w.ok) files++;
    });
    if (store) { try { Store.setMany(store); Store.save(); } catch (e) {} }
    if (!files && !store) return { ok: false, error: 'O ZIP não tem arquivos do Mamute OS' };
    return { ok: true, files: files, store: !!store };
  }

  function importAny(path) {
    const p = String(path || '');
    if (/\.zip$/i.test(p)) return importZip(p);
    const rb = FS.readBytes(p);
    if (rb && rb.ok && rb.bytes && rb.bytes[0] === 0x50 && rb.bytes[1] === 0x4B) return importZip(p);
    return importData(p);
  }

  function importData(path) {
    const r = FS.read(path);
    if (!r || !r.ok) return { ok: false, error: 'Não foi possível ler o backup' };
    let data = null;
    try { data = JSON.parse(r.data); } catch (e) { return { ok: false, error: 'Arquivo de backup inválido' }; }
    if (!data || data.kind !== 'mamute-backup' || !data.store) return { ok: false, error: 'Este arquivo não é um backup do Mamute OS' };
    let files = 0;
    (data.files || []).forEach((f) => {
      if (!f || typeof f.path !== 'string' || typeof f.data !== 'string') return;
      if (f.path.indexOf('/') !== 0 || f.path.indexOf('..') >= 0) return;
      try {
        FS.ensureDir(FS.dirname(f.path));
        const w = FS.write(f.path, f.data);
        if (w && w.ok) files++;
      } catch (e) {}
    });
    try { Store.setMany(data.store); Store.save(); } catch (e) {}
    return { ok: true, files: files };
  }

  /* Mamute Cloud local: copia o backup para ~/Mamute Cloud. Sem rede. */
  function syncCloud() {
    const dir = cloudDir();
    try { FS.ensureDir(dir); } catch (e) {}
    const b = exportData({ dir: dir, name: 'mamute-cloud-' + stamp() + '.json' });
    if (!b.ok) return b;
    let copied = 0;
    list().forEach((it) => {
      try {
        const dest = FS.join(dir, it.name);
        if (!FS.exists(dest)) { const c = FS.cp(it.path, dest); if (c && c.ok) copied++; }
      } catch (e) {}
    });
    try { Store.set('cloudLast', Date.now()); } catch (e) {}
    return { ok: true, dir: dir, path: b.path, files: b.files, copied: copied };
  }

  function autoRun() {
    try {
      if (!Store.get('backupAuto')) return;
      const last = Number(Store.get('lastBackup')) || 0;
      if (Date.now() - last < 20 * 3600 * 1000) return;
      const r = exportData();
      if (r && r.ok && Store.get('cloudOn')) syncCloud();
    } catch (e) {}
  }

  return { backupDir, cloudDir, exportData, exportZip, list, importData, importZip, importAny, syncCloud, autoRun, collect };
})();
