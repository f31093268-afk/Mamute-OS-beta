/* ==========================================================================
   Mamute — main.js
   Starts everything: loads local data, seeds the simulated disk, boots the
   desktop, wires the Android back button, the on-screen keyboard and the
   automatic update check. Preview hooks via URL query (used for testing):
     ?skipboot=1&unlock=1&open=terminal&run=neofetch;ls&theme=light&wall=sonoma
     &pane=about&update=1&hasupdate=1&cc=1&launchpad=1&spotlight=1&nofirst=1
     &setup=1&step=N&reopen=1  (configuração inicial)
     &open=viewer&file=<caminho>&mission=1&snap=left|right|max&arrange=side|grid|cascade|stack
     &noapps=1  (não inicializa a Loja)
   ========================================================================== */
(() => {
  const params = new URLSearchParams(location.search);
  const has = (k) => params.has(k) && params.get(k) !== '0';

  /* ---------------------------------------------------------------- data */
  Store.load();
  FS.seed();
  if (window.StoreApps && !has('noapps')) { try { StoreApps.init(); } catch (e) { console.error('StoreApps.init', e); } }

  // Preview-only overrides (never used by the real app).
  if (params.get('theme') === 'light') Store.data.dark = false;
  if (params.get('theme') === 'dark') Store.data.dark = true;
  if (params.get('wall')) Store.data.wallpaper = params.get('wall');
  if (params.get('accent')) Store.data.accent = params.get('accent');
  if (has('nofirst')) Store.data.firstBoot = false;
  if (has('setup')) Store.data.setupDone = false;
  else if (has('skipboot')) Store.data.setupDone = true; // preview/testes: pula a configuração inicial
  if (has('hasupdate')) { try { localStorage.setItem('abcmock:hasUpdate', '1'); } catch (e) {} }
  if (has('slowgenie')) window.__genieSlow = 6; // preview: gênio em câmera lenta para capturas

  /* ---------------------------------------------------------------- boot */
  Desktop.init({ skipBoot: has('skipboot'), unlock: has('unlock'), lock: has('lock') });

  /* ---------------------------------------------------------------- viewport + keyboard */
  let baseH = window.innerHeight || 800;
  let kbdShown = false;

  function onViewport() {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    const kbd = h < baseH * 0.74;
    if (kbd !== kbdShown) {
      kbdShown = kbd;
      WM.kbdMode(kbd);
    }
    WM.onViewportChange();
    if (Desktop.layoutDock) Desktop.layoutDock();
  }

  const onResize = U.debounce(() => { if (!kbdShown) baseH = Math.max(baseH, window.innerHeight || 0); onViewport(); }, 70);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => { setTimeout(() => { baseH = window.innerHeight || baseH; onViewport(); }, 350); });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', U.debounce(onViewport, 50));

  /* ---------------------------------------------------------------- back button */
  window.__handleBack = function () {
    try {
      if (UI.closeMenu()) return true;
      if (UI.closeSheet(null)) return true;
      if (window.Setup && Setup.active) return true; // configuração inicial não fecha com Voltar
      if (Desktop.closeTopOverlay()) return true;
      if (Desktop.state.locked || Desktop.state.booting) return true;
      const w = WM.focused();
      if (w) {
        if (w.inst && w.inst.onBack) {
          try { if (w.inst.onBack()) return true; } catch (e) { console.error('onBack', e); }
        }
        WM.close(w);
        return true;
      }
    } catch (e) { console.error('handleBack', e); }
    return false;
  };
  window.__onBack = window.__handleBack;

  /* ---------------------------------------------------------------- updates */
  UpdateManager.autoCheck();
  // Backup automático (se ligado em Ajustes › Energia e Foco): no máximo um por dia.
  setTimeout(() => { try { if (Store.get('setupDone') && window.MamuteBackup) MamuteBackup.autoRun(); } catch (e) {} }, 1600);

  /* ---------------------------------------------------------------- preview hooks */
  function applyPreview() {
    if (has('update')) setTimeout(() => UpdateManager.check(false), 350);
    const open = params.get('open');
    if (open) {
      if (open === 'settings' && params.get('pane')) WM.open('settings', { pane: params.get('pane') });
      else if (open === 'terminal' && params.get('run')) WM.open('terminal', { run: params.get('run').split(';') });
      else if (open === 'finder' && params.get('path')) WM.open('finder', { path: params.get('path') });
      else if (open === 'viewer' && params.get('file')) WM.open('viewer', { path: params.get('file') });
      else if (open === 'navegador' && params.get('url')) WM.open('navegador', { url: params.get('url') });
      else WM.open(open);
      if (has('max')) { const w = WM.focused(); if (w) WM.toggleZoom(w); }
      const snap = params.get('snap');
      if (snap && window.WM && WM.snap) { const w = WM.focused(); if (w) WM.snap(w, snap, true); }
      if (has('arrange') && WM.arrange) WM.arrange(params.get('arrange'));
    }
    if (has('mission')) setTimeout(() => Desktop.openMission(), 60);
    if (has('setup')) {
      const step = Number(params.get('step') || 0) || 0;
      setTimeout(() => { if (window.Setup) Setup.open({ step, reopen: has('reopen'), onDone: () => {} }); }, 160);
    }
    if (has('cc')) Desktop.openCC();
    if (has('notifcenter')) Desktop.openNotifCenter();
    if (has('launchpad')) Desktop.openLaunchpad();
    if (has('spotlight')) Desktop.openSpotlight();
    if (params.get('sheet') === 'rename') {
      UI.sheet({ title: 'Renomear', message: 'Digite o novo nome para “Bem-vindo ao Mamute.txt”.', input: true, value: 'Bem-vindo ao Mamute.txt', confirmLabel: 'Renomear', selectBase: true });
    }
    if (has('kbd')) { setTimeout(() => onViewport(), 80); }
    if (has('tromba')) setTimeout(() => { if (window.MamuteTromba) MamuteTromba.open(); }, 220);
  }
  if (has('skipboot') && has('unlock')) setTimeout(applyPreview, 90);

  /* ---------------------------------------------------------------- debug */
  window.__debug = { WM, UI, Store, FS, Desktop, UpdateManager, Shell, Bus, Setup, StoreApps, Native, MamuteArchive, MamuteFiles, AppRegistry, Viewer, MamuteBackup, Tromba: window.MamuteTromba };
  /* ---------------------------------------------------------------- desempenho (1.4.0)
     Quando o Mamute sai da tela (outro app na frente ou tela apagada), as animações e
     os papéis de parede animados pausam; ao voltar, retomam. Pesa menos a bateria. */
  let pausedNow = false;
  function setPaused(p) {
    if (p === pausedNow) return;
    pausedNow = p;
    document.documentElement.classList.toggle('paused', p);
    try { if (Desktop && Desktop.setPaused) Desktop.setPaused(p); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));
  window.addEventListener('blur', () => setPaused(true));
  window.addEventListener('focus', () => setPaused(false));
  if (params.get('paused') === '1') setPaused(true);
})();
