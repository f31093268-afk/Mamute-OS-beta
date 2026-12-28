/* ==========================================================================
   Mamute OS 2.1 — apps/plus4.js
   Código de Barras Mamute (Code 128), Editor Mamute (filtros, girar, espelhar),
   Scanner Mamute (documento em PDF), Livros Mamute (leitor .txt/.md),
   Downloads Mamute (gerenciador + baixar por link) e Lixeira Mamute.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const esc = U.esc;
  const LIB = (...p) => K.home('Library', ...p);
  const pad2 = (n) => String(n).padStart(2, '0');
  const b64 = (u8) => { let s = ''; const ch = 0x8000; for (let i = 0; i < u8.length; i += ch) s += String.fromCharCode.apply(null, u8.subarray(i, i + ch)); return btoa(s); };
  const MIME = (name) => /\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : /\.gif$/i.test(name) ? 'image/gif' : /\.svg$/i.test(name) ? 'image/svg+xml' : 'image/jpeg';
  const dataUrlFromFs = (path) => { const rb = FS.readBytes(path); if (!rb || !rb.ok) return null; return 'data:' + MIME(path) + ';base64,' + b64(rb.bytes); };
  const fsImages = (dir) => { const r = FS.list(dir); if (!r || !r.ok) return []; return r.entries.filter((e) => !e.dir && /\.(png|jpe?g|webp|gif)$/i.test(e.name)).map((e) => FS.join(dir, e.name)).reverse(); };
  const fileToDataUrl = (file) => new Promise((res) => { try { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsDataURL(file); } catch (e) { res(''); } });
  const loadImage = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  const closeItem = (win) => ({ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) });
  const when = (ms) => { const d = new Date(ms || Date.now()); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };

  /* ======================================================================
     Código de Barras Mamute — gerador Code 128 (B) em SVG
     ====================================================================== */
  registerApp({
    id: 'barras', name: 'Código de Barras Mamute', icon: 'barras', w: 0.88, h: 0.86, minW: 290, minH: 270, top: 0.22, singleton: true,
    mount(body, win) {
      /* tabela padrão Code 128: 107 padrões (larguras barra/espaço alternadas) */
      const C128 = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
      const st = { text: 'MAMUTE-OS-210' };
      function buildSvg(text) {
        const s = String(text || '');
        if (!s.length) return { err: 'Digite um texto para gerar o código.' };
        for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) < 32 || s.charCodeAt(i) > 126) return { err: 'O Code 128 aceita letras, números e símbolos ASCII simples (sem acentos).' };
        const codes = [104];
        for (let i = 0; i < s.length; i++) codes.push(s.charCodeAt(i) - 32);
        let sum = 104; for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
        codes.push(sum % 103); codes.push(106);
        let x = 10, rects = '';
        codes.forEach((c) => { const p = C128[c]; for (let i = 0; i < p.length; i++) { const w = Number(p[i]); if (i % 2 === 0) rects += '<rect x="' + x + '" y="6" width="' + w + '" height="58"/>'; x += w; } });
        const W = x + 10;
        return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' 90" width="100%" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Código de barras ' + esc(s) + '"><rect width="' + W + '" height="90" fill="#fff"/><g fill="#000">' + rects + '</g><text x="' + (W / 2) + '" y="82" text-anchor="middle" font-family="monospace" font-size="11" fill="#000">' + esc(s) + '</text></svg>', W };
      }
      function render() {
        const r = buildSvg(st.text);
        body.innerHTML = '<section class="app-root pl pl-barras" data-app="barras">' +
          '<div class="pl-row"><label class="pl-field grow">Texto ou número<input class="field-input pl-mono" data-in="btext" value="' + esc(st.text) + '" maxlength="48" placeholder="Ex.: MAMUTE-210" autocomplete="off" spellcheck="false"></label><button class="btn primary" data-act="gen">' + Icons.sym('barcode') + 'Gerar</button></div>' +
          (r.err ? '<div class="pl-note warn">' + esc(r.err) + '</div>' : '<div class="bc-out" data-el="bcout">' + r.svg + '</div>') +
          '<div class="pl-row"><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar texto</button><button class="btn" data-act="save">' + Icons.sym('download') + 'Salvar SVG em Imagens</button></div>' +
          '<div class="pl-note">Código de barras Code 128-B de verdade, gerado no aparelho (lido por leitores de código de barras comuns). Para QR Code com link ou Wi-Fi, use o QR Mamute.</div></section>';
      }
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'btext') { st.text = ev.target.value; const r = buildSvg(st.text); const o = body.querySelector('[data-el="bcout"]'); if (o && !r.err) o.innerHTML = r.svg; } });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'gen') render();
        if (a.dataset.act === 'copy') K.copy(st.text, 'Texto copiado');
        if (a.dataset.act === 'save') { const r = buildSvg(st.text); if (r.err) { UI.toast(r.err, 1800); return; } const p = K.saveBytes(K.home('Imagens'), 'Barras-' + K.stamp() + '.svg', new TextEncoder().encode(r.svg)); if (p) { UI.toast('Salvo em Imagens: ' + FS.basename(p), 1800); UI.notify({ title: 'Código de Barras Mamute', text: 'SVG salvo em Mamute OS/Imagens', icon: Icons.app('barras') }); } else UI.toast('Não foi possível salvar', 1500); }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Código de Barras', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Editor Mamute — filtros, brilho, contraste, girar e espelhar imagens
     ====================================================================== */
  registerApp({
    id: 'editor', name: 'Editor Mamute', icon: 'editor', w: 0.96, h: 0.94, minW: 320, minH: 300, top: 0.18, singleton: true,
    mount(body, win) {
      const DIR = K.home('Imagens');
      const FILTS = [['Original', ''], ['P&B', 'grayscale(1)'], ['Sépia', 'sepia(.85)'], ['Invertido', 'invert(1)'], ['Vívido', 'saturate(1.9) contrast(1.06)'], ['Suave', 'saturate(.75) brightness(1.08)'], ['Quente', 'sepia(.35) saturate(1.35) brightness(1.04)'], ['Frio', 'hue-rotate(190deg) saturate(1.15)']];
      const st = { img: null, name: '', src: '', filt: 0, rot: 0, flip: false, br: 1, ct: 1, sa: 1, out: '' };
      function redraw() {
        const cv = body.querySelector('canvas'); if (!cv || !st.img) return;
        const im = st.img, sw = (st.rot % 180) ? im.naturalHeight : im.naturalWidth, sh = (st.rot % 180) ? im.naturalWidth : im.naturalHeight;
        const max = 1400, k = Math.min(1, max / Math.max(sw, sh));
        cv.width = Math.max(1, Math.round(sw * k)); cv.height = Math.max(1, Math.round(sh * k));
        const ctx = cv.getContext('2d');
        ctx.save(); ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.translate(cv.width / 2, cv.height / 2); ctx.rotate(st.rot * Math.PI / 180); ctx.scale(st.flip ? -1 : 1, 1);
        ctx.filter = 'brightness(' + st.br + ') contrast(' + st.ct + ') saturate(' + st.sa + ') ' + FILTS[st.filt][1];
        const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
        ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
      function render() {
        if (!st.img) {
          const pics = fsImages(DIR).slice(0, 8);
          body.innerHTML = '<section class="app-root pl pl-editor" data-app="editor">' +
            '<div class="pl-empty big">' + Icons.sym('image') + '<b>Abra uma imagem para editar</b><small>Escolha uma foto sua — ela é processada só neste aparelho.</small>' +
            '<div class="pl-row pl-center"><label class="btn primary ed-pick">' + Icons.sym('folder') + 'Escolher imagem<input type="file" accept="image/*" data-in="edfile" hidden></label></div>' +
            (pics.length ? '<div class="pl-sub">' + Icons.sym('image') + 'Últimas de Imagens Mamute</div><div class="ed-strip">' + pics.map((p) => '<button class="ed-thumb" data-path="' + esc(p) + '" title="' + esc(FS.basename(p)) + '"><img src="' + FS.uri(p) + '" alt="' + esc(FS.basename(p)) + '" loading="lazy"></button>').join('') + '</div>' : '') + '</div>' +
            '<div class="pl-note">Filtros: P&B, sépia, invertido, vívido, suave, quente e frio, com ajustes de brilho, contraste e saturação, girar 90° e espelhar. Salva como PNG em Mamute OS/Imagens.</div></section>';
          return;
        }
        body.innerHTML = '<section class="app-root pl pl-editor" data-app="editor">' +
          '<div class="pl-row ed-tools"><label class="btn ed-pick">' + Icons.sym('folder') + 'Abrir outra<input type="file" accept="image/*" data-in="edfile" hidden></label><div class="pl-chips">' + FILTS.map((f, i) => '<button class="chip' + (i === st.filt ? ' on' : '') + '" data-filt="' + i + '">' + f[0] + '</button>').join('') + '</div></div>' +
          '<div class="ed-stage"><canvas aria-label="Pré-visualização da imagem"></canvas></div>' +
          '<div class="pl-row ed-sliders"><label class="pl-field">Brilho<input type="range" min="0.5" max="1.6" step="0.02" value="' + st.br + '" data-rng="br"></label><label class="pl-field">Contraste<input type="range" min="0.5" max="1.6" step="0.02" value="' + st.ct + '" data-rng="ct"></label><label class="pl-field">Saturação<input type="range" min="0" max="2" step="0.02" value="' + st.sa + '" data-rng="sa"></label>' +
          '<div class="pl-chips"><button class="chip" data-act="rot">' + Icons.sym('refresh') + 'Girar</button><button class="chip" data-act="flip">' + Icons.sym('sort') + 'Espelhar</button><button class="chip" data-act="reset">' + Icons.sym('restore') + 'Originais</button></div>' +
          '<button class="btn primary" data-act="save">' + Icons.sym('download') + 'Salvar PNG</button></div>' +
          '<div class="pl-note">' + (st.out ? 'Salvo em: ' + esc(st.out) : 'A imagem original não é alterada: o Editor salva uma cópia em Mamute OS/Imagens.') + '</div></section>';
        redraw();
      }
      async function useSrc(src, name) {
        const im = await loadImage(src); if (!im) { UI.toast('Não foi possível abrir a imagem', 1600); return; }
        st.img = im; st.src = src; st.name = name || 'imagem'; st.rot = 0; st.flip = false; st.br = 1; st.ct = 1; st.sa = 1; st.filt = 0; st.out = '';
        render();
      }
      body.addEventListener('change', async (ev) => { if (ev.target.dataset.in === 'edfile') { const f = ev.target.files && ev.target.files[0]; if (!f) return; const u = await fileToDataUrl(f); if (u) useSrc(u, f.name); } });
      body.addEventListener('input', (ev) => { const k = ev.target.dataset.rng; if (!k) return; st[k] = Number(ev.target.value) || 1; redraw(); });
      body.addEventListener('click', async (ev) => {
        const th = ev.target.closest('[data-path]'); if (th) { const u = dataUrlFromFs(th.dataset.path); if (u) useSrc(u, FS.basename(th.dataset.path)); else UI.toast('Não foi possível abrir', 1500); return; }
        const f = ev.target.closest('[data-filt]'); if (f) { st.filt = Number(f.dataset.filt); body.querySelectorAll('[data-filt]').forEach((b) => b.classList.toggle('on', b === f)); redraw(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'rot') { st.rot = (st.rot + 90) % 360; redraw(); }
        if (a.dataset.act === 'flip') { st.flip = !st.flip; redraw(); }
        if (a.dataset.act === 'reset') { st.filt = 0; st.rot = 0; st.flip = false; st.br = 1; st.ct = 1; st.sa = 1; render(); }
        if (a.dataset.act === 'save') {
          const cv = body.querySelector('canvas'); if (!cv) return;
          cv.toBlob(async (blob) => {
            if (!blob) { UI.toast('Não foi possível salvar', 1500); return; }
            const p = await K.saveBlob(blob, DIR, 'Editada-' + K.stamp() + '.png');
            if (p) { st.out = 'Mamute OS/Imagens/' + FS.basename(p); const n = body.querySelector('.pl-note'); if (n) n.textContent = 'Salvo em: ' + st.out; UI.toast('Imagem salva em Imagens', 1600); UI.notify({ title: 'Editor Mamute', text: 'Imagem salva em Mamute OS/Imagens', icon: Icons.app('editor') }); }
            else UI.toast('Sem espaço ou pasta indisponível', 1600);
          }, 'image/png');
        }
      });
      render();
      return { onClose() { st.img = null; return true; } };
    },
    menus(win) { return [{ title: 'Editor', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Scanner Mamute — foto de documento tratada e salva em PDF
     ====================================================================== */
  registerApp({
    id: 'scanner', name: 'Scanner Mamute', icon: 'scanner', w: 0.94, h: 0.92, minW: 320, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const OUT = K.home('Documentos');
      const st = { img: null, doc: true, br: 1.12, ct: 1.35, out: '', pages: [] };
      function redraw() {
        const cv = body.querySelector('canvas'); if (!cv || !st.img) return;
        const im = st.img; const max = 1400, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        const ctx = cv.getContext('2d');
        ctx.filter = st.doc ? 'grayscale(1) brightness(' + st.br + ') contrast(' + st.ct + ')' : 'brightness(' + st.br + ') contrast(' + st.ct + ')';
        ctx.drawImage(im, 0, 0, cv.width, cv.height);
      }
      function buildPdf(jpeg, w, h) {
        const PW = 595.28, PH = 841.89;
        const sc = Math.min(PW / w, PH / h), dw = w * sc, dh = h * sc, dx = (PW - dw) / 2, dy = (PH - dh) / 2;
        const parts = []; let pos = 0; const off = {};
        const add = (d) => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : d; parts.push(u); pos += u.length; };
        const obj = (n, body, stream) => { off[n] = pos; add(n + ' 0 obj\n' + body + '\n'); if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); } add('endobj\n'); };
        add('%PDF-1.4\n');
        obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
        obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
        obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
        obj(4, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
        const cs = 'q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ' cm /Im0 Do Q';
        obj(5, '<< /Length ' + cs.length + ' >>', cs);
        const xref = pos;
        add('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map((n) => String(off[n]).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
        const out = new Uint8Array(pos); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; });
        return out;
      }
      function render() {
        if (!st.img) {
          body.innerHTML = '<section class="app-root pl pl-scanner" data-app="scanner">' +
            '<div class="pl-empty big">' + Icons.sym('scan') + '<b>Digitalize um documento</b><small>Tire uma foto ou escolha uma imagem: o Scanner realça o texto e salva em PDF (A4) dentro de Mamute OS/Documentos.</small>' +
            '<div class="pl-row pl-center"><label class="btn primary sc-pick">' + Icons.sym('camera') + 'Tirar foto ou escolher<input type="file" accept="image/*" capture="environment" data-in="scfile" hidden></label></div></div>' +
            '<div class="pl-note">O PDF gerado tem uma página A4 com a imagem em JPEG, aberto por qualquer leitor de PDF. Nada sai do aparelho.</div></section>';
          return;
        }
        body.innerHTML = '<section class="app-root pl pl-scanner" data-app="scanner">' +
          '<div class="pl-row sc-tools"><label class="btn sc-pick">' + Icons.sym('camera') + 'Outra foto<input type="file" accept="image/*" capture="environment" data-in="scfile" hidden></label><div class="pl-chips"><button class="chip' + (st.doc ? ' on' : '') + '" data-act="doc">' + Icons.sym('doc') + 'Documento (P&B)</button><button class="chip' + (!st.doc ? ' on' : '') + '" data-act="color">' + Icons.sym('image') + 'Colorido</button></div>' +
          '<label class="pl-field sc-rng">Contraste<input type="range" min="1" max="2.2" step="0.05" value="' + st.ct + '" data-rng="ct"></label>' +
          '<button class="btn primary" data-act="pdf">' + Icons.sym('doc') + 'Salvar PDF</button><button class="btn" data-act="png">' + Icons.sym('image') + 'PNG</button></div>' +
          '<div class="sc-stage"><canvas aria-label="Pré-visualização do documento"></canvas></div>' +
          '<div class="pl-note">' + (st.out ? 'Salvo em: ' + esc(st.out) : 'Ajuste o contraste e salve. O PDF fica em Mamute OS/Documentos com o nome Scan-AAAAMMDD-hhmmss.pdf.') + '</div></section>';
        redraw();
      }
      body.addEventListener('change', async (ev) => { if (ev.target.dataset.in === 'scfile') { const f = ev.target.files && ev.target.files[0]; if (!f) return; const u = await fileToDataUrl(f); if (!u) return; const im = await loadImage(u); if (!im) { UI.toast('Imagem inválida', 1400); return; } st.img = im; st.out = ''; render(); } });
      body.addEventListener('input', (ev) => { if (ev.target.dataset.rng === 'ct') { st.ct = Number(ev.target.value) || 1.3; redraw(); } });
      body.addEventListener('click', (ev) => {
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const cv = body.querySelector('canvas');
        if (a.dataset.act === 'doc') { st.doc = true; render(); }
        if (a.dataset.act === 'color') { st.doc = false; render(); }
        if (a.dataset.act === 'png') { if (!cv) return; cv.toBlob(async (blob) => { const p = blob && await K.saveBlob(blob, OUT, 'Scan-' + K.stamp() + '.png'); if (p) { st.out = 'Mamute OS/Documentos/' + FS.basename(p); render(); UI.toast('PNG salvo em Documentos', 1500); } else UI.toast('Não foi possível salvar', 1500); }, 'image/png'); }
        if (a.dataset.act === 'pdf') {
          if (!cv) return;
          const w = cv.width, h = cv.height;
          cv.toBlob(async (blob) => {
            if (!blob) { UI.toast('Não foi possível gerar o PDF', 1500); return; }
            const jpeg = new Uint8Array(await blob.arrayBuffer());
            const pdf = buildPdf(jpeg, w, h);
            const p = K.saveBytes(OUT, 'Scan-' + K.stamp() + '.pdf', pdf);
            if (p) { st.out = 'Mamute OS/Documentos/' + FS.basename(p) + ' (' + K.bytes(pdf.length) + ')'; const n = body.querySelector('.pl-note'); if (n) n.textContent = 'Salvo em: ' + st.out; UI.toast('PDF salvo em Documentos', 1700); UI.notify({ title: 'Scanner Mamute', text: 'PDF salvo: ' + FS.basename(p), icon: Icons.app('scanner') }); }
            else UI.toast('Sem espaço ou pasta indisponível', 1600);
          }, 'image/jpeg', 0.9);
        }
      });
      render();
      return { onClose() { st.img = null; return true; } };
    },
    menus(win) { return [{ title: 'Scanner', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Livros Mamute — leitor de .txt e .md com estante e progresso
     ====================================================================== */
  registerApp({
    id: 'livros', name: 'Livros Mamute', icon: 'livros', w: 0.94, h: 0.94, minW: 320, minH: 300, top: 0.2, singleton: true,
    mount(body, win) {
      const DIR = K.home('Livros');
      const PROG = LIB('Livros', 'progress.json');
      const DEMO = [
        { id: 'demo:mamute', title: 'A lenda do Mamute', text: 'Há muito tempo, quando o mundo ainda era jovem e as montanhas guardavam segredos, viveu um mamute de pelagem clara chamado Tuca.\n\nTuca não era o maior da manada, mas era o mais curioso. Gostava de observar as estrelas e de contar histórias para os filhotes nas noites frias.\n\nDizem que foi ele quem ensinou os primeiros povos a guardar o fogo, a desenhar mapas nas pedras e a dividir o alimento em partes iguais.\n\nQuando a neve cobria tudo, Tuca caminhava na frente abrindo passagem. Quando o sol voltava, ele erguia a tromba e anunciava a nova estação.\n\nE assim o mamute virou símbolo: força com calma, memória com alegria, e a certeza de que sempre há um caminho quando se caminha junto.' },
        { id: 'demo:dicas', title: 'Guia rápido do Mamute OS', text: 'Bem-vindo ao Mamute OS!\n\nA Área de Trabalho foi feita para ser limpa: relógio, um ou outro widget e o Dock com o essencial.\n\nToque no Launchpad do Dock para ver todos os aplicativos. Use o Spotlight (barra de menus, lupa, ou ⌘+Espaço) para abrir qualquer app ou pesquisar na internet.\n\nAs janelas podem ser arrastadas, encaixadas nas metades e redimensionadas pelos cantos. Toque e segure um app no Dock para ver opções.\n\nTodos os seus arquivos ficam em Mamute OS/Arquivos. Nada é enviado para servidores: o aparelho é seu.\n\nBom passeio!' },
      ];
      const st = { prog: K.readJSON(PROG, {}) || {}, open: null, text: '', fs: 16, scroll: 0 };
      function shelf() {
        const out = [];
        const r = FS.list(DIR);
        if (r && r.ok) r.entries.filter((e) => !e.dir && /\.(txt|md|markdown|texto)$/i.test(e.name)).forEach((e) => out.push({ id: 'fs:' + e.name, title: e.name.replace(/\.[^.]+$/, ''), size: e.size }));
        return DEMO.concat(out);
      }
      function readBook(b) {
        if (b.id.indexOf('demo:') === 0) return b.text;
        const r = FS.read(FS.join(DIR, b.id.slice(3))); return r && r.ok ? r.data : '';
      }
      function saveProg(id, pct) { st.prog[id] = Math.round(pct); K.writeJSON(PROG, st.prog); }
      function renderShelf() {
        const books = shelf();
        body.innerHTML = '<section class="app-root pl pl-livros" data-app="livros">' +
          '<div class="pl-row"><div class="pl-sub">' + Icons.sym('book') + 'Estante · ' + books.length + ' livro' + (books.length === 1 ? '' : 's') + '</div><label class="btn lv-add">' + Icons.sym('plus') + 'Adicionar .txt<input type="file" accept=".txt,.md,text/plain,text/markdown" data-in="lvfile" hidden></label></div>' +
          '<div class="pl-body"><div class="lv-grid">' + books.map((b) => { const p = st.prog[b.id] || 0; return '<button class="lv-card" data-book="' + esc(b.id) + '"><span class="lv-cover"><i>' + esc((b.title || '?').slice(0, 1).toUpperCase()) + '</i></span><b>' + esc(b.title) + '</b><small>' + (b.size ? K.bytes(b.size) : 'exemplo') + (p ? ' · ' + p + '%' : '') + '</small><span class="lv-bar"><i style="width:' + Math.min(100, p) + '%"></i></span></button>'; }).join('') + '</div></div>' +
          '<div class="pl-note">A estante lê arquivos .txt e .md de Mamute OS/Livros (e os dois exemplos incluídos). Use “Adicionar .txt” para trazer um livro do celular.</div></section>';
      }
      function renderReader() {
        const b = st.open;
        body.innerHTML = '<section class="app-root pl pl-livros lv-read" data-app="livros">' +
          '<div class="pl-row lv-top"><button class="btn" data-act="back">' + Icons.sym('chevronLeft') + 'Estante</button><b class="lv-title">' + esc(b.title) + '</b><div class="pl-chips"><button class="chip" data-act="minus" aria-label="Diminuir fonte">A−</button><button class="chip" data-act="plus" aria-label="Aumentar fonte">A+</button></div></div>' +
          '<div class="lv-page" data-el="lvpage" style="font-size:' + st.fs + 'px">' + st.text.split(/\n{2,}/).map((p) => '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>').join('') + '</div>' +
          '<div class="lv-foot"><span class="lv-bar"><i data-el="lvprog" style="width:' + (st.prog[b.id] || 0) + '%"></i></span><small data-el="lvpct">' + (st.prog[b.id] || 0) + '%</small></div></section>';
        const pg = body.querySelector('[data-el="lvpage"]'); if (pg) pg.scrollTop = 0;
      }
      function openBook(id) {
        const b = shelf().find((x) => x.id === id); if (!b) return;
        st.open = b; st.text = readBook(b) || '(arquivo vazio)'; renderReader();
      }
      body.addEventListener('change', async (ev) => {
        if (ev.target.dataset.in !== 'lvfile') return;
        const f = ev.target.files && ev.target.files[0]; if (!f) return;
        const txt = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsText(f); });
        FS.ensureDir(DIR); const p = FS.uniquePath(DIR, f.name); const w = FS.write(p, txt);
        if (w && w.ok) { UI.toast('Livro adicionado: ' + FS.basename(p), 1600); renderShelf(); } else UI.toast('Não foi possível salvar em Livros', 1600);
      });
      body.addEventListener('scroll', (ev) => { if (ev.target.dataset && ev.target.dataset.el === 'lvpage' && st.open) { const el = ev.target; const max = el.scrollHeight - el.clientHeight; const pct = max > 0 ? Math.min(100, Math.round(el.scrollTop / max * 100)) : 100; const bar = body.querySelector('[data-el="lvprog"]'); if (bar) bar.style.width = pct + '%'; const p = body.querySelector('[data-el="lvpct"]'); if (p) p.textContent = pct + '%'; clearTimeout(st.t); st.t = setTimeout(() => saveProg(st.open.id, pct), 500); } }, true);
      body.addEventListener('click', (ev) => {
        const bk = ev.target.closest('[data-book]'); if (bk) { openBook(bk.dataset.book); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'back') { st.open = null; renderShelf(); }
        if (a.dataset.act === 'plus') { st.fs = Math.min(26, st.fs + 2); renderReader(); }
        if (a.dataset.act === 'minus') { st.fs = Math.max(12, st.fs - 2); renderReader(); }
      });
      renderShelf();
      return { onClose() { if (st.open) saveProg(st.open.id, st.prog[st.open.id] || 0); return true; } };
    },
    menus(win) { return [{ title: 'Livros', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Downloads Mamute — arquivos baixados + baixar por link
     ====================================================================== */
  registerApp({
    id: 'downloads', name: 'Downloads Mamute', icon: 'downloads', w: 0.92, h: 0.9, minW: 300, minH: 280, top: 0.22, singleton: true,
    mount(body, win) {
      const DIR = K.home('Downloads');
      const st = { list: [], busy: [], msg: '' };
      function refresh() {
        FS.ensureDir(DIR);
        const r = FS.list(DIR);
        st.list = (r && r.ok) ? r.entries.filter((e) => !e.dir).sort((a, b) => (b.mtime || 0) - (a.mtime || 0)) : [];
        render();
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-downloads" data-app="downloads">' +
          '<div class="pl-row"><label class="pl-field grow">Baixar por link (https://…)<input class="field-input" data-in="dlurl" placeholder="https://exemplo.com/arquivo.pdf" autocomplete="off" spellcheck="false"></label><button class="btn primary" data-act="dl">' + Icons.sym('download') + 'Baixar</button></div>' +
          (st.busy.length ? '<div class="pl-note">' + st.busy.map((b) => Icons.sym('download') + ' ' + esc(b.name || b.url) + ' — ' + esc(b.state || 'baixando…')).join('<br>') + '</div>' : '') +
          (st.msg ? '<div class="pl-note warn">' + esc(st.msg) + '</div>' : '') +
          '<div class="pl-row"><div class="pl-sub">' + Icons.sym('folder') + 'Mamute OS/Downloads · ' + st.list.length + ' arquivo' + (st.list.length === 1 ? '' : 's') + '</div><button class="btn" data-act="open">' + Icons.sym('external') + 'Abrir no Arquivos</button></div>' +
          '<div class="pl-body pl-list">' + (st.list.length ? st.list.map((e) => '<div class="pl-item" data-name="' + esc(e.name) + '"><span class="pl-item-ico">' + Icons.sym(/\.(png|jpe?g|webp|gif)$/i.test(e.name) ? 'image' : /\.(mp3|wav|ogg|m4a)$/i.test(e.name) ? 'music' : /\.(mp4|webm|mkv)$/i.test(e.name) ? 'play' : /\.(zip|tar|gz|7z|rar)$/i.test(e.name) ? 'archive' : 'doc') + '</span><div class="pl-item-tx"><b>' + esc(e.name) + '</b><small>' + K.bytes(e.size) + ' · ' + when(e.mtime) + '</small></div><button class="icon-btn" data-del="' + esc(e.name) + '" aria-label="Mover para a lixeira">' + Icons.sym('trash') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('download') + '<b>Nenhum download ainda</b><small>Cole um link acima para baixar um arquivo direto para Mamute OS/Downloads.</small></div>') + '</div>' +
          '<div class="pl-note">No app Android o download é feito pelo Mamute em segundo plano e cai em Mamute OS/Downloads; na pré-visualização do computador depende do site permitir. Arquivos baixados não são executados automaticamente.</div></section>';
      }
      async function fetchDownload(url) {
        if (!/^https?:\/\//i.test(url)) { UI.toast('Use um link http:// ou https://', 1600); return; }
        const id = U.uid(); let name = (url.split('?')[0].split('/').pop() || 'arquivo.bin'); try { name = decodeURIComponent(name); } catch (e) {}
        if (window.Native && Native.downloadUrl && Native.isAndroid && Native.isAndroid()) {
          st.busy.push({ id, url, name, state: 'baixando…' }); render();
          Native.downloadUrl(id, url); return;
        }
        st.busy.push({ id, url, name, state: 'baixando…' }); render();
        try {
          const res = await fetch(url, { mode: 'cors' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const blob = await res.blob();
          const p = await K.saveBlob(blob, DIR, name);
          st.busy = st.busy.filter((b) => b.id !== id);
          if (!p) { st.msg = 'Não foi possível salvar em Downloads.'; render(); return; }
          UI.toast('Baixado: ' + FS.basename(p) + ' (' + K.bytes(blob.size) + ')', 1800);
          UI.notify({ title: 'Downloads Mamute', text: FS.basename(p) + ' salvo em Mamute OS/Downloads', icon: Icons.app('downloads') });
          refresh();
        } catch (e) {
          st.busy = st.busy.filter((b) => b.id !== id);
          st.msg = 'O site não permitiu o download direto daqui (' + ((e && e.message) || 'sem conexão') + '). No app Android, o download é feito pelo Mamute e costuma funcionar; se não, abra o link no Navegador Mamute.';
          render();
        }
      }
      const onNative = (ev) => {
        if (!ev || ev.event !== 'download') return;
        const b = st.busy.find((x) => x.id === ev.id); if (!b) return;
        if (ev.state === 'progress') { b.state = 'baixando… ' + K.bytes(ev.downloaded || 0) + (ev.total ? ' de ' + K.bytes(ev.total) : ''); render(); return; }
        st.busy = st.busy.filter((x) => x.id !== ev.id);
        if (ev.ok) { st.msg = ''; UI.toast('Baixado: ' + (ev.name || b.name), 1700); UI.notify({ title: 'Downloads Mamute', text: (ev.name || b.name) + ' salvo em Mamute OS/Downloads', icon: Icons.app('downloads') }); }
        else { st.msg = 'O download falhou: ' + (ev.error || 'sem conexão'); UI.toast('Download falhou', 1600); }
        refresh();
      };
      if (window.Bus && Bus.on) Bus.on('native', onNative);
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.in === 'dlurl') { ev.preventDefault(); const u = (ev.target.value || '').trim(); if (u) fetchDownload(u); } });
      body.addEventListener('click', (ev) => {
        const dl = ev.target.closest('[data-del]'); if (dl) { const p = FS.join(DIR, dl.dataset.del); const r = FS.moveToTrash(p); if (r && r.ok) { UI.toast('Movido para a Lixeira', 1400); refresh(); } else UI.toast('Não foi possível mover', 1400); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        if (a.dataset.act === 'dl') { const u = (body.querySelector('[data-in="dlurl"]').value || '').trim(); if (!u) { UI.toast('Cole um link para baixar', 1400); return; } fetchDownload(u); }
        if (a.dataset.act === 'open') WM.open('finder', { path: DIR });
      });
      refresh();
      return { onClose() { if (window.Bus && Bus.off) Bus.off('native', onNative); return true; } };
    },
    menus(win) { return [{ title: 'Downloads', items: [{ label: 'Abrir pasta Downloads', icon: 'folder', action: () => WM.open('finder', { path: K.home('Downloads') }) }, closeItem(win)] }]; },
  });

  /* ======================================================================
     Lixeira Mamute — ver, restaurar e esvaziar a lixeira
     ====================================================================== */
  registerApp({
    id: 'lixeira', name: 'Lixeira Mamute', icon: 'trash', w: 0.9, h: 0.88, minW: 300, minH: 270, top: 0.22, singleton: true,
    mount(body, win) {
      const TRASH = FS.join(FS.home(), '.Trash');
      const st = { list: [], total: 0 };
      function refresh() {
        FS.ensureDir(TRASH);
        const r = FS.list(TRASH);
        st.list = (r && r.ok) ? r.entries : [];
        st.total = st.list.reduce((s, e) => s + (Number(e.size) || 0), 0);
        render();
      }
      function render() {
        body.innerHTML = '<section class="app-root pl pl-lixeira" data-app="lixeira">' +
          '<div class="pl-row"><div class="pl-sub">' + Icons.sym('trash') + 'Lixeira · ' + st.list.length + ' item(ns) · ' + K.bytes(st.total) + '</div><button class="btn danger" data-act="empty">' + Icons.sym('trash') + 'Esvaziar lixeira</button></div>' +
          '<div class="pl-body pl-list">' + (st.list.length ? st.list.map((e) => '<div class="pl-item" data-name="' + esc(e.name) + '"><span class="pl-item-ico">' + Icons.sym(e.dir ? 'folder' : 'doc') + '</span><div class="pl-item-tx"><b>' + esc(e.name) + '</b><small>' + (e.dir ? 'Pasta' : K.bytes(e.size)) + ' · ' + when(e.mtime) + '</small></div><button class="btn lx-rest" data-rest="' + esc(e.name) + '">' + Icons.sym('restore') + 'Restaurar</button><button class="icon-btn" data-del="' + esc(e.name) + '" aria-label="Apagar para sempre">' + Icons.sym('xmark') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('trash') + '<b>A lixeira está vazia</b><small>Arquivos apagados no Arquivos Mamute aparecem aqui antes de sumir de vez.</small></div>') + '</div>' +
          '<div class="pl-note">“Restaurar” devolve o item para Mamute OS/Documentos (com o mesmo nome, ou numerado se já existir). Esvaziar a lixeira apaga de vez e não dá para desfazer.</div></section>';
      }
      body.addEventListener('click', async (ev) => {
        const rs = ev.target.closest('[data-rest]'); if (rs) {
          const dest = FS.uniquePath(K.home('Documentos'), rs.dataset.rest); FS.ensureDir(K.home('Documentos'));
          const r = FS.mv(FS.join(TRASH, rs.dataset.rest), dest);
          if (r && r.ok) { UI.toast('Restaurado em Documentos: ' + FS.basename(dest), 1800); refresh(); } else UI.toast('Não foi possível restaurar', 1500);
          return;
        }
        const dl = ev.target.closest('[data-del]'); if (dl) { const r = FS.rm(FS.join(TRASH, dl.dataset.del)); if (r && r.ok) { UI.toast('Apagado para sempre', 1400); refresh(); } else UI.toast('Não foi possível apagar', 1400); return; }
        const a = ev.target.closest('[data-act]'); if (a && a.dataset.act === 'empty') {
          if (!st.list.length) { UI.toast('A lixeira já está vazia', 1400); return; }
          const ok = await UI.sheet({ title: 'Esvaziar a lixeira?', message: st.list.length + ' item(ns) serão apagados para sempre. Não dá para desfazer.', confirmLabel: 'Esvaziar', danger: true });
          if (!ok) return;
          FS.emptyTrash(); UI.toast('Lixeira esvaziada', 1500); refresh();
        }
      });
      refresh();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Lixeira', items: [closeItem(win)] }]; },
  });

  /* ======================================================================
     Navegador Mamute — abas, endereço/pesquisa, favoritos e histórico.
     No app Android, sites que bloqueiam iframe abrem no visualizador
     integrado (WebView nativo do Mamute, sem sair para o Chrome).
     ====================================================================== */
  registerApp({
    id: 'navegador', name: 'Navegador Mamute', icon: 'navegador', w: 0.99, h: 0.99, minW: 320, minH: 300, top: 0.1, singleton: true,
    mount(body, win, opts) {
      const FAV = LIB('Navegador', 'favoritos.json'), HIS = LIB('Navegador', 'historico.json');
      const START = 'mamute://inicio', FAVP = 'mamute://favoritos', HISP = 'mamute://historico';
      const QUICK = [['Google', 'https://www.google.com/'], ['YouTube', 'https://www.youtube.com/'], ['Wikipédia', 'https://pt.wikipedia.org/'], ['GitHub', 'https://github.com/'], ['DuckDuckGo', 'https://duckduckgo.com/'], ['Mamute OS', 'https://github.com/f31093268-afk/Mamute-OS-beta']];
      const BLOCK = ['google.', 'youtube.com', 'youtu.be', 'facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'tiktok.com', 'whatsapp.com', 'amazon.', 'netflix.com', 'spotify.com', 'github.com', 'linkedin.com', 'openai.com', 'chatgpt.com', 'claude.ai', 'bing.com', 'reddit.com', 'mercadolivre.com', 'mercadopago.com', 'ifood.com.br', 'nubank.com.br', 'globo.com', 'uol.com.br', 'terra.com.br', 'canva.com', 'perplexity.ai', 'copilot.microsoft.com', 'roblox.com', 'kwai.com', 'shopee.com.br', 'magazineluiza.com.br', 'americanas.com.br', 'casasbahia.com.br', 'discord.com', 'telegram.org', 'pinterest.', 'twitch.tv', 'yahoo.com', 'live.com', 'microsoft.com', 'apple.com', 'icloud.com', 'correios.com.br', 'caixa.gov.br', 'itau.com.br', 'bradesco.com.br', 'santander.com.br', 'bb.com.br', 'magalu.com', 'gov.br'];
      const blocksHost = (h) => !!h && BLOCK.some((d) => h === d || h.endsWith('.' + d) || h.indexOf('.' + d) >= 0 || (d.slice(-1) === '.' && h.indexOf(d) >= 0));
      const hostOf = (u) => { try { if (/^https?:/i.test(u)) return new URL(u).hostname.replace(/^www\./, ''); if (/^data:/i.test(u)) return 'Página local'; return ''; } catch (e) { return ''; } };
      const isInternal = (u) => u === START || u === FAVP || u === HISP;
      let favs = K.readJSON(FAV, []); if (!Array.isArray(favs)) favs = [];
      let his = K.readJSON(HIS, []); if (!Array.isArray(his)) his = [];
      const saveFavs = () => K.writeJSON(FAV, favs);
      const saveHis = () => K.writeJSON(HIS, his.slice(0, 120));
      const newTab = (url) => ({ id: U.uid(), url: url || START, title: url && url !== START ? (hostOf(url) || 'Página') : 'Início', hist: [], hi: -1, loading: false, loaded: false, blocked: false, reader: false });
      let tabs = [newTab()], cur = 0, frameUrl = '', ignoreLoad = false, timer = 0;
      body.innerHTML = '<section class="app-root nv" data-app="navegador">' +
        '<div class="nv-tabs" data-el="nvtabs"></div>' +
        '<div class="nv-bar"><button class="icon-btn" data-act="back" aria-label="Voltar">' + Icons.sym('chevronLeft') + '</button><button class="icon-btn" data-act="fwd" aria-label="Avançar">' + Icons.sym('chevronRight') + '</button><button class="icon-btn" data-act="reload" aria-label="Recarregar">' + Icons.sym('refresh') + '</button>' +
        '<div class="nv-addr"><span class="nv-lock" data-el="nvlock">' + Icons.sym('globe') + '</span><input class="field-input" data-in="nvaddr" placeholder="Pesquise ou digite um endereço" autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Endereço ou pesquisa"></div>' +
        '<button class="icon-btn nv-read" data-act="read" aria-label="Modo leitura" title="Modo leitura"><span class="nv-aa">Aa</span></button><button class="icon-btn nv-star" data-act="star" aria-label="Favoritar">' + Icons.sym('star') + '</button><button class="icon-btn" data-act="menu" aria-label="Menu do navegador">' + Icons.sym('ellipsis') + '</button></div>' +
        '<div class="nv-view" data-el="nvview"><iframe class="nv-frame" data-el="nvframe" title="Página aberta" allow="fullscreen; autoplay; clipboard-read; clipboard-write"></iframe><div class="nv-inner" data-el="nvinner"></div><div class="nv-block" data-el="nvblock"></div><div class="nv-reader" data-el="nvreader"></div></div>' +
        '<div class="nv-status" data-el="nvstat"></div></section>';
      const tabsEl = body.querySelector('[data-el="nvtabs"]'), addr = body.querySelector('[data-in="nvaddr"]'), frame = body.querySelector('[data-el="nvframe"]');
      const innerEl = body.querySelector('[data-el="nvinner"]'), blockEl = body.querySelector('[data-el="nvblock"]'), viewEl = body.querySelector('[data-el="nvview"]'), statEl = body.querySelector('[data-el="nvstat"]'), readerEl = body.querySelector('[data-el="nvreader"]');
      let rdSize = 17;
      const tab = () => tabs[cur];
      function normUrl(q) {
        let s = String(q || '').trim();
        if (!s) return '';
        if (/^mamute:\/\//i.test(s)) return s.toLowerCase();
        if (/^(https?|data|about):/i.test(s)) return s;
        if (/\s/.test(s) || !/^[^\s/]+\.[a-z]{2,}([\/:?#]|$)/i.test(s)) return 'https://www.google.com/search?q=' + encodeURIComponent(s);
        return 'https://' + s;
      }
      function chrome() {
        const t = tab();
        tabsEl.innerHTML = tabs.map((x, i) => '<button class="nv-tab' + (i === cur ? ' on' : '') + '" data-tab="' + i + '" title="' + esc(x.title) + '">' + Icons.sym(isInternal(x.url) ? (x.url === START ? 'home' : x.url === FAVP ? 'star' : 'history') : 'globe') + '<span>' + esc(x.title) + '</span><i data-close="' + i + '" aria-label="Fechar aba">' + Icons.sym('xmark') + '</i></button>').join('') + (tabs.length < 8 ? '<button class="nv-newtab" data-act="newtab" aria-label="Nova aba" title="Nova aba">' + Icons.sym('plus') + '</button>' : '');
        if (document.activeElement !== addr) addr.value = isInternal(t.url) ? '' : t.url;
        addr.placeholder = t.url === START ? 'Pesquise ou digite um endereço' : 'Digite um endereço ou pesquise';
        body.querySelector('[data-el="nvlock"]').innerHTML = Icons.sym(/^https:/i.test(t.url) ? 'lock' : isInternal(t.url) ? 'home' : 'globe');
        const sb = body.querySelector('[data-act="star"]'); if (sb) sb.classList.toggle('on', favs.some((f) => f.url === t.url));
        const rb = body.querySelector('[data-act="read"]'); if (rb) rb.classList.toggle('on', !!t.reader);
        body.querySelector('[data-act="back"]').disabled = t.hi <= 0;
        body.querySelector('[data-act="fwd"]').disabled = t.hi >= t.hist.length - 1;
        statEl.textContent = isInternal(t.url) ? '' : t.reader ? hostOf(t.url) + ' · modo leitura' : t.blocked ? 'Este site não permite ser exibido dentro de outra página' : t.loading ? 'Carregando ' + hostOf(t.url) + '…' : hostOf(t.url) + (t.loaded ? ' · carregado' : '');
      }
      function setFrame(url) { if (frameUrl !== url) { frameUrl = url; ignoreLoad = false; try { frame.src = url; } catch (e) {} } }
      function pageStart() {
        return '<div class="nv-page nv-start"><div class="nv-hero">' + Icons.mammoth('nv-logo') + '<b>Navegador Mamute</b><small>Pesquise ou digite um endereço na barra acima</small></div>' +
          '<div class="nv-quick">' + QUICK.map(([n, u]) => '<button class="nv-q" data-go="' + u + '"><span>' + n.slice(0, 1) + '</span><b>' + n + '</b></button>').join('') + '</div>' +
          (favs.length ? '<div class="nv-sec">' + Icons.sym('star') + 'Favoritos</div><div class="nv-links">' + favs.slice(0, 8).map((f) => '<button class="nv-link" data-go="' + esc(f.url) + '"><b>' + esc(f.title || hostOf(f.url)) + '</b><small>' + esc(hostOf(f.url)) + '</small></button>').join('') + '</div>' : '') +
          (his.length ? '<div class="nv-sec">' + Icons.sym('history') + 'Recentes</div><div class="nv-links">' + his.slice(0, 6).map((h) => '<button class="nv-link" data-go="' + esc(h.url) + '"><b>' + esc(h.title || hostOf(h.url)) + '</b><small>' + esc(hostOf(h.url)) + '</small></button>').join('') + '</div>' : '') +
          '<div class="pl-note">Dica: toque na estrela da barra para guardar a página nos Favoritos. O histórico e os favoritos ficam em Mamute OS/Library/Navegador.</div></div>';
      }
      function pageFavs() {
        return '<div class="nv-page"><div class="nv-sec big">' + Icons.sym('star') + 'Favoritos · ' + favs.length + '</div>' + (favs.length ? favs.map((f) => '<div class="nv-row"><button class="nv-link grow" data-go="' + esc(f.url) + '"><b>' + esc(f.title || hostOf(f.url)) + '</b><small>' + esc(f.url) + '</small></button><button class="icon-btn" data-unfav="' + esc(f.url) + '" aria-label="Remover favorito">' + Icons.sym('trash') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('star') + '<b>Nenhum favorito ainda</b><small>Abra uma página e toque na estrela.</small></div>') + '</div>';
      }
      function pageHis() {
        return '<div class="nv-page"><div class="nv-row nv-hhead"><div class="nv-sec big">' + Icons.sym('history') + 'Histórico · ' + his.length + '</div><button class="btn" data-act="clearhis">' + Icons.sym('trash') + 'Limpar tudo</button></div>' + (his.length ? his.map((h, i) => '<div class="nv-row"><button class="nv-link grow" data-go="' + esc(h.url) + '"><b>' + esc(h.title || hostOf(h.url)) + '</b><small>' + esc(h.url) + ' · ' + when(h.at) + '</small></button><button class="icon-btn" data-rmhis="' + i + '" aria-label="Remover do histórico">' + Icons.sym('xmark') + '</button></div>').join('') : '<div class="pl-empty big">' + Icons.sym('history') + '<b>Histórico vazio</b><small>As páginas que você abrir aparecem aqui.</small></div>') + '</div>';
      }
      function pageBlock() {
        const t = tab(); const h = hostOf(t.url);
        const native = window.Native && Native.isAndroid && Native.isAndroid();
        return '<div class="nv-page nv-blocked"><div class="nv-bico">' + Icons.sym('shield') + '</div><b>' + esc(h || 'Esta página') + ' não abre dentro de outra página</b><small>O site manda o navegador não mostrar o conteúdo dentro de janelas de outros apps. ' + (native ? 'Use o visualizador integrado do Mamute OS — ele abre a página com o WebView do próprio Mamute, em paisagem, sem sair para o Chrome.' : 'Você pode tentar abrir aqui mesmo (alguns sites funcionam) ou abrir no navegador do sistema.') + '</small>' +
          '<div class="pl-row pl-center"><button class="btn primary" data-act="native">' + Icons.sym('external') + (native ? 'Abrir no visualizador integrado' : 'Abrir no navegador do sistema') + '</button><button class="btn" data-act="force">' + Icons.sym('refresh') + 'Tentar aqui mesmo</button><button class="btn" data-act="copylink">' + Icons.sym('copy') + 'Copiar link</button></div></div>';
      }
      function view() {
        const t = tab();
        if (t.reader) { viewEl.dataset.mode = 'read'; return; }
        if (isInternal(t.url)) { viewEl.dataset.mode = 'inner'; innerEl.innerHTML = t.url === START ? pageStart() : t.url === FAVP ? pageFavs() : pageHis(); }
        else if (t.blocked) { viewEl.dataset.mode = 'block'; blockEl.innerHTML = pageBlock(); }
        else { viewEl.dataset.mode = 'frame'; setFrame(t.url); }
      }
      function load(u) {
        const t = tab();
        t.url = u; t.loaded = false; t.blocked = false; t.reader = false; t.loading = !isInternal(u);
        t.title = u === START ? 'Início' : u === FAVP ? 'Favoritos' : u === HISP ? 'Histórico' : (hostOf(u) || 'Página');
        clearTimeout(timer);
        if (!isInternal(u)) {
          if (blocksHost(hostOf(u))) { t.blocked = true; t.loading = false; }
          his.unshift({ url: u, title: t.title, at: Date.now() });
          his = his.filter((x, i, a) => i === 0 || x.url !== a[i - 1].url).slice(0, 120);
          saveHis();
          if (!t.blocked) timer = setTimeout(() => { if (t.loading) { t.loading = false; t.blocked = true; chrome(); view(); } }, 7000);
        }
        chrome(); view();
      }
      function go(q) {
        const u = normUrl(q); if (!u) return;
        const t = tab();
        if (u === t.url && !isInternal(u)) { reload(); return; }
        t.hist = t.hist.slice(0, t.hi + 1); t.hist.push(u); t.hi = t.hist.length - 1;
        load(u);
      }
      function reload() {
        const t = tab();
        if (isInternal(t.url)) { view(); return; }
        if (t.blocked) { t.blocked = false; t.loading = true; chrome(); view(); return; }
        t.loading = true; t.loaded = false; chrome();
        ignoreLoad = true; try { frame.src = 'about:blank'; } catch (e) {}
        setTimeout(() => { ignoreLoad = false; try { frame.src = t.url; } catch (e) {} }, 40);
        clearTimeout(timer); timer = setTimeout(() => { if (t.loading) { t.loading = false; t.blocked = true; chrome(); view(); } }, 7000);
      }
      function openUrl(u) {
        const t = tab();
        if (t.url !== START || t.hist.length) { tabs.push(newTab()); cur = tabs.length - 1; }
        go(u);
      }
      function switchTab(i) { if (i === cur || !tabs[i]) return; cur = i; chrome(); view(); }
      function closeTab(i) {
        if (!tabs[i]) return;
        if (tabs.length === 1) { tabs = [newTab()]; cur = 0; } else { tabs.splice(i, 1); if (cur >= tabs.length) cur = tabs.length - 1; else if (i < cur) cur--; }
        chrome(); view();
      }
      /* v2.2.0 — Modo leitura: extrai o texto principal da página aberta (funciona em páginas acessíveis; no Android o visualizador integrado também tem o seu botão Aa) */
      function readerText(d) {
        try {
          const clone = d.body.cloneNode(true);
          clone.querySelectorAll('script,style,noscript,nav,header,footer,aside,form,iframe,svg,button,select,input,textarea,video,audio,canvas,figure,menu,[role="navigation"],[role="banner"],[role="contentinfo"],[aria-hidden="true"]').forEach((n) => n.remove());
          const main = clone.querySelector('article, main, [role="main"]') || clone;
          const clean = (x) => String(x || '').replace(/\s+/g, ' ').trim();
          const sel = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,dd,figcaption,td,th';
          const nodes = Array.from(main.querySelectorAll(sel)).filter((n) => !(n.parentElement && n.parentElement.closest(sel)));
          let txt = nodes.map((n) => clean(n.textContent)).filter((x) => x.length > 0);
          if (txt.length < 2) txt = clean(main.textContent).split(/\s{2,}|\n+/).map(clean).filter((x) => x.length > 0);
          return { title: clean(d.title), lines: txt };
        } catch (e) { return null; }
      }
      function drawReader() {
        const b = readerEl.querySelector('[data-el="nvrdbody"]'); if (b) b.style.fontSize = rdSize + 'px';
      }
      function toggleReader() {
        const t = tab();
        if (isInternal(t.url)) { UI.toast('Abra uma página para usar o modo leitura', 1400); return; }
        if (t.reader) { t.reader = false; chrome(); view(); return; }
        if (t.blocked) { UI.toast('Esta página não pode ser lida aqui', 1400); return; }
        let d = null;
        try { d = frame.contentDocument; } catch (e) { d = null; }
        if (!d || !d.body) { UI.toast('Modo leitura indisponível para este site', 1600); return; }
        const got = readerText(d);
        const text = got ? got.lines.join(' ') : '';
        if (!got || text.length < 60) { UI.toast('Pouco texto nesta página para o modo leitura', 1600); return; }
        t.reader = true;
        readerEl.innerHTML = '<div class="nv-rd-head"><div class="nv-rd-ttl"><b>' + esc(got.title || t.title || hostOf(t.url)) + '</b><small>' + esc(hostOf(t.url)) + ' · ' + got.lines.length + ' linhas · ' + text.split(/\s+/).length + ' palavras</small></div>' +
          '<div class="nv-rd-tools"><button class="icon-btn" data-act="rd-" aria-label="Diminuir letra" title="Diminuir letra">A−</button><button class="icon-btn" data-act="rd+" aria-label="Aumentar letra" title="Aumentar letra">A+</button><button class="icon-btn" data-act="read" aria-label="Fechar modo leitura" title="Fechar modo leitura">' + Icons.sym('xmark') + '</button></div></div>' +
          '<div class="nv-rd-body" data-el="nvrdbody" style="font-size:' + rdSize + 'px">' + got.lines.map((p) => '<p>' + esc(p) + '</p>').join('') + '</div>' +
          '<div class="nv-rd-foot">' + Icons.sym('book') + ' Modo leitura · texto extraído da página, sem menus nem anúncios</div>';
        chrome(); view();
      }
      frame.addEventListener('load', () => {
        if (ignoreLoad) return;
        const t = tab(); if (isInternal(t.url) || t.blocked) return;
        clearTimeout(timer);
        if (t.loading) { t.loading = false; t.loaded = true; try { const d = frame.contentDocument; if (d && d.title) t.title = String(d.title).slice(0, 40); } catch (e) {} chrome(); }
        else t.loaded = true;
        if (t.reader) { t.reader = false; chrome(); view(); }
      });
      addr.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); const v = addr.value.trim(); if (v) { addr.blur(); go(v); } } });
      addr.addEventListener('focus', () => { setTimeout(() => { try { addr.select(); } catch (e) {} }, 20); });
      body.addEventListener('click', (ev) => {
        const cl = ev.target.closest('[data-close]'); if (cl) { ev.stopPropagation(); closeTab(Number(cl.dataset.close)); return; }
        const tb = ev.target.closest('[data-tab]'); if (tb) { switchTab(Number(tb.dataset.tab)); return; }
        const g = ev.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; }
        const uf = ev.target.closest('[data-unfav]'); if (uf) { favs = favs.filter((f) => f.url !== uf.dataset.unfav); saveFavs(); chrome(); view(); UI.toast('Favorito removido', 1200); return; }
        const rh = ev.target.closest('[data-rmhis]'); if (rh) { his.splice(Number(rh.dataset.rmhis), 1); saveHis(); view(); return; }
        const a = ev.target.closest('[data-act]'); if (!a) return;
        const t = tab();
        switch (a.dataset.act) {
          case 'back': if (t.hi > 0) { t.hi--; load(t.hist[t.hi]); } break;
          case 'fwd': if (t.hi < t.hist.length - 1) { t.hi++; load(t.hist[t.hi]); } break;
          case 'reload': reload(); break;
          case 'read': toggleReader(); break;
          case 'rd+': rdSize = Math.min(26, rdSize + 2); drawReader(); break;
          case 'rd-': rdSize = Math.max(13, rdSize - 2); drawReader(); break;
          case 'newtab': if (tabs.length < 8) { tabs.push(newTab()); cur = tabs.length - 1; chrome(); view(); } else UI.toast('Máximo de 8 abas', 1300); break;
          case 'star': {
            if (isInternal(t.url)) { UI.toast('Abra uma página para favoritar', 1300); break; }
            const i = favs.findIndex((f) => f.url === t.url);
            if (i >= 0) { favs.splice(i, 1); UI.toast('Removido dos favoritos', 1200); } else { favs.unshift({ url: t.url, title: t.title || hostOf(t.url), at: Date.now() }); UI.toast('Adicionado aos favoritos', 1200); }
            saveFavs(); chrome(); if (isInternal(t.url)) view();
            break;
          }
          case 'menu': {
            const r = a.getBoundingClientRect();
            const native = window.Native && Native.isAndroid && Native.isAndroid();
            const items = [
              { label: 'Página inicial', icon: 'home', action: () => go(START) },
              { label: 'Nova aba', icon: 'plus', action: () => { if (tabs.length < 8) { tabs.push(newTab()); cur = tabs.length - 1; chrome(); view(); } } },
              { label: 'Favoritos', icon: 'star', action: () => go(FAVP) },
              { label: 'Histórico', icon: 'history', action: () => go(HISP) },
              { label: 'Modo leitura', icon: 'book', disabled: () => isInternal(t.url), action: () => toggleReader() },
              { sep: true },
              { label: native ? 'Abrir no visualizador integrado' : 'Abrir no navegador do sistema', icon: 'external', disabled: () => isInternal(t.url), action: () => { if (!isInternal(t.url)) openExternal(t.url); } },
              { label: 'Copiar endereço', icon: 'copy', disabled: () => isInternal(t.url), action: () => K.copy(t.url, 'Endereço copiado') },
              { label: 'Compartilhar página', icon: 'share', disabled: () => isInternal(t.url), action: () => UI.share({ title: t.title || hostOf(t.url), url: t.url }) },
            ];
            UI.menu(Math.round(r.left - 120), Math.round(r.bottom + 4), items);
            break;
          }
          case 'clearhis': his = []; saveHis(); view(); UI.toast('Histórico limpo', 1300); break;
          case 'force': t.blocked = false; t.loading = true; chrome(); view(); clearTimeout(timer); timer = setTimeout(() => { if (t.loading) { t.loading = false; t.blocked = true; chrome(); view(); } }, 7000); break;
          case 'native': openExternal(t.url); break;
          case 'copylink': K.copy(t.url, 'Link copiado'); break;
        }
      });
      function openExternal(url) {
        const native = window.Native && Native.isAndroid && Native.isAndroid();
        if (native && Native.openInAppBrowser) Native.openInAppBrowser(url);
        else { UI.toast('Abrindo no navegador do sistema…', 1300); Native.openUrl(url); }
      }
      chrome(); view();
      if (opts && opts.url) openUrl(opts.url);
      return {
        onReopen(o) { if (o && o.url) openUrl(o.url); },
        onClose() { clearTimeout(timer); saveHis(); return true; },
      };
    },
    menus(win) { return [{ title: 'Navegador Mamute', items: [{ label: 'Nova aba', icon: 'plus', action: () => { const b = win.el.querySelector('[data-act="newtab"]'); if (b) b.click(); } }, { label: 'Favoritos', icon: 'star', action: () => WM.open('navegador', { url: 'mamute://favoritos' }) }, { label: 'Histórico', icon: 'history', action: () => WM.open('navegador', { url: 'mamute://historico' }) }, closeItem(win)] }]; },
  });
})();
