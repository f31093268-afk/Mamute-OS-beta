/* ==========================================================================
   Mamute — apps/settings.js
   Ajustes Mamute: Aparência, Papel de Parede, Dock, Usuário, Sobre
   o Mamute, Atualizações, Armazenamento e Privacidade.
   ========================================================================== */
(() => {
  const NAV = [
    { group: '', items: [
      { id: 'appearance', label: 'Aparência', icon: 'sun', bg: 'linear-gradient(180deg,#4da3ff,#0a6aef)' },
      { id: 'wallpaper', label: 'Papel de Parede', icon: 'image', bg: 'linear-gradient(180deg,#ff7ab8,#e5306f)' },
      { id: 'dock', label: 'Dock e Área de Trabalho', icon: 'desktop', bg: 'linear-gradient(180deg,#8e8e93,#5a5a60)' },
    ] },
    { group: 'Conta', items: [
      { id: 'user', label: 'Usuário e Senha', icon: 'user', bg: 'linear-gradient(180deg,#bf7bff,#7d3cff)' },
    ] },
    { group: 'Sistema', items: [
      { id: 'device', label: 'Aparelho', icon: 'cpu', bg: 'linear-gradient(180deg,#64d2ff,#0a84ff)' },
      { id: 'ai', label: 'IA Freefall', icon: 'sparkles', bg: 'linear-gradient(180deg,#ffb340,#f0562e)' },
      { id: 'about', label: 'Sobre o Mamute', icon: 'info', bg: 'linear-gradient(180deg,#ffb340,#f07c00)' },
      { id: 'updates', label: 'Atualizações Mamute', icon: 'downloadCircle', bg: 'linear-gradient(180deg,#4cd964,#1ea63c)', badge: true },
      { id: 'storage', label: 'Armazenamento', icon: 'harddrive', bg: 'linear-gradient(180deg,#64d2ff,#0a84ff)' },
      { id: 'privacy', label: 'Privacidade', icon: 'shield', bg: 'linear-gradient(180deg,#5ee07a,#1f9d3f)' },
    ] },
  ];

  function mount(body, win, opts) {
    const st = { pane: (opts && opts.pane) || 'appearance' };
    const panes = {};

    body.innerHTML = `
      <div class="st app-root">
        <aside class="st-side">
          <div class="st-user">
            <div class="st-avatar"></div>
            <div><div class="st-uname"></div><div class="st-usub">Conta local · só neste aparelho</div></div>
          </div>
          <div class="st-side-scroll"></div>
        </aside>
        <main class="st-main">
          <div class="st-main-bar">
            <button class="icon-btn st-back" aria-label="Voltar">${Icons.sym('chevronLeft')}</button>
            <span class="st-main-title"></span>
          </div>
          <div class="st-panes">
            <section class="st-pane" data-pane="appearance">
              <div class="st-h">Aparência</div>
              <div class="group-title">Tema</div>
              <div class="group"><div class="theme-preview">
                <button data-theme="dark"><div class="tprev dark"><i></i></div><div class="tlab">Escuro</div></button>
                <button data-theme="light"><div class="tprev light"><i></i></div><div class="tlab">Claro</div></button>
              </div></div>
              <div class="group-title">Cor de destaque</div>
              <div class="group"><div class="swatches"></div></div>
              <div class="st-note">A cor de destaque muda botões, seleções, o Dock e detalhes de todo o sistema.</div>
            </section>

            <section class="st-pane" data-pane="wallpaper">
              <div class="st-h">Papel de Parede</div>
              <div class="wp-grid"></div>
              <div class="st-note">Escolha uma paisagem para a Área de Trabalho e a tela de bloqueio. As imagens já vêm dentro do app.</div>
            </section>

            <section class="st-pane" data-pane="dock">
              <div class="st-h">Dock e Área de Trabalho</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('sidebar')}</div>
                  <div class="row-main"><div class="row-title">Tamanho do Dock</div></div>
                  <div class="row-val dock-size-val"></div>
                </div>
                <div style="padding:2px 12px 12px"><div class="slider"><input type="range" min="36" max="68" step="2" aria-label="Tamanho do Dock"></div></div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('expand')}</div>
                  <div class="row-main"><div class="row-title">Ampliação ao passar o dedo</div><div class="row-sub">Os ícones crescem quando você desliza o dedo sobre o Dock</div></div>
                  <button class="switch" role="switch" data-sw="dockMag"></button>
                </div>
              </div>
              <div class="st-note">Dica: toque e segure um ícone do Dock para ver o nome do app. Toque duas vezes na barra de título de uma janela para ampliá-la.</div>
            </section>

            <section class="st-pane" data-pane="user">
              <div class="st-h">Usuário e Senha</div>
              <div class="group">
                <div class="row">
                  <div class="st-avatar user-avatar" style="width:46px;height:46px;font-size:17px"></div>
                  <div class="row-main"><div class="row-title user-fullname"></div><div class="row-sub user-username"></div></div>
                  <button class="pencil-btn" data-act="edit-name" aria-label="Editar nome" title="Editar nome">${Icons.pencil()}</button>
                </div>
              </div>
              <div class="group-title">Foto do perfil</div>
              <div class="group"><div class="swatches avatar-swatches"></div></div>
              <div class="group-title">Senha de bloqueio</div>
              <div class="group">
                <div class="row">
                  <div class="row-main"><div class="row-title">Usar senha: <span class="password-choice"></span></div><div class="row-sub">Exigir senha ao desbloquear</div></div>
                  <button class="switch" role="switch" data-sw="passwordEnabled" aria-label="Usar senha"></button>
                </div>
                <div class="row click" data-act="change-pass">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('key')}</div>
                  <div class="row-main"><div class="row-title password-action-title">Definir senha…</div><div class="row-sub password-action-sub">Mínimo de 4 caracteres</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="lock-now">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ffb340,#f07c00)">${Icons.sym('lock')}</div>
                  <div class="row-main"><div class="row-title">Bloquear agora</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="st-note">A senha e o nome ficam guardados apenas no armazenamento privado do app, neste aparelho.</div>
            </section>

            <section class="st-pane" data-pane="device">
              <div class="st-h">Aparelho</div>
              <div class="group"><div class="dev-grid device-info"></div></div>
              <div class="group-title">Pasta Mamute OS</div>
              <div class="group"><div class="dev-path"></div></div>
              <div class="group-title">Configuração</div>
              <div class="group">
                <div class="row click" data-act="reopen-setup">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('sparkles')}</div>
                  <div class="row-main"><div class="row-title">Reabrir configuração inicial</div><div class="row-sub">Nome, visual, senha e privacidade em um assistente</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="open-mamute-folder">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('folder')}</div>
                  <div class="row-main"><div class="row-title">Abrir a pasta Mamute OS</div><div class="row-sub">Tudo do Mamute fica dentro dela</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="st-note">Modelo, memória, armazenamento, bateria e sistema vêm do próprio Android (ponte nativa), não são valores inventados. O que estiver indisponível no aparelho aparece como “—”.</div>
            </section>

            <section class="st-pane" data-pane="ai">
              <div class="st-h">IA Freefall</div>
              <div class="group"><div class="ai-status"></div></div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ffb340,#f0562e)">${Icons.sym('shield')}</div>
                  <div class="row-main"><div class="row-title">Permitir modo Drive</div><div class="row-sub">Deixa o Freefall clicar e digitar como você</div></div>
                  <button class="switch" role="switch" data-sw="driveAllowed" aria-label="Permitir modo Drive"></button>
                </div>
                <div class="row click" data-act="open-freefall">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ffc46b,#ff7a45)">${Icons.sym('sparkles')}</div>
                  <div class="row-main"><div class="row-title">Abrir o Freefall Mamute</div><div class="row-sub">Escolher provedor, modelo, chave e modo de ação</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="clear-key">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ff6961,#d63028)">${Icons.sym('key')}</div>
                  <div class="row-main"><div class="row-title">Apagar chave de API</div><div class="row-sub">Remove a chave guardada neste aparelho</div></div>
                </div>
              </div>
              <div class="st-note">O Freefall é inspirado no projeto aberto Freefall (MIT). A chave é digitada por você no app Freefall, fica no armazenamento privado deste aparelho e só é enviada ao provedor escolhido quando você faz um pedido. Nenhuma chave vem embutida no Mamute OS.</div>
            </section>

            <section class="st-pane" data-pane="about"><div class="pane-host about-host"></div></section>
            <section class="st-pane" data-pane="updates"><div class="pane-host update-host"></div></section>

            <section class="st-pane" data-pane="storage">
              <div class="st-h">Armazenamento</div>
              <div class="group-title">Aparelho</div>
              <div class="group"><div class="bar-list device-bars"></div></div>
              <div class="group-title">Dados do Mamute</div>
              <div class="group"><div class="bar-list home-bars"></div></div>
              <div class="st-note">Tudo o que você cria no simulador (arquivos, notas, eventos, ajustes) fica dentro da pasta privada do app.</div>
            </section>

            <section class="st-pane" data-pane="privacy">
              <div class="st-h">Privacidade</div>
              <div class="group">
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#5ee07a,#1f9d3f)">${Icons.sym('shield')}</div><div><div class="pv-t">Tudo fica na pasta Mamute OS</div><div class="pv-d">Arquivos, notas, calendário, fotos, apps instalados, senha e ajustes ficam dentro da pasta Mamute OS, no armazenamento privado do app. Ao desinstalar o Mamute OS, essa pasta é apagada junto.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('user')}</div><div><div class="pv-t">Sem contas</div><div class="pv-d">O Mamute não tem login, cadastro, nuvem nem sincronização. Você é o único dono dos seus dados.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('eye')}</div><div><div class="pv-t">Sem anúncios nem rastreamento</div><div class="pv-d">Nenhuma análise de uso, identificador de publicidade ou SDK de terceiros.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#ffb340,#f07c00)">${Icons.sym('globe')}</div><div><div class="pv-t">Internet só para atualizar e para a IA</div><div class="pv-d">O Mamute se conecta para verificar versões no GitHub e baixar o APK oficial, e — só quando você pede algo no Freefall — envia o pedido e a captura da tela ao provedor de IA que você escolheu, usando a sua chave. Links e pesquisas abrem no Chrome ou Firefox. Os comandos de rede do Terminal (curl, ping, ssh…) continuam bloqueados.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#ff6961,#d63028)">${Icons.sym('mic')}</div><div><div class="pv-t">Microfone só no ditado</div><div class="pv-d">O microfone só é pedido quando você toca em Ditar no Terminal ou no Freefall e confirma o aviso. O reconhecimento usa o serviço de voz do Android e, conforme o aparelho, esse serviço pode enviar o áudio para processamento remoto. O Mamute não grava nem guarda o áudio.</div></div></div>
              </div>
              <div class="group-title">Apagar dados</div>
              <div class="group">
                <div class="row click" data-act="wipe">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ff6961,#d63028)">${Icons.sym('trash')}</div>
                  <div class="row-main"><div class="row-title" style="color:#ff5f56">Apagar todos os dados e redefinir</div><div class="row-sub">Remove arquivos, notas, eventos e ajustes deste aparelho</div></div>
                </div>
              </div>
              <div class="st-note">Ao redefinir, o Mamute volta ao estado de fábrica: o nome, as opções de senha, o papel de parede e os arquivos de exemplo são recriados.</div>
            </section>
          </div>
        </main>
      </div>`;

    const root = body.querySelector('.st');
    const sideScroll = root.querySelector('.st-side-scroll');
    const panesEl = root.querySelector('.st-panes');
    const mainTitle = root.querySelector('.st-main-title');
    const panesObj = {};

    function navLabel(id) {
      for (const g of NAV) { const it = g.items.find((x) => x.id === id); if (it) return it.label; }
      return '';
    }

    function renderSide() {
      let h = '';
      NAV.forEach((g) => {
        if (g.group) h += `<div class="st-side-label">${U.esc(g.group)}</div>`;
        g.items.forEach((it) => {
          h += `<button class="st-nav${st.pane === it.id ? ' on' : ''}" data-pane="${it.id}">
            <span class="row-ico" style="background:${it.bg}">${Icons.sym(it.icon)}</span><span>${U.esc(it.label)}</span>
            ${it.badge ? '<span class="st-nav-badge hidden"></span>' : ''}
          </button>`;
        });
      });
      sideScroll.innerHTML = h;
      syncBadge();
    }

    function syncBadge() {
      const b = sideScroll.querySelector('[data-pane="updates"] .st-nav-badge');
      if (!b) return;
      const has = UpdateManager.state.hasUpdate;
      b.classList.toggle('hidden', !has);
      if (has) b.textContent = '1';
    }

    function renderUserCard() {
      const nm = Store.get('fullName') || 'Usuário';
      root.querySelectorAll('.st-uname').forEach((e) => { e.textContent = nm; });
      root.querySelectorAll('.st-avatar').forEach((e) => {
        e.textContent = U.initials(nm);
        e.style.background = (window.AVATARS || [])[Store.get('avatar') || 0] || 'linear-gradient(135deg,#4da3ff,#0a6aef)';
      });
      const uf = root.querySelector('.user-fullname'); if (uf) uf.textContent = nm;
      const uu = root.querySelector('.user-username'); if (uu) uu.textContent = '@' + (Store.get('username') || 'usuario') + ' · Área de Trabalho privada';
    }

    function renderAppearance() {
      root.querySelectorAll('.theme-preview button').forEach((b) => b.classList.toggle('on', (b.dataset.theme === 'dark') === !!Store.get('dark')));
      const sw = root.querySelector('.swatches');
      sw.innerHTML = Object.entries(ACCENTS).map(([k, a]) => `<button class="swatch${Store.get('accent') === k ? ' on' : ''}" data-accent="${k}" title="${U.esc(a.name)}" aria-label="${U.esc(a.name)}" style="background:linear-gradient(180deg,${a.hi},${a.hex})"></button>`).join('');
    }

    function renderWallpaper() {
      const grid = root.querySelector('.wp-grid');
      const W = window.WALLPAPERS || {};
      grid.innerHTML = Object.entries(W).map(([k, w]) => `<button class="wp-card${Store.get('wallpaper') === k ? ' on' : ''}" data-wp="${k}"><img src="${w.src}" alt="${U.esc(w.name)}"><span class="wp-check">${Icons.sym('check', '', 2.6)}</span><span class="wp-name">${U.esc(w.name)}</span></button>`).join('');
    }

    function dockMax() {
      try { if (window.Desktop && Desktop.dockMaxSize) return Math.max(36, Math.min(68, Desktop.dockMaxSize())); } catch (e) {}
      return 68;
    }
    function dockPct(v, mx) { return U.clamp((v - 36) / Math.max(1, mx - 36) * 100, 0, 100) + '%'; }

    function renderDock() {
      const sl = root.querySelector('[data-pane="dock"] input[type="range"]');
      const mx = dockMax();
      sl.max = mx;
      const v = Math.min(Store.get('dockSize') || 50, mx);
      sl.value = v;
      sl.style.setProperty('--p', dockPct(v, mx));
      root.querySelector('.dock-size-val').textContent = v + ' px';
      root.querySelectorAll('[data-sw]').forEach((b) => b.setAttribute('aria-checked', Store.get(b.dataset.sw) ? 'true' : 'false'));
    }

    function renderUserPane() {
      const sw = root.querySelector('.avatar-swatches');
      const A = window.AVATARS || [];
      sw.innerHTML = A.map((g, i) => `<button class="swatch${(Store.get('avatar') || 0) === i ? ' on' : ''}" data-avatar="${i}" aria-label="Foto ${i + 1}" style="background:${g}"></button>`).join('');
      const enabled = !!Store.get('passwordEnabled');
      const choice = root.querySelector('.password-choice'); if (choice) choice.textContent = enabled ? 'sim' : 'não';
      const swPassword = root.querySelector('[data-sw="passwordEnabled"]'); if (swPassword) swPassword.setAttribute('aria-checked', enabled ? 'true' : 'false');
      const title = root.querySelector('.password-action-title'); if (title) title.textContent = enabled ? 'Alterar senha…' : 'Definir senha…';
      const sub = root.querySelector('.password-action-sub'); if (sub) sub.textContent = enabled ? 'Usada para desbloquear o Mamute' : 'Mínimo de 4 caracteres';
    }

    function renderStorage() {
      const d = Native.deviceInfo() || {};
      const total = d.deviceTotal || 0, free = d.deviceFree || 0, used = Math.max(0, total - free);
      const pct = total ? Math.round(used / total * 100) : 0;
      const bar = (k, v, p, color) => `<div class="bar-row"><div class="bl-top"><span class="k">${U.esc(k)}</span><span class="v">${U.esc(v)}</span></div><div class="bl-bar"><div class="bl-fill" style="width:${U.clamp(p, 0, 100).toFixed(1)}%;${color ? 'background:' + color : ''}"></div></div></div>`;
      const dev = [];
      dev.push(bar('Aparelho inteiro', `${U.fmtBytes(used)} usados de ${U.fmtBytes(total)}`, pct, 'linear-gradient(90deg,#0a84ff,#409cff)'));
      dev.push(bar('Dados do Mamute (app)', U.fmtBytes(d.appData || 0), total ? (d.appData || 0) / total * 100 : 0, 'linear-gradient(90deg,#30d158,#5cdc7b)'));
      dev.push(bar('Dados do simulador', U.fmtBytes(d.sandbox || 0), total ? (d.sandbox || 0) / total * 100 : 0, 'linear-gradient(90deg,#bf5af2,#d48bfa)'));
      root.querySelector('.device-bars').innerHTML = dev.join('');

      const home = FS.home();
      const folders = ['Área de Trabalho', 'Documentos', 'Downloads', 'Imagens', 'Música', 'Filmes', 'Library'];
      const rows = folders.map((f) => {
        const p = FS.join(home, f);
        const r = FS.usage(p);
        return { name: FS.localize(f), size: (r && r.ok ? r.size : 0) };
      });
      const sum = rows.reduce((a, r) => a + r.size, 0);
      const colors = ['#0a84ff', '#ff9f0a', '#30d158', '#bf5af2', '#ff375f', '#5e5ce6', '#64d2ff'];
      let h = rows.map((r, i) => bar(r.name, U.fmtBytes(r.size), sum ? r.size / sum * 100 : 0, `linear-gradient(90deg,${colors[i % colors.length]},${colors[i % colors.length]}cc)`)).join('');
      h += bar('Total usado pelo Mamute', U.fmtBytes(sum), 100, 'linear-gradient(90deg,#8e8e93,#aeaeb2)');
      root.querySelector('.home-bars').innerHTML = h;
    }

    function renderDevice() {
      const d = Native.deviceInfo() || {};
      const gb = (n) => (Number(n) > 0 ? (Number(n) / 1073741824).toFixed(Number(n) >= 10737418240 ? 0 : 1).replace('.', ',') + ' GB' : '—');
      const gb1 = (n) => (Number(n) > 0 ? (Number(n) / 1073741824).toFixed(1).replace('.', ',') + ' GB' : '—');
      const mb = (n) => (Number(n) > 0 ? (Number(n) >= 1073741824 ? gb1(n) : Math.round(Number(n) / 1048576) + ' MB') : '—');
      const batt = Number(d.batteryLevel);
      const items = [
        ['Modelo', d.model || '—'], ['Fabricante', d.manufacturer || '—'],
        ['Android', (d.android || '—') + (d.sdk ? ' (API ' + d.sdk + ')' : '')], ['Patch de segurança', d.patch || '—'],
        ['Kernel', d.kernel || '—'], ['Núcleos', d.cores ? d.cores + ' núcleos' : '—'],
        ['Memória RAM', d.ramTotal ? gb1(d.ramTotal) + ' no total' : '—'], ['RAM disponível', d.ramAvail ? gb1(d.ramAvail) : '—'],
        ['Armazenamento', d.deviceTotal ? gb(d.deviceTotal) + ' no total' : '—'], ['Espaço livre', d.deviceFree ? gb(d.deviceFree) : '—'],
        ['Bateria', Number.isFinite(batt) && batt >= 0 ? Math.round(batt) + '%' + (d.batteryCharging ? ' (carregando)' : '') + (d.batteryTemp ? ' · ' + Number(d.batteryTemp).toFixed(1).replace('.', ',') + ' °C' : '') : '—'],
        ['Arquitetura', d.abi || '—'],
        ['Tela', d.screenW ? d.screenW + ' × ' + d.screenH + ' px · ' + (d.densityDpi || '—') + ' dpi' : '—'],
        ['WebView', String(d.webview || '—').replace(/^Mozilla\/5\.0 \(Linux; Android [^)]*\) /, '').slice(0, 42)],
        ['Uptime', d.uptime ? Math.floor(d.uptime / 3600000) + ' h ' + Math.floor((d.uptime % 3600000) / 60000) + ' min' : '—'],
        ['Idioma', d.locale || '—'],
      ];
      const grid = root.querySelector('.device-info');
      if (grid) grid.innerHTML = items.map(([k, v]) => `<div class="dev-kv"><span>${U.esc(k)}</span><b>${U.esc(String(v))}</b></div>`).join('');
      const pathEl = root.querySelector('.dev-path');
      if (pathEl) {
        const p = d.mamutePath || '/Mamute OS';
        pathEl.innerHTML = `<div class="dev-pathrow">${Icons.sym('folder')}<div><b>${U.esc(p)}</b><small>${d.external ? 'No armazenamento externo do app (Android/data) — apagada com o app' : 'No armazenamento interno do app'}</small></div></div>
          <div class="dev-pathstats"><span><b>${mb(d.mamuteSize)}</b> usados na pasta</span><span><b>${StoreApps.installed().length}</b> app(s) instalado(s)</span><span><b>${mb(d.sandbox)}</b> em arquivos do simulador</span></div>`;
      }
    }

    function renderAI() {
      const el = root.querySelector('.ai-status');
      if (!el) return;
      const names = { demo: 'Demo (sem chave)', openai: 'OpenAI', gemini: 'Google Gemini', openrouter: 'OpenRouter', anthropic: 'Anthropic', custom: 'Local / compatível com OpenAI' };
      const modes = { dry: 'Dry-run', background: 'Background', drive: 'Drive', guide: 'Guide' };
      const prov = Store.get('aiProvider') || 'demo';
      const key = Store.get('aiKey') || '';
      const masked = key ? (key.length <= 8 ? '••••' : key.slice(0, 3) + '••••••' + key.slice(-3)) : '';
      el.innerHTML = `<div class="dev-kv"><span>Provedor</span><b>${U.esc(names[prov] || prov)}</b></div>
        <div class="dev-kv"><span>Modelo</span><b>${U.esc(Store.get('aiModel') || (prov === 'demo' ? 'Demo' : '—'))}</b></div>
        <div class="dev-kv"><span>Modo</span><b>${U.esc(modes[Store.get('aiMode') || 'dry'] || 'Dry-run')}</b></div>
        <div class="dev-kv"><span>Chave</span><b>${key ? 'Salva neste aparelho · ' + U.esc(masked) : 'Nenhuma chave salva'}</b></div>`;
      root.querySelectorAll('[data-sw]').forEach((b) => b.setAttribute('aria-checked', Store.get(b.dataset.sw) ? 'true' : 'false'));
    }

    function selectPane(id) {
      if (!navLabel(id)) id = 'appearance';
      st.pane = id;
      root.querySelectorAll('.st-pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === id));
      sideScroll.querySelectorAll('.st-nav').forEach((b) => b.classList.toggle('on', b.dataset.pane === id));
      mainTitle.textContent = navLabel(id);
      root.classList.add('nav-open');
      panesEl.scrollTop = 0;
      if (id === 'storage') renderStorage();
      if (id === 'device') renderDevice();
      if (id === 'ai') renderAI();
      if (id === 'updates') UpdateManager.check(true) && null;
      WM.setTitle(win, 'Ajustes Mamute');
    }

    /* ------------------------------------------------------------ events */
    sideScroll.addEventListener('click', (e) => {
      const b = e.target.closest('.st-nav');
      if (b) { selectPane(b.dataset.pane); U.haptic(6); }
    });
    root.querySelector('.st-back').addEventListener('click', () => { root.classList.remove('nav-open'); });

    panesEl.addEventListener('click', (e) => {
      const th = e.target.closest('.theme-preview button');
      if (th) { Store.set('dark', th.dataset.theme === 'dark'); return; }
      const ac = e.target.closest('.swatch[data-accent]');
      if (ac) { Store.set('accent', ac.dataset.accent); U.haptic(8); return; }
      const av = e.target.closest('.swatch[data-avatar]');
      if (av) { Store.set('avatar', Number(av.dataset.avatar)); U.haptic(8); return; }
      const wp = e.target.closest('.wp-card');
      if (wp) { Store.set('wallpaper', wp.dataset.wp); U.haptic(8); UI.toast('Papel de parede alterado'); return; }
      const sw = e.target.closest('[data-sw]');
      if (sw) {
        const k = sw.dataset.sw;
        if (k === 'passwordEnabled' && !Store.get(k)) {
          UI.sheet({ title: 'Definir senha', message: 'Digite uma senha de bloqueio (mínimo 4 caracteres).', input: true, value: '', placeholder: 'Nova senha', confirmLabel: 'Ativar senha', type: 'password', maxlength: 32 }).then((v) => {
            if (v == null) return;
            const p = String(v); if (p.length < 4) { UI.toast('A senha precisa de pelo menos 4 caracteres'); return; }
            Store.setMany({ password: p, passwordEnabled: true }); UI.toast('Senha ativada');
          });
          return;
        }
        const v = !Store.get(k); Store.set(k, v); sw.setAttribute('aria-checked', v ? 'true' : 'false');
        if (k === 'passwordEnabled') renderUserPane();
        return;
      }
      const act = e.target.closest('[data-act]');
      if (act) {
        const a = act.dataset.act;
        if (a === 'edit-name') {
          UI.sheet({ title: 'Editar nome', message: 'Esse nome aparece na tela de bloqueio e nos Ajustes.', input: true, value: Store.get('fullName') || '', placeholder: 'Seu nome', confirmLabel: 'Salvar', maxlength: 32 }).then((v) => {
            if (v == null) return;
            const nm = String(v).trim();
            if (!nm) { UI.toast('Digite um nome'); return; }
            Store.set('fullName', nm);
            UI.toast('Nome atualizado');
          });
        } else if (a === 'change-pass') {
          UI.sheet({ title: 'Alterar senha', message: 'Digite a nova senha de bloqueio (mínimo 4 caracteres).', input: true, value: '', placeholder: 'Nova senha', confirmLabel: 'Salvar', type: 'password', maxlength: 32 }).then((v) => {
            if (v == null) return;
            const p = String(v);
            if (p.length < 4) { UI.toast('A senha precisa de pelo menos 4 caracteres'); return; }
            Store.setMany({ password: p, passwordEnabled: true });
            UI.toast('Senha ativada');
          });
        } else if (a === 'lock-now') {
          if (UI.lock) UI.lock();
        } else if (a === 'reopen-setup') {
          if (window.Setup) Setup.open({ reopen: true, onDone: () => { renderDevice(); renderAI(); UI.toast('Configuração atualizada', 1600); } });
        } else if (a === 'open-mamute-folder') {
          WM.open('finder', { path: '/' });
        } else if (a === 'open-freefall') {
          WM.open('freefall');
        } else if (a === 'clear-key') {
          UI.sheet({ title: 'Apagar a chave de API?', message: 'A chave guardada neste aparelho será removida. O Freefall volta ao modo Demo até você colar outra chave.', confirmLabel: 'Apagar chave', danger: true }).then((ok) => {
            if (!ok) return;
            Store.setMany({ aiKey: '', aiConsent: false }); Store.save(); renderAI(); UI.toast('Chave apagada deste aparelho', 1800);
          });
        } else if (a === 'wipe') {
          UI.sheet({ title: 'Apagar todos os dados?', message: 'Todos os arquivos, notas, eventos e ajustes do Mamute serão apagados deste aparelho. O app volta ao estado de fábrica.', confirmLabel: 'Apagar tudo', danger: true }).then((ok) => {
            if (!ok) return;
            try {
              const home = FS.home();
              (StoreApps.installed() || []).forEach((m) => { try { FS.rm(StoreApps.appDir(m.id)); FS.rm(StoreApps.dataDir(m.id)); } catch (e) {} });
              ['Área de Trabalho', 'Documentos', 'Downloads', 'Imagens', 'Música', 'Filmes', 'Library', 'Public', '.Trash'].forEach((d) => FS.rm(FS.join(home, d)));
            } catch (e) {}
            Store.reset();
            try { Store.save(); } catch (e) {}
            location.reload();
          });
        }
      }
    });

    panesEl.addEventListener('input', (e) => {
      if (e.target.matches('[data-pane="dock"] input[type="range"]')) {
        const v = Number(e.target.value);
        e.target.style.setProperty('--p', dockPct(v, Number(e.target.max) || 68));
        root.querySelector('.dock-size-val').textContent = v + ' px';
        Store.set('dockSize', v);
      }
    });

    /* ------------------------------------------------------------ pane hosts */
    const aboutHost = root.querySelector('.about-host');
    const updateHost = root.querySelector('.update-host');
    panes.about = AboutPane.mount(aboutHost);
    panes.updates = UpdatePane.mount(updateHost);

    const offStore = Bus.on('store', (d) => {
      if (!d) return;
      if (d.key === 'dark' || d.key === 'accent') renderAppearance();
      if (d.key === 'wallpaper') renderWallpaper();
      if (d.key === 'dockSize' || d.key === 'dockMag') renderDock();
      if (d.key === 'fullName' || d.key === 'username' || d.key === 'avatar') { renderUserCard(); renderUserPane(); }
      if (d.key === 'password' || d.key === 'passwordEnabled') renderUserPane();
      if (d.key === 'aiProvider' || d.key === 'aiModel' || d.key === 'aiKey' || d.key === 'aiMode' || d.key === 'driveAllowed') { if (st.pane === 'ai') renderAI(); }
      if (d.key === 'fullName' || d.key === 'username' || d.key === 'avatar') { if (st.pane === 'device') renderDevice(); }
    });
    const offApps = Bus.on('apps', () => { if (st.pane === 'device' || st.pane === 'ai') renderDevice(); });
    const offUpdate = UpdateManager.subscribe(() => syncBadge());

    renderSide();
    renderUserCard();
    renderAppearance();
    renderWallpaper();
    renderDock();
    renderUserPane();
    renderStorage();
    renderDevice();
    renderAI();
    selectPane(st.pane);
    // Wide layout shows both columns: the nav-open class only matters in narrow windows.
    if (win.rect && win.rect.w >= 560) root.classList.add('nav-open');

    return {
      selectPane,
      onReopen(o) {
        if (o && o.pane) selectPane(o.pane);
        renderStorage();
        renderDevice();
        renderAI();
      },
      onResize() {
        if ((win.el.clientWidth || win.rect.w) >= 560) root.classList.add('nav-open');
      },
      onClose() {
        offStore(); offUpdate(); offApps();
        panes.about.destroy(); panes.updates.destroy();
        return true;
      },
      onBack() {
        if (win.narrow && root.classList.contains('nav-open')) { root.classList.remove('nav-open'); return true; }
        return false;
      },
    };
  }

  registerApp({
    id: 'settings', name: 'Ajustes Mamute', icon: 'settings', w: 0.97, h: 0.94, minW: 320, minH: 400, top: 0.22,
    menus(win) {
      return [{ title: 'Janela', items: [
        { label: 'Sobre o Mamute', icon: 'info', action: () => { const i = win.inst; if (i && i.selectPane) i.selectPane('about'); } },
        { label: 'Atualizações Mamute', icon: 'downloadCircle', action: () => { const i = win.inst; if (i && i.selectPane) i.selectPane('updates'); } },
        { sep: true },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount,
  });
})();
