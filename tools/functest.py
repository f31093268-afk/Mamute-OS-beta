#!/usr/bin/env python3
"""Functional checks for the Mamute web UI (mock native bridge) in headless Chromium."""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
OUT = "/workspace/abc/tools/shots"
VIDEO = "/workspace/abc/tools/fixtures/teste-cinema.webm"
NOT_VIDEO = "/workspace/abc/README.md"
os.makedirs(OUT, exist_ok=True)
FAILS = []


def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if (extra and not cond) else ""))
    if not cond:
        FAILS.append(name)


def shot(page, name):
    page.screenshot(path=os.path.join(OUT, name + ".png"))


def new_page(browser, w=844, h=390, init_script=None):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="pt-BR")
    if init_script:
        ctx.add_init_script(init_script)
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
    return ctx, page, logs


def submit_sheet(page, value):
    page.wait_for_selector("#sheet-layer .sheet", timeout=3000)
    page.evaluate("""(v) => {
        const i = document.querySelector('#sheet-layer input');
        i.value = v; i.dispatchEvent(new Event('input', {bubbles:true}));
        document.querySelector('#sheet-layer [data-act="ok"]').click();
    }""", value)
    page.wait_for_timeout(400)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"])

        # ============ A. fresh install opens without password, brand + names ============
        ctx, page, logs = new_page(browser)
        reqs = []
        page.on("request", lambda r: reqs.append(r.url))
        page.goto(BASE + "?skipboot=1", wait_until="load")
        page.wait_for_timeout(1200)
        check("fresh: opens straight on desktop (no password)", page.evaluate("Desktop.state.locked") is False and page.evaluate("!document.getElementById('desktop').classList.contains('hidden')"))
        check("fresh: lock screen hidden", page.evaluate("document.getElementById('lock').classList.contains('hidden')") is True)
        check("fresh: passwordEnabled false by default", page.evaluate("Store.get('passwordEnabled')") is False)
        check("fresh: light theme by default", page.evaluate("Store.get('dark')") is False)
        check("fresh: wallpaper mar by default", page.evaluate("Store.get('wallpaper')") == "mar")
        names = page.evaluate("Object.values(AppRegistry).map(a => a.name)")
        check("brand: every app name includes Mamute", all("Mamute" in n for n in names), names)
        check("brand: dock tooltip Launchpad Mamute", "Launchpad Mamute" in page.evaluate("Array.from(document.querySelectorAll('.dock-tip')).map(e=>e.textContent).join('|')"))
        check("brand: menubar starts as Arquivos Mamute", page.evaluate("document.getElementById('mb-appname').textContent") == "Arquivos Mamute")
        check("brand: welcome notification shown", "Bem-vindo ao Mamute" in page.evaluate("Array.from(document.querySelectorAll('.notif')).map(n=>n.innerText).join('|')"))
        # icon seal: every app icon contains the brand seal circles
        seals = page.evaluate("Object.keys(AppRegistry).map(id => [id, (Icons.app(id).match(/r=\"12\\.8\"/g) || []).length])")
        missing = [s for s in seals if s[1] < 1 and s[0] not in ("about", "disk-utility")]
        check("brand: app icons carry the Mamute seal", len(missing) == 0, missing)
        shot(page, "f0-desktop-fresh")

        # manual lock without password -> button Entrar unlocks
        page.evaluate("Desktop.lock()")
        page.wait_for_timeout(650)
        check("lock: no-password lock shows Entrar", page.evaluate("document.getElementById('lock-go').textContent.trim()") == "Entrar")
        check("lock: password input disabled without password", page.evaluate("document.getElementById('lock-pass').disabled") is True)
        shot(page, "f0b-lock-sem-senha")
        page.evaluate("document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(800)
        check("lock: Entrar unlocks without password", page.evaluate("Desktop.state.locked") is False)

        # ============ B. settings: enable, change, disable password ============
        page.evaluate("WM.open('settings', {pane:'user'})")
        page.wait_for_timeout(700)
        check("settings: title Ajustes Mamute", "Ajustes Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        check("settings: shows Usar senha: não", "não" in page.evaluate("document.querySelector('.password-choice').textContent").lower())
        shot(page, "f1-settings-user-no-password")
        page.evaluate("document.querySelector('[data-sw=\"passwordEnabled\"]').click()")
        submit_sheet(page, "2468")
        check("password: enable switch asks and sets password", page.evaluate("Store.get('passwordEnabled') === true && Store.get('password') === '2468'"))
        check("password: settings shows sim", "sim" in page.evaluate("document.querySelector('.password-choice').textContent").lower())
        page.evaluate("WM.close(WM.focused())")
        page.evaluate("Desktop.lock()")
        page.wait_for_timeout(650)
        check("password: lock screen requires password", page.evaluate("document.getElementById('lock-pass').disabled") is False)
        page.evaluate("document.getElementById('lock-pass').value='0000'; document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(400)
        check("password: wrong password keeps locked", page.evaluate("Desktop.state.locked") is True)
        shot(page, "f2-lock-wrong")
        page.evaluate("document.getElementById('lock-pass').value='2468'; document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(850)
        check("password: right password unlocks", page.evaluate("Desktop.state.locked") is False)
        # change password
        page.evaluate("WM.open('settings', {pane:'user'})")
        page.wait_for_timeout(600)
        page.evaluate("document.querySelector('[data-act=\"change-pass\"]').click()")
        submit_sheet(page, "1357")
        check("password: change updates stored password", page.evaluate("Store.get('password') === '1357' && Store.get('passwordEnabled') === true"))
        # disable
        page.evaluate("document.querySelector('[data-sw=\"passwordEnabled\"]').click()")
        page.wait_for_timeout(300)
        check("password: switch off disables password", page.evaluate("Store.get('passwordEnabled') === false"))
        page.evaluate("WM.close(WM.focused())")
        page.evaluate("Desktop.lock()")
        page.wait_for_timeout(600)
        page.evaluate("document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page.wait_for_timeout(800)
        check("password: disabled password unlocks with Entrar", page.evaluate("Desktop.state.locked") is False)
        # re-enable asks for a new password
        page.evaluate("WM.open('settings', {pane:'user'})")
        page.wait_for_timeout(600)
        page.evaluate("document.querySelector('[data-sw=\"passwordEnabled\"]').click()")
        submit_sheet(page, "9999")
        check("password: re-enable asks new password", page.evaluate("Store.get('passwordEnabled') === true && Store.get('password') === '9999'"))
        page.evaluate("WM.close(WM.focused())")

        # ============ C. update flow (mock latest 1.3.0) ============
        page.evaluate("localStorage.setItem('abcmock:hasUpdate','1'); window.__debug.UpdateManager.check(false)")
        page.wait_for_function("!window.__debug.UpdateManager.snapshot().checking && window.__debug.UpdateManager.snapshot().hasUpdate === true", timeout=15000)
        snap = page.evaluate("window.__debug.UpdateManager.snapshot()")
        check("update: hasUpdate true", snap["hasUpdate"] is True, snap)
        check("update: latestVersion 1.3.0", snap["latestVersion"] == "1.3.0", snap.get("latestVersion"))
        check("update: primary action = download", page.evaluate("window.__debug.UpdateManager.primaryAction()") == "download")
        check("update: app version 1.2.0 / 4", page.evaluate("Native.appInfo().versionName === '1.2.0' && Native.appInfo().versionCode === 4"))
        page.evaluate("window.__debug.WM.open('update')")
        page.wait_for_timeout(500)
        check("update: window titled Atualizações Mamute", "Atualizações Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        shot(page, "f3-update-available")
        page.evaluate("document.querySelector('[data-act=\"primary\"]').click()")
        page.wait_for_function("window.__debug.UpdateManager.snapshot().downloading === true || window.__debug.UpdateManager.snapshot().downloaded === true", timeout=5000)
        page.wait_for_timeout(1100)
        mid = page.evaluate("window.__debug.UpdateManager.snapshot()")
        shot(page, "f4-update-downloading")
        check("update: progress between 0 and 1", 0 < mid["progress"] < 1 or mid["downloaded"], mid["progress"])
        page.wait_for_function("window.__debug.UpdateManager.snapshot().installerOpened === true", timeout=15000)
        page.wait_for_timeout(500)
        end = page.evaluate("window.__debug.UpdateManager.snapshot()")
        shot(page, "f5-update-installed")
        check("update: downloaded true", end["downloaded"] is True, end)
        check("update: installerOpened true", end["installerOpened"] is True, end)
        check("update: no error", end["error"] == "", end.get("error"))
        page.evaluate("window.__debug.WM.close(window.__debug.WM.focused())")
        page.wait_for_timeout(250)

        # ============ D. terminal: typed input, tab completion, open app ============
        page.evaluate("WM.open('terminal')")
        page.wait_for_timeout(700)
        check("term: title Terminal Mamute", "Terminal Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        page.evaluate("window.__debug.WM.focused().inst.focusInput()")
        page.wait_for_timeout(200)
        for line in ["echo ola mundo", "pwd", "ls", "cd Documentos", "ls -la", "date", "whoami", "uname -a"]:
            page.keyboard.type(line, delay=4)
            page.keyboard.press("Enter")
            page.wait_for_timeout(110)
        page.wait_for_timeout(350)
        txt = page.evaluate("document.querySelector('.term .term-out').innerText")
        check("term: echo output", "ola mundo" in txt, txt[-400:])
        check("term: pwd shows /Users/usuario", "/Users/usuario" in txt, txt[-400:])
        check("term: cd Documentos then ls -la works", "total" in txt, txt[-600:])
        shot(page, "f6-terminal-typed")
        page.evaluate("window.__debug.WM.focused().inst.run('cd ~')")
        page.wait_for_timeout(200)
        page.keyboard.type("cd Docu", delay=4)
        page.keyboard.press("Tab")
        page.wait_for_timeout(150)
        typed = page.evaluate("document.querySelector('.term-input-line .term-typed').textContent")
        check("term: tab completion", typed == "cd Documentos/" or typed == "cd Documentos", typed)
        page.keyboard.press("Escape")
        page.evaluate("window.__debug.WM.focused().inst.run('open -a \"Arquivos Mamute\"')")
        page.wait_for_timeout(500)
        check("term: open -a Arquivos Mamute opens the renamed app", page.evaluate("WM.focused().appId") == "finder" and "Arquivos Mamute" in page.evaluate("WM.focused().el.querySelector('.win-title').textContent"))
        page.evaluate("WM.close(WM.focused())")
        page.wait_for_timeout(250)
        check("term: back closes terminal", page.evaluate("window.__handleBack()") is True and page.evaluate("window.__debug.WM.list().length") == 0)
        check("term: desktop back returns false", page.evaluate("window.__handleBack()") is False)

        # ============ E. terminal dictation (fake Android voice bridge) ============
        page.evaluate("""() => {
            window.__alerts = []; window.__confirms = [];
            window.alert = (m) => window.__alerts.push(String(m));
            window.confirm = (m) => { window.__confirms.push(String(m)); return true; };
            window.Native.voiceStart = (s) => { window.__voiceSession = s; };
            window.Native.voiceStop = (s) => { window.__voiceStopped = s; };
        }""")
        page.evaluate("WM.open('terminal')")
        page.wait_for_timeout(700)
        page.evaluate("document.querySelector('.term-keys [data-k=\"mic\"]').click()")
        page.wait_for_timeout(250)
        conf = page.evaluate("window.__confirms.join('|')")
        check("voice: asks consent and warns about remote service", "serviço de voz" in conf and "remotamente" in conf and "Enter" in conf, conf)
        check("voice: session started", bool(page.evaluate("window.__voiceSession || ''")))
        page.evaluate("window.__nativeEvent(JSON.stringify({event:'voice', session: window.__voiceSession, status:'listening'}))")
        page.wait_for_timeout(200)
        check("voice: button shows Ouvindo", "Ouvindo" in page.evaluate("document.querySelector('.term-keys [data-k=\"mic\"] .mic-label').textContent"))
        sess = page.evaluate("window.__voiceSession")
        page.evaluate("window.__nativeEvent(JSON.stringify({event:'voice', session: '%s', status:'result', text:'ls -la'}))" % sess)
        page.wait_for_timeout(300)
        val = page.evaluate("document.querySelector('.term-input-line .term-typed').textContent")
        check("voice: recognized text goes to the input line", "ls -la" in val, val)
        check("voice: text is NOT executed until Enter", "total" not in page.evaluate("document.querySelector('.term .term-out').innerText").split("ls -la")[-1])
        check("voice: hint explains to press Enter", "Enter" in page.evaluate("document.querySelector('.term .term-out').innerText"))
        shot(page, "f7-terminal-dictation")
        page.keyboard.press("Enter")
        page.wait_for_timeout(400)
        check("voice: Enter runs the dictated command", "total" in page.evaluate("document.querySelector('.term .term-out').innerText"))
        # denied / unavailable / error alerts
        for status, needle in [("denied", "negada"), ("unavailable", "indisponível"), ("error", "Não foi possível")]:
            page.evaluate("window.__alerts = []; document.querySelector('.term-keys [data-k=\"mic\"]').click()")
            page.wait_for_timeout(150)
            s2 = page.evaluate("window.__voiceSession")
            page.evaluate("window.__nativeEvent(JSON.stringify({event:'voice', session: '%s', status:'%s'}))" % (s2, status))
            page.wait_for_timeout(200)
            check("voice: status %s shows alert" % status, needle in page.evaluate("window.__alerts.join('|')"), page.evaluate("window.__alerts"))
        # unavailable API
        page.evaluate("delete window.Native.voiceStart; window.__alerts = []; document.querySelector('.term-keys [data-k=\"mic\"]').click()")
        page.wait_for_timeout(200)
        check("voice: missing API shows alert", "indisponível" in page.evaluate("window.__alerts.join('|')"), page.evaluate("window.__alerts"))
        page.evaluate("WM.close(WM.focused())")
        page.wait_for_timeout(250)

        # ============ F. notes ============
        page.evaluate("WM.open('notes')")
        page.wait_for_timeout(600)
        check("notes: title Notas Mamute", "Notas Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        page.evaluate("document.querySelector('.nt-item').click()")
        page.wait_for_timeout(400)
        shot(page, "f8-notes-editor")
        page.evaluate("document.querySelector('.nt-rename').click()")
        page.wait_for_timeout(500)
        has_sheet = page.evaluate("!!document.querySelector('#sheet-layer .sheet')")
        check("notes: pencil opens rename sheet", has_sheet)
        if has_sheet:
            page.evaluate("(() => { const i = document.querySelector('#sheet-layer input'); i.value = 'Lista de compras'; i.dispatchEvent(new Event('input', {bubbles:true})); })()")
            page.wait_for_timeout(150)
            page.evaluate("document.querySelector('#sheet-layer [data-act=\"ok\"]').click()")
            page.wait_for_timeout(500)
            title = page.evaluate("(document.querySelector('.win .win-title') || {}).textContent || ''")
            check("notes: renamed title keeps app name and shows note title", "Notas Mamute" in title and "Lista de compras" in title, title)
        before = page.evaluate("window.__debug.FS.read(window.__debug.FS.home() + '/Library/Notes/notes.json').data.length")
        page.evaluate("document.querySelector('.nt-new').click()")
        page.wait_for_timeout(600)
        after = page.evaluate("window.__debug.FS.read(window.__debug.FS.home() + '/Library/Notes/notes.json').data.length")
        check("notes: add button creates a note", after != before, (before, after))
        page.evaluate("WM.close(WM.focused())")
        page.wait_for_timeout(250)

        # ============ G. calculator ============
        page.evaluate("WM.open('calculator')")
        page.wait_for_timeout(500)
        page.evaluate("""(() => {
            const q = (s) => document.querySelector(s);
            const click = (s) => { const el = q(s); if (el) el.click(); };
            click('.calc [data-d="7"]'); click('.calc [data-op="+"]'); click('.calc [data-d="8"]'); click('.calc [data-op="="], .calc [data-k="eq"]');
        })()""")
        page.wait_for_timeout(300)
        disp = page.evaluate("(document.querySelector('.calc .calc-num') || {}).textContent || ''")
        check("calc: 7+8=15", "15" in disp, disp)
        shot(page, "f9-calculator-15")
        page.evaluate("WM.close(WM.focused())")
        page.wait_for_timeout(200)

        # ============ H. new system tools ============
        page.evaluate("WM.open('clock')")
        page.wait_for_timeout(500)
        check("clock: title Relógio Mamute", "Relógio Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        date_txt = page.evaluate("document.querySelector('.xc-date').textContent")
        check("clock: date uses lowercase month/weekday connectors", " de " in date_txt and " De " not in date_txt, date_txt)
        page.evaluate("document.querySelector('.xc-sw').click()")
        page.wait_for_timeout(1300)
        lap1 = page.evaluate("document.querySelector('.xc-lap').textContent")
        check("clock: stopwatch runs", "cronômetro" in lap1 and lap1.strip().startswith("00:0"), lap1)
        page.evaluate("document.querySelector('.xc-sw').click()")
        page.wait_for_timeout(200)
        check("clock: stopwatch pauses", "Continuar" in page.evaluate("document.querySelector('.xc-sw').textContent"))
        page.evaluate("document.querySelector('.xc-reset').click()")
        page.wait_for_timeout(200)
        check("clock: reset returns to stopped", "parado" in page.evaluate("document.querySelector('.xc-lap').textContent"))
        shot(page, "f10-clock")
        page.evaluate("WM.close(WM.focused())")

        page.evaluate("WM.open('system-monitor')")
        page.wait_for_timeout(500)
        check("monitor: title Monitor Mamute", "Monitor Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        check("monitor: preview clearly labeled", "Prévia simulada" in page.evaluate("document.querySelector('.xs-source').textContent"))
        check("monitor: six resource cards", page.evaluate("document.querySelectorAll('.xs-grid article').length") == 6)
        shot(page, "f11-monitor")
        page.evaluate("WM.close(WM.focused())")

        page.evaluate("WM.open('disk-utility')")
        page.wait_for_timeout(500)
        check("disk: title Disco Mamute", "Disco Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        check("disk: preview clearly labeled and read-only", "prévia simulada" in page.evaluate("document.querySelector('.xd-source').textContent") and "Somente leitura" in page.evaluate("document.querySelector('.xd-foot').textContent"))
        shot(page, "f12-disk")
        page.evaluate("WM.close(WM.focused())")

        # ============ I. Cinema Mamute ============
        page.evaluate("WM.open('video-player')")
        page.wait_for_timeout(600)
        check("cinema: title Cinema Mamute", "Cinema Mamute" in page.evaluate("document.querySelector('.win-title').textContent"))
        check("cinema: file input accepts video", "video" in page.evaluate("document.querySelector('.xcine-file').accept"))
        shot(page, "f13-cinema-poster")
        page.set_input_files(".xcine-file", VIDEO)
        page.wait_for_timeout(1600)
        st = page.evaluate("(() => { const v=document.querySelector('.cinema-video'); const o=document.querySelector('.cinema-overlay'); return {paused:v.paused,t:v.currentTime,d:v.duration,hidden:o.classList.contains('hidden'),rs:v.readyState}; })()")
        check("cinema: opens fullscreen overlay and plays", st["hidden"] is False and st["paused"] is False and st["d"] > 1, st)
        shot(page, "f14-cinema-playing")
        page.evaluate("document.querySelector('.cinema-play').click()")
        page.wait_for_timeout(300)
        check("cinema: pause button pauses", page.evaluate("document.querySelector('.cinema-video').paused") is True)
        page.evaluate("document.querySelector('.cinema-play').click()")
        page.wait_for_timeout(400)
        check("cinema: play button resumes", page.evaluate("document.querySelector('.cinema-video').paused") is False)
        page.wait_for_timeout(3600)
        check("cinema: controls hide while playing", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('cinema-idle')") is True)
        shot(page, "f15-cinema-idle")
        page.mouse.move(400, 200)
        page.wait_for_timeout(200)
        check("cinema: pointer movement shows controls again", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('cinema-idle')") is False)
        page.evaluate("(() => { const s=document.querySelector('.cinema-seek'); s.value='800'; s.dispatchEvent(new Event('input',{bubbles:true})); s.dispatchEvent(new Event('change',{bubbles:true})); })()")
        page.wait_for_timeout(300)
        t_after = page.evaluate("document.querySelector('.cinema-video').currentTime")
        check("cinema: progress bar seeks", t_after > 3.5, t_after)
        page.evaluate("document.querySelector('.cinema-fwd10').click()")
        page.wait_for_timeout(200)
        check("cinema: +10s clamps at the end", page.evaluate("document.querySelector('.cinema-video').currentTime") >= t_after)
        page.evaluate("document.querySelector('.cinema-exit').click()")
        page.wait_for_timeout(300)
        check("cinema: exit returns to window with resume button", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('hidden')") is True and page.evaluate("!document.querySelector('.xcine-resume').classList.contains('hidden')"))
        page.evaluate("document.querySelector('.xcine-resume').click()")
        page.wait_for_timeout(500)
        check("cinema: resume returns to fullscreen", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('hidden')") is False)
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        check("cinema: Escape exits fullscreen", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('hidden')") is True)
        # invalid file keeps current state and shows message
        page.set_input_files(".xcine-file", NOT_VIDEO)
        page.wait_for_timeout(400)
        check("cinema: non-video file is rejected with message", "não reconhecido" in page.evaluate("document.querySelector('.xcine-status').textContent"))
        # switch video
        page.set_input_files(".xcine-file", VIDEO)
        page.wait_for_timeout(900)
        check("cinema: can open another video", page.evaluate("document.querySelector('.cinema-overlay').classList.contains('hidden')") is False and page.evaluate("document.querySelector('.cinema-video').paused") is False)
        page.evaluate("WM.close(WM.focused())")
        page.wait_for_timeout(500)
        check("cinema: closing window removes the fullscreen overlay", page.evaluate("document.querySelectorAll('.cinema-overlay').length") == 0)

        # ============ J. privacy + page errors ============
        bad = [u for u in reqs if not (u.startswith("http://127.0.0.1:8765") or u.startswith("blob:http://127.0.0.1:8765"))]
        check("privacy: no external network requests from the UI", len(bad) == 0, bad[:5])
        errs = [l for l in logs if l.startswith("[pageerror]")]
        check("console: no page errors", len(errs) == 0, errs[:3])
        ctx.close()

        # ============ K. legacy migration keeps old password ============
        legacy = "try { localStorage.setItem('abcmock:pref:store', JSON.stringify({password:'1234', fullName:'Ana', dark:true})); } catch(e) {}"
        ctx2, page2, logs2 = new_page(browser, init_script=legacy)
        page2.goto(BASE + "?skipboot=1&nofirst=1", wait_until="load")
        page2.wait_for_timeout(1000)
        check("legacy: old install stays protected", page2.evaluate("Store.get('passwordEnabled') === true && Store.get('password') === '1234'"))
        check("legacy: old install opens on lock screen", page2.evaluate("Desktop.state.locked") is True)
        page2.evaluate("document.getElementById('lock-pass').value='1234'; document.getElementById('lock-form').dispatchEvent(new Event('submit', {cancelable:true, bubbles:true}))")
        page2.wait_for_timeout(850)
        check("legacy: old password unlocks", page2.evaluate("Desktop.state.locked") is False)
        check("legacy: saved dark theme preserved", page2.evaluate("Store.get('dark')") is True)
        shot(page2, "f16-legacy-lock-unlocked")
        ctx2.close()

        # ============ L. small landscape 640x360 ============
        ctx3, page3, logs3 = new_page(browser, 640, 360)
        page3.goto(BASE + "?skipboot=1&unlock=1&nofirst=1&launchpad=1", wait_until="load")
        page3.wait_for_timeout(1100)
        shot(page3, "f17-launchpad-640")
        page3.evaluate("document.getElementById('launchpad').dispatchEvent(new MouseEvent('click', {bubbles:true})); WM.open('video-player')")
        page3.wait_for_timeout(500)
        page3.set_input_files(".xcine-file", VIDEO)
        page3.wait_for_timeout(1200)
        shot(page3, "f18-cinema-640")
        check("640x360: cinema overlay fills viewport", page3.evaluate("document.querySelector('.cinema-overlay').getBoundingClientRect().width") == 640)
        errs3 = [l for l in logs3 if l.startswith("[pageerror]")]
        check("640x360: no page errors", len(errs3) == 0, errs3[:3])
        ctx3.close()

        browser.close()
    print("FAILS:", FAILS)
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
