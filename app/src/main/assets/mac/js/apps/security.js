/* ==========================================================================
   Mamute — apps/security.js
   Security Mamute (1.4.0): central de segurança e privacidade do aparelho.
     • Firewall de verdade (sem root): usa o VpnService do Android para bloquear
       a internet de apps escolhidos por você. Pede a permissão de VPN do
       sistema. Limites honestos: bloqueia por app (não por domínio), só uma
       VPN ativa por vez e não funciona junto com outro app de VPN.
     • Apps e permissões: lista real dos apps instalados (PackageManager).
     • Scanner: procura arquivos executáveis/pacotes na pasta Mamute OS e
       mostra o que são — só inspeção, nada é executado.
     • Cofre: senhas guardadas cifradas no aparelho (PBKDF2 + AES-GCM via
       WebCrypto) em ~/Library/Security/vault.json. Sem nuvem.
     • Privacidade: limpa dados temporários, histórico e área de transferência.
   ========================================================================== */
(() => {
  const SENS = {
    INTERNET: ['Internet', 'globe'], RECORD_AUDIO: ['Microfone', 'mic'], CAMERA: ['Câmera', 'image'],
    READ_CONTACTS: ['Contatos', 'user'], WRITE_CONTACTS: ['Contatos', 'user'], READ_SMS: ['SMS', 'chat'], RECEIVE_SMS: ['SMS', 'chat'],
    READ_CALL_LOG: ['Chamadas', 'clock'], READ_PHONE_STATE: ['Telefone', 'info'], BODY_SENSORS: ['Sensores', 'heart'],
    POST_NOTIFICATIONS: ['Notificações', 'bell'], ACCESS_FINE_LOCATION: ['Localização', 'globe'], ACCESS_COARSE_LOCATION: ['Localização', 'globe'],
    ACCESS_BACKGROUND_LOCATION: ['Localização em 2º plano', 'globe'], READ_EXTERNAL_STORAGE: ['Arquivos', 'folder'], WRITE_EXTERNAL_STORAGE: ['Arquivos', 'folder'],
    READ_MEDIA_IMAGES: ['Fotos', 'image'], READ_MEDIA_VIDEO: ['Vídeos', 'play'], READ_MEDIA_AUDIO: ['Áudio', 'music'],
  };
  const RISKY = ['exe', 'dll', 'msi', 'bat', 'cmd', 'com', 'scr', 'ps1', 'vbs', 'jar', 'apk', 'dmg', 'pkg', 'dylib', 'deb', 'rpm', 'sh', 'run', 'bin', 'so', 'lnk', 'appimage', 'elf', 'o', 'py', 'pl'];
  const SKIP = { '.Trash': 1, 'node_modules': 1, 'Mamute Cloud': 1, 'Backups Mamute': 1, '.git': 1 };
  const TABS = [['home', 'Visão geral', 'shieldCheck'], ['fw', 'Firewall', 'wifi'], ['apps', 'Apps e permissões', 'grid'], ['pin', 'PIN nos apps', 'lock'], ['scan', 'Scanner', 'search'], ['vault', 'Cofre', 'key'], ['priv', 'Privacidade', 'eye']];
  const b64 = (u8) => { let s = ''; u8.forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
  const ub64 = (s) => { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const hasCrypto = !!(window.crypto && window.crypto.subtle);
  const vaultPath = () => FS.join(FS.home(), 'Library/Security/vault.json');

  /* ------------------------------------------------------------ cofre (WebCrypto) */
  async function deriveKey(pin, salt) {
    const km = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function sealVault(pin, salt, key, entries) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(entries)));
    const out = { v: 1, kdf: 'PBKDF2-SHA256/120000', salt: b64(salt), iv: b64(iv), ct: b64(new Uint8Array(ct)) };
    FS.write(vaultPath(), JSON.stringify(out));
    return out;
  }
  async function openVault(pin, v) {
    const key = await deriveKey(pin, ub64(v.salt));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(v.iv) }, key, ub64(v.ct));
    return { key, entries: JSON.parse(dec.decode(pt)) };
  }

  registerApp({
    id: 'security', name: 'Security Mamute', icon: 'security', w: 0.9, h: 0.9, minW: 320, minH: 300, top: 0.3, singleton: true,
    menus(win) {
      return [
        { title: 'Security', items: [
          { label: 'Visão geral', icon: 'shieldCheck', action: () => win.sec && win.sec.tab('home') },
          { label: 'Firewall', icon: 'wifi', action: () => win.sec && win.sec.tab('fw') },
          { label: 'Verificar atualizações', icon: 'refresh', action: () => WM.open('update') },
        ] },
      ];
    },
    mount(body, win) {
      const st = {
        tab: 'home', apps: null, preview: false, blocked: Store.get('fwBlocked') || [], fw: { running: false, blocked: [] }, fwBusy: false,
        scan: null, scanning: false, vmode: 'none', vkey: null, ventries: [], vraw: null, reveal: {}, vbusy: false,
      };
      body.classList.add('sec');
      const icon = (n, c) => Icons.sym(n, c || '');
      const perms = (p) => (SENS[p] ? SENS[p] : [p, 'info']);

      function loadApps() {
        const r = Native.securityApps();
        st.apps = (r && r.apps) || [];
        st.preview = !!(r && r.preview);
      }
      function fwStatus() { const r = Native.firewallStatus() || {}; st.fw = { running: !!r.running, blocked: r.blocked || [] }; }
      function loadVaultFile() {
        try { const r = FS.read(vaultPath()); st.vraw = r && r.ok && r.data ? JSON.parse(r.data) : null; } catch (e) { st.vraw = null; }
        st.vmode = st.vraw ? 'locked' : 'none';
      }
      function stats() {
        const a = st.apps || [];
        const n = (p) => a.filter((x) => (x.perms || []).indexOf(p) >= 0).length;
        return {
          total: a.length, net: n('INTERNET'), mic: n('RECORD_AUDIO'), cam: n('CAMERA'),
          loc: a.filter((x) => (x.perms || []).some((p) => p.indexOf('LOCATION') >= 0)).length,
          risky: st.scan ? st.scan.items.length : null, vault: st.vmode === 'open' ? st.ventries.length : (st.vraw ? 'trancado' : 'vazio'),
        };
      }
      function alerts() {
        const s = stats(), out = [];
        if (!st.fw.running) out.push({ lvl: 'warn', t: 'Firewall desligado', d: 'Nenhum app está bloqueado agora. Ligue na aba Firewall.', tab: 'fw', act: 'Ir para Firewall' });
        if (s.mic) out.push({ lvl: 'info', t: s.mic + ' app(s) podem usar o microfone', d: 'Veja quem pede microfone, câmera e localização.', tab: 'apps', act: 'Ver permissões' });
        if (s.risky === null) out.push({ lvl: 'info', t: 'Nenhuma varredura feita ainda', d: 'O scanner procura .exe, .dmg, .deb, .sh, .apk e outros na pasta Mamute OS.', tab: 'scan', act: 'Escanear' });
        else if (s.risky) out.push({ lvl: 'warn', t: s.risky + ' arquivo(s) executável(is) ou pacote(s)', d: 'Foram encontrados na pasta Mamute OS. Eles não são executados — só inspecionados.', tab: 'scan', act: 'Ver arquivos' });
        if (!st.vraw) out.push({ lvl: 'info', t: 'Cofre vazio', d: 'Crie um cofre com PIN para guardar senhas cifradas no aparelho.', tab: 'vault', act: 'Abrir cofre' });
        if (!out.length) out.push({ lvl: 'ok', t: 'Tudo em ordem', d: 'Firewall ligado, varredura feita e cofre protegido.' });
        return out;
      }

      /* ------------------------------------------------------------ abas */
      function tabsHtml() {
        return '<div class="sec-tabs" role="tablist">' + TABS.map((t) => '<button class="sec-tab' + (st.tab === t[0] ? ' on' : '') + '" role="tab" aria-selected="' + (st.tab === t[0]) + '" data-act="tab" data-tab="' + t[0] + '">' + icon(t[2]) + '<span>' + U.esc(t[1]) + '</span></button>').join('') + '</div>';
      }
      function heroHtml() {
        const s = stats(), al = alerts();
        const bad = al.filter((x) => x.lvl === 'warn').length;
        const cls = bad ? 'warn' : 'ok';
        const title = st.fw.running ? 'Firewall ligado' : (bad ? 'Tem coisas para olhar' : 'Protegido');
        const sub = st.fw.running ? st.fw.blocked.length + ' app(s) sem internet · ' + s.total + ' apps analisados' : s.total + ' apps analisados · firewall desligado';
        return '<div class="sec-hero ' + cls + '">' +
          '<div class="sec-hero-ico">' + icon('shieldCheck') + '</div>' +
          '<div class="sec-hero-tx"><b>' + U.esc(title) + '</b><small>' + U.esc(sub) + '</small></div>' +
          '<div class="sec-hero-stats">' +
          '<div><b>' + s.net + '</b><small>com internet</small></div>' +
          '<div><b>' + s.mic + '</b><small>com microfone</small></div>' +
          '<div><b>' + s.cam + '</b><small>com câmera</small></div>' +
          '<div><b>' + (s.risky === null ? '—' : s.risky) + '</b><small>executáveis</small></div>' +
          '</div></div>';
      }
      function homeHtml() {
        const al = alerts();
        return '<div class="sec-sec-title">Alertas e sugestões</div><div class="sec-alerts">' + al.map((a) =>
          '<div class="sec-alert ' + a.lvl + '"><span class="sa-dot"></span><div class="sa-tx"><b>' + U.esc(a.t) + '</b><small>' + U.esc(a.d) + '</small></div>' +
          (a.tab ? '<button class="sec-btn sm" data-act="tab" data-tab="' + a.tab + '">' + U.esc(a.act) + '</button>' : '') + '</div>').join('') + '</div>' +
          '<div class="sec-note">' + icon('info') + '<span>O Security Mamute funciona todo no aparelho, sem conta e sem enviar nada para fora. Sem root, o Android não deixa um app ver o conteúdo das conexões dos outros: o firewall bloqueia a internet de apps escolhidos por você com uma VPN local do próprio sistema.</span></div>';
      }
      function fwHtml() {
        const list = (st.apps || []).filter((a) => (a.perms || []).indexOf('INTERNET') >= 0);
        const on = st.fw.running;
        return '<div class="sec-fw-top">' +
          '<div class="sec-fw-state ' + (on ? 'on' : 'off') + '"><span class="fw-led"></span><div><b>' + (on ? 'Firewall ligado' : 'Firewall desligado') + '</b><small>' + (on ? st.fw.blocked.length + ' app(s) bloqueados: ' + st.fw.blocked.map((p) => { const a = (st.apps || []).find((x) => x.pkg === p); return a ? a.label : p; }).join(', ') : 'Escolha abaixo os apps que devem ficar sem internet.') + '</small></div></div>' +
          '<div class="sec-fw-btns">' +
          (on ? '<button class="sec-btn danger" data-act="fw-off">' + icon('power') + 'Desligar</button>'
            : '<button class="sec-btn primary" data-act="fw-on">' + icon('shieldCheck') + 'Ligar firewall</button>') +
          '</div></div>' +
          '<div class="sec-sub">' + (st.blocked.length ? st.blocked.length + ' marcado(s) para bloquear' : 'Nenhum app marcado') + ' · toque para marcar ou desmarcar</div>' +
          '<div class="sec-list">' + list.map((a) => {
            const b = st.blocked.indexOf(a.pkg) >= 0;
            return '<button class="sec-row' + (b ? ' sel' : '') + '" data-act="fw-pick" data-pkg="' + U.esc(a.pkg) + '"><span class="sr-check">' + (b ? icon('check') : '') + '</span><span class="sr-tx"><b>' + U.esc(a.label) + '</b><small>' + U.esc(a.pkg) + '</small></span><span class="sr-tag">Internet</span></button>';
          }).join('') + '</div>' +
          '<div class="sec-note">' + icon('info') + '<span>Como funciona: ao ligar, o Android pede permissão para criar uma VPN local (só no aparelho, sem servidor). Os apps marcados ficam sem internet; os outros continuam normais. Limites: bloqueia por app (não por site/domínio), não dá para usar junto com outro app de VPN e o Android pode desligar a VPN ao reiniciar. ' + (st.preview ? 'Você está na prévia do navegador: a lista de apps e o firewall aqui são simulados.' : '') + '</span></div>';
      }
      function appsHtml() {
        const list = (st.apps || []).slice().sort((a, b) => (b.perms || []).length - (a.perms || []).length);
        return '<div class="sec-sub">' + list.length + ' apps instalados · permissões declaradas por cada app' + (st.preview ? ' (lista de exemplo na prévia do navegador)' : '') + '</div>' +
          '<div class="sec-list">' + list.map((a) => {
            const ps = a.perms || [];
            const sens = ps.filter((p) => ['RECORD_AUDIO', 'CAMERA', 'ACCESS_FINE_LOCATION', 'ACCESS_BACKGROUND_LOCATION', 'READ_SMS', 'READ_CALL_LOG', 'READ_CONTACTS'].indexOf(p) >= 0);
            return '<div class="sec-row static"><span class="sr-ava">' + U.esc((a.label || '?').slice(0, 1).toUpperCase()) + '</span><span class="sr-tx"><b>' + U.esc(a.label) + (a.system ? ' <i class="sr-sys">sistema</i>' : '') + '</b><small>' + U.esc(a.pkg) + '</small>' +
              '<span class="sr-perms">' + (ps.length ? ps.map((p) => '<i class="sr-perm' + (sens.indexOf(p) >= 0 ? ' sens' : '') + '">' + U.esc(perms(p)[0]) + '</i>').join('') : '<i class="sr-perm none">sem permissões sensíveis</i>') + '</span></span></div>';
          }).join('') + '</div>';
      }
      function scanHtml() {
        const sc = st.scan;
        let h = '<div class="sec-fw-top"><div class="sec-fw-state"><span class="fw-led ' + (sc && sc.items.length ? 'warn' : 'ok') + '"></span><div><b>' + (st.scanning ? 'Escaneando a pasta Mamute OS…' : sc ? sc.items.length + ' arquivo(s) para inspecionar' : 'Scanner de arquivos') + '</b><small>' + (sc ? 'Última varredura: ' + new Date(sc.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' · ' + sc.total + ' arquivos olhados' : 'Procura .exe, .dll, .dmg, .deb, .sh, .apk, .bat e outros na sua pasta. Nada é executado.') + '</small></div></div>' +
          '<div class="sec-fw-btns"><button class="sec-btn primary" data-act="scan"' + (st.scanning ? ' disabled' : '') + '>' + icon('search') + (sc ? 'Escanear de novo' : 'Escanear agora') + '</button></div></div>';
        if (sc) {
          h += '<div class="sec-list">' + (sc.items.length ? sc.items.map((it) => '<div class="sec-row static"><span class="sr-ava exe">' + icon('archive') + '</span><span class="sr-tx"><b>' + U.esc(it.name) + '</b><small>' + U.esc(it.path) + '</small><span class="sr-perms"><i class="sr-perm sens">' + U.esc(it.label) + '</i><i class="sr-perm">' + U.esc(it.platform) + '</i><i class="sr-perm">' + U.fmtBytes(it.size) + '</i></span></span><button class="sec-btn sm" data-act="open" data-path="' + U.esc(it.path) + '">' + icon('eye') + 'Inspecionar</button></div>').join('') : '<div class="sec-empty">Nenhum executável ou pacote encontrado na pasta Mamute OS.</div>') + '</div>';
        }
        h += '<div class="sec-note">' + icon('info') + '<span>O scanner só olha nomes, tamanhos e assinaturas dos arquivos guardados dentro da pasta Mamute OS. Ele não acessa os outros arquivos do celular e não executa nada.</span></div>';
        return h;
      }
      function vaultHtml() {
        let h = '';
        if (!hasCrypto) h += '<div class="sec-note warn">' + icon('info') + '<span>Este WebView não tem WebCrypto (crypto.subtle), então o cofre não pode cifrar com segurança aqui.</span></div>';
        if (st.vmode === 'none') {
          h += '<div class="sec-empty big">' + icon('key') + '<b>Cofre trancado com PIN</b><span>As senhas ficam cifradas (PBKDF2 + AES-GCM) num arquivo dentro da pasta Mamute OS. Só quem sabe o PIN abre. Ninguém mais — nem nós — tem a chave.</span><button class="sec-btn primary" data-act="v-create"' + (hasCrypto ? '' : ' disabled') + '>' + icon('plus') + 'Criar cofre</button></div>';
        } else if (st.vmode === 'locked') {
          h += '<div class="sec-empty big">' + icon('lock') + '<b>Cofre trancado</b><span>' + st.vraw.v + '.0 · ' + U.esc(st.vraw.kdf || 'PBKDF2') + ' · arquivo ~/Library/Security/vault.json</span><button class="sec-btn primary" data-act="v-unlock">' + icon('key') + 'Desbloquear com PIN</button></div>';
        } else {
          h += '<div class="sec-fw-top"><div class="sec-fw-state on"><span class="fw-led"></span><div><b>Cofre aberto</b><small>' + st.ventries.length + ' senha(s) guardadas · cifradas no aparelho</small></div></div><div class="sec-fw-btns"><button class="sec-btn" data-act="v-add">' + icon('plus') + 'Adicionar</button><button class="sec-btn" data-act="v-lock">' + icon('lock') + 'Trancar</button></div></div>';
          h += '<div class="sec-list">' + (st.ventries.length ? st.ventries.map((e) => '<div class="sec-row static"><span class="sr-ava">' + icon('key') + '</span><span class="sr-tx"><b>' + U.esc(e.name) + '</b><small>' + U.esc(e.user || 'sem usuário') + ' · <span class="v-pass">' + (st.reveal[e.id] ? U.esc(e.pass) : '••••••••') + '</span></small></span><button class="sec-btn sm" data-act="v-eye" data-id="' + e.id + '">' + icon('eye') + '</button><button class="sec-btn sm" data-act="v-copy" data-id="' + e.id + '">' + icon('copy') + '</button><button class="sec-btn sm danger" data-act="v-del" data-id="' + e.id + '">' + icon('trash') + '</button></div>').join('') : '<div class="sec-empty">Nenhuma senha ainda. Toque em Adicionar.</div>') + '</div>';
        }
        h += '<div class="sec-note">' + icon('info') + '<span>O cofre é só seu e fica no aparelho. Se esquecer o PIN, as senhas não podem ser recuperadas (é isso que mantém o cofre seguro). Não use como único lugar para senhas importantes sem guardar uma cópia.</span></div>';
        return h;
      }
      function privHtml() {
        return '<div class="sec-alerts">' +
          '<div class="sec-alert info"><span class="sa-dot"></span><div class="sa-tx"><b>Limpar dados temporários</b><small>Apaga caches e a lixeira da pasta Mamute OS (arquivos apagados de vez).</small></div><button class="sec-btn sm" data-act="p-cache">Limpar</button></div>' +
          '<div class="sec-alert info"><span class="sa-dot"></span><div class="sa-tx"><b>Limpar histórico</b><small>Apaga a lista de arquivos recentes e o histórico da Central de notificações.</small></div><button class="sec-btn sm" data-act="p-hist">Limpar</button></div>' +
          '<div class="sec-alert info"><span class="sa-dot"></span><div class="sa-tx"><b>Limpar área de transferência</b><small>Tenta esvaziar o que foi copiado (quando o sistema permite).</small></div><button class="sec-btn sm" data-act="p-clip">Limpar</button></div>' +
          '<div class="sec-alert info"><span class="sa-dot"></span><div class="sa-tx"><b>Permissões do Mamute OS</b><small>Internet (para o Atualizar e para o Freefall online quando você usa), microfone (ditado por voz, só enquanto segura o botão). O resto fica no aparelho.</small></div></div>' +
          '<div class="sec-alert info"><span class="sa-dot"></span><div class="sa-tx"><b>Atualizações</b><small>O Atualizar só consulta o GitHub quando você toca no botão (ou se ligar a checagem automática nos Ajustes).</small></div><button class="sec-btn sm" data-act="p-upd">Abrir Atualizar</button></div>' +
          '</div>' +
          '<div class="sec-note">' + icon('info') + '<span>O Android não deixa um app sem root ver quais conexões os outros apps abrem. Por isso aqui mostramos permissões reais, arquivos da pasta Mamute OS e o firewall por app — sem prometer o que o sistema não permite.</span></div>';
      }
      /* v2.0.0 — PIN por app: trava local de abertura (hash SHA-256 com sal). */
      function pinHtml() {
        const locks = Array.isArray(Store.get('appLocks')) ? Store.get('appLocks') : [];
        const has = !!Store.get('appPinHash');
        const apps = Object.keys(AppRegistry || {}).map((id) => AppRegistry[id]).filter((a) => a && a.id && a.id.indexOf('storeapp:') !== 0).sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
        let h = '<div class="sec-fw-top"><div class="sec-fw-state ' + (has ? 'on' : '') + '"><span class="fw-led ' + (has ? 'ok' : '') + '"></span><div><b>' + (has ? 'PIN ativado · ' + locks.length + ' app(s) protegido(s)' : 'PIN desativado') + '</b><small>' + (has ? 'Ao abrir um app marcado abaixo, o Mamute pede o PIN antes.' : 'Crie um PIN de 4 a 6 números e marque os apps que devem pedi-lo.') + '</small></div></div>' +
          '<div class="sec-fw-btns">' + (has ? '<button class="sec-btn" data-act="pin-set">' + icon('lock') + 'Alterar PIN</button><button class="sec-btn danger" data-act="pin-clear">' + icon('trash') + 'Remover</button>' : '<button class="sec-btn primary" data-act="pin-set">' + icon('lock') + 'Criar PIN</button>') + '</div></div>' +
          '<div class="sec-sub">' + apps.length + ' apps do Mamute OS · toque para marcar quem deve pedir PIN</div>' +
          '<div class="sec-list">' + apps.map((a) => {
            const b = locks.indexOf(a.id) >= 0;
            return '<button class="sec-row' + (b ? ' sel' : '') + '" data-act="pin-app" data-app="' + U.esc(a.id) + '"><span class="sr-check">' + (b ? icon('check') : '') + '</span><span class="sr-ava pin-ico">' + Icons.app(a.id) + '</span><span class="sr-tx"><b>' + U.esc(a.name) + '</b><small>' + (b ? 'Pede PIN ao abrir' : 'Abre direto') + '</small></span></button>';
          }).join('') + '</div>' +
          '<div class="sec-note">' + icon('info') + '<span>O PIN é uma trava local de abertura: fica guardado só como hash SHA-256 com sal, no aparelho, e não cifra os arquivos do app. O app desbloqueado continua liberado até a tela de bloqueio do Mamute ser ativada de novo. Se esquecer o PIN, remova o bloqueio aqui mesmo.</span></div>';
        return h;
      }
      function contentHtml() {
        if (st.tab === 'fw') return fwHtml();
        if (st.tab === 'apps') return appsHtml();
        if (st.tab === 'pin') return pinHtml();
        if (st.tab === 'scan') return scanHtml();
        if (st.tab === 'vault') return vaultHtml();
        if (st.tab === 'priv') return privHtml();
        return homeHtml();
      }
      function render() {
        body.innerHTML = heroHtml() + tabsHtml() + '<div class="sec-body">' + contentHtml() + '</div>';
      }

      /* ------------------------------------------------------------ ações */
      function scanNow() {
        if (st.scanning) return;
        st.scanning = true; render();
        const items = []; let total = 0;
        const walk = (p, depth) => {
          if (depth > 5) return;
          const r = FS.list(p); if (!r || !r.ok) return;
          (r.entries || []).forEach((e) => {
            if (e.name.charAt(0) === '.' && e.name !== '.Trash') return;
            if (e.dir) { if (!SKIP[e.name]) walk(FS.join(p, e.name), depth + 1); return; }
            total++;
            const ext = MamuteFiles.extOf(e.name);
            const info = MamuteFiles.infoFor(e.name) || {};
            if (RISKY.indexOf(ext) >= 0 || info.kind === 'exe' || info.kind === 'diskimage') {
              items.push({ path: FS.join(p, e.name), name: e.name, size: e.size || 0, label: info.label || 'Arquivo', platform: info.platform || 'Todos', ext });
            }
          });
        };
        walk(FS.home(), 0);
        items.sort((a, b) => (a.platform + a.name).localeCompare(b.platform + b.name));
        st.scan = { at: Date.now(), total, items };
        st.scanning = false; render();
        UI.toast(items.length ? items.length + ' arquivo(s) para inspecionar' : 'Nenhum executável encontrado', 'shieldCheck');
        Bus.emit('security', {});
      }
      async function fwOn() {
        if (!st.blocked.length) { UI.toast('Marque pelo menos um app para bloquear', 'info'); return; }
        st.fwBusy = true;
        Store.set('fwBlocked', st.blocked.slice());
        UI.toast('Pedindo permissão de VPN ao Android…', 'shieldCheck');
        Native.firewallStart(st.blocked.join(','));
      }
      function fwOff() { Native.firewallStop(); }

      async function vCreate() {
        if (st.vbusy) return;
        const pin = await UI.sheet({ title: 'Criar cofre', message: 'Escolha um PIN de 4 a 12 dígitos. Sem ele as senhas não abrem.', input: true, type: 'password', placeholder: 'PIN', ok: 'Criar cofre' });
        if (pin == null) return;
        if (String(pin).length < 4) { UI.toast('Use pelo menos 4 dígitos', 'info'); return; }
        st.vbusy = true;
        try {
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const key = await deriveKey(pin, salt);
          st.vraw = await sealVault(pin, salt, key, []);
          st.vkey = key; st.ventries = []; st.vmode = 'open'; st.reveal = {};
          UI.toast('Cofre criado', 'lock');
        } catch (e) { UI.toast('Não deu para criar o cofre', 'info'); }
        st.vbusy = false; render();
      }
      async function vUnlock() {
        if (st.vbusy || !st.vraw) return;
        const pin = await UI.sheet({ title: 'Desbloquear cofre', message: 'Digite o PIN do cofre.', input: true, type: 'password', placeholder: 'PIN', ok: 'Desbloquear' });
        if (pin == null) return;
        st.vbusy = true;
        try {
          const r = await openVault(pin, st.vraw);
          st.vkey = r.key; st.ventries = r.entries || []; st.vmode = 'open'; st.reveal = {};
          UI.toast('Cofre aberto', 'lock');
        } catch (e) { UI.toast('PIN incorreto', 'info'); }
        st.vbusy = false; render();
      }
      async function vSave() {
        try {
          const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: ub64(st.vraw.iv) }, st.vkey, enc.encode(JSON.stringify(st.ventries)));
          st.vraw.ct = b64(new Uint8Array(out));
          FS.write(vaultPath(), JSON.stringify(st.vraw));
          return true;
        } catch (e) { UI.toast('Não deu para salvar o cofre', 'info'); return false; }
      }
      async function vAdd() {
        const r = await UI.sheet({ title: 'Nova senha', inputs: [{ name: 'name', label: 'Nome (ex.: Banco)' }, { name: 'user', label: 'Usuário ou e-mail' }, { name: 'pass', label: 'Senha', type: 'password' }], ok: 'Guardar' });
        if (!r || !r.name || !r.pass) return;
        st.ventries.push({ id: U.uid(), name: String(r.name), user: String(r.user || ''), pass: String(r.pass), at: Date.now() });
        if (await vSave()) { UI.toast('Senha guardada no cofre', 'lock'); render(); }
      }
      async function vDel(id) {
        st.ventries = st.ventries.filter((e) => e.id !== id);
        if (await vSave()) { UI.toast('Removida do cofre', 'trash'); render(); }
      }
      function vLock() { st.vmode = 'locked'; st.vkey = null; st.ventries = []; st.reveal = {}; render(); }

      body.addEventListener('click', async (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        const act = t.dataset.act;
        if (act === 'tab') { st.tab = t.dataset.tab; render(); return; }
        if (act === 'pin-set') {
          if (!hasCrypto) { UI.toast('Este WebView não tem WebCrypto aqui', 1600); return; }
          if (Store.get('appPinHash')) {
            const cur = await UI.sheet({ title: 'PIN atual', message: 'Digite o PIN atual para alterar.', input: true, type: 'password', value: '', placeholder: 'PIN atual', confirmLabel: 'Continuar', maxlength: 8 });
            if (cur == null) return;
            const h0 = await MamutePin.hash(String(cur).trim(), Store.get('appPinSalt') || '');
            if (!h0 || h0 !== Store.get('appPinHash')) { UI.toast('PIN atual incorreto', 1600); return; }
          }
          const r = await UI.sheet({ title: Store.get('appPinHash') ? 'Novo PIN' : 'Criar PIN', inputs: [{ name: 'a', label: 'PIN (4 a 6 números)', type: 'password', inputmode: 'numeric', maxlength: 6 }, { name: 'b', label: 'Repita o PIN', type: 'password', inputmode: 'numeric', maxlength: 6 }], confirmLabel: 'Salvar PIN' });
          if (!r) return;
          const a = String(r.a || '').trim(), b = String(r.b || '').trim();
          if (!/^\d{4,6}$/.test(a)) { UI.toast('Use de 4 a 6 números', 1700); return; }
          if (a !== b) { UI.toast('Os dois PINs não são iguais', 1700); return; }
          const salt = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((x) => x.toString(16).padStart(2, '0')).join('');
          const h = await MamutePin.hash(a, salt);
          Store.setMany({ appPinHash: h, appPinSalt: salt });
          if (window.MamutePin) MamutePin.forgetAll();
          U.haptic(10); UI.toast('PIN salvo neste aparelho', 1600); render(); return;
        }
        if (act === 'pin-clear') {
          UI.sheet({ title: 'Remover o PIN dos apps?', message: 'Todos os apps voltam a abrir direto, sem pedir PIN.', confirmLabel: 'Remover PIN', danger: true }).then((ok) => {
            if (!ok) return;
            Store.setMany({ appPinHash: '', appPinSalt: '', appLocks: [] });
            if (window.MamutePin) MamutePin.forgetAll();
            UI.toast('PIN removido', 1500); render();
          });
          return;
        }
        if (act === 'pin-app') {
          if (!Store.get('appPinHash')) { UI.toast('Crie um PIN primeiro', 1600); return; }
          const id = t.dataset.app; const locks = (Array.isArray(Store.get('appLocks')) ? Store.get('appLocks') : []).slice();
          const i = locks.indexOf(id); if (i >= 0) locks.splice(i, 1); else locks.push(id);
          Store.set('appLocks', locks);
          if (window.MamutePin) MamutePin.forget(id);
          U.haptic(6); render(); return;
        }
        if (act === 'fw-pick') {
          const p = t.dataset.pkg; const i = st.blocked.indexOf(p);
          if (i >= 0) st.blocked.splice(i, 1); else st.blocked.push(p);
          Store.set('fwBlocked', st.blocked.slice());
          render(); return;
        }
        if (act === 'fw-on') { fwOn(); return; }
        if (act === 'fw-off') { fwOff(); return; }
        if (act === 'scan') { scanNow(); return; }
        if (act === 'open') { WM.open('viewer', { path: t.dataset.path }); return; }
        if (act === 'v-create') { vCreate(); return; }
        if (act === 'v-unlock') { vUnlock(); return; }
        if (act === 'v-lock') { vLock(); return; }
        if (act === 'v-add') { vAdd(); return; }
        if (act === 'v-del') { vDel(t.dataset.id); return; }
        if (act === 'v-eye') { st.reveal[t.dataset.id] = !st.reveal[t.dataset.id]; render(); return; }
        if (act === 'v-copy') {
          const e = st.ventries.find((x) => x.id === t.dataset.id); if (!e) return;
          try { await navigator.clipboard.writeText(e.pass); UI.toast('Senha copiada', 'copy'); } catch (er) { UI.toast('Copiar não foi permitido aqui', 'info'); }
          return;
        }
        if (act === 'p-cache') {
          let n = 0;
          try { FS.emptyTrash(); n++; } catch (e) {}
          try { const c = FS.join(FS.home(), 'Library/Caches'); if (FS.exists(c)) { FS.rm(c); n++; } } catch (e) {}
          UI.toast(n ? 'Dados temporários limpos' : 'Nada para limpar', 'trash'); return;
        }
        if (act === 'p-hist') {
          Store.setMany({ recent: [], notifHistory: [] }); Store.save && Store.save();
          UI.toast('Histórico limpo', 'trash'); return;
        }
        if (act === 'p-clip') {
          try { await navigator.clipboard.writeText(''); UI.toast('Área de transferência esvaziada', 'copy'); } catch (e) { UI.toast('O sistema não deixou limpar aqui', 'info'); }
          return;
        }
        if (act === 'p-upd') { WM.open('update'); return; }
      });

      const onNative = (e) => {
        if (!e || e.event !== 'firewall') return;
        st.fw = { running: !!e.running, blocked: e.blocked || [] };
        st.fwBusy = false;
        if (e.state === 'on') { UI.toast('Firewall ligado — ' + st.fw.blocked.length + ' app(s) sem internet', 'shieldCheck'); }
        else if (e.state === 'off') { UI.toast(e.blocked && e.blocked.length === 0 && !e.running ? 'Firewall desligado' : 'Permissão de VPN não dada', 'info'); }
        else if (e.state === 'error') { UI.toast('Não deu para ligar o firewall', 'info'); }
        render();
      };
      Bus.on('native', onNative);

      loadApps(); fwStatus(); loadVaultFile(); render();
      win.sec = { tab: (k) => { st.tab = k; render(); }, st, render, onClose() { Bus.off('native', onNative); return true; } };
      return win.sec;
    },
  });
})();
