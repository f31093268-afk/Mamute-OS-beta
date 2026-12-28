/* ==========================================================================
   Mamute OS — ponte do modo desktop (ISO ao vivo)
   Carregada só na cópia do app que vai dentro do ISO (não altera o app Android).
   - Diz ao app qual é a versão do ISO e que ele roda num notebook (Linux).
   - "Atualizar" consulta a última Release do GitHub e oferece o ISO novo
     (Mamute-OS-vX.Y.Z-desktop.iso) para baixar; o download vai para ~/Downloads.
   - Na primeira abertura pula a configuração inicial (o disco é temporário).
   ========================================================================== */
(() => {
  const ISO = {
    version: '__MAMUTE_VERSION__',
    code: __MAMUTE_CODE__,
    repo: 'f31093268-afk/Mamute-OS-beta',
  };
  const N = window.Native;
  if (!N || N.__mamuteIso) return;
  N.__mamuteIso = true;
  const emit = (o) => {
    if (typeof N._emit === 'function') N._emit(o);
    else if (typeof window.__nativeEvent === 'function') window.__nativeEvent(JSON.stringify(o));
  };

  /* ---------------------------------------------------------- preferências */
  // O disco do ISO é ao vivo: toda abertura é "primeira vez". Pula o assistente
  // de configuração e vai direto para a Área de Trabalho (com a animação de boot).
  const origPrefGet = N.prefGet.bind(N);
  // Aparência escolhida no assistente inicial (tema, papel de parede, destaque):
  // a ponte mamute-shd devolve essas escolhas em /ping → info.desktop.
  window.addEventListener('mamute-linux', (ev) => {
    const d = ev && ev.detail && ev.detail.desktop;
    if (!d || typeof d !== 'object') return;
    const vals = { skin: d.skin, wallpaper: d.wallpaper, accent: d.accent };
    if (d.dark !== undefined && d.dark !== null) vals.dark = d.dark ? '1' : '';
    Object.keys(vals).forEach((k) => {
      const v = vals[k];
      if (v === undefined || v === null || v === '') return;
      const cur = origPrefGet(k, null);
      if (cur !== null && cur !== '' && cur !== 'undefined') return;   // já configurado pelo usuário
      try { if (window.Store && typeof Store.set === 'function') Store.set(k, String(v)); else origPrefSet(k, String(v)); } catch (e) {}
    });
  });
  N.prefGet = (k, d) => {
    const v = origPrefGet(k, null);
    if (k === 'store' && (v == null || v === '' || v === '{}')) {
      return JSON.stringify({ setupDone: true, firstBoot: false, passwordEnabled: false, password: '', username: 'mamute', fullName: 'Mamute' });
    }
    return (v == null || v === '') ? d : v;
  };

  /* ------------------------------------------------------------- identidade */
  N.appInfo = () => JSON.stringify({
    versionName: ISO.version,
    versionCode: ISO.code,
    package: 'br.com.abc.macsim.iso',
    repo: ISO.repo,
    canInstall: true,
    platform: 'desktop',
    iso: true,
    installed: Date.now() - 86400000,
  });
  N.canInstallPackages = () => true;
  N.deviceInfo = () => {
    const dm = Number(navigator.deviceMemory) || 8;
    const cores = Number(navigator.hardwareConcurrency) || 2;
    const ua = navigator.userAgent || '';
    const chrome = (ua.match(/Chrome\/(\d+)/) || [])[1] || '—';
    // Informações do Linux de verdade (vêm da ponte mamute-shd, quando ativa).
    const LI = (window.MamuteLinux && window.MamuteLinux.info) || null;
    const osName = (LI && LI.os) ? String(LI.os) : 'Debian GNU/Linux';
    const kver = (LI && LI.kernel) ? String(LI.kernel) : '';
    const arch = (LI && LI.arch) ? String(LI.arch) : 'x86_64';
    return JSON.stringify({
      model: 'Notebook (Mamute OS ao vivo)', manufacturer: 'Mamute', brand: 'mamute',
      device: 'mamute-iso', product: 'mamute-os-iso', hardware: arch, board: 'PC',
      android: 'Linux (' + osName + ') — ISO ao vivo', sdk: 0, patch: ISO.version,
      kernel: kver ? ('Linux ' + kver) : 'Linux',
      uptime: Date.now() % 86400000, locale: 'pt_BR',
      ramTotal: dm * 1024 ** 3, ramAvail: Math.round(dm * 1024 ** 3 * 0.5),
      cores, abi: arch, abis: [arch],
      screenW: window.screen ? screen.width : 1366, screenH: window.screen ? screen.height : 768,
      density: 1, densityDpi: 96,
      batteryLevel: 100, batteryCharging: true, batteryTemp: 30,
      webview: 'Chromium ' + chrome,
      deviceTotal: 8 * 1024 ** 3, deviceFree: 4 * 1024 ** 3,
      appData: 512 * 1024 ** 2, sandbox: 512 * 1024 ** 2,
      mamutePath: '/home/mamute/Mamute OS', mamuteSize: 0, external: false,
    });
  };

  /* -------------------------------------------------------------- atualizar */
  function cmpVer(a, b) {
    const pa = String(a || '').replace(/^v/i, '').split(/[.\-+_]/).map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '').replace(/^v/i, '').split(/[.\-+_]/).map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
      const d = (pa[i] || 0) - (pb[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }

  let lastReleaseUrl = '';
  let lastIsoSize = 0;

  N.updateCheck = () => {
    const api = 'https://api.github.com/repos/' + ISO.repo + '/releases/latest';
    let done = false;
    const fail = (msg) => {
      if (done) return; done = true;
      emit({ event: 'check', ok: false, error: msg });
    };
    const timer = setTimeout(() => fail('O GitHub não respondeu a tempo. Verifique a internet e tente de novo.'), 15000);
    fetch(api, { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((rel) => {
        clearTimeout(timer);
        if (done) return; done = true;
        const tag = rel.tag_name || '';
        const latest = String(tag).replace(/^v/i, '');
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const iso = assets.find((a) => /^Mamute-OS-.*\.iso$/i.test(a.name || '')) || null;
        const htmlUrl = rel.html_url || ('https://github.com/' + ISO.repo + '/releases/latest');
        lastReleaseUrl = htmlUrl;
        lastIsoSize = iso ? (iso.size || 0) : 0;
        const has = cmpVer(latest, ISO.version) > 0;
        emit({
          event: 'check', ok: true, hasUpdate: has,
          latestVersion: latest, latestTag: tag, currentVersion: ISO.version,
          notes: String(rel.body || '').replace(/\r/g, '').slice(0, 1400),
          publishedAt: rel.published_at || '',
          htmlUrl,
          apkUrl: iso ? iso.browser_download_url : htmlUrl,
          apkName: iso ? iso.name : ('Mamute-OS-' + tag + '-desktop.iso'),
          apkSize: iso ? iso.size : 0,
          digest: iso && iso.digest ? String(iso.digest).replace(/^sha256:/, '') : '',
        });
      })
      .catch((err) => {
        clearTimeout(timer);
        fail('Sem conexão com o GitHub agora (' + (err && err.message ? err.message : 'rede') + '). Verifique a internet e tente de novo.');
      });
  };

  // No ISO o download é feito pelo próprio navegador, para a pasta Downloads.
  N.updateDownload = (url, name) => {
    if (!url) { emit({ event: 'downloaded', ok: false, error: 'Nenhum ISO novo para baixar.' }); return; }
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = name || '';
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
      emit({ event: 'progress', downloaded: Math.round(lastIsoSize * 0.5), total: lastIsoSize });
      setTimeout(() => emit({ event: 'downloaded', ok: true, name: name || 'Mamute-OS-desktop.iso', size: lastIsoSize }), 900);
    } catch (e) {
      emit({ event: 'downloaded', ok: false, error: 'Não foi possível iniciar o download do ISO.' });
    }
  };

  // No ISO não há instalador: o download já foi entregue ao navegador e o
  // usuário grava o ISO num pendrive. O botão "Ver no GitHub" abre a Release.
  N.updateInstall = () => {
    setTimeout(() => emit({ event: 'install', ok: true }), 200);
  };
  N.openInstallSettings = () => {};
})();
