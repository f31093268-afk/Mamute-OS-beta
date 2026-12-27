<p align="center">
  <img src="docs/icon.png" width="128" alt="Ícone do Mamute">
</p>

<h1 align="center">Mamute</h1>

<p align="center">Um simulador de macOS para Android, em português e travado na horizontal, com Terminal de verdade — e todos os seus dados guardados só no seu aparelho.</p>

<p align="center">
  <a href="../../releases/latest"><b>⬇ Baixar o APK mais recente</b></a>
</p>

---

## O que é

O **Mamute** transforma o seu celular Android num "Mac" portátil: tela de bloqueio, Área de Trabalho com papel de parede, barra de menus, Dock, Launchpad, Spotlight, Central de Controle, janelas arrastáveis com os três botões coloridos e um conjunto de apps que imitam o macOS de perto — tudo desenhado para caber na tela na **posição horizontal (paisagem)** e ser usado com o dedo.

O visual é de macOS, mas a marca é própria: no lugar da maçã aparece um **mamute** (barra de menus, tela de bloqueio, tela de inicialização, ícone do app, Sobre Este Mac e Ajustes). Todos os ícones de apps e da interface são vetoriais (SVG) desenhados no estilo Big Sur, sem emoji como ícone principal.

Nada é enviado para lugar nenhum. Arquivos, notas, compromissos e ajustes ficam dentro do próprio app, no armazenamento privado do Android. A única coisa que o app faz na internet é perguntar ao GitHub se existe uma versão nova dele mesmo.

| Área de Trabalho | Terminal | Finder |
| --- | --- | --- |
| ![Área de Trabalho](docs/screenshots/desktop.jpg) | ![Terminal](docs/screenshots/terminal.jpg) | ![Finder](docs/screenshots/finder.jpg) |
| **Notas** | **Sobre Este Mac** | **Atualização de Software** |
| ![Notas](docs/screenshots/notas.jpg) | ![Sobre Este Mac](docs/screenshots/sobre-este-mac.jpg) | ![Atualização](docs/screenshots/atualizacao.jpg) |
| **Música** | **Ajustes do Sistema** | **Launchpad** |
| ![Música](docs/screenshots/musica.jpg) | ![Ajustes](docs/screenshots/ajustes.jpg) | ![Launchpad](docs/screenshots/launchpad.jpg) |
| **Tela de Bloqueio** | **Central de Controle** | **Calculadora** |
| ![Bloqueio](docs/screenshots/bloqueio.jpg) | ![Central de Controle](docs/screenshots/central-de-controle.jpg) | ![Calculadora](docs/screenshots/calculadora.jpg) |

## Novidades da versão 1.0.2

Passe de polimento visual: **as "coisinhas" ficaram menores, mais finas e mais caprichadas**, sem perder a usabilidade no celular deitado.

- **Barra de menus e Dock mais delicados**: barra de menus de 26 px (24 px em telas com 360 px de altura), texto e ícones menores, relógio e bateria mais discretos; Dock com ícones de 38 px, menos espaçamento e indicador de app aberto mais sutil.
- **Janelas mais leves**: barra de título de 30 px com gradiente suave e brilho na borda de cima, botões coloridos e título menores, animação de abrir mais curta e macia, cantos arredondados recalculados (12 px em janelas, 9 px em cartões) e sombras em camadas.
- **Textos e controles na medida**: botões, ícones de ação, chips, interruptores, campos de texto, menus, lápis de editar e botões do Terminal ficaram ~15–20 % menores, com cantos e espaçamentos proporcionais.
- **Apps repensados no detalhe**: Terminal com fonte e barra de teclas compactas; Finder com barra lateral mais estreita e grade mais densa; Notas com lista e folha de papel mais enxutas; Calculadora com visor e teclas menores; Calendário com células mais baixas e agenda mais fina; Música com capa, controles e barra de volume ajustados; Fotos com grade mais fechada; Sobre Este Mac, Ajustes e Atualização de Software com linhas, cartões, rosca de armazenamento e lápis reduzidos e mais alinhados.
- **Overlays refinados**: tela de bloqueio (relógio em peso leve, avatar e campo de senha menores), Launchpad (busca e ícones compactos, grade com animação em cascata), Spotlight, Central de Controle (cartões e interruptores menores), notificações, folhas de renomear e avisos (toasts).
- **Ícones com mais acabamento**: os ícones de apps ganharam uma sombra interna inferior (dão a sensação de vidro/lâmina iluminada por cima) e o ícone de app em execução no Dock ganhou um ponto de luz.
- **Degrau extra para telas pequenas**: em telas de 640×360 (altura ≤ 380 px) tudo encolhe mais um pouco — barra de menus de 24 px, barra lateral dos Ajustes e do Finder mais estreitas, ícones do Launchpad e do Sobre Este Mac menores, Fotos em 4 colunas.
- Tudo isso mora num arquivo só, `css/refino.css`, carregado por último — o visual anterior continua intacto como base.
- Versão 1.0.2 (versionCode 3), pacote continua `br.com.abc.macsim`, assinada com a mesma keystore — instala por cima da 1.0.1 e da 1.0.0.

## Novidades da versão 1.0.1

- **Tela travada em paisagem** (`sensorLandscape`): a interface inteira foi adaptada para o formato horizontal de celular (844×390, 640×360 e afins) — barra de menus compacta, Dock menor, janelas de largura total com área útil maior, Launchpad em grade, Central de Controle em duas colunas, tela de bloqueio em duas colunas (relógio à esquerda, usuário e senha à direita), Terminal com teclado de teclas na base, Calculadora com display à esquerda e teclado à direita, Calendário com a agenda ao lado da grade, Música com capa e controles lado a lado, Sobre Este Mac em duas colunas, Ajustes com barra lateral e conteúdo lado a lado, e Atualização de Software em cartões compactos. Em telas mais estreitas (≤ 700 px) os títulos dos menus dão lugar ao botão Atualizar.
- **Ícones refeitos**: Finder, Launchpad, Terminal, Notas, Calculadora, Calendário, Música, Fotos, Ajustes, Lixeira, TextEdit, Sobre Este Mac, Atualização, pastas, documentos, imagens, disco e usuário — todos em SVG com gradientes, brilho, aro de luz e sombra, além dos ícones da barra de menus, do Dock, dos Ajustes e o lápis de editar.
- **Marca Mamute**: novo símbolo (cabeça de mamute com topete, orelha, olho, tromba enrolada e presa) desenhado à mão em vetor, usado na barra de menus, na tela de bloqueio, na tela de inicialização, no Sobre Este Mac, nos Ajustes e no ícone do app.
- **Ícone do app refeito**: ícone adaptativo (fundo em gradiente índigo→violeta, mamute marfim com sombra, camada monocromática para o tema do Android 13+) e ícones legados quadrado e redondo em todas as densidades.
- **Correção**: o gráfico de rosca do Armazenamento (Sobre Este Mac) aparecia vazio por causa de um cálculo errado das fatias; agora as cores aparecem.
- Versão 1.0.1 (versionCode 2), pacote continua `br.com.abc.macsim`, assinada com a mesma keystore — instala por cima da 1.0.0.

## O que tem dentro

**Sistema**

- Tela de inicialização com o mamute e barra de progresso; tela de bloqueio com data, relógio grande e senha (a padrão é **1234**).
- Barra de menus com menu Mamute (Sobre Este Mac, Ajustes, Atualização, Bloquear Tela, Reiniciar, Desligar), nome do app ativo, botão **Atualizar**, Spotlight, Central de Controle, bateria e relógio.
- Dock com ícones, Launchpad com busca, Spotlight (busca apps, notas, arquivos e ações), Central de Controle com Wi-Fi/Bluetooth/AirDrop simulados, brilho, volume, modo escuro e atalho de atualização.
- Janelas com semáforo (fechar, minimizar, maximizar), arrastar pela barra de título, foco, redimensionamento e botão Voltar do Android integrado (fecha menus, janelas e overlays em ordem).
- Tema **Escuro** e **Claro**, 8 cores de destaque, 3 papéis de parede (Sequoia, Sonoma, Ventura), 6 avatares e nome de usuário/Mac editáveis.
- Gestos de toque: toque longo na Área de Trabalho para criar pasta, mudar papel de parede ou abrir Ajustes; toque longo num ícone para Abrir, Renomear (com lápis), Duplicar ou jogar no Lixeira.

**Apps**

- **Terminal** — um shell de verdade (simulado em JavaScript, rodando sobre o disco virtual do app) com **mais de 40 comandos**: `ls`, `cd`, `pwd`, `cat`, `echo`, `mkdir`, `touch`, `rm`, `mv`, `cp`, `grep`, `find`, `head`, `tail`, `wc`, `sort`, `uniq`, `tree`, `open`, `date`, `whoami`, `hostname`, `uname`, `sw_vers`, `uptime`, `df`, `du`, `history`, `which`, `env`, `ps`, `man`, `sudo`, `pbcopy`, `pbpaste`, `seq`, `neofetch`, `clear`, `exit`… com pipes (`|`), redirecionamento (`>`, `>>`), variáveis (`$HOME`, `~`), curingas (`*`), histórico (↑/↓), autocompletar com Tab, cores ANSI e barra de teclas (esc, tab, ctrl-c, ⌫, setas). `curl`, `wget`, `ping`, `ssh` etc. respondem que não há rede — de propósito.
- **Finder** — navegação por pastas com barra lateral (Área de Trabalho, Documentos, Downloads, Imagens, Música, Filmes, Lixeira), voltar/avançar, nova pasta, renomear com lápis, mover para o Lixeira, esvaziar Lixeira, grades e listas.
- **TextEdit** — abre e edita qualquer arquivo de texto do disco virtual; o lápis liga o modo de edição, o texto salva sozinho, mostra contagem de palavras e permite aumentar/diminuir a letra.
- **Notas** — notas com título, busca, lápis para renomear, lixeira, criação com um toque e data de modificação; tudo salvo no aparelho.
- **Calculadora** — calculadora estilo macOS com as teclas redondas e display grande.
- **Calendário** — mês inteiro, navegação entre meses, lista de eventos do dia e criação/remoção de compromissos.
- **Música** — player com capa, barra de progresso arrastável, play/pause, reiniciar, repetir, silenciar e volume, tocando de verdade uma faixa de demonstração incluída no app.
- **Fotos** — galeria em grade com visualização em tela cheia.
- **Sobre Este Mac** — o cartão do Mac com chip, memória, número de série, macOS, armazenamento em barras coloridas e **lápis** para editar nome, chip, memória, série e modelo.
- **Ajustes do Sistema** — Aparência (tema e cor de destaque), Papel de Parede, Dock (tamanho), Usuário (nome, avatar, senha), Sobre, Atualização de Software, Armazenamento e Privacidade (com opção de apagar todos os dados do simulador).
- **Atualização de Software** — veja abaixo.

## Atualização automática (botão "Atualizar")

O botão **Atualizar** fica sempre visível na barra de menus (e também aparece na Central de Controle e em Ajustes → Atualização de Software). Ele faz o ciclo completo:

1. **Verifica** a Release mais recente do repositório `f31093268-afk/ABC` no GitHub (API pública de releases).
2. Compara a versão da Release com a versão instalada. Se houver uma nova, mostra as novidades e o botão **Baixar e Instalar** (e uma notificação).
3. **Baixa** o APK anexado à Release (tem preferência pelo arquivo `Mamute-*.apk`) para o cache do app, com barra de progresso e conferência de SHA-256 quando o GitHub informa o hash.
4. **Abre o instalador do Android** para esse APK (via `FileProvider` próprio, só leitura). O Android sempre pede uma confirmação — toque em **Instalar**. Na primeira vez o sistema pode pedir para permitir "Instalar apps desconhecidos" para o Mamute; o app abre essa tela para você e depois é só tocar em Instalar de novo.
5. Ao abrir, o app verifica sozinho ao iniciar (no máximo uma vez a cada 6 horas, e isso pode ser desligado nos Ajustes).

Para que isso funcione, cada versão nova precisa ser publicada como uma **Release** do GitHub com o APK anexado — veja [Publicando uma nova versão](#publicando-uma-nova-versão).

## Privacidade

- **Nenhum dado do usuário sai do aparelho.** Sem contas, sem analytics, sem anúncios, sem nuvem, sem SDKs de terceiros.
- Arquivos do "Mac" ficam em `files/macdisk` (sandbox privado do app); ajustes em `SharedPreferences`; o WebView do app está trancado no endereço local `file:///android_asset/mac/index.html`.
- A permissão de internet é usada **apenas** para consultar a Release do GitHub e baixar o APK oficial da atualização.
- O app não tem permissão de armazenamento externo, câmera, microfone, contatos ou localização.

## Instalar

1. Baixe o APK na página de [Releases](../../releases/latest).
2. Toque no arquivo e permita "instalar apps desconhecidos" para o navegador/gerenciador de arquivos, se o Android pedir.
3. Abra o **Mamute** (segure o celular na horizontal). A senha padrão da tela de bloqueio é **1234** (dá para trocar em Ajustes → Usuário).

Quem já tem a 1.0.0 ou a 1.0.1 instalada pode simplesmente tocar em **Atualizar** dentro do app: ele encontra a 1.0.2, baixa e abre o instalador.

Requisitos: Android 7.0 (API 24) ou mais recente, com Android System WebView atualizado.

## Compilar

O projeto não usa Gradle nem Android Studio: é um `build.sh` que chama as ferramentas de linha de comando do SDK do Android.

```bash
# Requisitos: JDK 17+ (javac), Android SDK com platforms/android-36 e build-tools/36.0.0
ANDROID_SDK=/caminho/do/android-sdk ./build.sh
# gera dist/Mamute-v1.0.2.apk (assinado)
```

O script: gera `BuildConfig.java` → `aapt2 compile` + `aapt2 link` (recursos, ícones e assets) → `javac` (Java 8, contra `android.jar`) → `d8` → `zipalign` → `apksigner`.

Os ícones do app são gerados por `python3 tools/make_icons.py` (lê o desenho do mamute de `assets/mac/js/icons.js` e renderiza com o Chromium); as capturas deste README saem de `python3 tools/shoot.py`, e os testes funcionais de `python3 tools/functest.py`.

Estrutura:

```
app/src/main/java/br/com/abc/macsim/   camada Android (MainActivity, Bridge, Fs, Updater, ApkProvider)
app/src/main/assets/mac/               interface do "macOS" (HTML/CSS/JS, fontes, imagens, áudio)
app/src/main/res/                      ícone adaptativo + ícones legados + tema
keystore/abc-release.jks               chave de assinatura (veja abaixo)
build.sh                               build completo do APK
docs/                                  ícone e capturas para este README
tools/                                 scripts usados no desenvolvimento (gerar ícones, capturas, testes)
```

## Assinatura e keystore

Para que uma versão nova possa ser instalada **por cima** da anterior, todas precisam ser assinadas com a mesma chave. Por isso a chave está neste repositório, junto com a senha:

| Item | Valor |
| --- | --- |
| Arquivo | `keystore/abc-release.jks` |
| Alias | `abc` |
| Senha do keystore e da chave | `abc-macos-2026` |
| Tipo | RSA 2048, validade 10.000 dias |
| SHA-256 do certificado | `A8:BF:69:8D:76:91:77:50:8F:E2:89:34:75:A4:96:E3:FA:F4:10:3F:15:A3:65:CA:FD:99:27:00:68:71:F1:AA` |

> A chave é pública de propósito (é um app pessoal, sem segredos). Guarde bem o arquivo: se ele for trocado, quem já tem o app instalado não conseguirá atualizar por cima e precisará desinstalar antes.

## Publicando uma nova versão

1. Edite `build.sh` e aumente `VERSION_NAME` e `VERSION_CODE` (ex.: `1.1.0` e `3`).
2. Rode `./build.sh` → sai `dist/Mamute-v1.1.0.apk`.
3. Faça commit e push.
4. Publique a Release com a tag igual à versão e o APK anexado:

```bash
gh release create v1.1.0 dist/Mamute-v1.1.0.apk \
  --title "Mamute v1.1.0" \
  --notes "O que mudou nesta versão…"
```

Em até 6 horas (ou assim que o app abrir), o botão **Atualizar** no app já enxerga a versão nova.

## O que foi testado

- Interface web (o "macOS" em si) executada em Chromium headless **em paisagem**: 844×390 (celular comum, densidade 2×, toque) em todas as telas — inicialização, bloqueio, Área de Trabalho (tema escuro e claro), Terminal, Finder, Notas (lista, editor e renomear), Calculadora, Calendário, Música, Fotos, TextEdit, Sobre Este Mac, todos os painéis de Ajustes, Launchpad, Spotlight, Central de Controle e os estados da Atualização de Software (ociosa, verificando, disponível) — e também em 640×360 para conferir telas mais estreitas. As capturas da 1.0.2 foram conferidas uma a uma depois do passe de refino (inclusive os rótulos da barra lateral dos Ajustes, que foram ajustados para não cortar).
- Testes funcionais automatizados em 844×390: fluxo completo de atualização (verificar → 1.1.0 → baixar com progresso → abrir instalador), comandos digitados no Terminal com autocompletar e acentos, renomear nota com o lápis, criar nota, 7+8=15 na Calculadora, bloqueio com senha errada/certa, botão Voltar fechando janelas em ordem, e verificação de que a interface não faz nenhuma requisição externa (só `localStorage`).
- Ícones: folha de contato gerada com todos os ícones (de 16 px a 300 px) e o ícone do app em camadas (fundo, frente, monocromático) mais os legados quadrado e redondo.
- APK: compilado, alinhado e assinado; assinatura e manifesto conferidos com `apksigner` e `aapt2 dump badging` (rótulo **Mamute**, versionCode 3, versionName 1.0.2, mesmo certificado da 1.0.0 e da 1.0.1, SHA-256 `449962a7480dcdf9291ecfa6a1758680de50992f71abd508b8f934fdb60be56c`); download público da Release conferido byte a byte.

## O que não foi testado

- **Execução num aparelho Android real**: o ambiente de desenvolvimento não tem emulador nem aparelho, então a camada Android (WebView, bridge `Native`, gravação de arquivos, download do APK e abertura do instalador do sistema) foi revisada no código e compilada, mas não executada. O primeiro uso real deve ser observado com atenção — principalmente a rotação travada, o download e a instalação da atualização.
- **Atualização 1.0.1 → 1.0.2 num aparelho de verdade**: o fluxo foi validado com o GitHub simulado e a Release v1.0.2 está publicada com o APK anexado; a instalação por cima da versão anterior (mesma chave) ainda não foi feita em um celular.
