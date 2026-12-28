/* ==========================================================================
   Mamute — apps/about.js
   "Sobre o Mamute": painel bonito com ilustração do computador, dados editáveis
   (lápis), gráfico de armazenamento e relatório do sistema.
   Também registra o app "Sobre o Mamute" (janela própria).
   ========================================================================== */
(() => {
  const MAC_SVG = `
  <svg viewBox="0 0 340 212" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="ab-lid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45454c"/><stop offset="1" stop-color="#161618"/></linearGradient>
      <linearGradient id="ab-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16225c"/><stop offset=".42" stop-color="#4f34c9"/><stop offset=".72" stop-color="#b53f9e"/><stop offset="1" stop-color="#ff8a4c"/></linearGradient>
      <linearGradient id="ab-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e2e7"/><stop offset=".55" stop-color="#adadb6"/><stop offset="1" stop-color="#7c7c86"/></linearGradient>
      <linearGradient id="ab-gloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="ab-clip"><rect x="38" y="18" width="264" height="162" rx="7"/></clipPath>
    </defs>
    <rect x="24" y="6" width="292" height="186" rx="16" fill="url(#ab-lid)"/>
    <rect x="24.5" y="6.5" width="291" height="185" rx="15.5" fill="none" stroke="rgba(255,255,255,.2)"/>
    <rect x="38" y="18" width="264" height="162" rx="7" fill="url(#ab-screen)"/>
    <g clip-path="url(#ab-clip)">
      <circle cx="252" cy="46" r="30" fill="#ffe27a" opacity=".6"/>
      <path d="M38 150 L110 98 L160 132 L214 86 L302 150 V180 H38 Z" fill="#1b1035" opacity=".5"/>
      <path d="M38 168 L96 130 L150 160 L220 118 L302 168 V180 H38 Z" fill="#120b26" opacity=".78"/>
      <g transform="translate(136.7 40) scale(3.1)" fill="#fff" opacity=".94" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,.38))">${Icons.mammothShapes('#ffffff')}</g>
      <rect x="108" y="156" width="124" height="22" rx="7" fill="rgba(255,255,255,.2)"/>
      <rect x="117" y="160" width="14" height="14" rx="4" fill="#4da3ff"/>
      <rect x="136" y="160" width="14" height="14" rx="4" fill="#f4f4f7"/>
      <rect x="155" y="160" width="14" height="14" rx="4" fill="#ffd60a"/>
      <rect x="174" y="160" width="14" height="14" rx="4" fill="#ff5c8a"/>
      <rect x="193" y="160" width="14" height="14" rx="4" fill="#4cd964"/>
      <rect x="212" y="160" width="14" height="14" rx="4" fill="#ff9f0a"/>
      <rect x="38" y="18" width="264" height="162" fill="url(#ab-gloss)"/>
    </g>
    <rect x="155" y="20" width="30" height="7" rx="3.5" fill="#0c0c0e"/>
    <path d="M6 199 C6 193 12 190 22 190 H318 C328 190 334 193 334 199 C334 204 328 206 318 206 H22 C12 206 6 204 6 199 Z" fill="url(#ab-base)"/>
    <path d="M144 190 H196 C196 194 190 196 170 196 C150 196 144 194 144 190 Z" fill="#6c6c76" opacity=".85"/>
  </svg>`;

  const SEGS = [
    { k: 'Aplicativos', c: '#0a84ff', p: 18 },
    { k: 'Fotos', c: '#30d158', p: 10 },
    { k: 'Documentos', c: '#ff9f0a', p: 3 },
    { k: 'Música', c: '#bf5af2', p: 2 },
    { k: 'Sistema', c: '#ff375f', p: 14 },
    { k: 'Outros', c: '#5e5ce6', p: 4 },
    { k: 'Mídia', c: '#64d2ff', p: 5 },
  ];

  function storageNumbers() {
    const totalGB = parseFloat(String(Store.get('storage')).replace(',', '.')) || 512;
    const segs = SEGS.map((s) => ({ k: s.k, c: s.c, gb: totalGB * s.p / 100 }));
    const used = segs.reduce((a, s) => a + s.gb, 0);
    const free = Math.max(0, totalGB - used);
    let acc = 0;
    const stops = segs.map((s) => { acc += (s.gb / totalGB) * 100; return Math.round(acc * 10) / 10; });
    return { totalGB, segs, used, free, stops, pct: Math.round(used / totalGB * 100) };
  }

  function fmtGB(g) { return (Math.round(g * 10) / 10).toLocaleString('pt-BR') + ' GB'; }

  function sysReport() {
    const d = Native.deviceInfo() || {};
    const a = Native.appInfo() || {};
    const s = storageNumbers();
    const lines = [
      'Mamute — Relatório do Sistema',
      '',
      'Computador Mamute (simulado)',
      '  Nome: ' + (Store.get('macName') || '—'),
      '  Modelo: ' + (Store.get('macModel') || '—'),
      '  Chip: ' + (Store.get('chip') || '—'),
      '  Memória: ' + (Store.get('memory') || '—'),
      '  Armazenamento: ' + fmtGB(s.used) + ' de ' + fmtGB(s.totalGB) + ' usados',
      '  Número de série: ' + (Store.get('serial') || '—'),
      '  Sistema: macOS Sequoia 15.4 (simulado)',
      '',
      'Aplicativo',
      '  Mamute ' + (a.versionName || '1.0.0') + ' (build ' + (a.versionCode || 1) + ')',
      '  Pacote: ' + (a.package || 'br.com.abc.macsim'),
      '  Atualizações: ' + (a.repo || 'f31093268-afk/Mamute-OS-beta'),
      '',
      'Aparelho hospedeiro',
      '  Modelo: ' + (d.model || '—'),
      '  Android: ' + (d.android || '—') + ' (SDK ' + (d.sdk || '—') + ')',
      '  Núcleos: ' + (d.cores || '—') + ' · ABI: ' + (d.abi || '—'),
      '  Memória: ' + U.fmtBytes(d.ramTotal) + ' (livre ' + U.fmtBytes(d.ramAvail) + ')',
      '  Tela: ' + (d.screenW || '—') + '×' + (d.screenH || '—') + ' @' + (d.density || '—') + 'x',
      '  Dados do app: ' + U.fmtBytes(d.appData),
      '  Dados do simulador: ' + U.fmtBytes(d.sandbox),
      '',
      'Privacidade',
      '  Todos os dados ficam somente neste aparelho.',
      '  Nenhuma conta, análise de uso ou armazenamento remoto.',
    ];
    return lines.join('\n');
  }

  function mount(container) {
    const cleanups = [];
    let destroyed = false;

    function editField(key, label, opts = {}) {
      const cur = String(Store.get(key) == null ? '' : Store.get(key));
      UI.sheet({
        title: opts.title || ('Editar ' + label.toLowerCase()),
        message: opts.message || ('Digite o novo valor para ' + label.toLowerCase() + '.'),
        input: true, value: cur, placeholder: opts.placeholder || '', confirmLabel: 'Salvar', maxlength: opts.maxlength || 40,
      }).then((v) => {
        if (v == null) return;
        const val = String(v).trim();
        if (!val) { UI.toast('O valor não pode ficar vazio'); return; }
        Store.set(key, val);
        UI.toast(label + ' atualizado');
      });
    }

    function render() {
      if (destroyed) return;
      const s = storageNumbers();
      const d = Native.deviceInfo() || {};
      const a = Native.appInfo() || {};
      const name = Store.get('macName') || 'Mac';
      const stops = s.stops;
      const styleDonut = `--s1:${stops[0]}%;--s2:${stops[1]}%;--s3:${stops[2]}%;--s4:${stops[3]}%;--s5:${stops[4]}%;--s6:${stops[5]}%;--s7:${stops[6]}%;`;
      const usedStr = fmtGB(s.used) + ' de ' + fmtGB(s.totalGB);
      const screenStr = d.screenW ? `${d.screenW} × ${d.screenH} px · ${d.density}x` : '—';
      const lx = (window.MamuteLinux && MamuteLinux.info) || null;
      const hostStr = d.model ? `${d.model} · Android ${d.android}` : (lx ? `${lx.os || 'Linux'} · kernel ${lx.kernel || ''}` : '—');

      container.innerHTML = `
      <div class="ab">
        <div class="ab-hero">
          <div class="ab-mac">${MAC_SVG}</div>
          <div class="ab-name-row">
            <h2 class="ab-name">${U.esc(name)}</h2>
            <button class="pencil-btn" data-edit="macName" aria-label="Renomear este Mac" title="Renomear este Mac">${Icons.pencil()}</button>
          </div>
          <div class="ab-sub">${U.esc(Store.get('macModel') || '')}</div>
          <div class="ab-chips">
            <span class="chip blue">macOS Sequoia 15.4</span>
            <span class="chip green">${U.esc(Store.get('chip') || 'Mamute Silicon')}</span>
            <span class="chip">${U.esc(Store.get('memory') || '')}</span>
            ${lx ? `<span class="chip green ab-linux-chip">${Icons.sym('terminal')} Mamute OS para Linux</span>` : ''}
          </div>
        </div>

        <div class="group ab-card">
          <div class="row">
            <div class="row-ico purple">${Icons.sym('cpu')}</div>
            <div class="row-main"><div class="row-title">Chip</div></div>
            <div class="row-val">${U.esc(Store.get('chip') || '')}</div>
            <button class="pencil-btn sm" data-edit="chip" aria-label="Editar chip" title="Editar chip">${Icons.pencil()}</button>
          </div>
          <div class="row">
            <div class="row-ico blue">${Icons.sym('memory')}</div>
            <div class="row-main"><div class="row-title">Memória</div></div>
            <div class="row-val">${U.esc(Store.get('memory') || '')}</div>
            <button class="pencil-btn sm" data-edit="memory" aria-label="Editar memória" title="Editar memória">${Icons.pencil()}</button>
          </div>
          <div class="row">
            <div class="row-ico orange">${Icons.sym('restart')}</div>
            <div class="row-main"><div class="row-title">Inicialização</div></div>
            <div class="row-val">macOS Sequoia 15.4</div>
          </div>
        </div>

        <div class="group ab-card">
          <div class="row">
            <div class="row-ico green">${Icons.sym('harddrive')}</div>
            <div class="row-main"><div class="row-title">Armazenamento</div><div class="row-sub">${U.esc(Store.get('storage') || '')} no total</div></div>
            <div class="row-val">${U.esc(usedStr)}</div>
          </div>
          <div class="ab-storage">
            <div class="ab-donut" style="${styleDonut}">
              <div class="ab-donut-center"><span class="n">${s.pct}%</span><span class="l">usado</span></div>
            </div>
            <div class="ab-legend">
              ${s.segs.map((g) => `<div class="lg"><i style="background:${g.c}"></i><span class="k">${g.k}</span><span class="v">${fmtGB(g.gb)}</span></div>`).join('')}
              <div class="lg"><i style="background:var(--card-3)"></i><span class="k">Livre</span><span class="v">${fmtGB(s.free)}</span></div>
            </div>
          </div>
        </div>

        <div class="group ab-card">
          <div class="row">
            <div class="row-ico orange">${Icons.sym('tag')}</div>
            <div class="row-main"><div class="row-title">Número de Série</div></div>
            <div class="row-val" style="font-family:var(--mono);font-size:12px">${U.esc(Store.get('serial') || '')}</div>
            <button class="pencil-btn sm" data-edit="serial" aria-label="Editar número de série" title="Editar número de série">${Icons.pencil()}</button>
          </div>
          <div class="row">
            <div class="row-ico pink">${Icons.sym('desktop')}</div>
            <div class="row-main"><div class="row-title">Modelo</div></div>
            <div class="row-val">${U.esc(Store.get('macModel') || '')}</div>
            <button class="pencil-btn sm" data-edit="macModel" aria-label="Editar modelo" title="Editar modelo">${Icons.pencil()}</button>
          </div>
          <div class="row">
            <div class="row-ico">${Icons.sym('display')}</div>
            <div class="row-main"><div class="row-title">Tela</div></div>
            <div class="row-val">${U.esc(screenStr)}</div>
          </div>
          <div class="row">
            <div class="row-ico blue">${Icons.sym('cpu')}</div>
            <div class="row-main"><div class="row-title">Sistema hospedeiro</div></div>
            <div class="row-val">${U.esc(hostStr)}</div>
          </div>
          ${lx ? `<div class="row ab-linux"><div class="row-ico green">${Icons.sym('terminal')}</div><div class="row-main"><div class="row-title">Mamute OS para Linux</div><div class="row-sub">${U.esc(lx.os || 'Linux')} · kernel ${U.esc(lx.kernel || '')}</div></div><div class="row-val">bash real</div></div>` : ''}
          <div class="row">
            <div class="row-ico purple">${Icons.sym('downloadCircle')}</div>
            <div class="row-main"><div class="row-title">Mamute</div></div>
            <div class="row-val">${U.esc((a.versionName || '1.0.0') + ' (build ' + (a.versionCode || 1) + ')')}</div>
          </div>
        </div>

        <div class="group ab-card ab-credits">
          <div class="row">
            <div class="row-ico green">${Icons.sym('user')}</div>
            <div class="row-main"><div class="row-title">Desenvolvedores</div><div class="row-sub">Mamute OS</div></div>
            <div class="row-val ab-dev">Cauê</div>
          </div>
          <div class="row">
            <div class="row-ico purple">${Icons.sym('sparkles')}</div>
            <div class="row-main"><div class="row-title">Mamute AI</div><div class="row-sub">Freefall</div></div>
            <div class="row-val">Ajudado por (o_o)</div>
          </div>
        </div>
        <div class="ab-actions">
          <button class="btn" data-act="report">${Icons.sym('doc')}Relatório do Sistema…</button>
          <button class="btn primary" data-act="update">${Icons.sym('downloadCircle')}Atualizações Mamute…</button>
        </div>
        <div class="ab-legal">Todos os dados deste Mamute ficam somente neste aparelho.<br>Mamute ${U.esc(a.versionName || '1.0.0')} · br.com.abc.macsim</div>
      </div>`;

      container.querySelectorAll('[data-edit]').forEach((b) => {
        b.addEventListener('click', () => {
          const k = b.dataset.edit;
          U.haptic(8);
          if (k === 'macName') editField('macName', 'Nome do Mac', { title: 'Renomear este Mac', message: 'O nome aparece no Terminal (usuário@nome), na tela de bloqueio e aqui.', placeholder: 'Ex.: MacBook de Ana' });
          else if (k === 'macModel') editField('macModel', 'Modelo', { placeholder: 'Ex.: 14 polegadas, 2024' });
          else if (k === 'chip') editField('chip', 'Chip', { placeholder: 'Ex.: Mamute M4 Pro' });
          else if (k === 'memory') editField('memory', 'Memória', { placeholder: 'Ex.: 16 GB' });
          else if (k === 'serial') editField('serial', 'Número de série', { placeholder: 'Ex.: C02XK7ABCD12', maxlength: 20 });
        });
      });

      const rep = container.querySelector('[data-act="report"]');
      if (rep) rep.addEventListener('click', () => {
        UI.sheet({ title: 'Relatório do Sistema', message: 'Resumo do Mamute e do aparelho hospedeiro.', html: `<div class="ab-report">${U.esc(sysReport())}</div>`, confirmLabel: 'Fechar' });
      });
      const up = container.querySelector('[data-act="update"]');
      if (up) up.addEventListener('click', () => WM.open('update'));

      // keep title in sync for the standalone window
      const w = WM.focused();
      if (w && w.appId === 'about') WM.setTitle(w, 'Sobre o Mamute');
    }

    const onStore = U.debounce(() => render(), 80);
    cleanups.push(Bus.on('store', onStore));
    const onFs = U.debounce(() => render(), 400);
    cleanups.push(Bus.on('fs', onFs));

    render();

    return {
      refresh: render,
      destroy() { destroyed = true; cleanups.forEach((f) => { try { f(); } catch (e) {} }); },
    };
  }

  window.AboutPane = { mount, sysReport };

  registerApp({
    id: 'about', name: 'Sobre o Mamute', icon: 'about', w: 0.96, h: 0.93, maxW: 560, minW: 320, minH: 400, top: 0.2,
    menus(win) {
      return [{ title: 'Janela', items: [
        { label: 'Atualizações Mamute…', icon: 'downloadCircle', action: () => WM.open('update') },
        { sep: true },
        { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) },
      ] }];
    },
    mount(body, win) {
      body.innerHTML = `<div class="app-root" style="display:block;overflow-y:auto;padding:14px 14px 24px;background:var(--win-bg-2)"><div class="ab-host"></div></div>`;
      const pane = AboutPane.mount(body.querySelector('.ab-host'));
      WM.setTitle(win, 'Sobre o Mamute');
      return {
        onClose() { pane.destroy(); return true; },
        onReopen() { pane.refresh(); },
      };
    },
  });
})();
