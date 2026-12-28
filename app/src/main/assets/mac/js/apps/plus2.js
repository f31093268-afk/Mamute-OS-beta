/* ==========================================================================
   Mamute OS 2.0 — apps/plus2.js (parte 2)
   Dicionário Mamute, Tradutor Mamute (de bolso, offline), Rascunho Mamute,
   Tarefas Mamute, Bússola Mamute, Nível Mamute, Contatos Mamute,
   Desenho Mamute, Dados Mamute e Metrônomo Mamute.
   ========================================================================== */
(() => {
  const K = PlusKit;
  const q = (r, s) => r.querySelector(s);
  const esc = U.esc;

  /* ======================================================================
     Dicionário Mamute — verbetes rápidos offline
     ====================================================================== */
  registerApp({
    id: 'dicionario', name: 'Dicionário Mamute', icon: 'dicionario', w: 0.92, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const D = [
        ['abstrato', 'Que existe como ideia, sem forma concreta.'], ['acervo', 'Conjunto de bens, obras ou documentos.'], ['algoritmo', 'Sequência finita de passos para resolver um problema.'], ['alheio', 'Que pertence a outra pessoa; estranho.'], ['amplitude', 'Extensão, largura ou intensidade de algo.'], ['análogo', 'Semelhante, parecido em função ou forma.'], ['antigo', 'Que existe há muito tempo; anterior.'], ['ápice', 'Ponto mais alto; cume.'], ['arbítrio', 'Vontade própria; livre decisão.'], ['arquivo', 'Conjunto de dados guardados com um nome.'], ['audaz', 'Ousado, corajoso.'], ['autêntico', 'Verdadeiro, legítimo.'], ['baluarte', 'Defesa, amparo; ponto forte.'], ['benéfico', 'Que faz bem; vantajoso.'], ['breve', 'De curta duração; em pouco tempo.'], ['cálculo', 'Operação matemática; conta; estimativa.'], ['cândido', 'Puro, sincero, sem malícia.'], ['capaz', 'Que tem habilidade ou condições para algo.'], ['cifra', 'Código secreto; escrita em código.'], ['coerente', 'Que faz sentido junto; lógico.'], ['compilar', 'Reunir em um só lugar; converter código em programa.'], ['conciso', 'Curto e claro; sem palavras sobrando.'], ['conjectura', 'Suposição com base em indícios.'], ['consenso', 'Concordância da maioria.'], ['contíguo', 'Vizinho, encostado.'], ['cotejar', 'Comparar textos ou versões.'], ['crível', 'Que se pode acreditar.'], ['cúmulo', 'Ponto mais alto; extremo.'], ['dados', 'Informações guardadas ou tratadas por um sistema.'], ['debater', 'Discutir ideias com argumentos.'], ['decorrer', 'Passar o tempo; resultar de algo.'], ['deduzir', 'Chegar a uma conclusão a partir de fatos.'], ['deslinde', 'Desfecho, solução de um caso.'], ['diligente', 'Cuidadoso, aplicado, rápido no que faz.'], ['discreto', 'Que não chama atenção; separado, isolado.'], ['dissipar', 'Espalhar; fazer desaparecer.'], ['eloquente', 'Que fala bem e convence.'], ['emular', 'Imitar para igualar ou superar.'], ['encriptar', 'Transformar dados em código que só se lê com a chave.'], ['enigma', 'Coisa difícil de entender.'], ['escopo', 'Alcance de um projeto ou assunto.'], ['esparso', 'Espalhado, pouco denso.'], ['estagnar', 'Parar de progredir.'], ['exímio', 'Muito bom, excelente.'], ['exortar', 'Incentivar, aconselhar com firmeza.'], ['fidedigno', 'Digno de confiança; fiel à verdade.'], ['firmware', 'Programa fixo gravado em um aparelho eletrônico.'], ['frugal', 'Simples, econômico, moderado.'], ['fugaz', 'Que passa rápido; breve.'], ['genuíno', 'Autêntico, verdadeiro.'], ['heurística', 'Regra prática que ajuda a resolver problemas rapidamente.'], ['hiato', 'Interrupção; espaço entre duas coisas.'], ['idiossincrasia', 'Maneira própria de agir ou pensar.'], ['ímpeto', 'Impulso súbito; movimento rápido.'], ['inato', 'Que nasce com a pessoa.'], ['inerente', 'Que faz parte da própria natureza de algo.'], ['interfaz', 'Ligação entre sistemas; interface.'], ['iterar', 'Repetir um processo para melhorar o resultado.'], ['júbilo', 'Alegria intensa.'], ['latente', 'Que existe escondido, pronto para aparecer.'], ['legível', 'Que se pode ler com facilidade.'], ['lúcido', 'Claro, que pensa com clareza.'], ['malgrado', 'Apesar de.'], ['meticuloso', 'Muito cuidadoso nos detalhes.'], ['mitigar', 'Reduzir ou suavizar algo ruim.'], ['móbil', 'Que se move; motivo de uma ação.'], ['modular', 'Feito em partes que se encaixam.'], ['nômade', 'Que vive mudando de lugar.'], ['nuance', 'Diferença sutil.'], ['obsoleto', 'Ultrapassado, fora de uso.'], ['oneroso', 'Caro, que pesa no bolso.'], ['ótimo', 'Muito bom; excelente.'], ['paradigma', 'Modelo ou padrão de referência.'], ['parcimônia', 'Economia; uso contido.'], ['peculiar', 'Próprio de alguém ou algo; incomum.'], ['perene', 'Que dura para sempre; contínuo.'], ['perfunctório', 'Feito com pressa e sem cuidado.'], ['pragmático', 'Que trata as coisas de forma prática.'], ['premissa', 'Ideia que serve de base a um raciocínio.'], ['proativo', 'Que age antes de ser preciso.'], ['profícuo', 'Que dá bons resultados; produtivo.'], ['prolífico', 'Que produz muito.'], ['protocolo', 'Conjunto de regras para comunicação ou procedimento.'], ['provável', 'Que tem boas chances de acontecer.'], ['redundante', 'Que repete o que já existe; desnecessário.'], ['refutar', 'Provar que algo é falso.'], ['resiliente', 'Que se recupera bem de dificuldades.'], ['robusto', 'Forte, sólido, que aguenta pressão.'], ['sagaz', 'Astuto, atento.'], ['saliente', 'Que se destaca, que sobressai.'], ['sintaxe', 'Regras de combinação de palavras ou de código.'], ['sóbrio', 'Moderado, sem exageros.'], ['sutil', 'Delicado, difícil de perceber.'], ['tácito', 'Entendido sem ser dito.'], ['tangível', 'Que se pode tocar; concreto.'], ['temporão', 'Que acontece antes do tempo normal.'], ['tenaz', 'Insistente, firme.'], ['tergiversar', 'Enrolar, evitar responder direto.'], ['ubíquo', 'Que está em todo lugar ao mesmo tempo.'], ['utilitário', 'Programa pequeno que faz uma tarefa do sistema.'], ['vacilar', 'Hesitar; falhar.'], ['verossímil', 'Que parece verdadeiro.'], ['vetor', 'Seta com direção e tamanho; lista de números.'], ['vicissitude', 'Mudança, alternativa de acontecimentos.'], ['vigor', 'Força, energia.'], ['virtual', 'Simulado por software; feito no computador.'], ['volátil', 'Que muda fácil; que perde o conteúdo ao desligar.'], ['zeloso', 'Cuidadoso e dedicado.'], ['zumbir', 'Fazer som contínuo como o de uma abelha.'],
      ];
      const st = { q: '', sel: 0 };
      const dayIdx = () => Math.floor(Date.now() / 86400000) % D.length;
      function render() {
        const ql = st.q.trim().toLowerCase();
        const list = ql ? D.filter(([w, d]) => w.toLowerCase().indexOf(ql) >= 0 || d.toLowerCase().indexOf(ql) >= 0) : D;
        const cur = list[st.sel] || list[0];
        body.innerHTML = '<section class="app-root pl pl-dic" data-app="dicionario">' +
          '<div class="pl-search">' + Icons.sym('search') + '<input class="field-input" type="search" placeholder="Pesquisar palavra ou significado" data-in="dq" value="' + esc(st.q) + '" autocomplete="off" spellcheck="false"></div>' +
          '<div class="dic-wrap"><div class="dic-list">' + (list.length ? list.map(([w], i) => '<button class="dic-item' + (cur && cur[0] === w ? ' on' : '') + '" data-i="' + D.indexOf(list[i]) + '">' + esc(w) + '</button>').join('') : '<div class="pl-empty">Nenhuma palavra encontrada.</div>') + '</div>' +
          '<div class="dic-def">' + (cur ? '<div class="dic-word">' + esc(cur[0]) + '</div><div class="dic-text">' + esc(cur[1]) + '</div>' : '<div class="pl-empty">Digite para pesquisar.</div>') + '<div class="dic-day"><small>Palavra do dia</small><b>' + esc(D[dayIdx()][0]) + '</b><span>' + esc(D[dayIdx()][1]) + '</span></div></div></div>' +
          '<div class="pl-note">Dicionário de bolso com ' + D.length + ' verbetes comuns e de tecnologia, todo offline.</div></section>';
      }
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'dq') { st.q = ev.target.value; st.sel = 0; const pos = ev.target.selectionStart; render(); const i = q(body, '[data-in="dq"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } } });
      body.addEventListener('click', (ev) => { const t = ev.target.closest('[data-i]'); if (!t) return; st.sel = D.findIndex((x, i) => i === Number(t.dataset.i)); render(); });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Dicionário', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Tradutor Mamute — tradutor de bolso offline (PT ⇄ EN ⇄ ES)
     ====================================================================== */
  registerApp({
    id: 'tradutor', name: 'Tradutor Mamute', icon: 'tradutor', w: 0.92, h: 0.9, minW: 300, minH: 330, top: 0.25, singleton: true,
    mount(body, win) {
      const T = [
        ['olá', 'hello', 'hola'], ['bom dia', 'good morning', 'buenos días'], ['boa tarde', 'good afternoon', 'buenas tardes'], ['boa noite', 'good night', 'buenas noches'], ['obrigado', 'thank you', 'gracias'], ['obrigada', 'thank you', 'gracias'], ['de nada', "you're welcome", 'de nada'], ['por favor', 'please', 'por favor'], ['desculpe', 'sorry', 'lo siento'], ['sim', 'yes', 'sí'], ['não', 'no', 'no'], ['talvez', 'maybe', 'tal vez'], ['água', 'water', 'agua'], ['café', 'coffee', 'café'], ['pão', 'bread', 'pan'], ['leite', 'milk', 'leche'], ['cerveja', 'beer', 'cerveza'], ['comida', 'food', 'comida'], ['casa', 'house', 'casa'], ['rua', 'street', 'calle'], ['cidade', 'city', 'ciudad'], ['praia', 'beach', 'playa'], ['montanha', 'mountain', 'montaña'], ['carro', 'car', 'coche'], ['ônibus', 'bus', 'autobús'], ['trem', 'train', 'tren'], ['avião', 'airplane', 'avión'], ['aeroporto', 'airport', 'aeropuerto'], ['hotel', 'hotel', 'hotel'], ['banheiro', 'bathroom', 'baño'], ['quarto', 'room', 'habitación'], ['conta', 'bill', 'cuenta'], ['dinheiro', 'money', 'dinero'], ['caro', 'expensive', 'caro'], ['barato', 'cheap', 'barato'], ['aberto', 'open', 'abierto'], ['fechado', 'closed', 'cerrado'], ['hoje', 'today', 'hoy'], ['amanhã', 'tomorrow', 'mañana'], ['ontem', 'yesterday', 'ayer'], ['agora', 'now', 'ahora'], ['depois', 'later', 'después'], ['sempre', 'always', 'siempre'], ['nunca', 'never', 'nunca'], ['aqui', 'here', 'aquí'], ['ali', 'there', 'allí'], ['perto', 'near', 'cerca'], ['longe', 'far', 'lejos'], ['esquerda', 'left', 'izquierda'], ['direita', 'right', 'derecha'], ['em frente', 'straight ahead', 'todo recto'], ['amigo', 'friend', 'amigo'], ['família', 'family', 'familia'], ['trabalho', 'work', 'trabajo'], ['escola', 'school', 'escuela'], ['tempo', 'time', 'tiempo'], ['hora', 'hour', 'hora'], ['dia', 'day', 'día'], ['semana', 'week', 'semana'], ['mês', 'month', 'mes'], ['ano', 'year', 'año'], ['bom', 'good', 'bueno'], ['ruim', 'bad', 'malo'], ['grande', 'big', 'grande'], ['pequeno', 'small', 'pequeño'], ['novo', 'new', 'nuevo'], ['velho', 'old', 'viejo'], ['quente', 'hot', 'caliente'], ['frio', 'cold', 'frío'], ['comprar', 'buy', 'comprar'], ['comer', 'eat', 'comer'], ['beber', 'drink', 'beber'], ['falar', 'speak', 'hablar'], ['entender', 'understand', 'entender'], ['ajuda', 'help', 'ayuda'], ['socorro', 'help!', '¡socorro!'], ['quanto custa', 'how much is it', 'cuánto cuesta'], ['onde fica', 'where is', 'dónde está'], ['eu não entendo', "I don't understand", 'no entiendo'], ['você fala português', 'do you speak Portuguese', 'habla portugués'], ['eu gosto disso', 'I like that', 'me gusta eso'], ['bom apetite', 'enjoy your meal', 'buen provecho'], ['parabéns', 'congratulations', 'felicidades'], ['com licença', 'excuse me', 'permiso'], ['tudo bem', 'all good', 'todo bien'], ['até logo', 'see you later', 'hasta luego'], ['tchau', 'bye', 'adiós'], ['bem-vindo', 'welcome', 'bienvenido'], ['computador', 'computer', 'computadora'], ['telefone', 'phone', 'teléfono'], ['mensagem', 'message', 'mensaje'], ['arquivo', 'file', 'archivo'], ['senha', 'password', 'contraseña'], ['tela', 'screen', 'pantalla'], ['hoje à noite', 'tonight', 'esta noche'], ['bom fim de semana', 'have a nice weekend', 'buen fin de semana'], ['feliz aniversário', 'happy birthday', 'feliz cumpleaños'], ['boa sorte', 'good luck', 'buena suerte'], ['saúde', 'health / cheers', 'salud'], ['nome', 'name', 'nombre'], ['endereço', 'address', 'dirección'], ['horário', 'schedule', 'horario'], ['primeiro', 'first', 'primero'], ['segundo', 'second', 'segundo'], ['muito', 'very', 'muy'], ['pouco', 'little', 'poco'], ['mais', 'more', 'más'], ['menos', 'less', 'menos'],
      ];
      const LANGS = { pt: 0, en: 1, es: 2 };
      const st = { from: 'pt', to: 'en', text: '', out: '', missing: 0 };
      function norm(s) { return String(s || '').toLowerCase().replace(/[!?.,;:"()¡¿]/g, ' ').replace(/\s+/g, ' ').trim(); }
      function translate() {
        const a = LANGS[st.from], b = LANGS[st.to];
        const src = String(st.text || '').trim();
        if (!src) { st.out = ''; render(); return; }
        const n = norm(src);
        const exact = T.find((r) => norm(r[a]) === n);
        if (exact) { st.out = exact[b]; st.missing = 0; render(); return; }
        const words = src.split(/(\s+)/);
        let miss = 0;
        const out = words.map((w) => {
          if (/^\s+$/.test(w)) return w;
          const clean = norm(w); if (!clean) return w;
          const row = T.find((r) => norm(r[a]) === clean);
          if (row) return row[b]; miss++; return w;
        }).join('');
        st.out = out; st.missing = miss; render();
      }
      function render() {
        const opt = (cur) => Object.keys(LANGS).map((k) => '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + (k === 'pt' ? 'Português' : k === 'en' ? 'English' : 'Español') + '</option>').join('');
        body.innerHTML = '<section class="app-root pl pl-tr" data-app="tradutor">' +
          '<div class="pl-row pl-center"><label class="pl-field">De<select class="field-input" data-in="tfrom">' + opt(st.from) + '</select></label><button class="btn pl-swap" data-act="swap" aria-label="Inverter idiomas">' + Icons.sym('refresh') + '</button><label class="pl-field">Para<select class="field-input" data-in="tto">' + opt(st.to) + '</select></label></div>' +
          '<textarea class="field-input pl-area" rows="3" data-in="tin" placeholder="Digite uma palavra, expressão ou frase curta…" spellcheck="false">' + esc(st.text) + '</textarea>' +
          '<div class="pl-row"><button class="btn primary" data-act="go">' + Icons.sym('translate') + 'Traduzir</button><button class="btn" data-act="copy">' + Icons.sym('copy') + 'Copiar</button><button class="btn" data-act="clear">Limpar</button></div>' +
          '<div class="pl-result tr-out"><small>Tradução</small><b data-el="tout">' + esc(st.out || '—') + '</b>' + (st.out && st.missing ? '<em>' + st.missing + ' palavra(s) fora do vocabulário offline ficaram iguais.</em>' : '') + '</div>' +
          '<div class="pl-note">Tradutor de bolso local: funciona sem internet com ' + T.length + ' palavras e expressões comuns em português, inglês e espanhol. Frases inteiras são traduzidas quando estão na lista; o resto é traduzido palavra por palavra. Para textos longos, use o Freefall Mamute com a sua chave de IA.</div></section>';
      }
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'tin') st.text = ev.target.value; });
      body.addEventListener('change', (ev) => { if (ev.target.dataset.in === 'tfrom') { st.from = ev.target.value; if (st.from === st.to) st.to = st.from === 'pt' ? 'en' : 'pt'; render(); } if (ev.target.dataset.in === 'tto') { st.to = ev.target.value; if (st.to === st.from) st.from = st.to === 'pt' ? 'en' : 'pt'; render(); } });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        if (t.dataset.act === 'go') { translate(); U.haptic(6); return; }
        if (t.dataset.act === 'swap') { const x = st.from; st.from = st.to; st.to = x; const y = st.text; st.text = st.out; st.out = y; render(); return; }
        if (t.dataset.act === 'clear') { st.text = ''; st.out = ''; st.missing = 0; render(); return; }
        if (t.dataset.act === 'copy') { if (st.out) K.copy(st.out, 'Tradução copiada'); else UI.toast('Traduza algo primeiro', 1400); return; }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Tradutor', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Rascunho Mamute — notas rápidas com salvamento automático
     ====================================================================== */
  registerApp({
    id: 'rascunho', name: 'Rascunho Mamute', icon: 'rascunho', w: 0.94, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const PATH = K.home('Library', 'Rascunhos', 'notes.json');
      const st = { notes: K.readJSON(PATH, []), cur: null, timer: null, saved: '' };
      if (!Array.isArray(st.notes)) st.notes = [];
      st.cur = st.notes.length ? st.notes[0].id : null;
      const now = () => Date.now();
      function save(show) {
        K.writeJSON(PATH, st.notes); st.saved = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const el = q(body, '[data-el="rsaved"]'); if (el) el.textContent = 'Salvo às ' + st.saved;
      }
      function titleOf(n) { const l = String(n.text || '').split('\n').find((x) => x.trim()); return l ? l.trim().slice(0, 40) : 'Rascunho vazio'; }
      function render(focus) {
        const cur = st.notes.find((n) => n.id === st.cur);
        body.innerHTML = '<section class="app-root pl pl-rs" data-app="rascunho">' +
          '<div class="rs-wrap"><div class="rs-side"><button class="btn primary rs-new" data-act="new">' + Icons.sym('plus') + 'Novo rascunho</button><div class="rs-list">' + (st.notes.length ? st.notes.map((n) => '<button class="rs-item' + (n.id === st.cur ? ' on' : '') + '" data-id="' + n.id + '"><b>' + esc(titleOf(n)) + '</b><small>' + new Date(n.at || now()).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</small></button>').join('') : '<div class="pl-empty">Nenhum rascunho ainda.</div>') + '</div></div>' +
          '<div class="rs-main">' + (cur ? '<textarea class="field-input rs-area" data-in="rstxt" placeholder="Escreva aqui. Salva sozinho…" spellcheck="true">' + esc(cur.text || '') + '</textarea><div class="rs-foot"><small data-el="rsaved">' + (st.saved ? 'Salvo às ' + st.saved : 'Salvamento automático') + '</small><button class="btn danger" data-act="del">' + Icons.sym('trash') + 'Apagar</button></div>' : '<div class="pl-empty big">' + Icons.sym('note') + '<b>Rascunho rápido</b><span>Toque em Novo rascunho para escrever algo que salva sozinho.</span><button class="btn primary" data-act="new">' + Icons.sym('plus') + 'Novo rascunho</button></div>') + '</div></div></section>';
        if (focus) { const a = q(body, '[data-in="rstxt"]'); if (a) a.focus(); }
      }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'rstxt') return;
        const cur = st.notes.find((n) => n.id === st.cur); if (!cur) return;
        cur.text = ev.target.value; cur.at = now();
        clearTimeout(st.timer); st.timer = setTimeout(() => { save(); const it = q(body, '.rs-item.on b'); if (it) it.textContent = titleOf(cur); }, 500);
      });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act],[data-id]'); if (!t) return;
        if (t.dataset.id) { st.cur = t.dataset.id; render(); return; }
        if (t.dataset.act === 'new') { const n = { id: U.uid(), text: '', at: now() }; st.notes.unshift(n); st.cur = n.id; save(); render(true); return; }
        if (t.dataset.act === 'del') { st.notes = st.notes.filter((n) => n.id !== st.cur); st.cur = st.notes.length ? st.notes[0].id : null; save(); render(); UI.toast('Rascunho apagado', 1300); return; }
      });
      render();
      return { onClose() { clearTimeout(st.timer); if (st.notes.some((n) => n.text !== undefined)) K.writeJSON(PATH, st.notes); return true; } };
    },
    menus(win) { return [{ title: 'Rascunho', items: [{ label: 'Novo rascunho', icon: 'plus', action: () => { const b = win.el.querySelector('[data-act="new"]'); if (b) b.click(); } }, { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Tarefas Mamute — lista de tarefas local
     ====================================================================== */
  registerApp({
    id: 'tarefas', name: 'Tarefas Mamute', icon: 'tarefas', w: 0.9, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const PATH = K.home('Library', 'Tarefas', 'tasks.json');
      const st = { tasks: K.readJSON(PATH, []), filter: 'all' };
      if (!Array.isArray(st.tasks)) st.tasks = [];
      const save = () => K.writeJSON(PATH, st.tasks);
      function render() {
        const list = st.tasks.filter((t) => st.filter === 'all' || (st.filter === 'open' ? !t.done : t.done));
        const open = st.tasks.filter((t) => !t.done).length;
        body.innerHTML = '<section class="app-root pl pl-tf" data-app="tarefas">' +
          '<div class="pl-row"><input class="field-input grow" type="text" maxlength="140" placeholder="O que precisa fazer?" data-in="tfin"><button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Adicionar</button></div>' +
          '<div class="pl-chips">' + [['all', 'Todas (' + st.tasks.length + ')'], ['open', 'A fazer (' + open + ')'], ['done', 'Concluídas (' + (st.tasks.length - open) + ')']].map((c) => '<button class="chip' + (st.filter === c[0] ? ' on' : '') + '" data-filter="' + c[0] + '">' + c[1] + '</button>').join('') + '<button class="chip" data-act="clear">Limpar concluídas</button></div>' +
          '<div class="pl-list">' + (list.length ? list.map((t) => '<div class="pl-item' + (t.done ? ' done' : '') + '"><button class="tf-check' + (t.done ? ' on' : '') + '" data-act="toggle" data-id="' + t.id + '" aria-label="Concluir tarefa">' + (t.done ? Icons.sym('check') : '') + '</button><span class="pl-item-tx"><b>' + esc(t.text) + '</b><small>' + new Date(t.at || Date.now()).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</small></span><button class="icon-btn" data-act="del" data-id="' + t.id + '" aria-label="Apagar tarefa">' + Icons.sym('trash') + '</button></div>').join('') : '<div class="pl-empty">' + (st.filter === 'done' ? 'Nada concluído ainda.' : 'Nenhuma tarefa por aqui.') + '</div>') + '</div>' +
          '<div class="pl-note">A lista fica em ~/Library/Tarefas/tasks.json, dentro da pasta Mamute OS.</div></section>';
      }
      function add() {
        const inp = q(body, '[data-in="tfin"]'); const v = (inp.value || '').trim(); if (!v) return;
        st.tasks.unshift({ id: U.uid(), text: v, done: false, at: Date.now() }); save(); render(); const i2 = q(body, '[data-in="tfin"]'); if (i2) i2.focus(); U.haptic(6);
      }
      body.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset.in === 'tfin') { ev.preventDefault(); add(); } });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act],[data-filter]'); if (!t) return;
        if (t.dataset.filter) { st.filter = t.dataset.filter; render(); return; }
        const a = t.dataset.act;
        if (a === 'add') { add(); return; }
        if (a === 'toggle') { const x = st.tasks.find((y) => y.id === t.dataset.id); if (x) { x.done = !x.done; save(); render(); U.haptic(6); } return; }
        if (a === 'del') { st.tasks = st.tasks.filter((y) => y.id !== t.dataset.id); save(); render(); return; }
        if (a === 'clear') { const n = st.tasks.filter((y) => !y.done).length; st.tasks = st.tasks.filter((y) => !y.done); save(); render(); UI.toast(n ? n + ' concluída(s) removida(s)' : 'Nada para limpar', 1400); return; }
      });
      render();
      return { onClose() { save(); return true; } };
    },
    menus(win) { return [{ title: 'Tarefas', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Bússola Mamute — usa o magnetômetro quando o aparelho expõe
     ====================================================================== */
  registerApp({
    id: 'bussola', name: 'Bússola Mamute', icon: 'bussola', w: 0.86, h: 0.9, minW: 280, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { heading: null, ok: false, got: false };
      const CARDS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
      let ticks = '';
      for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180; const r1 = i % 18 === 0 ? 40 : (i % 6 === 0 ? 44 : 46); ticks += '<line x1="' + (50 + Math.sin(a) * r1).toFixed(1) + '" y1="' + (50 - Math.cos(a) * r1).toFixed(1) + '" x2="' + (50 + Math.sin(a) * 48).toFixed(1) + '" y2="' + (50 - Math.cos(a) * 48).toFixed(1) + '" stroke="rgba(255,255,255,' + (i % 18 === 0 ? '.9' : '.38') + ')" stroke-width="' + (i % 18 === 0 ? 1.6 : 0.7) + '"/>'; }
      body.innerHTML = '<section class="app-root pl pl-bu" data-app="bussola">' +
        '<div class="bu-dial"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.28)" stroke-width="1"/><g class="bu-ticks">' + ticks + '</g><g class="bu-needle" data-el="needle"><path d="M50 16l6.5 34h-13z" fill="#ff5252"/><path d="M50 84l6.5-34h-13z" fill="#e8eefc"/><circle cx="50" cy="50" r="3.2" fill="#0e1626" stroke="#fff" stroke-width="1"/></g></svg></div>' +
        '<div class="bu-deg" data-el="bdeg">—</div><div class="bu-card" data-el="bcard">Aguardando sensor</div>' +
        '<div class="pl-note" data-el="bnote">Aponte o topo do aparelho para frente e gire devagar. Se o aparelho tiver bússola (magnetômetro), o Android entrega a direção ao app; sem esse sensor, não há como saber o norte. Movimente o aparelho em forma de 8 para calibrar.</div></section>';
      const needle = q(body, '[data-el="needle"]'), deg = q(body, '[data-el="bdeg"]'), card = q(body, '[data-el="bcard"]'), note = q(body, '[data-el="bnote"]');
      const onOrient = (e) => {
        let h = null;
        if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading;
        else if (e.alpha != null && (e.absolute === true || st.abs)) h = (360 - e.alpha) % 360;
        if (h == null || !Number.isFinite(h)) return;
        st.got = true; st.ok = true; st.heading = h;
        needle.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ' 50 50)');
        deg.textContent = Math.round(h) + '°';
        card.textContent = CARDS[Math.round(h / 45) % 8];
      };
      const absH = (e) => { st.abs = true; onOrient(e); };
      const relH = (e) => { if (!st.abs) onOrient(e); };
      try { window.addEventListener('deviceorientationabsolute', absH, true); } catch (e) {}
      window.addEventListener('deviceorientation', relH, true);
      const tmo = setTimeout(() => {
        if (!st.got) { card.textContent = 'Sem sensor de bússola'; deg.textContent = '—'; note.classList.add('warn'); note.textContent = 'Este aparelho ou navegador não expôs a bússola (evento deviceorientation). Em celulares Android com magnetômetro, abra o Mamute no aparelho e permita sensores; sem magnetômetro não há como medir o norte.'; }
      }, 2500);
      return { onClose() { clearTimeout(tmo); try { window.removeEventListener('deviceorientationabsolute', absH, true); } catch (e) {} window.removeEventListener('deviceorientation', relH, true); return true; } };
    },
    menus(win) { return [{ title: 'Bússola', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Nível Mamute — nível de bolha com o acelerômetro
     ====================================================================== */
  registerApp({
    id: 'nivel', name: 'Nível Mamute', icon: 'nivel', w: 0.86, h: 0.9, minW: 280, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { got: false };
      body.innerHTML = '<section class="app-root pl pl-nv" data-app="nivel">' +
        '<div class="nv-stage"><div class="nv-ring"><i></i><i></i></div><div class="nv-bubble" data-el="bub"></div><div class="nv-cross"></div></div>' +
        '<div class="nv-vals"><div><small>Inclinação (frente/trás)</small><b data-el="pitch">—</b></div><div><small>Lado a lado</small><b data-el="roll">—</b></div><div><small>Estado</small><b data-el="state">Aguardando sensor</b></div></div>' +
        '<div class="pl-note" data-el="nnote">Deite o aparelho numa superfície plana para ver se está nivelado. O Mamute usa o acelerômetro (evento devicemotion); se o aparelho ou navegador não expuser esse sensor, não há medição.</div></section>';
      const bub = q(body, '[data-el="bub"]'), pe = q(body, '[data-el="pitch"]'), re = q(body, '[data-el="roll"]'), se = q(body, '[data-el="state"]'), note = q(body, '[data-el="nnote"]');
      const onMotion = (e) => {
        const g = e.accelerationIncludingGravity; if (!g || g.x == null) return;
        const x = g.x, y = g.y, z = g.z || 0;
        const roll = Math.atan2(x, Math.hypot(y, z)) * 180 / Math.PI;
        const pitch = Math.atan2(y, Math.hypot(x, z)) * 180 / Math.PI;
        st.got = true;
        pe.textContent = pitch.toFixed(1).replace('.', ',') + '°';
        re.textContent = roll.toFixed(1).replace('.', ',') + '°';
        const max = 24; const cx = Math.max(-max, Math.min(max, roll)), cy = Math.max(-max, Math.min(max, pitch));
        bub.style.transform = 'translate(calc(-50% + ' + (cx / max * 34).toFixed(1) + 'px), calc(-50% + ' + (cy / max * 34).toFixed(1) + 'px))';
        const lvl = Math.abs(roll) < 1.5 && Math.abs(pitch) < 1.5;
        se.textContent = lvl ? 'Nivelado' : 'Inclinado';
        se.classList.toggle('ok', lvl);
        bub.classList.toggle('ok', lvl);
      };
      window.addEventListener('devicemotion', onMotion, true);
      const tmo = setTimeout(() => { if (!st.got) { se.textContent = 'Sem acelerômetro'; note.classList.add('warn'); note.textContent = 'Este aparelho ou navegador não expôs o acelerômetro (evento devicemotion). Em celulares Android reais o sensor costuma existir; aqui não há medição.'; } }, 2500);
      return { onClose() { clearTimeout(tmo); window.removeEventListener('devicemotion', onMotion, true); return true; } };
    },
    menus(win) { return [{ title: 'Nível', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Contatos Mamute — contatos locais (também aparecem no Spotlight)
     ====================================================================== */
  registerApp({
    id: 'contatos', name: 'Contatos Mamute', icon: 'contatos', w: 0.92, h: 0.9, minW: 300, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const PATH = K.home('Library', 'Contatos', 'contacts.json');
      const st = { list: K.readJSON(PATH, []), q: '', sel: null };
      if (!Array.isArray(st.list)) st.list = [];
      const save = () => { K.writeJSON(PATH, st.list); Bus.emit('contacts', {}); };
      const initials = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
      function render() {
        const ql = st.q.trim().toLowerCase();
        const list = st.list.filter((c) => !ql || (c.name + ' ' + (c.phone || '') + ' ' + (c.email || '')).toLowerCase().indexOf(ql) >= 0).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'pt-BR'));
        const cur = st.list.find((c) => c.id === st.sel);
        body.innerHTML = '<section class="app-root pl pl-ct" data-app="contatos">' +
          '<div class="pl-row"><div class="pl-search grow">' + Icons.sym('search') + '<input class="field-input" type="search" placeholder="Pesquisar contato" data-in="cq" value="' + esc(st.q) + '"></div><button class="btn primary" data-act="add">' + Icons.sym('plus') + 'Novo contato</button></div>' +
          '<div class="ct-wrap"><div class="pl-list">' + (list.length ? list.map((c) => '<button class="pl-item ct-item' + (c.id === st.sel ? ' on' : '') + '" data-id="' + c.id + '"><span class="ct-ava" style="background:' + U.colorFromString(c.name || '?') + '">' + esc(initials(c.name)) + '</span><span class="pl-item-tx"><b>' + esc(c.name) + '</b><small>' + esc([c.phone, c.email].filter(Boolean).join(' · ') || 'sem telefone') + '</small></span></button>').join('') : '<div class="pl-empty">' + (st.list.length ? 'Nenhum contato com esse nome.' : 'Nenhum contato ainda. Toque em Novo contato.') + '</div>') + '</div>' +
          '<div class="ct-detail">' + (cur ? '<div class="ct-ava big" style="background:' + U.colorFromString(cur.name || '?') + '">' + esc(initials(cur.name)) + '</div><div class="ct-name">' + esc(cur.name) + '</div>' + (cur.phone ? '<div class="ct-line">' + Icons.sym('clock') + '<span>' + esc(cur.phone) + '</span><button class="icon-btn" data-act="copy" data-v="' + esc(cur.phone) + '" aria-label="Copiar telefone">' + Icons.sym('copy') + '</button></div>' : '') + (cur.email ? '<div class="ct-line">' + Icons.sym('text') + '<span>' + esc(cur.email) + '</span><button class="icon-btn" data-act="copy" data-v="' + esc(cur.email) + '" aria-label="Copiar e-mail">' + Icons.sym('copy') + '</button></div>' : '') + (cur.note ? '<div class="ct-note">' + esc(cur.note) + '</div>' : '') + '<div class="pl-row pl-center"><button class="btn" data-act="edit">' + Icons.sym('paintbrush') + 'Editar</button><button class="btn danger" data-act="del">' + Icons.sym('trash') + 'Apagar</button></div>' : '<div class="pl-empty">Selecione um contato para ver os detalhes.</div>') + '</div></div>' +
          '<div class="pl-note">Os contatos ficam só neste aparelho (~/Library/Contatos/contacts.json) e aparecem também na busca do Spotlight.</div></section>';
      }
      async function form(c) {
        const r = await UI.sheet({ title: c ? 'Editar contato' : 'Novo contato', inputs: [{ name: 'name', label: 'Nome', value: c ? c.name : '' }, { name: 'phone', label: 'Telefone', value: c ? c.phone || '' : '' }, { name: 'email', label: 'E-mail', value: c ? c.email || '' : '' }, { name: 'note', label: 'Observação (opcional)', value: c ? c.note || '' : '' }], confirmLabel: c ? 'Salvar' : 'Adicionar' });
        if (!r || !String(r.name || '').trim()) return;
        if (c) { Object.assign(c, { name: String(r.name).trim(), phone: String(r.phone || '').trim(), email: String(r.email || '').trim(), note: String(r.note || '').trim() }); }
        else { const n = { id: U.uid(), name: String(r.name).trim(), phone: String(r.phone || '').trim(), email: String(r.email || '').trim(), note: String(r.note || '').trim(), at: Date.now() }; st.list.push(n); st.sel = n.id; }
        save(); render(); UI.toast(c ? 'Contato atualizado' : 'Contato guardado', 1400);
      }
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'cq') { st.q = ev.target.value; const pos = ev.target.selectionStart; render(); const i = q(body, '[data-in="cq"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } } });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-id],[data-act]'); if (!t) return;
        if (t.dataset.id && t.classList.contains('ct-item')) { st.sel = t.dataset.id; render(); return; }
        const a = t.dataset.act; const cur = st.list.find((c) => c.id === st.sel);
        if (a === 'add') { form(null); return; }
        if (a === 'edit' && cur) { form(cur); return; }
        if (a === 'del' && cur) { st.list = st.list.filter((c) => c.id !== cur.id); st.sel = null; save(); render(); UI.toast('Contato apagado', 1300); return; }
        if (a === 'copy') { K.copy(t.dataset.v, 'Copiado'); return; }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Contatos', items: [{ label: 'Novo contato', icon: 'plus', action: () => { const b = win.el.querySelector('[data-act="add"]'); if (b) b.click(); } }, { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Desenho Mamute — bloco de desenho que salva PNG em Imagens
     ====================================================================== */
  registerApp({
    id: 'desenho', name: 'Desenho Mamute', icon: 'desenho', w: 0.95, h: 0.92, minW: 300, minH: 330, top: 0.2, singleton: true,
    mount(body, win) {
      const COLORS = ['#0f172a', '#ef4444', '#f97316', '#eab308', '#22c55e', '#0ea5e9', '#6366f1', '#a855f7', '#ec4899', '#ffffff'];
      const st = { color: '#0f172a', size: 4, eraser: false, drawing: false, last: null };
      body.innerHTML = '<section class="app-root pl pl-dw" data-app="desenho">' +
        '<div class="dw-bar"><div class="dw-colors">' + COLORS.map((c) => '<button class="dw-col' + (c === st.color ? ' on' : '') + '" data-col="' + c + '" style="background:' + c + '" aria-label="Cor ' + c + '"></button>').join('') + '</div><label class="dw-size">Traço<input type="range" min="1" max="24" value="4" data-in="dwsize" aria-label="Tamanho do traço"></label><button class="btn dw-eraser" data-act="eraser">' + Icons.sym('restore') + 'Borracha</button><button class="btn" data-act="clear">' + Icons.sym('trash') + 'Limpar</button><button class="btn primary" data-act="save">' + Icons.sym('download') + 'Salvar PNG</button></div>' +
        '<div class="dw-stage"><canvas class="dw-canvas" width="960" height="540" aria-label="Área de desenho"></canvas></div>' +
        '<div class="pl-note">O desenho é salvo em Imagens/Desenho Mamute. Use o dedo ou o mouse; a borracha apaga com o fundo branco.</div></section>';
      const cv = q(body, '.dw-canvas'), ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); st.drawing = true; st.last = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (er) {} U.haptic(4); });
      cv.addEventListener('pointermove', (e) => {
        if (!st.drawing) return; e.preventDefault();
        const p = pos(e);
        ctx.strokeStyle = st.eraser ? '#ffffff' : st.color; ctx.lineWidth = st.eraser ? st.size * 3 : st.size;
        ctx.beginPath(); ctx.moveTo(st.last.x, st.last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); st.last = p;
      });
      const up = () => { st.drawing = false; };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'dwsize') st.size = Number(ev.target.value) || 4; });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-col],[data-act]'); if (!t) return;
        if (t.dataset.col) { st.color = t.dataset.col; st.eraser = false; body.querySelectorAll('.dw-col').forEach((b) => b.classList.toggle('on', b.dataset.col === st.color)); body.classList.remove('dw-eraser-on'); return; }
        const a = t.dataset.act;
        if (a === 'eraser') { st.eraser = !st.eraser; body.classList.toggle('dw-eraser-on', st.eraser); return; }
        if (a === 'clear') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height); UI.toast('Desenho limpo', 1200); return; }
        if (a === 'save') { cv.toBlob(async (blob) => { if (!blob) { UI.toast('Não deu para salvar', 1400); return; } const p = await K.saveBlob(blob, K.home('Imagens', 'Desenho Mamute'), 'desenho-' + K.stamp() + '.png'); UI.toast(p ? 'Salvo em Imagens/Desenho Mamute' : 'Não deu para salvar em Imagens', 1800); }, 'image/png'); return; }
      });
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Desenho', items: [{ label: 'Salvar PNG', icon: 'download', action: () => { const b = win.el.querySelector('[data-act="save"]'); if (b) b.click(); } }, { label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Dados Mamute — dados, moeda e sorteio
     ====================================================================== */
  registerApp({
    id: 'dados', name: 'Dados Mamute', icon: 'dados', w: 0.9, h: 0.9, minW: 290, minH: 320, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { sides: 6, qty: 1, res: [], coin: '', pick: '', list: 'Sim\nNão\nTalvez' };
      const rnd = (n) => { try { const u = crypto.getRandomValues(new Uint32Array(1))[0]; return u % n; } catch (e) { return Math.floor(Math.random() * n); } };
      function render() {
        body.innerHTML = '<section class="app-root pl pl-dd" data-app="dados">' +
          '<div class="dd-card"><div class="pl-sub">' + Icons.sym('dice') + 'Dados</div><div class="pl-row"><label class="pl-field">Lados<select class="field-input" data-in="dds">' + [4, 6, 8, 10, 12, 20, 100].map((n) => '<option value="' + n + '"' + (n === st.sides ? ' selected' : '') + '>d' + n + '</option>').join('') + '</select></label><label class="pl-field">Quantos<select class="field-input" data-in="ddq">' + [1, 2, 3, 4].map((n) => '<option value="' + n + '"' + (n === st.qty ? ' selected' : '') + '> ' + n + '</option>').join('') + '</select></label><button class="btn primary" data-act="roll">' + Icons.sym('refresh') + 'Rolar</button></div><div class="dd-out" data-el="dres">' + (st.res.length ? st.res.map((n) => '<b>' + n + '</b>').join('') : '<small>Toque em Rolar</small>') + '</div>' + (st.res.length > 1 ? '<small class="dd-sum">Soma: ' + st.res.reduce((a, b) => a + b, 0) + '</small>' : '') + '</div>' +
          '<div class="dd-card"><div class="pl-sub">' + Icons.sym('banknote') + 'Moeda</div><div class="pl-row pl-center"><button class="btn primary" data-act="coin">' + Icons.sym('refresh') + 'Jogar moeda</button></div><div class="dd-out"><b data-el="coin">' + esc(st.coin || '—') + '</b></div></div>' +
          '<div class="dd-card"><div class="pl-sub">' + Icons.sym('list') + 'Sorteio</div><textarea class="field-input pl-area" rows="3" data-in="ddlist" placeholder="Um item por linha">' + esc(st.list) + '</textarea><div class="pl-row"><button class="btn primary" data-act="pick">' + Icons.sym('sparkles') + 'Sortear</button></div><div class="dd-out"><b data-el="pick">' + esc(st.pick || '—') + '</b></div></div>' +
          '<div class="pl-note">Os resultados usam gerador aleatório criptográfico do aparelho quando disponível. Nada é enviado para fora.</div></section>';
      }
      body.addEventListener('change', (ev) => { if (ev.target.dataset.in === 'dds') st.sides = Number(ev.target.value); if (ev.target.dataset.in === 'ddq') st.qty = Number(ev.target.value); });
      body.addEventListener('input', (ev) => { if (ev.target.dataset.in === 'ddlist') st.list = ev.target.value; });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        const a = t.dataset.act;
        if (a === 'roll') { st.res = []; for (let i = 0; i < st.qty; i++) st.res.push(1 + rnd(st.sides)); K.beep(520 + rnd(240), 70, 0.08, 'triangle'); U.haptic(8); render(); return; }
        if (a === 'coin') { st.coin = rnd(2) ? 'Cara' : 'Coroa'; K.beep(760, 90, 0.1, 'triangle'); U.haptic(8); render(); return; }
        if (a === 'pick') { const items = String(st.list || '').split('\n').map((x) => x.trim()).filter(Boolean); if (!items.length) { UI.toast('Escreva pelo menos um item', 1400); return; } st.pick = items[rnd(items.length)]; U.haptic(8); render(); return; }
      });
      render();
      return { onClose() { return true; } };
    },
    menus(win) { return [{ title: 'Dados', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });

  /* ======================================================================
     Metrônomo Mamute — clique por Web Audio
     ====================================================================== */
  registerApp({
    id: 'metronomo', name: 'Metrônomo Mamute', icon: 'metronomo', w: 0.86, h: 0.86, minW: 280, minH: 300, top: 0.25, singleton: true,
    mount(body, win) {
      const st = { bpm: 100, beats: 4, on: false, cur: 0, timer: null, taps: [] };
      body.innerHTML = '<section class="app-root pl pl-mt" data-app="metronomo">' +
        '<div class="mt-bpm"><b data-el="bpm">' + st.bpm + '</b><small>batidas por minuto</small></div>' +
        '<div class="mt-dots" data-el="dots"></div>' +
        '<div class="pl-row pl-center"><button class="btn primary" data-act="go">' + Icons.sym('play') + 'Iniciar</button><button class="btn" data-act="tap">Toque o ritmo</button></div>' +
        '<div class="mt-ctl"><label class="pl-field grow">Velocidade<input type="range" min="40" max="240" step="1" value="' + st.bpm + '" data-in="bpm" aria-label="Batidas por minuto"></label><label class="pl-field">Tempo<select class="field-input" data-in="beats">' + [2, 3, 4, 6].map((n) => '<option value="' + n + '"' + (n === st.beats ? ' selected' : '') + '>' + n + '/4</option>').join('') + '</select></label></div>' +
        '<div class="pl-note">O clique é gerado na hora, sem arquivo de áudio e sem internet. O primeiro tempo de cada compasso soa mais agudo.</div></section>';
      const dotsEl = q(body, '[data-el="dots"]');
      function dots() { dotsEl.innerHTML = ''; for (let i = 0; i < st.beats; i++) { const d = document.createElement('i'); if (i === 0) d.className = 'first'; dotsEl.appendChild(d); } }
      function pulse(i) { Array.from(dotsEl.children).forEach((d, k) => { d.classList.toggle('on', k === i); }); }
      function step() {
        const i = st.cur; st.cur = (st.cur + 1) % st.beats;
        K.beep(i === 0 ? 1320 : 880, 45, i === 0 ? 0.22 : 0.14, 'square');
        pulse(i); U.haptic(i === 0 ? 8 : 4);
      }
      function start() { stop(); st.on = true; st.cur = 0; step(); st.timer = setInterval(step, 60000 / st.bpm); const b = q(body, '[data-act="go"]'); if (b) b.innerHTML = Icons.sym('stop') + 'Parar'; }
      function stop() { clearInterval(st.timer); st.timer = null; st.on = false; const b = q(body, '[data-act="go"]'); if (b) b.innerHTML = Icons.sym('play') + 'Iniciar'; Array.from(dotsEl.children).forEach((d) => d.classList.remove('on')); }
      body.addEventListener('input', (ev) => {
        if (ev.target.dataset.in !== 'bpm') return;
        st.bpm = Number(ev.target.value) || 100; q(body, '[data-el="bpm"]').textContent = st.bpm;
        if (st.on) { clearInterval(st.timer); st.timer = setInterval(step, 60000 / st.bpm); }
      });
      body.addEventListener('change', (ev) => { if (ev.target.dataset.in === 'beats') { st.beats = Number(ev.target.value) || 4; st.cur = 0; dots(); } });
      body.addEventListener('click', (ev) => {
        const t = ev.target.closest('[data-act]'); if (!t) return;
        if (t.dataset.act === 'go') { if (st.on) stop(); else start(); return; }
        if (t.dataset.act === 'tap') {
          const now = Date.now(); st.taps = st.taps.filter((x) => now - x < 2500); st.taps.push(now);
          if (st.taps.length >= 2) { const gaps = []; for (let i = 1; i < st.taps.length; i++) gaps.push(st.taps[i] - st.taps[i - 1]); const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length; st.bpm = Math.max(40, Math.min(240, Math.round(60000 / avg))); const sl = q(body, '[data-in="bpm"]'); if (sl) sl.value = st.bpm; q(body, '[data-el="bpm"]').textContent = st.bpm; if (st.on) { clearInterval(st.timer); st.timer = setInterval(step, 60000 / st.bpm); } }
          K.beep(900, 40, 0.12, 'square'); return;
        }
      });
      dots(); pulse(-1);
      return { onClose() { stop(); return true; } };
    },
    menus(win) { return [{ title: 'Metrônomo', items: [{ label: 'Fechar', shortcut: '⌘W', action: () => WM.close(win) }] }]; },
  });
})();
