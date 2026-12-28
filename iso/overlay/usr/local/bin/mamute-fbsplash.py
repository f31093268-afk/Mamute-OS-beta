#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Mamute OS — arte de abertura animada direto no framebuffer (/dev/fb0).

Lê as artes cruas (splash-*.bgra, 32 bits BGRA, geradas no build), desenha a
mais próxima do tamanho da tela e anima só a barrinha de progresso (região
pequena, ~2,4 s no máximo) até o X assumir. Não depende de fbida/fbi.

Segurança/fluidez: qualquer falha é silenciosa (sai com 0 e o boot segue);
a animação para na hora se o X já subiu, se o boot é mamute.lowram=1, se
MAMUTE_SPLASH_ANIM=0 ou se a RAM é menor que 768 MB (PC fraco: só a arte
estática). Quando a arte tem o tamanho exato da tela, os pixels vão direto
para o framebuffer, sem laço por pixel (rápido em CPU fraca).
"""
import os
import sys
import time

DIRS = ['/usr/local/share/mamute/splash', '/usr/local/share/mamute']
FB = os.environ.get('MAMUTE_FB', '/dev/fb0')
ANIM_SECONDS = 2.4
ANIM_FRAME = 0.1


def read(path, default=''):
    try:
        with open(path, 'r') as f:
            return f.read().strip()
    except Exception:
        return default


def read_int(path, default):
    try:
        return int(read(path, '') or default)
    except Exception:
        return default


def write_all(fd, data):
    view = memoryview(data)
    while view:
        n = os.write(fd, view)
        if n <= 0:
            raise OSError('write curto no framebuffer')
        view = view[n:]


def write_at(fd, offset, data):
    os.lseek(fd, offset, os.SEEK_SET)
    write_all(fd, data)


def pick_art(sw, sh):
    best = None
    for d in DIRS:
        try:
            names = os.listdir(d)
        except Exception:
            continue
        for n in names:
            if not (n.startswith('splash-') and n.endswith('.bgra')):
                continue
            try:
                w, h = [int(x) for x in n[7:-5].split('x')]
            except Exception:
                continue
            if w <= 0 or h <= 0:
                continue
            score = abs(w - sw) + abs(h - sh)
            if best is None or score < best[0]:
                best = (score, os.path.join(d, n), w, h)
    return best


def draw_base(fd, data, iw, ih, sw, sh, stride, bpp):
    """Desenha a arte cobrindo a tela (vizinho mais próximo se escalar)."""
    if bpp == 32 and iw == sw and ih == sh:
        # Caminho rápido: arte no tamanho exato, sem laço por pixel.
        if stride == sw * 4:
            write_all(fd, data[:stride * sh])
        else:
            for y in range(sh):
                write_at(fd, y * stride, data[y * iw * 4:(y * iw + sw) * 4])
        return
    cols = [(x * iw // sw) * 4 for x in range(sw)]
    rows = [min(ih - 1, y * ih // sh) * iw * 4 for y in range(sh)]
    if bpp == 32:
        for y in range(sh):
            rb = rows[y]
            line = b''.join(data[rb + c:rb + c + 4] for c in cols)
            write_at(fd, y * stride, line)
    else:  # 16 bits RGB565
        for y in range(sh):
            rb = rows[y]
            parts = []
            for c in cols:
                o = rb + c
                b, g, r = data[o], data[o + 1], data[o + 2]
                v = ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3)
                parts.append(bytes((v & 0xFF, v >> 8)))
            write_at(fd, y * stride, b''.join(parts))


def anim_allowed():
    if os.environ.get('MAMUTE_SPLASH_ANIM', '1') == '0':
        return False
    if any(t in ('mamute.lowram', 'mamute.lowram=1')
           for t in read('/proc/cmdline', '').split()):
        return False
    if os.path.exists('/tmp/.X0-lock'):
        return False
    for line in read('/proc/meminfo', '').splitlines():
        if line.startswith('MemTotal:'):
            try:
                return int(line.split()[1]) >= 768 * 1024
            except Exception:
                return True
    return True


def animate_bar(fd, sw, sh, stride, bpp):
    """Anima só a barrinha (mesma geometria da arte do make-art.py)."""
    bw = max(40, int(sw * 0.20))
    bh = max(4, int(sh * 0.007))
    bx = (sw - bw) // 2
    by = int(sh * 0.895)
    if by + bh > sh or bx + bw > sw:
        return
    px = bpp // 8
    if bpp == 32:
        track_px = bytes((70, 45, 25, 255))    # BGRA azul-escuro
        fill_px = bytes((255, 160, 120, 255))  # BGRA do azul da arte
    else:
        def rgb565(r, g, b):
            v = ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3)
            return bytes((v & 0xFF, v >> 8))
        track_px = rgb565(25, 45, 70)
        fill_px = rgb565(120, 160, 255)
    track = track_px * bw
    start = time.monotonic()
    while True:
        elapsed = time.monotonic() - start
        if elapsed >= ANIM_SECONDS or os.path.exists('/tmp/.X0-lock'):
            return
        # Começa nos 42% da arte estática e cresce até ~95%.
        frac = 0.42 + 0.53 * min(1.0, elapsed / ANIM_SECONDS)
        fill = fill_px * max(1, int(bw * frac))
        for y in range(by, by + bh):
            off = y * stride + bx * px
            write_at(fd, off, track)
            write_at(fd, off, fill)
        time.sleep(ANIM_FRAME)


def main():
    try:
        vs = read('/sys/class/graphics/fb0/virtual_size', '')
        bpp = read_int('/sys/class/graphics/fb0/bits_per_pixel', 32)
        stride = read_int('/sys/class/graphics/fb0/stride', 0)
        if ',' not in vs or bpp not in (16, 32):
            return 0
        sw, sh = [int(x) for x in vs.split(',')[:2]]
        if sw <= 0 or sh <= 0:
            return 0
        if stride < sw * (bpp // 8):
            stride = sw * (bpp // 8)
        best = pick_art(sw, sh)
        if not best:
            return 0
        _, path, iw, ih = best
        with open(path, 'rb') as f:
            data = f.read(iw * ih * 4)
        if len(data) < iw * ih * 4:
            return 0
        fd = os.open(FB, os.O_WRONLY)
        try:
            draw_base(fd, data, iw, ih, sw, sh, stride, bpp)
            if anim_allowed():
                animate_bar(fd, sw, sh, stride, bpp)
        finally:
            os.close(fd)
    except Exception:
        pass  # splash nunca trava o boot
    return 0


if __name__ == '__main__':
    sys.exit(main())
