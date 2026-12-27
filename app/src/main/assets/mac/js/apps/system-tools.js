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
        <div class="xs-grid">
          <article><span>Memória total</span><b data-v="total">—</b></article>
          <article><span>Memória disponível</span><b data-v="avail">—</b></article>
          <article><span>Núcleos disponíveis</span><b data-v="cores">—</b></article>
          <article><span>Modelo</span><b data-v="model">—</b></article>
          <article><span>Android</span><b data-v="android">—</b></article>
          <article><span>Armazenamento livre</span><b data-v="free">—</b></article>
        </div>
        <p class="xs-foot">Atualização periódica. Uso de CPU por processo não é exposto pelo sistema; nenhum valor é inventado.</p>
      </section>`;
      const q = (s) => body.querySelector(s);
      let timer;
      function render() {
        const d = device();
        const real = !isPreview() && Number(d.ramTotal) > 0;
        q('.xs-source').textContent = real ? 'Dados reais do Android' : 'Prévia simulada';
        q('.xs-source').title = real ? 'Valores lidos do aparelho' : 'Valores de exemplo para testar o visual no navegador';
        q('[data-v="total"]').textContent = real ? bytes(d.ramTotal) : '8 GB (exemplo)';
        q('[data-v="avail"]').textContent = real ? bytes(d.ramAvail) : '4 GB (exemplo)';
        q('[data-v="cores"]').textContent = real ? (d.cores || '—') : '8 (exemplo)';
        q('[data-v="model"]').textContent = real ? (d.model || '—') : 'Pixel 8 (exemplo)';
        q('[data-v="android"]').textContent = real ? (d.android || '—') : '15 (exemplo)';
        q('[data-v="free"]').textContent = real ? bytes(d.deviceFree) : '64 GB (exemplo)';
      }
      render();
      timer = setInterval(render, 3000);
      WM.setTitle(win, 'Monitor Mamute');
      return { refresh: render, destroy() { clearInterval(timer); } };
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
    mount(body, win) {
      body.innerHTML = `<section class="app-root extra-cinema">
        <div class="xcine-poster">
          <div class="xcine-reel" aria-hidden="true">${Icons.sym('play')}</div>
          <span class="xcine-eyebrow">Cinema Mamute</span>
          <strong>Seu cinema, na tela do aparelho</strong>
          <p>Abra um vídeo da galeria ou dos arquivos. Tudo é reproduzido localmente e nada é enviado.</p>
          <div class="xcine-actions">
            <label class="btn primary xcine-pick">Abrir vídeo da galeria<input class="xcine-file" type="file" accept="video/*" aria-label="Escolher vídeo do aparelho"></label>
            <button class="btn xcine-resume hidden" type="button">Continuar vídeo</button>
          </div>
          <small class="xcine-status" aria-live="polite"></small>
          <span class="xcine-hint">No modo cinema, os controles aparecem ao tocar na tela e somem sozinhos.</span>
        </div>
      </section>`;
      const q = (s) => body.querySelector(s);
      const fileInput = q('.xcine-file');
      const status = q('.xcine-status');
      const resumeBtn = q('.xcine-resume');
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
      function loadFile(f) {
        if (!f) return;
        const isVideo = !f.type || f.type.startsWith('video/') || /\.(mp4|m4v|mkv|mov|webm|ogv|3gp)$/i.test(f.name || '');
        if (!isVideo) {
          status.textContent = 'Formato de vídeo não reconhecido. Escolha um arquivo de vídeo.';
          return;
        }
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(f);
        hasVideo = true;
        video.src = url;
        video.load();
        fileLabel.textContent = f.name || 'Vídeo';
        status.textContent = '';
        msg.textContent = '';
        resumeBtn.classList.remove('hidden');
        resumeBtn.textContent = 'Continuar vídeo';
        WM.setTitle(win, 'Cinema Mamute', f.name || 'Vídeo');
        enterOverlay(true);
      }
      fileInput.addEventListener('change', () => {
        const f = fileInput.files && fileInput.files[0];
        if (f) loadFile(f);
        fileInput.value = '';
      });
      resumeBtn.addEventListener('click', () => enterOverlay(true));
      overlay.querySelector('.cinema-exit').addEventListener('click', exitOverlay);
      overlay.querySelector('.cinema-open').addEventListener('click', () => fileInput.click());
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
      WM.setTitle(win, 'Cinema Mamute');
      return { destroy() {
        destroyed = true;
        clearTimeout(hideTimer);
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (url) URL.revokeObjectURL(url);
        overlay.remove();
      } };
    },
    menus(win) {
      return [{ title: 'Vídeo', items: [
        { label: 'Abrir vídeo…', icon: 'folder', action: () => { const w = WM.byApp('video-player')[0]; if (w) w.bodyEl.querySelector('.xcine-file').click(); } },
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
        <p class="xd-foot">Somente leitura. Nenhuma partição é montada, apagada ou reparada.</p>
      </section>`;
      const q = (s) => body.querySelector(s);
      function render() {
        const d = device();
        const real = !isPreview() && Number(d.deviceTotal) > 0;
        const total = real ? Number(d.deviceTotal) : 128 * 1024 ** 3;
        const free = real ? Number(d.deviceFree) : 64 * 1024 ** 3;
        const used = Math.max(0, total - free);
        q('.xd-source').textContent = real ? 'Capacidade do dispositivo · leitura real' : 'Valores de exemplo · prévia simulada';
        q('.xd-used').textContent = `${bytes(used)} usados`;
        q('.xd-free').textContent = `${bytes(free)} livres`;
        q('.xd-meter i').style.width = `${Math.min(100, Math.max(0, total ? used / total * 100 : 0))}%`;
        q('.xd-model').textContent = real ? (d.model || '—') : 'Dispositivo de exemplo';
        q('.xd-app').textContent = real ? bytes(d.appData) : '148 MB (exemplo)';
      }
      render();
      const timer = setInterval(render, 5000);
      WM.setTitle(win, 'Disco Mamute');
      return { destroy() { clearInterval(timer); } };
    },
    menus(win) { return [{ title: 'Arquivo', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });
})();
