# Mamute OS — ao entrar no tty1, abre o desktop Mamute em tela cheia.
# (O bash continua sendo o bash de verdade: em qualquer outro terminal, é um shell normal.)
# /tmp/mamute-x-failed: o vídeo já falhou neste boot (mamute-start entregou
# este console) — não tenta abrir a interface de novo em loop.
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ] && [ ! -e /tmp/mamute-x-failed ]; then
  exec /usr/local/bin/mamute-start
fi
