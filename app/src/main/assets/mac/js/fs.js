/* ==========================================================================
   Mamute — fs.js
   Path helpers + a friendly layer over the sandboxed filesystem exposed by
   the Android bridge. Everything lives inside the app's private storage.
   ========================================================================== */
const FS = (() => {
  const LOCAL = {
    Desktop: 'Área de Trabalho',
    Documents: 'Documentos',
    Downloads: 'Downloads',
    Pictures: 'Imagens',
    Music: 'Música',
    Movies: 'Filmes',
    Applications: 'Aplicativos',
    Library: 'Biblioteca',
    Trash: 'Lixeira',
    Users: 'Usuários',
    Notes: 'Notas',
    System: 'Sistema',
  };

  const home = () => '/Users/' + (Store.get('username') || 'usuario');

  function join(...parts) {
    return '/' + parts.filter((p) => p != null && p !== '').map((p) => String(p).replace(/^\/+|\/+$/g, '')).filter(Boolean).join('/');
  }

  function normalize(p) {
    const out = [];
    for (const seg of String(p || '/').split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') { out.pop(); continue; }
      out.push(seg);
    }
    return '/' + out.join('/');
  }

  function resolve(cwd, p) {
    if (p == null || p === '') return cwd || '/';
    let s = String(p).trim();
    if (s === '~') s = home();
    else if (s.startsWith('~/')) s = home() + s.slice(1);
    if (!s.startsWith('/')) s = (cwd === '/' ? '' : cwd) + '/' + s;
    return normalize(s);
  }

  const basename = (p) => { const n = normalize(p); return n === '/' ? '/' : n.slice(n.lastIndexOf('/') + 1); };
  const dirname = (p) => { const n = normalize(p); const i = n.lastIndexOf('/'); return i <= 0 ? '/' : n.slice(0, i); };

  function localize(name) { return LOCAL[name] || name; }
  function displayName(path) { return localize(basename(path)); }

  function isVirtual(p) { return normalize(p) === '/Applications'; }

  function appsEntries() {
    const list = [];
    (window.AppRegistry ? Object.values(window.AppRegistry) : []).forEach((a) => {
      if (a.hidden || a.id === 'launchpad' || a.id === 'trash') return;
      list.push({ name: a.name + '.app', dir: true, size: 0, mtime: Date.now(), virtual: true, appId: a.id, kind: 'app' });
    });
    return list;
  }

  function list(path) {
    const p = normalize(path);
    if (isVirtual(p)) return { ok: true, entries: appsEntries().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')) };
    const r = Native.fsList(p);
    if (!r.ok) return r;
    r.entries.sort((a, b) => {
      if (a.dir !== b.dir) return a.dir ? -1 : 1;
      return a.name.localeCompare(b.name, 'pt-BR', { numeric: true, sensitivity: 'base' });
    });
    return r;
  }

  function stat(path) {
    const p = normalize(path);
    if (isVirtual(p)) return { ok: true, exists: true, dir: true, size: 0, mtime: Date.now(), name: 'Applications' };
    return Native.fsStat(p);
  }

  function exists(path) { return !!stat(path).exists; }
  function read(path) { return Native.fsRead(normalize(path)); }
  function write(path, content) { const r = Native.fsWrite(normalize(path), content); if (r.ok) Bus.emit('fs', { path: dirname(path) }); return r; }

  /* ------------------------------------------------------------ bytes (binário) */
  function bytesToB64(u8) {
    let s = '';
    const chunk = 0x8000;
    for (let i = 0; i < u8.length; i += chunk) s += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
    return btoa(s);
  }
  function b64ToBytes(b64) {
    const bin = atob(String(b64 || ''));
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }
  function readBytes(path, max) {
    const r = Native.fsReadB64(normalize(path), max || 0);
    if (!r || !r.ok) return r || { ok: false, error: 'Falha ao ler' };
    return { ok: true, bytes: b64ToBytes(r.data), size: r.size, read: r.read, truncated: !!r.truncated };
  }
  function writeBytes(path, u8) {
    const r = Native.fsWriteB64(normalize(path), bytesToB64(u8));
    if (r && r.ok) Bus.emit('fs', { path: dirname(path) });
    return r || { ok: false, error: 'Falha ao salvar' };
  }
  function mkdir(path) { const r = Native.fsMkdir(normalize(path)); if (r.ok) Bus.emit('fs', { path: dirname(path) }); return r; }
  function rm(path) { const r = Native.fsDelete(normalize(path)); if (r.ok) Bus.emit('fs', { path: dirname(path) }); return r; }
  function mv(a, b) { const r = Native.fsMove(normalize(a), normalize(b)); if (r.ok) { Bus.emit('fs', { path: dirname(a) }); Bus.emit('fs', { path: dirname(b) }); } return r; }
  function cp(a, b) { const r = Native.fsCopy(normalize(a), normalize(b)); if (r.ok) Bus.emit('fs', { path: dirname(b) }); return r; }
  function usage(path) { return Native.fsUsage(normalize(path)); }
  function uri(path) { try { return Native.fsUri(normalize(path)) || ''; } catch (e) { return ''; } }

  function ensureDir(path) { if (!exists(path)) mkdir(path); }

  function uniquePath(dir, name) {
    if (!exists(join(dir, name))) return join(dir, name);
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    for (let i = 2; i < 999; i++) {
      const cand = join(dir, `${base} ${i}${ext}`);
      if (!exists(cand)) return cand;
    }
    return join(dir, `${base} ${Date.now()}${ext}`);
  }

  function moveToTrash(path) {
    const trash = join(home(), '.Trash');
    ensureDir(trash);
    const dest = uniquePath(trash, basename(path));
    return mv(path, dest);
  }

  function emptyTrash() {
    const trash = join(home(), '.Trash');
    const r = list(trash);
    if (!r.ok) return;
    r.entries.forEach((e) => rm(join(trash, e.name)));
  }

  function kindOf(name) {
    const n = name.toLowerCase();
    if (n.endsWith('.app')) return 'app';
    if (/\.(zip|tar|tgz|gz|bz2|xz|7z|rar|cab|jar|zst|lz4)$/.test(n)) return 'archive';
    if (n.endsWith('.pdf')) return 'pdf';
    if (/\.(exe|dll|msi|lnk|bat|cmd|com|scr|sys|dmg|pkg|dylib|deb|rpm|appimage|so|run|bin|elf|o|a)$/.test(n)) return 'exe';
    if (/\.(iso|img|vhd|vmdk)$/.test(n)) return 'diskimage';
    if (/\.(ttf|otf|woff|woff2|eot)$/.test(n)) return 'font';
    if (/\.(js|mjs|cjs|jsx|ts|tsx|py|pyw|c|h|cc|cpp|cxx|hpp|hh|java|kt|kts|go|rs|rb|php|cs|swift|m|mm|sh|bash|zsh|fish|bat|cmd|ps1|vbs|html|htm|xhtml|css|scss|sass|less|json|jsonc|xml|xsl|svg|yml|yaml|toml|ini|cfg|conf|properties|sql|r|lua|pl|pm|dart|vue|svelte|gradle|groovy|makefile|mk|cmake|dockerfile|env|gitignore|editorconfig|plist|reg|inf|desktop|service|socket|rules|asm|s|ld|tex|bib|proto|graphql|gql|diff|patch)$/.test(n) || /^(makefile|dockerfile|cmakelists\.txt|\.env|\.gitignore|\.editorconfig|\.bashrc|\.zshrc|\.profile)$/.test(n)) return 'code';
    if (/\.(txt|md|markdown|rst|csv|tsv|log|rtf|text|nfo|readme|license|me|srt|vtt|ass|sub|asc|pem|crt|key|pub)$/.test(n) || /^readme$/.test(n)) return 'text';
    if (/\.(png|jpg|jpeg|jfif|gif|webp|bmp|svg|ico|heic|heif|avif|tif|tiff|psd)$/.test(n)) return 'image';
    if (/\.(mp3|m4a|wav|aac|flac|ogg|oga|opus|wma|amr|mid|midi)$/.test(n)) return 'audio';
    if (/\.(mp4|m4v|mkv|mov|webm|ogv|3gp|avi|wmv|flv|mpg|mpeg|ts)$/.test(n)) return 'video';
    return 'other';
  }

  function iconFor(entry) {
    if (entry.virtual && entry.appId) return Icons.app(entry.appId === 'about' ? 'about' : entry.appId);
    if (entry.dir) return Icons.app('folder');
    const k = kindOf(entry.name);
    if (k === 'image') return Icons.app('image');
    if (k === 'text') return Icons.app('doc');
    if (k === 'code') return Icons.app('code');
    if (k === 'archive') return Icons.app('archive');
    if (k === 'pdf') return Icons.app('pdf');
    if (k === 'exe') return Icons.app('exe');
    if (k === 'audio') return Icons.app('music');
    if (k === 'video') return Icons.app('video');
    return Icons.app('doc');
  }

  function describe(entry) {
    if (entry.virtual) return 'Aplicativo';
    if (entry.dir) return 'Pasta';
    const k = kindOf(entry.name);
    if (k === 'text') return 'Documento de texto';
    if (k === 'code') return 'Texto / código';
    if (k === 'image') return 'Imagem';
    if (k === 'audio') return 'Áudio';
    if (k === 'video') return 'Vídeo';
    if (k === 'archive') return 'Arquivo compactado';
    if (k === 'pdf') return 'Documento PDF';
    if (k === 'exe') return 'Programa / pacote';
    if (k === 'diskimage') return 'Imagem de disco';
    if (k === 'font') return 'Fonte';
    return 'Documento';
  }

  const SEED_FILES = {
    'Área de Trabalho/Bem-vindo ao Mamute.txt': `Bem-vindo ao Mamute!\n\nEste é um computador simulado que roda inteiramente dentro do seu celular.\nTudo o que você criar aqui — arquivos, notas, ajustes — fica salvo apenas neste aparelho.\n\nDicas:\n• Abra o Terminal Mamute e digite "neofetch" ou "help".\n• Clique com o dedo pressionado na Área de Trabalho para criar pastas.\n• Use o lápis para renomear arquivos, notas e o nome do seu Mamute.\n• O botão "Atualizar" na barra superior busca versões novas do app.\n`,
    'Documentos/Leia-me.txt': `Documentos\n\nColoque seus textos aqui. O Terminal enxerga esta pasta em ~/Documentos.\nExperimente:\n\n  ls ~/Documentos\n  cat ~/Documentos/Leia-me.txt\n  echo "minha nota" > ~/Documentos/nota.txt\n`,
    'Documentos/Projetos/ideias.txt': `Ideias para o projeto\n\n1. Explorar o Terminal Mamute com "ls", "cd" e "grep".\n2. Criar uma nota no app Notas Mamute.\n3. Trocar o papel de parede em Ajustes Mamute.\n4. Renomear o Mamute em "Sobre o Mamute".\n`,
    'Downloads/relatorio.txt': `Relatório mensal (exemplo)\n\nReceita: R$ 12.480,00\nDespesas: R$ 7.310,00\nSaldo: R$ 5.170,00\n\nArquivo de exemplo criado na primeira execução.\n`,
  };

  function seed() {
    const h = home();
    ['Área de Trabalho', 'Documentos', 'Documentos/Projetos', 'Downloads', 'Imagens', 'Música', 'Filmes', 'Public', '.Trash', 'Library', 'Library/Notes', 'Library/Calendar', 'Library/Terminal', 'Library/Application Support'].forEach((d) => ensureDir(join(h, d)));
    ['System', 'Users', 'Applications', 'Aplicativos', 'System/Logs'].forEach((d) => ensureDir('/' + d));
    const rootReadme = '/Leia-me do Mamute OS.txt';
    if (!exists(rootReadme)) write(rootReadme, `Mamute OS\n\nEsta pasta guarda tudo o que o Mamute OS usa neste aparelho:\n\n• Users/${Store.get('username') || 'usuario'} — seus arquivos (Área de Trabalho, Documentos, Imagens, Filmes, Música).\n• Aplicativos — apps instalados pela Loja Mamute, cada um na sua pasta .app com os próprios dados.\n• System — arquivos do sistema.\n\nNada fica fora desta pasta. No Android ela fica em Android/data/br.com.abc.macsim/files/Mamute OS e é apagada junto com o app quando o Mamute OS é desinstalado.\n`);
    if (!exists(join(h, 'Área de Trabalho/Bem-vindo ao Mamute.txt'))) {
      Object.entries(SEED_FILES).forEach(([rel, content]) => {
        const p = join(h, rel);
        if (!exists(p)) write(p, content);
      });
    }
    seedExamples(h);
  }

  /* ------------------------------------------------------------ exemplos 1.4.0
     Arquivos de verdade (ZIP, TAR.GZ, PDF, WAV, SVG e cabeçalhos de programas de
     Windows, macOS e Linux) para o Visualizador Mamute mostrar o que sabe fazer. */
  function makePdf2(lines) {
    const esc = (s) => String(s).replace(/[\\()]/g, (m) => '\\' + m);
    const content = 'BT /F1 17 Tf 56 770 Td 24 TL\n' + lines.map((l) => '(' + esc(l) + ') Tj T*').join('\n') + '\nET';
    const objs = [];
    objs[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objs[2] = '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>';
    objs[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>';
    objs[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
    objs[5] = '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream';
    const c2 = 'BT /F1 14 Tf 56 740 Td 22 TL\n(' + esc('Página 2 — gerada pelo Mamute OS') + ') Tj T*\n(' + esc('Tudo fica neste aparelho, sem internet.') + ') Tj\nET';
    objs[6] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 7 0 R >>';
    objs[7] = '<< /Length ' + c2.length + ' >>\nstream\n' + c2 + '\nendstream';
    let out = '%PDF-1.4\n';
    const offs = [0];
    for (let i = 1; i <= 7; i++) { offs[i] = out.length; out += i + ' 0 obj\n' + objs[i] + '\nendobj\n'; }
    const xref = out.length;
    out += 'xref\n0 8\n0000000000 65535 f \n';
    for (let i = 1; i <= 7; i++) out += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    out += 'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    /* PDF clássico usa WinAnsi (1 byte por letra). O TextEncoder geraria UTF-8 e
       os acentos sairiam trocados ("RelatÃ³rio"); aqui cada letra vira 1 byte. */
    const WIN = { '\u2014': 0x97, '\u2013': 0x96, '\u2019': 0x92, '\u2018': 0x91, '\u201C': 0x93, '\u201D': 0x94, '\u2026': 0x85, '\u2022': 0x95 };
    const bytes = [];
    for (const ch of out) {
      const cp = ch.codePointAt(0);
      bytes.push(WIN[ch] != null ? WIN[ch] : (cp <= 0xFF ? cp : 0x3F));
    }
    return new Uint8Array(bytes);
  }
  function makeExe() {
    const b = new Uint8Array(0x200);
    b[0] = 0x4D; b[1] = 0x5A;
    const dv = new DataView(b.buffer);
    dv.setUint32(0x3C, 0x80, true);
    b.set([0x50, 0x45, 0, 0], 0x80);
    dv.setUint16(0x84, 0x8664, true); // x86-64
    dv.setUint16(0x86, 3, true);      // seções
    dv.setUint16(0x94, 0x20B, true);  // PE32+
    dv.setUint16(0x98 + 68, 3, true); // console
    return b;
  }
  function makeElf() {
    const b = new Uint8Array(64);
    b.set([0x7F, 0x45, 0x4C, 0x46, 2, 1, 1, 0], 0);
    const dv = new DataView(b.buffer);
    dv.setUint16(16, 3, true);    // ET_DYN (biblioteca compartilhada)
    dv.setUint16(18, 0x3E, true); // x86-64
    dv.setUint32(20, 1, true);
    return b;
  }
  function makeDylib() {
    const b = new Uint8Array(32);
    b.set([0xCF, 0xFA, 0xED, 0xFE], 0);
    const dv = new DataView(b.buffer);
    dv.setUint32(4, 0x0100000C, true); // ARM64
    dv.setUint32(12, 6, true);         // MH_DYLIB
    return b;
  }
  function makeDmg() {
    const b = new Uint8Array(2048);
    b.set([0x6B, 0x6F, 0x6C, 0x79], 2048 - 512);
    new DataView(b.buffer).setUint32(2048 - 512 + 4, 4, false);
    return b;
  }
  function makeWav() {
    const rate = 8000, n = 4800;
    const b = new Uint8Array(44 + n);
    const dv = new DataView(b.buffer);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVE');
    w(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, rate, true); dv.setUint32(28, rate, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
    w(36, 'data'); dv.setUint32(40, n, true);
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const env = Math.min(1, t / 0.04) * Math.min(1, (n / rate - t) / 0.12);
      const s = Math.sin(2 * Math.PI * 440 * t) * 0.5 + Math.sin(2 * Math.PI * 660 * t) * 0.25;
      b[44 + i] = Math.max(0, Math.min(255, Math.round(128 + s * 100 * env)));
    }
    return b;
  }
  function seedExamples(h) {
    try {
      const dir = join(h, 'Documentos/Exemplos');
      if (exists(dir)) return;
      if (typeof MamuteArchive === 'undefined') return;
      mkdir(dir);
      const TE = new TextEncoder();
      const put = (name, bytes) => writeBytes(join(dir, name), bytes);
      const putText = (name, text) => write(join(dir, name), text);
      putText('leia-me.txt', `Exemplos do Visualizador Mamute\n\nToque em qualquer arquivo desta pasta para ver o que o Mamute OS entende:\n\n• pacote-exemplo.zip — ZIP de verdade: liste, pré-visualize e extraia.\n• backup-exemplo.tar.gz — TAR.GZ de verdade: liste e extraia.\n• relatorio-exemplo.pdf — PDF com duas páginas.\n• som-exemplo.wav — áudio que toca de verdade.\n• desenho.svg — imagem vetorial.\n• script-linux.sh e instalar-windows.bat — textos de script.\n• programa-windows.exe, instalador-mac.dmg, pacote-linux.deb, libexemplo.so, ferramenta-mac.dylib — programas e pacotes de outros sistemas: o Mamute mostra o tipo, a plataforma, a arquitetura e a assinatura, sem executar nada.\n`);
      putText('script-linux.sh', `#!/bin/bash\n# Exemplo de script do Linux — só leitura no Mamute\necho "Olá do Linux!"\nuname -a\nls -la ~\n`);
      putText('instalar-windows.bat', `@echo off\nrem Exemplo de script do Windows — só leitura no Mamute\necho Olá do Windows!\ndir C:\\\npause\n`);
      putText('desenho.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200">
  <defs>
    <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD8FF"/><stop offset="1" stop-color="#E8F7FF"/></linearGradient>
    <linearGradient id="morro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4CD964"/><stop offset="1" stop-color="#1E9E4A"/></linearGradient>
  </defs>
  <rect width="320" height="200" rx="18" fill="url(#ceu)"/>
  <circle cx="250" cy="52" r="22" fill="#FFD60A"/>
  <path d="M0 150 L70 96 L120 132 L175 84 L235 130 L290 100 L320 122 L320 200 L0 200 Z" fill="url(#morro)"/>
  <path d="M0 170 C60 150 120 186 180 164 C230 146 280 170 320 156 L320 200 L0 200 Z" fill="#14843C" opacity=".55"/>
  <text x="24" y="42" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="#0B3B6F">Mamute OS</text>
</svg>
`);
      put('pacote-exemplo.zip', MamuteArchive.zip([
        { name: 'ola-mundo.txt', bytes: TE.encode('Olá! Este texto veio de dentro de um ZIP de verdade.\nAbra o Visualizador Mamute para ver o conteúdo sem extrair.\n') },
        { name: 'dados/tabela.csv', bytes: TE.encode('produto,preco\nMamute,0\nCafe,5\nPao,2\n') },
        { name: 'codigo/ola.py', bytes: TE.encode('# exemplo em Python\nprint("Olá do Python!")\nfor i in range(3):\n    print(i)\n') },
      ]));
      put('backup-exemplo.tar.gz', MamuteArchive.gzip(MamuteArchive.tar([
        { name: 'notas.txt', bytes: TE.encode('Notas do backup\n- tudo salvo no aparelho\n- nada vai para a internet\n') },
        { name: 'projeto/main.js', bytes: TE.encode('// projeto de exemplo\nconsole.log("Olá do TAR.GZ");\n') },
      ]), 'backup-exemplo.tar'));
      put('relatorio-exemplo.pdf', makePdf2(['Relatório de exemplo — Mamute OS', 'Feito no celular, salvo só aqui.', '', '1. Arquivos de Windows, macOS e Linux', '2. Consumo zero: sem anúncios, sem compras', '3. Janelas lado a lado e Visão de Janelas']));
      put('som-exemplo.wav', makeWav());
      put('programa-windows.exe', makeExe());
      put('instalador-mac.dmg', makeDmg());
      put('libexemplo.so', makeElf());
      put('ferramenta-mac.dylib', makeDylib());
      put('pacote-linux.deb', (() => {
        const enc = new TextEncoder();
        const parts = [];
        const member = (name, data) => {
          const hdr = (name + ' '.repeat(16)).slice(0, 16) + '0'.repeat(12) + '0'.repeat(6) + '0'.repeat(6) + '100644'.padEnd(8) + String(data.length).padStart(10) + '`\n';
          parts.push(enc.encode(hdr), data, data.length % 2 ? enc.encode('\n') : new Uint8Array(0));
        };
        parts.push(enc.encode('!<arch>\n'));
        member('debian-binary', enc.encode('2.0\n'));
        member('control.tar.gz', new Uint8Array(0));
        member('data.tar.gz', new Uint8Array(0));
        return MamuteArchive.concat(parts);
      })());
    } catch (e) { console.warn('Exemplos 1.4.0:', e); }
  }

  return { LOCAL, home, join, normalize, resolve, basename, dirname, localize, displayName, isVirtual, list, stat, exists, read, write, readBytes, writeBytes, bytesToB64, b64ToBytes, mkdir, rm, mv, cp, usage, uri, ensureDir, uniquePath, moveToTrash, emptyTrash, kindOf, iconFor, describe, seed };
})();
