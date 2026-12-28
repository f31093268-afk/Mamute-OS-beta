# Linux Mamute — avisos e créditos

O app **Linux Mamute** roda um Linux de verdade dentro do app Android, sem root, com o
[PRoot](https://proot-me.github.io/) e o sistema de arquivos **Alpine Linux** (minirootfs).
Nada aqui é código do app: são binários e arquivos oficiais de terceiros, redistribuídos
sem modificação de comportamento (só os ajustes de empacotamento citados abaixo).

## O que vai no APK

| Arquivo no APK | Origem | Licença |
|---|---|---|
| `lib/arm64-v8a/libproot.so`, `libproot-loader.so`, `libtalloc.so`, `libandroid-shmem.so` | Pacotes oficiais do repositório do Termux (proot 5.1.107.106, libtalloc 2.6.0, libandroid-shmem 0.7) | GPLv2 (proot), LGPLv2.1+ (talloc), ISC (libandroid-shmem) |
| `lib/armeabi-v7a/…`, `lib/x86_64/…` | os mesmos pacotes, para as outras arquiteturas | idem |
| `assets/linux/rootfs-aarch64.tar.gz` | `alpine-minirootfs-3.25.1-aarch64.tar.gz` (Alpine Linux 3.25.1) | MIT (pacotes do Alpine: MIT/BSD/GPL conforme cada pacote) |
| `assets/linux/rootfs-armv7.tar.gz` | `alpine-minirootfs-3.25.1-armv7.tar.gz` | idem |
| `assets/linux/rootfs-x86_64.tar.gz` | `alpine-minirootfs-3.25.1-x86_64.tar.gz` | idem |

Os três `.tar.gz` são **cópias exatas** dos minirootfs oficiais do Alpine (os hashes abaixo são os dos arquivos publicados).

### Pacotes do Termux (binários sem alteração de código)

O único ajuste de empacotamento: em `libproot.so`, a dependência `libtalloc.so.2` foi
renomeada para `libtalloc.so` com `patchelf --replace-needed`, porque o Android só extrai
bibliotecas nativas com o prefixo `lib…so`. O `RUNPATH` original continua apontando para
`/data/data/com.termux/files/usr/lib`, e o `LD_LIBRARY_PATH` do app aponta para a pasta
`lib/` extraída do próprio APK (onde `libtalloc.so` e `libandroid-shmem.so` estão).

Fontes (repositório oficial do Termux, `https://packages.termux.dev/apt/termux-main/pool/main/`):

- proot 5.1.107.106
  - `p/proot/proot_5.1.107.106_aarch64.deb` — sha256 `0ac16044ed235e085e9f18ad834ae96220ef46d60a81449b60a65aa18de7c5fa`
  - `p/proot/proot_5.1.107.106_arm.deb` — sha256 `39d23d3a4654bce616f7d70b59df33768f1ce175650ca519473b94b5956e1042`
  - `p/proot/proot_5.1.107.106_x86_64.deb` — sha256 `e7d830fac451b3af5de9b86fb1aa593d6b63cd3c31794b794342f80347e60dfc`
- libtalloc 2.6.0
  - `libt/libtalloc/libtalloc_2.6.0_aarch64.deb` — sha256 `9e1a28ccd53d96cf3f45ee51275f006f642cada4ee551dc38a1a96d4978d753d`
  - `libt/libtalloc/libtalloc_2.6.0_arm.deb` — sha256 `4d158f3035a909f68ee3fe52533101b9437d3ee780382c54f5e4128ee66e96dc`
  - `libt/libtalloc/libtalloc_2.6.0_x86_64.deb` — sha256 `55769ac31bb6ff4ac4ef3df9e12d4d78a48ac788047d3b45581bdcf577c93fff`
- libandroid-shmem 0.7
  - `liba/libandroid-shmem/libandroid-shmem_0.7_aarch64.deb` — sha256 `0da3a24d558b93c92bcf8d611e0826a99ff96e396b148e6cdf33b47c47c57ff6`
  - `liba/libandroid-shmem/libandroid-shmem_0.7_arm.deb` — sha256 `5832fd11dca9be2a288dd8fbc2b2799b289c812c7a8764f1f8234c425aa64ce5`
  - `liba/libandroid-shmem/libandroid-shmem_0.7_x86_64.deb` — sha256 `ffa9e4c87467b158b148d0ff92dda796aa038276c2075af3269cdcdb06f25797`

O PRoot é do projeto [proot-me](https://proot-me.github.io/) (autor original: Cédric Vincent) e
os pacotes Android são mantidos pelo [Termux](https://termux.dev/). O Termux é GPLv2; o app
apenas redistribui os binários oficiais já compilados, com este aviso. Código-fonte do
proot: `https://github.com/termux/proot`. Código-fonte do talloc: `https://talloc.samba.org/`.
Código-fonte do libandroid-shmem: `https://github.com/termux/libandroid-shmem`.

### Alpine Linux

- `https://dl-cdn.alpinelinux.org/alpine/v3.25/releases/aarch64/alpine-minirootfs-3.25.1-aarch64.tar.gz` — sha256 `ec3045bc27d4fdb0a6f4405f7f8a71058477832225c03f853f062e949d442964`
- `https://dl-cdn.alpinelinux.org/alpine/v3.25/releases/armv7/alpine-minirootfs-3.25.1-armv7.tar.gz` — sha256 `8613f913a130001b88e2477f6c032da5c170eb7854aff9a5f3e25c6225235469`
- `https://dl-cdn.alpinelinux.org/alpine/v3.25/releases/x86_64/alpine-minirootfs-3.25.1-x86_64.tar.gz` — sha256 `b1382140c8e6c1b83d2aa7a1e2f1ea96d049110e9e75f79ea64af63ec0fa5a53`

Alpine Linux: `https://alpinelinux.org/`. O minirootfs inclui busybox, apk-tools e a base do
Alpine; cada pacote mantém a sua licença (MIT, BSD, GPL, etc.) dentro do próprio rootfs
(`/usr/share/licenses` e `/lib/apk/db/installed`).

## Como funciona

1. Na primeira abertura do app **Linux Mamute**, o `rootfs-<arch>.tar.gz` é extraído para
   `Mamute OS/Linux/<abi>/rootfs` no armazenamento interno do app (apagado ao desinstalar).
2. O `libproot.so` (extraído pelo Android para `nativeLibraryDir`) roda
   `/usr/bin/env … /bin/sh -c "<comando>"` dentro desse rootfs, com `/dev`, `/proc` e `/sys`
   do Android montados por *bind* e a pasta `Mamute OS/Linux` visível como `/home/mamute`.
3. Não precisa de root, de internet nem de nenhum servidor. Tudo fica no aparelho.
