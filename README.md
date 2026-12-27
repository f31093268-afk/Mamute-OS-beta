<p align="center">
  <img src="docs/icon.png" width="128" alt="Ícone do Mamute">
</p>

<h1 align="center">Mamute</h1>

<p align="center">Um simulador de macOS para Android, em português e travado na horizontal — agora com o visual inspirado no Cutefish, modo Cinema e todos os apps com a marca Mamute. Seus dados ficam só no seu aparelho.</p>

<p align="center">
  <a href="../../releases/latest"><b>⬇ Baixar o APK mais recente</b></a>
</p>

---

## O que é

O **Mamute** transforma o seu celular Android num "computador" portátil: tela de bloqueio, Área de Trabalho com papel de parede, barra de menus, Dock flutuante, Launchpad, Spotlight, Central de Controle, janelas arredondadas arrastáveis e um conjunto de apps que cobrem o dia a dia — tudo desenhado para caber na tela na **posição horizontal (paisagem)** e ser usado com o dedo.

A partir da versão **1.2.0**, o visual segue o **Cutefish OS** ([cutefish.org](https://cutefish.org/)): paleta clara e azulada por padrão (com tema escuro opcional), Dock translúcido e arredondado, barra de menus fina, janelas claras com cantos suaves e sombras leves. A marca continua sendo própria: no lugar da maçã aparece um **mamute** (barra de menus, tela de bloqueio, inicialização, ícone do app, Sobre o Mamute e Ajustes), e **todos os apps levam "Mamute" no nome** — Arquivos Mamute, Terminal Mamute, Notas Mamute, Cinema Mamute — com um selo do mamute no canto de cada ícone.

Nada é enviado para lugar nenhum. Arquivos, notas, compromissos, senha e ajustes ficam dentro do próprio app, no armazenamento privado do Android. A única coisa que o app faz na internet é perguntar ao GitHub se existe uma versão nova dele mesmo.

| Área de Trabalho | Launchpad | Cinema Mamute |
| --- | --- | --- |
| ![Área de Trabalho](docs/screenshots/desktop.jpg) | ![Launchpad](docs/screenshots/launchpad.jpg) | ![Cinema Mamute](docs/screenshots/cinema.jpg) |
| **Terminal Mamute** | **Arquivos Mamute** | **Notas Mamute** |
| ![Terminal](docs/screenshots/terminal.jpg) | ![Arquivos](docs/screenshots/arquivos.jpg) | ![Notas](docs/screenshots/notas.jpg) |
| **Relógio Mamute** | **Monitor Mamute** | **Disco Mamute** |
| ![Relógio](docs/screenshots/relogio.jpg) | ![Monitor](docs/screenshots/monitor.jpg) | ![Disco](docs/screenshots/disco.jpg) |
| **Cinema tocando** | **Sobre o Mamute** | **Atualizações Mamute** |
| ![Cinema tocando](docs/screenshots/cinema-tocando.jpg) | ![Sobre](docs/screenshots/sobre.jpg) | ![Atualizações](docs/screenshots/atualizacao.jpg) |

Mais telas: **Calculadora** ([clara](docs/screenshots/calculadora.jpg)), **Calendário** ([mês e agenda](docs/screenshots/calendario.jpg)), **Música** ([player](docs/screenshots/musica.jpg)), **Fotos** ([galeria](docs/screenshots/fotos.jpg)), **TextEdit** ([editor](docs/screenshots/textedit.jpg)), **Ajustes** ([aparência](docs/screenshots/ajustes.jpg), [usuário e senha](docs/screenshots/usuario-senha.jpg)), **Privacidade** ([nota sobre o microfone](docs/screenshots/privacidade.jpg)), **Central de Controle** ([atalhos](docs/screenshots/central-de-controle.jpg)), **Bloqueio** ([sem senha, botão Entrar](docs/screenshots/bloqueio.jpg) e [com senha](docs/screenshots/bloqueio-senha.jpg)), **Inicialização** ([mamute e progresso](docs/screenshots/boot.jpg)). Em 640×360: [Área de Trabalho](docs/screenshots/desktop-640.jpg), [Launchpad](docs/screenshots/launchpad-640.jpg) e [Cinema](docs/screenshots/cinema-640.jpg).

## Novidades da versão 1.2.0

Versão **1.2.0 (versionCode 4)** — a próxima depois da 1.0.2 (a 1.1.0 não chegou a ser publicada). Pacote continua `br.com.abc.macsim`, assinada com a mesma keystore, então instala por cima da 1.0.0, 1.0.1 ou 1.0.2.

### Visual Cutefish

- **Tema claro azulado por padrão**, com o tema escuro ainda disponível nos Ajustes. Papel de parede padrão novo: **Mar** (praia e mar azul-turquesa), ao lado de Sequoia, Sonoma e Ventura.
- **Dock flutuante** translúcido, com cantos bem arredondados, ícones coloridos e indicador discreto de app aberto.
- **Barra de menus fina** e clara, com o mamute à esquerda, nome do app ativo, menus, botão **Atualizar**, busca, Central de Controle, Wi-Fi, bateria e relógio.
- **Janelas e cartões** com cantos arredondados, sombras suaves e barras de título claras; botões, chips, campos e listas seguem a paleta azul e limpa do Cutefish.
- **Launchpad** com rótulos em até duas linhas para os nomes completos ("Calculadora Mamute", "Atualizações Mamute") caberem sem corte, inclusive em 640×360.
- **Calculadora** também ganhou a paleta clara no tema claro.
- Tudo isso mora em `css/cutefish.css`, carregado por último — o visual anterior continua como base.
- O Cutefish serviu só de **inspiração visual e de ideias**: nenhum código, ícone ou papel de parede do Cutefish foi copiado. Veja [REA e programas open-source analisados](#rea-e-programas-open-source-analisados).

### Quatro apps novos

- **Relógio Mamute** — hora local com segundos, data por extenso em português e **cronômetro** (iniciar, pausar/continuar e zerar).
- **Monitor Mamute** — memória total e disponível, núcleos, modelo, versão do Android e armazenamento livre. No aparelho, os valores vêm do Android (`ActivityManager`, `Build`, `StatFs`); na pré-visualização do navegador aparece o aviso "Prévia simulada" com valores de exemplo. Uso de CPU por processo não é exposto pelo Android e não é inventado.
- **Disco Mamute** — visão **somente leitura** da capacidade do aparelho (usado/livre, modelo) e do espaço ocupado pelos dados do app; nenhuma partição é montada, apagada ou reparada.
- **Cinema Mamute** — player de vídeo em **tela cheia com cara de cinema**, veja abaixo.

### Cinema Mamute

- Abre vídeos do aparelho pela **galeria/seletor do Android** (botão "Abrir vídeo da galeria" ou "Abrir" dentro do player). O vídeo é lido direto do arquivo escolhido, sem cópia e sem envio para lugar nenhum.
- **Tela cheia** sobre toda a interface: fundo preto, título e nome do arquivo no topo, botão **Sair do cinema**.
- **Controles que somem** sozinhos depois de alguns segundos parado — toque na tela para trazer de volta.
- **Barra de progresso** arrastável com tempo atual e duração, **voltar/avançar 10 s**, play/pause, **mudo**, **abrir outro vídeo** e **sair** (volta para a janela com o botão "Continuar no cinema").
- Quando termina, oferece **Recomeçar**; arquivos que não são vídeo são recusados com uma mensagem clara.
- Fecha com o botão Voltar do Android ou com `Esc`.
- Reprodução validada com **WebM**; MP4/H.264 depende dos codecs do aparelho (normalmente disponíveis no Android).

### Senha opcional: o Mamute abre sem senha por padrão

- **Instalação nova abre direto na Área de Trabalho**, sem pedir senha. A tela de bloqueio continua existindo (Bloquear Tela ou botão de energia da Central de Controle) e, sem senha, mostra só o botão **Entrar**.
- Em **Ajustes → Usuário e Senha**, o interruptor **Usar senha** pergunta se você quer usar senha:
  - ligar pede para criar uma senha (mínimo de 4 caracteres);
  - com a senha ligada, dá para **Alterar senha…** ou desligar o interruptor (a senha antiga é mantida, mas deixa de ser exigida);
  - ao ligar de novo, é pedido criar uma nova senha.
- **Quem já tinha o app instalado continua protegido**: se existir uma senha salva, ela é preservada e passa a valer como senha ativa (instalações antigas com a senha padrão `1234` continuam pedindo `1234`).
- A senha fica só no armazenamento local do app (não há conta, nuvem nem recuperação por e-mail).

### Ditado no Terminal Mamute

- O botão **Ditar** (microfone) na barra de teclas do Terminal usa o **reconhecimento de voz do Android** (`SpeechRecognizer`) por uma ponte nativa.
- Antes de ditar, o app mostra um aviso: o reconhecimento usa o serviço de voz disponível no Android e **esse serviço pode processar o áudio remotamente**, conforme o aparelho e o app de voz instalado. O Mamute não tem serviço de voz próprio, não grava o áudio e **não garante reconhecimento offline**.
- A permissão `RECORD_AUDIO` só é pedida quando você toca em Ditar e confirma; negou? O app explica e você continua digitando normalmente.
- O texto reconhecido é **apenas inserido no campo** — nada é executado até você revisar e pressionar **Enter**.
- Se o aparelho não tiver reconhecimento de voz instalado, o app avisa e sugere usar o teclado.

### Marca Mamute em todos os apps

- Todos os nomes agora levam **"Mamute"**: **Arquivos Mamute**, **Terminal Mamute**, **TextEdit Mamute**, **Notas Mamute**, **Calculadora Mamute**, **Calendário Mamute**, **Música Mamute**, **Fotos Mamute**, **Relógio Mamute**, **Monitor Mamute**, **Disco Mamute**, **Cinema Mamute**, **Ajustes Mamute**, **Sobre o Mamute** e **Atualizações Mamute**. O Launchpad aparece como **Launchpad Mamute**.
- O nome aparece no **rótulo sob o ícone**, no **Launchpad**, na **barra de menus**, no **título das janelas** e nos menus e textos internos (ex.: "Abrir Pasta Atual em Arquivos Mamute", "Dados do Mamute", "Sobre o Mamute").
- Cada ícone de app ganhou um **selo do mamute** no canto inferior direito, além da base/ícone colorido do app. O ícone do Cinema é uma claquete de cinema com play.
- O Terminal aceita o nome novo: `open -a "Arquivos Mamute"` ou apenas `open -a Arquivos`. A mensagem de erro sugere `open -a Arquivos Mamute`.

### REA: análise de programas open-source

Usamos o **[REA](https://github.com/morluto/rea)** (Reverse Engineer Anything, licença MIT) para inspecionar pacotes oficiais do Cutefish e avaliar o que daria para portar ou recriar como apps mobile do Mamute. Os detalhes, hashes e licenças estão na seção [REA e programas open-source analisados](#rea-e-programas-open-source-analisados). Decisão: **recriar funcionalidades e visual com implementação própria**, sem copiar código.

## O que tem dentro

**Sistema**

- Tela de inicialização com o mamute e barra de progresso; tela de bloqueio com data, relógio grande, avatar e senha (opcional — veja acima).
- Barra de menus com menu Mamute (Sobre o Mamute, Ajustes Mamute, Atualizações Mamute, Bloquear Tela, Reiniciar, Desligar), nome do app ativo, botão **Atualizar**, Spotlight, Central de Controle, bateria e relógio.
- Dock flutuante com Arquivos, Launchpad, Terminal, Notas, Música, Ajustes e Lixeira; Launchpad com busca; Spotlight (busca apps, notas, arquivos e ações); Central de Controle com Wi-Fi/Bluetooth/AirDrop simulados, brilho, volume, modo escuro e atalho de atualização.
- Janelas com semáforo (fechar, minimizar, maximizar), arrastar pela barra de título, foco, redimensionamento e botão Voltar do Android integrado (fecha menus, janelas e overlays em ordem).
- Tema **Claro** (padrão) e **Escuro**, 8 cores de destaque, 4 papéis de parede (Mar, Sequoia, Sonoma, Ventura), 6 avatares e nome de usuário/Mac editáveis.
- Gestos de toque: toque longo na Área de Trabalho para criar pasta, mudar papel de parede ou abrir Ajustes; toque longo num ícone para Abrir, Renomear (com lápis), Duplicar ou jogar na Lixeira.

**Apps**

- **Arquivos Mamute** — navegação por pastas com barra lateral (Área de Trabalho, Documentos, Downloads, Imagens, Música, Filmes, Lixeira), voltar/avançar, nova pasta, renomear com lápis, mover para a Lixeira, esvaziar Lixeira, grades e listas. O nome do arquivo aparece sem a extensão na grade (como no macOS), e o título da janela mostra a pasta atual.
- **Terminal Mamute** — um shell de verdade (simulado em JavaScript, rodando sobre o disco virtual do app) com **mais de 40 comandos**: `ls`, `cd`, `pwd`, `cat`, `echo`, `mkdir`, `touch`, `rm`, `mv`, `cp`, `grep`, `find`, `head`, `tail`, `wc`, `sort`, `uniq`, `tree`, `open`, `date`, `whoami`, `hostname`, `uname`, `sw_vers`, `uptime`, `df`, `du`, `history`, `which`, `env`, `ps`, `man`, `sudo`, `pbcopy`, `pbpaste`, `seq`, `neofetch`, `clear`, `exit`… com pipes (`|`), redirecionamento (`>`, `>>`), variáveis (`$HOME`, `~`), curingas (`*`), histórico (↑/↓), autocompletar com Tab, cores ANSI, barra de teclas (esc, tab, ctrl-c, ⌫, setas) e **ditado por voz**. `curl`, `wget`, `ping`, `ssh` etc. respondem que não há rede — de propósito.
- **TextEdit Mamute** — abre e edita qualquer arquivo de texto do disco virtual; o lápis liga o modo de edição, o texto salva sozinho, mostra contagem de palavras e permite aumentar/diminuir a letra.
- **Notas Mamute** — notas com título, busca, lápis para renomear, lixeira, criação com um toque e data de modificação; tudo salvo no aparelho.
- **Calculadora Mamute** — calculadora com display grande e teclado redondo, adaptada à paleta clara.
- **Calendário Mamute** — mês inteiro, navegação entre meses, lista de eventos do dia e criação/remoção de compromissos.
- **Relógio Mamute** — hora, data e cronômetro.
- **Monitor Mamute** — recursos reais do aparelho, quando disponíveis.
- **Disco Mamute** — armazenamento em modo somente leitura.
- **Cinema Mamute** — player de vídeo local em tela cheia.
- **Música Mamute** — player com capa, barra de progresso arrastável, play/pause, reiniciar, repetir, silenciar e volume, tocando de verdade uma faixa de demonstração incluída no app.
- **Fotos Mamute** — galeria em grade com visualização em tela cheia.
- **Sobre o Mamute** — o cartão do computador com chip, memória, número de série, macOS, armazenamento em barras coloridas e **lápis** para editar nome, chip, memória, série e modelo.
- **Ajustes Mamute** — Aparência (tema e cor de destaque), Papel de Parede, Dock (tamanho), Usuário e Senha (nome, avatar, senha opcional), Sobre o Mamute, Atualizações Mamute, Armazenamento e Privacidade (com nota sobre o microfone e opção de apagar todos os dados do simulador).
- **Atualizações Mamute** — veja abaixo.

## Atualização automática (botão "Atualizar")

O botão **Atualizar** fica sempre visível na barra de menus (e também aparece na Central de Controle e em Ajustes → Atualizações Mamute). Ele faz o ciclo completo:

1. **Verifica** a Release mais recente do repositório `f31093268-afk/ABC` no GitHub (API pública de releases).
2. Compara a versão da Release com a versão instalada. Se houver uma nova, mostra as novidades e o botão **Baixar e Instalar** (e uma notificação).
3. **Baixa** o APK anexado à Release (tem preferência pelo arquivo `Mamute-*.apk`) para o cache do app, com barra de progresso e conferência de SHA-256 quando o GitHub informa o hash.
4. **Abre o instalador do Android** para esse APK (via `FileProvider` próprio, só leitura). O Android sempre pede uma confirmação — toque em **Instalar**. Na primeira vez o sistema pode pedir para permitir "Instalar apps desconhecidos" para o Mamute; o app abre essa tela para você e depois é só tocar em Instalar de novo.
5. Ao abrir, o app verifica sozinho ao iniciar (no máximo uma vez a cada 6 horas, e isso pode ser desligado nos Ajustes).

Para que isso funcione, cada versão nova precisa ser publicada como uma **Release** do GitHub com o APK anexado — veja [Publicando uma nova versão](#publicando-uma-nova-versão).

## Privacidade

- **Nenhum dado do usuário sai do aparelho.** Sem contas, sem analytics, sem anúncios, sem nuvem, sem SDKs de terceiros.
- Arquivos do "computador" ficam em `files/macdisk` (sandbox privado do app); ajustes e senha em `SharedPreferences`; o WebView do app está trancado no endereço local `file:///android_asset/mac/index.html`.
- A permissão de internet é usada **apenas** para consultar a Release do GitHub e baixar o APK oficial da atualização.
- **Microfone (opcional, só no ditado do Terminal):** a permissão `RECORD_AUDIO` só é pedida quando você toca em Ditar e confirma o aviso. O áudio vai para o **serviço de reconhecimento de voz do Android** instalado no aparelho; conforme o aparelho e esse serviço, o processamento pode ser **remoto**. O Mamute não grava nem guarda o áudio e não tem serviço de voz próprio — por isso o ditado não é apresentado como offline.
- O app não tem permissão de armazenamento externo, câmera, contatos ou localização. O Cinema lê apenas o vídeo que você escolhe no seletor do Android.
- Os comandos de rede do Terminal (`curl`, `wget`, `ping`, `ssh`…) são bloqueados de propósito.

## Instalar

1. Baixe o APK na página de [Releases](../../releases/latest).
2. Toque no arquivo e permita "instalar apps desconhecidos" para o navegador/gerenciador de arquivos, se o Android pedir.
3. Abra o **Mamute** (segure o celular na horizontal). Numa instalação nova o app **abre direto na Área de Trabalho, sem senha**; para ativar uma senha, vá em Ajustes → Usuário e Senha.

Quem já tem a 1.0.0, 1.0.1 ou 1.0.2 instalada pode simplesmente tocar em **Atualizar** dentro do app: ele encontra a 1.2.0, baixa e abre o instalador. Quem já usava senha continua com a senha antiga.

Requisitos: Android 7.0 (API 24) ou mais recente, com Android System WebView atualizado.

## Compilar

O projeto não usa Gradle nem Android Studio: é um `build.sh` que chama as ferramentas de linha de comando do SDK do Android.

```bash
# Requisitos: JDK 17+ (javac), Android SDK com platforms/android-36 e build-tools/36.0.0
ANDROID_SDK=/caminho/do/android-sdk ./build.sh
# gera dist/Mamute-v1.2.0.apk (assinado)
```

O script: gera `BuildConfig.java` → `aapt2 compile` + `aapt2 link` (recursos, ícones e assets) → `javac` (Java 8, contra `android.jar`) → `d8` → `zipalign` → `apksigner`.

Os ícones do app são gerados por `python3 tools/make_icons.py` (lê o desenho do mamute de `assets/mac/js/icons.js` e renderiza com o Chromium); as capturas deste README saem de `python3 tools/shoot.py` (42 cenários, incluindo 640×360 e o Cinema com um WebM de teste em `tools/fixtures/`), e os testes funcionais de `python3 tools/functest.py` (90 verificações).

Estrutura:

```
app/src/main/java/br/com/abc/macsim/   camada Android (MainActivity, Bridge, Fs, Updater, ApkProvider)
app/src/main/assets/mac/               interface do "macOS" (HTML/CSS/JS, fontes, imagens, áudio)
app/src/main/res/                      ícone adaptativo + ícones legados + tema
keystore/abc-release.jks               chave de assinatura (veja abaixo)
build.sh                               build completo do APK
docs/                                  ícone e capturas para este README
tools/                                 scripts usados no desenvolvimento (ícones, capturas, testes, fixture de vídeo)
```

## REA e programas open-source analisados

O [REA](https://github.com/morluto/rea) (licença MIT) foi usado no modo CLI (`rea-agents@7.2.0`, skill `reverse-engineer-anything`) para inspecionar pacotes oficiais do Cutefish e avaliar o que daria para portar ou recriar como apps mobile do Mamute. A inspeção foi feita com `rea inspect-artifact` em pacotes Debian oficiais (`amd64`), com inventário de arquivos e hashes; a análise de binários ELF/Qt pelo `rea analyze` retornou `unsupported_target`, então a avaliação funcional foi feita pelo inventário, pela documentação e pelo comportamento observável dos apps.

| Pacote oficial analisado | Versão | SHA-256 do `.deb` | Evidência REA | O que inspirou no Mamute |
| --- | --- | --- | --- | --- |
| `cutefish-video-player` (`video.deb`) | `1.0~git20261221114139.6d8b46a-1+ci20261227174230` | `82df3adbd9a60fe0ff599aab9a2328952fca2900f069cb11cfd9af3d9c16fe9b` | `ev_ee340e9f34b2fabd6803c564de5f82823d242e17d84690d98229aa5ac113dad9` | **Cinema Mamute**: player em tela cheia, controles que somem, barra de progresso, ±10 s |
| `cutefish-preview` (`preview.deb`) | `1.0~git20261221114139.80fbd68-1+ci20261227174230` | `6d79550b640819e79d263eeb2a81f33605b01b66a5642197a3182146d4a87535` | `ev_8f33b82249d6269a95b9d66f6f95795e097e69fd1a72372e2d6515b5668bde56` | Ideia de um visualizador rápido (não implementado nesta versão) |

Candidatos do Cutefish e como foram tratados:

| App open-source do Cutefish | Situação no Mamute 1.2.0 |
| --- | --- |
| Video Player | **Recriado** como **Cinema Mamute** |
| Clock | **Recriado** como **Relógio Mamute** (hora, data e cronômetro) |
| System Monitor | **Recriado** como **Monitor Mamute** (recursos reais do Android, sem inventar CPU por processo) |
| Disk Utility | **Recriado** como **Disco Mamute** (somente leitura) |
| File Manager | Já existia como **Arquivos Mamute** (nome e selo atualizados) |
| Terminal | Já existia como **Terminal Mamute** (agora com ditado) |
| Text Editor | Já existia como **TextEdit Mamute** |
| Calculator | Já existia como **Calculadora Mamute** |
| Settings | Já existia como **Ajustes Mamute** (com senha opcional e privacidade da voz) |
| Calendar | Já existia como **Calendário Mamute** |
| Preview | Avaliado; possível visualizador rápido no futuro, **não implementado** |
| Fotos, Música, Sobre, Atualizações | Já eram do Mamute |

**Licenças e decisão:** a maior parte dos apps do Cutefish é **BSD-3-Clause** (cutefish-core, filemanager, calculator, toolkit/qt-plugins); o terminal é **MIT**; o pacote de ícones é **GPL-3.0**; os papéis de parede não trazem licença explícita. Para não misturar licenças nem arrastar código C++/Qt para dentro de um app WebView, **nada foi copiado**: o visual, os ícones e os apps novos do Mamute foram **escritos do zero** em HTML/CSS/JS, inspirados apenas nas ideias e no comportamento dos apps originais. O ícone do app, o mamute, os ícones dos apps e o papel de parede novo "Mar" foram feitos para o Mamute. Se algum dia algum código ou ativo do Cutefish for de fato reutilizado, a licença correspondente e o crédito precisarão ser incluídos.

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

1. Edite `build.sh` e aumente `VERSION_NAME` e `VERSION_CODE` (ex.: `1.3.0` e `5`).
2. Rode `bash build.sh` → sai `dist/Mamute-v1.3.0.apk`.
3. Faça commit e push.
4. Publique a Release com a tag igual à versão e o APK anexado:

```bash
gh release create v1.3.0 dist/Mamute-v1.3.0.apk \
  --title "Mamute v1.3.0" \
  --notes "O que mudou nesta versão…"
```

Em até 6 horas (ou assim que o app abrir), o botão **Atualizar** no app já enxerga a versão nova.

## O que foi testado

- **Interface web (o "computador" em si)** executada em Chromium headless **em paisagem**: 844×390 (celular comum, densidade 2×, toque) em 37 cenários e 640×360 em 5 cenários — inicialização, bloqueio com e sem senha, Área de Trabalho, Terminal, Arquivos, Notas, TextEdit, Calculadora (clara), Calendário, Música, Fotos, Relógio, Monitor, Disco, Cinema (pôster, tocando, controles escondidos, em 640×360), Sobre o Mamute, todos os painéis de Ajustes (incluindo Privacidade com a nota do microfone e Usuário e Senha com senha ativa), Atualizações Mamute (ociosa, verificando, disponível, baixando), Launchpad (844×390 e 640×360), Spotlight, Central de Controle, folha de renomear. As capturas finais foram revisadas uma a uma.
- **Testes funcionais automatizados** em 844×390 (90 verificações, todas passando):
  - instalação nova abre direto na Área de Trabalho, com tema claro, papel "Mar" e sem senha; bloqueio manual mostra "Entrar" e desbloqueia;
  - ativar senha (2468), bloquear, senha errada continua bloqueado, senha certa desbloqueia; alterar senha; desligar e desbloquear com "Entrar"; religar pedindo nova senha;
  - migração de instalação antiga: senha `1234` salva sem o campo novo continua ativa e desbloqueia, e o tema escuro salvo é preservado;
  - atualização simulada: versão atual 1.2.0/4, Release simulada 1.3.0, progresso de download e abertura do instalador;
  - Terminal digitado (`echo`, `pwd`, `ls`, `cd`, `ls -la`, `date`, `whoami`, `uname -a`), autocompletar com Tab, `open -a "Arquivos Mamute"` abrindo o app renomeado e botão Voltar fechando janelas;
  - ditado com ponte de voz simulada: aviso de consentimento e de processamento remoto, estados "Ouvindo", texto reconhecido inserido **sem executar**, Enter executa, alertas de permissão negada / indisponível / erro e ausência da API;
  - Notas: renomear com lápis (título mantém "Notas Mamute" e mostra o nome novo), criar nota; Calculadora 7+8=15;
  - Relógio: data com "de" minúsculo, cronômetro inicia, pausa e zera; Monitor e Disco: rótulo de prévia simulada, 6 cartões de recursos, aviso de somente leitura;
  - Cinema: aceita `video/*`, abre em tela cheia e toca WebM, pausa/continua, barra busca, ±10 s, controles somem e voltam com o toque, sair e continuar, `Esc`, arquivo não-vídeo recusado com mensagem, trocar de vídeo, fechar a janela remove o overlay;
  - marca: todos os nomes de app contêm "Mamute", ícones carregam o selo, barra de menus começa em "Arquivos Mamute", Launchpad com "Launchpad Mamute";
  - privacidade: nenhuma requisição externa durante o uso (só o servidor local de teste e `blob:` local do vídeo); nenhum erro de página em nenhum cenário.
- **APK 1.2.0 (versionCode 4)**: compilado, alinhado e assinado; `apksigner` confirmou o certificado SHA-256 `a8bf698d769177508fe2893475a496e3faf4103f15a365cafd9927006871f1aa` (o mesmo desde a 1.0.0); `aapt2 dump badging` confirmou pacote `br.com.abc.macsim`, rótulo **Mamute**, versão 1.2.0/4, `targetSdk 34`, `sensorLandscape` (orientação 6), permissões `INTERNET`, `ACCESS_NETWORK_STATE`, `RECORD_AUDIO` e `REQUEST_INSTALL_PACKAGES`, e a consulta `android.speech.RecognitionService`; os assets novos (`cutefish.css`, `extras.css`, `system-tools.js`, `wall-mar.jpg`) estão dentro do APK. Tamanho: ~3,2 MB. SHA-256 do APK: `8a07529483478435deb9aa3ebbc691bd164465e70aab9de8214fad2515c087ef`.

## O que não foi testado

- **Execução num aparelho Android real**: o ambiente de desenvolvimento não tem emulador nem aparelho, então a camada Android (WebView, bridge `Native`, gravação de arquivos, download do APK e abertura do instalador do sistema) foi revisada no código e compilada, mas não executada. O primeiro uso real deve ser observado com atenção — principalmente a rotação travada, o download e a instalação da atualização.
- **Ditado por voz nativo**: o fluxo da interface foi validado com eventos simulados da ponte; o `SpeechRecognizer` do Android, o pedido de permissão `RECORD_AUDIO` e o comportamento do serviço de voz de cada aparelho (inclusive processamento remoto) não foram executados num celular.
- **Cinema no Android**: o player foi testado no Chromium headless com **WebM**; o Chromium headless não reproduz MP4/H.264, e a reprodução de MP4/H.264 e de outros formatos no WebView de um aparelho real (depende dos codecs do aparelho) não foi testada. O seletor de vídeo nativo do Android também não foi executado.
- **Atualização 1.0.2 → 1.2.0 num aparelho de verdade**: o fluxo foi validado com o GitHub simulado e a Release v1.2.0 está publicada com o APK anexado; a instalação por cima da versão anterior (mesma chave) ainda não foi feita em um celular.
- **Monitor e Disco com dados reais**: no navegador eles mostram a prévia simulada; a leitura real via `ActivityManager`/`StatFs` no Android foi compilada, mas não executada em aparelho.
