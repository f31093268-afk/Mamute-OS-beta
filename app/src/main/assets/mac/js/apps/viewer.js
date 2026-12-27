/* ==========================================================================
   Mamute — apps/viewer.js
   Visualizador Mamute: abre arquivos de Windows, macOS, Linux e da web.
     • Texto e código com números de linha e realce de sintaxe
     • Imagens (inclusive SVG), áudio e vídeo de verdade (Blob URL, sem rede)
     • PDF (tenta mostrar dentro do app; os detalhes sempre aparecem)
     • Arquivos compactados: lista, pré-visualiza o que está dentro e extrai
     • Programas e pacotes (.exe, .dll, .msi, .dmg, .pkg, .deb, .rpm, .so,
       .dylib, .AppImage…): tipo, plataforma, arquitetura, assinatura e hexdump
       — somente inspeção: nada é executado.
   ========================================================================== */
(() => {
  const MIME = {
    png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', ico: 'image/x-icon', avif: 'image/avif',
    mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac',
    mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', ogv: 'video/ogg', '3gp': 'video/3gpp', mkv: 'video/x-matroska',
    pdf: 'application/pdf', txt: 'text/plain;charset=utf-8', md: 'text/markdown;charset=utf-8', json: 'application/json', html: 'text/html;charset=utf-8', htm: 'text/html;charset=utf-8',
  };
  const ICON_KIND = { text: 'doc', code: 'code', image: 'image', audio: 'music', video: 'video', archive: 'archive', pdf: 'pdf', exe: 'exe', diskimage: 'exe', font: 'doc', app: 'folder', other: 'doc' };
  const HASH_LANG = /^(py|pyw|sh|bash|zsh|fish|rb|pl|yml|yaml|toml|ini|cfg|conf|properties|r|dockerfile|makefile|mk|cmake|env|gitignore|editorconfig|desktop|service|ps1|cmakelists\.txt|\.bashrc|\.zshrc|\.profile|\.env)$/i;
  const MAX_TEXT = 300000;
  const MAX_LINES = 4000;

  function esc(s) { return U.esc(String(s == null ? '' : s)); }

  /* ------------------------------------------------------------ realce de sintaxe leve */
  function hlLine(line, hash) {
    const src = '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/|<!--[\\s\\S]*?-->' + (hash ? '|#[^\\n]*' : '') + ')' +
      '|("(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`)' +
      '|\\b(function|const|let|var|if|else|elif|for|while|return|class|new|import|export|from|def|try|except|finally|print|public|private|static|void|int|float|double|string|bool|boolean|true|false|null|None|True|False|await|async|this|self|switch|case|break|continue|struct|enum|package|fn|mut|use|pub|echo|fi|done|then|do|cd|ls|cat|rem|goto|set|local|end|in|and|or|not|is|with|as|pass|raise|lambda|yield|typeof|instanceof|delete|extends|implements|interface|type|namespace|using|template|typename|virtual|override|constexpr|auto|unsigned|char|long|short|sizeof|include|define|endif|ifdef|ifndef|pragma|function)\\b' +
      '|\\b(\\d+(?:\\.\\d+)?)\\b';
    let re;
    try { re = new RegExp(src, 'g'); } catch (e) { return esc(line); }
    let out = '', last = 0, m;
    while ((m = re.exec(line))) {
      if (m[0] === '') { re.lastIndex++; continue; }
      out += esc(line.slice(last, m.index));
      if (m[1]) out += '<span class="tk-c">' + esc(m[0]) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(m[0]) + '</span>';
      else if (m[3]) out += '<span class="tk-k">' + esc(m[0]) + '</span>';
      else out += '<span class="tk-n">' + esc(m[0]) + '</span>';
      last = m.index + m[0].length;
    }
    out += esc(line.slice(last));
    return out;
  }
  function renderCode(text, ext) {
    const hash = HASH_LANG.test(ext || '');
    const lines = text.split('\n');
    const many = lines.length > MAX_LINES;
    const use = many ? lines.slice(0, MAX_LINES) : lines;
    const html = use.map((l, i) => `<div class="vw-l"><span class="vw-ln">${i + 1}</span><span class="vw-lt">${hlLine(l, hash) || ' '}</span></div>`).join('');
    return { html, lines: lines.length, shown: use.length, many };
  }

  /* ------------------------------------------------------------ app */
  function mount(body, win, opts) {
    const st = { path: null, info: null, bytes: null, tab: 'preview', urls: [], history: [], result: null, arc: null, busy: false };
    body.innerHTML = `
      <div class="vw app-root">
        <div class="app-toolbar vw-bar">
          <button class="icon-btn vw-back hidden" type="button" aria-label="Voltar">${Icons.sym('chevronLeft')}</button>
          <span class="vw-fico"></span>
          <div class="vw-ftxt"><div class="vw-name">Visualizador Mamute</div><div class="vw-sub">Abra um arquivo para começar</div></div>
          <span class="vw-badge hidden"></span>
          <span class="tb-grow"></span>
          <div class="vw-tabs hidden" role="tablist">
            <button class="vw-tab on" data-tab="preview" role="tab">${Icons.sym('eye', '', 2)}<span>Pré-visualizar</span></button>
            <button class="vw-tab" data-tab="details" role="tab">${Icons.sym('info', '', 2)}<span>Detalhes</span></button>
          </div>
          <button class="btn vw-extract hidden" type="button">${Icons.sym('archive', '', 2)}<span>Extrair aqui</span></button>
          <button class="icon-btn vw-reveal hidden" type="button" aria-label="Mostrar no Arquivos Mamute" title="Mostrar no Arquivos Mamute">${Icons.sym('folder', '', 2)}</button>
        </div>
        <div class="vw-body">
          <div class="vw-pane vw-preview"></div>
          <div class="vw-pane vw-details hidden"></div>
        </div>
        <div class="vw-foot"></div>
      </div>`;
    const root = body.querySelector('.vw');
    const el = (s) => root.querySelector(s);
    const previewEl = el('.vw-preview');
    const detailsEl = el('.vw-details');
    const footEl = el('.vw-foot');

    function revoke() {
      st.urls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} });
      st.urls = [];
    }
    function blobUrl(bytes, mime) {
      const u = URL.createObjectURL(new Blob([bytes], { type: mime || 'application/octet-stream' }));
      st.urls.push(u);
      return u;
    }
    function setTab(tab) {
      st.tab = tab;
      root.querySelectorAll('.vw-tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
      previewEl.classList.toggle('hidden', tab !== 'preview');
      detailsEl.classList.toggle('hidden', tab !== 'details');
    }
    function foot(html) { footEl.innerHTML = html || ''; }

    /* ------------------------------------------------ cabeçalho */
    function renderHead() {
      const i = st.info;
      el('.vw-name').textContent = i.name;
      el('.vw-sub').textContent = i.label + ' · ' + i.sizeText;
      el('.vw-fico').innerHTML = Icons.app(ICON_KIND[i.kind] || 'doc');
      const b = el('.vw-badge');
      b.className = 'vw-badge plat-' + (i.color || 'any');
      b.innerHTML = `<i></i>${esc(i.platform)}`;
      b.classList.remove('hidden');
      el('.vw-tabs').classList.remove('hidden');
      el('.vw-extract').classList.toggle('hidden', !i.extractable);
      el('.vw-reveal').classList.remove('hidden');
      el('.vw-back').classList.toggle('hidden', st.history.length < 2);
    }

    /* ------------------------------------------------ texto */
    function textPane(text, ext, note) {
      const r = renderCode(text, ext);
      return `<div class="vw-text">${note ? `<div class="vw-tip">${esc(note)}</div>` : ''}
        <div class="vw-code" tabindex="0">${r.html}</div>
        <div class="vw-codestat">${r.many ? `Mostrando ${r.shown} de ${r.lines} linhas` : r.lines + (r.lines === 1 ? ' linha' : ' linhas')} · ${MamuteFiles.fmtBytes(new TextEncoder().encode(text).length)} de texto</div></div>`;
    }

    /* ------------------------------------------------ inspetor (programas, pacotes, binários) */
    function inspectPane(info, bytes) {
      const ico = Icons.app(ICON_KIND[info.kind] || 'doc');
      const kv = info.details.map((d) => `<div class="vw-kv-i"><span class="vw-kv-k">${esc(d.k)}</span><span class="vw-kv-v">${esc(d.v)}</span></div>`).join('');
      const hex = MamuteFiles.hexdump(bytes, 160).join('\n');
      return `<div class="vw-inspect">
        <div class="vw-insp-card">
          <div class="vw-insp-head">
            <div class="vw-insp-ico">${ico}</div>
            <div class="vw-insp-txt">
              <div class="vw-insp-name">${esc(info.name)}</div>
              <div class="vw-insp-label">${esc(info.label)}</div>
              <div class="vw-chips">
                <span class="vw-chip plat-${info.color}"><i></i>${esc(info.platform)}</span>
                ${info.ext ? `<span class="vw-chip">.${esc(info.ext)}</span>` : ''}
                <span class="vw-chip">${esc(info.sizeText)}</span>
                <span class="vw-chip mono">${esc(info.signature)}</span>
              </div>
            </div>
          </div>
          ${info.warning ? `<div class="vw-warn">${Icons.sym('shieldCheck', '', 1.8)}<span>${esc(info.warning)}</span></div>` : ''}
          ${kv ? `<div class="vw-kv">${kv}</div>` : ''}
        </div>
        <div class="vw-insp-note">${Icons.sym('info', '', 1.8)}<span>${esc(info.note || 'O Mamute mostra o tipo, o tamanho e a assinatura deste arquivo.')}</span></div>
        <div class="vw-hex-wrap">
          <div class="vw-sec-h">${Icons.sym('code', '', 2)}Assinatura e primeiros bytes <span>hexdump · ${Math.min(bytes.length, 160)} de ${bytes.length} bytes</span></div>
          <pre class="vw-hex">${esc(hex)}</pre>
        </div>
      </div>`;
    }

    /* ------------------------------------------------ compactados */
    function fmtTime(ms) {
      try { const d = new Date(ms); return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
    }
    function arcEntryIcon(name, dir) {
      if (dir) return Icons.app('folder');
      return FS.iconFor({ name, dir: false });
    }
    function arcPreview(entry) {
      const host = root.querySelector('.vw-arc-prev');
      if (!host) return;
      if (!entry) { host.innerHTML = `<div class="vw-arc-hint">${Icons.sym('eye', '', 1.8)}<span>Toque em um arquivo da lista para espiar o conteúdo sem extrair.</span></div>`; return; }
      const nm = entry.name.replace(/\/$/, '').split('/').pop();
      const kind = FS.kindOf(nm);
      const data = entry.data || new Uint8Array(0);
      let inner = '';
      if (entry.dir) inner = `<div class="vw-arc-hint"><span>Pasta — abra um arquivo de dentro dela.</span></div>`;
      else if (kind === 'image' && data.length && data.length < 3 * 1024 * 1024) {
        const u = blobUrl(data, MIME[MamuteFiles.extOf(nm)] || 'image/*');
        inner = `<div class="vw-arc-img"><img alt="${esc(nm)}" src="${u}"></div>`;
      } else if (MamuteArchive.isTextLike(data)) {
        const txt = MamuteArchive.decodeText(data.subarray(0, 60000));
        const r = renderCode(txt, MamuteFiles.extOf(nm));
        inner = `<div class="vw-arc-code">${r.html}</div>${data.length > 60000 ? '<div class="vw-tip">Mostrando o começo do arquivo.</div>' : ''}`;
      } else {
        inner = `<pre class="vw-hex">${esc(MamuteFiles.hexdump(data, 128).join('\n'))}</pre><div class="vw-tip">Pré-visualização de texto não disponível — mostrando a assinatura e os primeiros bytes.</div>`;
      }
      host.innerHTML = `<div class="vw-arc-prev-h">${arcEntryIcon(nm, entry.dir)}<span class="vw-arc-prev-n">${esc(entry.name)}</span><span class="vw-arc-prev-s">${entry.dir ? 'Pasta' : MamuteFiles.fmtBytes(entry.size)}</span></div>${inner}`;
    }
    function archivePane(info, bytes) {
      let list;
      try { list = MamuteArchive.list(bytes, info.name); } catch (e) {
        return `<div class="vw-inspect"><div class="vw-insp-card"><div class="vw-insp-head"><div class="vw-insp-ico">${Icons.app('archive')}</div><div class="vw-insp-txt"><div class="vw-insp-name">${esc(info.name)}</div><div class="vw-insp-label">${esc(info.label)}</div></div></div><div class="vw-warn">${Icons.sym('info', '', 1.8)}<span>Não foi possível ler o conteúdo: ${esc(e.message)}</span></div></div></div>`;
      }
      const entries = list.entries || [];
      if (list.unsupported || !entries.length) {
        return `<div class="vw-inspect"><div class="vw-insp-card"><div class="vw-insp-head"><div class="vw-insp-ico">${Icons.app('archive')}</div><div class="vw-insp-txt"><div class="vw-insp-name">${esc(info.name)}</div><div class="vw-insp-label">${esc(info.label)}</div><div class="vw-chips"><span class="vw-chip plat-${info.color}"><i></i>${esc(info.platform)}</span><span class="vw-chip">${esc(info.sizeText)}</span></div></div></div>
          <div class="vw-warn">${Icons.sym('shieldCheck', '', 1.8)}<span>O formato ${esc(list.format)} é reconhecido, mas a extração não é suportada no Mamute. Use ZIP, TAR, TAR.GZ ou GZ para extrair aqui.</span></div>
          ${info.details.length ? `<div class="vw-kv">${info.details.map((d) => `<div class="vw-kv-i"><span class="vw-kv-k">${esc(d.k)}</span><span class="vw-kv-v">${esc(d.v)}</span></div>`).join('')}</div>` : ''}
        </div><div class="vw-hex-wrap"><div class="vw-sec-h">${Icons.sym('code', '', 2)}Primeiros bytes</div><pre class="vw-hex">${esc(MamuteFiles.hexdump(bytes, 160).join('\n'))}</pre></div></div>`;
      }
      // Extrai em memória para permitir espiar cada arquivo
      let full = [];
      try { full = MamuteArchive.extract(bytes, info.name); } catch (e) { full = []; }
      const byName = {};
      full.forEach((f) => { byName[f.name] = f; });
      st.arc = { entries, byName };
      const files = entries.filter((e) => !e.dir);
      const totalU = files.reduce((s, e) => s + (e.size || 0), 0);
      const rows = entries.slice(0, 400).map((e, idx) => {
        const nm = e.dir ? e.name : e.name;
        return `<button class="vw-arc-row${e.dir ? ' dir' : ''}" type="button" data-arc="${idx}">
          <span class="vw-arc-ico">${arcEntryIcon(nm, e.dir)}</span>
          <span class="vw-arc-name">${esc(nm)}</span>
          <span class="vw-arc-size">${e.dir ? '—' : MamuteFiles.fmtBytes(e.size)}</span>
          <span class="vw-arc-method">${esc(e.method || '')}</span>
        </button>`;
      }).join('');
      return `<div class="vw-arc">
        <div class="vw-arc-head">
          <div class="vw-arc-ico-big">${Icons.app('archive')}</div>
          <div class="vw-arc-htxt">
            <div class="vw-arc-title">${esc(list.format)} <span>· ${files.length} ${files.length === 1 ? 'arquivo' : 'arquivos'}${entries.length > files.length ? ' · ' + (entries.length - files.length) + ' pasta(s)' : ''}</span></div>
            <div class="vw-arc-sub">Compactado ${esc(info.sizeText)} · descompactado ${esc(MamuteFiles.fmtBytes(totalU))} · toque para espiar</div>
          </div>
          ${info.extractable ? `<button class="btn vw-arc-extract" type="button">${Icons.sym('download', '', 2)}<span>Extrair tudo</span></button>` : ''}
        </div>
        <div class="vw-arc-cols">
          <div class="vw-arc-list" tabindex="0">${rows}${entries.length > 400 ? `<div class="vw-tip">Mostrando os primeiros 400 itens de ${entries.length}.</div>` : ''}</div>
          <div class="vw-arc-prev"></div>
        </div>
      </div>`;
    }

    /* ------------------------------------------------ pré-visualização */
    function renderPreview() {
      const info = st.info, bytes = st.bytes;
      const p = info.preview;
      if (p === 'text') {
        const t = MamuteArchive.decodeText(bytes.subarray(0, MAX_TEXT));
        previewEl.innerHTML = textPane(t, info.ext, bytes.length > MAX_TEXT ? 'Arquivo grande: mostrando os primeiros ' + MamuteFiles.fmtBytes(MAX_TEXT) + '.' : '');
        return;
      }
      if (p === 'image') {
        const u = blobUrl(bytes, MIME[info.ext] || 'image/*');
        previewEl.innerHTML = `<div class="vw-media"><div class="vw-img-wrap"><img class="vw-img" alt="${esc(info.name)}" src="${u}"></div><div class="vw-media-cap">${Icons.sym('image', '', 2)}<span>${esc(info.label)} · ${esc(info.sizeText)}</span></div></div>`;
        const img = previewEl.querySelector('img');
        if (img) img.addEventListener('error', () => { previewEl.innerHTML = `<div class="vw-fallback">${Icons.sym('image', '', 1.6)}<div class="vw-fb-t">Não foi possível desenhar esta imagem</div><div class="vw-fb-s">O formato ${esc(info.label)} pode não ser suportado pelo Android. Veja os Detalhes.</div></div>`; });
        return;
      }
      if (p === 'audio') {
        const u = blobUrl(bytes, MIME[info.ext] || 'audio/*');
        previewEl.innerHTML = `<div class="vw-media vw-audio"><div class="vw-disc">${Icons.app('music')}</div><div class="vw-audio-name">${esc(info.name)}</div><div class="vw-audio-sub">${esc(info.label)} · ${esc(info.sizeText)}</div><audio class="vw-audio-el" controls preload="metadata" src="${u}"></audio><div class="vw-media-cap">${Icons.sym('volume', '', 2)}<span>O áudio toca aqui dentro, sem internet.</span></div></div>`;
        const a = previewEl.querySelector('audio');
        if (a) a.addEventListener('error', () => { previewEl.innerHTML = `<div class="vw-fallback">${Icons.sym('volume', '', 1.6)}<div class="vw-fb-t">Este áudio não tocou no aparelho</div><div class="vw-fb-s">O formato ${esc(info.label)} pode precisar de outro codec. Os detalhes do arquivo continuam disponíveis.</div></div>`; });
        return;
      }
      if (p === 'video') {
        const u = blobUrl(bytes, MIME[info.ext] || 'video/*');
        previewEl.innerHTML = `<div class="vw-media"><div class="vw-video-wrap"><video class="vw-video" controls preload="metadata" playsinline src="${u}"></video></div><div class="vw-media-cap">${Icons.sym('play', '', 2)}<span>${esc(info.label)} · ${esc(info.sizeText)}</span></div></div>`;
        const v = previewEl.querySelector('video');
        if (v) v.addEventListener('error', () => { previewEl.innerHTML = `<div class="vw-fallback">${Icons.sym('play', '', 1.6)}<div class="vw-fb-t">Este vídeo não tocou no aparelho</div><div class="vw-fb-s">O codec do ${esc(info.label)} pode não ser suportado pelo Android. Abra “Player de Vídeo” para os formatos do sistema, ou veja os Detalhes.</div></div>`; });
        return;
      }
      if (p === 'pdf') {
        const u = blobUrl(bytes, 'application/pdf');
        const det = info.details.map((d) => `<span class="vw-chip">${esc(d.k)}: ${esc(d.v)}</span>`).join('');
        previewEl.innerHTML = `<div class="vw-pdf"><div class="vw-pdf-info">${Icons.app('pdf')}<div><div class="vw-pdf-name">${esc(info.name)}</div><div class="vw-chips">${det}<span class="vw-chip">${esc(info.sizeText)}</span></div></div></div>
          <div class="vw-pdf-frame"><embed class="vw-pdf-el" type="application/pdf" src="${u}"></div>
          <div class="vw-pdf-note">${Icons.sym('info', '', 1.8)}<span>O PDF é aberto aqui dentro. Se o Android não mostrar o documento, toque em “Detalhes” para ver páginas, versão e assinatura — ou use o “Player de Vídeo”/navegador do aparelho.</span></div></div>`;
        return;
      }
      if (p === 'archive') {
        previewEl.innerHTML = archivePane(info, bytes);
        const extBtn = previewEl.querySelector('.vw-arc-extract');
        if (extBtn) extBtn.addEventListener('click', extract);
        arcPreview(null);
        const listEl = previewEl.querySelector('.vw-arc-list');
        if (listEl) listEl.addEventListener('click', (e) => {
          const b = e.target.closest('.vw-arc-row');
          if (!b) return;
          listEl.querySelectorAll('.vw-arc-row').forEach((r) => r.classList.toggle('sel', r === b));
          const en = st.arc.entries[Number(b.dataset.arc)];
          const f = st.arc.byName[en.name];
          arcPreview({ name: en.name, dir: en.dir, size: en.size, data: f ? f.data : new Uint8Array(0) });
        });
        return;
      }
      previewEl.innerHTML = inspectPane(info, bytes);
    }

    function renderDetails() {
      const info = st.info;
      const path = st.path.replace(FS.home(), '~');
      const stt = FS.stat(st.path);
      const rows = [
        ['Nome', info.name], ['Tipo', info.label], ['Plataforma', info.platform], ['Tamanho', info.sizeText + ' (' + info.size + ' bytes)'],
        ['Extensão', info.ext ? '.' + info.ext : '—'], ['Assinatura', info.signature + (info.magic ? '  (' + info.magic + ')' : '')],
        ['Caminho', path], ['Modificado', stt.mtime ? fmtTime(stt.mtime) : '—'],
      ].concat(info.details.map((d) => [d.k, d.v]));
      const hex = MamuteFiles.hexdump(st.bytes, 256).join('\n');
      detailsEl.innerHTML = `<div class="vw-details">
        <div class="vw-det-card">
          <div class="vw-det-head">${Icons.app(ICON_KIND[info.kind] || 'doc')}<div><div class="vw-det-name">${esc(info.name)}</div><div class="vw-det-sub">${esc(info.label)}</div></div></div>
          <div class="vw-kv two">${rows.map(([k, v]) => `<div class="vw-kv-i"><span class="vw-kv-k">${esc(k)}</span><span class="vw-kv-v">${esc(v)}</span></div>`).join('')}</div>
        </div>
        ${info.note ? `<div class="vw-insp-note">${Icons.sym('info', '', 1.8)}<span>${esc(info.note)}</span></div>` : ''}
        <div class="vw-hex-wrap"><div class="vw-sec-h">${Icons.sym('code', '', 2)}Primeiros bytes <span>hexdump · ${Math.min(st.bytes.length, 256)} de ${st.bytes.length} bytes</span></div><pre class="vw-hex">${esc(hex)}</pre></div>
      </div>`;
    }

    function renderFoot() {
      const i = st.info;
      if (st.result) {
        const r = st.result;
        foot(`<span class="vw-foot-ok">${Icons.sym('checkCircle', '', 2)}Extraído: ${r.files} ${r.files === 1 ? 'arquivo' : 'arquivos'}${r.dirs ? ' e ' + r.dirs + ' pasta(s)' : ''} · ${MamuteFiles.fmtBytes(r.bytes)}</span><button class="vw-foot-btn" type="button" data-open="${esc(r.target)}">${Icons.sym('folder', '', 2)}Abrir pasta</button><span class="tb-grow"></span><span class="vw-foot-path">${esc(r.target.replace(FS.home(), '~'))}</span>`);
        return;
      }
      const bits = [];
      if (i.extractable) bits.push('Compactado de verdade: dá para listar, espiar e extrair.');
      else if (i.kind === 'exe') bits.push('Somente inspeção — nada é executado.');
      else if (i.preview === 'pdf') bits.push('PDF de verdade.');
      else if (i.preview === 'text') bits.push('Dá para ler e editar no TextEdit.');
      foot(bits.length ? `<span class="vw-foot-i">${Icons.sym('info', '', 1.8)}${esc(bits.join(' '))}</span>` : '');
    }

    /* ------------------------------------------------ abrir arquivo */
    function openFile(path, fromBack) {
      if (!path) return;
      const stt = FS.stat(path);
      if (!stt.exists) { UI.toast('Arquivo não encontrado'); return; }
      if (stt.dir) { WM.open('finder', { path }); return; }
      let r;
      try { r = FS.readBytes(path, 24 * 1024 * 1024); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
      if (!r || !r.ok) { UI.toast('Não foi possível ler: ' + ((r && r.error) || 'erro')); return; }
      revoke();
      st.path = path;
      st.bytes = r.bytes;
      st.info = MamuteFiles.detect(FS.basename(path), r.bytes);
      if (r.truncated) { st.info.warning = st.info.warning || 'Arquivo muito grande: só os primeiros 24 MB foram lidos.'; }
      st.result = null;
      st.arc = null;
      if (!fromBack) {
        if (st.history[st.history.length - 1] !== path) st.history.push(path);
        if (st.history.length > 20) st.history.shift();
      }
      renderHead();
      renderPreview();
      renderDetails();
      setTab(st.tab || 'preview');
      renderFoot();
      WM.setTitle(win, st.info.name, st.info.label);
      try { Store.addRecent(path); } catch (e) {}
    }
    function goBack() {
      if (st.history.length < 2) return;
      st.history.pop();
      openFile(st.history[st.history.length - 1], true);
    }

    /* ------------------------------------------------ extrair */
    function extract() {
      const i = st.info;
      if (!i || !i.extractable) { UI.toast('Este arquivo não pode ser extraído'); return; }
      try {
        U.haptic(8);
        const r = MamuteArchive.extractTo(st.bytes, i.name, FS.dirname(st.path));
        st.result = r;
        renderFoot();
        UI.toast('Extraído em ' + FS.basename(r.target), 1800);
        Bus.emit('fs', { path: FS.dirname(st.path) });
      } catch (e) {
        UI.toast('Não deu para extrair: ' + (e.message || e), 2200);
      }
    }

    /* ------------------------------------------------ tela inicial */
    function startScreen() {
      const dirs = [FS.join(FS.home(), 'Documentos/Exemplos'), FS.join(FS.home(), 'Downloads'), FS.join(FS.home(), 'Área de Trabalho')];
      const files = [];
      dirs.forEach((d) => {
        const r = FS.list(d);
        if (r && r.ok) r.entries.filter((e) => !e.dir && !e.hidden && !e.virtual).forEach((e) => files.push({ path: FS.join(d, e.name), name: e.name, dir: e.dir }));
      });
      const items = files.slice(0, 10).map((f) => {
        const info = MamuteFiles.detect(f.name, new Uint8Array(0));
        return `<button class="vw-sf" type="button" data-path="${esc(f.path)}"><span class="vw-sf-ico">${FS.iconFor({ name: f.name, dir: false })}</span><span class="vw-sf-txt"><span class="vw-sf-n">${esc(f.name)}</span><span class="vw-sf-s">${esc(info.label)}</span></span><span class="vw-sf-plat plat-${info.color}"><i></i>${esc(info.platform)}</span></button>`;
      }).join('');
      const types = [
        ['archive', 'ZIP · TAR · TAR.GZ · GZ'], ['pdf', 'PDF'], ['image', 'PNG · JPG · GIF · WEBP · SVG'], ['music', 'MP3 · WAV · M4A · FLAC'],
        ['video', 'MP4 · WEBM · MKV'], ['code', 'Texto e código'], ['exe', 'Windows · macOS · Linux'],
      ].map(([k, t]) => `<span class="vw-ty">${Icons.app(k)}<span>${esc(t)}</span></span>`).join('');
      previewEl.innerHTML = `<div class="vw-start">
        <div class="vw-hero">
          <div class="vw-hero-ico">${Icons.app('viewer')}</div>
          <div class="vw-hero-txt"><div class="vw-hero-t">Visualizador Mamute</div><div class="vw-hero-s">Abre arquivos de Windows, macOS e Linux — e mostra o que cada um é.</div></div>
        </div>
        <div class="vw-types">${types}</div>
        ${items ? `<div class="vw-sec-h">${Icons.sym('folder', '', 2)}Para experimentar <span>toque para abrir</span></div><div class="vw-sf-list">${items}</div>` : `<div class="vw-tip">Nenhum arquivo encontrado em Documentos, Downloads ou Área de Trabalho. Abra o Arquivos Mamute para procurar em outro lugar.</div>`}
        <div class="vw-start-actions"><button class="btn vw-go-finder" type="button">${Icons.sym('folder', '', 2)}<span>Abrir Arquivos Mamute</span></button><span class="vw-tip">Os arquivos compactados podem ser extraídos aqui mesmo. Programas de outros sistemas são só inspecionados: nada é executado.</span></div>
      </div>`;
      detailsEl.innerHTML = `<div class="vw-details"><div class="vw-empty-det">${Icons.sym('info', '', 1.6)}<div>Abra um arquivo para ver tipo, plataforma, assinatura e hexdump.</div></div></div>`;
      foot('');
      previewEl.querySelectorAll('.vw-sf').forEach((b) => b.addEventListener('click', () => openFile(b.dataset.path)));
      const gf = previewEl.querySelector('.vw-go-finder');
      if (gf) gf.addEventListener('click', () => WM.open('finder'));
    }

    /* ------------------------------------------------ eventos */
    root.addEventListener('click', (e) => {
      const t = e.target.closest('.vw-tab');
      if (t) { U.haptic(6); setTab(t.dataset.tab); return; }
      if (e.target.closest('.vw-extract')) { extract(); return; }
      if (e.target.closest('.vw-back')) { goBack(); return; }
      if (e.target.closest('.vw-reveal')) { if (st.path) WM.open('finder', { path: FS.dirname(st.path) }); return; }
      const op = e.target.closest('[data-open]');
      if (op) { WM.open('finder', { path: op.dataset.open }); return; }
    });

    /* ------------------------------------------------ início */
    startScreen();
    if (opts && opts.path) setTimeout(() => openFile(opts.path), 0);

    return {
      openFile, extract, setTab, goBack,
      get path() { return st.path; },
      get info() { return st.info; },
      onReopen(o) { if (o && o.path) openFile(o.path); },
      onResize(d) { root.classList.toggle('narrow', !!(d && d.narrow)); },
      onClose() { revoke(); return true; },
    };
  }

  registerApp({
    id: 'viewer', name: 'Visualizador Mamute', icon: 'viewer', w: 0.97, h: 0.94, minW: 300, minH: 300, top: 0.3,
    menus(win) {
      const inst = () => win.inst || {};
      return [
        { title: 'Arquivo', items: [
          { label: 'Extrair aqui', icon: 'archive', action: () => inst().extract && inst().extract() },
          { label: 'Abrir no TextEdit', icon: 'text', action: () => { if (inst().path) WM.open('textedit', { path: inst().path }); } },
          { sep: true },
          { label: 'Mostrar no Arquivos Mamute', icon: 'folder', action: () => { if (inst().path) WM.open('finder', { path: FS.dirname(inst().path) }); } },
          { label: 'Escolher outro arquivo…', icon: 'folder', action: () => WM.open('finder') },
          { sep: true },
          { label: 'Fechar Janela', shortcut: '⌘W', action: () => WM.close(win) },
        ] },
        { title: 'Visualizar', items: [
          { label: 'Pré-visualizar', icon: 'eye', action: () => inst().setTab && inst().setTab('preview') },
          { label: 'Detalhes e assinatura', icon: 'info', action: () => inst().setTab && inst().setTab('details') },
          { sep: true },
          { label: 'Voltar', icon: 'chevronLeft', action: () => inst().goBack && inst().goBack() },
        ] },
      ];
    },
    mount,
  });
  window.Viewer = { open: (path) => WM.open('viewer', { path }) };
})();
