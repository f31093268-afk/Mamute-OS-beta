/* ==========================================================================
   Mamute — fileinfo.js
   Reconhece e inspeciona arquivos de Windows, macOS, Linux, Android e da web.
   Lê a assinatura (magic bytes) e os cabeçalhos para dizer o que o arquivo é,
   de qual sistema veio e o que dá para fazer com ele no Mamute.
   Nada aqui executa programas: é visualização e inspeção.
   ========================================================================== */
const MamuteFiles = (() => {
  const TD = new TextDecoder('utf-8');
  const TE = new TextEncoder();

  const EXT = {
    // Compactados
    zip: ['Arquivo ZIP', 'archive', 'Todos'], jar: ['Pacote Java (JAR)', 'archive', 'Todos'], apk: ['Aplicativo Android (APK)', 'archive', 'Android'],
    ipa: ['Aplicativo do iPhone (IPA)', 'archive', 'macOS'], docx: ['Documento do Word (DOCX)', 'archive', 'Todos'], xlsx: ['Planilha do Excel (XLSX)', 'archive', 'Todos'],
    pptx: ['Apresentação do PowerPoint (PPTX)', 'archive', 'Todos'], odt: ['Documento do LibreOffice (ODT)', 'archive', 'Linux'], ods: ['Planilha do LibreOffice (ODS)', 'archive', 'Linux'],
    epub: ['Livro digital (EPUB)', 'archive', 'Todos'], war: ['Aplicativo web Java (WAR)', 'archive', 'Todos'], xpi: ['Extensão (XPI)', 'archive', 'Todos'],
    tar: ['Arquivo TAR', 'archive', 'Linux'], tgz: ['Arquivo TAR.GZ', 'archive', 'Linux'], gz: ['Arquivo GZIP', 'archive', 'Linux'], gzip: ['Arquivo GZIP', 'archive', 'Linux'],
    bz2: ['Arquivo BZIP2', 'archive', 'Linux'], xz: ['Arquivo XZ', 'archive', 'Linux'], '7z': ['Arquivo 7-Zip', 'archive', 'Windows'], rar: ['Arquivo RAR', 'archive', 'Windows'],
    cab: ['Pacote CAB do Windows', 'archive', 'Windows'], zst: ['Arquivo Zstandard', 'archive', 'Linux'], lz4: ['Arquivo LZ4', 'archive', 'Linux'],
    // PDF e documentos
    pdf: ['Documento PDF', 'pdf', 'Todos'], rtf: ['Documento RTF', 'text', 'Todos'], doc: ['Documento do Word 97-2003', 'exe', 'Windows'], xls: ['Planilha do Excel 97-2003', 'exe', 'Windows'],
    ppt: ['Apresentação do PowerPoint 97-2003', 'exe', 'Windows'], pages: ['Documento do Pages', 'archive', 'macOS'], numbers: ['Planilha do Numbers', 'archive', 'macOS'], key: ['Apresentação do Keynote', 'archive', 'macOS'],
    // Windows
    exe: ['Executável do Windows', 'exe', 'Windows'], dll: ['Biblioteca do Windows (DLL)', 'exe', 'Windows'], msi: ['Instalador do Windows (MSI)', 'exe', 'Windows'],
    lnk: ['Atalho do Windows (LNK)', 'exe', 'Windows'], bat: ['Script em lote do Windows (BAT)', 'code', 'Windows'], cmd: ['Script de comandos do Windows (CMD)', 'code', 'Windows'],
    ps1: ['Script do PowerShell', 'code', 'Windows'], vbs: ['Script VBScript', 'code', 'Windows'], reg: ['Registro do Windows (REG)', 'code', 'Windows'], inf: ['Arquivo de instalação (INF)', 'text', 'Windows'],
    com: ['Programa COM do Windows', 'exe', 'Windows'], scr: ['Protetor de tela do Windows', 'exe', 'Windows'], sys: ['Driver do Windows (SYS)', 'exe', 'Windows'], wim: ['Imagem de instalação do Windows (WIM)', 'archive', 'Windows'],
    // macOS
    dmg: ['Imagem de disco do macOS (DMG)', 'diskimage', 'macOS'], pkg: ['Instalador do macOS (PKG)', 'exe', 'macOS'], app: ['Aplicativo do macOS (APP)', 'app', 'macOS'],
    dylib: ['Biblioteca dinâmica do macOS (DYLIB)', 'exe', 'macOS'], bundle: ['Pacote de extensão do macOS (BUNDLE)', 'app', 'macOS'], kext: ['Extensão de kernel do macOS (KEXT)', 'app', 'macOS'],
    mpkg: ['Instalador do macOS (MPKG)', 'exe', 'macOS'], xip: ['Arquivo assinado do macOS (XIP)', 'archive', 'macOS'], mobileconfig: ['Perfil de configuração da Apple', 'text', 'macOS'],
    // Linux
    deb: ['Pacote Debian/Ubuntu (DEB)', 'exe', 'Linux'], rpm: ['Pacote Red Hat/Fedora (RPM)', 'exe', 'Linux'], appimage: ['Aplicativo portátil do Linux (AppImage)', 'exe', 'Linux'],
    sh: ['Script de shell (SH)', 'code', 'Linux'], bash: ['Script de shell (BASH)', 'code', 'Linux'], zsh: ['Script de shell (ZSH)', 'code', 'Linux'], fish: ['Script de shell (FISH)', 'code', 'Linux'],
    so: ['Biblioteca compartilhada do Linux (SO)', 'exe', 'Linux'], run: ['Instalador do Linux (RUN)', 'exe', 'Linux'], snap: ['Pacote Snap', 'archive', 'Linux'], flatpak: ['Pacote Flatpak', 'archive', 'Linux'],
    desktop: ['Atalho de aplicativo do Linux', 'text', 'Linux'], service: ['Serviço do systemd', 'text', 'Linux'],
    // Imagens
    png: ['Imagem PNG', 'image', 'Todos'], jpg: ['Imagem JPEG', 'image', 'Todos'], jpeg: ['Imagem JPEG', 'image', 'Todos'], jfif: ['Imagem JPEG', 'image', 'Todos'],
    gif: ['Imagem GIF', 'image', 'Todos'], webp: ['Imagem WebP', 'image', 'Todos'], bmp: ['Imagem BMP', 'image', 'Windows'], svg: ['Imagem vetorial SVG', 'image', 'Todos'],
    ico: ['Ícone do Windows (ICO)', 'image', 'Windows'], icns: ['Ícone do macOS (ICNS)', 'image', 'macOS'], heic: ['Foto HEIC', 'image', 'macOS'], heif: ['Foto HEIF', 'image', 'Todos'],
    avif: ['Imagem AVIF', 'image', 'Todos'], tif: ['Imagem TIFF', 'image', 'Todos'], tiff: ['Imagem TIFF', 'image', 'Todos'], psd: ['Imagem do Photoshop (PSD)', 'image', 'Todos'], xcf: ['Imagem do GIMP (XCF)', 'image', 'Linux'],
    // Áudio
    mp3: ['Áudio MP3', 'audio', 'Todos'], m4a: ['Áudio AAC/M4A', 'audio', 'Todos'], wav: ['Áudio WAV', 'audio', 'Todos'], aac: ['Áudio AAC', 'audio', 'Todos'], flac: ['Áudio FLAC', 'audio', 'Todos'],
    ogg: ['Áudio Ogg', 'audio', 'Todos'], oga: ['Áudio Ogg', 'audio', 'Todos'], opus: ['Áudio Opus', 'audio', 'Todos'], wma: ['Áudio WMA', 'audio', 'Windows'], amr: ['Áudio AMR', 'audio', 'Todos'], mid: ['Música MIDI', 'audio', 'Todos'], midi: ['Música MIDI', 'audio', 'Todos'],
    // Vídeo
    mp4: ['Vídeo MP4', 'video', 'Todos'], m4v: ['Vídeo M4V', 'video', 'Todos'], mkv: ['Vídeo MKV', 'video', 'Todos'], mov: ['Vídeo MOV', 'video', 'macOS'], webm: ['Vídeo WebM', 'video', 'Todos'],
    ogv: ['Vídeo Ogg', 'video', 'Todos'], '3gp': ['Vídeo 3GP', 'video', 'Todos'], avi: ['Vídeo AVI', 'video', 'Windows'], wmv: ['Vídeo WMV', 'video', 'Windows'], flv: ['Vídeo FLV', 'video', 'Todos'],
    mpg: ['Vídeo MPEG', 'video', 'Todos'], mpeg: ['Vídeo MPEG', 'video', 'Todos'], ts: ['Vídeo MPEG-TS', 'video', 'Todos'],
    // Fontes e outros
    ttf: ['Fonte TrueType', 'font', 'Todos'], otf: ['Fonte OpenType', 'font', 'Todos'], woff: ['Fonte WOFF', 'font', 'Todos'], woff2: ['Fonte WOFF2', 'font', 'Todos'], eot: ['Fonte EOT', 'font', 'Windows'],
    iso: ['Imagem de disco ISO', 'diskimage', 'Todos'], img: ['Imagem de disco', 'diskimage', 'Todos'], vhd: ['Disco virtual (VHD)', 'diskimage', 'Windows'], vmdk: ['Disco virtual (VMDK)', 'diskimage', 'Todos'], vdi: ['Disco virtual (VDI)', 'diskimage', 'Linux'],
    // Texto e código
    txt: ['Documento de texto', 'text', 'Todos'], text: ['Documento de texto', 'text', 'Todos'], md: ['Texto Markdown', 'text', 'Todos'], markdown: ['Texto Markdown', 'text', 'Todos'], rst: ['Texto reStructuredText', 'text', 'Todos'],
    csv: ['Tabela CSV', 'text', 'Todos'], tsv: ['Tabela TSV', 'text', 'Todos'], log: ['Arquivo de registro (log)', 'text', 'Todos'], nfo: ['Nota de informações', 'text', 'Windows'], srt: ['Legenda SRT', 'text', 'Todos'], vtt: ['Legenda WebVTT', 'text', 'Todos'],
    js: ['Código JavaScript', 'code', 'Todos'], mjs: ['Módulo JavaScript', 'code', 'Todos'], jsx: ['Código React (JSX)', 'code', 'Todos'], ts: ['Código TypeScript', 'code', 'Todos'], tsx: ['Código React (TSX)', 'code', 'Todos'],
    py: ['Código Python', 'code', 'Todos'], pyw: ['Código Python', 'code', 'Windows'], c: ['Código C', 'code', 'Todos'], h: ['Cabeçalho C', 'code', 'Todos'], cc: ['Código C++', 'code', 'Todos'], cpp: ['Código C++', 'code', 'Todos'],
    cxx: ['Código C++', 'code', 'Todos'], hpp: ['Cabeçalho C++', 'code', 'Todos'], java: ['Código Java', 'code', 'Todos'], kt: ['Código Kotlin', 'code', 'Todos'], kts: ['Script Kotlin', 'code', 'Todos'],
    go: ['Código Go', 'code', 'Todos'], rs: ['Código Rust', 'code', 'Todos'], rb: ['Código Ruby', 'code', 'Todos'], php: ['Código PHP', 'code', 'Todos'], cs: ['Código C#', 'code', 'Windows'],
    swift: ['Código Swift', 'code', 'macOS'], m: ['Código Objective-C', 'code', 'macOS'], mm: ['Código Objective-C++', 'code', 'macOS'], dart: ['Código Dart', 'code', 'Todos'], lua: ['Código Lua', 'code', 'Todos'],
    pl: ['Código Perl', 'code', 'Linux'], r: ['Código R', 'code', 'Todos'], sql: ['Script SQL', 'code', 'Todos'], asm: ['Código Assembly', 'code', 'Todos'], s: ['Código Assembly', 'code', 'Todos'],
    html: ['Página HTML', 'code', 'Todos'], htm: ['Página HTML', 'code', 'Todos'], xhtml: ['Página XHTML', 'code', 'Todos'], css: ['Folha de estilo CSS', 'code', 'Todos'], scss: ['Folha de estilo SCSS', 'code', 'Todos'], less: ['Folha de estilo LESS', 'code', 'Todos'],
    json: ['Dados JSON', 'code', 'Todos'], jsonc: ['Dados JSON', 'code', 'Todos'], xml: ['Documento XML', 'code', 'Todos'], yml: ['Configuração YAML', 'code', 'Todos'], yaml: ['Configuração YAML', 'code', 'Todos'],
    toml: ['Configuração TOML', 'code', 'Todos'], ini: ['Configuração INI', 'code', 'Windows'], cfg: ['Configuração', 'code', 'Todos'], conf: ['Configuração', 'code', 'Linux'], properties: ['Configuração Java', 'code', 'Todos'],
    plist: ['Lista de propriedades da Apple (PLIST)', 'code', 'macOS'], gradle: ['Script Gradle', 'code', 'Todos'], groovy: ['Código Groovy', 'code', 'Todos'], vue: ['Componente Vue', 'code', 'Todos'], svelte: ['Componente Svelte', 'code', 'Todos'],
    dockerfile: ['Receita Docker (Dockerfile)', 'code', 'Linux'], env: ['Variáveis de ambiente', 'code', 'Linux'], gitignore: ['Configuração do Git', 'code', 'Todos'], editorconfig: ['Configuração do editor', 'code', 'Todos'],
    pem: ['Certificado (PEM)', 'text', 'Todos'], crt: ['Certificado digital', 'text', 'Todos'], key: ['Chave', 'text', 'Todos'], pub: ['Chave pública', 'text', 'Todos'],
    woff2: ['Fonte WOFF2', 'font', 'Todos'],
  };

  const SPECIAL = {
    makefile: ['Receita de compilação (Makefile)', 'code', 'Linux'], dockerfile: ['Receita Docker (Dockerfile)', 'code', 'Linux'], readme: ['Leitura (README)', 'text', 'Todos'],
    license: ['Licença', 'text', 'Todos'], '.gitignore': ['Configuração do Git', 'code', 'Todos'], '.env': ['Variáveis de ambiente', 'code', 'Linux'], '.bashrc': ['Configuração do shell (bash)', 'code', 'Linux'],
    '.zshrc': ['Configuração do shell (zsh)', 'code', 'macOS'], '.profile': ['Configuração do shell', 'code', 'Linux'], '.editorconfig': ['Configuração do editor', 'code', 'Todos'],
  };

  function extOf(name) {
    const n = String(name || '').toLowerCase();
    if (n.startsWith('.') && n.indexOf('.', 1) < 0) return n.slice(1);
    const i = n.lastIndexOf('.');
    return i > 0 ? n.slice(i + 1) : '';
  }
  function infoFor(name) {
    const n = String(name || '').toLowerCase();
    if (SPECIAL[n]) return { label: SPECIAL[n][0], kind: SPECIAL[n][1], platform: SPECIAL[n][2] };
    const e = extOf(n);
    if (EXT[e]) return { label: EXT[e][0], kind: EXT[e][1], platform: EXT[e][2] };
    return null;
  }
  function platformColor(p) {
    return p === 'Windows' ? 'win' : p === 'macOS' ? 'mac' : p === 'Linux' ? 'linux' : p === 'Android' ? 'android' : 'any';
  }

  /* ------------------------------------------------------------ helpers binários */
  const rd16 = (b, o, le) => le ? (b[o] | (b[o + 1] << 8)) : ((b[o] << 8) | b[o + 1]);
  const rd32 = (b, o, le) => le ? ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0) : (((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0);
  const str = (b, o, n) => { let s = ''; for (let i = 0; i < n && o + i < b.length; i++) s += String.fromCharCode(b[o + i]); return s; };
  const hex2 = (v) => v.toString(16).toUpperCase().padStart(2, '0');
  function hexSig(b, n) { n = n || 8; const out = []; for (let i = 0; i < Math.min(n, b.length); i++) out.push(hex2(b[i])); return out.join(' '); }
  function fmtBytes(n) {
    if (n == null) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0).replace('.', ',') + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1048576).toFixed(n < 10485760 ? 2 : 1).replace('.', ',') + ' MB';
    return (n / 1073741824).toFixed(2).replace('.', ',') + ' GB';
  }

  /* ------------------------------------------------------------ detecção por assinatura */
  function detect(name, bytes) {
    const b = bytes || new Uint8Array(0);
    const size = b.length;
    const ext = extOf(name);
    const base = infoFor(name) || { label: 'Arquivo', kind: 'other', platform: 'Todos' };
    const info = {
      name: String(name || ''), ext, size, sizeText: fmtBytes(size),
      label: base.label, kind: base.kind, platform: base.platform,
      signature: hexSig(b, 8), magic: '', details: [], warning: '', preview: 'none', executable: false, extractable: false, archive: false,
      color: platformColor(base.platform), note: '',
    };
    const set = (label, kind, platform) => { info.label = label; info.kind = kind; info.platform = platform; info.color = platformColor(platform); };
    const det = (k, v) => info.details.push({ k, v });
    const starts = (arr) => arr.every((v, i) => b[i] === v);
    const has = (s, off) => str(b, off || 0, s.length) === s;

    if (size === 0) { info.label = 'Arquivo vazio'; info.warning = 'Este arquivo está vazio (0 byte).'; return info; }

    /* ---------- executáveis e pacotes ---------- */
    if (starts([0x4D, 0x5A])) { // MZ / PE
      info.magic = 'MZ'; info.executable = true;
      set(ext === 'dll' ? 'Biblioteca do Windows (DLL)' : ext === 'sys' ? 'Driver do Windows (SYS)' : 'Executável do Windows (PE)', 'exe', 'Windows');
      let pe = false;
      if (size >= 64) {
        const peOff = rd32(b, 0x3C, true);
        if (peOff > 0 && peOff + 24 < size && str(b, peOff, 4) === 'PE\0\0') {
          pe = true;
          const machine = rd16(b, peOff + 4, true);
          const nsec = rd16(b, peOff + 6, true);
          const optMagic = rd16(b, peOff + 24, true);
          const machines = { 0x14C: 'Intel x86 (32 bits)', 0x8664: 'x86-64 (64 bits)', 0x1C0: 'ARM (32 bits)', 0xAA64: 'ARM64 (64 bits)', 0x200: 'Itanium' };
          const bits = optMagic === 0x20B ? 'PE32+ (64 bits)' : optMagic === 0x10B ? 'PE32 (32 bits)' : 'PE';
          info.label = (ext === 'dll' ? 'Biblioteca do Windows (DLL ' : ext === 'sys' ? 'Driver do Windows (SYS ' : 'Executável do Windows (') + bits + ')';
          info.magic = 'MZ … PE\\0\\0';
          det('Formato', bits);
          det('Arquitetura', machines[machine] || ('máquina 0x' + machine.toString(16)));
          det('Seções', String(nsec));
          if (peOff + 24 + 70 < size && optMagic !== 0x107) {
            const subsys = rd16(b, peOff + 24 + 68, true);
            const subs = { 1: 'Não exige interface gráfica', 2: 'Janela do Windows', 3: 'Console (linha de comando)', 9: 'Aplicativo da área de trabalho (UWP)', 10: 'Aplicativo da Store' };
            if (subs[subsys]) det('Tipo de programa', subs[subsys]);
          }
        }
      }
      if (!pe) { info.label = ext === 'dll' ? 'Biblioteca do Windows (DLL)' : 'Programa do Windows (MZ/DOS)'; info.magic = 'MZ'; }
      info.note = 'Programas do Windows (.exe, .dll, .msi) não rodam no Android. O Mamute mostra o tipo, a arquitetura e a assinatura — é inspeção, não execução.';
      info.warning = 'Somente inspeção: este arquivo não é executado no Mamute.';
      info.preview = 'none';
      return info;
    }
    if (starts([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1])) {
      info.magic = 'OLE2 (D0 CF 11 E0)'; info.executable = ext === 'msi';
      if (ext === 'msi') { set('Instalador do Windows (MSI)', 'exe', 'Windows'); info.warning = 'Somente inspeção: instaladores do Windows não são executados no Mamute.'; info.note = 'Pacote de instalação do Windows (formato OLE). Guarda arquivos, atalhos e instruções de instalação.'; }
      else { set(ext === 'xls' ? 'Planilha do Excel 97-2003 (XLS)' : ext === 'ppt' ? 'Apresentação do PowerPoint 97-2003 (PPT)' : 'Documento do Word 97-2003 (DOC)', 'exe', 'Windows'); info.note = 'Documento antigo do Office (formato OLE). Para ver o conteúdo, converta para DOCX/XLSX ou abra no PC.'; }
      return info;
    }
    if (starts([0x7F, 0x45, 0x4C, 0x46])) { // ELF
      info.executable = true; info.magic = 'ELF';
      const cls = b[4] === 2 ? '64 bits' : '32 bits';
      const le = b[5] === 1;
      const type = size > 18 ? rd16(b, 16, le) : 0;
      const mach = size > 19 ? rd16(b, 18, le) : 0;
      const machs = { 3: 'Intel x86', 0x3E: 'x86-64', 0x28: 'ARM', 0xB7: 'ARM64 (AArch64)', 0xF3: 'RISC-V', 0x15: 'PowerPC', 0x16: 'IBM S/390', 0x08: 'MIPS' };
      const isAppImage = ext === 'appimage' || (size > 11 && b[8] === 0x41 && b[9] === 0x49 && (b[10] === 1 || b[10] === 2));
      const isSo = ext === 'so' || type === 3;
      const isRel = type === 1;
      if (isAppImage) { set('Aplicativo portátil do Linux (AppImage)', 'exe', 'Linux'); det('Tipo AppImage', b[10] === 2 ? 'Tipo 2 (com SquashFS)' : 'Tipo 1'); }
      else if (isSo) set('Biblioteca compartilhada do Linux (.so)', 'exe', 'Linux');
      else if (isRel) set('Objeto ou módulo do Linux (ELF relocável)', 'exe', 'Linux');
      else set('Executável do Linux (ELF ' + cls + ')', 'exe', 'Linux');
      det('Classe', 'ELF ' + cls);
      det('Ordem de bytes', le ? 'little-endian' : 'big-endian');
      det('Tipo', isAppImage ? 'Executável (AppImage)' : isSo ? 'Biblioteca compartilhada' : isRel ? 'Relocável' : type === 2 ? 'Executável' : type === 4 ? 'Núcleo (core)' : 'tipo ' + type);
      det('Arquitetura', machs[mach] || ('máquina 0x' + mach.toString(16)));
      info.note = 'Programas do Linux (.so, .AppImage, ELF) não rodam no Android. O Mamute mostra o tipo, a arquitetura e a assinatura — é inspeção, não execução.';
      info.warning = 'Somente inspeção: este arquivo não é executado no Mamute.';
      return info;
    }
    if (starts([0xCF, 0xFA, 0xED, 0xFE]) || starts([0xCE, 0xFA, 0xED, 0xFE]) || starts([0xFE, 0xED, 0xFA, 0xCF]) || starts([0xFE, 0xED, 0xFA, 0xCE]) || starts([0xCA, 0xFE, 0xBA, 0xBE]) || starts([0xBE, 0xBA, 0xFE, 0xCA])) { // Mach-O
      info.executable = true; info.magic = 'Mach-O';
      const fat = starts([0xCA, 0xFE, 0xBA, 0xBE]) || starts([0xBE, 0xBA, 0xFE, 0xCA]);
      const le = starts([0xCE, 0xFA, 0xED, 0xFE]) || starts([0xCF, 0xFA, 0xED, 0xFE]);
      const is64 = starts([0xCF, 0xFA, 0xED, 0xFE]) || starts([0xFE, 0xED, 0xFA, 0xCF]);
      const cpus = { 7: 'Intel x86', 0x01000007: 'x86-64', 12: 'ARM', 0x0100000C: 'ARM64 (Apple Silicon)', 0x01000012: 'PowerPC 64' };
      let cpu = 0, ft = 0;
      if (fat) { cpu = rd32(b, 4, false); det('Formato', 'Universal (fat binary — vários processadores)'); det('Arquiteturas', String(rd32(b, 4, false)) + ' no cabeçalho'); }
      else { cpu = rd32(b, 4, le); ft = size > 15 ? rd32(b, 12, le) : 0; det('Formato', is64 ? 'Mach-O 64 bits' : 'Mach-O 32 bits'); det('Ordem de bytes', le ? 'little-endian' : 'big-endian'); }
      const isDylib = ext === 'dylib' || ft === 6;
      const isBundle = ft === 8 || ext === 'bundle' || ext === 'so';
      const kindTxt = isDylib ? 'Biblioteca dinâmica (MH_DYLIB)' : isBundle ? 'Pacote de código (MH_BUNDLE)' : ft === 2 ? 'Executável (MH_EXECUTE)' : ft === 1 ? 'Objeto (MH_OBJECT)' : ft ? 'tipo ' + ft : 'universal';
      if (fat) set('Programa universal do macOS (Mach-O)', 'exe', 'macOS');
      else if (isDylib) set('Biblioteca dinâmica do macOS (.dylib)', 'exe', 'macOS');
      else set('Executável do macOS (Mach-O' + (is64 ? ' 64 bits' : '') + ')', 'exe', 'macOS');
      det('Arquitetura', fat ? 'várias (Intel + Apple Silicon)' : (cpus[cpu] || ('cpu 0x' + cpu.toString(16))));
      det('Tipo', kindTxt);
      info.note = 'Programas do macOS (.dylib, Mach-O, .app) não rodam no Android. O Mamute mostra o tipo, a arquitetura e a assinatura — é inspeção, não execução.';
      info.warning = 'Somente inspeção: este arquivo não é executado no Mamute.';
      return info;
    }
    if (size > 8 && (str(b, 0, 4) === 'xar!' || ext === 'pkg' || ext === 'mpkg')) {
      info.magic = str(b, 0, 4);
      set('Instalador do macOS (PKG)', 'exe', 'macOS'); info.executable = true;
      if (str(b, 0, 4) === 'xar!') { det('Formato', 'Pacote XAR (instalador plano)'); const hs = rd16(b, 4, false); det('Tamanho do cabeçalho', hs + ' bytes'); }
      else det('Formato', 'Pacote de instalação do macOS');
      info.note = 'Pacotes .pkg instalam programas no macOS. Aqui o Mamute só inspeciona: tipo, tamanho e assinatura.';
      info.warning = 'Somente inspeção: instaladores do macOS não são executados no Mamute.';
      return info;
    }
    if (size > 512 && str(b, size - 512, 4) === 'koly') {
      info.magic = 'koly (UDIF)'; info.executable = false;
      set('Imagem de disco do macOS (DMG)', 'diskimage', 'macOS');
      det('Formato', 'UDIF (imagem de disco da Apple)');
      det('Versão', String(rd32(b, size - 512 + 4, false)));
      info.note = 'Arquivos .dmg são imagens de disco do macOS (usadas para instalar programas no Mac). O Mamute reconhece e inspeciona, mas não abre o disco nem executa o instalador.';
      info.warning = 'Somente inspeção: imagem de disco do macOS.';
      return info;
    }
    if (starts([0x21, 0x3C, 0x61, 0x72, 0x63, 0x68, 0x3E])) { // !<arch>
      info.magic = '!<arch>';
      if (size > 80 && str(b, 8, 14) === 'debian-binary') {
        set('Pacote Debian/Ubuntu (DEB)', 'exe', 'Linux'); info.executable = true;
        det('Formato', 'ar (Debian binary package)');
        let p = 8, n = 0; const parts = [];
        while (p + 60 <= size && n < 12) { const nm = str(b, p, 16).trim(); const sz = parseInt(str(b, p + 48, 10).trim(), 10) || 0; parts.push(nm.replace(/\/$/, '')); p += 60 + sz + (sz % 2); n++; }
        if (parts.length) det('Partes', parts.join(', '));
        info.note = 'Pacotes .deb instalam programas no Debian/Ubuntu/Linux Mint. O Mamute mostra as partes do pacote e a assinatura — não instala.';
      } else {
        set(ext === 'deb' ? 'Pacote Debian/Ubuntu (DEB)' : 'Biblioteca estática (ar)', ext === 'deb' ? 'exe' : 'archive', 'Linux');
        det('Formato', 'ar (Unix archive)');
      }
      info.warning = 'Somente inspeção: este pacote do Linux não é instalado no Mamute.';
      return info;
    }
    if (starts([0xED, 0xAB, 0xEE, 0xDB])) {
      info.magic = 'ED AB EE DB'; info.executable = true;
      set('Pacote Red Hat/Fedora (RPM)', 'exe', 'Linux');
      det('Formato', 'RPM (Red Hat Package Manager)');
      if (size > 6) det('Versão do formato', b[4] === 3 ? 'RPM v3' : 'RPM v4');
      det('Arquitetura', b[6] === 1 ? 'binário' : b[6] === 2 ? 'código-fonte' : 'tipo ' + b[6]);
      info.note = 'Pacotes .rpm instalam programas no Fedora, Red Hat, openSUSE. O Mamute reconhece e inspeciona, mas não instala.';
      info.warning = 'Somente inspeção: este pacote do Linux não é instalado no Mamute.';
      return info;
    }
    if (starts([0x4C, 0x00, 0x00, 0x00]) && ext === 'lnk') {
      info.magic = '4C 00 00 00'; set('Atalho do Windows (LNK)', 'exe', 'Windows');
      det('Formato', 'Shell Link (.lnk)');
      info.note = 'Atalhos .lnk apontam para programas e arquivos do Windows. O Mamute mostra o atalho e a assinatura, sem executar nada.';
      info.warning = 'Somente inspeção: atalho do Windows.';
      return info;
    }
    if (starts([0x4D, 0x53, 0x43, 0x46]) || (ext === 'cab' && starts([0x4D, 0x53, 0x43, 0x46]))) {
      info.magic = 'MSCF'; set('Pacote CAB do Windows', 'archive', 'Windows'); info.archive = true; info.extractable = false;
      info.note = 'Arquivos .cab guardam instaladores do Windows. O Mamute reconhece o formato; a extração de CAB não é suportada.';
      return info;
    }
    if (starts([0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66])) {
      info.magic = 'SQLite format 3';
      set('Banco de dados SQLite', 'other', 'Todos');
      det('Formato', 'SQLite 3'); if (size > 18) det('Tamanho da página', String((b[16] << 8) | b[17]) + ' bytes');
      info.note = 'Bancos SQLite guardam dados de aplicativos (inclusive de apps Android e do Windows). Aqui só dá para ver o cabeçalho e o tamanho.';
      return info;
    }

    /* ---------- compactados ---------- */
    if (starts([0x50, 0x4B, 0x03, 0x04]) || starts([0x50, 0x4B, 0x05, 0x06]) || starts([0x50, 0x4B, 0x07, 0x08])) {
      info.magic = 'PK (ZIP)'; info.archive = true; info.extractable = true;
      let label = base.kind === 'archive' && /\((ZIP|JAR|APK|IPA|DOCX|XLSX|PPTX|ODT|ODS|EPUB|WAR|XPI|Pages|Numbers|Keynote|Snap|Flatpak)\)/.test(base.label) ? base.label : 'Arquivo ZIP';
      const lower = String(name || '').toLowerCase();
      if (lower.endsWith('.docx')) label = 'Documento do Word (DOCX)'; else if (lower.endsWith('.xlsx')) label = 'Planilha do Excel (XLSX)';
      else if (lower.endsWith('.pptx')) label = 'Apresentação do PowerPoint (PPTX)'; else if (lower.endsWith('.apk')) label = 'Aplicativo Android (APK)';
      else if (lower.endsWith('.jar')) label = 'Pacote Java (JAR)'; else if (lower.endsWith('.epub')) label = 'Livro digital (EPUB)';
      else if (lower.endsWith('.pages')) label = 'Documento do Pages'; else if (lower.endsWith('.numbers')) label = 'Planilha do Numbers'; else if (lower.endsWith('.key')) label = 'Apresentação do Keynote';
      const plat = lower.endsWith('.apk') ? 'Android' : lower.endsWith('.pages') || lower.endsWith('.numbers') || lower.endsWith('.key') || lower.endsWith('.ipa') ? 'macOS' : 'Todos';
      set(label, 'archive', plat);
      try {
        const es = MamuteArchive.unzip(b);
        const files = es.filter((e) => !e.dir);
        det('Conteúdo', files.length + (files.length === 1 ? ' arquivo' : ' arquivos') + (es.length > files.length ? ' em ' + (es.length - files.length) + ' pasta(s)' : ''));
        let uncomp = 0; files.forEach((e) => { uncomp += e.usize || 0; });
        det('Tamanho descompactado', fmtBytes(uncomp));
        const methods = new Set(es.map((e) => e.method)); det('Compressão', methods.has(8) ? (methods.has(0) ? 'deflate e armazenado' : 'deflate') : 'armazenado (sem compressão)');
      } catch (e) { det('Aviso', e.message); }
      info.preview = 'archive';
      info.note = 'ZIP de verdade: o Mamute lista, pré-visualiza e extrai o conteúdo, e também cria novos ZIP.';
      return info;
    }
    if (starts([0x1F, 0x8B])) {
      info.magic = '1F 8B'; info.archive = true; info.extractable = true;
      set((ext === 'tgz' || /\.tar\.gz$/i.test(String(name || ''))) ? 'Arquivo TAR.GZ' : 'Arquivo GZIP', 'archive', 'Linux');
      det('Método', 'deflate'); det('Flags', '0x' + hex2(b[3])); if (size > 9) det('Sistema de origem', b[9] === 3 ? 'Unix/Linux' : b[9] === 0 ? 'FAT/Windows' : 'código ' + b[9]);
      info.preview = 'archive';
      info.note = 'GZIP de verdade: o Mamute descompacta (.gz e .tar.gz) e confere o CRC.';
      return info;
    }
    if (starts([0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C])) {
      info.magic = '37 7A BC AF 27 1C'; set('Arquivo 7-Zip', 'archive', 'Windows'); info.archive = true;
      det('Versão', b[6] + '.' + b[7]); det('Formato', '7z'); info.warning = '7z é reconhecido, mas a extração não é suportada.';
      info.note = 'Arquivos .7z costumam vir do Windows. O Mamute reconhece e mostra os detalhes; para extrair, use ZIP, TAR, TAR.GZ ou GZ.';
      return info;
    }
    if (size > 6 && str(b, 0, 4) === 'Rar!') {
      info.magic = 'Rar!'; set('Arquivo RAR', 'archive', 'Windows'); info.archive = true;
      det('Formato', b[4] === 0x1A && b[5] === 0x07 && b[6] === 0x00 ? 'RAR 5' : 'RAR 4'); info.warning = 'RAR é reconhecido, mas a extração não é suportada.';
      info.note = 'Arquivos .rar costumam vir do Windows. O Mamute reconhece e mostra os detalhes; para extrair, use ZIP, TAR, TAR.GZ ou GZ.';
      return info;
    }
    if (starts([0x42, 0x5A, 0x68])) { info.magic = 'BZh'; set('Arquivo BZIP2', 'archive', 'Linux'); info.archive = true; det('Formato', 'bzip2 (nível ' + (b[3] - 48) + ')'); info.warning = 'BZIP2 é reconhecido, mas a extração não é suportada.'; return info; }
    if (starts([0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00])) { info.magic = 'FD 37 7A 58 5A 00'; set('Arquivo XZ', 'archive', 'Linux'); info.archive = true; info.warning = 'XZ é reconhecido, mas a extração não é suportada.'; return info; }
    if (starts([0x28, 0xB5, 0x2F, 0xFD])) { info.magic = '28 B5 2F FD'; set('Arquivo Zstandard', 'archive', 'Linux'); info.archive = true; info.warning = 'Zstandard é reconhecido, mas a extração não é suportada.'; return info; }
    if (MamuteArchive.detect(b) === 'tar') {
      info.magic = 'ustar'; info.archive = true; info.extractable = true; set('Arquivo TAR', 'archive', 'Linux');
      try { const es = MamuteArchive.untar(b); det('Conteúdo', es.filter((e) => e.type === 'file').length + ' arquivo(s) e ' + es.filter((e) => e.type === 'dir').length + ' pasta(s)'); } catch (e) { /* ignora */ }
      info.preview = 'archive'; info.note = 'TAR de verdade: o Mamute lista, pré-visualiza e extrai, e também cria TAR e TAR.GZ.';
      return info;
    }

    /* ---------- PDF ---------- */
    if (str(b, 0, 5) === '%PDF-') {
      info.magic = '%PDF-'; set('Documento PDF', 'pdf', 'Todos');
      const head = TD.decode(b.subarray(0, Math.min(size, 4096)));
      const m = /%PDF-(\d\.\d)/.exec(head); if (m) det('Versão', m[1]);
      let txt = ''; try { txt = TD.decode(b.subarray(0, Math.min(size, 400000))); } catch (e) { txt = ''; }
      const pages = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length;
      if (pages) det('Páginas (aproximado)', String(pages));
      if (/\/Encrypt/.test(txt)) det('Proteção', 'PDF com senha ou criptografia');
      if (/\/Linearized/.test(txt)) det('Otimização', 'Linearizado (abre rápido na web)');
      info.preview = 'pdf';
      info.note = 'PDF de verdade: o Mamute abre o documento para leitura e mostra os dados do arquivo.';
      return info;
    }

    /* ---------- imagens ---------- */
    if (starts([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])) {
      info.magic = '89 50 4E 47'; set('Imagem PNG', 'image', 'Todos'); info.preview = 'image';
      if (size > 26) { det('Dimensões', rd32(b, 16, false) + ' × ' + rd32(b, 20, false) + ' px'); det('Profundidade', b[24] + ' bits'); det('Cor', b[25] === 6 ? 'RGBA' : b[25] === 2 ? 'RGB' : b[25] === 3 ? 'paleta' : b[25] === 0 ? 'cinza' : 'tipo ' + b[25]); }
      return info;
    }
    if (starts([0xFF, 0xD8, 0xFF])) {
      info.magic = 'FF D8 FF'; set('Imagem JPEG', 'image', 'Todos'); info.preview = 'image';
      let p = 2, dim = '';
      while (p + 9 < size && p < 200000) {
        if (b[p] !== 0xFF) { p++; continue; }
        const mk = b[p + 1];
        if (mk >= 0xC0 && mk <= 0xCF && mk !== 0xC4 && mk !== 0xC8 && mk !== 0xCC) { dim = rd16(b, p + 7, false) + ' × ' + rd16(b, p + 5, false) + ' px'; break; }
        if (mk === 0xD8 || mk === 0xD9 || (mk >= 0xD0 && mk <= 0xD7)) { p += 2; continue; }
        const len = rd16(b, p + 2, false); if (len < 2) break; p += 2 + len;
      }
      if (dim) det('Dimensões', dim);
      if (size > 4 && b[size - 2] === 0xFF && b[size - 1] === 0xD9) det('Integridade', 'termina corretamente (EOI)');
      return info;
    }
    if (str(b, 0, 6) === 'GIF87a' || str(b, 0, 6) === 'GIF89a') {
      info.magic = str(b, 0, 6); set('Imagem GIF', 'image', 'Todos'); info.preview = 'image';
      if (size > 10) { det('Dimensões', rd16(b, 6, true) + ' × ' + rd16(b, 8, true) + ' px'); det('Versão', str(b, 0, 6)); }
      return info;
    }
    if (str(b, 0, 4) === 'RIFF' && str(b, 8, 4) === 'WEBP') { info.magic = 'RIFF…WEBP'; set('Imagem WebP', 'image', 'Todos'); info.preview = 'image'; det('Formato', 'WebP'); return info; }
    if (str(b, 0, 4) === 'RIFF' && str(b, 8, 4) === 'WAVE') { info.magic = 'RIFF…WAVE'; set('Áudio WAV', 'audio', 'Todos'); info.preview = 'audio'; if (size > 44) { det('Canais', String(rd16(b, 22, true))); det('Taxa', rd32(b, 24, true) + ' Hz'); det('Bits', String(rd16(b, 34, true))); } return info; }
    if (str(b, 0, 4) === 'RIFF' && str(b, 8, 4) === 'AVI ') { info.magic = 'RIFF…AVI '; set('Vídeo AVI', 'video', 'Windows'); info.preview = 'video'; return info; }
    if (starts([0x42, 0x4D]) && ext === 'bmp') {
      info.magic = 'BM'; set('Imagem BMP', 'image', 'Windows'); info.preview = 'image';
      if (size > 26) det('Dimensões', Math.abs(rd32(b, 18, true)) + ' × ' + Math.abs(rd32(b, 22, true)) + ' px');
      return info;
    }
    if (starts([0x00, 0x00, 0x01, 0x00]) && (ext === 'ico' || size > 22)) { info.magic = '00 00 01 00'; set('Ícone do Windows (ICO)', 'image', 'Windows'); info.preview = 'image'; if (size > 6) det('Imagens no ícone', String(b[4])); return info; }
    if (str(b, 0, 4) === 'icns') { info.magic = 'icns'; set('Ícone do macOS (ICNS)', 'image', 'macOS'); info.preview = 'image'; return info; }
    if (starts([0xFF, 0xFB]) || starts([0xFF, 0xF3]) || starts([0xFF, 0xF2]) || str(b, 0, 3) === 'ID3') { info.magic = str(b, 0, 3) === 'ID3' ? 'ID3' : hexSig(b, 2); set('Áudio MP3', 'audio', 'Todos'); info.preview = 'audio'; return info; }
    if (str(b, 4, 4) === 'ftyp') {
      info.magic = 'ftyp (' + str(b, 8, 4) + ')';
      const brand = str(b, 8, 4);
      const isAudio = ext === 'm4a' || brand === 'M4A ' || brand === 'M4B ';
      if (isAudio) { set('Áudio AAC/M4A', 'audio', 'Todos'); info.preview = 'audio'; } else { set('Vídeo MP4', 'video', 'Todos'); info.preview = 'video'; }
      det('Marca', brand); return info;
    }
    if (str(b, 0, 4) === 'OggS') {
      info.magic = 'OggS';
      if (ext === 'ogv') { set('Vídeo Ogg', 'video', 'Todos'); info.preview = 'video'; } else { set('Áudio Ogg', 'audio', 'Todos'); info.preview = 'audio'; }
      return info;
    }
    if (str(b, 0, 4) === 'fLaC') { info.magic = 'fLaC'; set('Áudio FLAC', 'audio', 'Todos'); info.preview = 'audio'; return info; }
    if (starts([0x1A, 0x45, 0xDF, 0xA3])) { info.magic = '1A 45 DF A3'; if (ext === 'webm') set('Vídeo WebM', 'video', 'Todos'); else set('Vídeo MKV', 'video', 'Todos'); info.preview = 'video'; det('Formato', 'Matroska/WebM (EBML)'); return info; }
    if (starts([0x00, 0x00, 0x00, 0x14]) || starts([0x00, 0x00, 0x00, 0x18]) || starts([0x00, 0x00, 0x00, 0x1C])) { if (str(b, 4, 4) === 'ftypqt') { info.magic = 'ftypqt'; set('Vídeo QuickTime (MOV)', 'video', 'macOS'); info.preview = 'video'; return info; } }
    if (str(b, 0, 4) === '8BPS') { info.magic = '8BPS'; set('Imagem do Photoshop (PSD)', 'image', 'Todos'); info.warning = 'PSD é reconhecido, mas não é pré-visualizado aqui.'; return info; }
    if (str(b, 0, 9) === 'gimp xcf ') { info.magic = 'gimp xcf'; set('Imagem do GIMP (XCF)', 'image', 'Linux'); info.warning = 'XCF é reconhecido, mas não é pré-visualizado aqui.'; return info; }
    if (starts([0x77, 0x4F, 0x46, 0x46]) || starts([0x77, 0x4F, 0x46, 0x32])) { info.magic = str(b, 0, 4); set('Fonte WOFF', 'font', 'Todos'); info.warning = 'Fontes são reconhecidas, mas não instaladas aqui.'; return info; }
    if (starts([0x00, 0x01, 0x00, 0x00, 0x00]) || str(b, 0, 4) === 'OTTO' || str(b, 0, 4) === 'true') { info.magic = str(b, 0, 4) === 'OTTO' ? 'OTTO' : '00 01 00 00'; set(str(b, 0, 4) === 'OTTO' ? 'Fonte OpenType' : 'Fonte TrueType', 'font', 'Todos'); info.warning = 'Fontes são reconhecidas, mas não instaladas aqui.'; return info; }
    if (size > 0x8006 && str(b, 0x8001, 5) === 'CD001') { info.magic = 'CD001 @ 0x8001'; set('Imagem de disco ISO', 'diskimage', 'Todos'); info.warning = 'ISO é reconhecida, mas o disco não é aberto aqui.'; return info; }

    /* ---------- texto: SVG, scripts, códigos ---------- */
    const isTxt = MamuteArchive.isTextLike(b);
    if (isTxt) {
      let text = ''; try { text = TD.decode(b.subarray(0, Math.min(size, 20000))); } catch (e) { text = ''; }
      const trimmed = text.replace(/^\uFEFF/, '').trimStart();
      if (/<svg[\s>]/i.test(text.slice(0, 3000)) && (ext === 'svg' || /^\s*(<\?xml|<svg)/.test(trimmed))) { set('Imagem vetorial SVG', 'image', 'Todos'); info.preview = 'image'; info.magic = '<svg>'; return info; }
      if (trimmed.startsWith('#!')) {
        const line = trimmed.split('\n')[0].slice(0, 80);
        det('Intérprete', line);
        if (/python/i.test(line)) set('Script Python', 'code', 'Todos');
        else if (/node|deno|bun/i.test(line)) set('Script JavaScript (Node)', 'code', 'Todos');
        else if (/bash/i.test(line)) set('Script de shell (bash)', 'code', 'Linux');
        else if (/\/sh\b|dash|ksh/i.test(line)) set('Script de shell (sh)', 'code', 'Linux');
        else if (/zsh/i.test(line)) set('Script de shell (zsh)', 'code', 'macOS');
        else if (/perl/i.test(line)) set('Script Perl', 'code', 'Linux');
        else if (/ruby/i.test(line)) set('Script Ruby', 'code', 'Todos');
        else if (/php/i.test(line)) set('Script PHP', 'code', 'Todos');
        else set('Script executável', 'code', 'Linux');
        info.preview = 'text';
        if (ext === 'sh' || ext === 'bash') info.note = 'Scripts .sh rodam em Linux e macOS. O Mamute mostra o código; não executa scripts do sistema.';
        return info;
      }
      if (ext === 'bat' || ext === 'cmd') {
        const isPs = ext === 'ps1';
        set(ext === 'bat' ? 'Script em lote do Windows (BAT)' : ext === 'cmd' ? 'Script de comandos do Windows (CMD)' : 'Script do PowerShell', 'code', 'Windows');
        det('Formato', 'Texto de comandos do Windows'); info.preview = 'text';
        info.note = 'Scripts .bat/.cmd/.ps1 são comandos do Windows. O Mamute mostra o texto para leitura — não executa.';
        return info;
      }
      if (ext === 'reg') { set('Registro do Windows (REG)', 'code', 'Windows'); info.preview = 'text'; info.note = 'Arquivo .reg altera o registro do Windows. Aqui só é possível ler o texto.'; return info; }
      if (ext === 'desktop') { set('Atalho de aplicativo do Linux', 'text', 'Linux'); info.preview = 'text'; return info; }
      if (ext === 'plist' && /^\s*(<\?xml|<!DOCTYPE plist)/.test(trimmed)) { set('Lista de propriedades da Apple (PLIST)', 'code', 'macOS'); info.preview = 'text'; return info; }
      if (/^\s*(\{|\[)/.test(trimmed) && (ext === 'json' || ext === 'jsonc')) { info.preview = 'text'; try { JSON.parse(text.length === size ? text : TD.decode(b)); det('JSON', 'válido'); } catch (e) { det('JSON', 'com aviso de sintaxe'); } return info; }
      if (ext === 'html' || ext === 'htm' || ext === 'xhtml') { det('Marcação', '<' + (/<!doctype html/i.test(trimmed) ? '!DOCTYPE html' : 'html') + '>'); }
      info.preview = 'text';
      if (info.kind === 'other') { info.kind = 'text'; info.label = 'Texto simples'; info.platform = 'Todos'; info.color = 'any'; }
      const lines = text.split('\n').length;
      det('Linhas (no trecho lido)', String(lines));
      info.note = 'Texto de verdade: dá para ler e editar no Mamute.';
      return info;
    }

    /* ---------- binário não identificado ---------- */
    if (info.kind === 'archive' || info.kind === 'exe' || info.kind === 'image' || info.kind === 'audio' || info.kind === 'video' || info.kind === 'pdf') {
      det('Assinatura', 'não confere com o esperado para .' + ext);
      info.warning = 'A assinatura do arquivo não confere com a extensão. Pode estar corrompido ou ter outro formato.';
      if (info.kind === 'exe') info.warning = 'Somente inspeção: este arquivo não é executado no Mamute.';
      return info;
    }
    info.label = 'Arquivo binário';
    info.kind = 'other';
    det('Assinatura', info.signature);
    return info;
  }

  function describe(name) {
    const i = infoFor(name);
    return i ? i.label : 'Arquivo';
  }

  /* ------------------------------------------------------------ hexdump */
  function hexdump(bytes, limit) {
    const max = Math.min(bytes.length, limit || 512);
    const lines = [];
    for (let o = 0; o < max; o += 16) {
      const row = bytes.subarray(o, Math.min(o + 16, max));
      let hx = '', asc = '';
      for (let i = 0; i < 16; i++) {
        hx += i < row.length ? hex2(row[i]) + ' ' : '   ';
        if (i === 7) hx += ' ';
        if (i < row.length) { const c = row[i]; asc += c >= 32 && c < 127 ? String.fromCharCode(c) : '.'; }
      }
      lines.push(o.toString(16).toUpperCase().padStart(8, '0') + '  ' + hx + ' |' + asc + '|');
    }
    return lines;
  }

  return { EXT, infoFor, detect, describe, hexdump, fmtBytes, extOf, platformColor };
})();

window.MamuteFiles = MamuteFiles;
