#!/usr/bin/env python3
"""Generates the ABC macOS launcher icon (adaptive + monochrome + legacy PNGs).

Usage: python3 tools/make_icons.py
Outputs into app/src/main/res/mipmap-*/ and drawable-xxxhdpi/.
"""
import os
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "app", "src", "main", "res")
FONTS = os.path.join(ROOT, "tools", "fonts")
S = 1024  # master size

MONO_FONT = os.path.join(FONTS, "JetBrainsMono-Bold.ttf")


def lerp(a, b, t):
    return a + (b - a) * t


def make_background(size=S):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = xx / (size - 1)
    v = yy / (size - 1)
    t = np.clip(u * 0.52 + v * 0.48, 0, 1)
    stops = [
        (0.00, (56, 152, 255)),
        (0.30, (64, 118, 246)),
        (0.56, (109, 76, 240)),
        (0.80, (167, 72, 232)),
        (1.00, (222, 48, 128)),
    ]
    rgb = np.zeros((size, size, 3), dtype=np.float32)
    for i in range(len(stops) - 1):
        t0, c0 = stops[i]
        t1, c1 = stops[i + 1]
        m = (t >= t0) & (t <= t1)
        f = np.clip((t - t0) / max(1e-6, (t1 - t0)), 0, 1)[..., None]
        for k in range(3):
            seg = c0[k] + (c1[k] - c0[k]) * f[..., 0]
            rgb[..., k] = np.where(m, seg, rgb[..., k])
    rgb[t < 0.0] = stops[0][1]
    # soft white glow, top-left
    d = np.sqrt((xx - 0.18 * size) ** 2 + (yy - 0.06 * size) ** 2) / size
    g = np.exp(-(d / 0.42) ** 2) * 0.38
    rgb = rgb * (1 - g[..., None]) + 255.0 * g[..., None]
    # warm glow, bottom-right
    d2 = np.sqrt((xx - 0.92 * size) ** 2 + (yy - 0.98 * size) ** 2) / size
    g2 = np.exp(-(d2 / 0.5) ** 2) * 0.30
    warm = np.array([255.0, 150.0, 90.0], dtype=np.float32)
    rgb = rgb * (1 - g2[..., None]) + warm * g2[..., None]
    # subtle vignette bottom
    vig = np.clip((v - 0.55) / 0.45, 0, 1) * 0.22
    rgb = rgb * (1 - vig[..., None])
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGB").convert("RGBA")


def squircle_points(cx, cy, rx, ry=None, n=5.0, steps=240):
    if ry is None:
        ry = rx
    pts = []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        ca, sa = math.cos(a), math.sin(a)
        x = cx + rx * (abs(ca) ** (2.0 / n)) * (1 if ca >= 0 else -1)
        y = cy + ry * (abs(sa) ** (2.0 / n)) * (1 if sa >= 0 else -1)
        pts.append((x, y))
    return pts


def squircle_mask(size, inset=0, n=5.0):
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    d.polygon(squircle_points(size / 2, size / 2, size / 2 - inset, n=n), fill=255)
    return m


def draw_window_layer(size=S, mono=False, ss=2):
    """The white macOS-like window with traffic lights and a '>_' prompt."""
    W = size * ss
    layer = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    k = W / 1024.0

    ww, wh = 588 * k, 452 * k
    x0 = (W - ww) / 2
    y0 = (W - wh) / 2 - 6 * k
    rad = 74 * k

    # shadow
    sh = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.rounded_rectangle([x0 + 6 * k, y0 + 26 * k, x0 + ww - 6 * k, y0 + wh + 26 * k], rad, fill=(8, 10, 40, 140))
    sh = sh.filter(ImageFilter.GaussianBlur(34 * k))
    layer = Image.alpha_composite(layer, sh)

    # window body
    body = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    if mono:
        bd.rounded_rectangle([x0, y0, x0 + ww, y0 + wh], rad, fill=(255, 255, 255, 255))
    else:
        bd.rounded_rectangle([x0, y0, x0 + ww, y0 + wh], rad, fill=(250, 251, 255, 255))
    # clip mask for body
    mask = Image.new("L", (W, W), 0)
    ImageDraw.Draw(mask).rounded_rectangle([x0, y0, x0 + ww, y0 + wh], rad, fill=255)
    layer = Image.composite(Image.alpha_composite(layer, body), layer, mask)

    if not mono:
        # soft body gradient (white -> cool light grey at the bottom)
        grad = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        gd = ImageDraw.Draw(grad)
        steps = 64
        for i in range(steps):
            yy = y0 + wh * i / steps
            a = int(38 * (i / steps) ** 1.3)
            gd.rectangle([x0, yy, x0 + ww, yy + wh / steps + 1], fill=(120, 132, 170, a))
        layer = Image.composite(Image.alpha_composite(layer, grad), layer, mask)

    d = ImageDraw.Draw(layer)

    if mono:
        # outline-only window so the monochrome layer stays elegant
        layer2 = Image.new("RGBA", (W, W), (0, 0, 0, 0))
        d2 = ImageDraw.Draw(layer2)
        d2.rounded_rectangle([x0, y0, x0 + ww, y0 + wh], rad, outline=(255, 255, 255, 255), width=int(46 * k))
        # prompt
        font = ImageFont.truetype(MONO_FONT, int(196 * k))
        tw = d2.textbbox((0, 0), ">_", font=font)
        tx = x0 + (ww - (tw[2] - tw[0])) / 2 - tw[0]
        ty = y0 + 150 * k + (wh - 150 * k - (tw[3] - tw[1])) / 2 - tw[1] - 8 * k
        d2.text((tx, ty), ">_", font=font, fill=(255, 255, 255, 255))
        return layer2.resize((size, size), Image.LANCZOS)

    # title bar
    tb_h = 96 * k
    tb = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    tbd = ImageDraw.Draw(tb)
    for i in range(40):
        yy = y0 + tb_h * i / 40
        c = int(lerp(255, 232, i / 39))
        tbd.rectangle([x0, yy, x0 + ww, yy + tb_h / 40 + 1], fill=(c, c + 1, min(255, c + 6), 255))
    layer = Image.composite(Image.alpha_composite(layer, tb), layer, mask)
    d = ImageDraw.Draw(layer)
    d.line([x0, y0 + tb_h, x0 + ww, y0 + tb_h], fill=(20, 24, 48, 34), width=max(2, int(4 * k)))

    # traffic lights
    cols = [(255, 95, 87), (254, 188, 46), (40, 200, 64)]
    cy = y0 + tb_h / 2
    r = 19 * k
    for i, c in enumerate(cols):
        cx = x0 + (72 + i * 54) * k
        # soft shadow
        d.ellipse([cx - r, cy - r + 3 * k, cx + r, cy + r + 3 * k], fill=(0, 0, 0, 28))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c + (255,))
        # gloss
        d.ellipse([cx - r * 0.55, cy - r * 0.72, cx + r * 0.25, cy - r * 0.05], fill=(255, 255, 255, 70))
        # darker rim
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(0, 0, 0, 38), width=max(2, int(3 * k)))

    # faint "code lines" on the right to add depth (drawn on their own layer so alpha blends)
    lines = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ld = ImageDraw.Draw(lines)
    lx = x0 + 384 * k
    area_top = y0 + tb_h
    area_h = wh - tb_h
    for i, (wid, alpha) in enumerate([(118, 30), (86, 24), (102, 18)]):
        ly = area_top + (150 + i * 54) * k
        ld.rounded_rectangle([lx, ly, lx + wid * k, ly + 18 * k], 9 * k, fill=(120, 132, 170, alpha))
    layer = Image.alpha_composite(layer, lines)

    # prompt ">" + solid accent cursor block
    font = ImageFont.truetype(MONO_FONT, int(232 * k))
    tb = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    td = ImageDraw.Draw(tb)
    bbox = td.textbbox((0, 0), ">", font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = x0 + 96 * k - bbox[0]
    ty = area_top + (area_h - th) / 2 - bbox[1] - 2 * k
    td.text((tx, ty), ">", font=font, fill=(15, 23, 42, 255))
    glyph_right = td.textbbox((tx, ty), ">", font=font)[2]
    # cursor block, vertically centered on the prompt glyphs
    cw, ch = 30 * k, 152 * k
    cx0 = glyph_right + 26 * k
    cy0 = area_top + (area_h - ch) / 2 + 4 * k
    glow = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    ImageDraw.Draw(glow).rounded_rectangle([cx0 - 6 * k, cy0 - 6 * k, cx0 + cw + 6 * k, cy0 + ch + 6 * k], 22 * k, fill=(46, 134, 255, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(14 * k))
    layer = Image.alpha_composite(layer, glow)
    td.rounded_rectangle([cx0, cy0, cx0 + cw, cy0 + ch], 11 * k, fill=(46, 134, 255, 255))
    layer = Image.alpha_composite(layer, tb)

    # glass edge highlight
    hl = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.rounded_rectangle([x0 + 2 * k, y0 + 2 * k, x0 + ww - 2 * k, y0 + wh - 2 * k], rad - 2 * k, outline=(255, 255, 255, 150), width=max(2, int(5 * k)))
    layer = Image.alpha_composite(layer, hl)

    return layer.resize((size, size), Image.LANCZOS)


def legacy_icon(size):
    master = 1024
    bg = make_background(master)
    fg = draw_window_layer(master)
    full = Image.alpha_composite(bg, fg)
    inset = 34
    mask = squircle_mask(master, inset=inset)
    out = Image.new("RGBA", (master, master), (0, 0, 0, 0))
    # soft drop shadow under the squircle
    sh = Image.new("RGBA", (master, master), (0, 0, 0, 0))
    sh.paste(Image.new("RGBA", (master, master), (0, 0, 0, 90)), (0, 18), mask)
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    out = Image.alpha_composite(out, sh)
    layer = Image.new("RGBA", (master, master), (0, 0, 0, 0))
    layer.paste(full, (0, 0), mask)
    out = Image.alpha_composite(out, layer)
    return out.resize((size, size), Image.LANCZOS)


def round_icon(size):
    master = 1024
    bg = make_background(master)
    fg = draw_window_layer(master)
    full = Image.alpha_composite(bg, fg)
    mask = Image.new("L", (master, master), 0)
    ImageDraw.Draw(mask).ellipse([24, 24, master - 24, master - 24], fill=255)
    out = Image.new("RGBA", (master, master), (0, 0, 0, 0))
    out.paste(full, (0, 0), mask)
    return out.resize((size, size), Image.LANCZOS)


def save(img, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "PNG", optimize=True)
    print("wrote", os.path.relpath(path, ROOT), img.size)


def main():
    bg = make_background(S)
    fg = draw_window_layer(S)
    mono = draw_window_layer(S, mono=True)

    save(bg.resize((432, 432), Image.LANCZOS), os.path.join(RES, "drawable-xxxhdpi", "ic_launcher_bg.png"))
    save(fg.resize((432, 432), Image.LANCZOS), os.path.join(RES, "drawable-xxxhdpi", "ic_launcher_fg.png"))
    save(mono.resize((432, 432), Image.LANCZOS), os.path.join(RES, "drawable-xxxhdpi", "ic_launcher_mono.png"))

    # preview
    prev = Image.alpha_composite(bg, fg)
    os.makedirs(os.path.join(ROOT, "tools", "preview"), exist_ok=True)
    prev.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, "tools", "preview", "icon-master.png"))
    legacy_icon(512).save(os.path.join(ROOT, "tools", "preview", "icon-legacy-512.png"))

    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    for d, px in densities.items():
        save(legacy_icon(px), os.path.join(RES, f"mipmap-{d}", "ic_launcher.png"))
        save(round_icon(px), os.path.join(RES, f"mipmap-{d}", "ic_launcher_round.png"))

    # adaptive icon xml
    for name in ("ic_launcher", "ic_launcher_round"):
        p = os.path.join(RES, "mipmap-anydpi-v26", name + ".xml")
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write(
                '<?xml version="1.0" encoding="utf-8"?>\n'
                '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                '    <background android:drawable="@drawable/ic_launcher_bg" />\n'
                '    <foreground android:drawable="@drawable/ic_launcher_fg" />\n'
                '    <monochrome android:drawable="@drawable/ic_launcher_mono" />\n'
                '</adaptive-icon>\n'
            )
        print("wrote", os.path.relpath(p, ROOT))


if __name__ == "__main__":
    main()
