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
# .bashrc do Mamute (aliases seguros + comando mamute-ajuda) e a folha de
# atalhos em Documentos — mesmos atalhos do assistente de boas-vindas.
[ -f /usr/local/share/mamute/skel/.bashrc ] && cp /usr/local/share/mamute/skel/.bashrc /home/mamute/.bashrc
[ -f /usr/local/share/mamute/atalhos.txt ] && cp /usr/local/share/mamute/atalhos.txt "/home/mamute/Documentos/Atalhos do Mamute OS.txt" 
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
# pt-BR (padrão), en-US e es-ES: são os três idiomas que o assistente de
# boas-vindas oferece — sem gerar o es-ES, escolhê-lo não mudava nada.
sed -i 's/^# *pt_BR.UTF-8 UTF-8/pt_BR.UTF-8 UTF-8/; s/^# *en_US.UTF-8 UTF-8/en_US.UTF-8 UTF-8/; s/^# *es_ES.UTF-8 UTF-8/es_ES.UTF-8 UTF-8/' /etc/locale.gen 2>/dev/null || true
for loc in pt_BR.UTF-8 en_US.UTF-8 es_ES.UTF-8; do
  grep -q "^$loc UTF-8" /etc/locale.gen || echo "$loc UTF-8" >> /etc/locale.gen
done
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
# Mamute OS: vídeo por detecção do Xorg (modesetting com KMS; fbdev/vesa no
# modo compatibilidade/nomodeset — forçar um driver aqui quebraria o outro
# caminho); teclado ABNT2 (pt-BR) e mouse/touchpad via libinput.
Section "InputClass"
    Identifier "Mamute teclado"
    MatchIsKeyboard "on"
    Option "XkbLayout" "br"
    Option "XkbVariant" "nodeadkeys"
EndSection
Section "InputClass"
    Identifier "Mamute touchpad"
    MatchIsTouchpad "on"
    Driver "libinput"
    Option "Tapping" "on"
    Option "DisableWhileTyping" "on"
    Option "AccelProfile" "adaptive"
EndSection
EOF
# Configs de reserva do mamute-start: só entram se o X cair rápido com a
# detecção normal (driver de vídeo ruim). Ficam fora do xorg.conf.d de
# propósito, para não afetar o caminho normal.
cat > /etc/X11/mamute-fallback-fbdev.conf <<'EOF'
Section "Device"
    Identifier "Mamute fbdev"
    Driver "fbdev"
EndSection
Section "Screen"
    Identifier "Mamute tela"
    Device "Mamute fbdev"
EndSection
EOF
cat > /etc/X11/mamute-fallback-vesa.conf <<'EOF'
Section "Device"
    Identifier "Mamute vesa"
    Driver "vesa"
EndSection
Section "Screen"
    Identifier "Mamute tela"
    Device "Mamute vesa"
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
# Ajustes leves de hardware (CPU/disco/Wi-Fi) e, se entraram no build,
# earlyoom (evita travar tudo sem memória), irqbalance e thermald (Intel).
# Um systemctl por serviço: com vários nomes, um ausente faz o systemctl
# desistir de todos (nenhum é ativado), e estes são opcionais no build.
systemctl enable mamute-tune.service >/dev/null 2>&1 || true
for svc in earlyoom.service irqbalance.service thermald.service; do
  systemctl enable "$svc" >/dev/null 2>&1 || true
done
# Fechar a tampa no ao vivo não suspende (acordar falha em muito notebook
# velho e derruba o instalador); o mamute-install tira isto do instalado.
mkdir -p /etc/systemd/logind.conf.d
cat > /etc/systemd/logind.conf.d/mamute.conf <<'EOF'
[Login]
HandleLidSwitch=ignore
HandleLidSwitchExternalPower=ignore
IdleAction=ignore
EOF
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
for svc in bluetooth.service ModemManager.service; do
  systemctl disable "$svc" >/dev/null 2>&1 || true
done
# Descoberta na rede (avahi/mDNS) e impressão (CUPS, se WITH_PRINTING):
# sob demanda por socket/D-Bus, sem daemon residente comendo RAM no ao vivo.
# Desativar o serviço não tira o socket: quem pede, acorda. O instalado
# mantém assim (é o comportamento normal do Debian p/ o CUPS).
for svc in avahi-daemon.service cups.service; do
  systemctl disable "$svc" >/dev/null 2>&1 || true
done
systemctl enable avahi-daemon.socket cups.socket >/dev/null 2>&1 || true
# Ajustes de memória/disco que valem sempre (o mamute-tune repete em tempo
# de execução e cuida do zram de reserva): lotes de escrita menores p/ HD
# lento não congelar a interface. Swappiness fica no bloco do zram abaixo.
mkdir -p /etc/sysctl.d
cat > /etc/sysctl.d/60-mamute-memoria.conf <<'EOF'
vm.dirty_background_ratio=5
vm.dirty_ratio=10
vm.vfs_cache_pressure=50
EOF
# Swap comprimida em RAM (se o zram-tools entrou): PC fraco trava menos.
# zstd comprime bem e rápido; metade da RAM de swap comprimida e prioridade
# alta (usa zram antes de qualquer swap em disco). Com zram, swappiness
# alto é o certo (swap é RAM, não disco) e page-cluster=0 evita ler páginas
# vizinhas à toa. Sem zram-tools, nada disto é escrito.
systemctl enable zramswap.service >/dev/null 2>&1 || true
if [ -e /etc/default/zramswap ] || [ -e /lib/systemd/system/zramswap.service ] || [ -e /usr/lib/systemd/system/zramswap.service ]; then
  cat > /etc/default/zramswap <<'EOF'
ALGO=zstd
PERCENT=50
PRIORITY=100
EOF
  mkdir -p /etc/sysctl.d
  cat > /etc/sysctl.d/60-mamute-zram.conf <<'EOF'
vm.swappiness=100
vm.page-cluster=0
vm.vfs_cache_pressure=50
EOF
fi
# earlyoom: só age com memória E swap quase zerados; nunca mata a sessão.
if [ -e /etc/default/earlyoom ]; then
  cat > /etc/default/earlyoom <<'EOF'
# chromium é a própria interface (quiosque): matá-lo derruba a sessão, então
# ele entra no --avoid e o earlyoom fecha antes os programas pesados abertos.
EARLYOOM_ARGS="-m 4 -s 4 -r 0 --avoid '(^|/)(systemd|Xorg|openbox|dbus-daemon|NetworkManager|mamute-shd|chromium|chrome)$'"
EOF
fi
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
[connection]
# Economia de energia do Wi-Fi desligada: em placa velha ela causa queda e
# lentidão (2 = desligar). Gasta um pouco mais de bateria, conecta melhor.
wifi.powersave=2
EOF
rm -f /etc/NetworkManager/conf.d/*wlan* 2>/dev/null || true

echo "Mamute OS ${V} — ISO Linux (Debian ${SUITE}) pronto" > /etc/mamute-iso-version
echo "==> Mamute OS: ajustes concluídos"
