#!/usr/bin/env python3
"""Screenshot harness for the Mamute web UI (headless Chromium via Playwright).

Usage: shoot.py [name ...]
Each scenario: (name, query, wait_ms, js, width, height, dsf)
"""
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "/workspace/abc/tools/shots"
VIDEO = "/workspace/abc/tools/fixtures/teste-cinema.webm"
os.makedirs(OUT, exist_ok=True)

# js runs after the page has loaded and the query-driven preview hooks fired.
SCENARIOS = [
    # (name, query, wait_ms, js, w, h, dsf)
    ("01-boot", "", 900, "", 844, 390, 2),
    ("02-lock", "?skipboot=1&nofirst=1&lock=1", 1200, "", 844, 390, 2),
    ("03-desktop", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 844, 390, 2),
    ("04-desktop-light", "?skipboot=1&unlock=1&nofirst=1&theme=light&wall=sonoma", 1400, "", 844, 390, 2),
    ("05-terminal", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=neofetch;ls -la", 1600, "", 844, 390, 2),
    ("06-finder", "?skipboot=1&unlock=1&nofirst=1&open=finder", 1400, "", 844, 390, 2),
    ("07-notes", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "", 844, 390, 2),
    ("07b-notes-edit", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "document.querySelector('.nt-item').click();", 844, 390, 2),
    ("08-calculator", "?skipboot=1&unlock=1&nofirst=1&open=calculator", 1400, "", 844, 390, 2),
    ("09-calendar", "?skipboot=1&unlock=1&nofirst=1&open=calendar", 1400, "", 844, 390, 2),
    ("10-music", "?skipboot=1&unlock=1&nofirst=1&open=music", 1400, "", 844, 390, 2),
    ("11-photos", "?skipboot=1&unlock=1&nofirst=1&open=photos", 1400, "", 844, 390, 2),
    ("12-about", "?skipboot=1&unlock=1&nofirst=1&open=about", 1500, "", 844, 390, 2),
    ("13-settings-appearance", "?skipboot=1&unlock=1&nofirst=1&open=settings", 1400, "", 844, 390, 2),
    ("14-settings-wallpaper", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=wallpaper", 1500, "", 844, 390, 2),
    ("15-settings-user", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=user", 1400, "", 844, 390, 2),
    ("16-settings-about", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=about", 1600, "", 844, 390, 2),
    ("17-settings-storage", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=storage", 1500, "", 844, 390, 2),
    ("18-settings-privacy", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=privacy", 1400, "", 844, 390, 2),
    ("18b-settings-privacy-voice", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=privacy", 1400, "document.querySelector('.st-panes').scrollTop = 9999;", 844, 390, 2),
    ("19-update-idle", "?skipboot=1&unlock=1&nofirst=1&open=update", 1400, "", 844, 390, 2),
    ("20-update-available", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1&update=1", 2600, "", 844, 390, 2),
    ("21-launchpad", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1300, "", 844, 390, 2),
    ("22-spotlight", "?skipboot=1&unlock=1&nofirst=1&spotlight=1", 1300, "const i=document.getElementById('sp-input'); i.value='term'; i.dispatchEvent(new Event('input'));", 844, 390, 2),
    ("23-control-center", "?skipboot=1&unlock=1&nofirst=1&cc=1", 1300, "", 844, 390, 2),
    ("24-textedit", "?skipboot=1&unlock=1&nofirst=1&open=textedit", 1400, "", 844, 390, 2),
    ("25-desktop-640", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 640, 360, 2),
    ("26-about-640", "?skipboot=1&unlock=1&nofirst=1&open=about", 1500, "", 640, 360, 2),
    ("27-update-640", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1&update=1", 2600, "", 640, 360, 2),
    ("28-sheet-rename", "?skipboot=1&unlock=1&nofirst=1&open=notes&sheet=rename", 1500, "", 844, 390, 2),
    ("29-notes-edit", "?skipboot=1&unlock=1&nofirst=1&open=notes", 1400, "document.querySelector('.nt-item').click();", 844, 390, 2),
    ("30-update-checking", "?skipboot=1&unlock=1&nofirst=1&open=update&hasupdate=1", 900, "document.querySelector('.up-actions .btn.primary').click();", 844, 390, 2),
    ("31-clock", "?skipboot=1&unlock=1&nofirst=1&open=clock", 1500, "", 844, 390, 2),
    ("32-monitor", "?skipboot=1&unlock=1&nofirst=1&open=system-monitor", 1500, "", 844, 390, 2),
    ("33-disk", "?skipboot=1&unlock=1&nofirst=1&open=disk-utility", 1500, "", 844, 390, 2),
    ("34-cinema-poster", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1500, "", 844, 390, 2),
    ("35-cinema-playing", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 844, 390, 2),
    ("36-cinema-idle", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 844, 390, 2),
    ("37-launchpad-640", "?skipboot=1&unlock=1&nofirst=1&launchpad=1", 1300, "", 640, 360, 2),
    ("38-cinema-640", "?skipboot=1&unlock=1&nofirst=1&open=video-player", 1300, "", 640, 360, 2),
    ("39-calculator-light", "?skipboot=1&unlock=1&nofirst=1&open=calculator&theme=light&wall=mar", 1400, "", 844, 390, 2),
    ("40-settings-password", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=user", 1400, "Store.setMany({password:'2468', passwordEnabled:true}); WM.close(WM.focused()); WM.open('settings',{pane:'user'});", 844, 390, 2),
    ("41-lock-password", "?skipboot=1&nofirst=1&lock=1", 1200, "Store.setMany({password:'2468', passwordEnabled:true}); Desktop.lock();", 844, 390, 2),
    # ---- 1.3.0 ----
    ("42-setup-1-boas-vindas", "?skipboot=1&unlock=1&setup=1&step=0", 900, "", 844, 390, 2),
    ("43-setup-2-perfil", "?skipboot=1&unlock=1&setup=1&step=1", 900, "const n=document.getElementById('su-name'); n.value='Ana'; n.dispatchEvent(new Event('input',{bubbles:true}));", 844, 390, 2),
    ("44-setup-3-visual", "?skipboot=1&unlock=1&setup=1&step=2", 900, "", 844, 390, 2),
    ("45-setup-4-senha", "?skipboot=1&unlock=1&setup=1&step=3", 900, "", 844, 390, 2),
    ("46-setup-5-privacidade", "?skipboot=1&unlock=1&setup=1&step=4", 900, "", 844, 390, 2),
    ("47-loja-explorar", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "", 844, 390, 2),
    ("48-loja-instalados", "?skipboot=1&unlock=1&nofirst=1&open=store", 1300, "StoreApps.install('discord'); StoreApps.install('spotify'); WM.close(WM.focused()); WM.open('store'); setTimeout(() => document.querySelector('.st-tabs [data-tab=\"installed\"]').click(), 250);", 844, 390, 2),
    ("49-loja-app-instalado", "?skipboot=1&unlock=1&nofirst=1&open=store", 1300, "StoreApps.install('discord'); WM.close(WM.focused()); WM.open('storeapp:discord');", 844, 390, 2),
    ("50-freefall", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1600, "", 844, 390, 2),
    ("51-freefall-dry-run", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1300, "const t=document.getElementById('ff-text'); t.value='abra o terminal'; document.querySelector('.ff-run').click();", 844, 390, 2),
    ("52-freefall-guide", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1300, "document.querySelector('.ff-mode[data-mode=\"guide\"]').click(); const t=document.getElementById('ff-text'); t.value='abra o terminal'; document.querySelector('.ff-run').click();", 844, 390, 2),
    ("53-ajustes-aparelho", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=device", 1500, "", 844, 390, 2),
    ("54-ajustes-ia-freefall", "?skipboot=1&unlock=1&nofirst=1&open=settings&pane=ai", 1500, "", 844, 390, 2),
    ("55-terminal-sysinfo", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=sysinfo;free -h;df -h", 1800, "", 844, 390, 2),
    ("56-terminal-pkg", "?skipboot=1&unlock=1&nofirst=1&open=terminal&run=pkg list;pkg search disc", 1700, "", 844, 390, 2),
    ("57-monitor-130", "?skipboot=1&unlock=1&nofirst=1&open=system-monitor", 1500, "", 844, 390, 2),
    ("58-disco-130", "?skipboot=1&unlock=1&nofirst=1&open=disk-utility", 1500, "", 844, 390, 2),
    ("59-fotos-130", "?skipboot=1&unlock=1&nofirst=1&open=photos", 1500, "", 844, 390, 2),
    ("60-desktop-740", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 740, 360, 2),
    ("61-desktop-915", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 915, 412, 2),
    ("62-desktop-tablet", "?skipboot=1&unlock=1&nofirst=1", 1400, "", 1024, 640, 2),
    ("63-loja-640", "?skipboot=1&unlock=1&nofirst=1&open=store", 1500, "", 640, 360, 2),
    ("64-freefall-640", "?skipboot=1&unlock=1&nofirst=1&open=freefall", 1500, "", 640, 360, 2),
    ("65-genie-minimizando", "?skipboot=1&unlock=1&nofirst=1&open=finder&slowgenie=1", 1300, "document.querySelector('.win .tl.min').click();", 844, 390, 2),
]

# name -> extra wait after feeding the sample WebM to the Cinema app
CINEMA_FILES = {
    "35-cinema-playing": 1400,
    "36-cinema-idle": 4600,
    "38-cinema-640": 1400,
}

# name -> short wait after js so the genie animation is captured mid-flight
POST_JS_WAIT = {
    "65-genie-minimizando": 780,
    "51-freefall-dry-run": 1500,
    "52-freefall-guide": 1500,
}


def run(selected=None, width=None, height=None, dsf=None):
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])
        for (name, query, wait_ms, js, w, h, d) in SCENARIOS:
            if selected and name not in selected and not any(name.startswith(s) for s in selected):
                continue
            ctx = browser.new_context(viewport={"width": width or w, "height": height or h}, device_scale_factor=dsf or d, is_mobile=True, has_touch=True, locale="pt-BR")
            page = ctx.new_page()
            logs = []
            page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
            page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
            page.goto(BASE + query, wait_until="load")
            page.wait_for_timeout(wait_ms)
            if name in CINEMA_FILES:
                try:
                    page.set_input_files(".xcine-file", VIDEO)
                    page.wait_for_timeout(CINEMA_FILES[name])
                except Exception as e:
                    logs.append(f"[harness-js] {e}")
            if js:
                try:
                    page.evaluate(js)
                    page.wait_for_timeout(POST_JS_WAIT.get(name, 500))
                except Exception as e:
                    logs.append(f"[harness-js] {e}")
            path = os.path.join(OUT, name + ".png")
            page.screenshot(path=path)
            errs = [l for l in logs if l.startswith("[pageerror]") or l.startswith("[error]") or l.startswith("[harness-js]")]
            results.append({"name": name, "path": path, "errors": errs, "logs": logs[:30]})
            ctx.close()
        browser.close()
    for r in results:
        print(f"== {r['name']}: {r['path']}")
        for l in r["logs"]:
            print("   ", l)
    return results


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    w = h = d = None
    for a in sys.argv[1:]:
        if a.startswith("--w="): w = int(a[4:])
        if a.startswith("--h="): h = int(a[4:])
        if a.startswith("--d="): d = float(a[4:])
    run(args or None, w, h, d)
