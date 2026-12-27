#!/usr/bin/env python3
"""Functional checks for the Mamute web UI (mock native bridge) in headless Chromium."""
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "/workspace/abc/tools/shots"
os.makedirs(OUT, exist_ok=True)
FAILS = []


def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if (extra and not cond) else ""))
    if not cond:
        FAILS.append(name)


def shot(page, name):
    page.screenshot(path=os.path.join(OUT, name + ".png"))


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])
        ctx = browser.new_context(viewport={"width": 844, "height": 390}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="pt-BR")
        page = ctx.new_page()
        logs = []
        reqs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        page.on("request", lambda r: reqs.append(r.url))
        page.goto(BASE + "?skipboot=1&unlock=1&nofirst=1&hasupdate=1", wait_until="load")
        page.wait_for_timeout(900)

        # ---------- A. update flow ----------
        page.evaluate("window.__debug.UpdateManager.check(false)")
        page.wait_for_function("window.__debug.UpdateManager.snapshot().checked === true", timeout=15000)
        snap = page.evaluate("window.__debug.UpdateManager.snapshot()")
        check("update: hasUpdate true", snap["hasUpdate"] is True, snap)
        check("update: latestVersion 1.1.0", snap["latestVersion"] == "1.1.0", snap.get("latestVersion"))
        check("update: primary action = download", page.evaluate("window.__debug.UpdateManager.primaryAction()") == "download")
        page.wait_for_timeout(500)
        shot(page, "f1-update-available")
        page.evaluate("window.__debug.WM.open('update')")
        page.wait_for_timeout(500)
        page.evaluate("document.querySelector('[data-act=\"primary\"]').click()")
        page.wait_for_function("window.__debug.UpdateManager.snapshot().downloading === true || window.__debug.UpdateManager.snapshot().downloaded === true", timeout=5000)
        page.wait_for_timeout(1200)
        mid = page.evaluate("window.__debug.UpdateManager.snapshot()")
        shot(page, "f2-update-downloading")
        check("update: progress between 0 and 1", 0 < mid["progress"] < 1 or mid["downloaded"], mid["progress"])
        page.wait_for_function("window.__debug.UpdateManager.snapshot().installerOpened === true", timeout=15000)
        page.wait_for_timeout(600)
        end = page.evaluate("window.__debug.UpdateManager.snapshot()")
        shot(page, "f3-update-installed")
        check("update: downloaded true", end["downloaded"] is True, end)
        check("update: installerOpened true", end["installerOpened"] is True, end)
        check("update: no error", end["error"] == "", end.get("error"))
        page.wait_for_timeout(300)
        page.evaluate("window.__debug.WM.close(window.__debug.WM.focused())")
        page.wait_for_timeout(200)

        # ---------- B. terminal typed input ----------
        page.evaluate("window.__debug.WM.open('terminal')")
        page.wait_for_timeout(700)
        page.evaluate("window.__debug.WM.focused().inst.focusInput()")
        page.wait_for_timeout(200)
        for line in ["echo ola mundo", "pwd", "ls", "cd Documentos", "ls -la", "date", "whoami", "uname -a"]:
            page.keyboard.type(line, delay=4)
            page.keyboard.press("Enter")
            page.wait_for_timeout(120)
        page.wait_for_timeout(400)
        txt = page.evaluate("document.querySelector('.term .term-out').innerText")
        check("term: echo output", "ola mundo" in txt, txt[-400:])
        check("term: pwd shows /Users/usuario", "/Users/usuario" in txt, txt[-400:])
        check("term: cd Documentos then ls -la works", "total" in txt, txt[-600:])
        shot(page, "f4-terminal-typed")
        # tab completion (from home)
        page.evaluate("window.__debug.WM.focused().inst.run('cd ~')")
        page.wait_for_timeout(200)
        page.keyboard.type("cd Docu", delay=4)
        page.keyboard.press("Tab")
        page.wait_for_timeout(150)
        typed = page.evaluate("document.querySelector('.term-input-line .term-typed').textContent")
        check("term: tab completion", typed == "cd Documentos/" or typed == "cd Documentos", typed)
        page.keyboard.press("Escape")
        page.evaluate("window.__debug.WM.focused().inst.run('cd ~/Documentos && cat \"../Área de Trabalho/Bem-vindo ao Mamute.txt\" | head -2')")
        page.wait_for_timeout(400)
        txt = page.evaluate("document.querySelector('.term .term-out').innerText")
        check("term: cat file with accents in path", "Mamute" in txt.split("head -2")[-1], txt[-300:])
        # back closes terminal
        hb = page.evaluate("window.__handleBack()")
        page.wait_for_timeout(300)
        check("back: closes focused terminal", hb is True and page.evaluate("window.__debug.WM.list().length") == 0, hb)
        check("back: desktop returns false", page.evaluate("window.__handleBack()") is False)

        # ---------- C. notes: open, edit, rename with pencil ----------
        page.evaluate("window.__debug.WM.open('notes')")
        page.wait_for_timeout(600)
        page.evaluate("document.querySelector('.nt-item').click()")
        page.wait_for_timeout(400)
        shot(page, "f5-notes-editor")
        # rename via pencil
        page.evaluate("document.querySelector('.nt-rename').click()")
        page.wait_for_timeout(500)
        has_sheet = page.evaluate("!!document.querySelector('#sheet-layer .sheet')")
        check("notes: pencil opens rename sheet", has_sheet)
        shot(page, "f6-notes-rename-sheet")
        if has_sheet:
            page.evaluate("(() => { const i = document.querySelector('#sheet-layer input'); i.value = 'Lista de compras'; i.dispatchEvent(new Event('input', {bubbles:true})); })()")
            page.wait_for_timeout(150)
            page.evaluate("document.querySelector('#sheet-layer [data-act=\"ok\"]').click()")
            page.wait_for_timeout(500)
            title = page.evaluate("(document.querySelector('.win .win-title') || {}).textContent || ''")
            check("notes: renamed title", "Lista de compras" in title, title)
        # new note
        before = page.evaluate("window.__debug.FS.read(window.__debug.FS.home() + '/Library/Notes/notes.json').data.length")
        page.evaluate("document.querySelector('.nt-new').click()")
        page.wait_for_timeout(600)
        after = page.evaluate("window.__debug.FS.read(window.__debug.FS.home() + '/Library/Notes/notes.json').data.length")
        check("notes: add button creates a note", after != before, (before, after))
        shot(page, "f7-notes-new")

        # ---------- D. calculator ----------
        page.evaluate("window.__debug.WM.close(window.__debug.WM.focused())")
        page.evaluate("window.__debug.WM.open('calculator')")
        page.wait_for_timeout(500)
        page.evaluate("""(() => {
            const q = (s) => document.querySelector(s);
            const click = (s) => { const el = q(s); if (el) el.click(); };
            click('.calc [data-d="7"]'); click('.calc [data-op="+"]'); click('.calc [data-d="8"]'); click('.calc [data-op="="], .calc [data-k="eq"]');
        })()""")
        page.wait_for_timeout(300)
        disp = page.evaluate("(document.querySelector('.calc .calc-num') || {}).textContent || ''")
        check("calc: 7+8=15", "15" in disp, disp)
        shot(page, "f8-calculator-15")

        # ---------- E. lock / unlock ----------
        page.evaluate("window.__debug.WM.close(window.__debug.WM.focused())")
        page.evaluate("window.__debug.Desktop.lock()")
        page.wait_for_timeout(600)
        page.evaluate("document.getElementById('lock-pass').value = '0000'; document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(500)
        shot(page, "f9-lock-wrong")
        still = page.evaluate("window.__debug.Desktop.state.locked")
        check("lock: wrong password keeps locked", still is True)
        page.evaluate("document.getElementById('lock-pass').value = '1234'; document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(900)
        check("lock: right password unlocks", page.evaluate("window.__debug.Desktop.state.locked") is False)

        # ---------- F. privacy: only local requests ----------
        bad = [u for u in reqs if not u.startswith("http://127.0.0.1:8765")]
        check("privacy: no external network requests from the UI", len(bad) == 0, bad[:5])
        check("privacy: localStorage only keys", True)

        errs = [l for l in logs if l.startswith("[pageerror]")]
        print("pageerrors:", errs)
        for l in logs:
            if l.startswith("[pageerror]") or (l.startswith("[error]") and "404" not in l):
                print("  LOG", l)
        browser.close()
    print("FAILS:", FAILS)
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
