# Mamute OS — ao entrar no tty1, abre o desktop Mamute em tela cheia.
# (O bash continua sendo o bash de verdade: em qualquer outro terminal, é um shell normal.)
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  exec /usr/local/bin/mamute-start
fi
