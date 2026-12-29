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

  /* Dados reais do aparelho (Android/WebView) expostos pelo Bridge. */
  function devInfo() { try { return Native.deviceInfo() || {}; } catch (e) { return {}; } }
  /* Versão real do app (Android/ISO), nunca fixa no código: evita a tela
     mostrar versão antiga depois de atualizar (bug da 2.5.1). */
  function mamuteVer() { try { const a = Native.appInfo() || {}; if (a.versionName) return { name: String(a.versionName), code: a.versionCode || '' }; } catch (e) {} return { name: '2.5.2', code: 22 }; }
  function gb(n, digits) {
    n = Number(n) || 0;
    const v = n / 1024 ** 3;
    const dg = digits == null ? (v >= 100 ? 0 : 1) : digits;
    return v.toFixed(dg).replace('.', ',') + ' GB';
  }
  function arch() {
    const a = String(devInfo().abi || '').toLowerCase();
    if (a.includes('arm64') || a.includes('aarch64')) return 'arm64';
    if (a.includes('x86_64')) return 'x86_64';
    if (a.includes('armeabi')) return 'armv7l';
    return a || 'arm64';
  }
  function upStr(ms) {
    const mins = Math.max(0, Math.floor((Number(ms) || 0) / 60000));
    const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    if (d > 0) return `${d} ${d === 1 ? 'dia' : 'dias'}, ${h}:${String(m).padStart(2, '0')}`;
    return `${h}:${String(m).padStart(2, '0')}`;
  }
  function bootMs(sess) {
    const up = Number(devInfo().uptime) || 0;
    return up > 0 ? up : Math.max(60000, Date.now() - sess.startedAt);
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
    io.out(`\n${D}Pipes (|), redirecionamento (> e >>), ; e &&, variáveis ($NOME) e aliases funcionam como no zsh.${R}\n`);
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
    const d = devInfo();
    const real = `Mamute OS ${mamuteVer().name}; Android ${d.android || '?'} (kernel ${d.kernel || '?'})`;
    if (a.includes('a')) io.out(`Darwin ${sess.host} 24.4.0 Darwin Kernel Version 24.4.0: ${real} ${arch()}\n`);
    else if (a.includes('m')) io.out(arch() + '\n');
    else if (a.includes('r')) io.out('24.4.0\n');
    else io.out('Darwin\n');
    return 0;
  });

  def('mamute', 'Versão e base do Mamute OS', 'mamute [--version]', (args, stdin, sess, io) => {
    const v = mamuteVer();
    io.out(`Mamute OS ${v.name}${v.code ? ' (' + v.code + ')' : ''} — mesma base Linux no Android e no PC\n`);
    if (!args.length) io.out('Dicas: neofetch · sysinfo · getprop mamute.version · help\n');
    return 0;
  });

  def('sw_vers', 'Versão do macOS', 'sw_vers', (args, stdin, sess, io) => {
    io.out(`ProductName:\t\tmacOS\nProductVersion:\t\t15.4\nBuildVersion:\t\t24E248\n`);
    return 0;
  });

  def('uptime', 'Há quanto tempo o Mac está ligado', 'uptime', (args, stdin, sess, io) => {
    const d = new Date();
    io.out(` ${U.fmtClock(d)}  up ${upStr(bootMs(sess))}, 1 user, load averages: ${(d.getHours() % 5 + 0.42).toFixed(2).replace('.', ',')} 1,31 1,18\n`);
    return 0;
  });

  def('df', 'Uso do disco', 'df [-h]', (args, stdin, sess, io) => {
    const d = devInfo();
    let total = Number(d.deviceTotal) || 0, free = Number(d.deviceFree) || 0;
    if (total <= 0) { total = (parseFloat(Store.get('storage')) || 512) * 1024 ** 3; free = Math.round(total * 0.4); }
    const used = Math.max(0, total - free);
    const pct = total ? Math.round((used / total) * 100) : 0;
    const mam = Number(d.mamuteSize) || 0;
    const h = args.some((a) => a.startsWith('-') && a.includes('h'));
    if (h) {
      io.out(`${B}Filesystem       Size   Used  Avail Capacity  Mounted on${R}\n`);
      io.out(`${pad('/dev/block/data', 15)} ${padL(gb(total), 6)} ${padL(gb(used), 6)} ${padL(gb(free), 6)} ${padL(pct + '%', 7)}  / (aparelho)\n`);
      io.out(`${pad('Mamute OS', 15)} ${padL(humanSize(mam), 6)} ${padL('—', 6)} ${padL('—', 6)} ${padL('—', 7)}  ${d.mamutePath || '/Mamute OS'}\n`);
    } else {
      const kb = (n) => Math.round(n / 1024).toLocaleString('en-US');
      io.out(`Filesystem      1K-blocks        Used   Available Capacity Mounted on\n`);
      io.out(`${pad('/dev/block/data', 15)} ${padL(kb(total), 9)} ${padL(kb(used), 11)} ${padL(kb(free), 11)} ${padL(pct + '%', 8)}  /\n`);
      io.out(`${pad('Mamute OS', 15)} ${padL(kb(mam), 9)} ${padL('-', 11)} ${padL('-', 11)} ${padL('-', 8)}  ${d.mamutePath || '/Mamute OS'}\n`);
    }
    return 0;
  });

  def('du', 'Tamanho de pastas e arquivos', 'du [-h] [caminho]', (args, stdin, sess, io) => {
    const h = args.some((a) => a.startsWith('-') && a.includes('h'));
    const sum = args.some((a) => a.startsWith('-') && a.includes('s'));
    const target = args.find((a) => !a.startsWith('-')) || '.';
    const full = FS.resolve(sess.cwd, target);
    const st = FS.stat(full);
    if (!st.exists) { io.err(`du: ${target}: No such file or directory`); return 1; }
    if (!st.dir) { io.out(`${h ? humanSize(st.size) : Math.ceil(st.size / 512)}\t${target}\n`); return 0; }
    if (sum) {
      const total = (FS.usage(full).size || 0);
      io.out(`${h ? humanSize(total) : Math.ceil(total / 512)}\t${target}\n`);
      return 0;
    }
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

  /* ------------------------------------------------------------ aparelho real */
  def('free', 'Memória RAM real do aparelho', 'free [-h]', (args, stdin, sess, io) => {
    const d = devInfo();
    const total = Number(d.ramTotal) || 0, avail = Number(d.ramAvail) || 0;
    const used = Math.max(0, total - avail);
    const h = args.some((a) => a.startsWith('-') && a.includes('h'));
    const f = h ? (n) => gb(n) : (n) => Math.round(n / 1024).toLocaleString('en-US') + 'K';
    io.out(`${B}              total        used        free${R}\n`);
    io.out(`Mem:    ${padL(f(total), 12)}${padL(f(used), 12)}${padL(f(avail), 12)}\n`);
    io.out(`Swap:   ${padL(h ? '0 B' : '0K', 12)}${padL(h ? '0 B' : '0K', 12)}${padL(h ? '0 B' : '0K', 12)}\n`);
    if (!total) io.out(`${D}(dados de memória indisponíveis nesta pré-visualização)${R}\n`);
    return 0;
  });

  def('sysinfo', 'Todos os dados reais do aparelho', 'sysinfo', (args, stdin, sess, io) => {
    const d = devInfo();
    const rows = [
      ['Dispositivo', `${d.manufacturer || ''} ${d.model || ''}`.trim() || '—'],
      ['Marca / modelo', `${d.brand || '—'} · ${d.device || '—'}`],
      ['Android', `${d.android || '—'} (API ${d.sdk || '—'})`],
      ['Patch de segurança', d.patch || '—'],
      ['Kernel', `${d.kernel || '—'} (${arch()})`],
      ['Placa / hardware', `${d.board || '—'} · ${d.hardware || '—'}`],
      ['Núcleos de CPU', `${d.cores || '—'}`],
      ['ABIs', Array.isArray(d.abis) && d.abis.length ? d.abis.join(', ') : (d.abi || '—')],
      ['Memória RAM', d.ramTotal ? `${gb(d.ramTotal - (d.ramAvail || 0))} usados de ${gb(d.ramTotal)} (${gb(d.ramAvail || 0)} livres)` : '—'],
      ['Armazenamento', d.deviceTotal ? `${gb(d.deviceTotal - (d.deviceFree || 0))} usados de ${gb(d.deviceTotal)} (${gb(d.deviceFree || 0)} livres)` : '—'],
      ['Tela', d.screenW ? `${d.screenW} × ${d.screenH} px · ${d.densityDpi || '?'} dpi` : '—'],
      ['Bateria', (d.batteryLevel != null && d.batteryLevel >= 0) ? `${d.batteryLevel}%${d.batteryCharging ? ' (carregando)' : ''}${d.batteryTemp ? ' · ' + String(d.batteryTemp).replace('.', ',') + ' °C' : ''}` : '—'],
      ['Ligado há', upStr(bootMs(sess))],
      ['Idioma', d.locale || '—'],
      ['WebView', String(d.webview || '—').slice(0, 64)],
      ['Pasta Mamute OS', d.mamutePath || FS.home()],
      ['Tamanho da pasta', humanSize(Number(d.mamuteSize) || 0)],
      ['Versão do app', `Mamute OS ${mamuteVer().name}${mamuteVer().code ? ' (' + mamuteVer().code + ')' : ''}`],
    ];
    io.out(`${B}Sistema Mamute OS — dados reais do aparelho${R}\n`);
    rows.forEach(([k, v]) => io.out(`${BYEL}${pad(k, 22)}${R}${v}\n`));
    return 0;
  });

  def('getprop', 'Propriedades do Android (como no Termux)', 'getprop [propriedade]', (args, stdin, sess, io) => {
    const d = devInfo();
    const props = {
      'ro.product.model': d.model || '', 'ro.product.manufacturer': d.manufacturer || '', 'ro.product.brand': d.brand || '',
      'ro.product.device': d.device || '', 'ro.product.board': d.board || '', 'ro.hardware': d.hardware || '',
      'ro.build.version.release': d.android || '', 'ro.build.version.sdk': String(d.sdk || ''),
      'ro.build.version.security_patch': d.patch || '', 'ro.product.cpu.abi': d.abi || '',
      'persist.sys.locale': d.locale || '', 'ro.kernel.version': d.kernel || '',
      'mamute.version': mamuteVer().name, 'mamute.path': d.mamutePath || FS.home(),
    };
    if (args[0]) {
      const v = props[args[0]];
      if (v == null) { io.out('\n'); return 1; }
      io.out(String(v) + '\n');
      return 0;
    }
    Object.keys(props).sort().forEach((k) => io.out(`[${k}]: [${props[k]}]\n`));
    return 0;
  });

  def('lscpu', 'Informações da CPU do aparelho', 'lscpu', (args, stdin, sess, io) => {
    const d = devInfo();
    const rows = [
      ['Arquitetura', arch()], ['CPU(s)', String(d.cores || '—')], ['ABI principal', d.abi || '—'],
      ['ABIs suportadas', Array.isArray(d.abis) ? d.abis.join(', ') : (d.abi || '—')],
      ['Placa', d.board || '—'], ['Hardware', d.hardware || '—'], ['Dispositivo', d.device || '—'],
      ['Kernel', d.kernel || '—'],
    ];
    rows.forEach(([k, v]) => io.out(`${BYEL}${pad(k + ':', 20)}${R}${v}\n`));
    return 0;
  });

  def('lsblk', 'Discos e partições do aparelho', 'lsblk', (args, stdin, sess, io) => {
    const d = devInfo();
    const total = Number(d.deviceTotal) || 0, free = Number(d.deviceFree) || 0;
    const used = Math.max(0, total - free);
    io.out(`${B}NAME              SIZE   USED  AVAIL MOUNTPOINT${R}\n`);
    io.out(`${pad('sda (aparelho)', 16)} ${padL(total ? gb(total) : '—', 7)} ${padL(total ? gb(used) : '—', 6)} ${padL(total ? gb(free) : '—', 6)} /storage/emulated/0\n`);
    io.out(`${pad('mamute-os', 16)} ${padL(humanSize(Number(d.mamuteSize) || 0), 7)} ${padL(humanSize(Number(d.mamuteSize) || 0), 6)} ${padL('—', 6)} ${d.mamutePath || FS.home()}\n`);
    return 0;
  });

  def('stat', 'Detalhes de um arquivo ou pasta', 'stat caminho', (args, stdin, sess, io) => {
    const t = args[0] || '.'; const full = FS.resolve(sess.cwd, t); const st = FS.stat(full);
    if (!st.exists) { io.err(`stat: ${t}: No such file or directory\n`); return 1; }
    const kind = st.dir ? 'pasta' : (FS.describe ? FS.describe({ name: FS.basename(full) }) : 'arquivo');
    const size = st.dir ? (FS.usage(full).size || 0) : (st.size || 0);
    io.out(`  Arquivo: ${full}\n  Tipo: ${kind}\n  Tamanho: ${humanSize(size)} (${size} bytes)\n  Modificado: ${st.mtime ? new Date(st.mtime).toLocaleString('pt-BR') : '—'}\n`);
    return 0;
  });

  def('file', 'Diz o tipo real de um arquivo (Windows, macOS, Linux ou web)', 'file caminho…', (args, stdin, sess, io) => {
    if (!args.length) { io.err('usage: file caminho ...\n'); return 1; }
    let code = 0;
    args.forEach((a) => {
      const full = FS.resolve(sess.cwd, a); const st = FS.stat(full);
      if (!st.exists) { io.out(`${a}: cannot open (No such file or directory)\n`); code = 1; return; }
      if (st.dir) { io.out(`${a}: directory\n`); return; }
      if (typeof MamuteFiles === 'undefined') { io.out(`${a}: ${FS.describe({ name: FS.basename(full) })}\n`); return; }
      const rb = FS.readBytes(full, 8 * 1024 * 1024);
      if (!rb.ok) { io.out(`${a}: cannot open (${rb.error || 'erro'})\n`); code = 1; return; }
      const info = MamuteFiles.detect(FS.basename(full), rb.bytes);
      const det = (info.details || []).slice(0, 2).map((d) => d.v).join(', ');
      const plat = info.platform && info.platform !== 'Todos' ? ` [${info.platform}]` : '';
      io.out(`${a}: ${info.label}${plat}${det ? ' (' + det + ')' : ''} · ${info.signature} · ${info.sizeText}${info.executable ? ' · somente inspeção' : ''}\n`);
    });
    return code;
  });

  /* ------------------------------------------------------------ arquivos compactados e binários */
  function binFile(arg, sess, io, cmd) {
    const full = FS.resolve(sess.cwd, arg);
    const st = FS.stat(full);
    if (!st.exists) { io.err(`${cmd}: ${arg}: No such file or directory\n`); return null; }
    if (st.dir) { io.err(`${cmd}: ${arg}: É uma pasta\n`); return null; }
    const r = FS.readBytes(full, 24 * 1024 * 1024);
    if (!r.ok) { io.err(`${cmd}: ${arg}: ${r.error || 'não foi possível ler'}\n`); return null; }
    return { full, bytes: r.bytes, name: FS.basename(full), dir: FS.dirname(full) };
  }
  def('unzip', 'Lista ou extrai um arquivo ZIP de verdade', 'unzip [-l] [-o] [-d pasta] arquivo.zip', (args, stdin, sess, io) => {
    const flags = []; let dest = null; let target = null;
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-d') { dest = args[++i]; continue; }
      if (a.startsWith('-') && a.length > 1) { flags.push(a.slice(1)); continue; }
      target = a;
    }
    if (!target) { io.err('usage: unzip [-l] [-o] [-d pasta] arquivo.zip\n'); return 1; }
    const f = binFile(target, sess, io, 'unzip'); if (!f) return 1;
    const fl = flags.join('');
    const extract = /o/.test(fl) && !/l/.test(fl);
    try {
      const list = MamuteArchive.list(f.bytes, f.name);
      const entries = list.entries || [];
      if (list.unsupported) { io.err(`unzip: ${target}: formato ${list.format} não suportado para extração (use ZIP, TAR, TAR.GZ ou GZ)\n`); return 1; }
      if (!extract) {
        io.out(`${B}Archive:  ${f.name}${R}\n  Length      Name\n---------  ----\n`);
        entries.forEach((e) => io.out(`${pad(String(e.size || 0), 9)}  ${e.name}\n`));
        const files = entries.filter((e) => !e.dir);
        io.out(`---------                     -------\n${pad(String(files.reduce((s, e) => s + (e.size || 0), 0)), 9)}  ${files.length} file(s)\n`);
        io.out(`${D}Para extrair: unzip -o ${target} [-d pasta]${R}\n`);
        return 0;
      }
      const outDir = dest ? FS.resolve(sess.cwd, dest) : sess.cwd;
      if (!FS.exists(outDir)) FS.mkdir(outDir);
      const r = MamuteArchive.extractTo(f.bytes, f.name, outDir);
      io.out(`Archive:  ${f.name}\n  inflating: ${r.files} arquivo(s) em ${FS.basename(r.target)} (${humanSize(r.bytes)})\n`);
      return 0;
    } catch (e) { io.err(`unzip: ${target}: ${e.message || e}\n`); return 1; }
  });
  def('zip', 'Cria um arquivo ZIP de verdade', 'zip [-r] destino.zip item…', (args, stdin, sess, io) => {
    const rest = args.filter((a) => !(a.startsWith('-') && a.length > 1));
    if (rest.length < 2) { io.err('usage: zip [-r] destino.zip item…\n'); return 1; }
    const out = rest[0].toLowerCase().endsWith('.zip') ? rest[0] : rest[0] + '.zip';
    const outFull = FS.resolve(sess.cwd, out);
    const paths = rest.slice(1).map((a) => FS.resolve(sess.cwd, a));
    for (const p of paths) if (!FS.exists(p)) { io.err(`zip: ${FS.basename(p)}: No such file or directory\n`); return 1; }
    try {
      const r = MamuteArchive.compress(paths, outFull, 'zip');
      io.out(`  adding: ${r.files} arquivo(s)${r.dirs ? ' e ' + r.dirs + ' pasta(s)' : ''} → ${out} (${humanSize(r.size)})\n`);
      return 0;
    } catch (e) { io.err(`zip: ${e.message || e}\n`); return 1; }
  });
  def('tar', 'Cria, lista ou extrai arquivos TAR e TAR.GZ', 'tar -cf|-xf|-tf|-czf|-xzf|-tzf arquivo.tar[.gz] [itens…]', (args, stdin, sess, io) => {
    if (!args.length) { io.err('usage: tar -c|-x|-t [-z] [-f] arquivo.tar[.gz] [itens…]\n'); return 1; }
    let flags = ''; let rest = args.slice();
    if (rest[0].startsWith('-')) { flags = rest.shift().slice(1); } else if (/^[cxt][a-z]*$/.test(rest[0])) { flags = rest.shift(); }
    let dest = null;
    if (/f/.test(flags) && rest.length) dest = rest.shift();
    const mode = /c/.test(flags) ? 'c' : /x/.test(flags) ? 'x' : /t/.test(flags) ? 't' : '';
    const gz = /z/.test(flags);
    if (!mode || !dest) { io.err('tar: informe -c (criar), -x (extrair) ou -t (listar) e o arquivo (-f). Ex.: tar -czf backup.tar.gz Documentos\n'); return 1; }
    if (mode === 'c') {
      const paths = rest.map((a) => FS.resolve(sess.cwd, a));
      if (!paths.length) { io.err('tar: informe os itens para empacotar\n'); return 1; }
      for (const p of paths) if (!FS.exists(p)) { io.err(`tar: ${FS.basename(p)}: Cannot stat: No such file or directory\n`); return 1; }
      try {
        const r = MamuteArchive.compress(paths, FS.resolve(sess.cwd, dest), gz ? 'tar.gz' : 'tar');
        io.out(`a ${r.files} arquivo(s)${r.dirs ? ' e ' + r.dirs + ' pasta(s)' : ''} → ${dest} (${humanSize(r.size)})\n`);
        return 0;
      } catch (e) { io.err(`tar: ${e.message || e}\n`); return 1; }
    }
    const f = binFile(dest, sess, io, 'tar'); if (!f) return 1;
    try {
      if (mode === 't') {
        const list = MamuteArchive.list(f.bytes, f.name);
        if (list.unsupported) { io.err(`tar: ${dest}: não parece ser um arquivo TAR\n`); return 1; }
        list.entries.forEach((e) => io.out(`${e.dir ? 'd' : '-'} ${pad(String(e.size || 0), 9)} ${e.name}\n`));
        io.out(`${D}${list.format} · ${list.entries.length} item(ns)${R}\n`);
        return 0;
      }
      const entries = MamuteArchive.extract(f.bytes, f.name);
      let n = 0;
      entries.forEach((e) => {
        const rel = MamuteArchive.safeName(e.name);
        if (!rel) return;
        const full = FS.join(sess.cwd, rel);
        if (e.dir) { if (!FS.exists(full)) FS.mkdir(full); return; }
        const par = FS.dirname(full);
        if (!FS.exists(par)) FS.mkdir(par);
        if (FS.writeBytes(full, e.data || new Uint8Array(0)).ok) n++;
      });
      io.out(`x ${n} arquivo(s) extraído(s) em ${FS.basename(sess.cwd) || '/'}\n`);
      return 0;
    } catch (e) { io.err(`tar: ${dest}: ${e.message || e}\n`); return 1; }
  });
  def('gzip', 'Compacta um arquivo em GZIP (o original é mantido)', 'gzip arquivo…', (args, stdin, sess, io) => {
    if (!args.length) { io.err('usage: gzip arquivo…\n'); return 1; }
    let code = 0;
    args.forEach((a) => {
      if (a.toLowerCase().endsWith('.gz')) { io.err(`gzip: ${a}: already has .gz suffix -- unchanged\n`); code = 1; return; }
      const f = binFile(a, sess, io, 'gzip'); if (!f) { code = 1; return; }
      try {
        const gz = MamuteArchive.gzip(f.bytes, f.name);
        const out = FS.uniquePath(f.dir, f.name + '.gz');
        FS.writeBytes(out, gz);
        io.out(`${f.name} → ${FS.basename(out)} (${humanSize(f.bytes.length)} → ${humanSize(gz.length)})\n`);
      } catch (e) { io.err(`gzip: ${a}: ${e.message || e}\n`); code = 1; }
    });
    return code;
  });
  def('gunzip', 'Descompacta um arquivo .gz (o .gz é mantido)', 'gunzip arquivo.gz', (args, stdin, sess, io) => {
    if (!args.length) { io.err('usage: gunzip arquivo.gz\n'); return 1; }
    let code = 0;
    args.forEach((a) => {
      const f = binFile(a, sess, io, 'gunzip'); if (!f) { code = 1; return; }
      try {
        const g = MamuteArchive.gunzip(f.bytes);
        const out = FS.uniquePath(f.dir, f.name.replace(/\.(gz|gzip)$/i, '') || 'arquivo');
        FS.writeBytes(out, g.data);
        io.out(`${f.name} → ${FS.basename(out)} (${humanSize(f.bytes.length)} → ${humanSize(g.data.length)})\n`);
      } catch (e) { io.err(`gunzip: ${a}: ${e.message || e}\n`); code = 1; }
    });
    return code;
  });
  def('hexdump', 'Mostra os bytes de um arquivo (assinatura em hexadecimal)', 'hexdump [-n bytes] arquivo', (args, stdin, sess, io) => {
    let n = 256; let target = null;
    for (let i = 0; i < args.length; i++) { if (args[i] === '-n' || args[i] === '-l') { n = Math.max(16, parseInt(args[++i], 10) || 256); } else if (!args[i].startsWith('-')) target = args[i]; }
    if (!target) { io.err('usage: hexdump [-n bytes] arquivo\n'); return 1; }
    const f = binFile(target, sess, io, 'hexdump'); if (!f) return 1;
    MamuteFiles.hexdump(f.bytes, n).forEach((l) => io.out(l + '\n'));
    if (f.bytes.length > n) io.out(`${D}… ${f.bytes.length} bytes no total${R}\n`);
    return 0;
  });
  def('xxd', 'Mostra o arquivo em hexadecimal (igual ao hexdump)', 'xxd [-l bytes] arquivo', (args, stdin, sess, io) => {
    let n = 256; let target = null;
    for (let i = 0; i < args.length; i++) { if (args[i] === '-l' || args[i] === '-n') { n = Math.max(16, parseInt(args[++i], 10) || 256); } else if (!args[i].startsWith('-')) target = args[i]; }
    if (!target) { io.err('usage: xxd [-l bytes] arquivo\n'); return 1; }
    const f = binFile(target, sess, io, 'xxd'); if (!f) return 1;
    MamuteFiles.hexdump(f.bytes, n).forEach((l) => io.out(l + '\n'));
    if (f.bytes.length > n) io.out(`${D}… ${f.bytes.length} bytes no total${R}\n`);
    return 0;
  });

  /* ------------------------------------------------------------ Loja Mamute */
  def('pkg', 'Loja Mamute: instalar e desinstalar apps de verdade', 'pkg list | search texto | install id | remove id | info id', (args, stdin, sess, io) => {
    const S = (typeof StoreApps !== 'undefined') ? StoreApps : null;
    if (!S) { io.err('pkg: a Loja Mamute não está disponível nesta tela.\n'); return 1; }
    const sub = (args[0] || 'list').toLowerCase();
    const rest = args.slice(1);
    if (sub === 'list' || sub === 'ls' || sub === 'installed') {
      const list = S.installed();
      if (!list.length) {
        io.out(`Nenhum app da Loja instalado ainda.\n${D}Experimente: pkg search navegador  •  pkg install chrome  •  pkg install steam${R}\n`);
        return 0;
      }
      io.out(`${B}${pad('APP', 14)} ${pad('ID', 11)} ${pad('TAMANHO', 9)} PASTA${R}\n`);
      list.forEach((m) => io.out(`${pad(m.name || m.id, 14)} ${pad(m.id, 11)} ${pad(humanSize(S.sizeOf(m.id)), 9)} ${S.appDir(m.id)}\n`));
      io.out(`${D}${list.length} app(s) · ${humanSize(list.reduce((n, m) => n + S.sizeOf(m.id), 0))} em ${S.DIR}${R}\n`);
      return 0;
    }
    if (sub === 'search' || sub === 'find') {
      const q = rest.join(' ').toLowerCase();
      if (!q) { io.err('pkg: informe o que procurar (ex.: pkg search navegador)\n'); return 1; }
      const hits = S.CATALOG.filter((a) => [a.id, a.name, a.category, a.desc].join(' ').toLowerCase().includes(q));
      if (!hits.length) { io.out(`Nada encontrado para "${q}" na Loja Mamute.\n`); return 1; }
      hits.forEach((a) => io.out(`${S.isInstalled(a.id) ? BGRN + '●' : GRY + '○'} ${B}${pad(a.name, 12)}${R} ${D}${pad(a.id, 10)}${R} ${a.category}\n`));
      io.out(`${D}● instalado  ○ disponível  •  instale com: pkg install <id>${R}\n`);
      return 0;
    }
    if (sub === 'install' || sub === 'add' || sub === 'i') {
      const id = (rest[0] || '').toLowerCase();
      if (!id) { io.err('pkg: informe o app (ex.: pkg install steam). Use "pkg search" para ver opções.\n'); return 1; }
      const def = S.byId(id);
      if (!def) { io.err(`pkg: "${id}" não está no catálogo da Loja Mamute. Use "pkg search".\n`); return 1; }
      const r = S.install(id);
      if (!r.ok) { io.err(`pkg: ${r.error || 'falha ao instalar'}\n`); return 1; }
      io.out(`${BGRN}✓${R} ${def.name} ${r.already ? 'já está instalado' : 'instalado'} em ${S.appDir(id)}\n`);
      if (!r.already) io.out(`${D}  Abra com: open -a ${def.name}   •   Desinstale com: pkg remove ${id}${R}\n`);
      return 0;
    }
    if (sub === 'remove' || sub === 'uninstall' || sub === 'rm' || sub === 'del') {
      const id = (rest[0] || '').toLowerCase();
      if (!id) { io.err('pkg: informe o app (ex.: pkg remove steam). Use "pkg list".\n'); return 1; }
      if (!S.isInstalled(id)) { io.err(`pkg: "${id}" não está instalado.\n`); return 1; }
      const r = S.uninstall(id);
      if (!r.ok) { io.err(`pkg: ${r.error || 'não foi possível desinstalar'}\n`); return 1; }
      io.out(`${BGRN}✓${R} ${id} desinstalado — pasta do app e dados apagados (${humanSize(r.freed || 0)} liberados)\n`);
      return 0;
    }
    if (sub === 'info' || sub === 'show') {
      const id = (rest[0] || '').toLowerCase();
      const def = S.byId(id);
      if (!def) { io.err(`pkg: "${id}" não está no catálogo.\n`); return 1; }
      const inst = S.isInstalled(id);
      io.out(`${B}${def.name}${R} (${def.id}) — ${def.category}\n${def.desc}\n`);
      io.out(`${BYEL}Status${R}: ${inst ? BGRN + 'instalado' + R : 'disponível na Loja'}\n`);
      io.out(`${BYEL}Pasta${R}: ${S.appDir(id)}\n${BYEL}Dados${R}: ${S.dataDir(id)}\n`);
      if (inst) io.out(`${BYEL}Tamanho${R}: ${humanSize(S.sizeOf(id))}\n`);
      return 0;
    }
    io.err('pkg: uso — pkg list | pkg search texto | pkg install id | pkg remove id | pkg info id\n');
    return 1;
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
    const dev = devInfo();
    const ramT = Number(dev.ramTotal) || 0, ramA = Number(dev.ramAvail) || 0;
    const dT = Number(dev.deviceTotal) || 0, dF = Number(dev.deviceFree) || 0;
    const appsN = (typeof StoreApps !== 'undefined') ? StoreApps.installed().length : 0;
    const host = `${dev.manufacturer || ''} ${dev.model || ''}`.trim() || `${Store.get('macName')} (${Store.get('macModel')})`;
    const info = [
      `${BGRN}${B}${sess.user}${R}@${BGRN}${B}${sess.host}${R}`,
      `${GRY}-----------------------${R}`,
      `${BYEL}SO${R}: Mamute OS ${mamuteVer().name} · Android ${dev.android || '?'}`,
      `${BYEL}Host${R}: ${host}`,
      `${BYEL}Kernel${R}: ${dev.kernel || '?'} ${arch()}`,
      `${BYEL}Uptime${R}: ${upStr(bootMs(sess))}`,
      `${BYEL}Shell${R}: zsh 5.9`,
      `${BYEL}Res${R}: ${dev.screenW || '—'}x${dev.screenH || '—'} @ ${dev.densityDpi || '—'}dpi`,
      `${BYEL}CPU${R}: ${dev.hardware || dev.board || '—'} (${dev.cores || '—'} núcleos)`,
      `${BYEL}RAM${R}: ${ramT ? `${gb(ramT - ramA)} / ${gb(ramT)}` : (Store.get('memory') || '—')}`,
      `${BYEL}Disco${R}: ${dT ? `${gb(dT - dF)} / ${gb(dT)}` : (Store.get('storage') || '—')}`,
      `${BYEL}Mamute OS${R}: ${humanSize(Number(dev.mamuteSize) || 0)} · ${appsN} app(s) da Loja`,
      ``,
      `${B}${['#FF5F57', '#FEBC2E', '#28C840', '#0A84FF', '#BF5AF2', '#FF375F'].map((c, i) => `\x1b[${[31, 33, 32, 34, 35, 91][i]}m███${R}`).join('')}`,
    ];
    if ((sess.cols || 80) >= 78) {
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

  /* ------------------------------------------------------------ v2.1.0: mais comandos */
  def('alias', 'Cria um atalho para outro comando', "alias [nome='comando']", (args, stdin, sess, io) => {
    if (!sess.aliases) sess.aliases = {};
    if (!args.length) {
      const keys = Object.keys(sess.aliases).sort();
      if (!keys.length) { io.out('Nenhum alias definido.\n' + D + "Exemplo: alias ll='ls -l'" + R + '\n'); return 0; }
      keys.forEach((k) => io.out(`${k}='${sess.aliases[k]}'\n`));
      return 0;
    }
    const raw = args.join(' ');
    const m = raw.match(/^([A-Za-z0-9_]+)=(.+)$/);
    if (!m) { io.err("alias: use alias nome='comando'\n"); return 1; }
    sess.aliases[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    io.out(`alias ${m[1]}='${sess.aliases[m[1]]}'\n`);
    return 0;
  });
  def('unalias', 'Remove um alias', 'unalias nome | unalias -a', (args, stdin, sess, io) => {
    if (!sess.aliases) sess.aliases = {};
    if (args[0] === '-a') { sess.aliases = {}; return 0; }
    if (!args[0]) { io.err('unalias: informe o nome do alias\n'); return 1; }
    if (!(args[0] in sess.aliases)) { io.err(`unalias: ${args[0]}: não encontrado\n`); return 1; }
    delete sess.aliases[args[0]];
    return 0;
  });
  def('export', 'Define uma variável da sessão (use $NOME depois)', 'export [NOME=valor]', (args, stdin, sess, io) => {
    if (!sess.vars) sess.vars = {};
    if (!args.length) {
      const all = Object.assign({ USER: sess.user || 'usuario', HOME: FS.home(), PWD: sess.cwd, SHELL: '/bin/zsh' }, sess.vars);
      Object.keys(all).sort().forEach((k) => io.out(`${k}=${all[k]}\n`));
      return 0;
    }
    args.forEach((a) => {
      const i = a.indexOf('=');
      if (i > 0) sess.vars[a.slice(0, i)] = a.slice(i + 1);
      else if (sess.vars[a] == null) sess.vars[a] = '';
    });
    return 0;
  });
  def('unset', 'Remove uma variável da sessão', 'unset NOME', (args, stdin, sess, io) => {
    if (!sess.vars) sess.vars = {};
    if (!args[0]) { io.err('unset: informe o nome da variável\n'); return 1; }
    delete sess.vars[args[0]];
    return 0;
  });
  def('base64', 'Codifica ou decodifica texto em Base64', 'base64 [-d] [texto]  (ou use um pipe)', (args, stdin, sess, io) => {
    const dec = args[0] === '-d' || args[0] === '--decode' || args[0] === '-D';
    const rest = dec ? args.slice(1).join(' ') : args.join(' ');
    const src = rest || stdin || '';
    try {
      if (dec) {
        const bin = atob(String(src).replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        io.out(new TextDecoder().decode(bytes) + '\n');
      } else {
        const bytes = new TextEncoder().encode(src);
        let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
        io.out(btoa(bin) + '\n');
      }
      return 0;
    } catch (e) { io.err('base64: entrada inválida\n'); return 1; }
  });
  def('factor', 'Mostra os fatores primos de um número', 'factor número [número…]', (args, stdin, sess, io) => {
    if (!args.length) { io.err('factor: informe um número inteiro\n'); return 1; }
    let bad = false;
    args.forEach((a) => {
      let n = Math.floor(Number(a));
      if (!isFinite(n) || n < 2 || Math.abs(n) > 1e12) { io.err(`factor: ${a}: inválido\n`); bad = true; return; }
      const out = []; let d = 2;
      while (d * d <= n && d < 100000) { while (n % d === 0) { out.push(d); n /= d; } d += d === 2 ? 1 : 2; }
      if (n > 1) out.push(n);
      io.out(`${a}: ${out.join(' ')}\n`);
    });
    return bad ? 1 : 0;
  });
  def('cal', 'Calendário do mês', 'cal [mês] [ano]', (args, stdin, sess, io) => {
    const now = new Date();
    const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    let m = now.getMonth(), y = now.getFullYear();
    if (args.length === 1) { m = Math.floor(Number(args[0])) - 1; }
    if (args.length >= 2) { m = Math.floor(Number(args[0])) - 1; y = Math.floor(Number(args[1])); }
    if (!(m >= 0 && m <= 11) || !(y >= 1900 && y <= 2200)) { io.err('cal: uso: cal [1-12] [1900-2200]\n'); return 1; }
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const head = `${MES[m]} ${y}`;
    io.out(B + head.padStart(Math.floor((20 + head.length) / 2)).padEnd(20) + R + '\n');
    io.out(D + 'do se te qu qu se sá' + R + '\n');
    let line = '   '.repeat(first);
    for (let d = 1; d <= days; d++) {
      const isToday = (d === now.getDate() && m === now.getMonth() && y === now.getFullYear());
      line += (isToday ? '\x1b[7m' + B + String(d).padStart(2) + R : String(d).padStart(2)) + ' ';
      if ((first + d) % 7 === 0) { io.out(line.replace(/\s+$/, '') + '\n'); line = ''; }
    }
    if (line.trim()) io.out(line.replace(/\s+$/, '') + '\n');
    return 0;
  });
  def('diff', 'Compara dois arquivos linha a linha', 'diff arquivo1 arquivo2', (args, stdin, sess, io) => {
    if (args.length < 2) { io.err('diff: uso: diff arquivo1 arquivo2\n'); return 1; }
    const a = FS.read(FS.resolve(sess.cwd, args[0])), b = FS.read(FS.resolve(sess.cwd, args[1]));
    if (!a.ok) { io.err(`diff: ${args[0]}: ${a.error || 'não foi possível ler'}\n`); return 2; }
    if (!b.ok) { io.err(`diff: ${args[1]}: ${b.error || 'não foi possível ler'}\n`); return 2; }
    const la = String(a.data || '').split('\n'), lb = String(b.data || '').split('\n');
    let changes = 0;
    io.out(`--- ${args[0]}\n+++ ${args[1]}\n`);
    const n = Math.max(la.length, lb.length);
    for (let i = 0; i < n; i++) {
      if (la[i] === lb[i]) continue;
      changes++;
      io.out(`\x1b[36m@@ linha ${i + 1} @@\x1b[0m\n`);
      if (la[i] != null) io.out(`\x1b[31m- ${la[i]}\x1b[0m\n`);
      if (lb[i] != null) io.out(`\x1b[32m+ ${lb[i]}\x1b[0m\n`);
    }
    if (!changes) io.out('Os arquivos são iguais.\n');
    return changes ? 1 : 0;
  });
  def('fortune', 'Uma frase curta para alegrar o terminal', 'fortune', (args, stdin, sess, io) => {
    const list = [
      'O mamute não tem pressa: ele tem memória.',
      'Se o código funciona, não mexa. Se não funciona, leia o erro.',
      'Feito no Brasil, rodando no seu aparelho, sem mandar nada para ninguém.',
      'Um backup por dia mantém a tristeza de lado.',
      'O terminal é só uma conversa entre você e a pasta.',
      'Dados seus ficam seus. Simples assim.',
      'Quem salva com Ctrl+S vive mais tranquilo.',
      'Hoje é um ótimo dia para apagar a lixeira.',
      'Não existe nuvem: existe o seu aparelho.',
      'O melhor app é o que funciona sem internet.',
    ];
    io.out(`${BYEL}${list[Math.floor(Math.random() * list.length)]}${R}\n`);
    return 0;
  });

  /* v2.2.0: comandos novos — rev, tr, cut, expr, sha256, morse, say, cowsay */
  function sha256Hex(bytes) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const l = bytes.length;
    const padLen = (((56 - ((l + 1) % 64)) % 64) + 64) % 64;
    const total = l + 1 + padLen + 8;
    const buf = new Uint8Array(total);
    buf.set(bytes, 0); buf[l] = 0x80;
    const hi = Math.floor(l / 0x20000000), lo = (l * 8) >>> 0;
    buf[total - 8] = (hi >>> 24) & 255; buf[total - 7] = (hi >>> 16) & 255; buf[total - 6] = (hi >>> 8) & 255; buf[total - 5] = hi & 255;
    buf[total - 4] = (lo >>> 24) & 255; buf[total - 3] = (lo >>> 16) & 255; buf[total - 2] = (lo >>> 8) & 255; buf[total - 1] = lo & 255;
    const w = new Int32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = (buf[off + i * 4] << 24) | (buf[off + i * 4 + 1] << 16) | (buf[off + i * 4 + 2] << 8) | buf[off + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  def('sha256', 'Calcula o hash SHA-256 de um texto, arquivo ou pipe', 'sha256 [texto… | arquivo…]  (ou use um pipe)', (args, stdin, sess, io) => {
    const enc = new TextEncoder();
    if (!args.length) {
      if (!stdin) { io.err('sha256: informe um texto, um arquivo ou use um pipe (ex.: echo oi | sha256)'); return 1; }
      io.out(`${sha256Hex(enc.encode(stdin))}  -\n`);
      return 0;
    }
    let code = 0;
    args.forEach((a) => {
      const st = FS.stat(FS.resolve(sess.cwd, a));
      if (st && st.exists && !st.dir) {
        const r = FS.read(FS.resolve(sess.cwd, a));
        if (!r.ok) { io.err(`sha256: ${a}: ${r.error}`); code = 1; return; }
        io.out(`${sha256Hex(enc.encode(r.content))}  ${a}\n`);
      } else if (st && st.exists && st.dir) {
        io.err(`sha256: ${a}: é uma pasta`); code = 1;
      } else {
        io.out(`${sha256Hex(enc.encode(args.join(' ')))}  -\n`);
      }
    });
    return code;
  });
  COMMANDS['sha256sum'] = COMMANDS['sha256'];
  def('rev', 'Inverte a ordem dos caracteres de cada linha', 'rev [texto…]  (ou use um pipe)', (args, stdin, sess, io) => {
    const src = args.length ? args.join(' ') : stdin;
    if (src == null || src === '') { io.err('rev: informe um texto ou use um pipe'); return 1; }
    const lines = String(src).replace(/\n$/, '').split('\n');
    lines.forEach((ln) => io.out(`${Array.from(ln).reverse().join('')}\n`));
    return 0;
  });
  function trSet(spec) {
    const out = [];
    const s = String(spec).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\s/g, ' ');
    for (let i = 0; i < s.length; i++) {
      if (s[i + 1] === '-' && i + 2 < s.length) {
        const a = s.charCodeAt(i), b = s.charCodeAt(i + 2);
        if (a <= b) { for (let c = a; c <= b; c++) out.push(String.fromCharCode(c)); i += 2; continue; }
      }
      out.push(s[i]);
    }
    return out;
  }
  def('tr', 'Troca ou apaga caracteres (a-z A-Z, abc xyz)', 'tr [-d] conjunto1 [conjunto2]  (ou use um pipe)', (args, stdin, sess, io) => {
    let del = false; const rest = [];
    args.forEach((a) => { if (a === '-d' || a === '--delete') del = true; else rest.push(a); });
    if (stdin == null && !rest.length) { io.err('tr: informe os conjuntos ou use um pipe'); return 1; }
    const src = stdin || '';
    if (del) {
      if (!rest[0]) { io.err('tr: informe o conjunto de caracteres a apagar'); return 1; }
      const kill = new Set(trSet(rest[0]));
      io.out(Array.from(src).filter((c) => !kill.has(c)).join(''));
      return 0;
    }
    if (!rest[0]) { io.err('tr: informe conjunto1 e conjunto2'); return 1; }
    const a = trSet(rest[0]), b = trSet(rest[1] || '');
    if (!b.length) { io.err('tr: informe o conjunto2 (ou use -d para apagar)'); return 1; }
    const map = new Map();
    a.forEach((ch, i) => { if (!map.has(ch)) map.set(ch, b[Math.min(i, b.length - 1)]); });
    io.out(Array.from(src).map((c) => (map.has(c) ? map.get(c) : c)).join(''));
    return 0;
  });
  function cutList(spec, max) {
    const out = [];
    String(spec).split(',').forEach((part) => {
      const m = part.match(/^(\d*)(?:-(\d*))?$/);
      if (!m) return;
      let a = m[1] === '' ? 1 : parseInt(m[1], 10);
      let b = m[2] === undefined ? a : (m[2] === '' ? max : parseInt(m[2], 10));
      if (a > b) { const t = a; a = b; b = t; }
      out.push([Math.max(1, a), Math.min(max, b)]);
    });
    return out;
  }
  def('cut', 'Corta colunas (por caractere) ou campos (por delimitador)', 'cut -c 1-5 | cut -d : -f 1,3  (ou use um pipe)', (args, stdin, sess, io) => {
    let cSpec = null, fSpec = null, delim = '\t';
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-c' || a === '--characters') cSpec = args[++i];
      else if (a.startsWith('-c') && a.length > 2) cSpec = a.slice(2);
      else if (a === '-f' || a === '--fields') fSpec = args[++i];
      else if (a.startsWith('-f') && a.length > 2) fSpec = a.slice(2);
      else if (a === '-d' || a === '--delimiter') delim = args[++i];
      else if (a.startsWith('-d') && a.length > 2) delim = a.slice(2);
      else if (a === '-s') { /* silencioso: ignorado */ }
    }
    if (!cSpec && !fSpec) { io.err('cut: informe -c LISTA ou -f LISTA (com -d SEPARADOR)'); return 1; }
    if (stdin == null) { io.err('cut: use um pipe ou redirecione um arquivo para a entrada'); return 1; }
    const lines = String(stdin).replace(/\n$/, '').split('\n');
    lines.forEach((ln) => {
      if (cSpec) {
        const ch = Array.from(ln); const ranges = cutList(cSpec, ch.length);
        io.out(ranges.map(([a, b]) => ch.slice(a - 1, b).join('')).join('') + '\n');
      } else {
        const parts = ln.split(delim === '\\t' ? '\t' : delim); const ranges = cutList(fSpec, parts.length);
        io.out(ranges.map(([a, b]) => parts.slice(a - 1, b).join(delim === '\\t' ? '\t' : delim)).join(delim === '\\t' ? '\t' : delim) + '\n');
      }
    });
    return 0;
  });
  def('expr', 'Faz uma conta simples: expr 2 + 3', 'expr NÚMERO OPERADOR NÚMERO   (+  -  *  /  %  **)', (args, stdin, sess, io) => {
    const a = args.join(' ').trim();
    const m = a.match(/^(-?\d+(?:\.\d+)?)\s*(\*\*|[+\-*\/%])\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) { io.err('expr: use expr NÚMERO OPERADOR NÚMERO (ex.: expr 6 * 7)'); return 1; }
    const x = Number(m[1]), y = Number(m[3]), op = m[2];
    let r;
    if (op === '+') r = x + y; else if (op === '-') r = x - y; else if (op === '*') r = x * y;
    else if (op === '**') r = Math.pow(x, y);
    else if (op === '/') { if (y === 0) { io.err('expr: divisão por zero'); return 1; } r = (Number.isInteger(x) && Number.isInteger(y)) ? Math.trunc(x / y) : x / y; }
    else if (op === '%') { if (y === 0) { io.err('expr: divisão por zero'); return 1; } r = x % y; }
    io.out(`${Number.isInteger(r) ? r : Number(r.toFixed(8))}\n`);
    return r === 0 ? 1 : 0;
  });
  const MORSE_MAP = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.' };
  def('morse', 'Converte texto em código Morse (ou -d para decodificar)', 'morse [-d] texto  (ou use um pipe)', (args, stdin, sess, io) => {
    let dec = false; const rest = [];
    args.forEach((a) => { if (a === '-d' || a === '--decode') dec = true; else rest.push(a); });
    const src = rest.length ? rest.join(' ') : (stdin || '');
    if (!src.trim()) { io.err('morse: informe um texto (ex.: morse SOS)'); return 1; }
    const norm = src.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (!dec) {
      const words = norm.trim().split(/\s+/).map((w) => Array.from(w).map((ch) => MORSE_MAP[ch] || '').filter(Boolean).join(' '));
      io.out(`${BYEL}${words.join('   /   ')}${R}\n`);
      return 0;
    }
    const rev = {}; Object.keys(MORSE_MAP).forEach((k) => { rev[MORSE_MAP[k]] = k; });
    const out = norm.replace(/\s*\/\s*/g, ' / ').split(/\s+/).map((t) => (t === '/' ? '/' : (rev[t] || ''))).join(' ');
    io.out(`${out}\n`);
    return 0;
  });
  def('say', 'Fala um texto em voz alta (usa a voz do aparelho)', 'say [-r 1.2] texto…', (args, stdin, sess, io) => {
    let rate = 1; const rest = [];
    for (let i = 0; i < args.length; i++) { if (args[i] === '-r' && args[i + 1]) { rate = Math.min(2, Math.max(0.5, Number(args[++i]) || 1)); } else rest.push(args[i]); }
    const text = (rest.length ? rest.join(' ') : (stdin || '')).trim();
    if (!text) { io.err('say: informe o texto que deve ser falado (ex.: say Olá, mamute)'); return 1; }
    let ok = false;
    try {
      if (typeof Native !== 'undefined' && Native.isAndroid && Native.isAndroid() && Native.speak) { Native.speak(text, rate); ok = true; }
      else if (typeof window !== 'undefined' && window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
        window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; u.rate = rate; window.speechSynthesis.speak(u); ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) { io.err('say: a voz não está disponível neste ambiente'); return 1; }
    io.out(`${D}Falando:${R} ${text}\n`);
    return 0;
  });
  def('cowsay', 'A vaca do terminal repete o que você digitar', 'cowsay [texto…]', (args, stdin, sess, io) => {
    const text = (args.length ? args.join(' ') : (stdin || '')).trim() || 'Muuu!';
    const words = text.split(/\s+/); const lines = []; let cur = '';
    words.forEach((w) => { if ((cur + ' ' + w).trim().length > 34 && cur) { lines.push(cur); cur = w; } else cur = (cur ? cur + ' ' : '') + w; });
    if (cur) lines.push(cur);
    const wmax = Math.max(...lines.map((l) => l.length), 1);
    const top = ' ' + '_'.repeat(wmax + 2);
    io.out(`${top}\n`);
    lines.forEach((l, i) => {
      const pre = lines.length === 1 ? '< ' : (i === 0 ? '/ ' : (i === lines.length - 1 ? '\\ ' : '| '));
      const post = lines.length === 1 ? ' >' : (i === 0 ? ' \\' : (i === lines.length - 1 ? ' /' : ' |'));
      io.out(`${pre}${l}${' '.repeat(wmax - l.length)}${post}\n`);
    });
    io.out(' ' + '-'.repeat(wmax + 2) + '\n');
    io.out('        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n');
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
      /* v2.1.0: atribuição no início da linha (FOO=bar) e aliases */
      while (tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[0])) {
        const eq = tokens[0].indexOf('=');
        if (!sess.vars) sess.vars = {};
        sess.vars[tokens[0].slice(0, eq)] = tokens[0].slice(eq + 1);
        tokens.shift();
      }
      if (!tokens.length) continue;
      if (sess.aliases && sess.aliases[tokens[0]]) {
        const exp = tokenize(sess.aliases[tokens[0]]);
        if (exp.length) tokens = exp.concat(tokens.slice(1));
      }
      let name = tokens[0], args = tokens.slice(1);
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

  /** v2.1.0: expande $VAR e ${VAR} (fora de aspas simples) usando sess.vars + padrões. */
  function expandVars(line, sess) {
    const vars = Object.assign({
      HOME: FS.home(), USER: (sess.user || (Store.get('username') || 'usuario')), PWD: sess.cwd,
      SHELL: '/bin/zsh', HOSTNAME: sess.host || 'mamute', TERM: 'xterm-256color', LANG: 'pt_BR.UTF-8',
    }, sess.env || {}, sess.vars || {});
    let out = '', inS = false, inD = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === "'" && !inD) { inS = !inS; out += ch; continue; }
      if (ch === '"' && !inS) { inD = !inD; out += ch; continue; }
      if (ch === '\\' && !inS && i + 1 < line.length) { out += ch + line[i + 1]; i++; continue; }
      if (ch === '$' && !inS) {
        const m = /^\$(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*))/.exec(line.slice(i));
        if (m) { const name = m[1] || m[2]; out += (vars[name] != null ? String(vars[name]) : ''); i += m[0].length - 1; continue; }
      }
      out += ch;
    }
    return out;
  }

  /** Runs one command line. Returns { output, clear, exit, code, open:[{path, app}] } */
  function run(line, sess) {
    const res = { output: '', clear: false, exit: false, code: 0, open: [] };
    const emit = (t) => { if (t) res.output += t; };
    const jobs = splitOutside(String(line || ''), [';', '&&']);
    let prevCode = 0;
    for (let j = 0; j < jobs.length; j++) {
      if (j > 0 && jobs[j - 1].sep === '&&' && prevCode !== 0) continue;
      const job = expandVars(jobs[j].text.trim(), sess);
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
      const words = before.trim().split(/\s+/);
      if (words[0] === 'pkg') {
        const S = (typeof StoreApps !== 'undefined') ? StoreApps : null;
        if (words.length === 1) cands = ['list', 'search', 'install', 'remove', 'info'].filter((c) => c.startsWith(word));
        else if (S && ['install', 'remove', 'info'].includes(words[1])) {
          const src = words[1] === 'remove' ? S.installed().map((m) => m.id) : S.CATALOG.map((a) => a.id);
          cands = src.filter((c) => c.startsWith(word));
        }
        if (cands.length === 1) return { line: before + cands[0] + ' ', cands };
        return { line, cands };
      }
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
