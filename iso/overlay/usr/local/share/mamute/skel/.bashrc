# Mamute OS — bash do usuário (Linux de verdade, ISO e instalado).
# Só aliases seguros e a ajuda; nada aqui muda o comportamento do sistema.
case $- in *i*) ;; *) return ;; esac
alias ll='ls -lah --color=auto'
alias ls='ls --color=auto'
alias grep='grep --color=auto'
alias ..='cd ..'
alias ...='cd ../..'
# Folha de atalhos (a mesma do assistente de boas-vindas).
mamute-ajuda() {
  if [ -f /usr/local/share/mamute/atalhos.txt ]; then
    ${PAGER:-less} /usr/local/share/mamute/atalhos.txt 2>/dev/null || cat /usr/local/share/mamute/atalhos.txt
  else
    echo "Mamute OS: folha de atalhos não encontrada."
  fi
}
