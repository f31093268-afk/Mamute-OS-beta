/* ==========================================================================
   Mamute — apps/update.js
   Atualizações Mamute: verifica a versão mais recente publicada no
   GitHub (repositório do app), baixa o APK e abre o instalador do Android.
   O app nunca envia dados do usuário — só faz o download do APK oficial.
   ========================================================================== */
const UpdateManager = (() => {
  const info0 = Native.appInfo() || {};
  const st = {
    checking: false, checked: false,
    hasUpdate: false, latestVersion: '', latestTag: '', notes: '', publishedAt: '', htmlUrl: '',
    apkUrl: '', apkName: '', apkSize: 0, digest: '',
    downloading: false, progress: 0, downloadedBytes: 0, totalBytes: 0,
    downloaded: false, downloadedName: '', downloadedVersion: '',
    installing: false, installerOpened: false, needPermission: false,
    error: '', apkMissing: false, errorStage: '',
    lastCheck: Number(Store.get('lastUpdateCheck')) || 0,
    current: { versionName: info0.versionName || '1.0.0', versionCode: info0.versionCode || 1, repo: info0.repo || 'f31093268-afk/Mamute-OS-beta' },
  };
  const subs = new Set();
  let notifiedVersion = null;
  let notifDismiss = null;
  /* a notificação some sozinha quando a janela de Atualização ganha foco */
  Bus.on('wm:focus', (win) => {
    if (win && win.def && win.def.id === 'update' && notifDismiss) { notifDismiss(); notifDismiss = null; }
  });

  function snapshot() { return Object.assign({}, st); }
  function plainText(v) {
    let t = String(v == null ? '' : v);
    t = t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');
    t = t.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|div|h[1-6])>/gi, '\n').replace(/<[^>]+>/g, ' ');
    const ta = document.createElement('textarea'); ta.innerHTML = t; t = ta.value;
    t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#>*`_~]/g, '').replace(/[ \t]+/g, ' ');
    return t.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12).join('\n').slice(0, 900);
  }
  let checkTimer = null;
  function clearApk() { st.apkUrl=''; st.apkName=''; st.apkSize=0; st.digest=''; st.apkMissing=false; }
  function notify() {
    const snap = snapshot();
    subs.forEach((fn) => { try { fn(snap); } catch (e) { console.error('update sub', e); } });
    Bus.emit('update', snap);
  }

  Bus.on('native', (ev) => {
    if (!ev || !ev.event) return;
    if (ev.event === 'check') {
      st.checking = false; if (checkTimer) { clearTimeout(checkTimer); checkTimer = null; }
      if (ev.ok) {
        st.error = '';
        st.latestVersion = ev.latestVersion || '';
        st.latestTag = ev.latestTag || '';
        st.notes = plainText(ev.notes); st.checked = true; st.lastCheck = Date.now(); Store.set('lastUpdateCheck', st.lastCheck);
        st.publishedAt = ev.publishedAt || '';
        st.htmlUrl = ev.htmlUrl || '';
        st.hasUpdate = !!ev.hasUpdate;
        clearApk(); st.apkUrl = ev.apkUrl || ''; st.apkName = ev.apkUrl ? (ev.apkName || 'update.apk') : ''; st.apkSize = ev.apkSize || 0; st.digest = ev.digest || ''; st.apkMissing = !!ev.apkMissing || (st.hasUpdate && !st.apkUrl); if (st.apkMissing) { st.errorStage='check'; st.error='A versão nova foi publicada, mas o APK ainda não está na release. Tente novamente mais tarde.'; }
        if (!st.hasUpdate) { st.downloaded = false; st.downloadedName = ''; }
        else if (st.downloadedVersion !== st.latestVersion) { st.downloaded = false; st.downloadedName = ''; st.installerOpened = false; }
        const fw = window.WM && WM.focused ? WM.focused() : null;
        const updateFocused = !!(fw && fw.def && fw.def.id === 'update');
        if (st.hasUpdate && st.apkUrl && notifiedVersion !== st.latestVersion && !updateFocused) {
          notifiedVersion = st.latestVersion;
          if (notifDismiss) notifDismiss();
          notifDismiss = UI.notify({
            title: 'Atualização disponível',
            text: `Mamute ${st.latestVersion} está pronta para baixar e instalar.`,
            icon: Icons.app('update'),
            actionLabel: 'Ver',
            onAction: () => WM.open('update'),
            timeout: 9000,
          });
        }
      } else {
        st.errorStage='check'; st.error = plainText(ev.error) || 'Não foi possível verificar as atualizações. Toque em Tentar novamente.';
      }
      notify();
    } else if (ev.event === 'progress') {
      st.downloadedBytes = ev.downloaded || 0;
      st.totalBytes = ev.total || st.apkSize || 0;
      st.progress = st.totalBytes ? U.clamp(st.downloadedBytes / st.totalBytes, 0, 1) : 0;
      notify();
    } else if (ev.event === 'downloaded') {
      st.downloading = false;
      if (ev.ok) {
        st.downloaded = true; st.downloadedName = ev.name || st.apkName; st.downloadedVersion = st.latestVersion;
        st.progress = 1; st.error = ''; st.installing = true;
        notify();
        Native.updateInstall(st.downloadedName);
      } else {
        st.errorStage='download'; st.error = plainText(ev.error) || 'Falha no download. Toque em Tentar novamente.';
        notify();
      }
    } else if (ev.event === 'install') {
      st.installing = false;
      if (ev.ok) { st.installerOpened = true; st.needPermission = false; st.error = ''; }
      else { st.needPermission = !!ev.needPermission; st.errorStage='install'; st.error = plainText(ev.error) || 'Não foi possível abrir o instalador.'; }
      notify();
    }
  });

  Bus.on('resume', () => {
    if (st.needPermission && Native.canInstallPackages()) {
      st.needPermission = false; st.error = '';
      install();
    }
  });

  function check(silent) {
    if (st.checking || st.downloading) return;
    st.checking = true; clearApk();
    if (!silent) st.error = '';
    notify();
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = setTimeout(() => { if (st.checking) { st.checking=false; st.errorStage='check'; st.error='A verificação demorou demais. Confira a internet e toque em Tentar novamente.'; notify(); } }, 60000);
    Native.updateCheck();
  }

  function download() {
    if (st.downloading) return;
    if (!st.hasUpdate || !st.apkUrl) { st.apkMissing = !!st.hasUpdate; st.errorStage='check'; st.error='O APK da versão nova ainda não está publicado. Toque em Tentar novamente mais tarde.'; notify(); return; }
    if (!Native.canInstallPackages()) {
      st.needPermission = true;
      st.error = 'Permita "Instalar apps desconhecidos" para o Mamute e tente novamente.';
      notify();
      return;
    }
    st.downloading = true; st.progress = 0; st.downloadedBytes = 0; st.totalBytes = st.apkSize || 0;
    st.downloaded = false; st.installerOpened = false; st.error = '';
    notify();
    Native.updateDownload(st.apkUrl, st.apkName, st.digest);
  }

  function install() {
    if (!st.downloadedName) { download(); return; }
    st.installing = true;
    notify();
    Native.updateInstall(st.downloadedName);
  }

  function primaryAction() {
    if (st.needPermission) return 'permission';
    if (st.downloading || st.checking) return 'busy';
    if (st.error && st.errorStage === 'check') return 'check';
    if (st.hasUpdate && st.apkUrl && !st.downloaded) return 'download';
    if (st.downloaded && !st.installerOpened) return 'install';
    return 'check';
  }

  function autoCheck() {
    if (!Store.get('updateAuto')) return;
    const since = Date.now() - st.lastCheck;
    if (st.lastCheck && since < 6 * 3600 * 1000) return;
    setTimeout(() => {
      if (st.checking || st.downloading) return;
      if (Date.now() - st.lastCheck < 60000) return;
      check(true);
    }, 2500);
  }

  return {
    state: st, snapshot, subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
    check, download, install, primaryAction, autoCheck, notify,
    get repoUrl() { return 'https://github.com/' + st.current.repo + '/releases'; },
  };
})();

/* ---------------------------------------------------------------- pane UI */
window.UpdatePane = {
  mount(container) {
    let destroyed = false;
    let unsub = null;

    function btnHtml(kind, st) {
      if (kind === 'permission') return `${Icons.sym('shield')}Permitir instalação`;
      if (kind === 'busy') return `<span class="spinner" style="width:14px;height:14px;border-width:2px;border-top-color:#fff"></span>${st.downloading ? 'Baixando…' : 'Verificando…'}`;
      if (kind === 'download') return `${Icons.sym('download')}Baixar e Instalar`;
      if (kind === 'install') return `${Icons.sym('arrowUpRight')}Abrir Instalador`;
      return `${Icons.sym('refresh')}${st.error ? 'Tentar novamente' : 'Verificar Atualizações'}`;
    }

    function render(st) {
      if (destroyed) return;
      const cur = st.current;
      const kind = UpdateManager.primaryAction();
      let card = '';
      if (st.checking && !st.downloading) {
        card = `<div class="up-state"><div class="up-s-ico"><span class="spinner"></span></div><div><div class="up-s-title">Verificando atualizações…</div><div class="up-s-sub">Consultando a versão mais recente publicada no GitHub.</div></div></div>`;
      } else if (st.downloading) {
        const pct = Math.round((st.progress || 0) * 100);
        card = `<div class="up-state new"><div class="up-s-ico">${Icons.sym('download')}</div><div><div class="up-s-title">Baixando Mamute ${U.esc(st.latestVersion)}…</div><div class="up-s-sub">${U.fmtBytes(st.downloadedBytes)} de ${U.fmtBytes(st.totalBytes || st.apkSize)}</div></div></div>
          <div class="up-progress"><div class="pp-top"><span>Download do APK</span><span>${pct}%</span></div><div class="pp-bar"><div class="pp-fill" style="width:${pct}%"></div></div></div>`;
      } else if (st.error) { card = `<div class="up-state err"><div class="up-s-ico">${Icons.sym('xCircle')}</div><div><div class="up-s-title">${st.apkMissing ? 'APK ainda não publicado' : (st.needPermission ? 'Permissão necessária' : 'Não foi possível concluir')}</div><div class="up-s-sub">${U.esc(st.error)}</div></div></div>`; } else if (st.hasUpdate && !st.downloaded) {
        card = `<div class="up-state new"><div class="up-s-ico">${Icons.sym('downloadCircle')}</div><div><div class="up-s-title">Atualização disponível: ${U.esc(st.latestVersion)}</div><div class="up-s-sub">Você tem a versão ${U.esc(cur.versionName)} (build ${U.esc(cur.versionCode)})${st.apkSize ? ' · ' + U.fmtBytes(st.apkSize) : ''}${st.publishedAt ? ' · publicada em ' + U.esc(String(st.publishedAt).slice(0, 10).split('-').reverse().join('/')) : ''}</div></div></div>
          ${st.notes ? `<div class="up-notes">${U.esc(st.notes)}</div>` : ''}`;
      } else if (st.downloaded && (st.installing || st.installerOpened)) {
        const ok = st.installerOpened;
        card = `<div class="up-state ${ok ? 'ok' : 'new'}"><div class="up-s-ico">${ok ? Icons.sym('checkCircle') : '<span class="spinner" style="border-top-color:#fff"></span>'}</div><div><div class="up-s-title">${ok ? 'Instalador aberto' : 'Abrindo o instalador…'}</div><div class="up-s-sub">${ok ? 'Confirme tocando em <b>Instalar</b> na tela do Android. O Mamute será atualizado e seus dados continuam guardados.' : 'O Android vai pedir sua confirmação para instalar a nova versão.'}</div></div></div>`;
      } else if (st.error) {
        card = `<div class="up-state err"><div class="up-s-ico">${Icons.sym('xCircle')}</div><div><div class="up-s-title">${st.needPermission ? 'Permissão necessária' : 'Não foi possível concluir'}</div><div class="up-s-sub">${U.esc(st.error)}</div></div></div>`;
      } else if (st.checked && !st.hasUpdate) {
        card = `<div class="up-state ok"><div class="up-s-ico">${Icons.sym('checkCircle')}</div><div><div class="up-s-title">Seu Mamute está atualizado</div><div class="up-s-sub">A versão ${U.esc(cur.versionName)} (build ${U.esc(cur.versionCode)}) é a mais recente publicada.</div></div></div>`;
      } else {
        card = `<div class="up-state"><div class="up-s-ico">${Icons.sym('downloadCircle')}</div><div><div class="up-s-title">Verifique se há uma versão nova</div><div class="up-s-sub">O app consulta a versão mais recente publicada no GitHub e, se houver, baixa o APK e abre o instalador do Android.</div></div></div>`;
      }

      const warn = st.needPermission
        ? `<div class="up-warn">${Icons.sym('infoCircle')}<div>O Android precisa de permissão para instalar apps desconhecidos. Toque em <b>Permitir instalação</b>, ative a opção para o Mamute e volte para tocar em <b>Abrir Instalador</b>.</div></div>`
        : '';

      container.innerHTML = `
        <div class="up">
          <div class="up-head">
            <div class="up-ico">${Icons.app('update')}</div>
            <div>
              <div class="up-name">Mamute</div>
              <div class="up-ver">Versão ${U.esc(cur.versionName)} (build ${U.esc(cur.versionCode)}) · ${U.esc(cur.repo)}</div>
            </div>
          </div>

          <div class="up-card">${card}</div>
          ${warn}
          <div class="up-actions">
            <button class="btn primary big" data-act="primary" ${kind === 'busy' ? 'disabled' : ''}>${btnHtml(kind, st)}</button>
            ${(st.htmlUrl && (st.hasUpdate || st.checked)) ? `<button class="btn big" data-act="github">${Icons.sym('external')}Ver no GitHub</button>` : ''}
          </div>

          <div class="group">
            <div class="row">
              <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('refresh')}</div>
              <div class="row-main"><div class="row-title">Atualizar automaticamente</div><div class="row-sub">Verifica ao abrir o app, no máximo uma vez a cada 6 horas</div></div>
              <button class="switch" role="switch" aria-checked="${Store.get('updateAuto') ? 'true' : 'false'}" data-act="auto"></button>
            </div>
            <div class="row">
              <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('clock')}</div>
              <div class="row-main"><div class="row-title">Última verificação</div></div>
              <div class="row-val">${st.lastCheck ? U.esc(U.timeAgo(st.lastCheck)) : 'nunca'}</div>
            </div>
            <div class="row">
              <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#636366)">${Icons.sym('tag')}</div>
              <div class="row-main"><div class="row-title">Versão instalada</div></div>
              <div class="row-val">${U.esc(cur.versionName)} (${U.esc(cur.versionCode)})</div>
            </div>
          </div>

          <div class="up-privacy">${Icons.sym('shield')}<div>A verificação só pergunta ao GitHub qual é a última versão publicada e baixa o APK oficial. Nenhum dado seu sai deste aparelho. O Android sempre pede uma confirmação antes de instalar.</div></div>
        </div>`;

      const primary = container.querySelector('[data-act="primary"]');
      if (primary) primary.addEventListener('click', () => {
        U.haptic(8);
        if (kind === 'permission') Native.openInstallSettings();
        else if (kind === 'download') UpdateManager.download();
        else if (kind === 'install') UpdateManager.install();
        else if (kind === 'check') UpdateManager.check(false);
      });
      const gh = container.querySelector('[data-act="github"]');
      if (gh) gh.addEventListener('click', () => openWeb(UpdateManager.state.htmlUrl || UpdateManager.repoUrl, { external: true }));
      const sw = container.querySelector('[data-act="auto"]');
      if (sw) sw.addEventListener('click', () => {
        const v = !Store.get('updateAuto');
        Store.set('updateAuto', v);
        sw.setAttribute('aria-checked', v ? 'true' : 'false');
        UI.toast(v ? 'Atualização automática ativada' : 'Atualização automática desativada');
      });
    }

    const onUpdate = U.debounce((s) => render(s), 30);
    unsub = UpdateManager.subscribe((s) => render(s));

    render(UpdateManager.snapshot());
    return {
      refresh() { render(UpdateManager.snapshot()); },
      destroy() { destroyed = true; if (unsub) unsub(); },
    };
  },
};

registerApp({
  id: 'update', name: 'Atualizações Mamute', icon: 'update', w: 0.96, h: 0.9, maxW: 520, minW: 320, minH: 420, top: 0.2, hidden: false,
  menus(win) {
    return [{ title: 'Janela', items: [
      { label: 'Verificar Atualizações', icon: 'refresh', action: () => UpdateManager.check(false) },
      { sep: true },
      { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
    ] }];
  },
  mount(body, win) {
    body.innerHTML = `<div class="app-root" style="display:block;overflow-y:auto;padding:16px 14px 24px;background:var(--win-bg-2)"><div class="up-host"></div></div>`;
    const pane = UpdatePane.mount(body.querySelector('.up-host'));
    WM.setTitle(win, 'Atualizações Mamute');
    return {
      onClose() { pane.destroy(); return true; },
      onReopen() { pane.refresh(); },
    };
  },
});
