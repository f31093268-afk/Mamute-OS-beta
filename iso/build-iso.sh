#!/usr/bin/env bash
# ============================================================================
# Mamute OS — ISO ao vivo para notebooks (x86_64) com Linux de verdade
#
# Gera dist/Mamute-OS-v<VERSAO>-desktop.iso: um Debian (Linux real) ao vivo com
# kernel Linux, userland completo (bash, apt, systemd, NetworkManager, som,
# firmware de Wi-Fi/vídeo) que inicia direto na interface do Mamute OS em tela
# cheia. O Terminal Mamute fala com o bash de verdade (ponte mamute-shd em
# 127.0.0.1:8770). Funciona em BIOS (ISOLINUX) e UEFI (GRUB), em CD/DVD ou
# pendrive (híbrido, dá para gravar com dd/Rufus/balenaEtcher/Ventoy).
#
# Uso:
#   ./iso/build-iso.sh                  # versão lida do build.sh (VERSION_NAME/CODE)
#   VERSION=2.2.0 CODE=10 ./iso/build-iso.sh
#   ISO_WORK=/mnt/tmpfs ./iso/build-iso.sh
#
# Requisitos (Ubuntu/Debian, como root/sudo): debootstrap xorriso squashfs-tools
#   mtools dosfstools isolinux syslinux-common syslinux-utils grub-common
#   grub-efi-amd64-bin cpio zstd python3 (python3-pil para as artes) curl
#   ~6 GB livres em ISO_WORK (/tmp/mamute-iso-build) e internet.
# ============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"

VERSION="${VERSION:-$(sed -n 's/^VERSION_NAME=.*:-\([^}]*\)}.*/\1/p' "$REPO/build.sh" | head -1)}"
CODE="${CODE:-$(sed -n 's/^VERSION_CODE=.*:-\([^}]*\)}.*/\1/p' "$REPO/build.sh" | head -1)}"
[ -n "$VERSION" ] || { echo "ERRO: VERSION não definida"; exit 1; }
[ -n "$CODE" ] || CODE=1
GITHUB_REPO="${GITHUB_REPO:-f31093268-afk/Mamute-OS-beta}"

# Base Linux: Debian estável (trixie = Debian 13, kernel 6.12 LTS).
SUITE="${SUITE:-trixie}"
MIRROR="${MIRROR:-http://deb.debian.org/debian}"
SECURITY_MIRROR="${SECURITY_MIRROR:-http://deb.debian.org/debian-security}"
ARCH="${ARCH:-amd64}"

WORK="${ISO_WORK:-/tmp/mamute-iso-build}"
OUT_DIR="${OUT_DIR:-$REPO/dist}"
ISO_NAME="Mamute-OS-v${VERSION}-desktop.iso"
BOOT_TIMEOUT="${BOOT_TIMEOUT:-5}"

SUDO=""
if [ "$(id -u)" -ne 0 ]; then SUDO="sudo"; fi

say() { printf '\n\033[1;35m==>\033[0m %s\n' "$*"; }

# debootstrap: no PATH (Ubuntu/Debian normal) ou extraído em /opt/debootstrap
DEBOOTSTRAP="${DEBOOTSTRAP:-}"
if [ -z "$DEBOOTSTRAP" ]; then
  if command -v debootstrap >/dev/null 2>&1; then
    DEBOOTSTRAP="$(command -v debootstrap)"
  elif [ -x /opt/debootstrap/usr/sbin/debootstrap ]; then
    DEBOOTSTRAP=/opt/debootstrap/usr/sbin/debootstrap
    export DEBOOTSTRAP_DIR=/opt/debootstrap/usr/share/debootstrap
  else
    echo "ERRO: debootstrap não encontrado (instale com: sudo apt-get install debootstrap)"; exit 1
  fi
fi

# Pacotes do sistema ao vivo (Linux real: kernel, Xorg, Chromium, bash, rede, som).
PACKAGES="systemd systemd-sysv udev dbus linux-image-amd64 initramfs-tools \
console-setup keyboard-configuration locales tzdata xkb-data \
bash bash-completion coreutils less nano vim-tiny procps psmisc file tree htop sudo passwd \
xserver-xorg-core xserver-xorg-input-libinput xserver-xorg-input-evdev xserver-xorg-video-fbdev xserver-xorg-video-vesa \
xinit xauth x11-xserver-utils x11-utils xterm openbox feh \
chromium fonts-dejavu-core fonts-liberation2 fonts-noto-core fonts-noto-color-emoji \
network-manager wpasupplicant rfkill iw iproute2 iputils-ping dnsutils curl wget \
firmware-iwlwifi firmware-realtek firmware-atheros firmware-brcm80211 firmware-mediatek firmware-misc-nonfree \
firmware-libertas firmware-ti-connectivity firmware-bnx2 firmware-bnx2x \
alsa-utils pipewire pipewire-pulse wireplumber \
python3 busybox-static usbutils pciutils ntfs-3g exfatprogs dosfstools polkitd dbus-x11 \
squashfs-tools fdisk e2fsprogs grub-pc-bin grub-efi-amd64-bin efibootmgr"

# Opcionais: entram só se existirem nesta versão do Debian.
# Programas leves do dia a dia (estilo Linux Mint / Xfce): tmux, compactadores,
# informações do PC (lshw, hwinfo, sensores), Bluetooth, energia, discos
# (GParted), captura de tela, notificações, monitor de tarefas, rede (nm-applet),
# firmware de vídeo AMD/Intel, modem 3G/4G e ferramentas de diagnóstico.
# Extras leves (sem jogos): rsync/SSH/parted/powertop, zram (swap comprimida
# em RAM, ajuda PC fraco a não travar) e Mesa (GL por software/hardware).
# Rodada 2 (compatibilidade/desempenho, tudo pequeno e filtrado por
# apt-cache show mais abaixo): earlyoom/irqbalance/thermald, hotspot do
# NetworkManager (dnsmasq-base+nftables), descoberta na rede (avahi/mDNS),
# sistemas de arquivos (btrfs/xfs/f2fs), fontes métricas do Word
# (Carlito/Caladea), acessibilidade (at-spi, voz espeak-ng, lupa xzoom,
# teclado virtual onboard), firmware livre e inxi/acpi/brilho. Na lista
# principal: firmware-libertas/ti-connectivity (Wi-Fi Marvell/TI de notebook
# velho), firmware-bnx2/bnx2x (rede Broadcom), xserver-xorg-input-evdev
# (reserva p/ teclado/mouse onde o libinput falha) e fonts-noto-core (fonte
# que o assistente e o desktop pedem primeiro; antes caía p/ DejaVu).
OPTIONAL="fim xdg-utils firmware-sof-signed evince gnome-disk-utility \
tmux unzip zip p7zip-full unrar-free zstd xz-utils bzip2 git \
lshw lm-sensors hwinfo smartmontools hdparm usb-modeswitch \
bluez blueman upower \
gparted xfce4-taskmanager xfce4-notifyd xfce4-screenshooter network-manager-gnome \
gnome-calculator pavucontrol zenity xdg-user-dirs \
modemmanager mobile-broadband-provider-info wireless-tools net-tools ethtool traceroute ncdu \
firmware-amd-graphics firmware-intel-misc firmware-linux-free \
rsync openssh-client parted powertop zram-tools libgl1-mesa-dri mesa-utils \
earlyoom irqbalance thermald acpi brightnessctl inxi \
dnsmasq-base nftables avahi-daemon libnss-mdns \
btrfs-progs xfsprogs f2fs-tools \
fonts-crosextra-carlito fonts-crosextra-caladea \
at-spi2-core speech-dispatcher espeak-ng xzoom onboard \
xserver-xorg-input-wacom udftools eject"
# Grupos pesados: NÃO entram por padrão (ISO já tem ~1,27 GB). Ligar no build:
#   WITH_MICROCODE=1      microcode Intel/AMD (estabilidade/segurança, ~dezenas de MB)
#   WITH_PRINTING=1       CUPS + configurador de impressora
#   WITH_LEGACY_XORG=1    drivers X antigos (intel/amdgpu/radeon/nouveau/qxl/vmware);
#                         o padrão modesetting/fbdev/vesa cobre o resto
#   WITH_EXTRA_FIRMWARE=1 firmware-linux-nonfree (grande; só se faltar um driver)
if [ "${WITH_MICROCODE:-0}" = "1" ]; then OPTIONAL="$OPTIONAL amd64-microcode intel-microcode"; fi
if [ "${WITH_PRINTING:-0}" = "1" ]; then OPTIONAL="$OPTIONAL cups cups-filters system-config-printer"; fi
if [ "${WITH_LEGACY_XORG:-0}" = "1" ]; then OPTIONAL="$OPTIONAL xserver-xorg-video-intel xserver-xorg-video-amdgpu xserver-xorg-video-radeon xserver-xorg-video-nouveau xserver-xorg-video-qxl xserver-xorg-video-vmware"; fi
if [ "${WITH_EXTRA_FIRMWARE:-0}" = "1" ]; then OPTIONAL="$OPTIONAL firmware-linux-nonfree"; fi

# Aplicativos do desktop Linux de verdade (conjunto do Linux Mint / Xfce):
# navegador Firefox, LibreOffice, Thunderbird, GIMP, VLC, Nemo, editores de
# texto (Pluma/Mousepad), leitor de PDF (Atril), visualizador de fotos (Eog,
# Ristretto), calculadora, monitor do sistema, terminais, compactadores,
# Timeshift, Simple Scan, Drawing e Xfburn. Entram só os que existirem nesta
# versão do Debian (lista filtrada no build).
APPS="libreoffice-writer libreoffice-calc libreoffice-impress libreoffice-gtk3 \
thunderbird gimp vlc nemo pluma mousepad atril eog ristretto galculator \
gnome-system-monitor gnome-terminal xfce4-terminal file-roller xarchiver \
timeshift simple-scan drawing xfburn fastfetch"
if [ "${WITH_MINT_APPS:-1}" != "1" ]; then APPS=""; fi

mkdir -p "$WORK" "$OUT_DIR"
WORK="$(cd "$WORK" && pwd)"

cleanup_mounts() {
  for m in dev/pts dev sys proc; do
    if mountpoint -q "$ROOTFS/$m" 2>/dev/null; then $SUDO umount "$ROOTFS/$m" 2>/dev/null || $SUDO umount -l "$ROOTFS/$m" 2>/dev/null || true; fi
  done
}
trap cleanup_mounts EXIT

# ------------------------------------------------------------------ 1. artes
say "Gerando artes de abertura (versão $VERSION)"
ART="$WORK/art"
mkdir -p "$ART"
if python3 -c "import PIL" >/dev/null 2>&1; then
  python3 "$HERE/make-art.py" "$REPO/docs/icon.png" "$REPO/app/src/main/assets/mac/img/wall-mar.jpg" "$VERSION" "$ART"
else
  echo "  (Pillow ausente: usando as artes de iso/art)"
  cp -a "$HERE/art/." "$ART/"
fi

# ------------------------------------------------------------------ 2. rootfs Debian
say "Montando o sistema ao vivo (Debian $SUITE $ARCH — debootstrap)"
ROOTFS="$WORK/rootfs"
if [ "${REUSE_ROOTFS:-0}" = "1" ] && [ -x "$ROOTFS/usr/bin/chromium" ] && [ -d "$ROOTFS/lib/modules" ]; then
  say "Reutilizando o rootfs existente em $ROOTFS (REUSE_ROOTFS=1)"
else
  $SUDO rm -rf "$ROOTFS"
  $SUDO mkdir -p "$ROOTFS"
  # debootstrap antigo (ex.: Ubuntu 24.04) ainda não conhece o script "trixie":
  # o do bookworm serve (o restante vem dos próprios pacotes do Debian).
  DB_SCRIPTS="${DEBOOTSTRAP_DIR:-/usr/share/debootstrap}/scripts"
  if [ ! -f "$DB_SCRIPTS/$SUITE" ] && [ -f "$DB_SCRIPTS/bookworm" ]; then
    $SUDO cp "$DB_SCRIPTS/bookworm" "$DB_SCRIPTS/$SUITE"
  fi
  $SUDO env DEBOOTSTRAP_DIR="${DEBOOTSTRAP_DIR:-}" "$DEBOOTSTRAP" --arch="$ARCH" --variant=minbase \
    --components=main,contrib,non-free-firmware \
    --include=ca-certificates,locales,tzdata \
    "$SUITE" "$ROOTFS" "$MIRROR"

  $SUDO cp /etc/resolv.conf "$ROOTFS/etc/resolv.conf"
  $SUDO mount -t proc proc "$ROOTFS/proc"
  $SUDO mount --bind /sys "$ROOTFS/sys"
  $SUDO mount --bind /dev "$ROOTFS/dev"
  $SUDO mount --bind /dev/pts "$ROOTFS/dev/pts"
  # Em máquinas arm64 rodando o debootstrap x86_64 via qemu-user algum postinst
  # pode falhar de forma intermitente; repetir o dpkg --configure -a resolve.
  for i in 1 2 3; do
    $SUDO chroot "$ROOTFS" dpkg --configure -a >/dev/null 2>&1 && break
  done

  # Respostas prontas para teclado pt-BR, idioma e fuso (instalação não interativa)
  $SUDO tee "$ROOTFS/tmp/preseed.cfg" >/dev/null <<'EOF'
locales locales/default_environment_locale select pt_BR.UTF-8
locales locales/locales_to_be_generated multiselect pt_BR.UTF-8 UTF-8, en_US.UTF-8 UTF-8
keyboard-configuration keyboard-configuration/layoutcode string br
keyboard-configuration keyboard-configuration/variantcode string nodeadkeys
keyboard-configuration keyboard-configuration/xkb-keymap select br
keyboard-configuration keyboard-configuration/modelcode string pc105
console-setup console-setup/charmap47 select UTF-8
console-setup console-setup/fontface47 select Fixed
tzdata tzdata/Areas select America
tzdata tzdata/Zones/America select Sao_Paulo
EOF
  $SUDO chroot "$ROOTFS" debconf-set-selections /tmp/preseed.cfg

  # Instala um conjunto de pacotes com até 3 tentativas (e dpkg --configure -a entre elas).
  apt_install() {
    local pkgs="$1" log="$2" try
    [ -n "$pkgs" ] || return 0
    for try in 1 2 3; do
      if $SUDO env DEBIAN_FRONTEND=noninteractive LC_ALL=C.UTF-8 \
        chroot "$ROOTFS" apt-get install -y --no-install-recommends --no-install-suggests \
        -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold \
        -o Acquire::Languages=none -o Acquire::Retries=3 $pkgs >>"$log" 2>&1; then
        return 0
      fi
      echo "  (apt: tentativa $try falhou; repetindo dpkg --configure -a)"
      $SUDO chroot "$ROOTFS" dpkg --configure -a >>"$log" 2>&1 || true
    done
    return 1
  }

  say "Instalando os pacotes (Chromium, Xorg, kernel, rede, som, firmware)"
  OPT_OK=""
  for p in $OPTIONAL; do
    if $SUDO chroot "$ROOTFS" apt-cache show "$p" >/dev/null 2>&1; then OPT_OK="$OPT_OK $p"; fi
  done
  apt_install "$PACKAGES $OPT_OK" "$WORK/apt-install.log" || { tail -40 "$WORK/apt-install.log"; echo "ERRO: falha no apt-get install"; exit 1; }

  # Aplicativos do desktop Linux (Firefox, LibreOffice, Thunderbird, GIMP, VLC, Nemo…)
  APPS_OK=""
  APPS_SKIP=""
  FF=""
  if $SUDO chroot "$ROOTFS" apt-cache show firefox-esr >/dev/null 2>&1; then FF="firefox-esr"
  elif $SUDO chroot "$ROOTFS" apt-cache show firefox >/dev/null 2>&1; then FF="firefox"; fi
  for p in $APPS $FF; do
    if $SUDO chroot "$ROOTFS" apt-cache show "$p" >/dev/null 2>&1; then APPS_OK="$APPS_OK $p"; else APPS_SKIP="$APPS_SKIP $p"; fi
  done
  [ -n "$APPS_SKIP" ] && echo "  apps ausentes nesta versão do Debian (ignorados):$APPS_SKIP"
  say "Instalando os aplicativos do desktop Linux:$APPS_OK"
  apt_install "$APPS_OK" "$WORK/apt-apps.log" || { tail -40 "$WORK/apt-apps.log"; echo "ERRO: falha ao instalar os aplicativos"; exit 1; }

  # Espaço: sem documentação, manuais, listas do apt nem .deb guardados
  $SUDO rm -rf "$ROOTFS"/usr/share/doc/* "$ROOTFS"/usr/share/man/* "$ROOTFS"/usr/share/info/* \
    "$ROOTFS"/var/lib/apt/lists/* "$ROOTFS"/var/cache/apt/archives/*.deb "$ROOTFS"/var/cache/apt/*.bin \
    2>/dev/null || true
  # traduções: só português e inglês (o resto só ocuparia espaço)
  find "$ROOTFS/usr/share/locale" -mindepth 1 -maxdepth 1 -type d ! -name 'pt*' ! -name 'en*' -exec $SUDO rm -rf {} + 2>/dev/null || true
  cleanup_mounts
  $SUDO rm -f "$ROOTFS/etc/resolv.conf"
fi

# ------------------------------------------------------------------ 3. Mamute OS dentro do rootfs
say "Copiando o Mamute OS para dentro do ISO"
$SUDO cp -a "$HERE/overlay/." "$ROOTFS/"
$SUDO rm -rf "$ROOTFS/opt/mamute"
$SUDO mkdir -p "$ROOTFS/opt/mamute"
$SUDO cp -a "$REPO/app/src/main/assets/mac/." "$ROOTFS/opt/mamute/"

# Ajustes só na cópia do ISO: carrega js/iso.js (modo desktop), js/linux.js
# (Terminal Mamute → bash real) e troca o texto "Android" do Atualizar por "ISO".
$SUDO python3 - "$ROOTFS/opt/mamute" "$VERSION" "$CODE" "$HERE/overlay/usr/local/share/mamute/iso.js" "$HERE/overlay/usr/local/share/mamute/linux-apps.js" <<'PY'
import pathlib, sys
app = pathlib.Path(sys.argv[1]); version, code, iso_src = sys.argv[2], sys.argv[3], sys.argv[4]
src = pathlib.Path(iso_src).read_text(encoding='utf-8')
src = src.replace('__MAMUTE_VERSION__', version).replace('__MAMUTE_CODE__', code)
(app / 'js' / 'iso.js').write_text(src, encoding='utf-8')

idx = (app / 'index.html').read_text(encoding='utf-8')
if 'js/iso.js' not in idx:
    tag = '<script src="js/bridge.js"></script>'
    if tag in idx:
        idx = idx.replace(tag, tag + '\n<script src="js/iso.js"></script>', 1)
    elif '</body>' in idx:
        idx = idx.replace('</body>', '<script src="js/iso.js"></script>\n</body>', 1)
    else:
        raise SystemExit('index.html: ponto para inserir js/iso.js não encontrado')
# Terminal Mamute → bash real (js/linux.js). Se o app já traz o script, não mexe.
if (app / 'js' / 'linux.js').exists() and 'js/linux.js' not in idx:
    for tag in ('<script src="js/apps/terminal.js"></script>', '<script src="js/shell.js"></script>'):
        if tag in idx:
            idx = idx.replace(tag, '<script src="js/linux.js"></script>\n' + tag, 1)
            break
    else:
        idx = idx.replace('</body>', '<script src="js/linux.js"></script>\n</body>', 1)

# App "Linux Mamute" (só no ISO): lista e abre os programas reais do Linux
# (Firefox, LibreOffice, Thunderbird, GIMP, VLC, Nemo…) e entra no Dock.
lx_src = pathlib.Path(sys.argv[5]) if len(sys.argv) > 5 else None
if lx_src and lx_src.exists():
    (app / 'js' / 'linux-apps.js').write_text(lx_src.read_text(encoding='utf-8'), encoding='utf-8')
    if 'js/linux-apps.js' not in idx:
        idx = idx.replace('</body>', '<script src="js/linux-apps.js"></script>\n</body>', 1)
    desk = app / 'js' / 'desktop.js'
    if desk.exists():
        d = desk.read_text(encoding='utf-8')
        if 'DOCK_APPS' in d and "'linux'" not in d.split('DOCK_APPS', 1)[1].split(']', 1)[0]:
            head, rest = d.split('DOCK_APPS', 1)
            arr, tail = rest.split(']', 1)
            arr = arr.replace("'store'", "'store', 'linux'", 1)
            d = head + 'DOCK_APPS' + arr + ']' + tail
            if 'LP_ORDER' in d and "'linux'" not in d.split('LP_ORDER', 1)[1].split(']', 1)[0]:
                h2, r2 = d.split('LP_ORDER', 1)
                a2, t2 = r2.split(']', 1)
                a2 = a2.replace("'launchpad'", "'launchpad', 'linux'", 1)
                d = h2 + 'LP_ORDER' + a2 + ']' + t2
            desk.write_text(d, encoding='utf-8')
(app / 'index.html').write_text(idx, encoding='utf-8')

up = app / 'js' / 'apps' / 'update.js'
t = up.read_text(encoding='utf-8')
pairs = [
    ('Baixar e Instalar', 'Baixar ISO'),
    ('Abrir Instalador', 'Abrir página da versão'),
    ('Instalador aberto', 'Download iniciado'),
    ('Abrindo o instalador…', 'Preparando o download…'),
    ('Confirme tocando em <b>Instalar</b> na tela do Android. O Mamute será atualizado e seus dados continuam guardados.',
     'O ISO novo está sendo salvo na pasta <b>Downloads</b>. Grave num pendrive (Rufus, balenaEtcher ou Ventoy) para dar boot e atualizar.'),
    ('O Android vai pedir sua confirmação para instalar a nova versão.',
     'O arquivo ISO novo vai para a pasta Downloads.'),
    ('Download do APK', 'Download do ISO'),
    ('O app consulta a versão mais recente publicada no GitHub e, se houver, baixa o APK e abre o instalador do Android.',
     'O Mamute consulta a versão mais recente publicada no GitHub e, se houver, baixa o ISO novo para a pasta Downloads.'),
    ('A verificação só pergunta ao GitHub qual é a última versão publicada e baixa o APK oficial. Nenhum dado seu sai deste aparelho. O Android sempre pede uma confirmação antes de instalar.',
     'A verificação só pergunta ao GitHub qual é a última versão publicada e baixa o ISO oficial. Nenhum dado seu sai deste aparelho; o ISO novo é gravado por você num pendrive.'),
]
for a, b in pairs:
    t = t.replace(a, b)
up.write_text(t, encoding='utf-8')
print('  app do ISO ajustado (versão %s / build %s)' % (version, code))
PY

$SUDO mkdir -p "$ROOTFS/usr/local/share/mamute/splash"
$SUDO cp "$ART"/splash-*.png "$ROOTFS/usr/local/share/mamute/splash/"
# Versão crua (BGRA, 32 bits) das artes de abertura para o splash no framebuffer
# (mamute-fbsplash.py escreve direto em /dev/fb0, sem depender do pacote fbida).
if python3 -c "import PIL" >/dev/null 2>&1; then
  $SUDO python3 - "$ROOTFS/usr/local/share/mamute/splash" <<'PYSPLASH'
import os, sys
from PIL import Image
d = sys.argv[1]
for f in sorted(os.listdir(d)):
    if not (f.startswith('splash-') and f.endswith('.png')): continue
    im = Image.open(os.path.join(d, f)).convert('RGB')
    r, g, b = im.split()
    im2 = Image.merge('RGBA', (b, g, r, Image.new('L', im.size, 255)))
    open(os.path.join(d, f[:-4] + '.bgra'), 'wb').write(im2.tobytes())
    print('  splash cru:', f[:-4] + '.bgra', im.size)
PYSPLASH
fi
$SUDO cp "$REPO/app/src/main/assets/mac/img/wall-mar.jpg" "$ROOTFS/usr/local/share/mamute/wallpaper.jpg"
$SUDO chmod -R a+rX "$ROOTFS/usr/local/share/mamute"
$SUDO chmod 755 "$ROOTFS"/usr/local/bin/* 2>/dev/null || true
$SUDO chmod 755 "$ROOTFS"/usr/local/sbin/* 2>/dev/null || true
$SUDO cp "$HERE/rootfs-setup.sh" "$ROOTFS/setup-rootfs.sh"
$SUDO env MAMUTE_VERSION="$VERSION" MAMUTE_REPO="$GITHUB_REPO" MAMUTE_SUITE="$SUITE" MAMUTE_ARCH="$ARCH" \
  chroot "$ROOTFS" /bin/bash /setup-rootfs.sh
$SUDO rm -f "$ROOTFS/setup-rootfs.sh" "$ROOTFS/etc/resolv.conf"

# ------------------------------------------------------------------ 4. kernel + initramfs
say "Preparando kernel e initramfs"
KVER="$(ls "$ROOTFS/lib/modules" | head -1)"
[ -n "$KVER" ] || { echo "ERRO: módulos do kernel não encontrados"; exit 1; }
KIMG=""
for p in "$ROOTFS"/boot/vmlinuz-"$KVER" "$ROOTFS"/boot/vmlinuz-*-"$ARCH"; do [ -f "$p" ] && KIMG="$p" && break; done
[ -n "$KIMG" ] || { echo "ERRO: kernel (vmlinuz) não encontrado em $ROOTFS/boot"; exit 1; }
BUSYBOX_STATIC="$ROOTFS/bin/busybox"
[ -x "$BUSYBOX_STATIC" ] || BUSYBOX_STATIC="$(command -v busybox || true)"
[ -x "$BUSYBOX_STATIC" ] || { echo "ERRO: busybox estático não encontrado"; exit 1; }

ISO_ROOT="$WORK/isoroot"
KEEP_SQ=""
if [ "${REUSE_SQUASHFS:-0}" = "1" ] && [ -s "$ISO_ROOT/mamute/rootfs.squashfs" ]; then
  KEEP_SQ="$WORK/rootfs.squashfs.keep"
  $SUDO mv "$ISO_ROOT/mamute/rootfs.squashfs" "$KEEP_SQ"
fi
$SUDO rm -rf "$ISO_ROOT"
$SUDO mkdir -p "$ISO_ROOT/boot" "$ISO_ROOT/mamute" "$ISO_ROOT/isolinux" "$ISO_ROOT/EFI/BOOT"
$SUDO chown -R "$(id -u):$(id -g)" "$ISO_ROOT"
if [ -n "$KEEP_SQ" ]; then
  $SUDO mv "$KEEP_SQ" "$ISO_ROOT/mamute/rootfs.squashfs"
  $SUDO chown "$(id -u):$(id -g)" "$ISO_ROOT/mamute/rootfs.squashfs"
fi
cp "$KIMG" "$ISO_ROOT/boot/vmlinuz"
[ "$ARCH" = "amd64" ] && cp "$KIMG" "$ISO_ROOT/boot/vmlinuz-lts" || true

INITRD="$WORK/initramfs"
$SUDO rm -rf "$INITRD"
mkdir -p "$INITRD/bin" "$INITRD/sbin" "$INITRD/usr/bin" "$INITRD/usr/sbin" "$INITRD/dev" "$INITRD/proc" "$INITRD/sys" "$INITRD/newroot" "$INITRD/media" "$INITRD/lib/modules/$KVER"
cp "$BUSYBOX_STATIC" "$INITRD/bin/busybox"
chmod 755 "$INITRD/bin/busybox"
cp "$HERE/initramfs-init" "$INITRD/init"
chmod 755 "$INITRD/init"
python3 - "$ROOTFS" "$KVER" "$INITRD" squashfs overlay loop isofs cdrom sr_mod sd_mod ahci libahci libata ata_piix ata_generic \
  pata_acpi usb-storage uas xhci-pci xhci-hcd ehci-pci ehci-hcd ohci-pci ohci-hcd uhci-hcd virtio_blk virtio_scsi \
  virtio_pci usbcore scsi_mod nvme nvme_core mmc_block mmc_core sdhci sdhci_pci sdhci_acpi hid_generic usbhid <<'PY'
import gzip, lzma, os, shutil, subprocess, sys
root, kver, out = sys.argv[1], sys.argv[2], sys.argv[3]
names = sys.argv[4:]
mdir = os.path.join(root, 'lib/modules', kver)
dep = {}
depfile = os.path.join(mdir, 'modules.dep')
if os.path.exists(depfile):
    for line in open(depfile):
        line = line.strip()
        if not line or ':' not in line: continue
        m, ds = line.split(':', 1)
        dep[m.strip()] = [d.strip() for d in ds.split() if d.strip()]
def modname(p):
    b = os.path.basename(p)
    for suf in ('.ko.gz', '.ko.zst', '.ko.xz', '.ko'):
        if b.endswith(suf): return b[:-len(suf)].replace('-', '_')
    return b.replace('-', '_')
byname = {modname(p): p for p in dep}
if not dep:
    for dp, _, fs in os.walk(os.path.join(mdir, 'kernel')):
        for f in fs:
            if '.ko' in f:
                p = os.path.relpath(os.path.join(dp, f), mdir)
                dep[p] = []; byname[modname(p)] = p
want, seen = [], set()
def add(p):
    if p in seen or p not in dep: return
    seen.add(p); want.append(p)
    for d in dep.get(p, []): add(d)
missing = []
for n in names:
    p = byname.get(n.replace('-', '_'))
    if p: add(p)
    else: missing.append(n)
outdir = os.path.join(out, 'lib/modules', kver)
os.makedirs(outdir, exist_ok=True)
lines = []
for p in want:
    src = os.path.join(mdir, p)
    if not os.path.exists(src): continue
    rel = p
    for suf in ('.gz', '.zst', '.xz'):
        if rel.endswith(suf): rel = rel[:-len(suf)]
    dst = os.path.join(outdir, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if p.endswith('.gz'):
        with gzip.open(src, 'rb') as fi, open(dst, 'wb') as fo: shutil.copyfileobj(fi, fo)
    elif p.endswith('.xz'):
        with lzma.open(src, 'rb') as fi, open(dst, 'wb') as fo: shutil.copyfileobj(fi, fo)
    elif p.endswith('.zst'):
        if not shutil.which('zstd'):
            missing.append(p + ' (zstd ausente no host)'); continue
        with open(dst, 'wb') as fo:
            subprocess.run(['zstd', '-dc', src], stdout=fo, check=True)
    else:
        shutil.copyfile(src, dst)
    deps = [d for d in dep.get(p, [])]
    for i, d in enumerate(deps):
        for suf in ('.gz', '.zst', '.xz'):
            if d.endswith(suf): deps[i] = d[:-len(suf)]
    lines.append(rel + ': ' + ' '.join(deps))
open(os.path.join(outdir, 'modules.dep'), 'w').write('\n'.join(lines) + '\n')
print('  initramfs: %d módulos copiados' % len(lines))
if missing: print('  aviso: módulos ausentes/ignorados:', ', '.join(missing))
PY

( cd "$INITRD" && find . -print0 | cpio --null -o --format=newc 2>/dev/null | gzip -9 ) > "$ISO_ROOT/boot/initramfs-mamute"
ls -la "$ISO_ROOT/boot/initramfs-mamute" | awk '{print "  initramfs:", $5, "bytes"}'

# ------------------------------------------------------------------ 5. rootfs.squashfs
say "Compactando o sistema (squashfs)"
if [ "${REUSE_SQUASHFS:-0}" = "1" ] && [ -s "$ISO_ROOT/mamute/rootfs.squashfs" ]; then
  say "Reutilizando o rootfs.squashfs existente (REUSE_SQUASHFS=1)"
else
  $SUDO rm -f "$ISO_ROOT/mamute/rootfs.squashfs"
  # Padrão xz (menor ISO). SQUASH_COMP=zstd: descomprime bem mais rápido em
  # PC fraco, ao custo de ISO um pouco maior; se o mksquashfs do host não
  # tiver zstd, cai para xz/gzip sozinho.
  if [ "${SQUASH_COMP:-xz}" = "zstd" ]; then
    $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp zstd -Xcompression-level 19 -b 512K -no-progress -quiet 2>/dev/null \
      || $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp xz -b 512K -no-progress -quiet 2>/dev/null \
      || $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp gzip -b 256K -no-progress -quiet
  else
    $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp xz -b 512K -no-progress -quiet 2>/dev/null \
      || $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp gzip -b 256K -no-progress -quiet
  fi
fi
$SUDO chmod 644 "$ISO_ROOT/mamute/rootfs.squashfs"
printf '%s\n' "$VERSION" > "$ISO_ROOT/mamute/VERSION"
printf 'Mamute OS %s — ISO ao vivo para notebooks (Linux Debian %s, %s)\n' "$VERSION" "$SUITE" "$ARCH" > "$ISO_ROOT/.mamute-release"

# ------------------------------------------------------------------ 6. bootloaders
say "Montando os menus de boot (ISOLINUX/BIOS + GRUB/UEFI)"

# ISOLINUX (BIOS)
ISOLINUX_BIN=""
for p in /usr/lib/ISOLINUX/isolinux.bin /usr/lib/syslinux/bios/isolinux.bin; do [ -f "$p" ] && ISOLINUX_BIN="$p" && break; done
[ -n "$ISOLINUX_BIN" ] || { echo "ERRO: isolinux.bin não encontrado (instale isolinux)"; exit 1; }
ISOHDPFX=""
for p in /usr/lib/ISOLINUX/isohdpfx.bin /usr/lib/syslinux/bios/isohdpfx.bin /usr/lib/syslinux/mbr/isohdpfx.bin; do [ -f "$p" ] && ISOHDPFX="$p" && break; done
[ -n "$ISOHDPFX" ] || { echo "ERRO: isohdpfx.bin não encontrado (instale isolinux/syslinux-common)"; exit 1; }
SYSLINUX_MODS="$(dirname "$(find /usr/lib -name vesamenu.c32 2>/dev/null | head -1)")"
[ -f "$SYSLINUX_MODS/vesamenu.c32" ] || { echo "ERRO: módulos do syslinux (vesamenu.c32) não encontrados"; exit 1; }
for f in ldlinux.c32 vesamenu.c32 libcom32.c32 libutil.c32; do
  cp "$SYSLINUX_MODS/$f" "$ISO_ROOT/isolinux/$f"
done
cp "$ISOLINUX_BIN" "$ISO_ROOT/isolinux/isolinux.bin"
cp "$ART/isolinux-bg.png" "$ISO_ROOT/isolinux/isolinux-bg.png"
sed -e "s/@VERSION@/$VERSION/g" -e "s/@TIMEOUT@/$BOOT_TIMEOUT/g" "$HERE/boot/isolinux/isolinux.cfg" > "$ISO_ROOT/isolinux/isolinux.cfg"

# GRUB (UEFI)
GRUB_MODULES_DIR="${GRUB_MODULES_DIR:-}"
if [ -z "$GRUB_MODULES_DIR" ]; then
  for d in /usr/lib/grub/x86_64-efi /usr/share/grub/x86_64-efi; do
    [ -f "$d/linux.mod" ] && GRUB_MODULES_DIR="$d" && break
  done
fi
[ -n "$GRUB_MODULES_DIR" ] && [ -f "$GRUB_MODULES_DIR/linux.mod" ] || {
  echo "ERRO: módulos x86_64-efi do GRUB não encontrados (instale grub-efi-amd64-bin ou use GRUB_MODULES_DIR=...)"; exit 1; }
mkdir -p "$ISO_ROOT/boot/grub/theme"
sed -e "s/@VERSION@/$VERSION/g" -e "s/@TIMEOUT@/$BOOT_TIMEOUT/g" "$HERE/boot/grub/theme/theme.txt" > "$ISO_ROOT/boot/grub/theme/theme.txt"
cp "$HERE/boot/grub/theme"/*.png "$ISO_ROOT/boot/grub/theme/"
cp "$HERE/boot/grub/theme"/*.pf2 "$ISO_ROOT/boot/grub/theme/"
cp "$ART/grub-bg.png" "$ISO_ROOT/boot/grub/theme/background.png"
sed -e "s/@VERSION@/$VERSION/g" -e "s/@TIMEOUT@/$BOOT_TIMEOUT/g" "$HERE/boot/grub/grub.cfg" > "$ISO_ROOT/boot/grub/grub.cfg"

# O UEFI carrega o EFI a partir da imagem efi.img, entao o GRUB nao acha sozinho o
# /boot/grub/grub.cfg que esta no CD. O early.cfg vai embutido no BOOTX64.EFI (-c) e
# procura o CD pelo arquivo /boot/grub/grub.cfg, carregando o menu completo dele.
# Só entram os módulos que existem nesta versão do GRUB (o grub-efi-amd64-bin do
# Ubuntu, por exemplo, não traz efi_uga.mod — era isso que quebrava o build no CI).
GRUB_MODS_WANT="part_gpt part_msdos fat iso9660 normal search search_fs_file search_fs_uuid search_label configfile linux echo test all_video video video_fb efi_gop efi_uga gfxterm gfxmenu png font boot chain halt reboot serial terminal loopback minicmd ext2"
GRUB_MODS=""
GRUB_SKIP=""
for m in $GRUB_MODS_WANT; do
  if [ -f "$GRUB_MODULES_DIR/$m.mod" ]; then GRUB_MODS="$GRUB_MODS $m"; else GRUB_SKIP="$GRUB_SKIP $m"; fi
done
[ -n "$GRUB_SKIP" ] && echo "  GRUB: módulos ausentes nesta versão (ignorados):$GRUB_SKIP"
grub-mkimage -O x86_64-efi -d "$GRUB_MODULES_DIR" -p /boot/grub -c "$HERE/boot/grub/early.cfg" \
  -o "$ISO_ROOT/EFI/BOOT/BOOTX64.EFI" $GRUB_MODS
EFI_IMG="$ISO_ROOT/boot/efi.img"
rm -f "$EFI_IMG"
dd if=/dev/zero of="$EFI_IMG" bs=1M count=16 status=none
mkfs.fat -F 16 -n MAMUTE_EFI "$EFI_IMG" >/dev/null
mmd -i "$EFI_IMG" ::/EFI ::/EFI/BOOT
mcopy -i "$EFI_IMG" "$ISO_ROOT/EFI/BOOT/BOOTX64.EFI" ::/EFI/BOOT/BOOTX64.EFI

# ------------------------------------------------------------------ 7. ISO
say "Gerando $ISO_NAME"
cd "$WORK"
rm -f "$OUT_DIR/$ISO_NAME"
xorriso -as mkisofs \
  -iso-level 3 -full-iso9660-filenames -joliet -joliet-long \
  -volid MAMUTEOS \
  -eltorito-boot isolinux/isolinux.bin -eltorito-catalog isolinux/boot.cat \
  -no-emul-boot -boot-load-size 4 -boot-info-table \
  -eltorito-alt-boot -e boot/efi.img -no-emul-boot \
  -isohybrid-mbr "$ISOHDPFX" \
  -isohybrid-gpt-basdat \
  -o "$OUT_DIR/$ISO_NAME" "$ISO_ROOT" 2>&1 | grep -E "xorriso : UPDATE|Total|written|FAILURE|error" | tail -3 || true

( cd "$OUT_DIR" && sha256sum "$ISO_NAME" > "$ISO_NAME.sha256" )
SIZE="$(du -h "$OUT_DIR/$ISO_NAME" | cut -f1)"
BYTES="$(stat -c %s "$OUT_DIR/$ISO_NAME")"
SHA="$(cut -d' ' -f1 "$OUT_DIR/$ISO_NAME.sha256")"

say "Pronto!"
echo "  Arquivo : $OUT_DIR/$ISO_NAME"
echo "  Tamanho : $SIZE ($BYTES bytes)"
echo "  SHA-256 : $SHA"
echo "  Kernel  : $KVER (Debian $SUITE, $ARCH)"
echo
echo "  Gravar num pendrive:  sudo dd if=$OUT_DIR/$ISO_NAME of=/dev/sdX bs=4M status=progress oflag=sync"
echo "  Testar no QEMU:       qemu-system-x86_64 -m 2048 -cdrom $OUT_DIR/$ISO_NAME"
