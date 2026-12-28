#!/bin/sh
# Mamute OS — ajustes feitos dentro do rootfs do ISO (roda como root no chroot).
# O build-iso.sh copia este arquivo para /setup-rootfs.sh e executa no chroot.
set -eu
echo "==> Mamute OS: ajustando o sistema do ISO"

# ---------------------------------------------------------------- usuário do quiosque
addgroup -g 1000 mamute 2>/dev/null || true
adduser -D -u 1000 -G mamute -s /bin/sh -g "Mamute OS" mamute 2>/dev/null || true
for g in video input audio tty render; do
  addgroup mamute "$g" 2>/dev/null || true
done

chmod 755 /usr/local/bin/mamute-start /usr/local/bin/mamute-kiosk /usr/local/bin/mamute-splash 2>/dev/null || true

# ---------------------------------------------------------------- tty1 = Mamute OS
sed -i 's|^tty1::.*|tty1::respawn:/usr/local/bin/mamute-start|' /etc/inittab
sed -i 's|^\(tty[2-6]::\)|#\1|' /etc/inittab
# A abertura (logo do mamute) aparece logo depois do boot dos serviços e antes
# do OpenRC terminar a rede, para o usuário ver o Mamute desde os primeiros segundos.
if ! grep -q 'mamute-splash' /etc/inittab; then
  sed -i 's|^::wait:/sbin/openrc default|::sysinit:/usr/local/bin/mamute-splash >/dev/null 2>\&1 \&\n::wait:/sbin/openrc default|' /etc/inittab
fi
# O OpenRC não escreve na tela: assim nada pinta por cima da abertura do Mamute.
sed -i 's|^::wait:/sbin/openrc default$|::wait:/sbin/openrc default >/dev/null 2>\&1|' /etc/inittab
if ! grep -q '^ttyS0::' /etc/inittab; then
  # console serial só para diagnóstico (não aparece na tela)
  echo 'ttyS0::respawn:/sbin/getty -n -l /bin/sh -L 115200 ttyS0 vt100' >> /etc/inittab
fi

# ---------------------------------------------------------------- serviços (OpenRC)
for s in devfs dmesg udev udev-trigger udev-settle; do
  if [ -x "/etc/init.d/$s" ]; then rc-update add "$s" sysinit >/dev/null 2>&1 || true; fi
done
for s in modules hwdrivers sysctl bootmisc hostname seedrng loopback machine-id; do
  if [ -x "/etc/init.d/$s" ]; then rc-update add "$s" boot >/dev/null 2>&1 || true; fi
done
for s in dhcpcd local; do
  if [ -x "/etc/init.d/$s" ]; then rc-update add "$s" default >/dev/null 2>&1 || true; fi
done

# ---------------------------------------------------------------- identidade
printf '%s\n' "mamute-os" > /etc/hostname
# O xauth precisa que o nome da máquina resolva (senão o cookie X não é gravado).
cat > /etc/hosts <<'EOF'
127.0.0.1 localhost mamute-os
::1 localhost ip6-localhost ip6-loopback
EOF

# O Xorg roda como usuário comum e abre /dev/tty1 em leitura+escrita; por padrão o
# udev deixa o console 0620 (só escrita para o grupo tty), o que dá "Permission denied".
# Esta regra libera leitura/escrita para o grupo tty (o usuário mamute pertence a ele).
mkdir -p /etc/udev/rules.d
cat > /etc/udev/rules.d/60-mamute-tty.rules <<'EOF'
SUBSYSTEM=="tty", KERNEL=="tty[0-9]*", GROUP="tty", MODE="0660"
EOF

cat > /etc/os-release <<EOF
NAME="Mamute OS"
PRETTY_NAME="Mamute OS ${MAMUTE_VERSION:-} (ISO ao vivo)"
ID=mamute
ID_LIKE=alpine
VERSION_ID="${MAMUTE_VERSION:-}"
VERSION="Mamute OS ${MAMUTE_VERSION:-} — ISO ao vivo para notebooks"
HOME_URL="https://github.com/${MAMUTE_REPO:-f31093268-afk/Mamute-OS-beta}"
PRIVACY_POLICY_URL="https://github.com/${MAMUTE_REPO:-f31093268-afk/Mamute-OS-beta}"
ANSI_COLOR="1;35"
EOF
cat > /etc/issue <<EOF

   Mamute OS ${MAMUTE_VERSION:-} — ISO ao vivo
   A interface gráfica abre sozinha na tela. Este console é só para diagnóstico.

EOF

# ---------------------------------------------------------------- Chromium (política do quiosque)
mkdir -p /etc/chromium/policies/managed
cat > /etc/chromium/policies/managed/mamute.json <<EOF
{
  "HomepageLocation": "file:///opt/mamute/index.html",
  "ShowHomeButton": false,
  "TranslateEnabled": false,
  "BrowserSignin": 0,
  "MetricsReportingEnabled": false,
  "DefaultBrowserSettingEnabled": false,
  "PromptForDownload": false,
  "DownloadDirectory": "/home/mamute/Downloads",
  "BackgroundModeEnabled": false,
  "ComponentUpdatesEnabled": false
}
EOF

# ---------------------------------------------------------------- abertura (splash)
# A abertura é disparada pelo /etc/inittab (antes do OpenRC terminar a rede).
rm -f /etc/local.d/05-mamute-splash.start 2>/dev/null || true

# ---------------------------------------------------------------- Xorg / teclado pt-BR
mkdir -p /etc/X11/xorg.conf.d
cat > /etc/X11/xorg.conf.d/20-mamute.conf <<'EOF'
# Mamute OS: usa o driver modesetting (DRM) quando existir; o Xorg escolhe sozinho
# vesa/fbdev como reserva. Teclado no padrão brasileiro (ABNT2) com mouse/touchpad via libinput.
Section "InputClass"
    Identifier "Mamute teclado"
    MatchIsKeyboard "on"
    Option "XkbLayout" "br"
    Option "XkbVariant" "nodeadkeys"
EndSection
EOF
mkdir -p /var/lib/xkb /tmp

# ---------------------------------------------------------------- diretório do app
mkdir -p /opt/mamute
chown -R root:root /opt/mamute
chmod -R a+rX /opt/mamute

# ---------------------------------------------------------------- sem ferramentas de host à vista
# (o usuário só vê o Mamute; os apps de texto continuam existindo para diagnóstico via serial)
rm -f /etc/motd 2>/dev/null || true
echo "Mamute OS ${MAMUTE_VERSION:-} — ISO pronto" > /etc/mamute-iso-version
echo "==> Mamute OS: ajustes concluídos"
