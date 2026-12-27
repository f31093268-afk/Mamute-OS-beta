#!/usr/bin/env python3
"""Gera o ícone do Mamute (adaptativo + monocromático + PNGs legados).

A marca (cabeça de mamute) é lida direto de assets/mac/js/icons.js, então o
ícone do app e o símbolo do simulador são sempre o mesmo desenho.

Uso: python3 tools/make_icons.py
Saídas: app/src/main/res/{drawable-xxxhdpi,mipmap-*}/ e tools/preview/icon-*.png
"""
import os
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "app", "src", "main", "res")
PREVIEW = os.path.join(ROOT, "tools", "preview")
ICONS_JS = os.path.join(ROOT, "app", "src", "main", "assets", "mac", "js", "icons.js")
CHROMIUM = "/usr/bin/chromium"

# caixa real do desenho dentro do viewBox 24x24 (para centralizar pela marca, não pela caixa)
BBOX_X0, BBOX_X1 = 0.4, 21.1
BBOX_Y0, BBOX_Y1 = 1.3, 22.0
CX = (BBOX_X0 + BBOX_X1) / 2
CY = (BBOX_Y0 + BBOX_Y1) / 2
BW = BBOX_X1 - BBOX_X0


def mammoth_markup():
    src = open(ICONS_JS, encoding="utf-8").read()
    i = src.index("const MAMMOTH = `") + len("const MAMMOTH = `")
    j = src.index("`;", i)
    return src[i:j]


MARK = mammoth_markup()


def mark(size, cx, cy, fill="#fff", extra=""):
    """Marca do mamute com largura `size` px centrada em (cx, cy)."""
    s = size / BW
    tx = cx - CX * s
    ty = cy - CY * s
    body = MARK.replace("currentColor", fill)
    return f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})" fill="{fill}" {extra}>{body}</g>'


DEFS = """
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6D5BF5"/>
      <stop offset=".42" stop-color="#4F46E5"/>
      <stop offset=".78" stop-color="#6A32DC"/>
      <stop offset="1" stop-color="#9B2FC9"/>
    </linearGradient>
    <radialGradient id="hl" cx=".22" cy=".06" r=".78">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".46"/>
      <stop offset=".55" stop-color="#ffffff" stop-opacity=".08"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="warm" cx=".96" cy="1" r=".85">
      <stop offset="0" stop-color="#ff9ad2" stop-opacity=".5"/>
      <stop offset="1" stop-color="#ff9ad2" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vig" cx=".5" cy=".45" r=".75">
      <stop offset=".62" stop-color="#1b0b4a" stop-opacity="0"/>
      <stop offset="1" stop-color="#1b0b4a" stop-opacity=".42"/>
    </radialGradient>
    <linearGradient id="ivory" x1="0" y1="0" x2=".35" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset=".62" stop-color="#fbf8ff"/>
      <stop offset="1" stop-color="#e4d9ff"/>
    </linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#1b0b4a" flood-opacity=".42"/>
    </filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="7" stdDeviation="8" flood-color="#12062e" flood-opacity=".36"/>
    </filter>
"""


def bg_inner():
    return """
      <rect width="432" height="432" fill="url(#bg)"/>
      <rect width="432" height="432" fill="url(#warm)"/>
      <rect width="432" height="432" fill="url(#hl)"/>
      <circle cx="216" cy="216" r="152" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2.5"/>
      <circle cx="216" cy="216" r="168" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-width="1.5"/>
      <rect width="432" height="432" fill="url(#vig)"/>
    """


def svg(size, inner, vb="0 0 432 432"):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{size}" height="{size}">'
            f'<defs>{DEFS}</defs>{inner}</svg>')


def bg_svg(size=432):
    return svg(size, bg_inner())


def fg_svg(size=432):
    # marca com 47% da largura: sobra bastante dentro da zona segura (66%)
    return svg(size, mark(204, 216, 218, "url(#ivory)", 'filter="url(#soft)"'))


def mono_svg(size=432):
    return svg(size, mark(204, 216, 218, "#ffffff"))


def legacy_svg(shape="squircle", mark_ratio=0.60, size=512):
    clip = '<circle cx="256" cy="256" r="256"/>' if shape == "circle" else '<rect width="512" height="512" rx="116"/>'
    rim = ""
    if shape != "circle":
        rim = ('<rect x="7" y="7" width="498" height="498" rx="110" fill="none" stroke="url(#rim)" stroke-width="4"/>'
               '<rect width="512" height="512" fill="url(#gloss)"/>')
    inner = f"""
      <defs>
        <clipPath id="clip">{clip}</clipPath>
        <linearGradient id="gloss" x1="0" y1="0" x2=".4" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".32"/>
          <stop offset=".42" stop-color="#ffffff" stop-opacity=".05"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".55"/>
          <stop offset=".5" stop-color="#ffffff" stop-opacity=".12"/>
          <stop offset="1" stop-color="#ffffff" stop-opacity=".26"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#clip)">
        <g transform="scale(1.1852)">{bg_inner()}</g>
        {mark(512 * mark_ratio, 256, 254, "url(#ivory)", 'filter="url(#soft2)"')}
        {rim}
      </g>"""
    return svg(size, inner, "0 0 512 512")


def render(page, markup, out, size, transparent=False):
    page.set_viewport_size({"width": size, "height": size})
    page.set_content("<html><body style='margin:0;background:transparent'>" + markup + "</body></html>")
    page.screenshot(path=out, omit_background=transparent, clip={"x": 0, "y": 0, "width": size, "height": size})


def main():
    os.makedirs(PREVIEW, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROMIUM, args=["--no-sandbox"])
        page = browser.new_context(device_scale_factor=1).new_page()

        d = os.path.join(RES, "drawable-xxxhdpi")
        os.makedirs(d, exist_ok=True)
        render(page, bg_svg(432), os.path.join(d, "ic_launcher_bg.png"), 432)
        render(page, fg_svg(432), os.path.join(d, "ic_launcher_fg.png"), 432, transparent=True)
        render(page, mono_svg(432), os.path.join(d, "ic_launcher_mono.png"), 432, transparent=True)

        tmp = os.path.join(PREVIEW, "_tmp512.png")
        render(page, legacy_svg("squircle", size=512), tmp, 512, transparent=True)
        sq = Image.open(tmp).convert("RGBA")
        render(page, legacy_svg("circle", size=512), tmp, 512, transparent=True)
        rd = Image.open(tmp).convert("RGBA")
        for name, px in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
            m = os.path.join(RES, "mipmap-" + name)
            os.makedirs(m, exist_ok=True)
            sq.resize((px, px), Image.LANCZOS).save(os.path.join(m, "ic_launcher.png"), "PNG", optimize=True)
            rd.resize((px, px), Image.LANCZOS).save(os.path.join(m, "ic_launcher_round.png"), "PNG", optimize=True)
        os.remove(tmp)

        render(page, legacy_svg("squircle", size=1024), os.path.join(PREVIEW, "icon-master.png"), 1024, transparent=True)
        sq.save(os.path.join(PREVIEW, "icon-legacy-512.png"))
        rd.save(os.path.join(PREVIEW, "icon-round-512.png"))

        # folha de contato: ícone em tamanhos de launcher + camadas separadas
        sheet = f"""<html><body style="margin:0;background:#101018">
        <div style="display:flex;gap:34px;align-items:flex-end;padding:30px 34px;height:280px;box-sizing:border-box;background:linear-gradient(135deg,#2b2b3d,#15151f)">
          <div>{legacy_svg('squircle', size=240)}</div>
          <div style="display:flex;gap:16px;align-items:flex-end">
            <div>{legacy_svg('circle', size=110)}</div><div>{legacy_svg('squircle', size=68)}</div><div>{legacy_svg('squircle', size=46)}</div>
          </div>
          <div style="display:flex;gap:14px;align-items:center">
            <div style="width:136px;height:136px;background:#3a3a48;display:flex;align-items:center;justify-content:center">{bg_svg(128)}</div>
            <div style="width:136px;height:136px;background:#3a3a48;display:flex;align-items:center;justify-content:center">{fg_svg(128)}</div>
            <div style="width:136px;height:136px;background:#3a3a48;display:flex;align-items:center;justify-content:center">{mono_svg(128)}</div>
          </div>
        </div></body></html>"""
        page.set_viewport_size({"width": 1120, "height": 300})
        page.set_content(sheet)
        page.screenshot(path=os.path.join(PREVIEW, "icon-sheet.png"), clip={"x": 0, "y": 0, "width": 1120, "height": 300})
        browser.close()

    for name in ("ic_launcher", "ic_launcher_round"):
        pth = os.path.join(RES, "mipmap-anydpi-v26", name + ".xml")
        os.makedirs(os.path.dirname(pth), exist_ok=True)
        with open(pth, "w") as f:
            f.write('<?xml version="1.0" encoding="utf-8"?>\n'
                    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                    '    <background android:drawable="@drawable/ic_launcher_bg" />\n'
                    '    <foreground android:drawable="@drawable/ic_launcher_fg" />\n'
                    '    <monochrome android:drawable="@drawable/ic_launcher_mono" />\n'
                    '</adaptive-icon>\n')
    print("ok: drawable-xxxhdpi/ic_launcher_{bg,fg,mono}.png, mipmap-*/ic_launcher{,_round}.png, tools/preview/icon-*.png")


if __name__ == "__main__":
    sys.exit(main())
