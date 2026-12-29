/* ==========================================================================
   Mamute OS — setup.js
   Configuração inicial obrigatória (primeira abertura). Também pode ser
   reaberta pelos Ajustes. Passos: boas-vindas, perfil, visual, senha e
   privacidade. Nada é enviado para a rede.
   ========================================================================== */
const Setup = (() => {
  const STEPS = ['Boas-vindas', 'Seu perfil', 'Visual', 'Senha', 'Privacidade'];
  const AV = [
    'linear-gradient(135deg,#5ac8fa,#0a84ff)',
    'linear-gradient(135deg,#bf5af2,#5e5ce6)',
    'linear-gradient(135deg,#ff6482,#ff2d55)',
    'linear-gradient(135deg,#ffb340,#ff6b00)',
    'linear-gradient(135deg,#5cdc7b,#1f9d3f)',
    'linear-gradient(135deg,#98989d,#48484a)',
  ];
  const ACC = [
    ['blue', '#0A84FF'], ['purple', '#BF5AF2'], ['pink', '#FF375F'], ['red', '#FF453A'],
    ['orange', '#FF9F0A'], ['yellow', '#FFD60A'], ['green', '#30D158'], ['graphite', '#8E8E93'],
  ];
  /* v2.2.0 — temas com prévia ao vivo: Claro/Escuro, Futuro, Mamute e os inspirados no Linux (Mint, Zorin e Cutefish Mamute). */
  const THEMES = [
    ['light', 'Claro', 'Cutefish', { skin: 'classic', dark: false, accent: 'blue', wall: 'cutefish' }],
    ['dark', 'Escuro', 'Noite', { skin: 'classic', dark: true, accent: 'blue', wall: 'futuro' }],
    ['mint', 'Mint', 'Mint Mamute', { skin: 'mint', dark: false, accent: 'blue', wall: 'mint' }],
    ['zorin', 'Zorin', 'Zorin Mamute', { skin: 'zorin', dark: true, accent: 'blue', wall: 'zorin' }],
    ['cutefish', 'Cutefish', 'Cutefish Mamute', { skin: 'cutefish', dark: false, accent: 'blue', wall: 'cutefish' }],
    ['futuro', 'Futuro', 'Mamute', { skin: 'futuro', dark: true, accent: 'blue', wall: 'futuro' }],
    ['mamute', 'Mamute', 'Âmbar', { skin: 'mamute', dark: false, accent: 'blue', wall: 'mar' }],
  ];
  const TH = {}; THEMES.forEach((t) => { TH[t[0]] = t[3]; });
  let step = 0;
  let draft = null;
  let opts = {};
  let el = null;
  const q = (s) => el && el.querySelector(s);

  function defaults() {
    const hasPass = !!Store.get('passwordEnabled');
    const curSkin = Store.get('skin') || 'classic';
    const theme = (curSkin !== 'classic' && TH[curSkin]) ? curSkin : (Store.get('dark') ? 'dark' : 'light');
    return {
      fullName: Store.get('fullName') && Store.get('fullName') !== 'Usuário' ? Store.get('fullName') : '',
      username: Store.get('username') || 'usuario',
      avatar: Number(Store.get('avatar')) || 0,
      theme,
      skin: TH[theme].skin,
      dark: TH[theme].dark,
      wallpaper: Store.get('wallpaper') || 'futuro',
      accent: Store.get('accent') || 'blue',
      passwordEnabled: opts.reopen ? hasPass : false,
      keepPassword: hasPass,
      password: '',
      password2: '',
      privacy1: !!opts.reopen,
      privacy2: !!opts.reopen,
    };
  }

  function esc(s) { return U.esc(String(s == null ? '' : s)); }

  function open(o = {}) {
    opts = o;
    el = document.getElementById('setup');
    if (!el) return;
    step = Math.max(0, Math.min(STEPS.length - 1, Number(o.step) || 0));
    draft = defaults();
    el.classList.remove('hidden');
    document.documentElement.classList.add('setup-open');
    render();
    if (window.WM) WM.syncBack();
  }

  function close() {
    if (!el) return;
    el.classList.add('hidden');
    el.innerHTML = '';
    document.documentElement.classList.remove('setup-open');
    const done = opts.onDone;
    opts = {};
    if (window.WM) WM.syncBack();
    if (typeof done === 'function') done();
  }

  function readStep() {
    if (!el) return;
    if (step === 1) {
      draft.fullName = (q('#su-name').value || '').trim();
      draft.username = (q('#su-user').value || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '') || 'usuario';
      const av = q('.su-av.on');
      if (av) draft.avatar = Number(av.dataset.av) || 0;
    } else if (step === 2) {
      const th = q('.su-theme.on');
      if (th && TH[th.dataset.theme]) { draft.theme = th.dataset.theme; draft.skin = TH[draft.theme].skin; draft.dark = TH[draft.theme].dark; }
      const wp = q('.su-wall.on');
      if (wp) draft.wallpaper = wp.dataset.wall;
      const ac = q('.su-acc.on');
      if (ac) draft.accent = ac.dataset.acc;
    } else if (step === 3) {
      const pw = q('.su-pass-choice.on');
      if (pw) draft.passwordEnabled = pw.dataset.pass === 'yes';
      if (draft.passwordEnabled) {
        draft.password = q('#su-pass').value;
        draft.password2 = q('#su-pass2').value;
      }
    } else if (step === 4) {
      draft.privacy1 = q('#su-p1').checked;
      draft.privacy2 = q('#su-p2').checked;
    }
  }

  function validate() {
    const err = q('.su-error');
    const show = (m) => { if (err) { err.textContent = m; err.classList.remove('hidden'); } U.haptic(30); };
    if (err) { err.textContent = ''; err.classList.add('hidden'); }
    if (step === 1) {
      if (!draft.fullName) { show('Digite seu nome para continuar.'); return false; }
      if (draft.fullName.length > 40) { show('Use um nome com até 40 letras.'); return false; }
    } else if (step === 3 && draft.passwordEnabled) {
      if (!draft.password && draft.keepPassword) return true;
      if (draft.password.length < 4) { show('A senha precisa ter pelo menos 4 caracteres.'); return false; }
      if (draft.password !== draft.password2) { show('As duas senhas não são iguais.'); return false; }
    } else if (step === 4) {
      if (!draft.privacy1 || !draft.privacy2) { show('Marque as duas caixas de privacidade para concluir.'); return false; }
    }
    return true;
  }

  function next() {
    readStep();
    if (!validate()) return;
    U.haptic(8);
    if (step < STEPS.length - 1) { step++; render(); return; }
    finish();
  }

  function back() {
    readStep();
    if (step > 0) { step--; render(); }
  }

  function finish() {
    const username = draft.username || 'usuario';
    const patch = {
      setupDone: true,
      firstBoot: false,
      fullName: draft.fullName || 'Usuário',
      username,
      avatar: draft.avatar,
      dark: draft.dark,
      skin: (TH[draft.theme] || TH.light).skin,
      dark: !!(TH[draft.theme] || TH.light).dark,
      wallpaper: draft.wallpaper,
      accent: draft.accent,
      passwordEnabled: !!draft.passwordEnabled,
    };
    if (draft.passwordEnabled && draft.password) patch.password = draft.password;
    if (!draft.passwordEnabled) patch.password = '';
    try {
      const d = Native.deviceInfo() || {};
      if (d.model) { patch.macName = d.model; patch.macModel = d.model; }
    } catch (e) {}
    Store.setMany(patch);
    Store.save();
    FS.seed();
    if (window.Desktop && Desktop.renderDesktopIcons) Desktop.renderDesktopIcons();
    if (window.Desktop && Desktop.renderWidgets) Desktop.renderWidgets();
    UI.toast('Mamute OS configurado', 1800);
    close();
  }

  function stepBody() {
    if (step === 0) {
      return `<div class="su-hero">
          <div class="su-logo">${Icons.mammoth()}</div>
          <span class="su-eyebrow">Mamute OS ${(function(){try{return (Native.appInfo()||{}).versionName||'2.5.2';}catch(e){return '2.5.2';}})()}</span>
          <h1>Bem-vindo ao seu computador de bolso</h1>
          <p>O Mamute OS roda inteiro dentro do seu celular. Arquivos, notas, fotos e ajustes ficam só neste aparelho, dentro da pasta <b>Mamute OS</b>.</p>
          <div class="su-feats">
            <span>${Icons.sym('folder')}Pasta Mamute OS</span>
            <span>${Icons.sym('store')}Loja Mamute</span>
            <span>${Icons.sym('sparkles')}Freefall Mamute</span>
            <span>${Icons.sym('terminal')}Terminal funcional</span>
            <span>${Icons.app('linux')}Linux real dentro do Android</span>
          </div>
        </div>`;
    }
    if (step === 1) {
      return `<div class="su-head"><span class="su-eyebrow">Passo 2 de 5</span><h2>Como podemos te chamar?</h2><p>Esse nome aparece na tela de bloqueio, nos Ajustes e nos arquivos.</p></div>
        <div class="su-form">
          <label class="su-label" for="su-name">Seu nome</label>
          <input id="su-name" class="su-input" type="text" maxlength="40" autocomplete="off" placeholder="Ex.: Ana" value="${esc(draft.fullName)}">
          <label class="su-label" for="su-user">Nome curto da conta (pasta em Usuários)</label>
          <input id="su-user" class="su-input" type="text" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="usuario" value="${esc(draft.username)}">
          <div class="su-label">Cor do avatar</div>
          <div class="su-avs">${AV.map((c, i) => `<button type="button" class="su-av${i === draft.avatar ? ' on' : ''}" data-av="${i}" style="background:${c}" aria-label="Avatar ${i + 1}">${esc((draft.fullName || 'U').slice(0, 1).toUpperCase())}</button>`).join('')}</div>
        </div>`;
    }
    if (step === 2) {
      const theme = TH[draft.theme] ? draft.theme : 'light';
      const d = TH[theme];
      const wpick = WALLPAPERS[draft.wallpaper] || WALLPAPERS[d.wall] || WALLPAPERS.futuro || Object.values(WALLPAPERS)[0];
      const walls = Object.entries(WALLPAPERS).map(([id, w]) => `<button type="button" class="su-wall${id === draft.wallpaper ? ' on' : ''}" data-wall="${id}" style="background-image:url('${w.src}')"><span>${esc(w.name)}</span></button>`).join('');
      const themes = THEMES.map(([id, label, sub]) => `<button type="button" class="su-theme${id === theme ? ' on' : ''}" data-theme="${id}"><i class="su-mini ${id === 'light' || id === 'dark' ? id : id}"></i><span>${esc(label)}</span><small>${esc(sub)}</small></button>`).join('');
      return `<div class="su-head"><span class="su-eyebrow">Passo 3 de 5</span><h2>Escolha o visual</h2><p>Prévia ao vivo: toque em um tema e veja o Mamute OS mudar na hora. Dá para trocar tudo depois em Ajustes Mamute.</p></div>
        <div class="su-visual">
          <div class="su-prev" data-pv="${esc(theme)}" style="background-image:url('${wpick.src}')" aria-label="Prévia do tema ${esc(theme)}">
            <div class="su-prev-bar"><i></i><i></i><i></i><i></i></div>
            <div class="su-prev-win"><b></b><span></span><span></span></div>
            <div class="su-prev-dock"><i></i><i></i><i></i><i></i></div>
          </div>
          <div class="su-themes">${themes}</div>
          <div class="su-walls">${walls}</div>
          <div class="su-accs">${ACC.map(([id, c]) => `<button type="button" class="su-acc${id === draft.accent ? ' on' : ''}" data-acc="${id}" style="--c:${c}" aria-label="Cor ${id}"></button>`).join('')}</div>
        </div>`;
    }
    if (step === 3) {
      const hasPass = !!Store.get('passwordEnabled');
      return `<div class="su-head"><span class="su-eyebrow">Passo 4 de 5</span><h2>Proteger o Mamute OS</h2><p>Por padrão o Mamute OS abre sem senha. Você escolhe se quer usar uma.</p></div>
        <div class="su-passes">
          <button type="button" class="su-pass-choice${!draft.passwordEnabled ? ' on' : ''}" data-pass="no"><b>Abrir sem senha</b><small>Mais prático. O acesso continua só seu porque o app fica no seu celular.</small></button>
          <button type="button" class="su-pass-choice${draft.passwordEnabled ? ' on' : ''}" data-pass="yes"><b>Usar senha</b><small>Pede a senha ao ligar e ao bloquear a tela.${hasPass ? ' Deixe os campos vazios para manter a senha atual.' : ''}</small></button>
        </div>
        <div class="su-pass-fields${draft.passwordEnabled ? '' : ' hidden'}">
          <label class="su-label" for="su-pass">Senha (mínimo 4 caracteres)</label>
          <input id="su-pass" class="su-input" type="password" autocomplete="new-password" placeholder="${hasPass && draft.keepPassword ? 'Manter senha atual' : 'Crie uma senha'}">
          <label class="su-label" for="su-pass2">Repita a senha</label>
          <input id="su-pass2" class="su-input" type="password" autocomplete="new-password" placeholder="Repita a senha">
        </div>`;
    }
    return `<div class="su-head"><span class="su-eyebrow">Passo 5 de 5</span><h2>Privacidade de verdade</h2><p>O Mamute OS não tem contas, anúncios nem telemetria. Alguns recursos só funcionam com a sua permissão.</p></div>
      <div class="su-privacy">
        <label class="su-check"><input id="su-p1" type="checkbox"${draft.privacy1 ? ' checked' : ''}><span><b>Meus arquivos ficam só neste aparelho.</b> Tudo é guardado dentro da pasta <b>Mamute OS</b>, no espaço do próprio app. Ao desinstalar o Mamute OS, essa pasta é apagada junto.</span></label>
        <label class="su-check"><input id="su-p2" type="checkbox"${draft.privacy2 ? ' checked' : ''}><span><b>Entendo quando algo sai do aparelho.</b> O ditado usa o serviço de voz do Android (que pode ser remoto), a IA Freefall envia seus pedidos ao provedor que você escolher, links abrem no navegador (Chrome/Firefox) e a atualização baixa o APK do GitHub.</span></label>
      </div>
      <div class="su-note">${Icons.sym('lock')} Sem chaves de API embutidas. Nenhum dado é enviado enquanto você não usar esses recursos.</div>`;
  }

  function render() {
    if (!el) return;
    const last = step === STEPS.length - 1;
    el.innerHTML = `<div class="su-bg"></div>
      <div class="su-top">
        <div class="su-brand"><span class="su-brand-ico">${Icons.mammoth()}</span><span>Mamute OS</span></div>
        <div class="su-dots" aria-label="Passo ${step + 1} de ${STEPS.length}">${STEPS.map((s, i) => `<i class="${i === step ? 'on' : i < step ? 'done' : ''}"></i>`).join('')}</div>
        <span class="su-stepname">${STEPS[step]}</span>
      </div>
      <div class="su-card" role="dialog" aria-modal="true" aria-label="Configuração inicial do Mamute OS">
        <div class="su-body">${stepBody()}</div>
        <div class="su-error hidden" role="alert"></div>
        <footer class="su-foot">
          ${step > 0 ? `<button type="button" class="btn su-back">Voltar</button>` : '<span></span>'}
          <span class="su-hint">${last ? 'Tudo fica salvo neste aparelho.' : 'A configuração inicial não pode ser pulada.'}</span>
          <button type="button" class="btn primary su-next">${last ? 'Concluir e entrar' : 'Continuar'}</button>
        </footer>
      </div>`;
    // events
    el.querySelector('.su-back') && (el.querySelector('.su-back').onclick = back);
    el.querySelector('.su-next').onclick = next;
    el.querySelectorAll('.su-av').forEach((b) => b.onclick = () => {
      draft.fullName = (q('#su-name').value || '').trim();
      draft.username = (q('#su-user').value || '').trim().toLowerCase();
      draft.avatar = Number(b.dataset.av);
      render();
    });
    el.querySelectorAll('.su-theme').forEach((b) => b.onclick = () => { readStep(); const id = b.dataset.theme; if (!TH[id]) return; draft.theme = id; draft.skin = TH[id].skin; draft.dark = TH[id].dark; draft.accent = TH[id].accent; draft.wallpaper = TH[id].wall; render(); });
    el.querySelectorAll('.su-wall').forEach((b) => b.onclick = () => { readStep(); draft.wallpaper = b.dataset.wall; render(); });
    el.querySelectorAll('.su-acc').forEach((b) => b.onclick = () => { readStep(); draft.accent = b.dataset.acc; render(); });
    el.querySelectorAll('.su-pass-choice').forEach((b) => b.onclick = () => { readStep(); draft.passwordEnabled = b.dataset.pass === 'yes'; render(); });
    const name = q('#su-name');
    if (name) {
      name.addEventListener('input', () => {
        const u = q('#su-user');
        if (u && (!u.dataset.touched)) u.value = name.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9._-]+/g, '').slice(0, 24);
        el.querySelectorAll('.su-av').forEach((b) => { b.textContent = (name.value.trim() || 'U').slice(0, 1).toUpperCase(); });
      });
    }
    const user = q('#su-user');
    if (user) user.addEventListener('input', () => { user.dataset.touched = '1'; });
    if (name) setTimeout(() => { try { name.focus(); } catch (e) {} }, 80);
  }

  return { open, close, get active() { return !!(el && !el.classList.contains('hidden')); }, STEPS };
})();
window.Setup = Setup;
