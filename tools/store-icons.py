#!/usr/bin/env python3
"""Baixa ícones reais da Loja Mamute a partir do site oficial de cada app.

NÃO foi executado na criação (aviso de segurança do clone). Rode você mesmo:

    python3 tools/store-icons.py --list
    python3 tools/store-icons.py --accept-trademark-notice
    python3 tools/store-icons.py --accept-trademark-notice --only chrome,signal
    python3 tools/store-icons.py --accept-trademark-notice --force

O que faz
---------
1. Lê o catálogo em app/src/main/assets/mac/js/apps/store.js (id + url oficial).
2. Para cada app, busca no site oficial (a `url` do catálogo) o ícone que o
   próprio site declara: <link rel="apple-touch-icon">, <link rel="icon">,
   /apple-touch-icon.png e /favicon.ico, nessa ordem de preferência por tamanho.
3. Valida: só HTTPS, no máximo 2 MiB, assinatura de arquivo PNG/JPEG/ICO/WebP
   (SVG é recusado: pode conter script e não rasterizamos aqui).
4. Normaliza para PNG quadrado de 192x192 (leve p/ celular fraco; a Loja
   mostra no máximo ~96 px CSS), com Pillow se estiver instalado
   (`pip install Pillow`). Sem Pillow, só aceita PNG já quadrado <= 512 px.
5. Grava em app/src/main/assets/mac/img/store/<id>.png, regenera
   js/store-icons-manifest.js (só ids com PNG presente) e escreve
   img/store/CREDITS.md com a fonte de cada ícone.

Licença / marca (leia)
----------------------
Ícone de app é marca do dono. Baixar do site oficial não dá licença de
redistribuição: uso pessoal/local e identificação do app (nominativo) é o
cenário esperado. Antes de commitar/publicar os PNG num repositório público
ou loja, confira as diretrizes de marca de cada empresa — na dúvida, não
publique os PNG; a Loja funciona sem eles (SVG desenhado é o fallback).
Por isso o download exige --accept-trademark-notice.

Sem rede / sem Pillow / ícone ruim: o app é pulado e continua no SVG.
Nada aqui mexe em keystore, build ou git.
"""

import argparse
import io
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAC = ROOT / "app/src/main/assets/mac"
STORE_JS = MAC / "js/apps/store.js"
OUT_DIR = MAC / "img/store"
MANIFEST = MAC / "js/store-icons-manifest.js"
SIZE = 192
MAX_BYTES = 2 * 1024 * 1024
UA = "MamuteOS-store-icons/1.0 (uso pessoal; icone do site oficial)"

MAGIC = [
    (b"\x89PNG\r\n\x1a\n", "png"),
    (b"\xff\xd8\xff", "jpg"),
    (b"\x00\x00\x01\x00", "ico"),
]


def catalog():
    """id -> url oficial, lidos como texto do catálogo (sem executar JS)."""
    text = STORE_JS.read_text(encoding="utf-8")
    out = {}
    for m in re.finditer(r"\{\s*id:\s*'([a-z0-9-]+)'[^}]*?url:\s*'(https://[^']+)'", text):
        out[m.group(1)] = m.group(2)
    return out


def fetch(url):
    if urllib.parse.urlparse(url).scheme != "https":
        raise ValueError(f"recusado (não é HTTPS): {url}")
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        if urllib.parse.urlparse(r.geturl()).scheme != "https":
            raise ValueError(f"redirecionou para não-HTTPS: {r.geturl()}")
        data = r.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError(f"grande demais (>2 MiB): {url}")
    return data


def kind_of(data):
    for magic, kind in MAGIC:
        if data.startswith(magic):
            return kind
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def candidates(site_url):
    """URLs de ícone declaradas pelo site oficial + caminhos padrão."""
    found = []
    try:
        html = fetch(site_url).decode("utf-8", "ignore")
    except Exception as e:  # site fora do ar: tenta só os caminhos padrão
        print(f"  aviso: não li {site_url} ({e})", file=sys.stderr)
        html = ""
    for tag in re.findall(r"<link\b[^>]*>", html, re.I):
        rel = re.search(r'rel=["\']([^"\']+)["\']', tag, re.I)
        href = re.search(r'href=["\']([^"\']+)["\']', tag, re.I)
        if not rel or not href:
            continue
        if "icon" not in rel.group(1).lower():
            continue
        sizes = re.search(r'sizes=["\'](\d+)x\d+["\']', tag, re.I)
        # apple-touch-icon e tamanhos maiores primeiro; SVG por último (recusado)
        score = (2 if "apple" in rel.group(1).lower() else 1) * 10000
        score += int(sizes.group(1)) if sizes else 0
        found.append((score, urllib.parse.urljoin(site_url, href.group(1))))
    base = urllib.parse.urljoin(site_url, "/")
    found += [(500, base + "apple-touch-icon.png"), (100, base + "favicon.ico")]
    seen, ordered = set(), []
    for _, url in sorted(found, reverse=True):
        if url not in seen and not url.lower().split("?")[0].endswith(".svg"):
            seen.add(url)
            ordered.append(url)
    return ordered


def normalize(data, kind):
    """PNG quadrado SIZE x SIZE, otimizado. Retorna bytes ou None."""
    try:
        from PIL import Image
    except ImportError:
        if kind != "png":
            print("  pulado: sem Pillow só aceito PNG (pip install Pillow)", file=sys.stderr)
            return None
        # Sem Pillow: aceita PNG pequeno já quadrado, como veio.
        import struct
        if len(data) < 24:
            print("  pulado: PNG truncado", file=sys.stderr)
            return None
        w, h = struct.unpack(">II", data[16:24])
        if w != h or w > 512:
            print(f"  pulado: PNG {w}x{h} sem Pillow para ajustar", file=sys.stderr)
            return None
        return data
    try:
        img = Image.open(io.BytesIO(data)).convert("RGBA")
    except Exception as e:  # assinatura ok, mas arquivo truncado/corrompido
        print(f"  pulado: imagem ilegível ({e})", file=sys.stderr)
        return None
    if max(img.size) < 48:  # favicon minúsculo fica borrado: melhor o SVG
        print(f"  pulado: ícone pequeno demais {img.size}", file=sys.stderr)
        return None
    canvas = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    img.thumbnail((SIZE, SIZE), Image.LANCZOS)
    canvas.paste(img, ((SIZE - img.width) // 2, (SIZE - img.height) // 2), img)
    buf = io.BytesIO()
    canvas.save(buf, "PNG", optimize=True)
    return buf.getvalue()


def write_manifest_and_credits(credits):
    # Só ids do catálogo: PNG solto/removido (ex.: jogo que saiu da Loja)
    # não pode voltar ao manifesto nem aos créditos.
    cat = catalog()
    ids = sorted(p.stem for p in OUT_DIR.glob("*.png") if p.stem in cat)
    # Preserva a fonte dos ícones de rodadas anteriores (só os novos vêm
    # em `credits`); sem isto, cada rodada apagava os créditos antigos.
    credits_file = OUT_DIR / "CREDITS.md"
    if credits_file.exists():
        for line in credits_file.read_text(encoding="utf-8").splitlines():
            m = re.match(r"- `([a-z0-9-]+)\.png` — (.+)", line)
            if m and m.group(1) not in credits:
                credits[m.group(1)] = m.group(2)
    MANIFEST.write_text(
        "/* Gerado por tools/store-icons.py — não editar à mão.\n"
        "   Lista os ids da Loja que têm ícone real em img/store/<id>.png.\n"
        "   Vazio = Loja usa só os SVG desenhados (Icons.brand), sem custo extra. */\n"
        f"window.STORE_REAL_ICONS = {json.dumps(ids)};\n",
        encoding="utf-8",
    )
    lines = ["# Ícones reais da Loja — fontes", "",
             "Baixados do site oficial de cada app por `tools/store-icons.py`.",
             "Marca dos respectivos donos; ver aviso de licença no script.", ""]
    for app_id in ids:
        src = credits.get(app_id, "(fonte não registrada nesta rodada)")
        lines.append(f"- `{app_id}.png` — {src}")
    (OUT_DIR / "CREDITS.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return ids


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--list", action="store_true", help="lista o catálogo e sai (sem rede)")
    ap.add_argument("--only", help="ids separados por vírgula (ex.: chrome,signal)")
    ap.add_argument("--force", action="store_true", help="rebaixa mesmo se o PNG já existe")
    ap.add_argument("--accept-trademark-notice", action="store_true",
                    help="confirma que leu o aviso de licença/marca no topo do script")
    args = ap.parse_args()

    cat = catalog()
    if args.list:
        for app_id, url in sorted(cat.items()):
            mark = "png" if (OUT_DIR / f"{app_id}.png").exists() else "svg"
            print(f"{app_id:16} [{mark}] {url}")
        return 0
    if not args.accept_trademark_notice:
        print("Leia o aviso de licença/marca no topo deste script e rode de novo\n"
              "com --accept-trademark-notice. Nada foi baixado.", file=sys.stderr)
        return 2

    wanted = [s.strip() for s in args.only.split(",")] if args.only else sorted(cat)
    unknown = [i for i in wanted if i not in cat]
    if unknown:
        print(f"ids fora do catálogo: {', '.join(unknown)}", file=sys.stderr)
        return 2

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    credits, ok, skipped = {}, 0, 0
    for app_id in wanted:
        dest = OUT_DIR / f"{app_id}.png"
        if dest.exists() and not args.force:
            print(f"{app_id}: já existe, pulando (--force rebaixa)")
            continue
        print(f"{app_id}: {cat[app_id]}")
        done = False
        for url in candidates(cat[app_id]):
            try:
                data = fetch(url)
            except Exception as e:
                print(f"  {url} -> {e}", file=sys.stderr)
                continue
            kind = kind_of(data)
            if not kind:
                print(f"  {url} -> formato não aceito", file=sys.stderr)
                continue
            png = normalize(data, kind)
            if png is None:
                continue
            dest.write_bytes(png)
            credits[app_id] = f"{url} (baixado em {date.today().isoformat()})"
            print(f"  ok: {url} -> {dest.name} ({len(png) // 1024} KiB)")
            ok, done = ok + 1, True
            break
        if not done:
            skipped += 1
            print(f"  sem ícone real: continua no SVG desenhado")
    ids = write_manifest_and_credits(credits)
    print(f"\n{ok} baixado(s), {skipped} pulado(s). Manifesto: {len(ids)} ícone(s) real(is).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
