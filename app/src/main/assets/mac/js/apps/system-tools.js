/* Mamute: ferramentas locais do sistema. Sem telemetria ou acesso à rede. */
(() => {
  const bytes = (n) => {
    n = Number(n);
    if (!Number.isFinite(n) || n < 0) return '—';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(i ? 1 : 0)} ${u[i]}`;
  };
  const device = () => { try { return Native.deviceInfo() || {}; } catch (e) { return {}; } };
  // A ponte de pré-visualização do navegador é a única que possui _emit.
  const isPreview = () => { try { return !!(Native.raw && typeof Native.raw._emit === 'function'); } catch (e) { return false; } };
  const pad = (n) => String(n).padStart(2, '0');

  registerApp({
    id: 'clock', name: 'Relógio Mamute', icon: 'clock', w: 0.9, h: 0.82, minW: 300, minH: 260, singleton: true,
    mount(body, win) {
      body.innerHTML = `<section class="app-root extra-clock" aria-label="Relógio">
        <div class="xc-time" aria-live="off"></div>
        <div class="xc-date"></div>
        <div class="xc-actions"><button class="btn primary xc-sw">Iniciar cronômetro</button><button class="btn xc-reset">Zerar</button></div>
        <div class="xc-lap" aria-live="polite">Cronômetro parado</div>
        <div class="xc-note">Hora local deste aparelho</div>
      </section>`;
      const q = (s) => body.querySelector(s);
      let start = 0, elapsed = 0, run = false, timer;
      function tick() {
        const d = new Date();
        q('.xc-time').textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        q('.xc-date').textContent = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        const ms = elapsed + (run ? Date.now() - start : 0);
        q('.xc-lap').textContent = run || elapsed
          ? `${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)}.${pad(Math.floor(ms % 1000 / 10))} · cronômetro`
          : 'Cronômetro parado';
      }
      q('.xc-sw').onclick = () => {
        if (run) { elapsed += Date.now() - start; run = false; q('.xc-sw').textContent = 'Continuar'; }
        else { start = Date.now(); run = true; q('.xc-sw').textContent = 'Pausar'; }
        tick();
      };
      q('.xc-reset').onclick = () => { run = false; elapsed = 0; q('.xc-sw').textContent = 'Iniciar cronômetro'; tick(); };
      tick();
      timer = setInterval(tick, 250);
      WM.setTitle(win, 'Relógio Mamute');
      return { destroy() { clearInterval(timer); } };
    },
    menus(win) { return [{ title: 'Ver', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  registerApp({
    id: 'system-monitor', name: 'Monitor Mamute', icon: 'monitor', w: 0.95, h: 0.86, minW: 310, minH: 300, singleton: true,
    mount(body, win) {
      body.innerHTML = `<section class="app-root extra-system">
        <header class="xs-head"><strong>Recursos do aparelho</strong><span class="chip xs-source"></span></header>
        <div class="xs-bars">
          <div class="xs-bar"><span>Memória RAM</span><div class="xs-meter"><i data-bar="ram"></i></div><b data-v="rampct">—</b></div>
          <div class="xs-bar"><span>Armazenamento</span><div class="xs-meter"><i data-bar="disk"></i></div><b data-v="diskpct">—</b></div>
        </div>
        <div class="xs-grid">
          <article><span>Memória total</span><b data-v="total">—</b></article>
          <article><span>Memória disponível</span><b data-v="avail">—</b></article>
          <article><span>Núcleos disponíveis</span><b data-v="cores">—</b></article>
          <article><span>Modelo</span><b data-v="model">—</b></article>
          <article><span>Android</span><b data-v="android">—</b></article>
          <article><span>Armazenamento livre</span><b data-v="free">—</b></article>
          <article><span>Bateria</span><b data-v="batt">—</b></article>
          <article><span>Temperatura</span><b data-v="temp">—</b></article>
          <article><span>Pasta Mamute OS</span><b data-v="mamute">—</b></article>
          <article><span>Ligado há</span><b data-v="uptime">—</b></article>
          <article><span>Tela</span><b data-v="screen">—</b></article>
          <article><span>CPU / ABI</span><b data-v="cpu">—</b></article>
        </div>
        <div class="xs-tasks">
          <div class="xs-tasks-head"><strong>Aplicativos abertos</strong><span class="chip xs-tcount"></span><button class="btn xs-closeall" type="button">Encerrar todas</button></div>
          <div class="xs-task-list" aria-live="off"></div>
        </div>
        <div class="xs-actions">
          <button class="btn primary xs-all" type="button">Ver todos os dados do aparelho</button>
          <button class="btn xs-refresh" type="button">Atualizar agora</button>
        </div>
        <p class="xs-foot">Atualização periódica. Uso de CPU por processo não é exposto pelo Android ao app; nenhum valor é inventado.</p>
      </section>`;
      const q = (s) => body.querySelector(s);
      let timer;
      const upStr = (ms) => {
        const mins = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
        const dd = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
        if (dd > 0) return `${dd}d ${h}h ${m}min`;
        return h > 0 ? `${h}h ${m}min` : `${m}min`;
      };
      function render() {
        const d = device();
        const real = !isPreview() && (Number(d.ramTotal) > 0 || Number(d.deviceTotal) > 0);
        q('.xs-source').textContent = real ? 'Dados reais do Android' : 'Prévia simulada';
        q('.xs-source').title = real ? 'Valores lidos do aparelho' : 'Valores de exemplo para testar o visual no navegador';
        const ramT = real ? (Number(d.ramTotal) || 0) : 8 * 1024 ** 3;
        const ramA = real ? (Number(d.ramAvail) || 0) : 4 * 1024 ** 3;
        const dT = real ? (Number(d.deviceTotal) || 0) : 128 * 1024 ** 3;
        const dF = real ? (Number(d.deviceFree) || 0) : 64 * 1024 ** 3;
        const ex = real ? '' : ' (exemplo)';
        q('[data-v="total"]').textContent = real ? bytes(d.ramTotal) : '8 GB' + ex;
        q('[data-v="avail"]').textContent = real ? bytes(d.ramAvail) : '4 GB' + ex;
        q('[data-v="cores"]').textContent = real ? (d.cores || '—') : '8' + ex;
        q('[data-v="model"]').textContent = real ? (d.model || '—') : 'Pixel 8' + ex;
        q('[data-v="android"]').textContent = real ? (d.android || '—') : '15' + ex;
        q('[data-v="free"]').textContent = real ? bytes(d.deviceFree) : '64 GB' + ex;
        const ramPct = ramT ? Math.round((ramT - ramA) / ramT * 100) : 0;
        const diskPct = dT ? Math.round((dT - dF) / dT * 100) : 0;
        q('[data-bar="ram"]').style.width = `${Math.max(0, Math.min(100, ramPct))}%`;
        q('[data-bar="disk"]').style.width = `${Math.max(0, Math.min(100, diskPct))}%`;
        q('[data-v="rampct"]').textContent = `${ramPct}%`;
        q('[data-v="diskpct"]').textContent = `${diskPct}%`;
        const hasBatt = real && d.batteryLevel != null && Number(d.batteryLevel) >= 0;
        q('[data-v="batt"]').textContent = hasBatt ? `${d.batteryLevel}%${d.batteryCharging ? ' · carregando' : ''}` : (real ? '—' : '76%' + ex);
        const temp = real && Number(d.batteryTemp) > 0 ? `${String(d.batteryTemp).replace('.', ',')} °C` : (real ? '—' : '31,5 °C' + ex);
        q('[data-v="temp"]').textContent = temp;
        q('[data-v="mamute"]').textContent = real ? bytes(d.mamuteSize) : '24 MB' + ex;
        q('[data-v="mamute"]').title = real ? (d.mamutePath || '') : 'Pasta Mamute OS';
        q('[data-v="uptime"]').textContent = real && Number(d.uptime) > 0 ? upStr(d.uptime) : (real ? '—' : '3h 12min' + ex);
        q('[data-v="screen"]').textContent = real && d.screenW ? `${d.screenW}×${d.screenH} · ${d.densityDpi || '?'} dpi` : (real ? '—' : '844×390 · 420 dpi' + ex);
        q('[data-v="cpu"]').textContent = real ? `${d.cores || '—'} núcleos · ${d.abi || '—'}` : '8 núcleos · arm64-v8a' + ex;
      }
      /* Gerenciador de tarefas: janelas abertas agora, com botão de encerrar */
      const tlist = q('.xs-task-list');
      function renderTasks() {
        const ws = (window.WM && WM.list) ? WM.list().filter((w) => w && w.id !== win.id) : [];
        q('.xs-tcount').textContent = ws.length ? ws.length + ' aberto(s)' : 'nenhum';
        if (!ws.length) { tlist.innerHTML = '<div class="xs-task-empty">Nenhum app aberto agora. Abra um app e ele aparece aqui.</div>'; return; }
        tlist.innerHTML = ws.map((w) => {
          const def = (window.AppRegistry && AppRegistry[w.appId]) || {};
          const t = (w.titleEl && w.titleEl.textContent) || '';
          return '<div class="xs-task"><span class="xs-task-ico">' + Icons.app(w.appId) + '</span><div class="xs-task-tx"><b>' + U.esc(def.name || w.appId) + '</b><small>' + U.esc(t) + '</small></div><button class="btn xs-task-x" type="button" data-win="' + U.esc(w.id) + '">Encerrar</button></div>';
        }).join('');
      }
      tlist.addEventListener('click', (e) => {
        const b = e.target.closest('.xs-task-x'); if (!b) return;
        U.haptic(6);
        const w = WM.list().find((x) => x.id === b.dataset.win);
        if (w) WM.close(w);
        renderTasks();
      });
      q('.xs-closeall').onclick = () => { U.haptic(8); WM.list().forEach((w) => { if (w.id !== win.id) WM.close(w); }); renderTasks(); };
      renderTasks();
      const offWm = Bus.on('wm:change', renderTasks);
      render();
      timer = setInterval(() => { render(); renderTasks(); }, 3000);
      q('.xs-all').onclick = () => { U.haptic(6); WM.open('settings', { pane: 'device' }); };
      q('.xs-refresh').onclick = () => { U.haptic(6); render(); renderTasks(); };
      WM.setTitle(win, 'Monitor Mamute');
      return { refresh: render, destroy() { clearInterval(timer); if (offWm) offWm(); } };
    },
    menus(win) {
      return [{ title: 'Exibir', items: [
        { label: 'Atualizar Agora', icon: 'refresh', action: () => { const w = WM.byApp('system-monitor')[0]; if (w && w.inst && w.inst.refresh) w.inst.refresh(); } },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
  });

  registerApp({
    id: 'video-player', name: 'Cinema Mamute', icon: 'video', w: 0.96, h: 0.88, minW: 320, minH: 300, singleton: true,
    mount(body, win, opts) {
      body.innerHTML = `<section class="app-root extra-cinema">
        <div class="xcine-poster">
          <div class="xcine-reel" aria-hidden="true">${Icons.sym('play')}</div>
          <span class="xcine-eyebrow">Cinema Mamute</span>
          <strong>Seu cinema, na tela do aparelho</strong>
          <p>Abra um vídeo da galeria ou dos arquivos. Os vídeos importados ficam em <b>~/Filmes</b>, dentro da pasta Mamute OS. Tudo é reproduzido localmente e nada é enviado.</p>
          <div class="xcine-actions">
            <button class="btn primary xcine-pick" type="button">Abrir vídeo da galeria</button>
            <input class="xcine-file" type="file" accept="video/*" hidden aria-hidden="true" tabindex="-1">
            <button class="btn xcine-resume hidden" type="button">Continuar vídeo</button>
          </div>
          <small class="xcine-status" aria-live="polite"></small>
          <div class="xcine-lib" aria-label="Vídeos na pasta Mamute OS"></div>
          <span class="xcine-hint">No modo cinema, os controles aparecem ao tocar na tela e somem sozinhos.</span>
        </div>
      </section>`;
      const q = (s) => body.querySelector(s);
      const fileInput = q('.xcine-file');
      const pickBtn = q('.xcine-pick');
      const status = q('.xcine-status');
      const resumeBtn = q('.xcine-resume');
      const libEl = q('.xcine-lib');
      const FILMES = () => FS.home() + '/Filmes';
      const nativeImport = () => !isPreview() && window.Native && typeof Native.importFile === 'function';
      let url = null, destroyed = false, hasVideo = false, inOverlay = false, seeking = false;
      let hideTimer = 0;

      const overlay = document.createElement('div');
      overlay.className = 'cinema-overlay hidden';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Cinema Mamute em tela cheia');
      overlay.tabIndex = -1;
      overlay.innerHTML = `
        <video class="cinema-video" playsinline preload="metadata" aria-label="Vídeo em reprodução"></video>
        <div class="cinema-vignette cinema-vignette-top"></div>
        <div class="cinema-vignette cinema-vignette-bottom"></div>
        <header class="cinema-top">
          <div class="cinema-brand">${Icons.mammoth('cinema-mammoth')}<div><strong>Cinema Mamute</strong><span class="cinema-file"></span></div></div>
          <button class="cinema-btn cinema-exit" type="button">Sair do cinema</button>
        </header>
        <button class="cinema-bigplay" type="button" aria-label="Reproduzir vídeo">${Icons.sym('play')}</button>
        <footer class="cinema-controls">
          <div class="cinema-seekrow">
            <span class="cinema-cur">00:00</span>
            <input class="cinema-seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Progresso do vídeo">
            <span class="cinema-dur">00:00</span>
          </div>
          <div class="cinema-buttons">
            <button class="cinema-btn cinema-back10" type="button" aria-label="Voltar 10 segundos">${Icons.sym('prev')}<span>10s</span></button>
            <button class="cinema-btn cinema-play" type="button" aria-label="Reproduzir ou pausar">${Icons.sym('play')}</button>
            <button class="cinema-btn cinema-fwd10" type="button" aria-label="Avançar 10 segundos">${Icons.sym('next')}<span>10s</span></button>
            <button class="cinema-btn cinema-mute" type="button" aria-label="Silenciar">${Icons.sym('volume')}</button>
            <span class="cinema-spacer"></span>
            <button class="cinema-btn cinema-open" type="button" aria-label="Abrir outro vídeo">${Icons.sym('folder')}<span>Abrir</span></button>
          </div>
        </footer>
        <div class="cinema-msg" role="status" aria-live="polite"></div>`;
      document.body.appendChild(overlay);
      const video = overlay.querySelector('.cinema-video');
      const fileLabel = overlay.querySelector('.cinema-file');
      const playBtn = overlay.querySelector('.cinema-play');
      const bigPlay = overlay.querySelector('.cinema-bigplay');
      const muteBtn = overlay.querySelector('.cinema-mute');
      const seek = overlay.querySelector('.cinema-seek');
      const cur = overlay.querySelector('.cinema-cur');
      const dur = overlay.querySelector('.cinema-dur');
      const msg = overlay.querySelector('.cinema-msg');

      const fmtTime = (s) => {
        s = Math.max(0, Math.floor(Number(s) || 0));
        const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
        return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(sec);
      };
      const showControls = () => {
        overlay.classList.remove('cinema-idle');
        clearTimeout(hideTimer);
        if (inOverlay && !video.paused) hideTimer = setTimeout(hideControls, 2800);
      };
      const hideControls = () => {
        if (inOverlay && !video.paused && !overlay.querySelector('.cinema-top:hover')) overlay.classList.add('cinema-idle');
      };
      const syncPlay = () => {
        const paused = video.paused || video.ended;
        playBtn.innerHTML = Icons.sym(paused ? 'play' : 'pause');
        bigPlay.classList.toggle('visible', paused);
        if (!paused) bigPlay.classList.remove('visible');
        overlay.classList.toggle('cinema-playing', !paused);
      };
      const syncTime = () => {
        const d = Number.isFinite(video.duration) ? video.duration : 0;
        if (!seeking && d) seek.value = String(Math.round(video.currentTime / d * 1000));
        cur.textContent = fmtTime(video.currentTime);
        dur.textContent = d ? fmtTime(d) : '00:00';
        seek.disabled = !d;
      };
      const togglePlay = () => {
        if (!hasVideo) return;
        if (video.paused || video.ended) {
          if (video.ended) video.currentTime = 0;
          const p = video.play();
          if (p && p.catch) p.catch(() => { syncPlay(); showControls(); });
        } else video.pause();
        showControls();
      };
      const jump = (sec) => {
        if (!hasVideo) return;
        const d = Number.isFinite(video.duration) ? video.duration : 0;
        video.currentTime = Math.max(0, Math.min(d || video.currentTime + sec, video.currentTime + sec));
        showControls();
      };
      function enterOverlay(playNow) {
        if (!hasVideo) return;
        inOverlay = true;
        msg.textContent = '';
        overlay.classList.remove('hidden', 'cinema-idle');
        overlay.focus({ preventScroll: true });
        showControls();
        if (playNow) {
          const p = video.play();
          if (p && p.catch) p.catch(() => { syncPlay(); showControls(); });
        }
      }
      function exitOverlay() {
        if (!inOverlay) return;
        inOverlay = false;
        clearTimeout(hideTimer);
        video.pause();
        overlay.classList.add('hidden');
        overlay.classList.remove('cinema-idle');
        resumeBtn.classList.remove('hidden');
        status.textContent = 'Vídeo pausado. Toque em Continuar vídeo para voltar ao cinema.';
        if (window.WM && WM.focus) WM.focus(win);
      }
      function loadUrl(src, name) {
        if (!src) { status.textContent = 'Não foi possível abrir este vídeo.'; return; }
        hasVideo = true;
        video.src = src;
        video.load();
        fileLabel.textContent = name || 'Vídeo';
        status.textContent = '';
        msg.textContent = '';
        resumeBtn.classList.remove('hidden');
        resumeBtn.textContent = 'Continuar vídeo';
        WM.setTitle(win, 'Cinema Mamute', name || 'Vídeo');
        enterOverlay(true);
      }
      function loadFile(f) {
        if (!f) return;
        const isVideo = !f.type || f.type.startsWith('video/') || /\.(mp4|m4v|mkv|mov|webm|ogv|3gp)$/i.test(f.name || '');
        if (!isVideo) {
          status.textContent = 'Formato de vídeo não reconhecido. Escolha um arquivo de vídeo.';
          return;
        }
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(f);
        loadUrl(url, f.name || 'Vídeo');
      }
      function pick() {
        U.haptic(6);
        if (nativeImport()) {
          status.textContent = 'Escolha o vídeo no seletor do aparelho…';
          try { Native.importFile('video/*', FILMES(), 'video'); }
          catch (e) { status.textContent = 'Não foi possível abrir o seletor de vídeos.'; }
        } else {
          fileInput.click();
        }
      }
      function refreshLib() {
        const dir = FILMES();
        const r = FS.list(dir);
        const list = (r && r.ok ? r.entries : []).filter((e) => !e.dir && FS.kindOf(e.name) === 'video');
        if (!list.length) {
          libEl.innerHTML = `<span class="xcine-lib-empty">Nenhum vídeo em ~/Filmes ainda. Importe um vídeo do aparelho: ele é copiado para a pasta Mamute OS.</span>`;
          return;
        }
        libEl.innerHTML = `<span class="xcine-lib-title">Vídeos em ~/Filmes (${list.length})</span>` + list.map((e) => {
          const p = FS.join(dir, e.name);
          const u = FS.uri(p);
          return `<button class="xcine-lib-item" type="button" data-src="${U.esc(u)}" data-name="${U.esc(e.name)}"${u ? '' : ' disabled'}>${Icons.sym('play')}<span>${U.esc(e.name)}</span><small>${bytes(e.size)}</small></button>`;
        }).join('');
      }
      pickBtn.addEventListener('click', pick);
      libEl.addEventListener('click', (e) => {
        const b = e.target.closest('.xcine-lib-item');
        if (b && b.dataset.src) { U.haptic(6); loadUrl(b.dataset.src, b.dataset.name); }
      });
      const offNative = Bus.on('native', (ev) => {
        if (!ev || ev.event !== 'import' || ev.kind !== 'video') return;
        if (ev.ok) {
          status.textContent = `Vídeo importado: ${ev.name || 'vídeo'}`;
          refreshLib();
          const u = ev.path ? FS.uri(ev.path) : '';
          if (u) loadUrl(u, ev.name);
        } else if (ev.error) {
          status.textContent = ev.error;
        }
      });
      const offFs = Bus.on('fs', (ev) => { if (ev && ev.path === FILMES()) refreshLib(); });
      fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0];
        if (f) loadFile(f);
        fileInput.value = '';
      });
      resumeBtn.addEventListener('click', () => enterOverlay(true));
      overlay.querySelector('.cinema-exit').addEventListener('click', exitOverlay);
      overlay.querySelector('.cinema-open').addEventListener('click', () => { exitOverlay(); pick(); });
      playBtn.addEventListener('click', togglePlay);
      bigPlay.addEventListener('click', togglePlay);
      overlay.querySelector('.cinema-back10').addEventListener('click', () => jump(-10));
      overlay.querySelector('.cinema-fwd10').addEventListener('click', () => jump(10));
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        muteBtn.classList.toggle('muted', video.muted);
        muteBtn.setAttribute('aria-label', video.muted ? 'Ativar som' : 'Silenciar');
      });
      seek.addEventListener('input', () => {
        seeking = true;
        const d = Number.isFinite(video.duration) ? video.duration : 0;
        if (d) cur.textContent = fmtTime(Number(seek.value) / 1000 * d);
      });
      seek.addEventListener('change', () => {
        const d = Number.isFinite(video.duration) ? video.duration : 0;
        if (d) video.currentTime = Number(seek.value) / 1000 * d;
        seeking = false;
        showControls();
      });
      video.addEventListener('loadedmetadata', () => { syncTime(); showControls(); });
      video.addEventListener('timeupdate', syncTime);
      video.addEventListener('durationchange', syncTime);
      video.addEventListener('play', () => { syncPlay(); showControls(); });
      video.addEventListener('pause', () => { syncPlay(); showControls(); });
      video.addEventListener('ended', () => { syncPlay(); showControls(); });
      video.addEventListener('error', () => {
        if (destroyed || !url) return;
        msg.textContent = 'Não foi possível reproduzir este vídeo neste aparelho. Escolha outro arquivo.';
        status.textContent = msg.textContent;
        syncPlay();
        showControls();
      });
      video.addEventListener('click', () => {
        if (overlay.classList.contains('cinema-idle')) showControls();
        else if (!video.paused) hideControls();
      });
      overlay.addEventListener('pointermove', showControls);
      overlay.addEventListener('pointerdown', (e) => { if (e.target === video) showControls(); });
      overlay.addEventListener('keydown', (e) => {
        if (!inOverlay) return;
        if (e.key === 'Escape') { e.preventDefault(); exitOverlay(); }
        else if (e.key === ' ' || e.key === 'Enter') { if (e.target === overlay || e.target === video) { e.preventDefault(); togglePlay(); } }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); jump(-10); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); jump(10); }
        else if (e.key.toLowerCase() === 'm') { e.preventDefault(); muteBtn.click(); }
      });
      refreshLib();
      WM.setTitle(win, 'Cinema Mamute');
      if (opts && opts.path) {
        const u = FS.uri(opts.path);
        if (u) setTimeout(() => { if (!destroyed) loadUrl(u, FS.basename(opts.path)); }, 40);
        else status.textContent = 'Não foi possível abrir este vídeo. Importe-o novamente pelo botão acima.';
      }
      return { pick, refreshLib, destroy() {
        destroyed = true;
        clearTimeout(hideTimer);
        offNative(); offFs();
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (url) URL.revokeObjectURL(url);
        overlay.remove();
      } };
    },
    menus(win) {
      return [{ title: 'Vídeo', items: [
        { label: 'Abrir vídeo…', icon: 'folder', action: () => { const w = WM.byApp('video-player')[0]; if (w && w.inst && w.inst.pick) w.inst.pick(); } },
        { label: 'Continuar no cinema', icon: 'play', action: () => { const w = WM.byApp('video-player')[0]; if (w) { const b = w.bodyEl.querySelector('.xcine-resume'); if (b && !b.classList.contains('hidden')) b.click(); } } },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
  });

  registerApp({
    id: 'disk-utility', name: 'Disco Mamute', icon: 'disk', w: 0.92, h: 0.84, minW: 310, minH: 300, singleton: true,
    mount(body, win) {
      body.innerHTML = `<section class="app-root extra-disk">
        <div class="xd-title">${Icons.sym('harddrive')}<div><strong>Armazenamento</strong><small class="xd-source"></small></div></div>
        <div class="xd-meter"><i></i></div>
        <div class="xd-numbers"><span class="xd-used"></span><span class="xd-free"></span></div>
        <div class="xd-card"><span>Dispositivo</span><b class="xd-model"></b></div>
        <div class="xd-card"><span>Dados deste app</span><b class="xd-app"></b></div>
        <div class="xd-card"><span>Capacidade total</span><b class="xd-total"></b></div>
        <div class="xd-card"><span>Pasta Mamute OS</span><b class="xd-mamute"></b></div>
        <div class="xd-card"><span>Apps da Loja instalados</span><b class="xd-apps"></b></div>
        <code class="xd-path"></code>
        <div class="xd-actions">
          <button class="btn primary xd-open" type="button">${Icons.sym('folder')}<span>Abrir pasta Mamute OS</span></button>
          <button class="btn xd-info" type="button">Dados do aparelho</button>
        </div>
        <p class="xd-foot">Somente leitura. Nenhuma partição é montada, apagada ou reparada.</p>
      </section>`;
      const q = (s) => body.querySelector(s);
      function render() {
        const d = device();
        const real = !isPreview() && (Number(d.deviceTotal) > 0 || Number(d.ramTotal) > 0);
        const total = real ? Number(d.deviceTotal) : 128 * 1024 ** 3;
        const free = real ? Number(d.deviceFree) : 64 * 1024 ** 3;
        const used = Math.max(0, total - free);
        q('.xd-source').textContent = real ? 'Capacidade do dispositivo · leitura real' : 'Valores de exemplo · prévia simulada';
        q('.xd-used').textContent = `${bytes(used)} usados`;
        q('.xd-free').textContent = `${bytes(free)} livres`;
        q('.xd-meter i').style.width = `${Math.min(100, Math.max(0, total ? used / total * 100 : 0))}%`;
        q('.xd-model').textContent = real ? (d.model || '—') : 'Dispositivo de exemplo';
        q('.xd-app').textContent = real ? bytes(d.appData) : '148 MB (exemplo)';
        q('.xd-total').textContent = real ? bytes(total) : '128 GB (exemplo)';
        q('.xd-mamute').textContent = real ? bytes(d.mamuteSize) : '24 MB (exemplo)';
        const apps = (typeof StoreApps !== 'undefined') ? StoreApps.installed().length : 0;
        q('.xd-apps').textContent = `${apps} ${apps === 1 ? 'app' : 'apps'}`;
        q('.xd-path').textContent = real && d.mamutePath ? d.mamutePath : FS.home();
      }
      render();
      const timer = setInterval(render, 5000);
      q('.xd-open').onclick = () => { U.haptic(6); openPath('/', null); };
      q('.xd-info').onclick = () => { U.haptic(6); WM.open('settings', { pane: 'device' }); };
      const offApps = Bus.on('apps', render);
      WM.setTitle(win, 'Disco Mamute');
      return { destroy() { clearInterval(timer); offApps(); } };
    },
    menus(win) { return [{ title: 'Arquivo', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });
})();
