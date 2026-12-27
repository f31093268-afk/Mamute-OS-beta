<p align="center">
  <img src="docs/icon.png" width="128" alt="Ícone do Mamute">
</p>
<h1 align="center">Mamute OS</h1>
<p align="center">Um sistema "de bolso" para Android, em português e travado na horizontal — com configuração inicial, Loja Mamute, terminal funcional, pasta própria <b>Mamute OS</b>, a IA Freefall, efeito gênio ao minimizar janelas e escala automática para qualquer tela. Seus dados ficam só no seu aparelho.</p>
<p align="center">
  <a href="../../releases/latest"><b>⬇ Baixar o APK mais recente</b></a>
</p>
---

## O que é

O **Mamute OS** transforma o seu celular Android num "computador" portátil: tela de inicialização, configuração inicial em 5 passos, Área de Trabalho com widgets e papel de parede, barra de menus, Dock flutuante, Launchpad, Spotlight, Central de Controle, janelas arredondadas arrastáveis e um conjunto de apps que cobrem o dia a dia — tudo desenhado para caber na tela na **posição horizontal (paisagem)** e ser usado com o dedo.

O visual segue o **Cutefish OS** ([cutefish.org](https://cutefish.org/)): paleta clara e azulada por padrão (com tema escuro opcional), Dock translúcido e arredondado, barra de menus fina, janelas claras com cantos suaves e sombras leves. A marca é própria: no lugar da maçã aparece um **mamute**, e **todos os apps levam "Mamute" no nome** — Arquivos Mamute, Terminal Mamute, Loja Mamute, Freefall Mamute — com um selo do mamute no canto de cada ícone.

Nada é enviado para lugar nenhum sem você pedir. Arquivos, notas, compromissos, senha e ajustes ficam dentro da pasta **Mamute OS** no aparelho. O app só acessa a internet para: perguntar ao GitHub se existe uma versão nova dele mesmo; abrir links e pesquisas no **Chrome/Firefox** que você escolher; e, se você configurar uma chave de IA no Freefall, falar com o provedor que você escolheu.

| Área de Trabalho | Loja Mamute | Freefall Mamute |
| --- | --- | --- |
| ![Área de Trabalho](docs/screenshots/desktop.jpg) | ![Loja Mamute](docs/screenshots/loja.jpg) | ![Freefall Mamute](docs/screenshots/freefall.jpg) |
| **Configuração inicial** | **Ajustes → Aparelho** | **Terminal com dados reais** |
| ![Configuração inicial](docs/screenshots/configuracao.jpg) | ![Ajustes Aparelho](docs/screenshots/ajustes-aparelho.jpg) | ![Terminal](docs/screenshots/terminal.jpg) |
| **Efeito gênio** | **Monitor Mamute** | **Cinema Mamute** |
| ![Efeito gênio](docs/screenshots/efeito-genio.jpg) | ![Monitor](docs/screenshots/monitor.jpg) | ![Cinema](docs/screenshots/cinema.jpg) |
| **Arquivos Mamute** | **Notas Mamute** | **Launchpad** |
| ![Arquivos](docs/screenshots/arquivos.jpg) | ![Notas](docs/screenshots/notas.jpg) | ![Launchpad](docs/screenshots/launchpad.jpg) |
| **Em 640×360** | **Em 740×360** | **Em tablet (1024×640)** |
| ![640×360](docs/screenshots/desktop-640.jpg) | ![740×360](docs/screenshots/desktop-740.jpg) | ![Tablet](docs/screenshots/desktop-tablet.jpg) |

Mais capturas em [`docs/screenshots/`](docs/screenshots/).

## Novidades da versão 1.3.0

### Configuração inicial obrigatória (5 passos)
Na primeira abertura (e quando você pedir em Ajustes → Aparelho → *Reabrir configuração inicial*) o Mamute OS mostra um assistente em tela cheia que **não pode ser pulado**: Boas-vindas → Seu perfil (nome, nome curto da conta e cor do avatar) → Visual (tema claro/escuro, papel de parede e cor de destaque) → Senha (abrir sem senha, o padrão, ou usar senha) → Privacidade (duas confirmações). O botão Voltar do Android não fecha o assistente no meio; os dados só são gravados no último passo, e o nome do aparelho é preenchido com o modelo real do celular.

### Pasta Mamute OS: tudo num lugar só
Todo o "disco" do Mamute OS mora numa pasta chamada **Mamute OS** (`Android/data/br.com.abc.macsim/files/Mamute OS`), com Área de Trabalho, Documentos, Downloads, Imagens, Música, Filmes, Biblioteca, Aplicativos, Usuários, Lixeira e System/Logs. Instalações antigas que guardavam os dados em `files/macdisk` são migradas automaticamente. Ao desinstalar o Mamute OS, a pasta vai junto — o Android apaga os dados do app. Fotos e vídeos que você importar são **copiados para dentro** dessa pasta; nada fica fora dela.

### Loja Mamute (instalar e desinstalar de verdade)
A **Loja Mamute** traz 12 apps conhecidos (Chrome, Firefox, Steam, Discord, Spotify, WhatsApp, Telegram, Instagram, YouTube, Netflix, Twitch e Gmail), com busca, categorias, aba **Instalados** e contagem de espaço. Instalar cria a pasta `/Aplicativos/<app>.app` (com `app.json`, `Leia-me.txt` e `Dados`) e a pasta de dados `~/Library/Application Support/<app>`, registra o app na Área de Trabalho/Launchpad/Spotlight e grava um registro em `/System/Logs/loja.log`. Desinstalar **apaga as duas pastas**, remove o registro, fecha as janelas abertas e devolve o espaço — com confirmação antes.

Dentro do app instalado há atalhos que abrem o site oficial ou pesquisam no **navegador padrão do aparelho** (Chrome/Firefox) e um botão para abrir a página na Play Store. O que a Loja instala são apps/atalhos locais do Mamute OS (páginas web abertas no navegador); o Mamute não baixa nem instala APKs de terceiros.

### Terminal funcional com dados reais e pacotes
O Terminal Mamute ganhou comandos novos que leem o aparelho de verdade (via a ponte Android): `sysinfo` (18 linhas com modelo, fabricante, Android, patch, kernel, uptime, RAM, núcleos, ABI, tela, WebView, bateria, armazenamento, pasta Mamute OS), `free`, `df` (com o aparelho e a linha da pasta Mamute OS), `uname`, `uptime`, `getprop`, `lscpu`, `lsblk`, `stat`, `file` e **`pkg`** (`pkg list`, `pkg search`, `pkg install <id>`, `pkg remove <id>`, `pkg info <id>`) — que instala e remove apps da Loja pelo terminal, com autocompletar. O `neofetch` agora mostra dados reais, e `open -a` também abre apps instalados pela Loja.

### Freefall Mamute: a IA que vê a tela e age
O **Freefall Mamute** é inspirado no projeto open-source [Freefall](https://github.com/walidboulanouar/freefall) (licença MIT, site oficial [freefall.run](https://freefall.run)) e implementado do zero no Mamute. Ele tira um retrato da tela (lista de janelas, elementos interativos e, no Android, uma captura do WebView), pergunta ao modelo o que fazer e executa passos como `open`, `click`, `type`, `key`, `point`, `say` e `done`, com um ponteiro visual mostrando onde agiria.

- **Modos**: **Demo** (sem chave, só Dry-run e Guide), **Dry-run** (mostra o plano e não clica em nada), **Background** (age em janelas do Mamute OS sem captura), **Drive** (age como se estivesse usando o celular, com sua permissão na primeira vez) e **Guide** (só aponta onde ficaria, sem alterar nada).
- **Provedores**: Demo, OpenAI, Gemini, OpenRouter, Anthropic e servidor local compatível com OpenAI (ex.: Ollama em `http://10.0.2.2:11434/v1`). Você escolhe o modelo; a chave fica só no armazenamento privado do app, nunca é exibida de volta e só é enviada ao provedor escolhido quando você pede algo.
- **Parar**: **Esc duas vezes** (ou o botão Parar, ou o Voltar do Android) interrompe na hora.
- **Privacidade**: sem chave configurada, nada sai do aparelho — o modo Demo funciona offline.

### Sem buscador próprio: Chrome e Firefox
O buscador interno do Mamute foi removido. O Spotlight e o Freefall agora oferecem **"Pesquisar no navegador"**, que abre uma pesquisa do Google no navegador padrão do aparelho, tentando nesta ordem: Chrome, Firefox, Firefox Beta, Brave, Edge, Opera e, por fim, qualquer navegador instalado. Links dos apps da Loja seguem o mesmo caminho.

### Efeito gênio do macOS
Ao tocar no botão amarelo, a janela **estica e é sugada em curva** até o ícone dela no Dock (e faz o caminho inverso ao restaurar pelo Dock). O efeito é feito com `requestAnimationFrame`, `transform` e `clip-path` em polígono — leve o bastante para a WebView do Android —, dura ~0,36 s (minimizar) e ~0,43 s (restaurar), mira o ícone certo de cada app e cai no centro do Dock para apps sem ícone. Com "reduzir movimento" ligado no sistema, a janela apenas some/aparece.

### Escala automática para o tamanho da tela
A interface agora calcula uma escala (`--ui`) a partir do tamanho da tela, usando **844×390 como referência**: encolhe um pouco em telas menores (640×360, 740×360) para nada ficar espremido e cresce de leve em telas maiores (915×412, tablets) para não sobrar espaço. A escala vale para barra de menus, botões da janela, barra de ferramentas, botões, ícones da Área de Trabalho, Dock e widgets; o Dock também se ajusta ao número de ícones.

### Mais dados reais e apps afinados
- **Ajustes → Aparelho**: modelo, fabricante, Android/API, patch de segurança, kernel, núcleos, RAM total/livre, armazenamento total/livre, bateria e temperatura, arquitetura, tela, WebView, versão do app e o caminho/tamanho da pasta Mamute OS.
- **Ajustes → IA Freefall**: provedor, modelo, chave, modo de ação e permissão do Drive.
- **Monitor Mamute**: 12 cartões (RAM, armazenamento, bateria, temperatura, pasta Mamute OS, tempo ligado, tela, CPU/ABI…) com barras de uso e botões *Ver tudo nos Ajustes* / *Atualizar*.
- **Disco Mamute**: total, livre, pasta Mamute OS, apps da Loja, caminho e atalhos.
- **Fotos Mamute**: mostra as imagens reais de `~/Imagens` e importa fotos pelo seletor do Android (copiando para a pasta Mamute OS).
- **Cinema Mamute**: importa vídeos para `~/Filmes`, lista a biblioteca de vídeos da pasta e abre o arquivo tocado a partir do Arquivos.
- **Widgets** na Área de Trabalho: relógio com data e saudação, armazenamento com barra e aparelho com modelo/Android/bateria.

## O que tem dentro

**Sistema**

- Tela de inicialização com o mamute e barra de progresso; tela de bloqueio com data, relógio grande, avatar e senha (opcional).
- Barra de menus com menu Mamute (Sobre o Mamute, Ajustes Mamute, Atualizações Mamute, Bloquear Tela, Reiniciar, Desligar), nome do app ativo, botão **Atualizar**, Spotlight, Central de Controle, bateria e relógio.
- Dock flutuante com Arquivos, Launchpad, Loja, Terminal, Notas, Música, Freefall, Ajustes e Lixeira; Launchpad com busca; Spotlight (busca apps, arquivos e ações, e pesquisa no navegador); Central de Controle com Wi-Fi/Bluetooth/AirDrop simulados, brilho, volume, modo escuro e atalho de atualização.
- Janelas com semáforo (fechar, minimizar com efeito gênio, maximizar), arrastar pela barra de título, foco, redimensionamento e botão Voltar do Android integrado (fecha menus, janelas e overlays em ordem).
- Tema **Claro** (padrão) e **Escuro**, 8 cores de destaque, 4 papéis de parede (Mar, Sequoia, Sonoma, Ventura), 6 avatares e nome de usuário/Mac editáveis.
- Gestos de toque: toque longo na Área de Trabalho para criar pasta, mudar papel de parede ou abrir Ajustes; toque longo num ícone para Abrir, Renomear, Duplicar ou jogar na Lixeira.

**Apps**

- **Arquivos Mamute** — navegação por pastas com barra lateral (Área de Trabalho, Documentos, Downloads, Imagens, Música, Filmes, Aplicativos, Lixeira), voltar/avançar, nova pasta, renomear com lápis, mover para a Lixeira, esvaziar Lixeira, grades e listas.
- **Terminal Mamute** — shell em JavaScript sobre o disco do Mamute OS com **mais de 50 comandos**: `ls`, `cd`, `pwd`, `cat`, `echo`, `mkdir`, `touch`, `rm`, `mv`, `cp`, `grep`, `find`, `head`, `tail`, `wc`, `sort`, `uniq`, `tree`, `open`, `date`, `whoami`, `hostname`, `uname`, `sw_vers`, `uptime`, `df`, `du`, `free`, `sysinfo`, `getprop`, `lscpu`, `lsblk`, `stat`, `file`, `pkg`, `history`, `which`, `env`, `ps`, `man`, `sudo`, `pbcopy`, `pbpaste`, `seq`, `neofetch`, `clear`, `exit`… com pipes (`|`), redirecionamento (`>`, `>>`), variáveis (`$HOME`, `~`), curingas (`*`), histórico (↑/↓), autocompletar com Tab, cores ANSI, barra de teclas e **ditado por voz**. `curl`, `wget`, `ping`, `ssh` etc. respondem que não há rede — de propósito.
- **Loja Mamute** — catálogo, busca, categorias, instalar/desinstalar com pastas reais, atalhos para navegador/Play Store.
- **Freefall Mamute** — IA que vê a tela e age, nos modos Demo, Dry-run, Background, Drive e Guide.
- **TextEdit Mamute** — abre e edita qualquer arquivo de texto do disco; o lápis liga o modo de edição, salva sozinho, conta palavras e ajusta a letra.
- **Notas Mamute** — notas com título, busca, lápis para renomear, lixeira e data de modificação.
- **Calculadora Mamute** — display grande e teclado redondo, na paleta clara.
- **Calendário Mamute** — mês inteiro, navegação, eventos do dia e criação/remoção de compromissos.
- **Relógio Mamute** — hora, data e cronômetro.
- **Monitor Mamute**, **Disco Mamute**, **Fotos Mamute**, **Cinema Mamute**, **Música Mamute**, **Sobre o Mamute** e **Ajustes Mamute** (Aparência, Papel de Parede, Dock, Usuário e Senha, Aparelho, IA Freefall, Sobre, Atualizações, Armazenamento e Privacidade).
- **Atualizações Mamute** — veja abaixo.

## Atualização automática (botão "Atualizar")

O botão **Atualizar** fica sempre visível na barra de menus (e também aparece na Central de Controle e em Ajustes → Atualizações Mamute). Ele faz o ciclo completo:

1. **Verifica** a Release mais recente do repositório `f31093268-afk/ABC` no GitHub (API pública de releases).
2. Compara a versão da Release com a versão instalada. Se houver uma nova, mostra as novidades e o botão **Baixar e Instalar** (e uma notificação).
3. **Baixa** o APK anexado à Release (tem preferência pelo arquivo `Mamute-*.apk`) para o cache do app, com barra de progresso e conferência de SHA-256 quando o GitHub informa o hash.
4. **Abre o instalador do Android** para esse APK (via `FileProvider` próprio, só leitura). O Android sempre pede uma confirmação — toque em **Instalar**.
5. Ao abrir, o app verifica sozinho ao iniciar (no máximo uma vez a cada 6 horas, e isso pode ser desligado nos Ajustes).

Cada versão nova precisa ser publicada como uma **Release** do GitHub com o APK anexado — veja [Publicando uma nova versão](#publicando-uma-nova-versão).

## Privacidade

- **Nenhum dado do usuário sai do aparelho por conta própria.** Sem contas, sem analytics, sem anúncios, sem nuvem, sem SDKs de terceiros.
- Arquivos, fotos importadas, apps da Loja e registros ficam na pasta **Mamute OS** (`Android/data/br.com.abc.macsim/files/Mamute OS`); ajustes e senha ficam no armazenamento privado do app. O WebView está trancado no endereço local `file:///android_asset/mac/index.html`.
- A permissão de internet é usada para: consultar a Release do GitHub e baixar o APK oficial; abrir links/pesquisas no navegador escolhido; e, **somente se você configurar**, falar com o provedor de IA escolhido no Freefall (a chave fica só no aparelho e nunca é exibida de volta).
- **Microfone (opcional, no ditado do Terminal e do Freefall):** a permissão `RECORD_AUDIO` só é pedida quando você toca em Ditar e confirma o aviso. O áudio vai para o **serviço de reconhecimento de voz do Android** instalado no aparelho; conforme o aparelho e esse serviço, o processamento pode ser **remoto**. O Mamute não grava nem guarda o áudio.
- O app não tem permissão de armazenamento externo, câmera, contatos ou localização. Fotos e vídeos são importados pelo seletor do Android (SAF) e **copiados** para a pasta Mamute OS.
- Os comandos de rede do Terminal (`curl`, `wget`, `ping`, `ssh`…) são bloqueados de propósito.

## Instalar

1. Baixe o APK na página de [Releases](../../releases/latest).
2. Toque no arquivo e permita "instalar apps desconhecidos" para o navegador/gerenciador de arquivos, se o Android pedir.
3. Abra o **Mamute OS** (segure o celular na horizontal). Na primeira vez aparece a **configuração inicial** em 5 passos.

Quem já tem a 1.2.0 instalada pode tocar em **Atualizar** dentro do app: ele encontra a 1.3.0, baixa e abre o instalador. Quem já usava senha continua com a senha antiga (a configuração inicial não volta numa atualização).

Requisitos: Android 7.0 (API 24) ou mais recente, com Android System WebView atualizado.

## Compilar

O projeto não usa Gradle nem Android Studio: é um `build.sh` que chama as ferramentas de linha de comando do SDK do Android.

```bash
# Requisitos: JDK 17+ (javac), Android SDK com platforms/android-36 e build-tools/36.0.0
ANDROID_SDK=/caminho/do/android-sdk ./build.sh
# gera dist/Mamute-v1.3.0.apk (assinado)
```

O script: gera `BuildConfig.java` → `aapt2 compile` + `aapt2 link` (recursos, ícones e assets) → `javac` (Java 8, contra `android.jar`) → `d8` → `zipalign` → `apksigner`.

Os ícones do app são gerados por `python3 tools/make_icons.py`; as capturas deste README saem de `python3 tools/shoot.py` (67 cenários, incluindo 640×360, 740×360, 915×412, tablet 1024×640 e o Cinema com um WebM de teste em `tools/fixtures/`), e os testes funcionais de `python3 tools/functest.py` (153 verificações).

Estrutura:

```
app/src/main/java/br/com/abc/macsim/   camada Android (MainActivity, Bridge, Fs, Updater, ApkProvider)
app/src/main/assets/mac/               interface do "computador" (HTML/CSS/JS, fontes, imagens, áudio)
app/src/main/res/                      ícone adaptativo + ícones legados + tema
keystore/abc-release.jks               chave de assinatura (veja abaixo)
build.sh                               build completo do APK
docs/                                  ícone e capturas para este README
tools/                                 scripts usados no desenvolvimento (ícones, capturas, testes, fixture de vídeo)
```

## Freefall: crédito e licença

O **Freefall Mamute** é inspirado no [Freefall](https://github.com/walidboulanouar/freefall) de Walid Boulanouar (licença **MIT**; site oficial [freefall.run](https://freefall.run)). Foi feita apenas a leitura do repositório e da documentação para entender os comandos (`open`, `click`, `type`, `key`, `point`, `done`, `say`), a grade 0–1000 e os modos (Dry-run, Background, Drive, Guide; Demo sem chave; Esc duas vezes para parar). **Nenhum código foi copiado** — a implementação do Mamute (interface, plano, execução, ponteiro e captura de tela) foi escrita do zero em JavaScript para o WebView Android. Nenhum instalador ou script do site foi baixado ou executado. O crédito aparece na própria janela do app ("inspirado no Freefall (MIT)").

## REA e programas open-source analisados

O [REA](https://github.com/morluto/rea) (licença MIT) foi usado no modo CLI (`rea-agents@7.2.0`, skill `reverse-engineer-anything`) na versão 1.2.0 para inspecionar pacotes oficiais do Cutefish e avaliar o que daria para portar ou recriar como apps mobile do Mamute, e na 1.3.0 para ler o repositório aberto do Freefall (somente leitura, sem executar nada dele). A análise do Termux foi dispensada a pedido do usuário: o terminal do Mamute OS é próprio.

| Pacote oficial analisado (1.2.0) | Versão | SHA-256 do `.deb` | O que inspirou no Mamute |
| --- | --- | --- | --- |
| `cutefish-video-player` (`video.deb`) | `1.0~git20261221114139.6d8b46a-1+ci20261227174230` | `82df3adbd9a60fe0ff599aab9a2328952fca2900f069cb11cfd9af3d9c16fe9b` | **Cinema Mamute**: player em tela cheia, controles que somem, barra de progresso, ±10 s |
| `cutefish-preview` (`preview.deb`) | `1.0~git20261221114139.80fbd68-1+ci20261227174230` | `6d79550b640819e79d263eeb2a81f33605b01b66a5642197a3182146d4a87535` | Ideia de um visualizador rápido (não implementado) |

**Licenças e decisão:** os apps do Cutefish são em sua maioria **BSD-3-Clause**, o terminal é **MIT** e o pacote de ícones é **GPL-3.0**. Para não misturar licenças nem arrastar código C++/Qt para dentro de um app WebView, **nada foi copiado**: o visual, os ícones e os apps do Mamute foram escritos do zero em HTML/CSS/JS, inspirados apenas nas ideias e no comportamento dos apps originais.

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

1. Edite `build.sh` e aumente `VERSION_NAME` e `VERSION_CODE` (ex.: `1.4.0` e `6`).
2. Rode `bash build.sh` → sai `dist/Mamute-v1.4.0.apk`.
3. Faça commit e push.
4. Publique a Release com a tag igual à versão e o APK anexado:

```bash
gh release create v1.4.0 dist/Mamute-v1.4.0.apk \
  --title "Mamute OS v1.4.0" \
  --notes "O que mudou nesta versão…"
```

Em até 6 horas (ou assim que o app abrir), o botão **Atualizar** no app já enxerga a versão nova.

## O que foi testado

- **Interface web (o "computador" em si)** executada em Chromium headless **em paisagem**: 844×390 (celular comum, densidade 2×, toque), 640×360, 740×360, 915×412 e tablet 1024×640 — inicialização, bloqueio com e sem senha, Área de Trabalho com widgets, configuração inicial (5 passos), Loja (explorar, instalados, app instalado), Freefall (Demo, Dry-run, Guide, recusa de Background no Demo, parada com Esc duas vezes, resposta do provedor simulada), Terminal (digitado, ditado, `sysinfo`, `df`, `free`, `pkg`, `neofetch`), Arquivos, Notas, TextEdit, Calculadora, Calendário, Música, Fotos, Relógio, Monitor, Disco, Cinema (pôster, tocando, controles escondidos, 640×360), Sobre o Mamute, todos os painéis de Ajustes (incluindo Aparelho, IA Freefall e Privacidade), Atualizações Mamute, Launchpad, Spotlight, Central de Controle, efeito gênio e a escala em cinco tamanhos de tela. As capturas finais foram revisadas.
- **Testes funcionais automatizados** em 844×390 (153 verificações, todas passando):
  - instalação nova: tema claro, papel "Mar", sem senha, bloqueio manual com "Entrar"; ativar/alterar/desligar/religar senha; migração de instalação antiga preservando senha e tema;
  - **configuração inicial**: abre na primeira vez, não tem botão de pular, o Voltar é bloqueado, passo 2 recusa nome vazio, passos 3–5, privacidade obrigatória, concluir grava `setupDone`, nome, usuário e tema, preenche o aparelho com o modelo real e fecha o assistente;
  - **Loja**: catálogo com 12 apps, instalar Discord cria `/Aplicativos/discord.app` e a pasta de dados, registra e lista como instalado, abre a janela do app; desinstalar remove as duas pastas, libera espaço e desregistra;
  - **pasta Mamute OS**: caminho termina em "Mamute OS", `Leia-me do Mamute OS.txt` existe, Ajustes → Aparelho mostra modelo, GB e o caminho da pasta;
  - **Terminal**: `sysinfo` com modelo e Android reais, `df -h`, `free -h`, `pkg search/install/list/remove` (instala e remove pasta de verdade), `neofetch`;
  - **Freefall**: provedor Demo e Dry-run por padrão, Dry-run não abre janelas, Guide só aponta, Demo recusa Background, Esc duas vezes para uma requisição em andamento, chave salva só no aparelho, resposta do provedor simulada exibida;
  - **navegador padrão**: o Spotlight oferece "Pesquisar no navegador" e abre `google.com/search?q=praia` via `Native.openUrl`;
  - **efeito gênio**: minimizar aplica a curva (`clip-path` em polígono) e esconde a janela ao fim; restaurar pelo Dock anima e devolve a janela à posição e tamanho originais, sem `transform`/`clip-path` sobrando;
  - **escala**: `--ui` calculado para 640×360, 740×360, 844×390, 915×412 e 1024×640, sem estouro de página e com o Dock dentro da tela e abaixo da barra de menus;
  - Terminal digitado e autocompletar, ditado com ponte de voz simulada, Notas, Calculadora, Relógio, Monitor (12 cartões), Disco, Cinema (tocar, pausar, buscar, ±10 s, sair/continuar, Esc, arquivo inválido, trocar vídeo, fechar), marca Mamute, privacidade (nenhuma requisição externa no teste) e nenhum erro de página.
- **APK 1.3.0 (versionCode 5)**: compilado, alinhado e assinado com a mesma keystore; `apksigner` confirmou o certificado SHA-256 `a8bf698d769177508fe2893475a496e3faf4103f15a365cafd9927006871f1aa`; `aapt2 dump badging` confirmou pacote `br.com.abc.macsim`, rótulo **Mamute OS**, versão 1.3.0/5, `sensorLandscape`, permissões `INTERNET`, `ACCESS_NETWORK_STATE`, `RECORD_AUDIO`, `REQUEST_INSTALL_PACKAGES` e as consultas de navegadores/Play Store. Tamanho e SHA-256 do APK estão na Release v1.3.0.

## O que não foi testado

- **Execução num aparelho Android real**: o ambiente de desenvolvimento não tem emulador nem aparelho, então a camada Android (WebView, bridge `Native`, `ActivityManager`/`StatFs`/bateria, importação SAF, download do APK e instalador do sistema) foi revisada no código e compilada, mas não executada. O primeiro uso real deve ser observado com atenção.
- **Importação de fotos e vídeos pelo seletor do Android (SAF)** e a cópia para a pasta Mamute OS: o fluxo foi revisado no código; no navegador de teste a importação de imagem/vídeo foi validada pelo caminho de pré-visualização (input de arquivo) e o aviso de que a importação real acontece no app Android.
- **Captura de tela do Freefall no Android** (`captureScreen`), o envio real a OpenAI/Gemini/OpenRouter/Anthropic/servidor local e a execução de `click`/`type`/`key` de verdade: no teste, a ponte de IA foi simulada e o modo Demo/Dry-run/Guide foi validado de ponta a ponta.
- **Chrome/Firefox/Play Store de verdade**: as intents foram compiladas e o redirecionamento foi validado com o `openUrl` simulado.
- **Efeito gênio e escala num aparelho real**: medidos no Chromium headless (desempenho e ausência de estouro de layout); o FPS numa WebView de celular modesto não foi medido.
- **Atualização 1.2.0 → 1.3.0 por cima num celular de verdade**: o fluxo foi validado com o GitHub simulado e a Release v1.3.0 está publicada com o APK anexado.
- **Ditado por voz nativo** (`SpeechRecognizer`) e o comportamento de cada serviço de voz.
- **Cinema com MP4/H.264 no WebView**: o teste usou WebM no Chromium headless.
