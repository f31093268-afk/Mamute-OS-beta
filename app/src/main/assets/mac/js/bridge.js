/* ==========================================================================
   Mamute — bridge.js
   Talks to the Android side (window.Native) with a browser fallback so the
   whole UI can be previewed and tested on a desktop browser.
   ========================================================================== */

function makeMockNative() {
  const KEY = 'abcmock:fs';
  let root = null;
  const load = () => {
    if (root) return;
    try { root = JSON.parse(localStorage.getItem(KEY)); } catch (e) { root = null; }
    if (!root || root.t !== 'd') { root = { t: 'd', c: {}, m: Date.now() }; save(); }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(root)); } catch (e) {} };
  const parts = (p) => String(p || '/').split('/').filter((x) => x && x !== '.');
  const node = (p) => { load(); let n = root; for (const k of parts(p)) { if (!n || n.t !== 'd' || !n.c[k]) return null; n = n.c[k]; } return n; };
  const parentOf = (p) => { const ps = parts(p); const name = ps.pop(); let n = root; for (const k of ps) { if (!n.c[k]) n.c[k] = { t: 'd', c: {}, m: Date.now() }; n = n.c[k]; } return { parent: n, name }; };
  const ok = (o = {}) => JSON.stringify(Object.assign({ ok: true }, o));
  const err = (e) => JSON.stringify({ ok: false, error: e });
  const size = (n) => n.t === 'd' ? Object.values(n.c).reduce((s, k) => s + size(k), 0) : (n.b ? Math.floor(n.b.length * 3 / 4) - (n.b.endsWith('==') ? 2 : n.b.endsWith('=') ? 1 : 0) : (n.d || '').length);
  const clone = (n) => JSON.parse(JSON.stringify(n));
  const b64enc = (str) => { const bytes = new TextEncoder().encode(String(str == null ? '' : str)); let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); };
  const b64dec = (b64) => { const bin = atob(String(b64 || '')); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return new TextDecoder().decode(bytes); };

  const M = {
    prefGet(k, d) { const v = localStorage.getItem('abcmock:pref:' + k); return v == null ? d : v; },
    prefSet(k, v) { localStorage.setItem('abcmock:pref:' + k, v); },
    prefClear() { Object.keys(localStorage).filter((k) => k.startsWith('abcmock:pref:')).forEach((k) => localStorage.removeItem(k)); },
    fsList(p) {
      const n = node(p); if (!n) return err('Não existe: ' + p); if (n.t !== 'd') return err('Não é uma pasta');
      return ok({ path: '/' + parts(p).join('/'), entries: Object.entries(n.c).map(([name, k]) => ({ name, dir: k.t === 'd', size: k.t === 'd' ? 0 : size(k), mtime: k.m || Date.now(), hidden: name.startsWith('.') })) });
    },
    fsStat(p) { const n = node(p); return ok({ exists: !!n, dir: n ? n.t === 'd' : false, size: n ? size(n) : 0, mtime: n ? (n.m || Date.now()) : 0, name: parts(p).pop() || '/' }); },
    fsRead(p) { const n = node(p); if (!n) return err('Arquivo não encontrado: ' + p); if (n.t === 'd') return err('É uma pasta'); if (n.b) return err('Arquivo binário'); return ok({ data: n.d || '', size: (n.d || '').length }); },
    fsWrite(p, c) { const { parent, name } = parentOf(p); parent.c[name] = { t: 'f', d: String(c == null ? '' : c), m: Date.now() }; save(); return ok(); },
    fsReadB64(p, maxBytes) {
      const n = node(p); if (!n) return err('Arquivo não encontrado: ' + p); if (n.t === 'd') return err('É uma pasta');
      const full = n.b ? n.b : b64enc(n.d || '');
      const total = size(n);
      const lim = maxBytes > 0 ? Math.min(Number(maxBytes), 24 * 1024 * 1024) : 24 * 1024 * 1024;
      let out = full, truncated = false;
      if (total > lim) { out = full.slice(0, Math.ceil(lim / 3) * 4); truncated = true; }
      return ok({ data: out, size: total, read: truncated ? lim : total, truncated });
    },
    fsWriteB64(p, b64) { const { parent, name } = parentOf(p); parent.c[name] = { t: 'f', b: String(b64 || '').replace(/\s+/g, ''), m: Date.now() }; save(); return ok({ size: size(parent.c[name]) }); },
    fsMkdir(p) { const n = node(p); if (n) return n.t === 'd' ? ok() : err('Já existe um arquivo com esse nome'); parentOf(p); save(); return ok(); },
    fsDelete(p) { const { parent, name } = parentOf(p); if (!parent.c[name]) return err('Não existe'); delete parent.c[name]; save(); return ok(); },
    fsMove(a, b) { const na = node(a); if (!na) return err('Não existe'); const { parent, name } = parentOf(b); parent.c[name] = na; const pa = parentOf(a); delete pa.parent.c[pa.name]; save(); return ok(); },
    fsCopy(a, b) { const na = node(a); if (!na) return err('Não existe'); const { parent, name } = parentOf(b); parent.c[name] = clone(na); save(); return ok(); },
    fsUsage(p) { const n = node(p); return ok({ size: n ? size(n) : 0 }); },
    deviceInfo() {
      return JSON.stringify({ model: 'Pixel 8 (pré-visualização)', manufacturer: 'Google', brand: 'google', device: 'shiba', product: 'shiba', hardware: 'shiba', board: 'shiba', android: '15', sdk: 35, patch: '2025-01-05', kernel: '6.1.0', uptime: Date.now() % 86400000, locale: 'pt_BR', ramTotal: 8 * 1024 ** 3, ramAvail: 4 * 1024 ** 3, cores: 8, abi: 'arm64-v8a', abis: ['arm64-v8a', 'armeabi-v7a'], screenW: 1080, screenH: 2400, density: 2.75, densityDpi: 440, batteryLevel: 86, batteryCharging: false, batteryTemp: 31.5, webview: 'Chrome/130', deviceTotal: 128 * 1024 ** 3, deviceFree: 64 * 1024 ** 3, appData: 148 * 1024 ** 2, sandbox: 24 * 1024 ** 2, mamutePath: '/Android/data/br.com.abc.macsim/files/Mamute OS', mamuteSize: 24 * 1024 ** 2, external: true });
    },
    appInfo() { return JSON.stringify({ versionName: '2.5.0', versionCode: 20, package: 'br.com.abc.macsim', repo: 'f31093268-afk/Mamute-OS-beta', canInstall: true, installed: Date.now() - 86400000 }); },
    canInstallPackages() { return true; },
    updateCheck() {
      setTimeout(() => {
        const has = localStorage.getItem('abcmock:hasUpdate') === '1';
        M._emit({ event: 'check', ok: true, hasUpdate: has, latestVersion: has ? '2.6.0' : '2.5.0', latestTag: has ? 'v2.6.0' : 'v2.5.0', currentVersion: '2.5.0', notes: has ? 'Novidades desta versão:\n• Navegador Mamute integrado, com abas, favoritos e histórico\n• Terminal Mamute repaginado, com muito mais comandos\n• Mais apps: Adesivos, Compras, Hábitos, Pomodoro, Diário, Finanças, Senhas, Livros, Jogos e mais' : '', apkUrl: 'mock://update.apk', apkName: has ? 'Mamute-v2.6.0.apk' : 'Mamute-v2.5.0.apk', apkSize: 19000000, htmlUrl: 'https://github.com/f31093268-afk/Mamute-OS-beta/releases' });
      }, 700);
    },
    updateDownload(url, name, digest) {
      let d = 0; const total = 18300000;
      const t = setInterval(() => {
        d += total / 14;
        if (d >= total) { clearInterval(t); M._emit({ event: 'downloaded', ok: true, name: name || 'update.apk', size: total }); }
        else M._emit({ event: 'progress', downloaded: d, total });
      }, 220);
    },
    updateInstall(name) { setTimeout(() => M._emit({ event: 'install', ok: true }), 250); },
    openInstallSettings() {},
    openUrl(u) { window.open(u, '_blank'); },
    openPlayStore(pkg) { window.open('https://play.google.com/store/apps/details?id=' + pkg, '_blank'); },
    defaultBrowser() { return 'Chrome (pré-visualização)'; },
    fsUri(path) { return ''; },
    importFile(mime, dest, kind) {
      setTimeout(() => M._emit({ event: 'import', ok: false, error: 'A importação real acontece no app Android.', kind: kind || '' }), 80);
    },
    aiRequest(id, url, headers, body) {
      setTimeout(() => {
        const canned = localStorage.getItem('abcmock:aiResponse') || '{"say":"Pronto.","actions":[]}';
        M._emit({ event: 'ai', id, ok: true, status: 200, body: JSON.stringify({ choices: [{ message: { content: canned } }] }) });
      }, 300);
    },
    captureScreen(id) { setTimeout(() => M._emit({ event: 'capture', id, ok: false, error: 'Prévia no navegador' }), 60); },
    setBackIntercept() {},
    /* Security Mamute (prévia no navegador): lista fictícia + firewall simulado. */
    _fw: { running: false, blocked: [] },
    securityApps() {
      return JSON.stringify({ ok: true, preview: true, apps: [
        { pkg: 'com.whatsapp', label: 'WhatsApp', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'READ_CONTACTS', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS'] },
        { pkg: 'com.android.chrome', label: 'Chrome', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'] },
        { pkg: 'com.instagram.android', label: 'Instagram', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'READ_CONTACTS', 'ACCESS_FINE_LOCATION', 'READ_EXTERNAL_STORAGE', 'POST_NOTIFICATIONS'] },
        { pkg: 'com.google.android.gm', label: 'Gmail', system: false, perms: ['INTERNET', 'READ_CONTACTS', 'POST_NOTIFICATIONS'] },
        { pkg: 'org.telegram.messenger', label: 'Telegram', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'READ_CONTACTS', 'POST_NOTIFICATIONS'] },
        { pkg: 'com.zhiliaoapp.musically', label: 'TikTok', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'READ_CONTACTS', 'ACCESS_FINE_LOCATION', 'READ_PHONE_STATE'] },
        { pkg: 'com.spotify.music', label: 'Spotify', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'READ_EXTERNAL_STORAGE', 'POST_NOTIFICATIONS'] },
        { pkg: 'com.facebook.katana', label: 'Facebook', system: false, perms: ['INTERNET', 'RECORD_AUDIO', 'CAMERA', 'READ_CONTACTS', 'ACCESS_FINE_LOCATION', 'READ_CALL_LOG'] },
        { pkg: 'com.android.camera2', label: 'Câmera', system: true, perms: ['CAMERA', 'RECORD_AUDIO', 'ACCESS_FINE_LOCATION', 'READ_EXTERNAL_STORAGE'] },
        { pkg: 'com.android.settings', label: 'Configurações', system: true, perms: ['ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS'] },
      ] });
    },
    firewallStart(csv) {
      const pk = String(csv || '').split(',').filter(Boolean);
      setTimeout(() => {
        if (!pk.length) { M._emit({ event: 'firewall', state: 'off', running: false, blocked: [] }); return; }
        M._fw = { running: true, blocked: pk };
        M._emit({ event: 'firewall', state: 'on', running: true, blocked: pk, preview: true });
      }, 120);
    },
    firewallStop() {
      M._fw = { running: false, blocked: [] };
      setTimeout(() => M._emit({ event: 'firewall', state: 'off', running: false, blocked: [] }), 40);
    },
    firewallStatus() { return JSON.stringify({ running: M._fw.running, blocked: M._fw.blocked, preview: true }); },
    androidNotifs() { return JSON.stringify({ ok: true, enabled: !!M._notifAccess, list: M._notifAccess ? [{ pkg: 'com.whatsapp', app: 'WhatsApp', title: 'Prévia', text: 'Notificação de exemplo na prévia do navegador', at: Date.now() }] : [], preview: true }); },
    androidNotifsClear() {},
    openNotifAccess() { M._notifAccess = true; setTimeout(() => M._emit({ event: 'androidNotifAccess', enabled: true }), 80); },
    /* v2.1.0 — prévia no navegador: o navegador integrado, o Bluetooth e o Wi-Fi de verdade rodam no app Android. */
    isAndroid() { return false; },
    openInAppBrowser(u) { window.open(u, '_blank'); },
    downloadUrl(id, url, name) { setTimeout(() => M._emit({ event: 'download', id: id, state: 'error', error: 'No app Android o download é real e salva em Downloads; na prévia do navegador abra o link no computador.' }), 80); },
    wifiInfo() { return null; },
    bluetoothStatus() { return null; },
    bluetoothPaired() { return '[]'; },
    bluetoothScan() { setTimeout(() => M._emit({ event: 'bluetooth', type: 'scan', ok: false, error: 'O Bluetooth de verdade funciona no app Android.', devices: [] }), 120); },
    bluetoothEnable() {},
    openWifiSettings() {},
    openBluetoothSettings() {},
    /* v2.2.0 — voz e lanterna: no app Android usam o TTS e o flash de verdade. */
    speak(text, rate) { setTimeout(() => M._emit({ event: 'speak', ok: true, preview: true, text: String(text || '').slice(0, 60) }), 40); },
    stopSpeak() { setTimeout(() => M._emit({ event: 'speak', ok: true, stopped: true }), 20); },
    torch(on) { return JSON.stringify({ ok: true, on: !!on, preview: true }); },
    hasTorch() { return 'true'; },
    /* v2.2.0 — Linux Mamute (PRoot + Alpine): no Android roda o Alpine de verdade; na prévia simulamos o básico. */
    linuxPing() { return JSON.stringify({ ok: true, android: false, supported: true, abi: 'arm64-v8a', arch: 'aarch64', os: 'Alpine Linux 3.25.1', kernel: 'prévia', shell: '/bin/sh', installed: M._lxInstalled, proot: false, size: M._lxInstalled ? 14500000 : 0, free: 0, root: '/Mamute OS/Linux/arm64-v8a/rootfs' }); },
    linuxSetup(id) { setTimeout(() => { M._lxInstalled = true; M._emit({ event: 'linux', type: 'setup', id: id, result: { ok: true, installed: true, abi: 'arm64-v8a', arch: 'aarch64', os: 'Alpine Linux 3.25.1', ms: 1800, files: 84, bytes: 13000000, size: 14500000, free: 0, preview: true } }); }, 700); },
    linuxRun(id, cmd, cwd) {
      const wd0 = cwd || '/root';
      const one = (c, wd) => {
        const R = (out, code, newCwd) => ({ ok: true, out: out, code: code || 0, cwd: newCwd || wd, ms: 40, timedOut: false, preview: true });
        if (/cat\s+\/etc\/os-release/.test(c)) return R('NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.25.1\nPRETTY_NAME="Alpine Linux v3.25"\nHOME_URL="https://alpinelinux.org/"\nBUG_REPORT_URL="https://gitlab.alpinelinux.org/alpine/aports/-/issues"');
        if (/uname\s+-a/.test(c)) return R('Linux mamute 6.1.0-mamute #1 SMP PREEMPT aarch64 Linux (prévia no navegador)');
        if (/apk\s+--version/.test(c)) return R('apk-tools 3.0.12-r0, compiled for aarch64.');
        if (/^ls\s+\/home\/mamute/.test(c)) return R('total 0\ndrwxr-xr-x    2 root     root             0 Jan  1 00:00 .\n(na prévia a pasta “Mamute OS/Linux” do Arquivos aparece aqui)');
        if (/^ls\s+-la\s+\/home\/mamute/.test(c)) return R('total 0\ndrwxr-xr-x    2 root     root             0 Jan  1 00:00 .');
        if (/^ls(\s+-la)?\s*\/?\s*$/.test(c)) return R('bin\ndev\netc\nhome\nlib\nmedia\nmnt\nopt\nproc\nroot\nrun\nsbin\nsys\ntmp\nusr\nvar');
        if (/^free/.test(c)) return R('              total        used        free      shared  buff/cache   available\nMem:        3800000     1200000     2100000       20000      500000     2300000\nSwap:             0           0           0');
        if (/^df/.test(c)) return R('Filesystem           1K-blocks      Used Available Use% Mounted on\n/dev/block/dm-4        15000000   5000000  10000000  33% /\ntmpfs                  1900000         0   1900000   0% /tmp');
        if (/^pwd\s*$/.test(c)) return R(wd);
        if (/^whoami\s*$/.test(c)) return R('root');
        if (/^id\s*$/.test(c)) return R('uid=0(root) gid=0(root) groups=0(root)');
        if (/^echo\s+/.test(c)) return R(c.replace(/^echo\s+/, '').replace(/^["']|["']$/g, ''));
        if (/^cd\s+(\S+)/.test(c)) { let d = c.match(/^cd\s+(\S+)/)[1]; if (d === '/home/mamute' || d === '~/mamute') d = '/home/mamute'; else if (d === '~' || d === '/root') d = '/root'; else if (d[0] !== '/') d = (wd === '/' ? '' : wd) + '/' + d; return R('', 0, d); }
        return R('sh: ' + c.split(/\s+/)[0] + ': not found\n(prévia no navegador: no app Android quem responde é o Alpine Linux de verdade)', 127);
      };
      const out = [];
      let cur = wd0, code = 0;
      String(cmd || '').split(';').forEach((part) => {
        let c = part.trim();
        if (!c) return;
        let head = 0;
        const m = c.match(/^(.*?)\s*\|\s*head\s+-n?\s*(\d+)\s*$/);
        if (m) { c = m[1].trim(); head = parseInt(m[2], 10) || 0; }
        const r = one(c, cur);
        if (r.cwd) cur = r.cwd;
        code = r.code;
        let o = r.out;
        if (head > 0) o = o.split('\n').slice(0, head).join('\n');
        if (o) out.push(o);
      });
      const res = { ok: true, out: out.join('\n'), code: code, cwd: cur, ms: 40, timedOut: false, preview: true };
      setTimeout(() => M._emit({ event: 'linux', type: 'run', id: id, result: res }), 60);
    },
    _lxInstalled: false,
    _emit(o) { if (window.__nativeEvent) window.__nativeEvent(JSON.stringify(o)); },
  };
  return M;
}

if (!window.Native) window.Native = makeMockNative();

window.__nativeEvent = function (json) {
  try { Bus.emit('native', JSON.parse(json)); } catch (e) { console.error('nativeEvent', e); }
};
window.__onResume = function () { Bus.emit('resume'); };

const Native = {
  raw: window.Native,
  _json(v, fallback) {
    try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return fallback; }
  },
  prefGet(k, d) { try { const v = window.Native.prefGet(k, d == null ? '' : String(d)); return v == null || v === '' ? d : v; } catch (e) { return d; } },
  prefSet(k, v) { try { window.Native.prefSet(k, String(v)); } catch (e) {} },
  prefClear() { try { window.Native.prefClear(); } catch (e) {} },

  fsList(path) { return this._json(window.Native.fsList(path), { ok: false, error: 'ponte indisponível' }); },
  fsStat(path) { return this._json(window.Native.fsStat(path), { ok: false, error: 'ponte indisponível' }); },
  fsRead(path) { return this._json(window.Native.fsRead(path), { ok: false, error: 'ponte indisponível' }); },
  fsWrite(path, c) { return this._json(window.Native.fsWrite(path, c), { ok: false, error: 'ponte indisponível' }); },
  fsReadB64(path, maxBytes) { try { return this._json(window.Native.fsReadB64(path, maxBytes || 0), { ok: false, error: 'ponte indisponível' }); } catch (e) { return { ok: false, error: 'ponte indisponível' }; } },
  fsWriteB64(path, b64) { try { return this._json(window.Native.fsWriteB64(path, b64), { ok: false, error: 'ponte indisponível' }); } catch (e) { return { ok: false, error: 'ponte indisponível' }; } },
  fsMkdir(path) { return this._json(window.Native.fsMkdir(path), { ok: false, error: 'ponte indisponível' }); },
  fsDelete(path) { return this._json(window.Native.fsDelete(path), { ok: false, error: 'ponte indisponível' }); },
  fsMove(a, b) { return this._json(window.Native.fsMove(a, b), { ok: false, error: 'ponte indisponível' }); },
  fsCopy(a, b) { return this._json(window.Native.fsCopy(a, b), { ok: false, error: 'ponte indisponível' }); },
  fsUsage(path) { return this._json(window.Native.fsUsage(path), { ok: false, error: 'ponte indisponível' }); },

  deviceInfo() { return this._json(window.Native.deviceInfo(), {}); },
  appInfo() { return this._json(window.Native.appInfo(), { versionName: '2.5.0', versionCode: 20, repo: 'f31093268-afk/Mamute-OS-beta' }); },
  canInstallPackages() { try { return !!window.Native.canInstallPackages(); } catch (e) { return true; } },

  updateCheck() { try { window.Native.updateCheck(); } catch (e) { Bus.emit('native', { event: 'check', ok: false, error: 'Não foi possível iniciar a verificação.' }); } },
  updateDownload(url, name, digest) { try { window.Native.updateDownload(url, name, digest || ''); } catch (e) { Bus.emit('native', { event: 'downloaded', ok: false, error: 'Não foi possível iniciar o download.' }); } },
  updateInstall(name) { try { window.Native.updateInstall(name); } catch (e) { Bus.emit('native', { event: 'install', ok: false, error: 'Não foi possível abrir o instalador.' }); } },
  openInstallSettings() { try { window.Native.openInstallSettings(); } catch (e) {} },
  openUrl(u) { try { window.Native.openUrl(u); } catch (e) {} },
  openPlayStore(pkg) { try { window.Native.openPlayStore(pkg); } catch (e) {} },
  defaultBrowser() { try { return window.Native.defaultBrowser() || 'Navegador do Android'; } catch (e) { return 'Navegador do Android'; } },
  fsUri(path) { try { return window.Native.fsUri(path) || ''; } catch (e) { return ''; } },
  importFile(mime, dest, kind) { try { window.Native.importFile(mime, dest, kind); } catch (e) { Bus.emit('native', { event: 'import', ok: false, error: 'Seletor indisponível' }); } },
  aiRequest(id, url, headers, body) { try { window.Native.aiRequest(id, url, JSON.stringify(headers || {}), body || ''); } catch (e) { Bus.emit('native', { event: 'ai', id, ok: false, error: 'Ponte de IA indisponível' }); } },
  captureScreen(id) { try { window.Native.captureScreen(id); } catch (e) { Bus.emit('native', { event: 'capture', id, ok: false, error: 'Captura indisponível' }); } },
  setBackIntercept(on) { try { window.Native.setBackIntercept(!!on); } catch (e) {} },
  /* 1.4.0: 'landscape' (padrão, paisagem travada) ou 'sensor' (retrato opcional ligado nos Ajustes). */
  /* Notificações do Android (1.4.0) */
  androidNotifs() { try { return this._json(window.Native.androidNotifs(), { ok: false, enabled: false, list: [] }); } catch (e) { return { ok: false, enabled: false, list: [] }; } },
  androidNotifsClear() { try { if (window.Native.androidNotifsClear) window.Native.androidNotifsClear(); } catch (e) {} },
  openNotifAccess() { try { if (window.Native.openNotifAccess) window.Native.openNotifAccess(); } catch (e) {} },
  /* Security Mamute (1.4.0) */
  securityApps() { try { return this._json(window.Native.securityApps(), { ok: false, apps: [] }); } catch (e) { return { ok: false, apps: [] }; } },
  firewallStart(csv) { try { if (window.Native.firewallStart) window.Native.firewallStart(String(csv || '')); } catch (e) {} },
  firewallStop() { try { if (window.Native.firewallStop) window.Native.firewallStop(); } catch (e) {} },
  firewallStatus() { try { return this._json(window.Native.firewallStatus(), { running: false, blocked: [] }); } catch (e) { return { running: false, blocked: [] }; } },
  /* v2.1.0 — Navegador integrado (BrowserActivity no Android), downloads reais e rádios do aparelho */
  isAndroid() { try { return !!(window.Native.isAndroid && window.Native.isAndroid()); } catch (e) { return false; } },
  openInAppBrowser(u) { try { if (window.Native.openInAppBrowser) { window.Native.openInAppBrowser(String(u || '')); return true; } } catch (e) {} try { this.openUrl(u); return true; } catch (e2) {} return false; },
  downloadUrl(id, url, name) { try { if (window.Native.downloadUrl) { window.Native.downloadUrl(String(id || ''), String(url || ''), String(name || '')); return true; } } catch (e) {} return false; },
  wifiInfo() { try { return window.Native.wifiInfo ? this._json(window.Native.wifiInfo(), null) : null; } catch (e) { return null; } },
  bluetoothStatus() { try { return window.Native.bluetoothStatus ? this._json(window.Native.bluetoothStatus(), null) : null; } catch (e) { return null; } },
  bluetoothPaired() { try { return window.Native.bluetoothPaired ? this._json(window.Native.bluetoothPaired(), []) : []; } catch (e) { return []; } },
  bluetoothScan() { try { if (window.Native.bluetoothScan) window.Native.bluetoothScan(); } catch (e) { Bus.emit('native', { event: 'bluetooth', type: 'scan', ok: false, error: 'Bluetooth indisponível', devices: [] }); } },
  bluetoothEnable() { try { if (window.Native.bluetoothEnable) window.Native.bluetoothEnable(); } catch (e) {} },
  openWifiSettings() { try { if (window.Native.openWifiSettings) window.Native.openWifiSettings(); } catch (e) {} },
  openBluetoothSettings() { try { if (window.Native.openBluetoothSettings) window.Native.openBluetoothSettings(); } catch (e) {} },
  setOrientation(mode) {
    try { this._orientation = mode; window.Native.setOrientation(mode); }
    catch (e) { try { window.__orientation = mode; } catch (e2) {} }
  },
  /* v2.2.0 — voz (TTS do aparelho) e lanterna (flash traseiro) */
  speak(text, rate) { try { if (window.Native.speak) window.Native.speak(String(text == null ? '' : text), Number(rate) || 1); } catch (e) {} },
  stopSpeak() { try { if (window.Native.stopSpeak) window.Native.stopSpeak(); } catch (e) {} },
  torch(on) {
    try {
      if (!window.Native.torch) return { ok: false, error: 'Lanterna indisponível neste aparelho' };
      return this._json(window.Native.torch(!!on), { ok: false, error: 'Lanterna indisponível neste aparelho' });
    } catch (e) { return { ok: false, error: 'Lanterna indisponível neste aparelho' }; }
  },
  hasTorch() { try { return window.Native.hasTorch ? String(window.Native.hasTorch()) === 'true' : false; } catch (e) { return false; } },
  /* v2.2.0 — Linux Mamute (PRoot + Alpine). ping devolve objeto; setup/run avisam por evento 'linux'. */
  linuxPing() {
    try { return this._json(window.Native.linuxPing ? window.Native.linuxPing() : null, { ok: false, supported: false, installed: false, error: 'Linux indisponível neste aparelho' }); }
    catch (e) { return { ok: false, supported: false, installed: false, error: String(e) }; }
  },
  linuxSetup(id) { try { if (window.Native.linuxSetup) { window.Native.linuxSetup(String(id)); return true; } } catch (e) {} return false; },
  linuxRun(id, cmd, cwd) { try { if (window.Native.linuxRun) { window.Native.linuxRun(String(id), String(cmd), String(cwd || '/root')); return true; } } catch (e) {} return false; },
};

/* ------------------------------------------------------------------ Store */

const ACCENTS = {
  blue: { name: 'Azul', hex: '#0A84FF', hi: '#409CFF' },
  purple: { name: 'Roxo', hex: '#BF5AF2', hi: '#D48BFA' },
  pink: { name: 'Rosa', hex: '#FF375F', hi: '#FF6482' },
  red: { name: 'Vermelho', hex: '#FF453A', hi: '#FF6961' },
  orange: { name: 'Laranja', hex: '#FF9F0A', hi: '#FFB340' },
  yellow: { name: 'Amarelo', hex: '#FFD60A', hi: '#FFE14D' },
  green: { name: 'Verde', hex: '#30D158', hi: '#5CDC7B' },
  graphite: { name: 'Grafite', hex: '#8E8E93', hi: '#AEAEB2' },
  cyan: { name: 'Ciano', hex: '#32ADE6', hi: '#64D2FF' },
  indigo: { name: 'Índigo', hex: '#5E5CE6', hi: '#7D7AFF' },
  mint: { name: 'Menta', hex: '#00C7BE', hi: '#3FE0D0' },
};

const Store = {
  defaults: {
    username: 'usuario',
    fullName: 'Usuário',
    password: '',
    passwordEnabled: false,
    avatar: 0,
    wallpaper: 'futuro',
    dark: true,
    accent: 'blue',
    dockSize: 50,
    dockMag: true,
    updateAuto: true,
    macName: 'MacBook Pro',
    macModel: '14 polegadas, 2024',
    chip: 'Mamute M4',
    memory: '16 GB',
    storage: '512 GB',
    serial: '',
    brightness: 85,
    volume: 65,
    wifi: true,
    bluetooth: true,
    airdrop: true,
    firstBoot: true,
    setupDone: false,
    widgets: true,
    aiProvider: 'demo',
    aiModel: '',
    aiKey: '',
    aiBaseUrl: '',
    aiMode: 'dry',
    aiConsent: false,
    driveAllowed: false,
    lastUpdateCheck: 0,
    terminalHistory: '[]',
    // --- 1.4.0: interface, foco, privacidade e perfis ---
    uiScale: 100,
    uiDensity: 'comfortable',
    fontScale: 100,
    iconScale: 100,
    dockGap: 0,
    dockAutoHide: false,
    highContrast: false,
    reduceMotion: false,
    eco: false,
    dnd: false,
    accentCustom: '',
    appZoom: {},
    recent: [],
    notifHistory: [],
    profiles: [],
    backupAuto: false,
    cloudOn: false,
    cloudFolder: '',
    cloudLast: 0,
    // --- 1.4.0: tema Mamute, retrato opcional, ícones do Dock, clima e segurança ---
    skin: 'futuro',
    ui20: true,
    allowPortrait: false,
    dockIco: 'color',
    weatherCity: null,
    weather: null,
    vault: null,
    // --- 2.1.0: navegador integrado, modos e protetor de tela ---
    linkMode: 'integrado',
    focusMode: false,
    kidMode: false,
    kidPin: '',
    screensaver: 0,
  },
  data: {},
  _saveTimer: null,
  load() {
    let saved = {};
    try { saved = JSON.parse(Native.prefGet('store', '{}')) || {}; } catch (e) { saved = {}; }
    this.data = Object.assign({}, this.defaults, saved);
    // Antes desta preferência existir, toda instalação persistida usava senha.
    // Não sobrescreva decisões explícitas nem a senha já guardada.
    if (Object.keys(saved).length) {
      if (!Object.prototype.hasOwnProperty.call(saved, 'password')) this.data.password = '1234';
      if (!Object.prototype.hasOwnProperty.call(saved, 'passwordEnabled')) this.data.passwordEnabled = true;
      // Quem já usava o Mamute antes da configuração inicial já tem perfil: não repetir o assistente.
      if (!Object.prototype.hasOwnProperty.call(saved, 'setupDone')) this.data.setupDone = true;
    }
    // 2.0: a tela inicial futurista (tema Futuro, papel de parede Futuro Mamute e tema escuro) vira o
    // padrão também para quem atualiza de uma versão anterior — uma vez só; depois vale a escolha da pessoa.
    if (Object.keys(saved).length && !saved.ui20) {
      this.data.skin = 'futuro';
      this.data.dark = true;
      this.data.wallpaper = 'futuro';
      this.data.ui20 = true;
      this.save();
    }
    if (!this.data.serial) {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
      let s = 'C02';
      for (let i = 0; i < 9; i++) s += chars[Math.floor(Math.random() * chars.length)];
      this.data.serial = s;
      this.save();
    }
  },
  get(k) { return this.data[k]; },
  set(k, v) {
    this.data[k] = v;
    this._scheduleSave();
    Bus.emit('store', { key: k, value: v });
  },
  setMany(obj) {
    Object.assign(this.data, obj);
    this._scheduleSave();
    Object.keys(obj).forEach((k) => Bus.emit('store', { key: k, value: obj[k] }));
  },
  addRecent(path) {
    if (!path || typeof path !== 'string') return;
    const cur = Array.isArray(this.data.recent) ? this.data.recent.slice() : [];
    const next = [path].concat(cur.filter((p) => p !== path)).slice(0, 12);
    this.set('recent', next);
  },
  _scheduleSave() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this.save(), 120);
  },
  save() {
    clearTimeout(this._saveTimer);
    try { Native.prefSet('store', JSON.stringify(this.data)); } catch (e) {}
  },
  reset() {
    Native.prefClear();
    try { localStorage.removeItem('abcmock:pref:store'); } catch (e) {}
    this.data = Object.assign({}, this.defaults);
  },
};

/* v2.1.0: abre links no Navegador Mamute (ou no navegador externo, conforme Ajustes → Navegador). */
window.openWeb = function (url, opts) {
  try { if (window.Desktop && typeof window.Desktop.openLink === 'function') return window.Desktop.openLink(url, opts || {}); } catch (e) {}
  try { Native.openUrl(url); } catch (e) {}
};
