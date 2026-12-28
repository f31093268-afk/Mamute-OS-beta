# Mamute OS — ao entrar no tty1, abre o desktop Mamute em tela cheia.
# (O bash continua sendo o bash de verdade: em qualquer outro terminal, é um shell normal.)
# mamute-x-failed no /run/user (tmpfs, some a cada boot): o vídeo já falhou
# neste boot e o mamute-start entregou este console — não tenta de novo em
# loop. Em /tmp a marca sobreviveria ao reboot no sistema instalado.
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ] && [ ! -e "/run/user/$(id -u)/mamute-x-failed" ]; then
  exec /usr/local/bin/mamute-start
fi
