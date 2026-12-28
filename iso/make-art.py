#!/usr/bin/env python3
"""Gera as artes de abertura do Mamute OS (ISO): splash do framebuffer,
fundo do menu do GRUB e fundo do menu do ISOLINUX.

Uso: make-art.py <icone.png> <papel-de-parede.jpg> <versao> <pasta-de-saida>
Requer Pillow. As imagens geradas ficam em iso/art/ e são versionadas.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ICON, WALL, VERSION, OUT = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
os.makedirs(OUT, exist_ok=True)

FONT_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
if not os.path.exists(FONT_BOLD):
    FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
if not os.path.exists(FONT_REG):
    FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def cover(img, w, h):
    img = img.convert("RGB")
    s = max(w / img.width, h / img.height)
    nw, nh = int(img.width * s + 0.5), int(img.height * s + 0.5)
    img = img.resize((nw, nh), Image.LANCZOS)
    left, top = (nw - w) // 2, (nh - h) // 2
    return img.crop((left, top, left + w, top + h))


def backdrop(w, h, blur=7, top_alpha=120, bottom_alpha=225):
    """Papel de parede desfocado com véu azul-escuro em degradê."""
    base = cover(Image.open(WALL), w, h).filter(ImageFilter.GaussianBlur(blur))
    veil = Image.new("RGBA", (w, h))
    px = veil.load()
    for y in range(h):
        t = y / max(1, h - 1)
        a = int(top_alpha + (bottom_alpha - top_alpha) * t)
        for x in range(w):
            # leve brilho azulado no centro
            c = 12 + int(10 * (1 - abs(x / w - 0.5) * 2))
            px[x, y] = (c // 2, c, c * 3 + 20, a)
    out = Image.alpha_composite(base.convert("RGBA"), veil)
    return out


def paste_icon(canvas, size, cx, cy):
    ic = Image.open(ICON).convert("RGBA").resize((size, size), Image.LANCZOS)
    # sombra suave
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    r = int(size * 0.22)
    pad = int(size * 0.06)
    d.rounded_rectangle([cx - size // 2 + pad, cy - size // 2 + pad + int(size * 0.05),
                         cx + size // 2 - pad, cy + size // 2 - pad + int(size * 0.05)],
                        radius=r, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(int(size * 0.08)))
    canvas.alpha_composite(sh)
    canvas.alpha_composite(ic, (cx - size // 2, cy - size // 2))


def centered(draw, text, font, y, fill, w, shadow=True):
    box = draw.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    x = (w - tw) // 2 - box[0]
    if shadow:
        draw.text((x + 2, y + 2), text, font=font, fill=(0, 0, 0, 140))
    draw.text((x, y), text, font=font, fill=fill)
    return th


def splash(w, h, path, footer="Iniciando o Mamute OS…"):
    c = backdrop(w, h)
    d = ImageDraw.Draw(c)
    ic = int(h * 0.23)
    cy = int(h * 0.37)
    paste_icon(c, ic, w // 2, cy)
    f_title = ImageFont.truetype(FONT_BOLD, int(h * 0.075))
    f_sub = ImageFont.truetype(FONT_REG, int(h * 0.028))
    f_foot = ImageFont.truetype(FONT_REG, int(h * 0.024))
    ty = cy + ic // 2 + int(h * 0.055)
    centered(d, "Mamute OS", f_title, ty, (255, 255, 255, 255), w)
    sub = f"Versão {VERSION} · ao vivo"
    centered(d, sub, f_sub, ty + int(h * 0.095), (214, 226, 255, 220), w)
    # barra fina de progresso (estática) + rodapé
    bw, bh = int(w * 0.20), max(4, int(h * 0.007))
    bx, by = (w - bw) // 2, int(h * 0.895)
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=bh // 2, fill=(255, 255, 255, 60))
    d.rounded_rectangle([bx, by, bx + int(bw * 0.42), by + bh], radius=bh // 2, fill=(120, 160, 255, 255))
    centered(d, footer, f_foot, by + int(h * 0.03), (230, 236, 250, 200), w, shadow=False)
    c.convert("RGB").save(path, optimize=True)


def grub_bg(w, h, path):
    c = backdrop(w, h, blur=6, top_alpha=110, bottom_alpha=235)
    d = ImageDraw.Draw(c)
    ic = int(h * 0.20)
    cy = int(h * 0.24)
    paste_icon(c, ic, w // 2, cy)
    f_title = ImageFont.truetype(FONT_BOLD, int(h * 0.065))
    f_sub = ImageFont.truetype(FONT_REG, int(h * 0.026))
    ty = cy + ic // 2 + int(h * 0.045)
    centered(d, "Mamute OS", f_title, ty, (255, 255, 255, 255), w)
    centered(d, f"Versão {VERSION} · Iniciar pelo ISO", f_sub, ty + int(h * 0.085), (214, 226, 255, 220), w)
    c.convert("RGB").save(path, optimize=True)


def isolinux_bg(w, h, path):
    c = backdrop(w, h, blur=6, top_alpha=110, bottom_alpha=230)
    d = ImageDraw.Draw(c)
    # o vesamenu desenha a lista no alto; a arte fica no centro/rodapé
    ic = int(h * 0.24)
    cy = int(h * 0.45)
    paste_icon(c, ic, w // 2, cy)
    f_title = ImageFont.truetype(FONT_BOLD, int(h * 0.085))
    f_sub = ImageFont.truetype(FONT_REG, int(h * 0.030))
    f_foot = ImageFont.truetype(FONT_REG, int(h * 0.026))
    ty = cy + ic // 2 + int(h * 0.035)
    centered(d, "Mamute OS", f_title, ty, (255, 255, 255, 255), w)
    centered(d, f"Versão {VERSION} · ISO para notebooks", f_sub, ty + int(h * 0.105), (214, 226, 255, 220), w)
    centered(d, "Use as setas e Enter · inicia sozinho em alguns segundos", f_foot, int(h * 0.93), (200, 214, 245, 190), w, shadow=False)
    c.convert("RGB").save(path, optimize=True)


for (w, h) in [(1024, 768), (1280, 800), (1366, 768), (1920, 1080)]:
    splash(w, h, os.path.join(OUT, f"splash-{w}x{h}.png"))
grub_bg(1024, 768, os.path.join(OUT, "grub-bg.png"))
isolinux_bg(800, 600, os.path.join(OUT, "isolinux-bg.png"))
print("artes geradas em", OUT)
