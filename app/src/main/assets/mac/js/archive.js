/* ==========================================================================
   Mamute — archive.js
   Compactadores de verdade, em JavaScript puro (sem rede, sem bibliotecas):
     • ZIP  — ler, extrair e criar (método "stored"; lê "deflate" com inflate próprio)
     • TAR  — ler, extrair e criar (ustar, com prefixo, GNU longname e pax path)
     • GZIP — descompactar e compactar (blocos armazenados, CRC32 conferido)
     • TAR.GZ / TGZ — GZIP + TAR
   7z, RAR, BZIP2 e XZ são reconhecidos pela assinatura, mas não são extraídos.
   ========================================================================== */
const MamuteArchive = (() => {
  const TE = new TextEncoder();
  const TD = new TextDecoder('utf-8');

  /* ------------------------------------------------------------ CRC32 */
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* ------------------------------------------------------------ inflate (RFC 1951) */
  function inflateRaw(src) {
    let pos = 0, bitbuf = 0, bitcnt = 0;
    function bits(n) {
      while (bitcnt < n) {
        if (pos >= src.length) throw new Error('dados compactados incompletos');
        bitbuf |= src[pos++] << bitcnt;
        bitcnt += 8;
      }
      const v = bitbuf & ((1 << n) - 1);
      bitbuf >>>= n;
      bitcnt -= n;
      return v;
    }
    function build(lengths) {
      let maxBits = 0;
      for (let i = 0; i < lengths.length; i++) if (lengths[i] > maxBits) maxBits = lengths[i];
      if (!maxBits) throw new Error('tabela Huffman vazia');
      const blCount = new Array(maxBits + 1).fill(0);
      for (let i = 0; i < lengths.length; i++) if (lengths[i]) blCount[lengths[i]]++;
      const nextCode = new Array(maxBits + 1).fill(0);
      let code = 0;
      for (let b = 1; b <= maxBits; b++) { code = (code + blCount[b - 1]) << 1; nextCode[b] = code; }
      const map = new Map();
      for (let i = 0; i < lengths.length; i++) {
        const l = lengths[i];
        if (!l) continue;
        map.set(l + ':' + nextCode[l]++, i);
      }
      return { map, maxBits };
    }
    function decode(tbl) {
      let code = 0;
      for (let len = 1; len <= tbl.maxBits; len++) {
        code = (code << 1) | bits(1);
        const sym = tbl.map.get(len + ':' + code);
        if (sym !== undefined) return sym;
      }
      throw new Error('código Huffman inválido');
    }
    const LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
    const LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    const DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];

    let out = new Uint8Array(Math.max(4096, Math.min(src.length * 4, 1 << 20)));
    let outLen = 0;
    function ensure(extra) {
      if (outLen + extra <= out.length) return;
      let cap = out.length;
      while (cap < outLen + extra) cap *= 2;
      const nb = new Uint8Array(cap);
      nb.set(out.subarray(0, outLen));
      out = nb;
    }

    let fixedLit = null, fixedDist = null;
    let last = 0;
    while (!last) {
      last = bits(1);
      const type = bits(2);
      if (type === 0) {
        bitbuf = 0; bitcnt = 0; // alinha no próximo byte
        if (pos + 4 > src.length) throw new Error('bloco armazenado incompleto');
        const len = src[pos] | (src[pos + 1] << 8);
        const nlen = src[pos + 2] | (src[pos + 3] << 8);
        pos += 4;
        if ((len ^ 0xFFFF) !== nlen) throw new Error('bloco armazenado inválido');
        if (pos + len > src.length) throw new Error('bloco armazenado incompleto');
        ensure(len);
        out.set(src.subarray(pos, pos + len), outLen);
        outLen += len; pos += len;
      } else if (type === 1 || type === 2) {
        let lit, dist;
        if (type === 1) {
          if (!fixedLit) {
            const ll = new Array(288);
            for (let i = 0; i < 144; i++) ll[i] = 8;
            for (let i = 144; i < 256; i++) ll[i] = 9;
            for (let i = 256; i < 280; i++) ll[i] = 7;
            for (let i = 280; i < 288; i++) ll[i] = 8;
            fixedLit = build(ll);
            fixedDist = build(new Array(32).fill(5));
          }
          lit = fixedLit; dist = fixedDist;
        } else {
          const hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
          const order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
          const cl = new Array(19).fill(0);
          for (let i = 0; i < hclen; i++) cl[order[i]] = bits(3);
          const clTbl = build(cl);
          const lens = [];
          const total = hlit + hdist;
          while (lens.length < total) {
            const sym = decode(clTbl);
            if (sym < 16) lens.push(sym);
            else if (sym === 16) {
              if (!lens.length) throw new Error('código inválido');
              const prev = lens[lens.length - 1], r = bits(2) + 3;
              for (let i = 0; i < r; i++) lens.push(prev);
            } else if (sym === 17) { const r = bits(3) + 3; for (let i = 0; i < r; i++) lens.push(0); }
            else { const r = bits(7) + 11; for (let i = 0; i < r; i++) lens.push(0); }
          }
          lit = build(lens.slice(0, hlit));
          dist = build(lens.slice(hlit, total));
        }
        for (;;) {
          const sym = decode(lit);
          if (sym < 256) { ensure(1); out[outLen++] = sym; continue; }
          if (sym === 256) break;
          const li = sym - 257;
          if (li >= LBASE.length) throw new Error('comprimento inválido');
          const len = LBASE[li] + bits(LEXT[li]);
          const ds = decode(dist);
          if (ds >= DBASE.length) throw new Error('distância inválida');
          const d = DBASE[ds] + bits(DEXT[ds]);
          const start = outLen - d;
          if (start < 0) throw new Error('distância inválida');
          ensure(len);
          for (let i = 0; i < len; i++) out[outLen + i] = out[start + i];
          outLen += len;
        }
      } else {
        throw new Error('tipo de bloco inválido');
      }
    }
    return out.slice(0, outLen);
  }

  /* ------------------------------------------------------------ GZIP */
  function gunzip(u8) {
    if (u8.length < 18 || u8[0] !== 0x1F || u8[1] !== 0x8B) throw new Error('não é um arquivo GZIP');
    if (u8[2] !== 8) throw new Error('método de compressão GZIP não suportado');
    const flg = u8[3];
    let p = 10;
    if (flg & 4) { const xlen = u8[p] | (u8[p + 1] << 8); p += 2 + xlen; }
    let name = '';
    if (flg & 8) { let s = p; while (p < u8.length && u8[p] !== 0) p++; name = TD.decode(u8.subarray(s, p)); p++; }
    if (flg & 16) { while (p < u8.length && u8[p] !== 0) p++; p++; }
    if (flg & 2) p += 2;
    const data = inflateRaw(u8.subarray(p));
    const tail = u8.subarray(u8.length - 8);
    const expCrc = (tail[0] | (tail[1] << 8) | (tail[2] << 16) | (tail[3] << 24)) >>> 0;
    const expSize = (tail[4] | (tail[5] << 8) | (tail[6] << 16) | (tail[7] << 24)) >>> 0;
    if (crc32(data) !== expCrc) throw new Error('CRC do GZIP não confere');
    if ((data.length >>> 0) !== expSize) throw new Error('tamanho do GZIP não confere');
    return { data, name };
  }

  /** Compacta em GZIP usando blocos DEFLATE armazenados (válido em qualquer leitor). */
  function gzip(u8, name) {
    const nm = TE.encode((name || 'arquivo') + '\0');
    const parts = [];
    parts.push(new Uint8Array([0x1F, 0x8B, 8, 0x08, 0, 0, 0, 0, 0, 3]), nm);
    if (!u8.length) parts.push(new Uint8Array([1, 0, 0, 0xFF, 0xFF]));
    for (let i = 0; i < u8.length; i += 65535) {
      const end = Math.min(u8.length, i + 65535);
      const len = end - i;
      const h = new Uint8Array(5);
      h[0] = (end >= u8.length) ? 1 : 0;
      h[1] = len & 0xFF; h[2] = (len >>> 8) & 0xFF;
      h[3] = (~len) & 0xFF; h[4] = ((~len) >>> 8) & 0xFF;
      parts.push(h, u8.subarray(i, end));
    }
    const crc = crc32(u8), isz = u8.length >>> 0;
    parts.push(new Uint8Array([crc & 255, (crc >>> 8) & 255, (crc >>> 16) & 255, (crc >>> 24) & 255, isz & 255, (isz >>> 8) & 255, (isz >>> 16) & 255, (isz >>> 24) & 255]));
    return concat(parts);
  }

  function concat(parts) {
    let n = 0;
    parts.forEach((p) => { n += p.length; });
    const out = new Uint8Array(n);
    let o = 0;
    parts.forEach((p) => { out.set(p, o); o += p.length; });
    return out;
  }

  /* ------------------------------------------------------------ ZIP */
  function dosTime(d) {
    d = d || new Date();
    const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((d.getSeconds() / 2) & 31);
    const date = (((Math.max(1980, d.getFullYear()) - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
    return { time, date };
  }
  function fromDos(time, date) {
    try {
      return new Date(1980 + ((date >> 9) & 127), ((date >> 5) & 15) - 1, date & 31, (time >> 11) & 31, (time >> 5) & 63, (time & 31) * 2).getTime();
    } catch (e) { return Date.now(); }
  }
  function u16(v) { return [v & 255, (v >>> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function rd16(u8, p) { return u8[p] | (u8[p + 1] << 8); }
  function rd32(u8, p) { return (u8[p] | (u8[p + 1] << 8) | (u8[p + 2] << 16) | (u8[p + 3] << 24)) >>> 0; }

  function isZip(u8) {
    return u8.length >= 22 && u8[0] === 0x50 && u8[1] === 0x4B && (u8[2] === 3 || u8[2] === 5 || u8[2] === 7);
  }

  function unzip(u8) {
    if (!isZip(u8)) throw new Error('não é um arquivo ZIP');
    let eocd = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 5 && u8[i + 3] === 6) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ZIP sem diretório central (zip64 ou arquivo cortado)');
    const count = rd16(u8, eocd + 10);
    const cdSize = rd32(u8, eocd + 12);
    const cdOff = rd32(u8, eocd + 16);
    if (cdOff === 0xFFFFFFFF || cdSize === 0xFFFFFFFF || count === 0xFFFF) throw new Error('ZIP64 não suportado');
    if (cdOff + cdSize > u8.length) throw new Error('ZIP corrompido');
    const entries = [];
    let p = cdOff;
    for (let n = 0; n < count; n++) {
      if (rd32(u8, p) !== 0x02014B50) throw new Error('entrada central inválida no ZIP');
      const flags = rd16(u8, p + 8);
      const method = rd16(u8, p + 10);
      const time = rd16(u8, p + 12), date = rd16(u8, p + 14);
      const crc = rd32(u8, p + 16);
      const csize = rd32(u8, p + 20);
      const usize = rd32(u8, p + 24);
      const nameLen = rd16(u8, p + 28), extraLen = rd16(u8, p + 30), comLen = rd16(u8, p + 32);
      const extAttr = rd32(u8, p + 38);
      const localOff = rd32(u8, p + 42);
      const name = TD.decode(u8.subarray(p + 46, p + 46 + nameLen));
      p += 46 + nameLen + extraLen + comLen;
      if (csize === 0xFFFFFFFF || usize === 0xFFFFFFFF || localOff === 0xFFFFFFFF) throw new Error('ZIP64 não suportado');
      entries.push({ name, dir: name.endsWith('/'), method, crc, csize, usize, mtime: fromDos(time, date), extAttr, localOff, flags });
    }
    return entries;
  }

  function unzipEntry(u8, e) {
    if (e.dir) return new Uint8Array(0);
    const p = e.localOff;
    if (rd32(u8, p) !== 0x04034B50) throw new Error('cabeçalho local inválido: ' + e.name);
    const nameLen = rd16(u8, p + 26), extraLen = rd16(u8, p + 28);
    const start = p + 30 + nameLen + extraLen;
    if (start + e.csize > u8.length) throw new Error('dados incompletos: ' + e.name);
    const raw = u8.subarray(start, start + e.csize);
    let data;
    if (e.method === 0) data = raw.slice();
    else if (e.method === 8) data = inflateRaw(raw);
    else throw new Error('método de compressão não suportado (' + e.method + '): ' + e.name);
    if (e.crc && crc32(data) !== e.crc) throw new Error('CRC não confere: ' + e.name);
    return data;
  }

  /** Cria um ZIP (método armazenado, sem perdas) a partir de [{name, bytes, dir, mtime}]. */
  function zip(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    files.forEach((f) => {
      const nameBytes = TE.encode(f.name);
      const data = f.dir ? new Uint8Array(0) : (f.bytes || new Uint8Array(0));
      const crc = f.dir ? 0 : crc32(data);
      const { time, date } = dosTime(f.mtime ? new Date(f.mtime) : new Date());
      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034B50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // nomes em UTF-8
      lv.setUint16(8, 0, true);
      lv.setUint16(10, time, true); lv.setUint16(12, date, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true); lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      parts.push(local, data);
      const cen = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014B50, true);
      cv.setUint16(4, 0x031E, true); // criado em Unix
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, time, true); cv.setUint16(14, date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(38, f.dir ? 0x41ED0010 : 0x81A40000, true);
      cv.setUint32(42, offset, true);
      cen.set(nameBytes, 46);
      central.push(cen);
      offset += local.length + data.length;
    });
    const cd = concat(central);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054B50, true);
    ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cd.length, true); ev.setUint32(16, offset, true);
    return concat(parts.concat([cd, eocd]));
  }

  /* ------------------------------------------------------------ TAR */
  function cstr(u8, start, len) {
    let end = start;
    while (end < start + len && u8[end] !== 0) end++;
    return TD.decode(u8.subarray(start, end));
  }
  function octal(u8, start, len) {
    if (u8[start] & 0x80) { // base-256 (arquivos grandes)
      let v = 0;
      for (let i = start + 1; i < start + len; i++) v = v * 256 + u8[i];
      return v;
    }
    const s = cstr(u8, start, len).trim();
    return s ? parseInt(s, 8) || 0 : 0;
  }
  function isTar(u8) {
    if (u8.length < 512) return false;
    return cstr(u8, 257, 6).startsWith('ustar') || (cstr(u8, 0, 100).length > 0 && /^[0-7 ]+$/.test(cstr(u8, 100, 8).trim() || ' ') && /^[0-7 ]+$/.test(cstr(u8, 108, 8).trim() || ' '));
  }
  function untar(u8) {
    if (u8.length < 512) throw new Error('TAR vazio ou inválido');
    const entries = [];
    let p = 0, longName = null, paxPath = null;
    while (p + 512 <= u8.length) {
      const hdr = u8.subarray(p, p + 512);
      if (hdr.every((b) => b === 0)) break;
      let name = cstr(hdr, 0, 100);
      const prefix = cstr(hdr, 345, 155);
      if (prefix) name = prefix + '/' + name;
      const size = octal(hdr, 124, 12);
      const mtime = octal(hdr, 136, 12) * 1000;
      const type = String.fromCharCode(hdr[156] || 48);
      const dataStart = p + 512;
      const dataEnd = dataStart + size;
      if (dataEnd > u8.length) throw new Error('TAR truncado');
      p = dataStart + Math.ceil(size / 512) * 512;
      if (type === 'L') { longName = cstr(u8, dataStart, size); continue; }
      if (type === 'x' || type === 'g') {
        const txt = TD.decode(u8.subarray(dataStart, dataEnd));
        const m = /(?:^|\n)\d+ path=([^\n]+)\n/.exec(txt);
        if (m) paxPath = m[1];
        continue;
      }
      if (paxPath) { name = paxPath; paxPath = null; }
      if (longName) { name = longName; longName = null; }
      if (type === '0' || type === '\0' || type === '7') entries.push({ name, dir: name.endsWith('/'), size, usize: size, mtime, type: 'file', data: u8.subarray(dataStart, dataEnd) });
      else if (type === '5') entries.push({ name: name.replace(/\/?$/, '/'), dir: true, size: 0, usize: 0, mtime, type: 'dir', data: new Uint8Array(0) });
      else if (type === '2') entries.push({ name, dir: false, size: 0, usize: 0, mtime, type: 'symlink', data: new Uint8Array(0), link: cstr(u8, 157, 100) });
      else if (type === '1') entries.push({ name, dir: false, size: 0, usize: 0, mtime, type: 'hardlink', data: new Uint8Array(0), link: cstr(hdr, 157, 100) });
    }
    return entries;
  }

  function tarHeader(name, size, mtime, type, mode) {
    const hdr = new Uint8Array(512);
    const enc = TE.encode(name);
    let base = name, prefix = '';
    if (enc.length > 100) {
      const cut = name.lastIndexOf('/', Math.min(name.length - 1, 155));
      if (cut > 0) { prefix = name.slice(0, cut); base = name.slice(cut + 1); }
    }
    hdr.set(TE.encode(base).subarray(0, 100), 0);
    const put = (s, off, len) => { const b = TE.encode(s); hdr.set(b.subarray(0, len - 1), off); };
    put(mode || (type === '5' ? '0000755' : '0000644'), 100, 8);
    put('0000000', 108, 8);
    put('0000000', 116, 8);
    put(size.toString(8).padStart(11, '0'), 124, 12);
    put(Math.floor((mtime || Date.now()) / 1000).toString(8).padStart(11, '0'), 136, 12);
    hdr[156] = type.charCodeAt(0);
    put('ustar', 257, 6);
    put('00', 263, 2);
    if (prefix) put(prefix, 345, 155);
    for (let i = 148; i < 156; i++) hdr[i] = 32;
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += hdr[i];
    put(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
    return hdr;
  }

  /** Cria um TAR (ustar) a partir de [{name, bytes, dir, mtime}]. */
  function tar(files) {
    const parts = [];
    files.forEach((f) => {
      const data = f.dir ? new Uint8Array(0) : (f.bytes || new Uint8Array(0));
      const name = f.dir ? f.name.replace(/\/?$/, '/') : f.name;
      parts.push(tarHeader(name, data.length, f.mtime, f.dir ? '5' : '0'));
      if (!f.dir && data.length) {
        parts.push(data);
        const pad = (512 - (data.length % 512)) % 512;
        if (pad) parts.push(new Uint8Array(pad));
      }
    });
    parts.push(new Uint8Array(1024));
    return concat(parts);
  }

  /* ------------------------------------------------------------ detecção */
  function detect(u8) {
    if (!u8 || !u8.length) return null;
    if (isZip(u8)) return 'zip';
    if (u8.length >= 2 && u8[0] === 0x1F && u8[1] === 0x8B) return 'gzip';
    if (u8.length >= 6 && u8[0] === 0x37 && u8[1] === 0x7A && u8[2] === 0xBC && u8[3] === 0xAF && u8[4] === 0x27 && u8[5] === 0x1C) return '7z';
    if (u8.length >= 7 && u8[0] === 0x52 && u8[1] === 0x61 && u8[2] === 0x72 && u8[3] === 0x21 && u8[4] === 0x1A && u8[5] === 0x07) return 'rar';
    if (u8.length >= 3 && u8[0] === 0x42 && u8[1] === 0x5A && u8[2] === 0x68) return 'bzip2';
    if (u8.length >= 6 && u8[0] === 0xFD && u8[1] === 0x37 && u8[2] === 0x7A && u8[3] === 0x58 && u8[4] === 0x5A && u8[5] === 0x00) return 'xz';
    if (u8.length >= 4 && u8[0] === 0x28 && u8[1] === 0xB5 && u8[2] === 0x2F && u8[3] === 0xFD) return 'zstd';
    if (isTar(u8)) return 'tar';
    return null;
  }

  /** Lista o conteúdo sem extrair tudo (ZIP/TAR/GZIP). */
  function list(bytes, fileName) {
    const fmt = detect(bytes);
    const n = String(fileName || '').toLowerCase();
    if (fmt === 'zip') {
      const es = unzip(bytes).map((e) => ({ name: e.name, dir: e.dir, size: e.usize, csize: e.csize, mtime: e.mtime, method: e.method === 0 ? 'armazenado' : e.method === 8 ? 'deflate' : 'método ' + e.method }));
      return { format: 'ZIP', entries: es };
    }
    if (fmt === 'gzip') {
      const g = gunzip(bytes);
      if (detect(g.data) === 'tar' || n.endsWith('.tar.gz') || n.endsWith('.tgz')) {
        const es = untar(g.data).map((e) => ({ name: e.name, dir: e.dir, size: e.size, csize: 0, mtime: e.mtime, method: 'gzip + tar' }));
        return { format: 'TAR.GZ', entries: es, inner: 'tar' };
      }
      return { format: 'GZIP', entries: [{ name: g.name || (String(fileName || 'arquivo').replace(/\.gz$/i, '') || 'conteúdo'), dir: false, size: g.data.length, csize: bytes.length, mtime: Date.now(), method: 'gzip' }], single: g.data, inner: 'single' };
    }
    if (fmt === 'tar') {
      return { format: 'TAR', entries: untar(bytes).map((e) => ({ name: e.name, dir: e.dir, size: e.size, csize: 0, mtime: e.mtime, method: 'tar' })) };
    }
    if (fmt) return { format: fmt.toUpperCase(), entries: [], unsupported: true };
    return { format: 'desconhecido', entries: [], unsupported: true };
  }

  /** Extrai tudo em memória: [{name, dir, data, size}] */
  function extract(bytes, fileName) {
    const fmt = detect(bytes);
    const n = String(fileName || '').toLowerCase();
    if (fmt === 'zip') {
      return unzip(bytes).map((e) => ({ name: e.name, dir: e.dir, size: e.dir ? 0 : e.usize, mtime: e.mtime, data: e.dir ? new Uint8Array(0) : unzipEntry(bytes, e) }));
    }
    if (fmt === 'gzip') {
      const g = gunzip(bytes);
      if (detect(g.data) === 'tar' || n.endsWith('.tar.gz') || n.endsWith('.tgz')) {
        return untar(g.data).map((e) => ({ name: e.name, dir: e.dir, size: e.size, mtime: e.mtime, data: e.data }));
      }
      const base = String(fileName || 'arquivo').replace(/\.(gz|gzip)$/i, '');
      return [{ name: g.name || base || 'conteudo', dir: false, size: g.data.length, mtime: Date.now(), data: g.data }];
    }
    if (fmt === 'tar') {
      return untar(bytes).map((e) => ({ name: e.name, dir: e.dir, size: e.size, mtime: e.mtime, data: e.data }));
    }
    throw new Error(fmt ? ('formato ' + fmt.toUpperCase() + ' reconhecido, mas a extração não é suportada') : 'formato de compactação não reconhecido');
  }

  /* ------------------------------------------------------------ nomes seguros */
  function safeParts(name) {
    const out = [];
    String(name || '').replace(/\\/g, '/').split('/').forEach((seg) => {
      if (!seg || seg === '.') return;
      if (seg === '..') { out.pop(); return; }
      out.push(seg.replace(/[\0]/g, ''));
    });
    return out;
  }
  function safeName(name) { return safeParts(name).join('/'); }

  /* ------------------------------------------------------------ extrair para o disco */
  function extractTo(bytes, fileName, destDir) {
    const fmt = detect(bytes);
    const entries = extract(bytes, fileName);
    if (fmt === 'gzip' && entries.length === 1 && entries[0].name === String(fileName || '').replace(/\.(gz|gzip)$/i, '')) {
      // .gz de um arquivo só: grava o conteúdo ao lado, com o nome sem .gz
      const target = FS.uniquePath(destDir, safeName(entries[0].name) || 'arquivo');
      const w = FS.writeBytes(target, entries[0].data);
      if (!w.ok) throw new Error(w.error || 'falha ao gravar');
      return { ok: true, format: fmt, files: 1, dirs: 0, bytes: entries[0].data.length, target };
    }
    const rootName = String(fileName || 'extraido').replace(/\.(zip|tar|tar\.gz|tgz|gz|gzip)$/i, '') || 'extraido';
    const dest = FS.uniquePath(destDir, rootName);
    if (!FS.mkdir(dest).ok) throw new Error('não foi possível criar a pasta de destino');
    let files = 0, dirs = 0, total = 0;
    entries.forEach((e) => {
      const rel = safeName(e.name);
      if (!rel) return;
      const full = FS.join(dest, rel);
      if (e.dir) { FS.mkdir(full); dirs++; return; }
      const parent = FS.dirname(full);
      if (!FS.exists(parent)) FS.mkdir(parent);
      const w = FS.writeBytes(full, e.data || new Uint8Array(0));
      if (!w.ok) throw new Error(w.error || 'falha ao gravar ' + rel);
      files++; total += (e.data ? e.data.length : 0);
    });
    return { ok: true, format: fmt, files, dirs, bytes: total, target: dest };
  }

  /* ------------------------------------------------------------ compactar do disco */
  function collect(paths) {
    const out = [];
    const baseOf = (p) => FS.basename(p);
    function add(p, rel) {
      const st = FS.stat(p);
      if (!st.exists) throw new Error('não existe: ' + rel);
      if (st.dir) {
        out.push({ name: rel.replace(/\/?$/, '/'), dir: true, mtime: st.mtime });
        const r = FS.list(p);
        if (r.ok) r.entries.forEach((e) => { if (!e.hidden) add(FS.join(p, e.name), rel + '/' + e.name); });
      } else {
        const r = FS.readBytes(p);
        if (!r.ok) throw new Error(r.error || ('não foi possível ler ' + rel));
        out.push({ name: rel, dir: false, bytes: r.bytes, mtime: st.mtime });
      }
    }
    paths.forEach((p) => add(p, baseOf(p)));
    return out;
  }

  function compress(paths, outPath, format) {
    const files = collect(paths);
    let bytes;
    if (format === 'tar.gz') bytes = gzip(tar(files), FS.basename(outPath).replace(/\.tar\.gz$|\.tgz$/i, '.tar'));
    else if (format === 'tar') bytes = tar(files);
    else bytes = zip(files);
    const w = FS.writeBytes(outPath, bytes);
    if (!w.ok) throw new Error(w.error || 'falha ao gravar o arquivo');
    return { ok: true, files: files.filter((f) => !f.dir).length, dirs: files.filter((f) => f.dir).length, size: bytes.length, target: outPath, format: format || 'zip' };
  }

  /* ------------------------------------------------------------ utilidades */
  function isTextLike(u8) {
    if (!u8 || !u8.length) return true;
    const n = Math.min(u8.length, 8000);
    let bad = 0;
    for (let i = 0; i < n; i++) {
      const b = u8[i];
      if (b === 0) return false;
      if (b < 7 || (b > 13 && b < 32 && b !== 27)) bad++;
    }
    return bad / n < 0.02;
  }
  function decodeText(u8) { return TD.decode(u8); }

  return { crc32, inflateRaw, gunzip, gzip, unzip, unzipEntry, zip, untar, tar, detect, list, extract, extractTo, compress, safeName, isTextLike, decodeText, concat, TE, TD };
})();

window.MamuteArchive = MamuteArchive;
