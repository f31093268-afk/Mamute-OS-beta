#!/usr/bin/env python3
"""Renders a contact sheet of icons.js (app icons + mammoth logo) to tools/preview/icons-sheet.png."""
import base64
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path('/workspace/abc')
ICONS_JS = (ROOT / 'app/src/main/assets/mac/js/icons.js').read_text(encoding='utf-8')
OUT = ROOT / 'tools/preview/icons-sheet.png'
OUT.parent.mkdir(parents=True, exist_ok=True)

APPS = ['finder', 'launchpad', 'terminal', 'notes', 'calculator', 'calendar', 'music', 'photos',
        'settings', 'trash', 'textedit', 'about', 'update', 'folder', 'doc', 'image', 'disk', 'user']
SYMS = ['search', 'xmark', 'plus', 'check', 'chevronLeft', 'chevronRight', 'refresh', 'download', 'trash',
        'folder', 'gear', 'user', 'lock', 'sun', 'moon', 'wifi', 'bluetooth', 'volume', 'brightness', 'cc',
        'battery', 'terminal', 'pencil', 'infoCircle', 'checkCircle', 'play', 'pause', 'doc', 'display', 'cpu']

fonts_dir = ROOT / 'app/src/main/assets/mac/fonts'
FONTS = ''.join(
    "@font-face { font-family:'Inter'; font-weight:%d; src:url(data:font/woff2;base64,%s) format('woff2'); }\n" % (w, base64.b64encode((fonts_dir / f'inter-{w}.woff2').read_bytes()).decode())
    for w in (400, 600, 700)
)
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
{FONTS}
body {{ margin:0; padding:22px; font-family:Inter,sans-serif; background:#1c1c1e; color:#f2f2f7; }}
h3 {{ margin:18px 0 8px; font-size:13px; font-weight:600; opacity:.7; letter-spacing:.4px; }}
.row {{ display:flex; flex-wrap:wrap; gap:14px; align-items:flex-end; }}
.cell {{ text-align:center; }}
.cell span {{ display:block; font-size:10px; opacity:.6; margin-top:3px; }}
.icon {{ display:block; filter: drop-shadow(0 2px 3px rgba(0,0,0,.45)); }}
.sizes .icon {{ margin: 0 auto 8px; }}
.light {{ background:#f2f2f7; color:#1c1c1e; padding:14px; border-radius:12px; }}
.symrow {{ display:flex; flex-wrap:wrap; gap:16px; align-items:center; }}
.sym {{ width:24px; height:24px; color:#fff; }}
.mamrow {{ display:flex; gap:26px; align-items:flex-end; }}
</style></head><body>
<h3>Ícones de app — 100 px</h3>
<div class="row" id="apps100"></div>
<h3>Ícones de app — 50 px (Dock)</h3>
<div class="row" id="apps50"></div>
<h3>Ícones de app — 38 px</h3>
<div class="row" id="apps38"></div>
<h3>Ícones de app no tema claro — 64 px</h3>
<div class="row light" id="appsLight"></div>
<h3>Logo Mamute (16 / 20 / 24 / 40 / 96 px) em fundo escuro e claro</h3>
<div class="mamrow" id="mamDark"></div>
<div class="mamrow light" id="mamLight"></div>
<h3>Glifos do sistema — 24 px</h3>
<div class="symrow" id="syms"></div>
<script>{ICONS_JS}</script>
<script>
const APPS = {APPS!r};
const SYMS = {SYMS!r};
function el(tag, cls, html) {{ const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; }}
for (const [id, box, sz] of [['apps100','apps100',100],['apps50','apps50',50],['apps38','apps38',38],['appsLight','appsLight',64]]) {{
  const host = document.getElementById(box);
  for (const a of APPS) {{
    const c = el('div','cell');
    const svg = Icons.app(a).replace('class="icon"', `class="icon" style="width:${{sz}}px;height:${{sz}}px"`);
    c.innerHTML = svg + `<span>${{a}}</span>`;
    host.appendChild(c);
  }}
}}
for (const [box, color] of [['mamDark','#fff'],['mamLight','#1c1c1e']]) {{
  const host = document.getElementById(box);
  for (const s of [16,20,24,40,96]) {{
    const c = el('div','cell');
    c.innerHTML = Icons.mammoth('').replace('class=""', `style="width:${{s}}px;height:${{s}}px;color:${{color}}"`) + `<span>${{s}}px</span>`;
    host.appendChild(c);
  }}
}}
const sh = document.getElementById('syms');
for (const s of SYMS) {{
  const c = el('div','cell');
  c.innerHTML = Icons.sym(s, 'sym') + `<span style="color:#fff">${{s}}</span>`;
  sh.appendChild(c);
}}
</script></body></html>"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox', '--disable-dev-shm-usage'])
    pg = b.new_page(viewport={'width': 1120, 'height': 900}, device_scale_factor=2)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.set_content(html, wait_until='load')
    pg.wait_for_timeout(1200)
    pg.screenshot(path=str(OUT), full_page=True)
    b.close()
print('errors:', errs)
print('saved', OUT)
