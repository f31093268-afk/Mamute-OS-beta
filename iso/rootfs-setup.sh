#!/bin/bash
# Mamute OS — ajustes feitos dentro do rootfs Debian do ISO (roda como root no chroot).
# O build-iso.sh copia este arquivo para /setup-rootfs.sh e executa no chroot.
set -eu
V="${MAMUTE_VERSION:-}"
SUITE="${MAMUTE_SUITE:-trixie}"
echo "==> Mamute OS $V: ajustando o sistema Debian $SUITE do ISO"

# ---------------------------------------------------------------- usuário do quiosque
if ! id mamute >/dev/null 2>&1; then
  useradd -m -u 1000 -s /bin/bash -c "Mamute OS" mamute
fi
for g in video audio input render netdev plugdev sudo tty dialout cdrom; do
  getent group "$g" >/dev/null && usermod -aG "$g" mamute || true
done
# No ISO ao vivo o usuário mamute é o dono da sessão: sudo sem senha (o disco é temporário).
echo 'mamute ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/mamute
chmod 440 /etc/sudoers.d/mamute
mkdir -p /home/mamute/Downloads /home/mamute/Documentos /home/mamute/Imagens /home/mamute/Música /home/mamute/Vídeos "/home/mamute/Área de Trabalho" /home/mamute/.config
cp /usr/local/share/mamute/skel/.bash_profile /home/mamute/.bash_profile
chown -R mamute:mamute /home/mamute

# ---------------------------------------------------------------- identidade
printf '%s\n' "mamute-os" > /etc/hostname
cat > /etc/hosts <<'EOF'
127.0.0.1 localhost mamute-os
::1 localhost ip6-localhost ip6-loopback
EOF
cat > /etc/os-release <<EOF
PRETTY_NAME="Mamute OS ${V} (Debian GNU/Linux ${SUITE} ao vivo)"
NAME="Mamute OS"
VERSION_ID="${V}"
VERSION="Mamute OS ${V} — ISO ao vivo para notebooks"
VERSION_CODENAME=${SUITE}
ID=mamute
ID_LIKE=debian
HOME_URL="https://github.com/${MAMUTE_REPO:-f31093268-afk/Mamute-OS-beta}"
SUPPORT_URL="https://github.com/${MAMUTE_REPO:-f31093268-afk/Mamute-OS-beta}"
BUG_REPORT_URL="https://github.com/${MAMUTE_REPO:-f31093268-afk/Mamute-OS-beta}"
ANSI_COLOR="1;35"
EOF
cat > /etc/issue <<EOF
Mamute OS ${V} — Linux Debian ${SUITE} ao vivo
A interface do Mamute OS abre sozinha na tela (tty1). Este console é o Linux de verdade.
EOF
cat > /etc/motd <<EOF

  Mamute OS ${V} — Debian GNU/Linux ${SUITE} ao vivo
  Linux real: bash, apt, systemd, NetworkManager, som e Wi-Fi de verdade.
  O Terminal Mamute dentro do desktop também roda neste mesmo bash.
  Dica: use "sudo" para tarefas de administrador (sem senha no ISO ao vivo).

EOF

# ---------------------------------------------------------------- idioma e teclado (pt-BR)
touch /etc/locale.gen
sed -i 's/^# *pt_BR.UTF-8 UTF-8/pt_BR.UTF-8 UTF-8/; s/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/' /etc/locale.gen 2>/dev/null || true
grep -q '^pt_BR.UTF-8 UTF-8' /etc/locale.gen || echo 'pt_BR.UTF-8 UTF-8' >> /etc/locale.gen
grep -q '^en_US.UTF-8 UTF-8' /etc/locale.gen || echo 'en_US.UTF-8 UTF-8' >> /etc/locale.gen
locale-gen >/dev/null 2>&1 || true
echo 'LANG=pt_BR.UTF-8' > /etc/default/locale
cat > /etc/default/keyboard <<'EOF'
XKBMODEL="pc105"
XKBLAYOUT="br"
XKBVARIANT="nodeadkeys"
XKBOPTIONS=""
BACKSPACE="guess"
EOF
ln -sf /usr/share/zoneinfo/America/Sao_Paulo /etc/localtime 2>/dev/null || true
echo "America/Sao_Paulo" > /etc/timezone 2>/dev/null || true

# ---------------------------------------------------------------- Xorg / teclado pt-BR
mkdir -p /etc/X11/xorg.conf.d
cat > /etc/X11/xorg.conf.d/20-mamute.conf <<'EOF'
# Mamute OS: driver modesetting (DRM/efifb) para vídeo; teclado ABNT2 (pt-BR) e
# mouse/touchpad via libinput.
Section "InputClass"
    Identifier "Mamute teclado"
    MatchIsKeyboard "on"
    Option "XkbLayout" "br"
    Option "XkbVariant" "nodeadkeys"
EndSection
EOF

# ---------------------------------------------------------------- Chromium
# O /usr/bin/chromium (Debian) lê /etc/chromium.d/*. Em PCs muito fracos e em
# máquinas virtuais o serviço de rede do Chromium pode demorar a subir e a
# primeira página fica em branco: estas opções deixam o navegador mais simples
# (rede no próprio processo, sem isolamento de sites, um renderizador só).
mkdir -p /etc/chromium.d
cat > /etc/chromium.d/99-mamute <<'EOF'
# Mamute OS — opções do navegador do quiosque: um só processo de renderização
# e sem isolamento de sites (menos memória e menos processos em PC fraco).
CHROMIUM_FLAGS="$CHROMIUM_FLAGS --disable-site-isolation-trials --renderer-process-limit=1"
EOF
chmod 644 /etc/chromium.d/99-mamute

# ---------------------------------------------------------------- serviços (systemd)
# tty1: login automático do mamute → abre o Mamute OS em tela cheia (via ~/.bash_profile)
systemctl enable getty@tty1.service >/dev/null 2>&1 || true
# console serial só para diagnóstico (não aparece na tela)
systemctl enable serial-getty@ttyS0.service >/dev/null 2>&1 || true
# rede: NetworkManager (Wi-Fi, cabo, DHCP) — sem travar o boot esperando rede
systemctl enable NetworkManager.service >/dev/null 2>&1 || true
systemctl disable NetworkManager-wait-online.service >/dev/null 2>&1 || true
systemctl enable mamute-shd.service >/dev/null 2>&1 || true
systemctl enable mamute-splash.service >/dev/null 2>&1 || true
systemctl set-default multi-user.target >/dev/null 2>&1 || true
# som: PipeWire (sockets ativados por demanda no login do mamute)
systemctl --global enable pipewire.socket pipewire-pulse.socket wireplumber.service >/dev/null 2>&1 || true
# nada de atualizações automáticas em segundo plano num ISO ao vivo
systemctl mask apt-daily.timer apt-daily-upgrade.timer apt-daily.service apt-daily-upgrade.service >/dev/null 2>&1 || true
systemctl disable e2scrub_all.timer fstrim.timer >/dev/null 2>&1 || true
# Timers "persistent" rodariam logo no boot ao vivo (a data sempre parece
# vencida num ISO) e comem CPU de PC fraco; a documentação já foi removida.
# O mamute-install desmascara estes no sistema instalado.
systemctl mask man-db.timer man-db.service logrotate.timer dpkg-db-backup.timer >/dev/null 2>&1 || true
# Bluetooth e modem 3G/4G: sem autostart no ao vivo (o ModemManager sonda
# portas seriais e atrasa); sobem por D-Bus quando um programa pede.
# O mamute-install reativa os dois no sistema instalado.
systemctl disable bluetooth.service ModemManager.service >/dev/null 2>&1 || true
# Swap comprimida em RAM (se o zram-tools entrou): PC fraco trava menos.
systemctl enable zramswap.service >/dev/null 2>&1 || true
# diário do systemd só na memória (o disco do ISO é temporário)
mkdir -p /etc/systemd/journald.conf.d
cat > /etc/systemd/journald.conf.d/mamute.conf <<'EOF'
[Journal]
Storage=volatile
RuntimeMaxUse=16M
ForwardToConsole=no
EOF

# ---------------------------------------------------------------- diretório do app
mkdir -p /opt/mamute
chown -R root:root /opt/mamute
chmod -R a+rX /opt/mamute

# ---------------------------------------------------------------- NetworkManager
mkdir -p /etc/NetworkManager/conf.d
cat > /etc/NetworkManager/conf.d/mamute.conf <<'EOF'
[main]
dhcp=internal
[device]
wifi.scan-rand-mac-address=no
EOF
rm -f /etc/NetworkManager/conf.d/*wlan* 2>/dev/null || true

echo "Mamute OS ${V} — ISO Linux (Debian ${SUITE}) pronto" > /etc/mamute-iso-version
echo "==> Mamute OS: ajustes concluídos"
