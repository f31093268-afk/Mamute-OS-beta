#!/usr/bin/env bash
# ============================================================================
# Mamute OS — ISO ao vivo para notebooks (x86_64)
#
# Gera dist/Mamute-OS-v<VERSAO>-desktop.iso: um Linux ao vivo (Alpine) que
# inicia direto na interface do Mamute OS em tela cheia (Chromium em quiosque),
# com abertura com o logo do mamute, papel de parede Mamute e funcionamento
# offline. Funciona em BIOS (ISOLINUX) e UEFI (GRUB), em CD/DVD ou pendrive.
#
# Uso:
#   ./iso/build-iso.sh                  # versão lida do build.sh (VERSION_NAME/CODE)
#   VERSION=1.6.0 CODE=8 ./iso/build-iso.sh
#   OUT_DIR=dist ./iso/build-iso.sh
#
# Requisitos (Ubuntu/Debian): xorriso squashfs-tools mtools isolinux syslinux-common
#   grub-common grub-efi-amd64-bin cpio dosfstools python3 curl, root/sudo e
#   ~3 GB livres em ISO_WORK (/tmp/mamute-iso-build).
# Em máquinas arm64 é preciso binfmt (qemu-user-static) para rodar o apk/chroot x86_64.
# ============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/.." && pwd)"

VERSION="${VERSION:-$(sed -n 's/^VERSION_NAME=.*:-\([^}]*\)}.*/\1/p' "$REPO/build.sh" | head -1)}"
CODE="${CODE:-$(sed -n 's/^VERSION_CODE=.*:-\([^}]*\)}.*/\1/p' "$REPO/build.sh" | head -1)}"
[ -n "$VERSION" ] || { echo "ERRO: VERSION não definida"; exit 1; }
[ -n "$CODE" ] || CODE=1
GITHUB_REPO="${GITHUB_REPO:-f31093268-afk/Mamute-OS-beta}"

ALPINE_BRANCH="${ALPINE_BRANCH:-v3.25}"
ALPINE_REL="${ALPINE_REL:-3.25.1}"
ALPINE_MINIROOTFS_SHA256="${ALPINE_MINIROOTFS_SHA256:-b1382140c8e6c1b83d2aa7a1e2f1ea96d049110e9e75f79ea64af63ec0fa5a53}"
APK_TOOLS_VER="${APK_TOOLS_VER:-3.0.15-r0}"
BUSYBOX_STATIC_VER="${BUSYBOX_STATIC_VER:-1.38.0-r13}"
MIRROR="${ALPINE_MIRROR:-https://dl-cdn.alpinelinux.org/alpine}"

WORK="${ISO_WORK:-/tmp/mamute-iso-build}"
OUT_DIR="${OUT_DIR:-$REPO/dist}"
ISO_NAME="Mamute-OS-v${VERSION}-desktop.iso"
BOOT_TIMEOUT="${BOOT_TIMEOUT:-5}"

SUDO=""
if [ "$(id -u)" -ne 0 ]; then SUDO="sudo"; fi

say() { printf '\n\033[1;35m==>\033[0m %s\n' "$*"; }

# Pacotes do sistema ao vivo. Firmware: só o que um notebook usa (vídeo Intel/AMD,
# Wi-Fi Intel/MediaTek/Realtek/Broadcom, microcódigo AMD). O metapacote
# linux-firmware completo tem ~885 MB e não cabe num ISO leve.
PACKAGES="alpine-base linux-lts chromium xorg-server xinit xauth xrandr xset xsetroot openbox \
xf86-input-libinput xf86-input-evdev xf86-video-vesa xf86-video-fbdev xf86-video-amdgpu xf86-video-intel \
feh fbida-fbi font-dejavu font-liberation ca-certificates dbus dhcpcd eudev eudev-openrc udev-init-scripts \
linux-firmware-i915 linux-firmware-xe linux-firmware-amdgpu linux-firmware-radeon linux-firmware-intel \
linux-firmware-mediatek linux-firmware-rtw89 linux-firmware-rtw88 linux-firmware-rtlwifi linux-firmware-rtl_nic \
linux-firmware-realtek linux-firmware-brcm linux-firmware-amd-ucode"

mkdir -p "$WORK" "$OUT_DIR"
WORK="$(cd "$WORK" && pwd)"

# ------------------------------------------------------------------ 1. downloads
say "Baixando Alpine $ALPINE_REL ($ALPINE_BRANCH) e ferramentas"
mkdir -p "$WORK/dl"
cd "$WORK/dl"
if [ ! -f "alpine-minirootfs-${ALPINE_REL}-x86_64.tar.gz" ]; then
  curl -fsSL -o "alpine-minirootfs-${ALPINE_REL}-x86_64.tar.gz" \
    "$MIRROR/$ALPINE_BRANCH/releases/x86_64/alpine-minirootfs-${ALPINE_REL}-x86_64.tar.gz"
fi
echo "${ALPINE_MINIROOTFS_SHA256}  alpine-minirootfs-${ALPINE_REL}-x86_64.tar.gz" | sha256sum -c - >/dev/null
[ -f "apk-tools-static-${APK_TOOLS_VER}.apk" ] || curl -fsSL -o "apk-tools-static-${APK_TOOLS_VER}.apk" \
  "$MIRROR/$ALPINE_BRANCH/main/x86_64/apk-tools-static-${APK_TOOLS_VER}.apk"
[ -f "busybox-static-${BUSYBOX_STATIC_VER}.apk" ] || curl -fsSL -o "busybox-static-${BUSYBOX_STATIC_VER}.apk" \
  "$MIRROR/$ALPINE_BRANCH/main/x86_64/busybox-static-${BUSYBOX_STATIC_VER}.apk"
rm -rf apkst bbstatic && mkdir -p apkst bbstatic
tar -xzf "apk-tools-static-${APK_TOOLS_VER}.apk" -C apkst 2>/dev/null || true
tar -xzf "busybox-static-${BUSYBOX_STATIC_VER}.apk" -C bbstatic 2>/dev/null || true
APK="$WORK/dl/apkst/sbin/apk.static"
BUSYBOX_STATIC="$WORK/dl/bbstatic/bin/busybox.static"
[ -x "$APK" ] || { echo "ERRO: apk.static não encontrado"; exit 1; }
[ -x "$BUSYBOX_STATIC" ] || { echo "ERRO: busybox.static não encontrado"; exit 1; }
chmod +x "$APK" "$BUSYBOX_STATIC" 2>/dev/null || true

# ------------------------------------------------------------------ 2. artes
say "Gerando artes de abertura (versão $VERSION)"
ART="$WORK/art"
mkdir -p "$ART"
if python3 -c "import PIL" >/dev/null 2>&1; then
  python3 "$HERE/make-art.py" "$REPO/docs/icon.png" "$REPO/app/src/main/assets/mac/img/wall-mar.jpg" "$VERSION" "$ART"
else
  echo "  (Pillow ausente: usando as artes de iso/art)"
  cp -a "$HERE/art/." "$ART/"
fi

# ------------------------------------------------------------------ 3. rootfs
say "Montando o sistema ao vivo (rootfs Alpine + Chromium + Xorg)"
ROOTFS="$WORK/rootfs"
if [ "${REUSE_ROOTFS:-0}" = "1" ] && [ -x "$ROOTFS/usr/bin/chromium" ] && [ -d "$ROOTFS/lib/modules" ]; then
  # Reaproveita um rootfs já instalado (útil para rebuilds rápidos/offline).
  say "Reutilizando o rootfs existente em $ROOTFS (REUSE_ROOTFS=1)"
else
  $SUDO rm -rf "$ROOTFS"
  $SUDO mkdir -p "$ROOTFS"
  $SUDO tar -xzf "$WORK/dl/alpine-minirootfs-${ALPINE_REL}-x86_64.tar.gz" -C "$ROOTFS"
  $SUDO cp /etc/resolv.conf "$ROOTFS/etc/resolv.conf"
  $SUDO "$APK" --root "$ROOTFS" --arch x86_64 \
    --repository "$MIRROR/$ALPINE_BRANCH/main" \
    --repository "$MIRROR/$ALPINE_BRANCH/community" \
    --no-cache add $PACKAGES
fi
$SUDO rm -rf "$ROOTFS"/usr/share/man "$ROOTFS"/usr/share/doc "$ROOTFS"/usr/share/info "$ROOTFS"/var/cache/apk/* 2>/dev/null || true

say "Copiando o Mamute OS para dentro do ISO"
$SUDO cp -a "$HERE/overlay/." "$ROOTFS/"
$SUDO rm -rf "$ROOTFS/opt/mamute"
$SUDO mkdir -p "$ROOTFS/opt/mamute"
$SUDO cp -a "$REPO/app/src/main/assets/mac/." "$ROOTFS/opt/mamute/"

# Ajustes só na cópia do ISO: carrega js/iso.js e troca o texto "Android" do
# Atualizar por "ISO" (o app do repositório não é alterado).
$SUDO python3 - "$ROOTFS/opt/mamute" "$VERSION" "$CODE" "$HERE/overlay/usr/local/share/mamute/iso.js" <<'PY'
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
$SUDO cp "$REPO/app/src/main/assets/mac/img/wall-mar.jpg" "$ROOTFS/usr/local/share/mamute/wallpaper.jpg"
# legível pelo usuário mamute (papel de parede é aberto pelo feh, iso.js pelo Chromium)
$SUDO chmod -R a+rX "$ROOTFS/usr/local/share/mamute"
$SUDO cp "$HERE/rootfs-setup.sh" "$ROOTFS/setup-rootfs.sh"
$SUDO env MAMUTE_VERSION="$VERSION" MAMUTE_REPO="$GITHUB_REPO" chroot "$ROOTFS" /bin/sh /setup-rootfs.sh
$SUDO rm -f "$ROOTFS/setup-rootfs.sh" "$ROOTFS/etc/resolv.conf"

# ------------------------------------------------------------------ 4. kernel + initramfs
say "Preparando kernel e initramfs"
KVER="$(ls "$ROOTFS/lib/modules" | head -1)"
[ -n "$KVER" ] || { echo "ERRO: módulos do kernel não encontrados"; exit 1; }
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
$SUDO cp "$ROOTFS/boot/vmlinuz-lts" "$ISO_ROOT/boot/vmlinuz-lts"

INITRD="$WORK/initramfs"
$SUDO rm -rf "$INITRD"
mkdir -p "$INITRD/bin" "$INITRD/sbin" "$INITRD/usr/bin" "$INITRD/usr/sbin" "$INITRD/dev" "$INITRD/proc" "$INITRD/sys" "$INITRD/newroot" "$INITRD/media" "$INITRD/lib/modules/$KVER"
cp "$BUSYBOX_STATIC" "$INITRD/bin/busybox"
chmod 755 "$INITRD/bin/busybox"
cp "$HERE/initramfs-init" "$INITRD/init"
chmod 755 "$INITRD/init"
python3 - "$ROOTFS" "$KVER" "$INITRD" squashfs overlay loop isofs cdrom sr_mod sd_mod ahci libahci libata ata_piix ata_generic \
  pata_acpi usb-storage uas xhci-pci xhci-hcd ehci-pci ehci-hcd ohci-pci ohci-hcd uhci-hcd virtio_blk virtio_scsi \
  virtio_pci usbcore scsi_mod <<'PY'
import gzip, os, shutil, sys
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
# também procura módulos que não estejam no modules.dep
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
    rel = p[:-3] if p.endswith('.gz') else p
    dst = os.path.join(outdir, rel)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if p.endswith('.gz'):
        with gzip.open(src, 'rb') as fi, open(dst, 'wb') as fo: shutil.copyfileobj(fi, fo)
    elif p.endswith(('.zst', '.xz')):
        missing.append(p + ' (comprimido não suportado)'); continue
    else:
        shutil.copyfile(src, dst)
    # mantém as dependências (libata, scsi_mod...) para o modprobe carregar na ordem certa
    deps = [d[:-3] if d.endswith('.gz') else d for d in dep.get(p, [])]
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
  $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp xz -b 512K -no-progress -quiet 2>/dev/null \
    || $SUDO mksquashfs "$ROOTFS" "$ISO_ROOT/mamute/rootfs.squashfs" -noappend -comp gzip -b 256K -no-progress -quiet
fi
$SUDO chmod 644 "$ISO_ROOT/mamute/rootfs.squashfs"
printf '%s\n' "$VERSION" > "$ISO_ROOT/mamute/VERSION"
printf 'Mamute OS %s — ISO ao vivo para notebooks (x86_64)\n' "$VERSION" > "$ISO_ROOT/.mamute-release"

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
GRUB_MODS="part_gpt part_msdos fat iso9660 normal search search_fs_file search_fs_uuid search_label configfile linux echo test all_video video video_fb efi_gop efi_uga gfxterm gfxmenu png font boot chain halt reboot serial terminal loopback minicmd ext2"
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
SHA="$(cut -d' ' -f1 "$OUT_DIR/$ISO_NAME.sha256")"

say "Pronto!"
echo "  Arquivo : $OUT_DIR/$ISO_NAME"
echo "  Tamanho : $SIZE"
echo "  SHA-256 : $SHA"
echo "  Kernel  : $KVER"
echo
echo "  Gravar num pendrive:  sudo dd if=$OUT_DIR/$ISO_NAME of=/dev/sdX bs=4M status=progress oflag=sync"
echo "  Testar no QEMU:       qemu-system-x86_64 -m 2048 -cdrom $OUT_DIR/$ISO_NAME"
