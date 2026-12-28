#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Mamute OS — desenha a arte de abertura direto no framebuffer (/dev/fb0).

Não depende de fbida/fbi: lê as artes cruas (splash-*.bgra, 32 bits BGRA,
geradas no build) e escreve os pixels no framebuffer de 32 ou 16 bits, cobrindo
a tela (a arte é escalada por vizinho mais próximo quando o tamanho é diferente).
Qualquer falha é silenciosa: o sistema continua e o X assume a tela em seguida.
"""
import os
import sys

DIRS = ['/usr/local/share/mamute/splash', '/usr/local/share/mamute']
FB = os.environ.get('MAMUTE_FB', '/dev/fb0')


def read(path, default=''):
    try:
        with open(path, 'r') as f:
            return f.read().strip()
    except Exception:
        return default


def main():
    vs = read('/sys/class/graphics/fb0/virtual_size', '')
    bpp = int(read('/sys/class/graphics/fb0/bits_per_pixel', '32') or 32)
    stride = int(read('/sys/class/graphics/fb0/stride', '0') or 0)
    if ',' not in vs or bpp not in (16, 32):
        return 0
    sw, sh = [int(x) for x in vs.split(',')[:2]]
    if sw <= 0 or sh <= 0:
        return 0
    if stride <= 0:
        stride = sw * (bpp // 8)
    # Escolhe a arte mais próxima do tamanho da tela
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
            score = abs(w - sw) + abs(h - sh)
            if best is None or score < best[0]:
                best = (score, os.path.join(d, n), w, h)
    if not best:
        return 0
    _, path, iw, ih = best
    try:
        data = open(path, 'rb').read()
    except Exception:
        return 0
    if len(data) < iw * ih * 4:
        return 0
    bpp_bytes = bpp // 8
    out = bytearray(stride * sh)
    # colunas de origem para cada coluna da tela (vizinho mais próximo)
    cols = [(x * iw // sw) * 4 for x in range(sw)]
    rows = [min(ih - 1, y * ih // sh) * iw * 4 for y in range(sh)]
    if bpp == 32:
        for y in range(sh):
            rb = rows[y]
            line = bytearray()
            for c in cols:
                o = rb + c
                line += data[o:o + 4]
            out[y * stride:y * stride + sw * 4] = line
    else:  # 16 bits RGB565
        for y in range(sh):
            rb = rows[y]
            line = bytearray()
            for c in cols:
                o = rb + c
                b = data[o]; g = data[o + 1]; r = data[o + 2]
                v = ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3)
                line += bytes((v & 0xFF, v >> 8))
            out[y * stride:y * stride + sw * 2] = line
    try:
        fd = os.open(FB, os.O_WRONLY)
        os.write(fd, bytes(out))
        os.close(fd)
    except Exception as e:
        print('mamute-fbsplash: %s' % e, file=sys.stderr)
    return 0


if __name__ == '__main__':
    sys.exit(main())
