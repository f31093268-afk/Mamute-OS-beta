// Teste do archive.js em Node, com arquivos reais gerados pelo Python.
const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/mac/js/archive.js'), 'utf8');
const ctx = { console, TextEncoder, TextDecoder, Uint8Array, DataView, Date, Math, Map, Array, Error, String, Number };
vm.createContext(ctx);
vm.runInContext(src + '\n;globalThis.MA = MamuteArchive;', ctx);
const MA = ctx.MA;
const tmp = '/tmp/archtest';
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });
// Arquivos de teste reais
fs.writeFileSync(tmp + '/ola.txt', 'Olá, Mamute! '.repeat(500));
fs.writeFileSync(tmp + '/bin.dat', Buffer.from(Array.from({ length: 3000 }, (_, i) => (i * 37) % 256)));
fs.mkdirSync(tmp + '/sub', { recursive: true });
fs.writeFileSync(tmp + '/sub/notas.md', '# Notas\n\n- item 1\n- item 2\n');
execSync(`cd ${tmp} && python3 - <<'EOF'
import zipfile, tarfile, gzip, os
with zipfile.ZipFile('real.zip','w',zipfile.ZIP_DEFLATED) as z:
    z.write('ola.txt'); z.write('bin.dat'); z.write('sub/notas.md'); z.writestr('sub/', '')
with zipfile.ZipFile('stored.zip','w',zipfile.ZIP_STORED) as z:
    z.write('ola.txt'); z.write('bin.dat')
with tarfile.open('real.tar','w') as t:
    t.add('ola.txt'); t.add('bin.dat'); t.add('sub')
with tarfile.open('real.tar.gz','w:gz') as t:
    t.add('ola.txt'); t.add('bin.dat'); t.add('sub')
with open('ola.txt','rb') as f, gzip.open('ola.txt.gz','wb') as g:
    g.write(f.read())
EOF`, { shell: '/bin/bash' });
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log('FAIL:', msg); } }
const rd = (f) => new Uint8Array(fs.readFileSync(tmp + '/' + f));
for (const zf of ['real.zip', 'stored.zip']) {
  const b = rd(zf);
  ok(MA.detect(b) === 'zip', zf + ' detect');
  const l = MA.list(b, zf);
  ok(l.entries.length === (zf === 'real.zip' ? 4 : 2), zf + ' list count ' + l.entries.length);
  const ex = MA.extract(b, zf);
  const txt = ex.find((e) => e.name === 'ola.txt');
  ok(txt && Buffer.from(txt.data).toString() === 'Olá, Mamute! '.repeat(500), zf + ' texto extraído');
  const bin = ex.find((e) => e.name === 'bin.dat');
  ok(bin && Buffer.from(bin.data).equals(fs.readFileSync(tmp + '/bin.dat')), zf + ' binário extraído');
  if (zf === 'real.zip') {
    const sub = ex.find((e) => e.name === 'sub/notas.md');
    ok(sub && Buffer.from(sub.data).toString().startsWith('# Notas'), zf + ' sub/notas.md');
  }
}
for (const tf of ['real.tar', 'real.tar.gz']) {
  const b = rd(tf);
  const ex = MA.extract(b, tf);
  const txt = ex.find((e) => e.name === 'ola.txt');
  ok(txt && Buffer.from(txt.data).toString() === 'Olá, Mamute! '.repeat(500), tf + ' texto');
  const bin = ex.find((e) => e.name === 'bin.dat');
  ok(bin && Buffer.from(bin.data).equals(fs.readFileSync(tmp + '/bin.dat')), tf + ' binário');
  ok(ex.some((e) => e.name === 'sub/notas.md'), tf + ' sub/notas.md ' + ex.map((e) => e.name).join(','));
  ok(ex.some((e) => e.dir && e.name === 'sub/'), tf + ' pasta sub');
}
const gz = rd('ola.txt.gz');
const g = MA.extract(gz, 'ola.txt.gz');
ok(g.length === 1 && Buffer.from(g[0].data).toString() === 'Olá, Mamute! '.repeat(500), 'gz single');
ok(g[0].name === 'ola.txt', 'gz name ' + g[0].name);
// Criar com nossa lib e validar com Python
const files = [
  { name: 'pasta/', dir: true },
  { name: 'pasta/ola.txt', bytes: new TextEncoder().encode('Olá, Mamute! '.repeat(500)) },
  { name: 'pasta/bin.dat', bytes: new Uint8Array(fs.readFileSync(tmp + '/bin.dat')) },
  { name: 'raiz.txt', bytes: new TextEncoder().encode('raiz') },
];
fs.writeFileSync(tmp + '/made.zip', Buffer.from(MA.zip(files)));
fs.writeFileSync(tmp + '/made.tar', Buffer.from(MA.tar(files)));
fs.writeFileSync(tmp + '/made.tar.gz', Buffer.from(MA.gzip(MA.tar(files), 'made.tar')));
fs.writeFileSync(tmp + '/made.txt.gz', Buffer.from(MA.gzip(files[1].bytes, 'ola.txt')));
const check = execSync(`cd ${tmp} && python3 - <<'EOF'
import zipfile, tarfile, gzip, io, sys
z = zipfile.ZipFile('made.zip'); bad = z.testzip()
print('zip_bad', bad, 'names', sorted(z.namelist()))
print('zip_ola', z.read('pasta/ola.txt') == ('Olá, Mamute! ' * 500).encode())
t = tarfile.open('made.tar'); print('tar_names', sorted(t.getnames()), 'ola', t.extractfile('pasta/ola.txt').read() == ('Olá, Mamute! ' * 500).encode())
t2 = tarfile.open('made.tar.gz'); print('tgz_names', sorted(t2.getnames()))
print('gz_ok', gzip.open('made.txt.gz').read() == ('Olá, Mamute! ' * 500).encode())
print('gz_name', gzip.open('made.txt.gz').name)
EOF`).toString();
console.log(check.trim());
ok(/zip_bad None/.test(check), 'python zip valid');
ok(/zip_ola True/.test(check), 'python zip content');
ok(check.includes("tar_names ['pasta', 'pasta/bin.dat', 'pasta/ola.txt', 'raiz.txt'] ola True"), 'python tar content');
ok(check.includes("tgz_names ['pasta', 'pasta/bin.dat', 'pasta/ola.txt', 'raiz.txt']"), 'python tgz content');
ok(/gz_ok True/.test(check), 'python gz content');
// CRC
ok(MA.crc32(new TextEncoder().encode('123456789')) === 0xCBF43926, 'crc32 vetor padrão');
// Nome grande no tar
const big = [{ name: 'uma/pasta/muito/comprida/'.repeat(4) + 'arquivo.txt', bytes: new TextEncoder().encode('x') }];
const tb = MA.tar(big); const te = MA.untar(tb);
ok(te.length === 1 && te[0].name === big[0].name, 'tar nome longo: ' + (te[0] && te[0].name));
console.log(`PASS ${pass} FAIL ${fail}`);
process.exit(fail ? 1 : 0);
