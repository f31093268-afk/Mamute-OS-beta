/* ==========================================================================
   Mamute — shell.js
   A small zsh-like shell that operates on the sandboxed filesystem (FS).
   Supports quotes, pipes, > and >>, ; and &&, ~ expansion, history and
   tab completion. Output uses ANSI SGR colours.
   ========================================================================== */
const Shell = (() => {
  const R = '\x1b[0m', B = '\x1b[1m', D = '\x1b[2m';
  const RED = '\x1b[31m', GRN = '\x1b[32m', YEL = '\x1b[33m', BLU = '\x1b[34m', MAG = '\x1b[35m', CYN = '\x1b[36m', GRY = '\x1b[90m';
  const BRED = '\x1b[91m', BGRN = '\x1b[92m', BYEL = '\x1b[93m', BBLU = '\x1b[94m', BMAG = '\x1b[95m', BCYN = '\x1b[96m', BWHT = '\x1b[97m';

  /* ------------------------------------------------------------ tokenizer */

  function tokenize(str) {
    const tokens = [];
    let cur = '', has = false, quote = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        if (ch === quote) { quote = null; }
        else if (ch === '\\' && quote === '"' && i + 1 < str.length) { cur += str[++i]; }
        else cur += ch;
      } else if (ch === '"' || ch === "'") {
        quote = ch; has = true;
      } else if (ch === '\\' && i + 1 < str.length) {
        cur += str[++i]; has = true;
      } else if (ch === '>' || ch === '<') {
        if (has || cur) { tokens.push(cur); cur = ''; has = false; }
        if (ch === '>' && str[i + 1] === '>') { tokens.push('>>'); i++; } else tokens.push(ch);
      } else if (/\s/.test(ch)) {
        if (has || cur) { tokens.push(cur); cur = ''; has = false; }
      } else {
        cur += ch; has = true;
      }
    }
    if (has || cur) tokens.push(cur);
    return tokens;
  }

  function splitOutside(str, seps) {
    const out = [];
    let cur = '', quote = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) { cur += ch; if (ch === quote && str[i - 1] !== '\\') quote = null; continue; }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '\\' && i + 1 < str.length) { cur += ch + str[++i]; continue; }
      const rest = str.slice(i);
      const sep = seps.find((s) => rest.startsWith(s));
      if (sep) { out.push({ text: cur, sep }); cur = ''; i += sep.length - 1; continue; }
      cur += ch;
    }
    out.push({ text: cur, sep: null });
    return out;
  }

  /* ------------------------------------------------------------ helpers */

  const pad = (s, n) => (String(s).length >= n ? String(s) : String(s) + ' '.repeat(n - String(s).length));
  const padL = (s, n) => (String(s).length >= n ? String(s) : ' '.repeat(n - String(s).length) + String(s));
  const MON_S = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const DOW_S = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  function humanSize(bytes) {
    if (bytes < 1024) return `${bytes}B`;
    const u = ['K', 'M', 'G', 'T'];
    let v = bytes / 1024, i = 0;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return (v >= 10 ? v.toFixed(0) : v.toFixed(1)).replace('.', ',') + u[i];
  }

  function nameColor(entry) {
    if (entry.dir) return entry.virtual ? BGRN : BBLU;
    const k = FS.kindOf(entry.name);
    if (k === 'image') return BMAG;
    if (k === 'audio') return BCYN;
    if (k === 'text') return '';
    return '';
  }

  function wildcardToRegex(pat) {
    return new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  }

  function walk(path, cb, depth = 0) {
    const st = FS.stat(path);
    if (!st.ok || !st.exists) return;
    cb(path, st, depth);
    if (st.dir) {
      const r = FS.list(path);
      if (!r.ok) return;
      r.entries.forEach((e) => { if (!e.hidden && !e.virtual) walk(FS.join(path, e.name), cb, depth + 1); });
    }
  }

  function fileListFor(args, stdin) {
    // returns [{name, text}] or null on error
    if (!args.length) return [{ name: '', text: stdin }];
    const out = [];
    for (const a of args) {
      const full = FS.resolve(Shell._cwd, a);
      const r = FS.read(full);
      if (!r.ok) return { error: `cat: ${a}: ${r.error}` };
      out.push({ name: a, text: r.data });
    }
    return out;
  }

  function readInput(args, stdin, io, cmdName) {
    if (!args.length) return { ok: true, items: [{ name: '', text: stdin }] };
    const items = [];
    for (const a of args) {
      const full = FS.resolve(Shell._cwd, a);
      const st = FS.stat(full);
      if (!st.exists) { io.err(`${cmdName}: ${a}: Arquivo ou pasta inexistente`); continue; }
      if (st.dir) { io.err(`${cmdName}: ${a}: é uma pasta`); continue; }
      const r = FS.read(full);
      if (!r.ok) { io.err(`${cmdName}: ${a}: ${r.error}`); continue; }
      items.push({ name: a, text: r.data });
    }
    return { ok: items.length > 0, items };
  }

  /* ------------------------------------------------------------ commands */

  const COMMANDS = {};

  function def(name, desc, usage, run) { COMMANDS[name] = { name, desc, usage, run }; }

  def('help', 'Mostra esta lista de comandos', 'help [comando]', (args, stdin, sess, io) => {
    if (args[0]) {
      const c = COMMANDS[args[0]];
      if (!c) { io.err(`help: nenhum tópico para ${args[0]}`); return 1; }
      io.out(`${B}${c.name}${R} — ${c.desc}\n${D}uso:${R} ${c.usage}\n`);
      return 0;
    }
    io.out(`${B}Comandos disponíveis${R} (digite ${B}man <comando>${R} para detalhes)\n\n`);
    const names = Object.keys(COMMANDS).sort();
    const w = Math.max(...names.map((n) => n.length)) + 2;
    for (const n of names) io.out(`  ${BYEL}${pad(n, w)}${R}${COMMANDS[n].desc}\n`);
    io.out(`\n${D}Pipes (|), redirecionamento (> e >>), ; e && funcionam como no zsh.${R}\n`);
    return 0;
  });

  def('clear', 'Limpa a tela do terminal', 'clear', (a, s, sess, io) => { io.clear(); return 0; });
  def('pwd', 'Mostra o diretório atual', 'pwd', (a, s, sess, io) => { io.out(sess.cwd + '\n'); return 0; });

  def('cd', 'Muda o diretório atual', 'cd [diretório]', (args, stdin, sess, io) => {
    const target = args[0] ? FS.resolve(sess.cwd, args[0]) : sess.home;
    const st = FS.stat(target);
    if (!st.exists) { io.err(`cd: no such file or directory: ${args[0]}`); return 1; }
    if (!st.dir) { io.err(`cd: not a directory: ${args[0]}`); return 1; }
    sess.cwd = target;
    return 0;
  });

  def('ls', 'Lista arquivos e pastas', 'ls [-l] [-a] [-h] [-t] [-r] [-R] [caminho…]', (args, stdin, sess, io) => {
    const f = { l: false, a: false, h: false, t: false, r: false, R: false, '1': false };
    const paths = [];
    args.forEach((a) => {
      if (a.startsWith('-') && a.length > 1 && !a.startsWith('--')) { for (const c of a.slice(1)) if (c in f) f[c] = true; }
      else paths.push(a);
    });
    if (!paths.length) paths.push('.');
    const cols = sess.cols || 80;
    let code = 0;
    const one = (full, label) => {
      const st = FS.stat(full);
      if (!st.exists) { io.err(`ls: ${label}: Arquivo ou pasta inexistente`); code = 1; return; }
      if (!st.dir) {
        const e = { name: FS.basename(full), dir: false, size: st.size, mtime: st.mtime };
        if (f.l) io.out(`-rw-r--r--  1 ${sess.user}  staff  ${padL(f.h ? humanSize(st.size) : st.size, 6)} ${fmtLsDate(st.mtime)} ${nameColor(e)}${e.name}${R}\n`);
        else io.out(`${nameColor(e)}${e.name}${R}\n`);
        return;
      }
      const r = FS.list(full);
      if (!r.ok) { io.err(`ls: ${label}: ${r.error}`); code = 1; return; }
      let entries = r.entries.filter((e) => f.a || !e.hidden);
      if (f.t) entries.sort((x, y) => (y.mtime || 0) - (x.mtime || 0));
      if (f.r) entries.reverse();
      if (f.l) {
        if (entries.length) io.out(`total ${entries.length}\n`);
        entries.forEach((e) => {
          const perm = e.dir ? 'drwxr-xr-x' : '-rw-r--r--';
          const sz = e.dir ? (e.virtual ? 64 : 64) : e.size;
          const sizeStr = f.h ? humanSize(sz) : String(sz);
          io.out(`${perm}  ${e.dir ? 2 : 1} ${sess.user}  staff  ${padL(sizeStr, 6)} ${fmtLsDate(e.mtime)} ${nameColor(e)}${e.name}${R}${e.dir && !e.virtual ? '/' : ''}\n`);
        });
      } else {
        const items = entries.map((e) => `${nameColor(e)}${e.name}${R}${e.dir && !e.virtual ? '/' : ''}`);
        let line = '', lineLen = 0;
        const maxLen = Math.max(8, ...entries.map((e) => e.name.length + (e.dir ? 1 : 0) + 2));
        const colW = Math.min(maxLen, 28);
        items.forEach((it, idx) => {
          const raw = entries[idx].name.length + (entries[idx].dir ? 1 : 0);
          if (lineLen + raw + 2 > cols && line) { io.out(line.replace(/\s+$/, '') + '\n'); line = ''; lineLen = 0; }
          line += it + ' '.repeat(Math.max(1, colW - raw));
          lineLen += colW;
        });
        if (line) io.out(line.replace(/\s+$/, '') + '\n');
      }
      if (f.R) {
        entries.filter((e) => e.dir && !e.virtual).forEach((e) => {
          io.out(`\n${full === '/' ? '' : full}/${e.name}:\n`);
          one(FS.join(full, e.name), e.name);
        });
      }
    };
    paths.forEach((p, i) => {
      const full = FS.resolve(sess.cwd, p);
      if (paths.length > 1) io.out(`${i ? '\n' : ''}${p}:\n`);
      one(full, p);
    });
    return code;
  });

  function fmtLsDate(ts) {
    const d = new Date(ts || Date.now());
    const now = new Date();
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    if (d.getFullYear() === now.getFullYear() && Math.abs(now - d) < 180 * 86400000) return `${MON_S[d.getMonth()]} ${padL(d.getDate(), 2)} ${time}`;
    return `${MON_S[d.getMonth()]} ${padL(d.getDate(), 2)}  ${d.getFullYear()}`;
  }

  def('cat', 'Mostra o conteúdo de arquivos', 'cat [arquivo…]', (args, stdin, sess, io) => {
    if (!args.length) { io.out(stdin); return 0; }
    let code = 0;
    args.forEach((a) => {
      const full = FS.resolve(sess.cwd, a);
      const st = FS.stat(full);
      if (!st.exists) { io.err(`cat: ${a}: Arquivo ou pasta inexistente`); code = 1; return; }
      if (st.dir) { io.err(`cat: ${a}: é uma pasta`); code = 1; return; }
      const r = FS.read(full);
      if (!r.ok) { io.err(`cat: ${a}: ${r.error}`); code = 1; return; }
      io.out(r.data);
      if (r.data && !r.data.endsWith('\n')) io.out('\n');
    });
    return code;
  });

  def('echo', 'Escreve texto na saída', 'echo [-n] [texto…]', (args, stdin, sess, io) => {
    let nl = true;
    if (args[0] === '-n') { nl = false; args = args.slice(1); }
    io.out(args.join(' ') + (nl ? '\n' : ''));
    return 0;
  });

  def('mkdir', 'Cria pastas', 'mkdir [-p] pasta…', (args, stdin, sess, io) => {
    let p = false; const dirs = [];
    args.forEach((a) => { if (a === '-p') p = true; else dirs.push(a); });
    if (!dirs.length) { io.err('usage: mkdir [-p] directory ...'); return 1; }
    let code = 0;
    dirs.forEach((d) => {
      const full = FS.resolve(sess.cwd, d);
      if (FS.exists(full)) { if (!p) { io.err(`mkdir: ${d}: File exists`); code = 1; } return; }
      if (!p) {
        const par = FS.dirname(full);
        if (!FS.exists(par)) { io.err(`mkdir: ${d}: No such file or directory`); code = 1; return; }
      }
      const r = FS.mkdir(full);
      if (!r.ok) { io.err(`mkdir: ${d}: ${r.error}`); code = 1; }
    });
    return code;
  });

  def('touch', 'Cria um arquivo vazio (ou atualiza a data)', 'touch arquivo…', (args, stdin, sess, io) => {
    if (!args.length) { io.err('usage: touch file ...'); return 1; }
    let code = 0;
    args.forEach((a) => {
      const full = FS.resolve(sess.cwd, a);
      const st = FS.stat(full);
      if (st.exists) { const r = FS.read(full); FS.write(full, r.ok ? r.data : ''); }
      else { const r = FS.write(full, ''); if (!r.ok) { io.err(`touch: ${a}: ${r.error}`); code = 1; } }
    });
    return code;
  });

  def('rm', 'Remove arquivos ou pastas', 'rm [-r] [-f] caminho…', (args, stdin, sess, io) => {
    let r = false, f = false; const paths = [];
    args.forEach((a) => { if (a.startsWith('-') && a.length > 1) { if (a.includes('r') || a.includes('R')) r = true; if (a.includes('f')) f = true; } else paths.push(a); });
    if (!paths.length) { if (!f) io.err('usage: rm [-rf] file ...'); return 1; }
    let code = 0;
    paths.forEach((a) => {
      const full = FS.resolve(sess.cwd, a);
      if (full === '/' || full === sess.home) { io.err(`rm: ${a}: Operação não permitida`); code = 1; return; }
      const st = FS.stat(full);
      if (!st.exists) { if (!f) { io.err(`rm: ${a}: No such file or directory`); code = 1; } return; }
      if (st.dir && !r) { io.err(`rm: ${a}: is a directory (use -r)`); code = 1; return; }
      const res = FS.rm(full);
      if (!res.ok) { io.err(`rm: ${a}: ${res.error}`); code = 1; }
    });
    return code;
  });

  def('mv', 'Move ou renomeia', 'mv origem destino', (args, stdin, sess, io) => {
    if (args.length < 2) { io.err('usage: mv source target'); return 1; }
    const src = FS.resolve(sess.cwd, args[0]);
    if (!FS.exists(src)) { io.err(`mv: ${args[0]}: No such file or directory`); return 1; }
    let dst = FS.resolve(sess.cwd, args[1]);
    const ds = FS.stat(dst);
    if (ds.exists && ds.dir) dst = FS.join(dst, FS.basename(src));
    const r = FS.mv(src, dst);
    if (!r.ok) { io.err(`mv: ${r.error}`); return 1; }
    return 0;
  });

  def('cp', 'Copia arquivos ou pastas', 'cp [-r] origem destino', (args, stdin, sess, io) => {
    let rec = false; const rest = [];
    args.forEach((a) => { if (a === '-r' || a === '-R') rec = true; else rest.push(a); });
    if (rest.length < 2) { io.err('usage: cp [-r] source target'); return 1; }
    const src = FS.resolve(sess.cwd, rest[0]);
    const st = FS.stat(src);
    if (!st.exists) { io.err(`cp: ${rest[0]}: No such file or directory`); return 1; }
    if (st.dir && !rec) { io.err(`cp: ${rest[0]}: is a directory (use -r)`); return 1; }
    let dst = FS.resolve(sess.cwd, rest[1]);
    const ds = FS.stat(dst);
    if (ds.exists && ds.dir) dst = FS.join(dst, FS.basename(src));
    const r = FS.cp(src, dst);
    if (!r.ok) { io.err(`cp: ${r.error}`); return 1; }
    return 0;
  });

  def('grep', 'Procura texto em arquivos ou na entrada', 'grep [-i] [-n] [-v] [-c] [-r] padrão [arquivo…]', (args, stdin, sess, io) => {
    const f = { i: false, n: false, v: false, c: false, r: false }; const rest = [];
    args.forEach((a) => { if (a.startsWith('-') && a.length > 1 && !a.startsWith('--')) { for (const c of a.slice(1)) if (c in f) f[c] = true; } else rest.push(a); });
    if (!rest.length) { io.err('usage: grep [-invc] pattern [file ...]'); return 2; }
    const pat = rest[0]; const files = rest.slice(1);
    let re;
    try { re = new RegExp(pat, f.i ? 'i' : ''); } catch (e) { re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), f.i ? 'i' : ''); }
    let code = 1;
    const search = (name, text, multi) => {
      const lines = text.split('\n');
      let count = 0;
      lines.forEach((ln, idx) => {
        const m = re.test(ln);
        if (f.v ? !m : m) {
          count++;
          if (!f.c) io.out(`${multi ? BMAG + name + R + ':' : ''}${f.n ? GRN + (idx + 1) + R + ':' : ''}${ln.replace(re, (x) => BRED + x + R)}\n`);
        }
      });
      if (count) code = 0;
      if (f.c) io.out(`${multi ? name + ':' : ''}${count}\n`);
    };
    if (!files.length) { search('', stdin, false); return code; }
    files.forEach((fl) => {
      const full = FS.resolve(sess.cwd, fl);
      const st = FS.stat(full);
      if (!st.exists) { io.err(`grep: ${fl}: No such file or directory`); return; }
      if (st.dir) {
        if (!f.r) { io.err(`grep: ${fl}: is a directory (use -r)`); return; }
        walk(full, (p, s) => {
          if (s.dir) return;
          const rr = FS.read(p);
          if (rr.ok) search(FS.basename(p), rr.data, true);
        });
      } else {
        const rr = FS.read(full);
        if (!rr.ok) { io.err(`grep: ${fl}: ${rr.error}`); return; }
        search(fl, rr.data, files.length > 1);
      }
    });
    return code;
  });

  def('find', 'Procura arquivos e pastas', 'find [caminho] [-name padrão] [-type f|d] [-maxdepth n]', (args, stdin, sess, io) => {
    let base = '.'; let namePat = null, type = null, maxDepth = 99; const rest = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-name') { namePat = args[++i]; }
      else if (a === '-type') { type = args[++i]; }
      else if (a === '-maxdepth') { maxDepth = parseInt(args[++i], 10) || 99; }
      else if (!a.startsWith('-')) rest.push(a);
    }
    if (rest.length) base = rest[0];
    const start = FS.resolve(sess.cwd, base);
    if (!FS.exists(start)) { io.err(`find: ${base}: No such file or directory`); return 1; }
    const re = namePat ? wildcardToRegex(namePat) : null;
    walk(start, (p, st, depth) => {
      if (depth > maxDepth) return;
      if (type === 'f' && st.dir) return;
      if (type === 'd' && !st.dir) return;
      if (re && !re.test(FS.basename(p))) return;
      io.out((p === start ? base.replace(/\/$/, '') || '.' : (base === '.' ? '.' : base.replace(/\/$/, '')) + p.slice(start.length)) + '\n');
    });
    return 0;
  });

  def('head', 'Mostra as primeiras linhas', 'head [-n N] [arquivo…]', (args, stdin, sess, io) => {
    let n = 10; const files = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n') n = parseInt(args[++i], 10) || 10;
      else if (/^-\d+$/.test(args[i])) n = parseInt(args[i].slice(1), 10);
      else files.push(args[i]);
    }
    const r = readInput(files, stdin, io, 'head');
    if (!r.ok) return 1;
    r.items.forEach((it) => { io.out(it.text.split('\n').slice(0, n).join('\n') + '\n'); });
    return 0;
  });

  def('tail', 'Mostra as últimas linhas', 'tail [-n N] [arquivo…]', (args, stdin, sess, io) => {
    let n = 10; const files = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n') n = parseInt(args[++i], 10) || 10;
      else if (/^-\d+$/.test(args[i])) n = parseInt(args[i].slice(1), 10);
      else files.push(args[i]);
    }
    const r = readInput(files, stdin, io, 'tail');
    if (!r.ok) return 1;
    r.items.forEach((it) => { const ls = it.text.replace(/\n$/, '').split('\n'); io.out(ls.slice(-n).join('\n') + '\n'); });
    return 0;
  });

  def('wc', 'Conta linhas, palavras e bytes', 'wc [-l] [-w] [-c] [arquivo…]', (args, stdin, sess, io) => {
    const f = { l: false, w: false, c: false }; const files = [];
    args.forEach((a) => { if (a.startsWith('-') && a.length > 1) { for (const c of a.slice(1)) if (c in f) f[c] = true; } else files.push(a); });
    const r = readInput(files, stdin, io, 'wc');
    if (!r.ok) return 1;
    r.items.forEach((it) => {
      const text = it.text;
      const lines = text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      const bytes = new TextEncoder().encode(text).length;
      const parts = [];
      if (f.l || (!f.w && !f.c)) parts.push(padL(lines, 6));
      if (f.w) parts.push(padL(words, 6));
      if (f.c) parts.push(padL(bytes, 6));
      io.out(parts.join(' ') + (it.name ? ' ' + it.name : '') + '\n');
    });
    return 0;
  });

  def('sort', 'Ordena linhas', 'sort [-r] [-n] [-u] [arquivo…]', (args, stdin, sess, io) => {
    const f = { r: false, n: false, u: false }; const files = [];
    args.forEach((a) => { if (a.startsWith('-') && a.length > 1) { for (const c of a.slice(1)) if (c in f) f[c] = true; } else files.push(a); });
    const r = readInput(files, stdin, io, 'sort');
    if (!r.ok) return 1;
    let lines = r.items.flatMap((it) => it.text.replace(/\n$/, '').split('\n'));
    lines.sort((a, b) => f.n ? (parseFloat(a) || 0) - (parseFloat(b) || 0) : a.localeCompare(b, 'pt-BR'));
    if (f.r) lines.reverse();
    if (f.u) lines = lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
    io.out(lines.join('\n') + '\n');
    return 0;
  });

  def('uniq', 'Remove linhas repetidas adjacentes', 'uniq [arquivo]', (args, stdin, sess, io) => {
    const r = readInput(args.slice(0, 1), stdin, io, 'uniq');
    if (!r.ok) return 1;
    const lines = r.items[0].text.replace(/\n$/, '').split('\n');
    io.out(lines.filter((l, i) => i === 0 || l !== lines[i - 1]).join('\n') + '\n');
    return 0;
  });

  def('tree', 'Mostra a árvore de pastas', 'tree [caminho]', (args, stdin, sess, io) => {
    const start = FS.resolve(sess.cwd, args[0] || '.');
    const st = FS.stat(start);
    if (!st.exists) { io.err(`tree: ${args[0] || '.'}: No such file or directory`); return 1; }
    let dirs = 0, files = 0;
    io.out(`${B}${args[0] || '.'}${R}\n`);
    const rec = (path, prefix, depth) => {
      if (depth > 4) return;
      const r = FS.list(path);
      if (!r.ok) return;
      const entries = r.entries.filter((e) => !e.hidden && !e.virtual);
      entries.forEach((e, i) => {
        const last = i === entries.length - 1;
        io.out(`${prefix}${last ? '└── ' : '├── '}${nameColor(e)}${e.name}${R}\n`);
        if (e.dir) { dirs++; rec(FS.join(path, e.name), prefix + (last ? '    ' : '│   '), depth + 1); } else files++;
      });
    };
    if (st.dir) rec(start, '', 0);
    io.out(`\n${dirs} pastas, ${files} arquivos\n`);
    return 0;
  });

  def('open', 'Abre um arquivo ou app na interface', 'open [-a App] [caminho]', (args, stdin, sess, io) => {
    let app = null; const rest = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-a') app = args[++i]; else rest.push(args[i]);
    }
    if (app) { io.open(null, app); return 0; }
    if (!rest.length) { io.open(sess.cwd, null); return 0; }
    const full = FS.resolve(sess.cwd, rest[0]);
    if (!FS.exists(full)) { io.err(`open: ${rest[0]}: Arquivo ou pasta inexistente`); return 1; }
    io.open(full, null);
    return 0;
  });

  def('date', 'Mostra a data e hora atuais', 'date', (args, stdin, sess, io) => {
    const d = new Date();
    io.out(`${DOW_S[d.getDay()]}, ${d.getDate()} de ${MON_S[d.getMonth()]} de ${d.getFullYear()} ${U.fmtClock(d)}:${String(d.getSeconds()).padStart(2, '0')} -03\n`);
    return 0;
  });

  def('whoami', 'Mostra o nome do usuário', 'whoami', (args, stdin, sess, io) => { io.out(sess.user + '\n'); return 0; });
  def('hostname', 'Mostra o nome do Mac na rede', 'hostname', (args, stdin, sess, io) => { io.out(sess.host + '\n'); return 0; });

  def('uname', 'Informações do sistema', 'uname [-a] [-m] [-r]', (args, stdin, sess, io) => {
    const a = args.join(' ');
    if (a.includes('a')) io.out(`Darwin ${sess.host} 24.4.0 Darwin Kernel Version 24.4.0: Fri Mar 28 20:42:11 PDT 2026; root:xnu-11417.101.15~1/RELEASE_ARM64_T8132 arm64\n`);
    else if (a.includes('m')) io.out('arm64\n');
    else if (a.includes('r')) io.out('24.4.0\n');
    else io.out('Darwin\n');
    return 0;
  });

  def('sw_vers', 'Versão do macOS', 'sw_vers', (args, stdin, sess, io) => {
    io.out(`ProductName:\t\tmacOS\nProductVersion:\t\t15.4\nBuildVersion:\t\t24E248\n`);
    return 0;
  });

  def('uptime', 'Há quanto tempo o Mac está ligado', 'uptime', (args, stdin, sess, io) => {
    const mins = Math.max(1, Math.floor((Date.now() - sess.startedAt) / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    const d = new Date();
    io.out(` ${U.fmtClock(d)}  up ${h}:${String(m).padStart(2, '0')}, 1 user, load averages: 1,42 1,31 1,18\n`);
    return 0;
  });

  def('df', 'Uso do disco', 'df [-h]', (args, stdin, sess, io) => {
    const totalGB = parseFloat(Store.get('storage')) || 512;
    const sandboxGB = (Native.deviceInfo().sandbox || 0) / 1024 ** 3;
    const usedGB = 187.4 + sandboxGB;
    const freeGB = Math.max(0, totalGB - usedGB);
    const pct = Math.round((usedGB / totalGB) * 100);
    if (args.includes('-h')) {
      io.out(`${B}Filesystem      Size   Used  Avail Capacity  Mounted on${R}\n`);
      io.out(`/dev/disk3s1s1  ${padL(Math.round(totalGB) + 'Gi', 6)} ${padL(usedGB.toFixed(0) + 'Gi', 6)} ${padL(freeGB.toFixed(0) + 'Gi', 6)}   ${padL(pct + '%', 4)}   /\n`);
    } else {
      io.out(`Filesystem     512-blocks      Used Available Capacity Mounted on\n`);
      io.out(`/dev/disk3s1s1 ${padL(Math.round(totalGB * 2e6).toLocaleString('en-US'), 12)} ${padL(Math.round(usedGB * 2e6).toLocaleString('en-US'), 9)} ${padL(Math.round(freeGB * 2e6).toLocaleString('en-US'), 9)}    ${padL(pct + '%', 3)}   /\n`);
    }
    return 0;
  });

  def('du', 'Tamanho de pastas e arquivos', 'du [-h] [caminho]', (args, stdin, sess, io) => {
    const h = args.includes('-h');
    const target = args.find((a) => !a.startsWith('-')) || '.';
    const full = FS.resolve(sess.cwd, target);
    const st = FS.stat(full);
    if (!st.exists) { io.err(`du: ${target}: No such file or directory`); return 1; }
    if (!st.dir) { io.out(`${h ? humanSize(st.size) : Math.ceil(st.size / 512)}\t${target}\n`); return 0; }
    const r = FS.list(full);
    r.entries.filter((e) => !e.hidden).forEach((e) => {
      const p = FS.join(full, e.name);
      const sz = e.dir ? (FS.usage(p).size || 0) : e.size;
      io.out(`${h ? humanSize(sz) : Math.ceil(sz / 512)}\t${e.name}\n`);
    });
    return 0;
  });

  def('history', 'Histórico de comandos', 'history', (args, stdin, sess, io) => {
    sess.history.forEach((h, i) => io.out(`${padL(i + 1, 4)}  ${h}\n`));
    return 0;
  });

  def('which', 'Mostra onde um comando está', 'which comando', (args, stdin, sess, io) => {
    if (!args[0] || !COMMANDS[args[0]]) return 1;
    io.out(`/usr/bin/${args[0]}\n`);
    return 0;
  });

  def('env', 'Variáveis de ambiente', 'env', (args, stdin, sess, io) => {
    io.out(Object.entries(sess.env).map(([k, v]) => `${k}=${v}`).join('\n') + '\n');
    return 0;
  });

  def('ps', 'Processos em execução', 'ps', (args, stdin, sess, io) => {
    io.out(`  PID TTY           TIME CMD\n  101 ??         0:00.02 /sbin/launchd\n  312 ??         0:01.84 WindowServer\n  478 ??         0:00.41 Arquivos Mamute\n  512 ??         0:00.12 Dock\n  590 ttys000    0:00.05 -zsh\n  604 ttys000    0:00.09 ${sess.host.toLowerCase() === 'mac' ? '' : ''}top\n`);
    return 0;
  });

  def('man', 'Manual de um comando', 'man comando', (args, stdin, sess, io) => {
    const c = COMMANDS[args[0]];
    if (!c) { io.err(`No manual entry for ${args[0] || ''}`); return 1; }
    io.out(`\n${B}${c.name.toUpperCase()}${R}\n\n${B}NOME${R}\n     ${c.name} — ${c.desc}\n\n${B}SINOPSE${R}\n     ${c.usage}\n\n`);
    return 0;
  });

  def('exit', 'Encerra a sessão do terminal', 'exit', (args, stdin, sess, io) => { io.exit(); return 0; });
  def('logout', 'Encerra a sessão do terminal', 'logout', (args, stdin, sess, io) => { io.exit(); return 0; });

  def('sudo', 'Executa como administrador', 'sudo comando…', (args, stdin, sess, io) => {
    io.err(`${sess.user} is not in the sudoers file. This incident will be reported.\n`);
    return 1;
  });

  def('pbcopy', 'Copia a entrada para a área de transferência do Mac', 'pbcopy', (args, stdin, sess, io) => { sess.clipboard = stdin; return 0; });
  def('pbpaste', 'Mostra a área de transferência do Mac', 'pbpaste', (args, stdin, sess, io) => { io.out((sess.clipboard || '') + '\n'); return 0; });

  def('seq', 'Gera uma sequência de números', 'seq [início] fim', (args, stdin, sess, io) => {
    let a = 1, b = parseInt(args[0], 10);
    if (args.length >= 2) { a = parseInt(args[0], 10); b = parseInt(args[1], 10); }
    if (isNaN(a) || isNaN(b) || b < a || b - a > 5000) { io.err('seq: argumentos inválidos'); return 1; }
    let out = '';
    for (let i = a; i <= b; i++) out += i + '\n';
    io.out(out);
    return 0;
  });

  const PRIVATE = ['curl', 'wget', 'ping', 'ssh', 'scp', 'nc', 'telnet', 'ftp', 'brew', 'pip', 'npm'];
  PRIVATE.forEach((n) => def(n, 'Bloqueado por privacidade', `${n} …`, (args, stdin, sess, io) => {
    io.err(`${n}: este Mamute não acessa a internet. Seus dados ficam somente neste aparelho.\n`);
    return 1;
  }));

  ['vim', 'vi', 'nano', 'pico', 'emacs'].forEach((n) => def(n, 'Editor no terminal (não incluído)', `${n} arquivo`, (args, stdin, sess, io) => {
    io.err(`${n}: editor não incluído neste Mamute — use "open ${args[0] || 'arquivo.txt'}" para editar no TextEdit Mamute.\n`);
    return 1;
  }));

  def('neofetch', 'Mostra o sistema com o logo do Mac', 'neofetch', (args, stdin, sess, io) => {
    const art = [
      `                    'c.          `,
      `                 ,xNMM.          `,
      `               .OMMMMo           `,
      `               lMM"              `,
      `     .;loddo:.  .olloddol;.      `,
      `   cKMMMMMMMMMMNWMMMMMMMMMM0:    `,
      ` .KMMMMMMMMMMMMMMMMMMMMMMMWd.    `,
      ` XMMMMMMMMMMMMMMMMMMMMMMMX.      `,
      `;MMMMMMMMMMMMMMMMMMMMMMMM:       `,
      `:MMMMMMMMMMMMMMMMMMMMMMMM:       `,
      `.MMMMMMMMMMMMMMMMMMMMMMMMX.      `,
      ` kMMMMMMMMMMMMMMMMMMMMMMMMWd.    `,
      ` 'XMMMMMMMMMMMMMMMMMMMMMMMMMMk   `,
      `  'XMMMMMMMMMMMMMMMMMMMMMMMMK.   `,
      `    kMMMMMMMMMMMMMMMMMMMMMMd     `,
      `     ;KMMMMMMMWXXWMMMMMMMk.      `,
      `       "cooc*"    "*coo'"        `,
    ];
    const colors = [BGRN, BGRN, BGRN, BGRN, BGRN, BYEL, BYEL, BYEL, BRED, BRED, BRED, BMAG, BMAG, BMAG, BBLU, BBLU, BBLU];
    const dev = Native.deviceInfo();
    const info = [
      `${BGRN}${B}${sess.user}${R}@${BGRN}${B}${sess.host}${R}`,
      `${GRY}-----------------------${R}`,
      `${BYEL}SO${R}: Mamute 15.4 (Sequoia) arm64`,
      `${BYEL}Host${R}: ${Store.get('macName')} (${Store.get('macModel')})`,
      `${BYEL}Kernel${R}: Darwin 24.4.0`,
      `${BYEL}Uptime${R}: ${Math.max(1, Math.floor((Date.now() - sess.startedAt) / 60000))} min`,
      `${BYEL}Shell${R}: zsh 5.9`,
      `${BYEL}Resolution${R}: ${dev.screenW || 1080}x${dev.screenH || 2400}`,
      `${BYEL}Terminal${R}: Terminal Mamute`,
      `${BYEL}CPU${R}: ${Store.get('chip')} (${dev.cores || 8} núcleos)`,
      `${BYEL}Memory${R}: ${Store.get('memory')}`,
      `${BYEL}Disco${R}: ${Store.get('storage')}`,
      ``,
      `${B}${['#FF5F57', '#FEBC2E', '#28C840', '#0A84FF', '#BF5AF2', '#FF375F'].map((c, i) => `\x1b[${[31, 33, 32, 34, 35, 91][i]}m███${R}`).join('')}`,
    ];
    if ((sess.cols || 80) >= 62) {
      const rows = Math.max(art.length, info.length);
      for (let i = 0; i < rows; i++) {
        const a = art[i] != null ? `${colors[i] || BYEL}${art[i]}${R}` : ' '.repeat(34);
        io.out(`${a}   ${info[i] || ''}\n`);
      }
    } else {
      info.forEach((l) => io.out(l + '\n'));
    }
    return 0;
  });

  /* ------------------------------------------------------------ runner */

  function runPipeline(job, sess, res, emit) {
    Shell._cwd = sess.cwd;
    const stages = splitOutside(job, ['|']).map((s) => s.text.trim()).filter(Boolean);
    let pipeIn = '';
    let code = 0;
    for (let si = 0; si < stages.length; si++) {
      const isLast = si === stages.length - 1;
      let tokens = tokenize(stages[si]);
      let redirect = null;
      for (let i = 0; i < tokens.length; i++) {
        if (tokens[i] === '>' || tokens[i] === '>>') { redirect = { append: tokens[i] === '>>', target: tokens[i + 1] }; tokens.splice(i, 2); i--; }
        else if (tokens[i] === '<') { tokens.splice(i, 2); i--; }
      }
      if (!tokens.length) continue;
      const name = tokens[0], args = tokens.slice(1);
      let outBuf = '';
      const stageIO = {
        out: (t) => { outBuf += t; },
        err: (t) => { emit(RED + t + R); },
        clear: () => { res.clear = true; },
        open: (p, app) => { res.open.push({ path: p, app }); },
        exit: () => { res.exit = true; },
      };
      const cmd = COMMANDS[name];
      if (!cmd) {
        stageIO.err(`zsh: command not found: ${name}\n`);
        code = 127;
      } else {
        try {
          const c = cmd.run(args, pipeIn, sess, stageIO);
          code = typeof c === 'number' ? c : 0;
        } catch (e) {
          stageIO.err(`${name}: ${e && e.message ? e.message : e}\n`);
          code = 1;
        }
      }
      if (redirect && redirect.target) {
        const target = FS.resolve(sess.cwd, redirect.target);
        const prev = redirect.append ? ((FS.read(target).data) || '') : '';
        const w = FS.write(target, prev + outBuf);
        if (!w.ok) stageIO.err(`zsh: ${w.error}\n`);
      } else if (isLast) {
        emit(outBuf);
      } else {
        pipeIn = outBuf;
      }
      if (res.exit) break;
    }
    return code;
  }

  /** Runs one command line. Returns { output, clear, exit, code, open:[{path, app}] } */
  function run(line, sess) {
    const res = { output: '', clear: false, exit: false, code: 0, open: [] };
    const emit = (t) => { if (t) res.output += t; };
    const jobs = splitOutside(String(line || ''), [';', '&&']);
    let prevCode = 0;
    for (let j = 0; j < jobs.length; j++) {
      if (j > 0 && jobs[j - 1].sep === '&&' && prevCode !== 0) continue;
      const job = jobs[j].text.trim();
      if (!job) continue;
      if (job.startsWith('#')) continue;
      prevCode = runPipeline(job, sess, res, emit);
      res.code = prevCode;
      if (res.exit) break;
    }
    return res;
  }

  /** Tab completion: returns the new line and the list of candidates. */
  function complete(line, sess) {
    const before = line.slice(0, line.lastIndexOf(' ') + 1);
    const word = line.slice(before.length);
    const isFirst = before.trim() === '';
    let cands = [];
    if (isFirst) {
      cands = Object.keys(COMMANDS).filter((c) => c.startsWith(word)).sort();
    } else {
      const resolved = word.startsWith('~') || word.startsWith('/') ? word : null;
      const slash = word.lastIndexOf('/');
      const dirPart = slash >= 0 ? word.slice(0, slash + 1) : '';
      const basePart = slash >= 0 ? word.slice(slash + 1) : word;
      const dirAbs = dirPart ? FS.resolve(sess.cwd, dirPart) : sess.cwd;
      const r = FS.list(dirAbs);
      if (r.ok) {
        cands = r.entries.filter((e) => !e.hidden && e.name.startsWith(basePart)).map((e) => dirPart + e.name + (e.dir && !e.virtual ? '/' : ''));
      }
      if (resolved) cands = cands.map((c) => c);
    }
    if (!cands.length) return { line, cands: [] };
    if (cands.length === 1) return { line: before + cands[0] + (isFirst || cands[0].endsWith('/') ? '' : ' '), cands };
    // longest common prefix
    let lcp = cands[0];
    cands.forEach((c) => { while (!c.startsWith(lcp)) lcp = lcp.slice(0, -1); });
    if (lcp.length > word.length) return { line: before + lcp, cands };
    return { line, cands };
  }

  return { run, complete, commands: COMMANDS, tokenize, splitOutside, humanSize, _cwd: '/' };
})();
