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
    if (/\.(txt|md|json|csv|log|rtf|text|js|css|html|xml|yml|yaml|sh|conf|ini)$/.test(n)) return 'text';
    if (/\.(png|jpg|jpeg|gif|webp|bmp|heic)$/.test(n)) return 'image';
    if (/\.(mp3|m4a|wav|aac|flac|ogg)$/.test(n)) return 'audio';
    if (/\.(mp4|m4v|mkv|mov|webm|ogv|3gp)$/.test(n)) return 'video';
    return 'other';
  }

  function iconFor(entry) {
    if (entry.virtual && entry.appId) return Icons.app(entry.appId === 'about' ? 'about' : entry.appId);
    if (entry.dir) return Icons.app('folder');
    const k = kindOf(entry.name);
    if (k === 'image') return Icons.app('image');
    if (k === 'text') return Icons.app('doc');
    if (k === 'audio') return Icons.app('music');
    if (k === 'video') return Icons.app('video');
    return Icons.app('doc');
  }

  function describe(entry) {
    if (entry.virtual) return 'Aplicativo';
    if (entry.dir) return 'Pasta';
    const k = kindOf(entry.name);
    if (k === 'text') return 'Documento de texto';
    if (k === 'image') return 'Imagem';
    if (k === 'audio') return 'Áudio';
    if (k === 'video') return 'Vídeo';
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
  }

  return { LOCAL, home, join, normalize, resolve, basename, dirname, localize, displayName, isVirtual, list, stat, exists, read, write, mkdir, rm, mv, cp, usage, uri, ensureDir, uniquePath, moveToTrash, emptyTrash, kindOf, iconFor, describe, seed };
})();
