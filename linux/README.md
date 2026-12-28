# Mamute OS para Linux — ponte de shell real (`mamute-shd`)

A ISO ao vivo do Mamute OS abre a interface em `file:///opt/mamute/index.html` dentro do
Chromium em quiosque. Nesse modo, o Terminal Mamute pode usar um **bash de verdade** do
Linux em vez do terminal interno.

## Como funciona

- `mamute-shd.py` é um servidor local (só biblioteca padrão do Python 3) que escuta
  **apenas em `127.0.0.1:8770`**.
- A interface (`js/linux.js`) só tenta a ponte quando está em `file://` (ISO) ou quando a
  página é aberta com `?linux=1` (para testes). No Android e no preview `http://` nada muda:
  o terminal interno continua sendo usado.
- Se a ponte responder, o Terminal executa os comandos no `/bin/bash` e mostra o prompt
  `usuario@mamute-linux … $`. `clear`, `exit`, `pkg`, `sysinfo`, `open`, `neofetch`, `about`,
  `help`, `theme`, `install`, `uninstall` e `mamute` continuam sendo comandos do Mamute.
- Se a ponte não existir ou parar, o Terminal volta sozinho ao modo interno (sem erro).
- Em **Sobre** e **Ajustes → Sobre o Mamute** aparece o selo **Mamute OS para Linux** com o
  nome da distribuição (de `/etc/os-release`) e o kernel.

## Endpoints

| Método | Rota    | Pedido                                             | Resposta |
|--------|---------|----------------------------------------------------|----------|
| GET    | `/ping` | —                                                  | `{ok, mamute:"linux", os, kernel, shell, host, user, home}` |
| POST   | `/sh`   | `{"cmd":"uname -s","cwd":"/home/mamute","timeout":20}` | `{ok, out, err, code, cwd}` |

`cwd` volta atualizado (o `cd` do bash é acompanhado). Tempo máximo por comando: 20 s
(ajustável até 60 s). Saída limitada a 400 KB.

## Segurança

- Escuta só em `127.0.0.1` (não fica exposto na rede).
- Só aceita `Origin` `null` (página `file://`), `http://127.0.0.1` ou `http://localhost`;
  qualquer outro site recebe `403`.
- `POST /sh` exige o cabeçalho `X-Mamute-Bridge: 1`.

## Como usar na ISO

Copie o arquivo para a imagem e inicie antes do quiosque, por exemplo em
`iso/overlay/usr/local/bin/mamute-kiosk` (antes do `exec chromium`) ou por uma unidade
systemd:

```sh
install -m 755 linux/mamute-shd.py /usr/local/bin/mamute-shd.py
# no boot (como usuário "mamute", para o shell rodar com as permissões dele):
su mamute -s /bin/sh -c 'nohup python3 /usr/local/bin/mamute-shd.py >/var/log/mamute-shd.log 2>&1 &'
```

Teste rápido: `curl -s http://127.0.0.1:8770/ping`.

Variável opcional: `MAMUTE_SHD_PORT` troca a porta (a interface usa 8770 por padrão).
