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
      { id: 'scale', label: 'Escala e Interface', icon: 'expand', bg: 'linear-gradient(180deg,#64d2ff,#0a84ff)' },
      { id: 'dock', label: 'Dock e Área de Trabalho', icon: 'desktop', bg: 'linear-gradient(180deg,#8e8e93,#5a5a60)' },
    ] },
    { group: 'Mamute OS', items: [
      { id: 'browser', label: 'Navegador', icon: 'globe', bg: 'linear-gradient(180deg,#4da3ff,#0a6aef)' },
      { id: 'modes', label: 'Modos e Protetor', icon: 'moon', bg: 'linear-gradient(180deg,#5e5ce6,#3634a3)' },
      { id: 'free', label: 'Consumo Zero', icon: 'heart', bg: 'linear-gradient(180deg,#5ee07a,#1f9d3f)' },
      { id: 'access', label: 'Acessibilidade', icon: 'eye', bg: 'linear-gradient(180deg,#bf7bff,#7d3cff)' },
    ] },
    { group: 'Conta', items: [
      { id: 'user', label: 'Usuário e Senha', icon: 'user', bg: 'linear-gradient(180deg,#bf7bff,#7d3cff)' },
      { id: 'profiles', label: 'Perfis Locais', icon: 'user', bg: 'linear-gradient(180deg,#ff9f0a,#e07b00)' },
    ] },
    { group: 'Sistema', items: [
      { id: 'device', label: 'Aparelho', icon: 'cpu', bg: 'linear-gradient(180deg,#64d2ff,#0a84ff)' },
      { id: 'power', label: 'Energia e Foco', icon: 'cpu', bg: 'linear-gradient(180deg,#4cd964,#1ea63c)' },
      { id: 'backup', label: 'Backup e Mamute Cloud', icon: 'restore', bg: 'linear-gradient(180deg,#8e8e93,#5a5a60)' },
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
                <button data-theme="mamute"><div class="tprev mamute"><i></i></div><div class="tlab">Mamute</div></button>
                <button data-theme="futuro"><div class="tprev futuro"><i></i></div><div class="tlab">Futuro</div></button>
                <button data-theme="mint"><div class="tprev mint"><i></i></div><div class="tlab">Mint Mamute</div></button>
                <button data-theme="zorin"><div class="tprev zorin"><i></i></div><div class="tlab">Zorin Mamute</div></button>
                <button data-theme="cutefish"><div class="tprev cutefish"><i></i></div><div class="tlab">Cutefish Mamute</div></button>
              </div></div>
              <div class="st-note">Mint, Zorin e Cutefish são inspirados nos sistemas abertos Linux Mint, Zorin OS e Cutefish OS: cores, ícones, papéis de parede e nomes próprios do Mamute.</div>
              <div class="group-title">Ícones do Dock</div>
              <div class="group"><div class="segmented dockico-seg" style="margin:8px 10px">
                <button data-dockico="color">Coloridos</button><button data-dockico="mamute">Mamute</button>
              </div></div>
              <div class="group-title">Cor de destaque</div>
              <div class="group"><div class="swatches"></div>
                <label class="ct-row"><span class="ct-ico">${Icons.sym('paintbrush', '', 1.8)}</span><span class="ct-main"><span class="ct-t">Tema personalizado</span><span class="ct-sub">Escolha qualquer cor para o destaque do sistema</span></span><span class="ct-val">#0A84FF</span><input type="color" class="ct-color" value="#0a84ff" aria-label="Cor do tema personalizado"></label>
              </div>
              <div class="st-note">A cor de destaque muda botões, seleções, o Dock e detalhes de todo o sistema. O tema personalizado aceita qualquer cor.</div>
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
              <div class="group-title">Widgets da Área de Trabalho</div>
              <div class="group">
                ${(window.WIDGET_META || []).map((w) => `<div class="row">
                  <div class="row-ico" style="background:${w.id === 'clock' ? 'linear-gradient(180deg,#0a84ff,#0040dd)' : 'linear-gradient(180deg,#5e5ce6,#3634a3)'}">${Icons.sym(w.id === 'clock' ? 'clock' : w.id === 'pulse' ? 'cpu' : w.id === 'weather' ? 'sun' : w.id === 'agenda' ? 'calendar' : w.id === 'disk' ? 'harddrive' : 'display')}</div>
                  <div class="row-main"><div class="row-title">${U.esc(w.name)}</div><div class="row-sub">${U.esc(w.desc)}</div></div>
                  <button class="switch" role="switch" data-wgw="${w.id}" aria-label="Widget ${U.esc(w.name)}"></button>
                </div>`).join('')}
              </div>
              <div class="group-title">Launchpad</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('grid')}</div>
                  <div class="row-main"><div class="row-title">Colunas do Launchpad</div><div class="row-sub">Quantos apps por linha na grade de todos os apps</div></div>
                  <select class="field-input st-select" data-lpcols aria-label="Colunas do Launchpad">
                    <option value="auto">Automático</option><option value="4">4 colunas</option><option value="5">5 colunas</option><option value="6">6 colunas</option><option value="7">7 colunas</option>
                  </select>
                </div>
              </div>
              <div class="st-note">Na v2.0 a tela inicial vem limpa: só o relógio aparece. Ligue aqui os outros widgets quando quiser. Toque duas vezes na barra de título de uma janela para ampliá-la.</div>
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

            <section class="st-pane" data-pane="free">
              <div class="st-h">Consumo Zero</div>
              <div class="free-hero">
                <div class="free-hero-ico">${Icons.sym('heart', '', 1.8)}</div>
                <div><div class="free-hero-t">R$ 0, para sempre</div><div class="free-hero-s">O Mamute OS é gratuito por inteiro: sem compras, sem assinaturas, sem anúncios e sem contas. Não existe “versão Pro”.</div></div>
              </div>
              <div class="free-pills">
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Grátis</span>
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Sem anúncios</span>
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Sem contas</span>
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Sem compras</span>
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Sem assinaturas</span>
                <span class="free-pill ok">${Icons.sym('check', '', 2.6)}Sem rede em segundo plano</span>
              </div>
              <div class="free-grid">
                <div class="free-card"><div class="free-card-big">R$ 0</div><div class="free-card-d">Preço total. Sem compra dentro do app, sem mensalidade, sem propaganda e sem doação obrigatória.</div></div>
                <div class="free-card"><div class="free-card-h">${Icons.sym('shieldCheck', '', 1.9)}Sem contas nem nuvem</div><div class="free-card-d">Nenhum login, cadastro ou servidor nosso. Seus dados ficam só na pasta Mamute OS, neste aparelho.</div></div>
                <div class="free-card wide"><div class="free-card-h">${Icons.sym('wifiOff', '', 1.9)}Sem rede em segundo plano</div><div class="free-card-d">O Mamute só usa a internet quando você manda: no botão Atualizar (ou na atualização automática, que dá para desligar em Energia e Foco), no Chrome ou Firefox ao abrir um link e no Freefall / Mamute AI quando você envia um pedido com a sua chave.</div></div>
                <div class="free-card"><div class="free-card-h">${Icons.sym('cpu', '', 1.9)}Leve de verdade</div><div class="free-card-d">Interface local em HTML, CSS e JavaScript, sem SDKs de terceiros, sem rastreadores e sem serviços escondidos.</div></div>
                <div class="free-card"><div class="free-card-h">${Icons.sym('harddrive', '', 1.9)}Seus dados são seus</div><div class="free-card-d">Arquivos, notas, fotos, senha e ajustes ficam na pasta Mamute OS. Desinstalou o app? A pasta vai junto.</div></div>
                <div class="free-card wide"><div class="free-card-h">${Icons.sym('eye', '', 1.9)}Transparência</div>
                  <ul class="free-list">
                    <li>${Icons.sym('check', '', 2.6)}<span><b>Gratuito:</b> todo o sistema, todos os apps e todas as atualizações.</span></li>
                    <li>${Icons.sym('check', '', 2.6)}<span><b>Sem anúncios:</b> nenhuma propaganda e nenhum SDK de publicidade.</span></li>
                    <li>${Icons.sym('check', '', 2.6)}<span><b>Sem cobrança escondida:</b> a Loja Mamute instala apps do seu próprio aparelho.</span></li>
                    <li>${Icons.sym('check', '', 2.6)}<span><b>Código aberto:</b> o código do Mamute OS está no GitHub para qualquer um ler.</span></li>
                  </ul>
                </div>
              </div>
              <div class="st-note">Consumo zero é um compromisso: sem compras, assinaturas ou anúncios, e sem conversar com servidores nossos em segundo plano.</div>
            </section>

            <section class="st-pane" data-pane="scale">
              <div class="st-h">Escala e Interface</div>
              <div class="group-title">Modo de interface</div>
              <div class="group"><div class="segmented dens-seg" style="margin:8px 10px">
                <button data-density="compact">Compacto</button><button data-density="comfortable">Confortável</button><button data-density="expanded">Expandido</button>
              </div></div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#64d2ff,#0a84ff)">${Icons.sym('expand')}</div>
                  <div class="row-main"><div class="row-title">Escala da interface</div><div class="row-sub">Tudo: barra de menus, Dock, janelas e botões (50% a 150%)</div></div>
                  <div class="row-val val-uiScale"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="50" max="150" step="5" data-rng="uiScale" aria-label="Escala da interface"></div></div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('text')}</div>
                  <div class="row-main"><div class="row-title">Tamanho das fontes</div><div class="row-sub">Conteúdo dos aplicativos (85% a 140%)</div></div>
                  <div class="row-val val-fontScale"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="85" max="140" step="5" data-rng="fontScale" aria-label="Tamanho das fontes"></div></div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ff9f0a,#e07b00)">${Icons.sym('grid')}</div>
                  <div class="row-main"><div class="row-title">Tamanho dos ícones</div><div class="row-sub">Ícones da Área de Trabalho e do Launchpad</div></div>
                  <div class="row-val val-iconScale"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="80" max="140" step="5" data-rng="iconScale" aria-label="Tamanho dos ícones"></div></div>
              </div>
              <div class="group-title">Dock e janelas</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('sidebar')}</div>
                  <div class="row-main"><div class="row-title">Espaçamento do Dock</div><div class="row-sub">Distância entre os ícones do Dock</div></div>
                  <div class="row-val val-dockGap"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="0" max="14" step="1" data-rng="dockGap" aria-label="Espaçamento do Dock"></div></div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('arrowDown')}</div>
                  <div class="row-main"><div class="row-title">Ocultar o Dock automaticamente</div><div class="row-sub">Toque perto da borda de baixo para ele aparecer</div></div>
                  <button class="switch" role="switch" data-sw="dockAutoHide" aria-label="Ocultar o Dock automaticamente"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('restart')}</div>
                  <div class="row-main"><div class="row-title">Permitir retrato</div><div class="row-sub">Solta a tela para o sensor girar; a paisagem continua sendo o padrão</div></div>
                  <button class="switch" role="switch" data-sw="allowPortrait" aria-label="Permitir retrato"></button>
                </div>
                <div class="row click" data-act="fullscreen">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4cd964,#1ea63c)">${Icons.sym('expand')}</div>
                  <div class="row-main"><div class="row-title">Tela cheia na janela em foco</div><div class="row-sub">O mesmo que tocar no botão verde da janela</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="reset-scale">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('restore')}</div>
                  <div class="row-main"><div class="row-title">Restaurar escala padrão</div><div class="row-sub">Volta escala, fontes, ícones, densidade e zoom dos apps ao normal</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="group-title">Zoom por aplicativo</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('search')}</div>
                  <div class="row-main"><div class="row-title">Aplicativo</div><div class="row-sub">Cada app guarda o seu próprio zoom</div></div>
                  <select class="field st-select zoom-app" aria-label="Aplicativo para ajustar o zoom"></select>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('expand')}</div>
                  <div class="row-main"><div class="row-title">Zoom do aplicativo</div></div>
                  <div class="row-val val-appZoom"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="60" max="160" step="10" data-rng="appZoom" aria-label="Zoom do aplicativo"></div></div>
              </div>
              <div class="st-note">O Mamute já ajusta a escala sozinho conforme o tamanho da tela (celular em paisagem, tablet ou tela grande). Os controles acima multiplicam esse ajuste automático. Tudo fica guardado neste aparelho.</div>
            </section>

            <section class="st-pane" data-pane="access">
              <div class="st-h">Acessibilidade</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ffd60a,#e0a800)">${Icons.sym('eye')}</div>
                  <div class="row-main"><div class="row-title">Alto contraste</div><div class="row-sub">Bordas, separadores e contornos mais fortes</div></div>
                  <button class="switch" role="switch" data-sw="highContrast" aria-label="Alto contraste"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('text')}</div>
                  <div class="row-main"><div class="row-title">Fontes maiores</div><div class="row-sub">Aumenta o texto dos aplicativos</div></div>
                  <div class="row-val val-fontScale2"></div>
                </div>
                <div style="padding:2px 12px 10px"><div class="slider"><input type="range" min="100" max="140" step="5" data-rng="fontScale" aria-label="Fontes maiores"></div></div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('pause')}</div>
                  <div class="row-main"><div class="row-title">Reduzir movimento</div><div class="row-sub">Desliga animações, efeito gênio e transições</div></div>
                  <button class="switch" role="switch" data-sw="reduceMotion" aria-label="Reduzir movimento"></button>
                </div>
              </div>
              <div class="group-title">Leitor de tela</div>
              <div class="group">
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('volume')}</div><div><div class="pv-t">Compatível com TalkBack</div><div class="pv-d">Os botões principais da barra de menus, do Dock, das janelas e dos Ajustes têm rótulos (aria-label) lidos pelo TalkBack do Android. Ligue o TalkBack nas configurações de acessibilidade do aparelho para ouvir a interface.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#5ee07a,#1f9d3f)">${Icons.sym('eye')}</div><div><div class="pv-t">Foco visível</div><div class="pv-d">Ao navegar com teclado ou leitor de tela, o item em foco ganha um contorno azul destacado.</div></div></div>
              </div>
              <div class="st-note">Alto contraste, fontes maiores e reduzir movimento valem para todo o sistema e podem ser desligados a qualquer momento.</div>
            </section>

            <section class="st-pane" data-pane="power">
              <div class="st-h">Energia e Foco</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4cd964,#1ea63c)">${Icons.sym('cpu')}</div>
                  <div class="row-main"><div class="row-title">Modo economia de energia</div><div class="row-sub">Menos desfoques, sombras e animações; Dock sem ampliação</div></div>
                  <button class="switch" role="switch" data-sw="eco" aria-label="Modo economia de energia"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5e5ce6,#3634a3)">${Icons.sym('moon')}</div>
                  <div class="row-main"><div class="row-title">Não Perturbe</div><div class="row-sub">Os avisos continuam no histórico, sem aparecer na tela</div></div>
                  <button class="switch" role="switch" data-sw="dnd" aria-label="Não Perturbe"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4cd964,#1ea63c)">${Icons.sym('downloadCircle')}</div>
                  <div class="row-main"><div class="row-title">Atualizações automáticas</div><div class="row-sub">Verifica novas versões no GitHub ao abrir o Mamute</div></div>
                  <button class="switch" role="switch" data-sw="updateAuto" aria-label="Atualizações automáticas"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('restore')}</div>
                  <div class="row-main"><div class="row-title">Backups automáticos</div><div class="row-sub">Um backup por dia em Documentos/Backups Mamute</div></div>
                  <button class="switch" role="switch" data-sw="backupAuto" aria-label="Backups automáticos"></button>
                </div>
              </div>
              <div class="st-note">O botão Atualizar continua sempre disponível na barra de menus, mesmo com as atualizações automáticas desligadas. A economia de energia é só visual: nenhum recurso do sistema deixa de funcionar.</div>
            </section>
            <section class="st-pane" data-pane="modes">
              <div class="st-h">Modos e Protetor de Tela</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5e5ce6,#3634a3)">${Icons.sym('moon')}</div>
                  <div class="row-main"><div class="row-title">Modo Foco</div><div class="row-sub">Esconde widgets e avisos: fica só o papel de parede, o relógio e o Dock</div></div>
                  <button class="switch" role="switch" data-sw="focusMode" aria-label="Modo Foco"></button>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#ff9f0a,#e07b00)">${Icons.sym('heart')}</div>
                  <div class="row-main"><div class="row-title">Modo Criança</div><div class="row-sub">Tela inicial só com apps seguros (desenhos, jogos leves, câmera); sair pede o PIN</div></div>
                  <button class="switch" role="switch" data-sw="kidMode" aria-label="Modo Criança"></button>
                </div>
                <div class="row click" data-act="kidpin">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('key')}</div>
                  <div class="row-main"><div class="row-title">PIN do Modo Criança</div><div class="row-sub kid-pin-val">Nenhum PIN definido — sair pede só confirmação</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#64d2ff,#0a84ff)">${Icons.sym('display')}</div>
                  <div class="row-main"><div class="row-title">Protetor de tela</div><div class="row-sub">Depois de um tempo sem tocar na tela, mostra o relógio grande do Mamute</div></div>
                  <select class="field-input st-select" data-ssel aria-label="Protetor de tela">
                    <option value="0">Desligado</option>
                    <option value="1">1 minuto</option>
                    <option value="5">5 minutos</option>
                    <option value="10">10 minutos</option>
                    <option value="30">30 minutos</option>
                  </select>
                </div>
              </div>
              <div class="st-note">O Modo Foco, o Modo Criança e o Protetor também podem ser ligados direto na Central de Controle (ícone de controles na barra de menus). Toque em qualquer lugar para sair do protetor de tela.</div>
            </section>
            <section class="st-pane" data-pane="browser">
              <div class="st-h">Navegador Mamute</div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('browser')}</div>
                  <div class="row-main"><div class="row-title">Onde abrir links e pesquisas</div><div class="row-sub">Vale para o Spotlight, Freefall, Loja Mamute e demais apps</div></div>
                  <div class="segmented link-seg"><button data-linkmode="integrado">Integrado</button><button data-linkmode="externo">Externo</button></div>
                </div>
                <div class="row click" data-act="open-browser">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5ee07a,#1f9d3f)">${Icons.sym('globe')}</div>
                  <div class="row-main"><div class="row-title">Abrir o Navegador Mamute</div><div class="row-sub link-note">Agora: links abrem no Navegador Mamute, dentro do Mamute OS</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="st-note">No modo Integrado, as páginas abrem dentro do Mamute OS: no Android, num visualizador integrado com JavaScript, cookies, abas, favoritos e histórico; no computador, em um quadro dentro do próprio app. No modo Externo, o Android abre o navegador padrão do aparelho. Os downloads do Navegador vão para ~/Downloads, dentro da pasta Mamute OS.</div>
            </section>

            <section class="st-pane" data-pane="backup">
              <div class="st-h">Backup e Mamute Cloud</div>
              <div class="group-title">Backup dos seus dados</div>
              <div class="group">
                <div class="row click" data-act="backup-export">
                  <div class="row-ico" style="background:linear-gradient(180deg,#4da3ff,#0a6aef)">${Icons.sym('download')}</div>
                  <div class="row-main"><div class="row-title">Exportar backup agora</div><div class="row-sub">Ajustes, perfis, notas e arquivos de texto em um arquivo .json</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="backup-export-zip">
                  <div class="row-ico" style="background:linear-gradient(180deg,#bf7bff,#7d3cff)">${Icons.sym('archive')}</div>
                  <div class="row-main"><div class="row-title">Exportar pasta Mamute OS em ZIP</div><div class="row-sub">Cópia completa (arquivos, notas, eventos e ajustes) em um .zip que você pode guardar fora do app</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="backup-list"></div>
              </div>
              <div class="st-note">O backup fica em “Documentos/Backups Mamute”, dentro da pasta Mamute OS. Nada sai do aparelho. Toque em um backup da lista para restaurar: .json restaura ajustes e textos; .zip restaura a pasta inteira.</div>
              <div class="group-title">Mamute Cloud (opcional, local e privada)</div>
              <div class="free-hero">
                <div class="free-hero-ico">${Icons.sym('globe', '', 1.8)}</div>
                <div><div class="free-hero-t">É só uma pasta sua</div><div class="free-hero-s">O “Mamute Cloud” não é serviço nem servidor nosso: é uma pasta local do Mamute OS (~/Mamute Cloud) onde ficam cópias dos seus backups. Nada é enviado para a internet.</div></div>
              </div>
              <div class="group">
                <div class="row">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5e5ce6,#3634a3)">${Icons.sym('harddrive')}</div>
                  <div class="row-main"><div class="row-title">Ligar o Mamute Cloud local</div><div class="row-sub">Desligado por padrão · cópias em ~/Mamute Cloud</div></div>
                  <button class="switch" role="switch" data-sw="cloudOn" aria-label="Ligar o Mamute Cloud local"></button>
                </div>
                <div class="row click" data-act="cloud-sync">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5e5ce6,#3634a3)">${Icons.sym('restore')}</div>
                  <div class="row-main"><div class="row-title">Guardar cópia local agora</div><div class="row-sub cloud-last"></div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
                <div class="row click" data-act="cloud-open">
                  <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('folder')}</div>
                  <div class="row-main"><div class="row-title">Abrir a pasta Mamute Cloud</div><div class="row-sub">Ver as cópias no Arquivos Mamute</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="st-note">Sem servidor nosso: o Mamute Cloud é só uma pasta local escolhida por você. Se desinstalar o Mamute OS, a pasta vai junto — use Exportar backup e guarde o arquivo fora do app se quiser uma cópia extra.</div>
            </section>

            <section class="st-pane" data-pane="profiles">
              <div class="st-h">Perfis Locais</div>
              <div class="group"><div class="prof-list"></div></div>
              <div class="group">
                <div class="row click" data-act="profile-new">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5ee07a,#1f9d3f)">${Icons.sym('plus')}</div>
                  <div class="row-main"><div class="row-title">Novo perfil</div><div class="row-sub">Cria uma pasta própria em /Users/&lt;nome&gt; dentro do Mamute OS</div></div>
                  <span class="chev">${Icons.sym('chevronRight')}</span>
                </div>
              </div>
              <div class="st-note">Cada perfil é local: tem a sua própria pasta (Área de Trabalho, Documentos, Downloads, Imagens…) e o seu visual. Trocar de perfil muda a pasta atual; os arquivos dos outros perfis continuam guardados dentro do Mamute OS. Não há conta online nem senha de servidor.</div>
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
              <div class="st-note ff-credit">Ajudado por (o_o)</div>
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
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#ffb340,#f07c00)">${Icons.sym('globe')}</div><div><div class="pv-t">Internet só quando você pede</div><div class="pv-d">O Mamute se conecta para verificar versões no GitHub e baixar o APK oficial; para atualizar o Clima (open-meteo); quando você navega ou baixa algo no Navegador Mamute; e — só quando você pede algo no Freefall — envia o pedido e a captura da tela ao provedor de IA que você escolheu, usando a sua chave. Nada disso roda em segundo plano e nenhum dado sai do aparelho fora dessas ações. Os comandos de rede do Terminal (curl, ping, ssh…) continuam bloqueados.</div></div></div>
                <div class="pv-item"><div class="pv-ico" style="background:linear-gradient(180deg,#ff6961,#d63028)">${Icons.sym('mic')}</div><div><div class="pv-t">Microfone só no ditado</div><div class="pv-d">O microfone só é pedido quando você toca em Ditar no Terminal ou no Freefall e confirma o aviso. O reconhecimento usa o serviço de voz do Android e, conforme o aparelho, esse serviço pode enviar o áudio para processamento remoto. O Mamute não grava nem guarda o áudio.</div></div></div>
              </div>
              <div class="group-title">Notificações do Android (opcional)</div>
              <div class="group">
                <div class="row click" data-act="andnotif">
                  <div class="row-ico" style="background:linear-gradient(180deg,#5ee07a,#1f9d3f)">${Icons.sym('bell')}</div>
                  <div class="row-main"><div class="row-title">Mostrar notificações dos apps no Mamute</div><div class="row-sub" data-andnotif-state>${(Native.androidNotifs() || {}).enabled ? 'Ligado — toque para abrir o Acesso às notificações do Android' : 'Desligado — toque para abrir o Acesso às notificações do Android'}</div></div>
                </div>
              </div>
              <div class="st-note">Ao tocar, o Android abre a tela "Acesso às notificações": ligue o Mamute OS lá. As notificações (WhatsApp, Gmail, etc.) são lidas no próprio aparelho e aparecem na Central de Notificações do Mamute. Nada é enviado para fora, e você desliga na mesma tela quando quiser.</div>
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
      const sk0 = Store.get('skin');
      const skin = ['mamute', 'futuro', 'mint', 'zorin', 'cutefish'].indexOf(sk0) >= 0 ? sk0 : 'classic';
      root.querySelectorAll('.theme-preview button').forEach((b) => b.classList.toggle('on', skin === 'classic' ? ((b.dataset.theme === 'dark') === !!Store.get('dark')) : b.dataset.theme === skin));
      root.querySelectorAll('.dockico-seg button').forEach((b) => b.classList.toggle('on', (Store.get('dockIco') || 'color') === b.dataset.dockico));
      const sw = root.querySelector('.swatches');
      sw.innerHTML = Object.entries(ACCENTS).map(([k, a]) => `<button class="swatch${Store.get('accent') === k ? ' on' : ''}" data-accent="${k}" title="${U.esc(a.name)}" aria-label="${U.esc(a.name)}" style="background:linear-gradient(180deg,${a.hi},${a.hex})"></button>`).join('');
      const cRaw = String(Store.get('accentCustom') || '').trim();
      const hex = /^#[0-9a-fA-F]{6}$/.test(cRaw) ? cRaw.toLowerCase() : '#0a84ff';
      const ci = root.querySelector('.ct-color');
      if (ci && ci.value.toLowerCase() !== hex) ci.value = hex;
      root.querySelectorAll('.ct-val').forEach((e) => { e.textContent = hex.toUpperCase(); });
      const cr = root.querySelector('.ct-row');
      if (cr) cr.classList.toggle('on', Store.get('accent') === 'custom');
    }

    function renderWallpaper() {
      const grid = root.querySelector('.wp-grid');
      const W = window.WALLPAPERS || {};
      grid.innerHTML = Object.entries(W).map(([k, w]) => `<button class="wp-card${Store.get('wallpaper') === k ? ' on' : ''}" data-wp="${k}"><img src="${w.src}" alt="${U.esc(w.name)}">${w.live ? '<span class="wp-live">animado</span>' : ''}<span class="wp-check">${Icons.sym('check', '', 2.6)}</span><span class="wp-name">${U.esc(w.name)}</span></button>`).join('');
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
      const hid = wgHidden();
      root.querySelectorAll('[data-wgw]').forEach((b) => b.setAttribute('aria-checked', hid.indexOf(b.dataset.wgw) < 0 ? 'true' : 'false'));
      const lps = root.querySelector('[data-lpcols]');
      if (lps) lps.value = [4, 5, 6, 7].indexOf(Number(Store.get('lpCols'))) >= 0 ? String(Number(Store.get('lpCols'))) : 'auto';
    }
    /* v2.0.0 — widgets ocultos (lista de ids desligados na Área de Trabalho) */
    function wgHidden() {
      const h = Store.get('wgHidden');
      return Array.isArray(h) ? h.slice() : (window.WG_HIDDEN_DEFAULT || ['pulse', 'weather', 'agenda', 'disk', 'dev']).slice();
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

    function renderBrowser() {
      const m = Store.get('linkMode') === 'externo' ? 'externo' : 'integrado';
      root.querySelectorAll('.link-seg button').forEach((b) => b.classList.toggle('on', b.dataset.linkmode === m));
      const n = root.querySelector('.link-note');
      if (n) n.textContent = m === 'integrado' ? 'Agora: links abrem no Navegador Mamute, dentro do Mamute OS' : 'Agora: links abrem no navegador padrão do aparelho';
      const kv = root.querySelector('.kid-pin-val');
      if (kv) kv.textContent = Store.get('kidPin') ? 'PIN definido · toque para trocar ou remover' : 'Nenhum PIN definido — sair pede só confirmação';
      const ss = root.querySelector('[data-ssel]');
      if (ss) ss.value = String(Number(Store.get('screensaver')) || 0);
      const sw = root.querySelector('[data-sw="screensaver"]'); if (sw) sw.setAttribute('aria-checked', Number(Store.get('screensaver')) > 0 ? 'true' : 'false');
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
      if (id === 'browser' || id === 'modes') renderBrowser();
      if (id === 'scale' || id === 'access') renderScale();
      if (id === 'backup') renderBackup();
      if (id === 'profiles') renderProfiles();
      if (id === 'updates') UpdateManager.check(true) && null;
      WM.setTitle(win, 'Ajustes Mamute');
    }

    /* ------------------------------------------- escala, backup e perfis (1.4.0) */
    function setRange(el, v) {
      const mn = Number(el.min), mx = Number(el.max);
      el.value = v;
      el.style.setProperty('--p', U.clamp((v - mn) / Math.max(1, mx - mn) * 100, 0, 100).toFixed(1) + '%');
    }
    function appZoomNow(id) {
      const z = Store.get('appZoom') || {};
      const v = Number(z[id]);
      return v > 0 ? Math.round(v * 100) : 100;
    }
    function renderScale() {
      if (!st.zoomApp) st.zoomApp = 'terminal';
      const dens = Store.get('uiDensity') || 'comfortable';
      root.querySelectorAll('.dens-seg button').forEach((b) => b.classList.toggle('on', b.dataset.density === dens));
      const vals = {
        uiScale: [U.clamp(Number(Store.get('uiScale')) || 100, 50, 150), 'val-uiScale', '%'],
        fontScale: [U.clamp(Number(Store.get('fontScale')) || 100, 85, 140), 'val-fontScale', '%'],
        iconScale: [U.clamp(Number(Store.get('iconScale')) || 100, 80, 140), 'val-iconScale', '%'],
        dockGap: [U.clamp(Number(Store.get('dockGap')) || 0, 0, 14), 'val-dockGap', ' px'],
      };
      Object.entries(vals).forEach(([k, [v, cls, unit]]) => {
        root.querySelectorAll(`input[data-rng="${k}"]`).forEach((el) => setRange(el, v));
        root.querySelectorAll('.' + cls).forEach((el) => { el.textContent = v + unit; });
      });
      root.querySelectorAll('[data-pane="access"] input[data-rng="fontScale"]').forEach((el) => {
        setRange(el, U.clamp(Number(Store.get('fontScale')) || 100, 100, 140));
      });
      root.querySelectorAll('.val-fontScale2').forEach((el) => { el.textContent = (Number(Store.get('fontScale')) || 100) + '%'; });
      const sel = root.querySelector('.zoom-app');
      if (sel) {
        const skip = { settings: 1, update: 1, about: 1 };
        const apps = Object.values(window.AppRegistry || {}).filter((d) => d && d.id && d.id.indexOf('storeapp:') !== 0 && !skip[d.id]);
        sel.innerHTML = apps.map((d) => `<option value="${U.esc(d.id)}">${U.esc(d.name)}</option>`).join('');
        if (!apps.some((d) => d.id === st.zoomApp) && apps.length) st.zoomApp = apps[0].id;
        sel.value = st.zoomApp;
      }
      const az = appZoomNow(st.zoomApp);
      root.querySelectorAll('input[data-rng="appZoom"]').forEach((el) => setRange(el, az));
      const azv = root.querySelector('.val-appZoom'); if (azv) azv.textContent = az + '%';
    }
    function renderBackup() {
      const host = root.querySelector('.backup-list');
      if (!host) return;
      const B = window.MamuteBackup;
      const list = B ? B.list() : [];
      host.innerHTML = list.length ? list.slice(0, 8).map((b) => `<div class="row click" data-act="backup-import" data-path="${U.esc(b.path)}">
          <div class="row-ico" style="background:linear-gradient(180deg,#8e8e93,#5a5a60)">${Icons.sym('restore')}</div>
          <div class="row-main"><div class="row-title">${U.esc(b.name)}</div><div class="row-sub">${U.esc(U.fmtBytes(b.size))} · toque para restaurar</div></div>
          <span class="chev">${Icons.sym('chevronRight')}</span>
        </div>`).join('') : `<div class="row"><div class="row-main"><div class="row-title">Nenhum backup ainda</div><div class="row-sub">Toque em “Exportar backup agora”</div></div></div>`;
      const cl = root.querySelector('.cloud-last');
      if (cl) {
        const t = Number(Store.get('cloudLast')) || 0;
        cl.textContent = Store.get('cloudOn') ? (t ? 'Última cópia local ' + U.timeAgo(t) : 'Ligado · nenhuma cópia ainda') : 'Desligado · ligue acima se quiser cópias locais';
      }
    }
    function renderProfiles() {
      const host = root.querySelector('.prof-list');
      if (!host) return;
      const cur = Store.get('username') || 'usuario';
      const list = Array.isArray(Store.get('profiles')) ? Store.get('profiles') : [];
      const A = window.AVATARS || [];
      const rows = [{ username: cur, fullName: Store.get('fullName') || 'Usuário', avatar: Store.get('avatar') || 0, current: true }]
        .concat(list.filter((p) => p && p.username && p.username !== cur));
      host.innerHTML = rows.map((p) => `<div class="pv-item prof-row" data-user="${U.esc(p.username)}">
          <div class="st-avatar prof-av" style="background:${A[p.avatar || 0] || A[0] || 'linear-gradient(135deg,#4da3ff,#0a6aef)'}">${U.esc(U.initials(p.fullName || p.username))}</div>
          <div class="prof-txt"><div class="pv-t">${U.esc(p.fullName || p.username)}${p.current ? ' <span class="prof-cur">atual</span>' : ''}</div><div class="pv-d">/Users/${U.esc(p.username)} · pasta própria dentro do Mamute OS</div></div>
          <div class="prof-btns">${p.current ? '' : `<button class="btn small primary" data-prof="switch" data-user="${U.esc(p.username)}">Trocar</button><button class="btn small" data-prof="remove" data-user="${U.esc(p.username)}">Remover</button>`}</div>
        </div>`).join('');
    }
    function snapshotCurrent() {
      return { username: Store.get('username') || 'usuario', fullName: Store.get('fullName') || 'Usuário', avatar: Store.get('avatar') || 0, wallpaper: Store.get('wallpaper') || 'futuro', accent: Store.get('accent') || 'blue', dark: !!Store.get('dark') };
    }
    function profileCreate(slug) {
      const cur = snapshotCurrent();
      let list = Array.isArray(Store.get('profiles')) ? Store.get('profiles').slice() : [];
      if (slug === cur.username || list.some((p) => p && p.username === slug)) { UI.toast('Já existe um perfil com esse nome'); return; }
      list = list.filter((p) => p && p.username !== cur.username);
      list.push(cur);
      const nm = slug.charAt(0).toUpperCase() + slug.slice(1);
      Store.setMany({ profiles: list, username: slug, fullName: nm, avatar: 0 });
      try { FS.seed(); } catch (e) {}
      renderProfiles(); renderUserCard();
      Bus.emit('fs', {});
      UI.toast('Perfil “' + nm + '” criado em /Users/' + slug, 2200);
    }
    function profileAction(act, user) {
      const cur = snapshotCurrent();
      const list = Array.isArray(Store.get('profiles')) ? Store.get('profiles').slice() : [];
      if (act === 'switch') {
        const p = list.find((x) => x && x.username === user);
        if (!p) return;
        const rest = list.filter((x) => x && x.username !== user && x.username !== cur.username);
        rest.push(cur);
        Store.setMany({ profiles: rest, username: p.username, fullName: p.fullName || p.username, avatar: p.avatar || 0, wallpaper: p.wallpaper || 'futuro', accent: p.accent || 'blue', dark: !!p.dark });
        try { FS.seed(); } catch (e) {}
        renderProfiles(); renderUserCard(); renderWallpaper(); renderAppearance();
        Bus.emit('fs', {});
        UI.toast('Agora você está no perfil ' + (p.fullName || p.username), 2000);
        return;
      }
      if (act === 'remove') {
        const p = list.find((x) => x && x.username === user);
        if (!p) return;
        UI.sheet({ title: 'Remover perfil?', message: 'A pasta /Users/' + p.username + ' e os arquivos desse perfil serão apagados do Mamute OS. O perfil atual não é afetado.', confirmLabel: 'Remover perfil', danger: true }).then((ok) => {
          if (!ok) return;
          try { FS.rm('/Users/' + p.username); } catch (e) {}
          Store.set('profiles', list.filter((x) => x && x.username !== user));
          renderProfiles();
          Bus.emit('fs', {});
          UI.toast('Perfil removido');
        });
      }
    }

    /* ------------------------------------------------------------ events */
    sideScroll.addEventListener('click', (e) => {
      const b = e.target.closest('.st-nav');
      if (b) { selectPane(b.dataset.pane); U.haptic(6); }
    });
    root.querySelector('.st-back').addEventListener('click', () => { root.classList.remove('nav-open'); });

    panesEl.addEventListener('click', (e) => {
      const th = e.target.closest('.theme-preview button');
      if (th) {
        if (th.dataset.theme === 'mamute') Store.setMany({ skin: 'mamute', dark: false, accent: Store.get('accent') === 'blue' ? 'orange' : Store.get('accent') });
        else if (th.dataset.theme === 'futuro') Store.setMany({ skin: 'futuro', dark: true });
        else if (th.dataset.theme === 'mint') Store.setMany({ skin: 'mint', dark: false, accent: 'blue', wallpaper: 'mint' });
        else if (th.dataset.theme === 'zorin') Store.setMany({ skin: 'zorin', dark: true, accent: 'blue', wallpaper: 'zorin' });
        else if (th.dataset.theme === 'cutefish') Store.setMany({ skin: 'cutefish', dark: false, accent: 'blue', wallpaper: 'cutefish' });
        else Store.setMany({ skin: 'classic', dark: th.dataset.theme === 'dark' });
        U.haptic(8);
        return;
      }
      const di = e.target.closest('.dockico-seg button');
      if (di) { Store.set('dockIco', di.dataset.dockico); U.haptic(8); return; }
      const ac = e.target.closest('.swatch[data-accent]');
      if (ac) { Store.set('accent', ac.dataset.accent); U.haptic(8); return; }
      const av = e.target.closest('.swatch[data-avatar]');
      if (av) { Store.set('avatar', Number(av.dataset.avatar)); U.haptic(8); return; }
      const wp = e.target.closest('.wp-card');
      if (wp) { Store.set('wallpaper', wp.dataset.wp); U.haptic(8); UI.toast('Papel de parede alterado'); return; }
      const wg = e.target.closest('[data-wgw]');
      if (wg) {
        const id = wg.dataset.wgw; const hid = wgHidden();
        const i = hid.indexOf(id);
        if (i >= 0) hid.splice(i, 1); else hid.push(id);
        Store.set('wgHidden', hid);
        wg.setAttribute('aria-checked', i >= 0 ? 'true' : 'false');
        U.haptic(8);
        const meta = (window.WIDGET_META || []).find((w) => w.id === id);
        UI.toast((meta ? meta.name : 'Widget') + (i >= 0 ? ' ligado na Área de Trabalho' : ' escondido'), 1500);
        return;
      }
      const dens = e.target.closest('.dens-seg button');
      if (dens) { Store.set('uiDensity', dens.dataset.density); renderScale(); U.haptic(8); UI.toast('Modo ' + (dens.textContent || '').toLowerCase(), 1300); return; }
      const prof = e.target.closest('[data-prof]');
      if (prof) { U.haptic(8); profileAction(prof.dataset.prof, prof.dataset.user); return; }
      const lm = e.target.closest('.link-seg button');
      if (lm) {
        Store.set('linkMode', lm.dataset.linkmode === 'externo' ? 'externo' : 'integrado');
        renderBrowser(); U.haptic(8);
        UI.toast(Store.get('linkMode') === 'externo' ? 'Links abrem no navegador externo do aparelho' : 'Links abrem no Navegador Mamute', 1600);
        return;
      }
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
        if (a === 'open-browser') {
          if (window.Desktop && typeof Desktop.openLink === 'function') Desktop.openLink('mamute://inicio');
          else if (window.WM) WM.open('navegador', {});
          return;
        } else if (a === 'kidpin') {
          UI.sheet({ title: 'PIN do Modo Criança', message: 'Digite um PIN de 4 números para sair do Modo Criança. Deixe em branco para remover o PIN.', input: true, value: Store.get('kidPin') ? '' : '', placeholder: 'Ex.: 1234 (vazio = sem PIN)', confirmLabel: 'Salvar PIN', type: 'password', maxlength: 8 }).then((v) => {
            if (v == null) return;
            const p = String(v).trim();
            if (p && !/^[0-9]{4,8}$/.test(p)) { UI.toast('O PIN deve ter de 4 a 8 números'); return; }
            Store.set('kidPin', p);
            renderBrowser();
            UI.toast(p ? 'PIN do Modo Criança definido' : 'PIN removido', 1600);
          });
          return;
        }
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
        } else if (a === 'andnotif') {
          Native.openNotifAccess();
          UI.toast('Ligue o Mamute OS em Acesso às notificações', 'bell');
          setTimeout(() => { const el = body.querySelector('[data-andnotif-state]'); if (el) el.textContent = (Native.androidNotifs() || {}).enabled ? 'Ligado — toque para abrir o Acesso às notificações do Android' : 'Desligado — toque para abrir o Acesso às notificações do Android'; }, 600);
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
        } else if (a === 'fullscreen') {
          const w = WM.focused();
          if (!w) { UI.toast('Abra uma janela primeiro'); } else { WM.toggleZoom(w); UI.toast(w.maximized ? 'Tela cheia' : 'Tamanho normal', 1300); }
        } else if (a === 'reset-scale') {
          Store.setMany({ uiScale: 100, fontScale: 100, iconScale: 100, uiDensity: 'comfortable', dockGap: 0, dockAutoHide: false, appZoom: {} });
          renderScale(); renderDock(); UI.toast('Escala padrão restaurada');
        } else if (a === 'backup-export') {
          const r = window.MamuteBackup ? MamuteBackup.exportData() : { ok: false, error: 'Indisponível' };
          if (r && r.ok) { UI.toast('Backup criado: ' + String(r.path).replace(/^.*\//, ''), 2200); renderBackup(); Bus.emit('fs', { path: FS.dirname(r.path) }); }
          else UI.toast((r && r.error) || 'Não foi possível criar o backup');
        } else if (a === 'backup-export-zip') {
          const r = window.MamuteBackup && MamuteBackup.exportZip ? MamuteBackup.exportZip() : { ok: false, error: 'Indisponível' };
          if (r && r.ok) { UI.toast('ZIP criado: ' + String(r.path).replace(/^.*\//, '') + ' (' + r.files + ' arquivos)', 2400); renderBackup(); Bus.emit('fs', { path: FS.dirname(r.path) }); }
          else UI.toast((r && r.error) || 'Não foi possível criar o ZIP');
        } else if (a === 'backup-import') {
          const p = act.dataset.path;
          UI.sheet({ title: 'Restaurar backup?', message: 'Os ajustes e os arquivos de texto deste backup serão aplicados. Arquivos com o mesmo nome serão atualizados.', confirmLabel: 'Restaurar' }).then((ok) => {
            if (!ok) return;
            const r = window.MamuteBackup ? MamuteBackup.importAny(p) : { ok: false };
            if (r && r.ok) {
              UI.toast('Backup restaurado (' + r.files + ' arquivo(s))', 2200);
              Bus.emit('fs', {});
              renderScale(); renderAppearance(); renderDock(); renderProfiles(); renderUserCard(); renderBackup();
            } else UI.toast((r && r.error) || 'Backup inválido');
          });
        } else if (a === 'cloud-sync') {
          if (!Store.get('cloudOn')) { UI.toast('Ligue o Mamute Cloud local primeiro', 1800); return; }
          const r = window.MamuteBackup ? MamuteBackup.syncCloud() : { ok: false };
          if (r && r.ok) { UI.toast('Cópia local guardada em ~/Mamute Cloud', 2000); renderBackup(); Bus.emit('fs', {}); }
          else UI.toast((r && r.error) || 'Não foi possível copiar');
        } else if (a === 'cloud-open') {
          const dir = FS.join(FS.home(), 'Mamute Cloud'); FS.ensureDir(dir); WM.open('finder', { path: dir });
        } else if (a === 'profile-new') {
          UI.sheet({ title: 'Novo perfil', message: 'Nome do perfil (letras, números e hífen). Cada perfil tem a sua pasta /Users/<nome> dentro do Mamute OS.', input: true, value: '', placeholder: 'ex.: maria', confirmLabel: 'Criar perfil', maxlength: 20 }).then((v) => {
            if (v == null) return;
            const slug = String(v).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
            if (!slug) { UI.toast('Digite um nome válido'); return; }
            profileCreate(slug);
          });
        }
      }
    });

    panesEl.addEventListener('input', (e) => {
      const ct = e.target.closest('.ct-color');
      if (ct) {
        const val = String(ct.value || '').toLowerCase();
        if (/^#[0-9a-f]{6}$/.test(val)) {
          Store.setMany({ accent: 'custom', accentCustom: val });
          root.querySelectorAll('.ct-val').forEach((el) => { el.textContent = val.toUpperCase(); });
          const cr = root.querySelector('.ct-row'); if (cr) cr.classList.add('on');
        }
        return;
      }
      const rng = e.target.closest('input[data-rng]');
      if (rng) {
        const k = rng.dataset.rng;
        const v = Number(rng.value);
        setRange(rng, v);
        if (k === 'uiScale') {
          Store.set('uiScale', v);
          root.querySelectorAll('.val-uiScale').forEach((el) => { el.textContent = v + '%'; });
        } else if (k === 'fontScale') {
          Store.set('fontScale', v);
          root.querySelectorAll('.val-fontScale, .val-fontScale2').forEach((el) => { el.textContent = v + '%'; });
          root.querySelectorAll('input[data-rng="fontScale"]').forEach((el) => {
            if (el !== rng) setRange(el, el.closest('[data-pane="access"]') ? U.clamp(v, 100, 140) : v);
          });
        } else if (k === 'iconScale') {
          Store.set('iconScale', v);
          root.querySelectorAll('.val-iconScale').forEach((el) => { el.textContent = v + '%'; });
        } else if (k === 'dockGap') {
          Store.set('dockGap', v);
          root.querySelectorAll('.val-dockGap').forEach((el) => { el.textContent = v + ' px'; });
        } else if (k === 'appZoom') {
          const z = Object.assign({}, Store.get('appZoom') || {});
          z[st.zoomApp] = Math.round(v) / 100;
          Store.set('appZoom', z);
          const azv = root.querySelector('.val-appZoom'); if (azv) azv.textContent = v + '%';
        }
        return;
      }
      if (e.target.matches('[data-pane="dock"] input[type="range"]')) {
        const v = Number(e.target.value);
        e.target.style.setProperty('--p', dockPct(v, Number(e.target.max) || 68));
        root.querySelector('.dock-size-val').textContent = v + ' px';
        Store.set('dockSize', v);
      }
    });
    panesEl.addEventListener('change', (e) => {
      const sel = e.target.closest('select.zoom-app');
      if (sel) { st.zoomApp = sel.value; renderScale(); U.haptic(6); }
      const lpc = e.target.closest('[data-lpcols]');
      if (lpc) { Store.set('lpCols', lpc.value === 'auto' ? 'auto' : Number(lpc.value)); U.haptic(6); UI.toast(lpc.value === 'auto' ? 'Launchpad com grade automática' : 'Launchpad com ' + lpc.value + ' colunas', 1500); }
      const ssel = e.target.closest('[data-ssel]');
      if (ssel) { Store.set('screensaver', Number(ssel.value) || 0); U.haptic(6); UI.toast(Number(ssel.value) ? 'Protetor de tela em ' + ssel.value + ' min' : 'Protetor de tela desligado', 1500); }
    });

    /* ------------------------------------------------------------ pane hosts */
    const aboutHost = root.querySelector('.about-host');
    const updateHost = root.querySelector('.update-host');
    panes.about = AboutPane.mount(aboutHost);
    panes.updates = UpdatePane.mount(updateHost);

    const offStore = Bus.on('store', (d) => {
      if (!d) return;
      if (d.key === 'dark' || d.key === 'accent' || d.key === 'accentCustom') renderAppearance();
      if (d.key === 'wallpaper') renderWallpaper();
      if (d.key === 'dockSize' || d.key === 'dockMag' || d.key === 'wgHidden' || d.key === 'lpCols') renderDock();
      if (d.key === 'uiScale' || d.key === 'fontScale' || d.key === 'iconScale' || d.key === 'uiDensity' || d.key === 'appZoom' || d.key === 'dockGap' || d.key === 'dockAutoHide') renderScale();
      if (d.key === 'dockGap' || d.key === 'dockAutoHide') renderDock();
      if (d.key === 'cloudOn' || d.key === 'cloudLast') renderBackup();
      if (d.key === 'profiles' || d.key === 'username') renderProfiles();
      if (d.key === 'fullName' || d.key === 'username' || d.key === 'avatar') { renderUserCard(); renderUserPane(); }
      if (d.key === 'password' || d.key === 'passwordEnabled') renderUserPane();
      if (d.key === 'aiProvider' || d.key === 'aiModel' || d.key === 'aiKey' || d.key === 'aiMode' || d.key === 'driveAllowed') { if (st.pane === 'ai') renderAI(); }
      if (d.key === 'linkMode' || d.key === 'kidPin' || d.key === 'screensaver' || d.key === 'focusMode' || d.key === 'kidMode') renderBrowser();
      if (d.key === 'fullName' || d.key === 'username' || d.key === 'avatar') { if (st.pane === 'device') renderDevice(); }
      root.querySelectorAll('[data-sw]').forEach((b) => b.setAttribute('aria-checked', Store.get(b.dataset.sw) ? 'true' : 'false'));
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
    renderScale();
    renderBackup();
    renderProfiles();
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
        renderScale();
        renderBackup();
        renderProfiles();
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
    id: 'settings', name: 'Ajustes Mamute', icon: 'settings', w: 0.97, h: 0.94, minW: 320, minH: 400, top: 0.22, singleton: true,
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
