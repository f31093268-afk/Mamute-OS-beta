#!/usr/bin/env python3
"""mamute-shd — ponte local de shell do Mamute OS para Linux (ISO ao vivo).

Escuta só em 127.0.0.1:8770 e oferece dois endpoints JSON:
  GET  /ping  -> {ok, mamute:"linux", os, kernel, shell, host, user}
  POST /sh    -> {"cmd": "...", "cwd": "...", "timeout": 20}
                 -> {ok, out, err, code, cwd}

O Mamute OS (index.html aberto em file:///opt/mamute/index.html ou com ?linux=1)
detecta a ponte sozinho e passa a usar o bash de verdade no Terminal Mamute;
sem a ponte, o Terminal interno continua funcionando.

Segurança: só aceita pedidos com Origin "null" (file://) ou localhost/127.0.0.1,
e exige o cabeçalho X-Mamute-Bridge: 1 (um site qualquer não consegue usar).
Sem dependências: só a biblioteca padrão do Python 3.
"""
import json
import os
import platform
import pwd
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST, PORT = "127.0.0.1", int(os.environ.get("MAMUTE_SHD_PORT", "8770"))
MAX_OUT = 400_000  # bytes por resposta
MARK = "__MAMUTE_PWD__"


def os_name():
    try:
        with open("/etc/os-release", encoding="utf-8") as fh:
            for line in fh:
                if line.startswith("PRETTY_NAME="):
                    return line.split("=", 1)[1].strip().strip('"')
    except OSError:
        pass
    return platform.system() or "Linux"


def origin_ok(origin):
    if origin in (None, "", "null"):
        return True
    return origin.startswith("http://127.0.0.1") or origin.startswith("http://localhost")


class Handler(BaseHTTPRequestHandler):
    server_version = "mamute-shd/2.2"

    def log_message(self, fmt, *args):  # silencioso
        pass

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Mamute-Bridge")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")

    def reply(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.cors()
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if not origin_ok(self.headers.get("Origin")):
            return self.reply({"ok": False, "error": "origem não permitida"}, 403)
        self.send_response(204)
        self.cors()
        self.end_headers()

    def do_GET(self):
        if not origin_ok(self.headers.get("Origin")):
            return self.reply({"ok": False, "error": "origem não permitida"}, 403)
        if self.path.split("?")[0] != "/ping":
            return self.reply({"ok": False, "error": "rota desconhecida"}, 404)
        try:
            user = pwd.getpwuid(os.getuid()).pw_name
        except Exception:
            user = os.environ.get("USER", "mamute")
        self.reply({
            "ok": True, "mamute": "linux", "os": os_name(),
            "kernel": platform.release(), "shell": "/bin/bash",
            "host": platform.node() or "mamute-linux", "user": user,
            "home": os.path.expanduser("~"), "pid": os.getpid(),
        })

    def do_POST(self):
        if not origin_ok(self.headers.get("Origin")):
            return self.reply({"ok": False, "error": "origem não permitida"}, 403)
        if self.headers.get("X-Mamute-Bridge") != "1":
            return self.reply({"ok": False, "error": "cabeçalho da ponte ausente"}, 403)
        if self.path.split("?")[0] != "/sh":
            return self.reply({"ok": False, "error": "rota desconhecida"}, 404)
        try:
            n = int(self.headers.get("Content-Length") or 0)
            data = json.loads(self.rfile.read(min(n, 200_000)) or b"{}")
        except Exception:
            return self.reply({"ok": False, "error": "JSON inválido"}, 400)
        cmd = str(data.get("cmd") or "")
        if not cmd.strip():
            return self.reply({"ok": True, "out": "", "err": "", "code": 0, "cwd": data.get("cwd") or os.getcwd()})
        cwd = str(data.get("cwd") or "")
        if not os.path.isdir(cwd):
            cwd = os.path.expanduser("~")
        try:
            timeout = max(1, min(60, int(data.get("timeout") or 20)))
        except Exception:
            timeout = 20
        # Roda em bash de login, com o PWD marcado no fim para o terminal acompanhar o "cd".
        script = cmd + "\n__rc=$?\nprintf '\\n" + MARK + "%s' \"$PWD\"\nexit $__rc\n"
        env = dict(os.environ)
        env.update({"TERM": "dumb", "LANG": env.get("LANG", "pt_BR.UTF-8"), "LC_ALL": "C.UTF-8"})
        try:
            p = subprocess.run(["/bin/bash", "--noprofile", "--norc", "-c", script], cwd=cwd, env=env,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
            out = p.stdout.decode("utf-8", "replace")
            err = p.stderr.decode("utf-8", "replace")
            code = p.returncode
        except subprocess.TimeoutExpired:
            out, err, code = "", "tempo esgotado (%ds)\n" % timeout, 124
        except Exception as exc:  # pragma: no cover
            out, err, code = "", "mamute-shd: %s\n" % exc, 1
        new_cwd = cwd
        idx = out.rfind("\n" + MARK)
        if idx >= 0:
            tail = out[idx + 1 + len(MARK):]
            new_cwd = tail.strip() or cwd
            out = out[:idx]
            if not out.endswith("\n") and out:
                out += "\n"
        self.reply({"ok": True, "out": out[:MAX_OUT], "err": err[:MAX_OUT], "code": code, "cwd": new_cwd})


def main():
    try:
        srv = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError as exc:
        print("mamute-shd: não foi possível abrir %s:%d (%s)" % (HOST, PORT, exc), file=sys.stderr)
        return 1
    print("mamute-shd: bash real do Mamute OS em http://%s:%d (%s)" % (HOST, PORT, os_name()), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        srv.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
