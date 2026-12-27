/* ==========================================================================
   Mamute — apps/music.js
   Música: player com capa do álbum, visualizador animado, barra de
   progresso arrastável, volume e repetição. O áudio vem embutido no app.
   ========================================================================== */
(() => {
  const TRACK = { title: 'Horizonte de Vidro', artist: 'Mamute Studio', album: 'Sequoia', src: 'audio/track1.mp3', art: 'img/album-cover.jpg' };

  function fmtTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${m}:${U.pad2(r)}`;
  }

  function mount(body, win) {
    const vol0 = U.clamp(Number(Store.get('volume')) || 0, 0, 100);

    body.innerHTML = `
      <div class="mus app-root">
        <div class="mus-hero">
          <div class="mus-art"><div class="mus-glow"></div><img src="${TRACK.art}" alt="Capa do álbum ${U.esc(TRACK.album)}" draggable="false"></div>
          <div class="mus-info">
            <div class="mus-title">${U.esc(TRACK.title)}</div>
            <div class="mus-artist">${U.esc(TRACK.artist)} — ${U.esc(TRACK.album)}</div>
            <div class="mus-viz">${Array.from({ length: 22 }, (_, i) => `<i style="animation-delay:${(-(i % 7) * 0.13).toFixed(2)}s;animation-duration:${(0.85 + (i % 5) * 0.13).toFixed(2)}s"></i>`).join('')}</div>
          </div>
        </div>
        <div class="mus-progress">
          <span class="mus-t cur">0:00</span>
          <div class="mus-seek"><div class="mus-fill"></div><div class="mus-knob"></div></div>
          <span class="mus-t dur">0:00</span>
        </div>
        <div class="mus-controls">
          <button class="mus-loop" aria-label="Repetir" title="Repetir">${Icons.sym('loop')}</button>
          <button class="mus-prev" aria-label="Voltar ao início" title="Voltar ao início">${Icons.sym('prev')}</button>
          <button class="mus-play" aria-label="Reproduzir" title="Reproduzir">${Icons.sym('play')}</button>
          <button class="mus-next" aria-label="Reiniciar faixa" title="Reiniciar faixa">${Icons.sym('next')}</button>
          <button class="mus-mute" aria-label="Silenciar" title="Silenciar">${Icons.sym('volume')}</button>
        </div>
        <div class="mus-volume">${Icons.sym('volume')}<div class="slider"><input type="range" min="0" max="100" value="${vol0}" aria-label="Volume"></div></div>
      </div>`;

    const root = body.querySelector('.mus');
    const playBtn = root.querySelector('.mus-play');
    const prevBtn = root.querySelector('.mus-prev');
    const nextBtn = root.querySelector('.mus-next');
    const loopBtn = root.querySelector('.mus-loop');
    const muteBtn = root.querySelector('.mus-mute');
    const seek = root.querySelector('.mus-seek');
    const fill = root.querySelector('.mus-fill');
    const knob = root.querySelector('.mus-knob');
    const curEl = root.querySelector('.mus-t.cur');
    const durEl = root.querySelector('.mus-t.dur');
    const vol = root.querySelector('.mus-volume input');
    const volSlider = root.querySelector('.mus-volume .slider');

    const audio = new Audio(TRACK.src);
    audio.preload = 'metadata';
    audio.loop = true;
    audio.volume = vol0 / 100;

    let dragging = false;
    let lastVol = vol0 || 65;

    function paintVol() {
      const v = Number(vol.value);
      volSlider.style.setProperty('--p', v + '%');
    }

    function paintProgress() {
      const d = audio.duration || 0;
      const c = audio.currentTime || 0;
      const p = d ? U.clamp(c / d, 0, 1) : 0;
      fill.style.width = (p * 100).toFixed(2) + '%';
      knob.style.left = (p * 100).toFixed(2) + '%';
      curEl.textContent = fmtTime(c);
      durEl.textContent = d ? fmtTime(d) : '--:--';
    }

    function paintPlay() {
      const playing = !audio.paused;
      root.classList.toggle('playing', playing);
      playBtn.innerHTML = playing ? Icons.sym('pause') : Icons.sym('play');
      playBtn.setAttribute('aria-label', playing ? 'Pausar' : 'Reproduzir');
      playBtn.title = playing ? 'Pausar' : 'Reproduzir';
    }

    function toggle() {
      U.haptic(8);
      if (audio.paused) {
        const pr = audio.play();
        if (pr && pr.catch) pr.catch(() => { UI.toast('Não foi possível reproduzir o áudio'); });
      } else audio.pause();
    }

    playBtn.addEventListener('click', toggle);
    prevBtn.addEventListener('click', () => { audio.currentTime = 0; paintProgress(); });
    nextBtn.addEventListener('click', () => { audio.currentTime = 0; if (audio.paused) toggle(); else paintProgress(); });
    loopBtn.addEventListener('click', () => { audio.loop = !audio.loop; loopBtn.classList.toggle('off', !audio.loop); UI.toast(audio.loop ? 'Repetir: ligado' : 'Repetir: desligado'); });
    muteBtn.addEventListener('click', () => {
      if (Number(vol.value) > 0) { lastVol = Number(vol.value); vol.value = '0'; } else { vol.value = String(lastVol || 65); }
      vol.dispatchEvent(new Event('input', { bubbles: true }));
    });

    vol.addEventListener('input', () => {
      const v = Number(vol.value);
      audio.volume = U.clamp(v / 100, 0, 1);
      if (v > 0) lastVol = v;
      muteBtn.innerHTML = Icons.sym(v === 0 ? 'volume' : 'volume');
      muteBtn.style.opacity = v === 0 ? '.45' : '1';
      Store.set('volume', v);
      paintVol();
    });

    function seekTo(clientX) {
      const r = seek.getBoundingClientRect();
      const p = U.clamp((clientX - r.left) / r.width, 0, 1);
      if (audio.duration) { audio.currentTime = p * audio.duration; paintProgress(); }
    }
    seek.addEventListener('pointerdown', (e) => {
      dragging = true; seek.classList.add('drag');
      try { seek.setPointerCapture(e.pointerId); } catch (err) {}
      seekTo(e.clientX);
    });
    seek.addEventListener('pointermove', (e) => { if (dragging) seekTo(e.clientX); });
    const endDrag = () => { dragging = false; seek.classList.remove('drag'); };
    seek.addEventListener('pointerup', endDrag);
    seek.addEventListener('pointercancel', endDrag);

    audio.addEventListener('loadedmetadata', paintProgress);
    audio.addEventListener('durationchange', paintProgress);
    audio.addEventListener('timeupdate', () => { if (!dragging) paintProgress(); });
    audio.addEventListener('play', paintPlay);
    audio.addEventListener('pause', paintPlay);
    audio.addEventListener('ended', paintProgress);
    audio.addEventListener('error', () => { UI.toast('Não foi possível carregar o áudio embutido'); });

    paintVol();
    paintProgress();
    paintPlay();

    return {
      audio,
      onClose() {
        try { audio.pause(); audio.removeAttribute('src'); audio.load(); } catch (e) {}
        return true;
      },
      onBack() { if (!audio.paused) { audio.pause(); return true; } return false; },
    };
  }

  registerApp({
    id: 'music', name: 'Música Mamute', icon: 'music', w: 0.94, h: 0.86, maxW: 440, minW: 290, minH: 460, top: 0.2,
    menus(win) {
      return [{ title: 'Controles', items: [
        { label: 'Reproduzir / Pausar', icon: 'play', action: () => { const b = win.el.querySelector('.mus-play'); if (b) b.click(); } },
        { label: 'Reiniciar Faixa', icon: 'prev', action: () => { const b = win.el.querySelector('.mus-prev'); if (b) b.click(); } },
        { sep: true },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
